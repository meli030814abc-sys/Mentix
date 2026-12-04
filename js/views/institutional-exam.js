/**
 * 🏛️ MENTIX — Evaluación Institucional Formal (Estilo EvalPro)
 * Interfaz exclusiva para exámenes asociados a dominios de correo institucionales:
 * - Hasta 4 opciones de respuesta por pregunta (A, B, C, D)
 * - Navegación libre con botones ← Anterior / Siguiente → y mapa lateral de preguntas
 * - Temporizador, progreso general, resultados inmediatos e historial
 */

window.InstitutionalExamView = {
  challenge: null,
  questions: [],
  answers: {},
  currentIndex: 0,
  activeTab: 'exam', // 'exam' | 'results' | 'history' | 'help'
  secondsLeft: 0,
  totalSeconds: 0,
  isPaused: false,
  isFinished: false,
  timerInterval: null,
  lastResult: null,

  esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  /**
   * Garantiza que cada pregunta tenga hasta 4 opciones (A, B, C, D),
   * conservando siempre la respuesta correcta y 2 distractores.
   */
  prepareQuestions(rawQuestions) {
    const list = Array.isArray(rawQuestions) ? rawQuestions : [];
    return list.map((q, qIdx) => {
      const origOpts = Array.isArray(q.options) ? q.options : [];
      const correctIdx = origOpts.findIndex(o => o && (o.isCorrect === true || o.correct === true));

      let picked = [];
      if (origOpts.length <= 4) {
        picked = origOpts.map((o, i) => ({
          text: String(o?.text ?? o ?? '').trim() || `Opción ${i + 1}`,
          isCorrect: !!(o && (o.isCorrect === true || o.correct === true))
        }));
      } else {
        const chosenIndices = new Set();
        const safeCorrect = correctIdx >= 0 ? correctIdx : 0;
        chosenIndices.add(safeCorrect);
        for (let i = 0; i < origOpts.length && chosenIndices.size < 4; i++) {
          if (i !== safeCorrect) chosenIndices.add(i);
        }
        const sorted = Array.from(chosenIndices).sort((a, b) => a - b);
        picked = sorted.map((idx, i) => {
          const o = origOpts[idx];
          return {
            text: String(o?.text ?? o ?? '').trim() || `Opción ${i + 1}`,
            isCorrect: !!(o && (o.isCorrect === true || o.correct === true))
          };
        });
      }

      // Si no venía marcada ninguna correcta, marcar la primera como fallback seguro
      if (picked.length > 0 && !picked.some(o => o.isCorrect)) {
        picked[0].isCorrect = true;
      }

      return {
        index: qIdx,
        text: window.fixMojibake ? window.fixMojibake(q.text || q.question || `Pregunta ${qIdx + 1}`) : (q.text || q.question || `Pregunta ${qIdx + 1}`),
        image: q.image || '',
        options: picked.slice(0, 4)
      };
    });
  },

  start(challenge, options = {}) {
    this.stopTimer();
    this.challenge = challenge;
    this.fromGroup = !!(options && options.fromGroup);
    this.questions = this.prepareQuestions(challenge?.questions || []);
    this.answers = {};
    this.currentIndex = 0;
    this.activeTab = 'exam';
    this.isPaused = false;
    this.isFinished = false;
    this.lastResult = null;

    // Calcular tiempo total (en segundos)
    const globalMin = Number(challenge?.globalTimeMinutes || 0);
    if (globalMin > 0) {
      this.totalSeconds = globalMin * 60;
    } else if (challenge?.timePerQuestion && Number(challenge.timePerQuestion) > 0) {
      this.totalSeconds = Math.max(120, this.questions.length * Number(challenge.timePerQuestion));
    } else {
      // Por defecto 2 minutos por pregunta (mínimo 15 min)
      this.totalSeconds = Math.max(900, this.questions.length * 120);
    }
    this.secondsLeft = this.totalSeconds;

    // Ocultar navbar global para experiencia limpia tipo portal de evaluación
    const nav = document.getElementById('main-navbar');
    if (nav) nav.style.display = 'none';

    this.injectStyles();
    this.startTimer();
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  },

  startTimer() {
    this.stopTimer();
    this.timerInterval = setInterval(() => {
      if (this.isPaused || this.isFinished) return;
      if (this.secondsLeft > 0) {
        this.secondsLeft--;
        const el = document.getElementById('inst-eval-timer-text');
        if (el) el.textContent = this.formatTime(this.secondsLeft);
        const ring = document.getElementById('inst-eval-timer-ring');
        if (ring && this.totalSeconds > 0) {
          const r = 46;
          const circ = 2 * Math.PI * r;
          const pct = Math.max(0, Math.min(1, this.secondsLeft / this.totalSeconds));
          ring.setAttribute('stroke-dashoffset', (circ * (1 - pct)).toFixed(2));
        }
      } else {
        this.finishExam(true);
      }
    }, 1000);
  },

  togglePause() {
    if (this.isFinished) return;
    this.isPaused = !this.isPaused;
    this.render();
  },

  formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
  },

  selectOption(qIndex, optIndex) {
    if (this.isFinished || this.isPaused) return;
    this.answers[qIndex] = optIndex;
    this.render();
  },

  goToQuestion(idx) {
    if (idx < 0 || idx >= this.questions.length) return;
    this.currentIndex = idx;
    this.activeTab = 'exam';
    this.render();
  },

  prevQuestion() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.render();
    }
  },

  nextQuestion() {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      this.render();
    } else {
      this.confirmFinish();
    }
  },

  setTab(tab) {
    this.activeTab = tab;
    this.render();
  },

  confirmFinish() {
    const total = this.questions.length;
    const answered = Object.keys(this.answers).length;
    if (answered < total) {
      const ok = confirm(`Tienes ${total - answered} pregunta(s) sin responder.\n\n¿Deseas finalizar y enviar tu evaluación ahora?`);
      if (!ok) return;
    }
    this.finishExam(false);
  },

  finishExam(autoByTimeout = false) {
    if (this.isFinished) return;
    this.isFinished = true;
    this.stopTimer();

    const total = this.questions.length || 1;
    let correct = 0;
    const detail = this.questions.map((q, idx) => {
      const chosen = this.answers[idx];
      const isRight = chosen !== undefined && q.options[chosen] && q.options[chosen].isCorrect;
      if (isRight) correct++;
      return {
        qIndex: idx,
        question: q.text,
        chosen,
        correctIdx: q.options.findIndex(o => o.isCorrect),
        isRight
      };
    });

    const pct = Math.round((correct / total) * 100);
    const score = correct * 100;
    const u = window.appState?.currentUser;

    this.lastResult = {
      examId: this.challenge?.id || '',
      examTitle: this.challenge?.title || 'Evaluación Institucional',
      correct,
      total,
      pct,
      score,
      autoByTimeout,
      finishedAt: new Date().toISOString(),
      detail
    };

    // Guardar en historial local del estudiante
    try {
      const histKey = `mentix_inst_eval_history_${u?.id || u?.email || 'anon'}`;
      const prev = JSON.parse(localStorage.getItem(histKey) || '[]');
      const next = [this.lastResult, ...(Array.isArray(prev) ? prev : [])].slice(0, 30);
      localStorage.setItem(histKey, JSON.stringify(next));
    } catch (e) {}

    // Registrar progreso/finalización en Mentix
    try {
      if (window.ProfileView && typeof window.ProfileView.recordQuizCompletion === 'function') {
        window.ProfileView.recordQuizCompletion(this.challenge, { score, correct, total, accuracy: pct });
      }
      if (u && !u.isGuest) {
        u.xp = (Number(u.xp) || 0) + (correct * 50);
        u.challengesPlayed = (Number(u.challengesPlayed) || 0) + 1;
        if (pct >= 70) u.victories = (Number(u.victories) || 0) + 1;
        if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
        if (window.appRouter && typeof window.appRouter.pushUserToRegistry === 'function') {
          window.appRouter.pushUserToRegistry(u);
        }
      }
    } catch (e) {}

    this.activeTab = 'results';
    this.render();
  },

  exitToHome() {
    if (this.fromGroup) {
      if (!confirm('¿Deseas cerrar sesión?')) return;
      this.stopTimer();
      this.fromGroup = false;
      if (window.appRouter) window.appRouter.logout(true);
      return;
    }
    if (!this.isFinished && Object.keys(this.answers).length > 0) {
      const ok = confirm('¿Deseas salir de la evaluación? Tu progreso actual no enviado se perderá.');
      if (!ok) return;
    }
    this.stopTimer();
    const nav = document.getElementById('main-navbar');
    if (nav) nav.style.display = 'flex';
    if (window.appRouter) window.appRouter.navigate('home');
  },

  restartExam() {
    if (this.challenge) this.start(this.challenge);
  },

  getHistory() {
    const u = window.appState?.currentUser;
    try {
      const histKey = `mentix_inst_eval_history_${u?.id || u?.email || 'anon'}`;
      const arr = JSON.parse(localStorage.getItem(histKey) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  },

  injectStyles() {
    if (document.getElementById('inst-eval-styles')) return;
    const style = document.createElement('style');
    style.id = 'inst-eval-styles';
    style.textContent = `
      .ieval-shell {
        min-height: 100vh;
        display: flex;
        background: #f4f6fb;
        color: #0f172a;
        font-family: 'Outfit', 'Inter', system-ui, sans-serif;
      }
      .ieval-sidebar {
        width: 232px;
        flex-shrink: 0;
        background: linear-gradient(180deg, #0f1440 0%, #181e57 55%, #121842 100%);
        color: #ffffff;
        padding: 1.6rem 1.05rem 0;
        display: flex;
        flex-direction: column;
        gap: 0.42rem;
        position: relative;
        overflow: hidden;
      }
      .ieval-sidebar::after { display: none; }
      .ieval-wave {
        position: absolute;
        left: 0;
        bottom: 0;
        width: 100%;
        height: 150px;
        pointer-events: none;
        z-index: 1;
      }
      .ieval-brand {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        padding: 0.1rem 0.25rem 1.6rem;
        position: relative;
        z-index: 2;
      }
      .ieval-brand-logo { flex-shrink: 0; filter: drop-shadow(0 6px 14px rgba(99,102,241,0.5)); }
      .ieval-brand-title {
        font-size: 1.62rem;
        font-weight: 900;
        line-height: 1.05;
        letter-spacing: -0.01em;
        color: #ffffff;
      }
      .ieval-brand-sub {
        font-size: 0.76rem;
        color: rgba(255,255,255,0.74);
        font-weight: 600;
        margin-top: 0.1rem;
      }
      .ieval-nav-ico { flex-shrink: 0; opacity: 0.95; }
      .ieval-logout-btn {
        background: rgba(255,255,255,0.08) !important;
        margin-bottom: 1.1rem;
      }
      .ieval-nav-btn {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.82rem 1rem;
        border-radius: 14px;
        border: none;
        background: transparent;
        color: rgba(255,255,255,0.9);
        font-weight: 700;
        font-size: 0.95rem;
        cursor: pointer;
        text-align: left;
        transition: all 0.16s ease;
        position: relative;
        z-index: 2;
      }
      .ieval-nav-btn:hover {
        background: rgba(255,255,255,0.08);
        color: #ffffff;
      }
      .ieval-nav-btn.is-active {
        background: linear-gradient(90deg, #6366f1, #8b5cf6);
        color: #ffffff;
        box-shadow: 0 8px 20px rgba(99,102,241,0.38);
      }
      .ieval-main {
        flex: 1;
        min-width: 0;
        padding: 1.35rem 1.75rem 3rem;
        max-width: 1240px;
        margin: 0 auto;
        width: 100%;
      }
      .ieval-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        flex-wrap: wrap;
        margin-bottom: 1.1rem;
      }
      .ieval-hero {
        position: relative;
        border-radius: 22px;
        background: linear-gradient(115deg, #272264 0%, #3730a3 52%, #4f46e5 100%);
        color: #ffffff;
        padding: 1.65rem 2rem;
        margin-bottom: 1.35rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.25rem;
        overflow: hidden;
        box-shadow: 0 14px 34px rgba(49,46,129,0.22);
      }
      .ieval-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 295px;
        gap: 1.25rem;
        align-items: start;
      }
      .ieval-card {
        background: #ffffff;
        border-radius: 20px;
        border: 1.5px solid #e5e9f2;
        box-shadow: 0 10px 28px rgba(15,23,42,0.05);
        padding: 1.5rem 1.65rem;
      }
      .ieval-option {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 0.9rem;
        padding: 0.98rem 1.15rem;
        border-radius: 14px;
        border: 1.5px solid #e2e8f0;
        background: #ffffff;
        color: #1e293b;
        font-size: 0.98rem;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .ieval-option:hover {
        border-color: #a5b4fc;
        background: #fafaff;
      }
      .ieval-option.is-selected {
        background: #ede9fe;
        border: 2px solid #6366f1;
        color: #1e1b4b;
        font-weight: 750;
      }
      .ieval-radio {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 2px solid #cbd5e1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        background: #ffffff;
      }
      .ieval-option.is-selected .ieval-radio {
        border-color: #4f46e5;
      }
      .ieval-radio-dot {
        width: 11px;
        height: 11px;
        border-radius: 50%;
        background: #4f46e5;
      }
      .ieval-qnav-grid {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 0.45rem;
      }
      .ieval-qnum {
        height: 36px;
        border-radius: 9px;
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        color: #334155;
        font-weight: 800;
        font-size: 0.85rem;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        position: relative;
        transition: all 0.14s ease;
      }
      .ieval-qnum.is-answered {
        background: #10b981;
        border-color: #059669;
        color: #ffffff;
      }
      .ieval-qnum.is-current {
        background: #ffffff;
        border: 2.5px solid #4f46e5;
        color: #312e81;
        box-shadow: 0 0 0 3px rgba(99,102,241,0.16);
      }
      .ieval-btn-prev {
        padding: 0.72rem 1.3rem;
        border-radius: 12px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
        font-weight: 800;
        font-size: 0.92rem;
        cursor: pointer;
      }
      .ieval-btn-prev:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .ieval-btn-next {
        padding: 0.76rem 1.6rem;
        border-radius: 12px;
        border: none;
        background: linear-gradient(135deg, #4f46e5, #6366f1);
        color: #ffffff;
        font-weight: 850;
        font-size: 0.94rem;
        cursor: pointer;
        box-shadow: 0 8px 20px rgba(79,70,229,0.28);
      }
      .ieval-btn-finish {
        padding: 0.76rem 1.65rem;
        border-radius: 12px;
        border: none;
        background: linear-gradient(135deg, #059669, #10b981);
        color: #ffffff;
        font-weight: 900;
        font-size: 0.94rem;
        cursor: pointer;
        box-shadow: 0 8px 20px rgba(16,185,129,0.3);
      }
      @media (max-width: 960px) {
        .ieval-shell { flex-direction: column; }
        .ieval-sidebar {
          width: 100%;
          flex-direction: row;
          align-items: center;
          flex-wrap: wrap;
          padding: 0.85rem 1rem;
        }
        .ieval-brand { padding: 0 0.75rem 0 0; }
        .ieval-wave { display: none; }
        .ieval-brand-title { font-size: 1.25rem; }
        .ieval-brand-logo { width: 38px; height: 38px; }
        .ieval-nav-btn { width: auto; padding: 0.55rem 0.85rem; font-size: 0.84rem; }
        .ieval-grid { grid-template-columns: 1fr; }
        .ieval-main { padding: 1rem 1rem 2.5rem; }
      }
    `;
    document.head.appendChild(style);
  },

  render() {
    const container = document.getElementById('view-game');
    if (!container) return;

    const u = window.appState?.currentUser || { name: 'Estudiante', avatar: 'sofia', email: '' };
    const userName = u.name || 'Estudiante';
    const domain = this.challenge?.allowedDomain || (u.email && u.email.includes('@') ? '@' + u.email.split('@')[1] : '');
    const examTitle = window.fixMojibake ? window.fixMojibake(this.challenge?.title || 'Evaluación Institucional') : (this.challenge?.title || 'Evaluación Institucional');
    const total = this.questions.length;
    const answeredCount = Object.keys(this.answers).length;
    const progressPct = total > 0 ? Math.round(((this.currentIndex + 1) / total) * 100) : 0;
    const answeredPct = total > 0 ? Math.round((answeredCount / total) * 100) : 0;

    const avatarHtml = window.AvatarEngine
      ? window.AvatarEngine.renderPlayerIcon(u, 54)
      : `<span style="font-size:2rem;">🎓</span>`;

    container.innerHTML = `
      <div class="ieval-shell">
        <!-- Barra Lateral Izquierda (Estilo EvalPro) -->
        <aside class="ieval-sidebar">
          <div class="ieval-brand">
            <svg class="ieval-brand-logo" width="52" height="52" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <defs>
                <linearGradient id="ievalHexGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#6366f1"/>
                  <stop offset="100%" stop-color="#8b5cf6"/>
                </linearGradient>
              </defs>
              <path d="M32 4 56 17.5v29L32 60 8 46.5v-29L32 4Z" fill="url(#ievalHexGrad)" stroke="#a5b4fc" stroke-width="1.5" stroke-linejoin="round"/>
              <circle cx="32" cy="32" r="13.5" fill="#ffffff"/>
              <path d="m25.5 32.5 4.8 4.8 8.7-9.6" stroke="#4f46e5" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <div>
              <div class="ieval-brand-title">EvalPro</div>
              <div class="ieval-brand-sub">Pruebas en Línea</div>
            </div>
          </div>

          <button type="button" class="ieval-nav-btn ${this.activeTab === 'exam' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('exam')">
            ${this.navIcon('play')}<span>Presentar prueba</span>
          </button>
          <button type="button" class="ieval-nav-btn ${this.activeTab === 'results' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('results')">
            ${this.navIcon('chart')}<span>Mis resultados</span>
          </button>
          <button type="button" class="ieval-nav-btn ${this.activeTab === 'history' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('history')">
            ${this.navIcon('clock')}<span>Historial</span>
          </button>
          <button type="button" class="ieval-nav-btn ${this.activeTab === 'certificates' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('certificates')">
            ${this.navIcon('award')}<span>Certificados</span>
          </button>
          <button type="button" class="ieval-nav-btn ${this.activeTab === 'help' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('help')">
            ${this.navIcon('help')}<span>Ayuda</span>
          </button>

          <svg class="ieval-wave" viewBox="0 0 230 150" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="ievalWaveA" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#4f46e5" stop-opacity="0.15"/>
                <stop offset="55%" stop-color="#a855f7" stop-opacity="0.75"/>
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.85"/>
              </linearGradient>
              <linearGradient id="ievalWaveB" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#1e3a8a" stop-opacity="0.2"/>
                <stop offset="100%" stop-color="#6366f1" stop-opacity="0.55"/>
              </linearGradient>
            </defs>
            <path d="M0 96 C40 70, 85 130, 130 104 S200 70, 230 52 L230 150 L0 150 Z" fill="url(#ievalWaveB)"/>
            <path d="M0 120 C45 92, 90 142, 135 118 S205 92, 230 78 L230 150 L0 150 Z" fill="url(#ievalWaveA)"/>
            <path d="M0 132 C50 108, 92 148, 140 130 S206 112, 230 104" stroke="#c4b5fd" stroke-width="1.6" fill="none" opacity="0.8"/>
          </svg>

          <div style="margin-top:auto; padding-top:1rem; position:relative; z-index:2;">
            <button type="button" class="ieval-nav-btn ieval-logout-btn" onclick="window.InstitutionalExamView.exitToHome()">
              ${this.navIcon('logout')}<span>${this.fromGroup ? 'Cerrar sesión' : 'Salir al inicio'}</span>
            </button>
          </div>
        </aside>

        <!-- Área Principal -->
        <main class="ieval-main">
          <!-- Saludo Superior -->
          <div class="ieval-topbar">
            <div style="display:flex; align-items:center; gap:0.9rem;">
              <div style="width:58px; height:58px; border-radius:50%; overflow:hidden; border:3px solid #ffffff; box-shadow:0 6px 16px rgba(79,70,229,0.2); flex-shrink:0; display:flex; align-items:center; justify-content:center;">
                ${avatarHtml}
              </div>
              <div>
                <h1 style="margin:0; font-size:1.35rem; font-weight:950; color:#0f172a;">
                  ¡Hola, ${this.esc(userName)}! 👋
                </h1>
                <div style="font-size:0.86rem; color:#64748b; font-weight:600;">
                  Bienvenido(a) a tu espacio de evaluación
                </div>
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
              ${domain ? `
                <span style="padding:0.35rem 0.85rem; border-radius:999px; background:#eef2ff; border:1px solid #c7d2fe; color:#3730a3; font-size:0.8rem; font-weight:850;">
                  🏛️ ${this.esc(domain)}
                </span>
              ` : ''}
              <button type="button" onclick="window.InstitutionalExamView.exitToHome()" style="padding:0.45rem 0.95rem; border-radius:999px; border:1.5px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:800; font-size:0.82rem; cursor:pointer;">
                ← Salir
              </button>
            </div>
          </div>

          <!-- Banner Principal -->
          <div class="ieval-hero">
            <div style="position:relative; z-index:2; max-width:560px;">
              <h2 style="margin:0 0 0.35rem; font-size:clamp(1.45rem, 2.5vw, 1.95rem); font-weight:950; line-height:1.15;">
                Tu prueba está <span style="color:#facc15;">lista</span>
              </h2>
              <p style="margin:0; font-size:0.95rem; color:rgba(255,255,255,0.88); line-height:1.5;">
                Lee las instrucciones, verifica el tiempo y avanza pregunta por pregunta con los botones Anterior y Siguiente.
              </p>
            </div>
            <div style="display:flex; align-items:center; gap:0.85rem; position:relative; z-index:2;">
              <img src="assets/avatars/sofia.png?v=2" alt="Mentix" style="width:92px; height:92px; border-radius:50%; border:3px solid rgba(255,255,255,0.7); box-shadow:0 10px 24px rgba(0,0,0,0.28); object-fit:contain; background:#ddd6fe;" />
            </div>
          </div>

          ${this.activeTab === 'exam' ? this.renderExamTab(examTitle, total, answeredCount, progressPct, answeredPct) : ''}
          ${this.activeTab === 'results' ? this.renderResultsTab(examTitle) : ''}
          ${this.activeTab === 'history' ? this.renderHistoryTab() : ''}
          ${this.activeTab === 'certificates' ? this.renderCertificatesTab(userName) : ''}
          ${this.activeTab === 'help' ? this.renderHelpTab(examTitle, total) : ''}
        </main>
      </div>
    `;
  },

  renderExamTab(examTitle, total, answeredCount, progressPct, answeredPct) {
    if (total === 0) {
      return `
        <div class="ieval-card" style="text-align:center; padding:3rem 1.5rem;">
          <div style="font-size:2.5rem; margin-bottom:0.75rem;">📝</div>
          <h3 style="margin:0 0 0.4rem;">Esta prueba aún no tiene preguntas</h3>
          <p style="color:#64748b; margin:0 0 1.25rem;">Pide al administrador o docente que agregue preguntas al cuestionario.</p>
          <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.exitToHome()">Volver al inicio</button>
        </div>
      `;
    }

    if (this.isFinished) {
      return this.renderResultsTab(examTitle);
    }

    const q = this.questions[this.currentIndex];
    const letters = ['A', 'B', 'C', 'D'];
    const selectedOpt = this.answers[this.currentIndex];
    const isLast = this.currentIndex === total - 1;

    return `
      <div class="ieval-grid">
        <!-- Columna Izquierda: Tarjeta de Pregunta -->
        <section class="ieval-card">
          <!-- Cabecera de la Prueba -->
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.85rem; padding-bottom:1rem; margin-bottom:1.25rem; border-bottom:1.5px solid #f1f5f9;">
            <div style="display:flex; align-items:center; gap:0.6rem; font-weight:900; font-size:0.98rem; color:#1e293b;">
              <span style="width:32px; height:32px; border-radius:10px; background:#eef2ff; color:#4f46e5; display:inline-flex; align-items:center; justify-content:center;">📘</span>
              <span>Prueba: ${this.esc(examTitle)}</span>
            </div>
            <div style="display:flex; align-items:center; gap:0.75rem;">
              <div style="text-align:right;">
                <div style="font-size:0.78rem; font-weight:800; color:#475569; margin-bottom:0.25rem;">
                  Pregunta ${this.currentIndex + 1} de ${total}
                </div>
                <div style="width:120px; height:7px; border-radius:999px; background:#e2e8f0; overflow:hidden;">
                  <div style="width:${progressPct}%; height:100%; background:linear-gradient(90deg,#4f46e5,#8b5cf6); border-radius:999px; transition:width 0.25s ease;"></div>
                </div>
              </div>
              <span style="font-size:0.84rem; font-weight:900; color:#4f46e5;">${progressPct}%</span>
            </div>
          </div>

          ${this.isPaused ? `
            <div style="text-align:center; padding:3rem 1.5rem; background:#f8fafc; border-radius:16px; border:1.5px dashed #cbd5e1;">
              <div style="font-size:2.4rem; margin-bottom:0.5rem;">⏸️</div>
              <h3 style="margin:0 0 0.4rem; font-weight:900;">Prueba en pausa</h3>
              <p style="color:#64748b; margin:0 0 1.2rem; font-size:0.9rem;">Pulsa el botón para continuar donde quedaste.</p>
              <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.togglePause()">▶️ Reanudar prueba</button>
            </div>
          ` : `
            <!-- Enunciado de la Pregunta -->
            <div style="display:flex; align-items:flex-start; gap:0.9rem; margin-bottom:1.35rem;">
              <div style="width:38px; height:38px; border-radius:50%; background:#ede9fe; color:#4f46e5; font-weight:950; font-size:1rem; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${this.currentIndex + 1}
              </div>
              <div style="flex:1; min-width:0;">
                <h3 style="margin:0; font-size:1.18rem; font-weight:850; color:#0f172a; line-height:1.45;">
                  ${this.esc(q.text)}
                </h3>
                ${q.image ? `<img src="${this.esc(q.image)}" alt="" style="max-width:100%; max-height:240px; border-radius:14px; margin-top:0.85rem; border:1px solid #e2e8f0;" />` : ''}
              </div>
            </div>

            <!-- Hasta 4 Opciones de Respuesta (A, B, C, D) -->
            <div style="display:flex; flex-direction:column; gap:0.75rem; margin-bottom:1.65rem;">
              ${q.options.map((opt, optIdx) => {
                const isSel = selectedOpt === optIdx;
                return `
                  <button
                    type="button"
                    class="ieval-option ${isSel ? 'is-selected' : ''}"
                    onclick="window.InstitutionalExamView.selectOption(${this.currentIndex}, ${optIdx})"
                  >
                    <span class="ieval-radio">
                      ${isSel ? '<span class="ieval-radio-dot"></span>' : ''}
                    </span>
                    <span style="flex:1; line-height:1.4;">
                      <strong>${letters[optIdx] || (optIdx + 1)})</strong> ${this.esc(opt.text)}
                    </span>
                  </button>
                `;
              }).join('')}
            </div>

            <!-- Botones Anterior / Siguiente -->
            <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; padding-top:1rem; border-top:1.5px solid #f1f5f9;">
              <button
                type="button"
                class="ieval-btn-prev"
                ${this.currentIndex === 0 ? 'disabled' : ''}
                onclick="window.InstitutionalExamView.prevQuestion()"
              >
                ← Anterior
              </button>

              ${isLast ? `
                <button type="button" class="ieval-btn-finish" onclick="window.InstitutionalExamView.confirmFinish()">
                  Finalizar prueba ✓
                </button>
              ` : `
                <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.nextQuestion()">
                  Siguiente →
                </button>
              `}
            </div>
          `}
        </section>

        <!-- Columna Derecha: Tiempo, Progreso y Navegación -->
        <aside style="display:flex; flex-direction:column; gap:1rem;">
          <!-- Tiempo Restante (Temporizador Circular Neón) -->
          <div class="ieval-card" style="padding:1.15rem 1.25rem; background:radial-gradient(circle at 30% 20%, #09357a 0%, #031333 75%, #01091b 100%); border:1.5px solid rgba(56,189,248,0.45); color:#ffffff; display:flex; flex-direction:column; align-items:center; gap:0.75rem; position:relative; box-shadow:0 12px 30px rgba(3,19,51,0.3);">
            <div style="width:100%; display:flex; align-items:center; justify-content:space-between;">
              <span style="font-size:0.76rem; font-weight:850; color:#7dd3fc; text-transform:uppercase; letter-spacing:0.6px;">Tiempo restante</span>
              <button
                type="button"
                onclick="window.InstitutionalExamView.togglePause()"
                title="${this.isPaused ? 'Reanudar' : 'Pausar'}"
                style="width:34px; height:34px; border-radius:10px; border:1.5px solid rgba(56,189,248,0.45); background:rgba(255,255,255,0.1); color:#ffffff; font-weight:900; cursor:pointer; font-size:0.88rem;"
              >
                ${this.isPaused ? '▶' : '⏸'}
              </button>
            </div>
            ${(() => {
              const r = 46;
              const circ = 2 * Math.PI * r;
              const pct = this.totalSeconds > 0 ? Math.max(0, Math.min(1, this.secondsLeft / this.totalSeconds)) : 1;
              const offset = circ * (1 - pct);
              return `
                <div style="position:relative; width:114px; height:114px; display:flex; align-items:center; justify-content:center;">
                  <svg viewBox="0 0 110 110" width="114" height="114" style="position:absolute; inset:0; transform:rotate(-90deg); overflow:visible;">
                    <circle cx="55" cy="55" r="${r}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="6"/>
                    <circle id="inst-eval-timer-ring" cx="55" cy="55" r="${r}" fill="none" stroke="#00e5ff" stroke-width="6.5" stroke-linecap="round"
                      stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
                      style="filter:drop-shadow(0 0 8px rgba(0,229,255,0.8)); transition:stroke-dashoffset 0.5s linear;"/>
                  </svg>
                  <div style="position:relative; z-index:2; display:flex; flex-direction:column; align-items:center; text-align:center;">
                    <svg viewBox="0 0 24 24" width="20" height="20" style="margin-bottom:2px; filter:drop-shadow(0 0 6px rgba(0,229,255,0.75));">
                      <path d="M6 2h12v3.2c0 1.8-.9 3.4-2.4 4.4L13.5 11l2.1 1.4c1.5 1 2.4 2.6 2.4 4.4V20H6v-3.2c0-1.8.9-3.4 2.4-4.4L10.5 11 8.4 9.6C6.9 8.6 6 7 6 5.2V2z" fill="none" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
                      <path d="M8.5 5h7L12 8.8 8.5 5zm0 13.5L12 15l3.5 3.5h-7z" fill="#00e5ff"/>
                    </svg>
                    <div id="inst-eval-timer-text" style="font-size:1.32rem; font-weight:950; color:#ffffff; line-height:1; font-variant-numeric:tabular-nums; text-shadow:0 2px 10px rgba(0,229,255,0.5);">
                      ${this.formatTime(this.secondsLeft)}
                    </div>
                    <div style="width:38px; height:2px; margin-top:4px; border-radius:999px; background:linear-gradient(90deg, transparent, #00e5ff, transparent); box-shadow:0 0 6px rgba(0,229,255,0.8);"></div>
                  </div>
                </div>
              `;
            })()}
          </div>

          <!-- Progreso General -->
          <div class="ieval-card" style="padding:1.15rem 1.25rem;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.6rem;">
              <span style="font-size:0.88rem; font-weight:900; color:#0f172a;">Progreso general</span>
              <span style="font-size:0.78rem; font-weight:800; color:#64748b;">${answeredCount} de ${total} preguntas</span>
            </div>
            <div style="width:100%; height:9px; border-radius:999px; background:#e2e8f0; overflow:hidden;">
              <div style="width:${answeredPct}%; height:100%; background:linear-gradient(90deg,#10b981,#34d399); border-radius:999px; transition:width 0.25s ease;"></div>
            </div>
          </div>

          <!-- Navegación de Preguntas -->
          <div class="ieval-card" style="padding:1.15rem 1.25rem;">
            <div style="font-size:0.9rem; font-weight:900; color:#0f172a; margin-bottom:0.85rem;">
              Navegación de preguntas
            </div>
            <div class="ieval-qnav-grid" style="margin-bottom:0.95rem;">
              ${this.questions.map((_, idx) => {
                const isCur = idx === this.currentIndex;
                const isAns = this.answers[idx] !== undefined;
                const cls = isCur ? 'is-current' : (isAns ? 'is-answered' : '');
                return `
                  <button
                    type="button"
                    class="ieval-qnum ${cls}"
                    onclick="window.InstitutionalExamView.goToQuestion(${idx})"
                  >
                    ${idx + 1}
                  </button>
                `;
              }).join('')}
            </div>
            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.4rem; font-size:0.72rem; font-weight:750; color:#64748b; padding-top:0.65rem; border-top:1px solid #f1f5f9;">
              <span style="display:inline-flex; align-items:center; gap:0.3rem;"><span style="width:11px; height:11px; border-radius:3px; background:#10b981; display:inline-block;"></span> Respondida</span>
              <span style="display:inline-flex; align-items:center; gap:0.3rem;"><span style="width:11px; height:11px; border-radius:3px; border:2px solid #4f46e5; background:#fff; display:inline-block;"></span> Actual</span>
              <span style="display:inline-flex; align-items:center; gap:0.3rem;"><span style="width:11px; height:11px; border-radius:3px; background:#e2e8f0; display:inline-block;"></span> Sin responder</span>
            </div>
          </div>
        </aside>
      </div>
    `;
  },

  renderResultsTab(examTitle) {
    const r = this.lastResult;
    if (!r) {
      return `
        <div class="ieval-card" style="text-align:center; padding:2.5rem 1.5rem;">
          <div style="font-size:2.5rem; margin-bottom:0.6rem;">📊</div>
          <h3 style="margin:0 0 0.4rem; font-weight:950;">Aún no has enviado esta prueba</h3>
          <p style="color:#64748b; margin:0 0 1.25rem;">Responde tus preguntas y pulsa <strong>Finalizar prueba</strong> para ver tu calificación.</p>
          <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.setTab('exam')">Volver a la prueba</button>
        </div>
      `;
    }

    const passed = r.pct >= 60;
    return `
      <div class="ieval-card" style="text-align:center; padding:2.2rem 1.75rem;">
        <div style="width:82px; height:82px; margin:0 auto 1rem; border-radius:50%; background:${passed ? '#dcfce7' : '#fef3c7'}; display:flex; align-items:center; justify-content:center; font-size:2.5rem;">
          ${passed ? '🏆' : '📘'}
        </div>
        <h2 style="margin:0 0 0.35rem; font-size:1.65rem; font-weight:950; color:#0f172a;">
          ${r.autoByTimeout ? 'Tiempo finalizado — Prueba enviada' : '¡Evaluación completada!'}
        </h2>
        <p style="margin:0 0 1.5rem; color:#64748b; font-size:0.96rem;">
          Resultado registrado para <strong>${this.esc(examTitle)}</strong>
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:0.9rem; max-width:560px; margin:0 auto 1.75rem;">
          <div style="padding:1rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="font-size:0.75rem; font-weight:800; color:#64748b; text-transform:uppercase;">Porcentaje</div>
            <div style="font-size:1.75rem; font-weight:950; color:#4f46e5;">${r.pct}%</div>
          </div>
          <div style="padding:1rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="font-size:0.75rem; font-weight:800; color:#64748b; text-transform:uppercase;">Aciertos</div>
            <div style="font-size:1.75rem; font-weight:950; color:#10b981;">${r.correct} / ${r.total}</div>
          </div>
          <div style="padding:1rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="font-size:0.75rem; font-weight:800; color:#64748b; text-transform:uppercase;">Puntaje</div>
            <div style="font-size:1.75rem; font-weight:950; color:#0f172a;">${r.score}</div>
          </div>
        </div>

        <div style="display:flex; justify-content:center; gap:0.85rem; flex-wrap:wrap;">
          <button type="button" class="ieval-btn-prev" onclick="window.InstitutionalExamView.restartExam()">🔄 Presentar nuevamente</button>
          <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.exitToHome()">🏠 Volver al inicio</button>
        </div>
      </div>
    `;
  },

  navIcon(name) {
    const common = 'width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="ieval-nav-ico" aria-hidden="true"';
    switch (name) {
      case 'play': return `<svg ${common}><circle cx="12" cy="12" r="9.5"/><path d="m10 8.6 5.4 3.4-5.4 3.4Z"/></svg>`;
      case 'chart': return `<svg ${common}><path d="M3.5 20.5h17"/><rect x="4.5" y="12" width="3" height="6.5" rx="0.6"/><rect x="10.5" y="8" width="3" height="10.5" rx="0.6"/><rect x="16.5" y="4" width="3" height="14.5" rx="0.6"/></svg>`;
      case 'clock': return `<svg ${common}><circle cx="12" cy="12" r="9.5"/><path d="M12 6.8V12l3.6 2.2"/></svg>`;
      case 'award': return `<svg ${common}><circle cx="12" cy="9.2" r="5.7"/><path d="m8.7 13.8-1.5 7 4.8-2.6 4.8 2.6-1.5-7"/><path d="m10 9.3 1.4 1.4 2.7-2.9"/></svg>`;
      case 'help': return `<svg ${common}><circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2"/><circle cx="12" cy="16.9" r="0.6" fill="currentColor"/></svg>`;
      case 'logout': return `<svg ${common}><path d="M9.5 20.5H5.2a1.7 1.7 0 0 1-1.7-1.7V5.2a1.7 1.7 0 0 1 1.7-1.7h4.3"/><path d="m16 16.6 4.6-4.6L16 7.4"/><path d="M20.6 12H9.5"/></svg>`;
      default: return '';
    }
  },

  renderCertificatesTab(userName) {
    const hist = this.getHistory().filter(h => Number(h.pct) >= 60);
    return `
      <div class="ieval-card">
        <h3 style="margin:0 0 1rem; font-size:1.15rem; font-weight:950;">🏅 Certificados</h3>
        ${hist.length === 0 ? `
          <p style="color:#64748b; margin:0;">Aún no tienes certificados. Apruebas una evaluación con 60% o más para obtener tu certificado.</p>
        ` : `
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:1rem;">
            ${hist.map(h => `
              <div style="padding:1.15rem 1.2rem; border-radius:18px; background:linear-gradient(135deg, #eef2ff, #f5f3ff); border:1.5px solid #c7d2fe;">
                <div style="font-size:1.6rem; margin-bottom:0.35rem;">🏅</div>
                <div style="font-weight:950; color:#0f172a; font-size:1.02rem;">${this.esc(h.examTitle)}</div>
                <div style="font-size:0.82rem; color:#475569; margin:0.2rem 0 0.55rem;">Otorgado a <strong>${this.esc(userName)}</strong> · ${new Date(h.finishedAt).toLocaleDateString()}</div>
                <span style="padding:0.28rem 0.75rem; border-radius:999px; background:#dcfce7; color:#15803d; font-weight:900; font-size:0.82rem;">${h.pct}% · ${h.correct}/${h.total} aciertos</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderHistoryTab() {
    const hist = this.getHistory();
    return `
      <div class="ieval-card">
        <h3 style="margin:0 0 1rem; font-size:1.15rem; font-weight:950;">🕒 Historial de evaluaciones</h3>
        ${hist.length === 0 ? `
          <p style="color:#64748b; margin:0;">Aún no tienes intentos registrados.</p>
        ` : `
          <div style="display:flex; flex-direction:column; gap:0.7rem;">
            ${hist.map(h => `
              <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem; padding:0.9rem 1.1rem; border-radius:14px; background:#f8fafc; border:1.5px solid #e2e8f0;">
                <div>
                  <div style="font-weight:900; color:#0f172a;">${this.esc(h.examTitle)}</div>
                  <div style="font-size:0.78rem; color:#64748b;">${new Date(h.finishedAt).toLocaleString()}</div>
                </div>
                <div style="display:flex; align-items:center; gap:0.65rem;">
                  <span style="padding:0.3rem 0.75rem; border-radius:999px; background:#eef2ff; color:#4f46e5; font-weight:900; font-size:0.84rem;">${h.pct}%</span>
                  <span style="font-weight:800; color:#10b981; font-size:0.86rem;">${h.correct}/${h.total} aciertos</span>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderHelpTab(examTitle, total) {
    return `
      <div class="ieval-card">
        <h3 style="margin:0 0 0.9rem; font-size:1.15rem; font-weight:950;">❓ Instrucciones de la prueba</h3>
        <ul style="margin:0 0 1.25rem; padding-left:1.25rem; color:#334155; line-height:1.75; font-size:0.94rem;">
          <li>Esta evaluación (<strong>${this.esc(examTitle)}</strong>) contiene <strong>${total} pregunta${total === 1 ? '' : 's'}</strong>, cada una con <strong>4 opciones de respuesta (A, B, C y D)</strong>.</li>
          <li>Selecciona tu respuesta y usa los botones <strong>← Anterior</strong> y <strong>Siguiente →</strong> para navegar libremente.</li>
          <li>También puedes hacer clic en cualquier número del panel <strong>Navegación de preguntas</strong> para saltar directamente a esa pregunta.</li>
          <li>Cuando termines, pulsa <strong>Finalizar prueba ✓</strong> en la última pregunta para registrar tu resultado.</li>
        </ul>
        <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.setTab('exam')">Volver a la prueba</button>
      </div>
    `;
  }
};

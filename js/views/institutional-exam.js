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

  setupExam(challenge) {
    this.challenge = challenge;
    this.questions = this.prepareQuestions(challenge?.questions || []);
    this.answers = {};
    this.currentIndex = 0;
    this.isPaused = false;
    this.isFinished = false;
    this.lastResult = null;
    this.totalSeconds = this.computeTotalSeconds(challenge, this.questions.length);
    this.secondsLeft = this.totalSeconds;
  },

  computeTotalSeconds(challenge, qCount) {
    const globalMin = Number(challenge?.globalTimeMinutes || 0);
    if (globalMin > 0) return globalMin * 60;
    if (challenge?.timePerQuestion && Number(challenge.timePerQuestion) > 0) {
      return Math.max(120, qCount * Number(challenge.timePerQuestion));
    }
    // Por defecto 2 minutos por pregunta (mínimo 15 min)
    return Math.max(900, qCount * 120);
  },

  start(challenge, options = {}) {
    this.stopTimer();
    this.fromGroup = !!(options && options.fromGroup);
    this.isLoadingExams = !!(options && options.isLoading);
    const isPlaceholder = !challenge || String(challenge.id || '').startsWith('pending_') || challenge.id === 'student_portal';
    this.availableExams = Array.isArray(options.availableExams)
      ? options.availableExams
      : (!isPlaceholder ? [challenge] : []);
    this.setupExam(challenge);
    this.activeTab = 'exam';
    // Flujo: lista de exámenes disponibles → pantalla "¿Estás listo?" → examen en curso
    this.phase = (options && options.autoBegin) ? 'exam' : 'list';

    // Ocultar navbar global para experiencia limpia tipo portal de evaluación
    const nav = document.getElementById('main-navbar');
    if (nav) nav.style.display = 'none';
    const vg = document.getElementById('view-game');
    if (vg) {
      document.querySelectorAll('.app-view').forEach(v => v.classList.remove('active'));
      vg.classList.add('active');
    }

    this.injectStyles();
    if (this.phase === 'exam') this.startTimer();
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  // Paso 1 → Paso 2: el estudiante elige un examen de la lista y ve "¿Estás listo?"
  selectExamToPresent(idx) {
    const ex = (this.availableExams || [])[idx];
    if (!ex) return;
    this.setupExam(ex);
    if (this.questions.length === 0) {
      alert('Este examen aún no tiene preguntas disponibles. Intenta más tarde.');
      this.phase = 'list';
      this.render();
      return;
    }
    this.phase = 'ready';
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  backToExamList() {
    this.stopTimer();
    this.phase = 'list';
    this.render();
  },

  // Paso 2 → Paso 3: "¡Vamos!" inicia el examen y el cronómetro (o retoma progreso guardado)
  beginExam() {
    const saved = this.loadInProgress(this.challenge?.id);
    if (saved && saved.totalQuestions === this.questions.length) {
      this.answers = saved.answers || {};
      this.currentIndex = Math.min(Number(saved.currentIndex || 0), Math.max(0, this.questions.length - 1));
      this.secondsLeft = Math.max(10, Number(saved.secondsLeft || this.totalSeconds));
    } else {
      this.secondsLeft = this.totalSeconds;
      this.answers = {};
      this.currentIndex = 0;
    }
    this.isPaused = false;
    this.isFinished = false;
    this.phase = 'exam';
    this.saveInProgress();
    this.startTimer();
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  getUserProgressPrefix() {
    const u = window.appState?.currentUser;
    const uid = String(u?.id || u?.email || 'anon').toLowerCase().trim();
    return `mentix_inst_eval_prog_${uid}_`;
  },

  saveInProgress() {
    if (!this.challenge || !this.challenge.id || this.isFinished || this.questions.length === 0) return;
    try {
      const key = this.getUserProgressPrefix() + String(this.challenge.id);
      localStorage.setItem(key, JSON.stringify({
        examId: this.challenge.id,
        examTitle: this.challenge.title || 'Evaluación Institucional',
        answers: this.answers || {},
        currentIndex: this.currentIndex || 0,
        answeredCount: Object.keys(this.answers || {}).length,
        totalQuestions: this.questions.length,
        secondsLeft: this.secondsLeft,
        totalSeconds: this.totalSeconds,
        updatedAt: Date.now()
      }));
    } catch (e) {}
  },

  loadInProgress(examId) {
    if (!examId) return null;
    try {
      const raw = localStorage.getItem(this.getUserProgressPrefix() + String(examId));
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },

  clearInProgress(examId) {
    if (!examId) return;
    try { localStorage.removeItem(this.getUserProgressPrefix() + String(examId)); } catch (e) {}
  },

  getAllInProgress() {
    const prefix = this.getUserProgressPrefix();
    const list = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) {
          const item = JSON.parse(localStorage.getItem(k) || 'null');
          if (item && item.examId) list.push(item);
        }
      }
    } catch (e) {}
    return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  },

  resumeExam(examId) {
    const saved = this.loadInProgress(examId);
    const target = (this.availableExams || []).find(ex => ex && String(ex.id) === String(examId))
      || (window.appRouter && typeof window.appRouter.resolveChallenge === 'function' ? window.appRouter.resolveChallenge(examId) : null)
      || (this.challenge && String(this.challenge.id) === String(examId) ? this.challenge : null);
    if (!target) {
      alert('No se encontró el examen para continuar.');
      return;
    }
    this.setupExam(target);
    if (saved) {
      this.answers = saved.answers || {};
      this.currentIndex = Math.min(Number(saved.currentIndex || 0), Math.max(0, this.questions.length - 1));
      this.secondsLeft = Math.max(10, Number(saved.secondsLeft || this.totalSeconds));
    }
    this.activeTab = 'exam';
    this.phase = 'exam';
    this.startTimer();
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  formatAvailableUntil(ex) {
    const raw = ex?.expiresAt || ex?.availableUntil || ex?._scheduledAt || '';
    if (raw) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }).replace('.', '');
      }
    }
    return 'Sin límite';
  },

  renderExamListTab() {
    const exams = this.availableExams || [];
    const esc = (s) => this.esc(s);
    const cards = exams.map((ex, idx) => {
      const qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
      const mins = Math.round(this.computeTotalSeconds(ex, qCount) / 60);
      const title = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación Institucional') : (ex.title || 'Evaluación Institucional');
      const desc = ex.description || ex.shortDescription || 'Evalúa tus conocimientos con esta prueba institucional. Lee las instrucciones y presenta tu examen cuando estés listo(a).';
      const cover = ex.banner || ex.mainImage || ex.image || 'assets/projects_ui/card_data_gov.png';
      const canStart = qCount > 0;
      const examHist = this.getHistory().filter(h => String(h.examId) === String(ex.id));
      const maxAttempts = Math.max(1, Number(ex.maxAttempts || ex.max_attempts || 1));
      const attemptsUsed = examHist.length;
      const isCompleted = attemptsUsed >= maxAttempts;
      const lastAttempt = examHist[0] || null;
      return `
        <div class="ieval-exam-card">
          <div class="ieval-exam-cover">
            <img src="${esc(cover)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" />
          </div>
          <div class="ieval-exam-body">
            <span class="ieval-exam-badge">🎓 Examen institucional${lastAttempt ? ` · Nota: ${lastAttempt.pct}%` : ''}</span>
            <h3 class="ieval-exam-title">${esc(title)}</h3>
            <p class="ieval-exam-desc">${esc(desc)}</p>
            <div class="ieval-exam-meta">
              <div class="ieval-exam-meta-item">
                ${this.metaIcon('clock')}
                <div><span>Duración</span><strong>${mins} minutos</strong></div>
              </div>
              <div class="ieval-exam-meta-item">
                ${this.metaIcon('doc')}
                <div><span>Preguntas</span><strong>${qCount}</strong></div>
              </div>
              <div class="ieval-exam-meta-item">
                ${this.metaIcon('cal')}
                <div><span>Disponible hasta</span><strong>${esc(this.formatAvailableUntil(ex))}</strong></div>
              </div>
              <div class="ieval-exam-meta-item">
                ${this.metaIcon('doc')}
                <div><span>Intentos</span><strong>${attemptsUsed} / ${maxAttempts}</strong></div>
              </div>
            </div>
          </div>
          <div class="ieval-exam-action">
            ${isCompleted ? `
              <button type="button" class="ieval-present-btn" style="background:linear-gradient(135deg,#059669,#0d9488);" onclick="window.InstitutionalExamView.setTab('results')">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <span>Consultar<br/>evaluación</span>
              </button>
            ` : `
              <button type="button" class="ieval-present-btn" ${canStart ? '' : 'disabled'} onclick="window.InstitutionalExamView.selectExamToPresent(${idx})">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z"/></svg>
                <span>${canStart ? 'Presentar<br/>examen' : 'Próximamente'}</span>
              </button>
            `}
          </div>
        </div>
      `;
    }).join('');

    const subjectNames = [...new Set(exams.map(e => e && e._groupName).filter(Boolean))];
    if (subjectNames.length === 0 && this.challenge && this.challenge._groupName) {
      subjectNames.push(this.challenge._groupName);
    }
    const neonGrads = [
      'linear-gradient(90deg, #7c3aed 0%, #2563eb 55%, #06b6d4 100%)',
      'linear-gradient(90deg, #059669 0%, #0d9488 55%, #10b981 100%)',
      'linear-gradient(90deg, #db2777 0%, #e11d48 55%, #f97316 100%)',
      'linear-gradient(90deg, #d97706 0%, #ea580c 55%, #f59e0b 100%)'
    ];
    const subjectTitleHtml = subjectNames.map((name, idx) => {
      const safe = String(name).replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
      const grad = neonGrads[idx % neonGrads.length];
      return `<span style="background:${grad}; -webkit-background-clip:text; -webkit-text-fill-color:transparent;">${safe}</span>`;
    }).join('<span style="color:#64748b; -webkit-text-fill-color:#64748b;">, </span>');
    return `
      <div class="ieval-list-head" style="align-items:baseline; flex-wrap:wrap; gap:10px;">
        <svg style="align-self:center;" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#5b3fd6" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4.5" width="16" height="17" rx="2.4"/><path d="M9 4.5V3.2h6v1.3"/><path d="m8.6 13.4 2.4 2.4 4.6-4.9"/></svg>
        ${subjectNames.length > 0
          ? `<h2 style="font-size:2.05rem; font-weight:900; letter-spacing:-0.02em; margin:0; line-height:1.15; filter:drop-shadow(0 2px 10px rgba(124,58,237,0.18));">${subjectTitleHtml}</h2><span style="font-size:1.05rem; font-weight:600; color:#475569;">· Exámenes disponibles</span>`
          : `<h2 style="margin:0;">Exámenes disponibles</h2>`}
        <span class="ieval-count-pill" style="align-self:center;">${exams.length}</span>
      </div>
      <div class="ieval-list-divider"></div>
      ${exams.length === 0 ? (this.isLoadingExams ? `
        <div class="ieval-card" style="text-align:center; padding:2.5rem 1.5rem;">
          <div style="font-size:2.2rem; margin-bottom:0.6rem;">⏳</div>
          <h3 style="margin:0 0 0.4rem;">Cargando tus exámenes...</h3>
          <p style="color:#64748b; margin:0;">Consultando tu asignatura en la base de datos.</p>
        </div>
      ` : `
        <div class="ieval-card" style="text-align:center; padding:2.5rem 1.5rem;">
          <div style="font-size:2.4rem; margin-bottom:0.6rem;">📭</div>
          <h3 style="margin:0 0 0.4rem;">No tienes exámenes disponibles por ahora</h3>
          <p style="color:#64748b; margin:0;">Cuando tu administrador o docente habilite un examen aparecerá aquí.</p>
        </div>
      `) : `<div class="ieval-exam-list">${cards}</div>`}
    `;
  },

  metaIcon(name) {
    const c = 'width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#5b3fd6" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    if (name === 'clock') return `<svg ${c}><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/></svg>`;
    if (name === 'doc') return `<svg ${c}><path d="M6.5 3h8l4 4v13.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M14.5 3v4h4"/><path d="M9 12.5h6M9 16h6"/></svg>`;
    return `<svg ${c}><rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01"/></svg>`;
  },

  renderReadyScreen() {
    const ex = this.challenge || {};
    const title = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación Institucional') : (ex.title || 'Evaluación Institucional');
    const total = this.questions.length;
    const mins = Math.round(this.totalSeconds / 60);
    return `
      <div class="ieval-ready-wrap">
        <div class="ieval-ready-card">
          <div class="ieval-ready-ico">🚀</div>
          <h2>¡Estás listo!</h2>
          <p class="ieval-ready-sub">Vas a presentar <strong>${this.esc(title)}</strong></p>
          <div class="ieval-ready-stats">
            <div><strong>${total}</strong><span>Preguntas</span></div>
            <div><strong>${mins} min</strong><span>Duración</span></div>
            <div><strong>4</strong><span>Opciones por pregunta</span></div>
          </div>
          <ul class="ieval-ready-tips">
            <li>El tiempo empieza a correr en cuanto pulses <strong>¡Vamos!</strong></li>
            <li>Puedes avanzar y retroceder entre preguntas libremente.</li>
            <li>Al terminar, pulsa <strong>Finalizar prueba</strong> para enviar tus respuestas.</li>
          </ul>
          <div class="ieval-ready-actions">
            <button type="button" class="ieval-btn-prev" onclick="window.InstitutionalExamView.backToExamList()">← Volver</button>
            <button type="button" class="ieval-go-btn" onclick="window.InstitutionalExamView.beginExam()">¡Vamos! 🚀</button>
          </div>
        </div>
      </div>
    `;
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
    this.saveInProgress();
    this.render();
  },

  goToQuestion(idx) {
    if (idx < 0 || idx >= this.questions.length) return;
    this.currentIndex = idx;
    this.activeTab = 'exam';
    this.saveInProgress();
    this.render();
  },

  prevQuestion() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.saveInProgress();
      this.render();
    }
  },

  nextQuestion() {
    if (this.currentIndex < this.questions.length - 1) {
      this.currentIndex++;
      this.saveInProgress();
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
    this.clearInProgress(this.challenge?.id);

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
      .ieval-list-head {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        margin: 0.35rem 0 0.7rem;
      }
      .ieval-list-head h2 {
        margin: 0;
        font-size: 1.45rem;
        font-weight: 950;
        color: #0f172a;
      }
      .ieval-count-pill {
        background: #ede9fe;
        color: #5b3fd6;
        font-weight: 900;
        font-size: 0.92rem;
        padding: 0.18rem 0.65rem;
        border-radius: 999px;
      }
      .ieval-list-divider {
        height: 1.5px;
        background: #e2e8f0;
        margin-bottom: 1.25rem;
      }
      .ieval-exam-list {
        display: flex;
        flex-direction: column;
        gap: 1.15rem;
      }
      .ieval-exam-card {
        background: #ffffff;
        border: 1.5px solid #e2e8f0;
        border-radius: 24px;
        padding: 1rem 1.25rem 1rem 1rem;
        display: flex;
        align-items: center;
        gap: 1.35rem;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.06);
      }
      .ieval-exam-cover {
        width: 245px;
        height: 165px;
        border-radius: 18px;
        overflow: hidden;
        flex-shrink: 0;
        background: #0f172a;
        border: 2px solid #e0e7ff;
      }
      .ieval-exam-cover img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      .ieval-exam-body {
        flex: 1;
        min-width: 0;
      }
      .ieval-exam-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.25rem 0.78rem;
        border-radius: 999px;
        background: #ede9fe;
        color: #5b3fd6;
        font-size: 0.8rem;
        font-weight: 850;
        margin-bottom: 0.45rem;
      }
      .ieval-exam-title {
        margin: 0 0 0.35rem;
        font-size: 1.45rem;
        font-weight: 950;
        color: #0f172a;
        line-height: 1.2;
      }
      .ieval-exam-desc {
        margin: 0 0 0.95rem;
        font-size: 0.9rem;
        color: #475569;
        line-height: 1.45;
      }
      .ieval-exam-meta {
        display: flex;
        align-items: center;
        gap: 1.5rem;
        flex-wrap: wrap;
        padding-top: 0.75rem;
        border-top: 1px solid #f1f5f9;
      }
      .ieval-exam-meta-item {
        display: flex;
        align-items: center;
        gap: 0.55rem;
      }
      .ieval-exam-meta-item span {
        display: block;
        font-size: 0.76rem;
        color: #64748b;
        font-weight: 700;
      }
      .ieval-exam-meta-item strong {
        display: block;
        font-size: 0.95rem;
        color: #0f172a;
        font-weight: 900;
      }
      .ieval-exam-action {
        flex-shrink: 0;
      }
      .ieval-present-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.95rem 1.45rem;
        border-radius: 18px;
        border: none;
        background: linear-gradient(135deg, #5b3fd6 0%, #4338ca 100%);
        color: #ffffff;
        font-size: 1rem;
        font-weight: 900;
        line-height: 1.15;
        text-align: left;
        cursor: pointer;
        box-shadow: 0 10px 24px rgba(79, 70, 229, 0.35);
        transition: transform 0.14s ease, box-shadow 0.14s ease;
      }
      .ieval-present-btn:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 14px 28px rgba(79, 70, 229, 0.45);
      }
      .ieval-present-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .ieval-ready-wrap {
        display: flex;
        justify-content: center;
        padding: 1rem 0;
      }
      .ieval-ready-card {
        width: 100%;
        max-width: 560px;
        background: #ffffff;
        border: 2px solid #c7d2fe;
        border-radius: 26px;
        padding: 2.25rem 2rem;
        text-align: center;
        box-shadow: 0 18px 46px rgba(79, 70, 229, 0.14);
      }
      .ieval-ready-ico { font-size: 3.1rem; margin-bottom: 0.5rem; }
      .ieval-ready-card h2 {
        margin: 0 0 0.35rem;
        font-size: 1.85rem;
        font-weight: 950;
        color: #0f172a;
      }
      .ieval-ready-sub {
        margin: 0 0 1.25rem;
        color: #475569;
        font-size: 0.98rem;
      }
      .ieval-ready-stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0.75rem;
        margin-bottom: 1.25rem;
      }
      .ieval-ready-stats > div {
        background: #f8fafc;
        border: 1.5px solid #e2e8f0;
        border-radius: 16px;
        padding: 0.75rem 0.5rem;
      }
      .ieval-ready-stats strong {
        display: block;
        font-size: 1.35rem;
        font-weight: 950;
        color: #4f46e5;
      }
      .ieval-ready-stats span {
        font-size: 0.78rem;
        color: #64748b;
        font-weight: 700;
      }
      .ieval-ready-tips {
        text-align: left;
        margin: 0 0 1.5rem;
        padding-left: 1.2rem;
        color: #334155;
        font-size: 0.9rem;
        line-height: 1.65;
      }
      .ieval-ready-actions {
        display: flex;
        gap: 0.75rem;
        justify-content: center;
      }
      .ieval-go-btn {
        flex: 1;
        max-width: 240px;
        padding: 0.95rem 1.5rem;
        border-radius: 999px;
        border: none;
        background: linear-gradient(135deg, #4f46e5, #7c3aed);
        color: #ffffff;
        font-size: 1.08rem;
        font-weight: 950;
        cursor: pointer;
        box-shadow: 0 10px 24px rgba(79, 70, 229, 0.35);
      }
      .ieval-hero-v2 {
        background:
          radial-gradient(circle at 82% 20%, rgba(168, 85, 247, 0.55) 0%, transparent 45%),
          radial-gradient(circle at 12% 85%, rgba(56, 189, 248, 0.25) 0%, transparent 45%),
          linear-gradient(125deg, #241b6d 0%, #2b1e78 48%, #4c1d95 100%);
        border-radius: 26px;
        min-height: 220px;
        padding: 0 2.25rem 0 0;
        margin-bottom: 1.6rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
        color: #ffffff;
        box-shadow: 0 16px 38px rgba(30, 27, 75, 0.28);
        position: relative;
        overflow: hidden;
      }
      .ieval-hero-v2-left {
        display: flex;
        align-items: center;
        gap: 1.35rem;
        min-width: 0;
        flex: 1;
        align-self: stretch;
      }
      .ieval-hero-v2-avatar {
        width: 240px;
        min-height: 220px;
        align-self: stretch;
        flex-shrink: 0;
        position: relative;
        background: transparent;
        border: none;
        padding: 0;
        box-shadow: none;
      }
      @keyframes ievalHeroFloat {
        0%, 100% { transform: translateY(2px) rotate(-1.5deg) scale(1.03); filter: drop-shadow(0 6px 18px rgba(99,102,241,0.45)) brightness(1); }
        25% { transform: translateY(-9px) rotate(1.8deg) scale(1.08); filter: drop-shadow(0 16px 30px rgba(168,85,247,0.72)) brightness(1.06); }
        50% { transform: translateY(-3px) rotate(-0.8deg) scale(1.05); filter: drop-shadow(0 10px 24px rgba(56,189,248,0.6)) brightness(1.03); }
        75% { transform: translateY(-11px) rotate(2.2deg) scale(1.09); filter: drop-shadow(0 18px 34px rgba(168,85,247,0.8)) brightness(1.08); }
      }
      .ieval-hero-v2-avatar::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent 48%, #271d73 96%);
        pointer-events: none;
      }
      .ieval-hero-v2-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center top;
        display: block;
        animation: ievalHeroFloat 2.4s ease-in-out infinite;
        will-change: transform, filter;
      }
      .ieval-hero-v2-copy h2 {
        margin: 0.5rem 0 0.45rem;
        font-size: clamp(1.85rem, 3vw, 2.55rem);
        font-weight: 950;
        line-height: 1.12;
        color: #ffffff;
      }
      .ieval-hero-v2-copy p {
        margin: 0;
        font-size: 1.1rem;
        font-weight: 600;
        color: #f1f5f9 !important;
        line-height: 1.45;
      }
      .ieval-hero-v2-pill {
        display: inline-flex;
        align-items: center;
        padding: 0.34rem 1rem;
        border-radius: 999px;
        background: rgba(0, 255, 136, 0.12);
        border: 1.5px solid rgba(0, 255, 136, 0.55);
        font-size: 0.96rem;
        font-weight: 900;
        color: #00ff88;
        text-shadow: 0 0 12px rgba(0, 255, 136, 0.7);
        letter-spacing: 0.2px;
      }
      .ieval-hero-v2-check {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #22c55e;
        color: #052e16;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.78rem;
        font-weight: 950;
      }
      .ieval-hero-v2-shine {
        color: #facc15;
        text-decoration: underline;
        text-decoration-color: #facc15;
        text-underline-offset: 5px;
      }
      .ieval-hero-v2-cards {
        display: flex;
        align-items: stretch;
        gap: 0.75rem;
        flex-shrink: 0;
        --ieval-neon: #00f5d4;
        --ieval-neon-glow: rgba(0, 245, 212, 0.45);
      }
      .ieval-hero-v2-cards[data-phase="ready"] {
        --ieval-neon: #facc15;
        --ieval-neon-glow: rgba(250, 204, 21, 0.48);
      }
      .ieval-hero-v2-cards[data-phase="exam"] {
        --ieval-neon: #00ff88;
        --ieval-neon-glow: rgba(0, 255, 136, 0.48);
      }
      .ieval-hero-v2-mini {
        width: 128px;
        padding: 1rem 0.65rem;
        border-radius: 20px;
        background: linear-gradient(155deg, rgba(255, 255, 255, 0.14) 0%, rgba(15, 23, 42, 0.48) 100%);
        border: 1.5px solid var(--ieval-neon);
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35), 0 0 18px var(--ieval-neon-glow), inset 0 1px 0 rgba(255, 255, 255, 0.25);
        backdrop-filter: blur(10px);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        text-align: center;
        font-size: 0.88rem;
        font-weight: 800;
        line-height: 1.25;
        color: #ffffff;
        text-shadow: 0 0 10px var(--ieval-neon-glow);
        transition: transform 0.18s ease, box-shadow 0.18s ease;
      }
      .ieval-hero-v2-mini:hover {
        transform: translateY(-3px);
        box-shadow: 0 14px 28px rgba(0, 0, 0, 0.4), 0 0 26px var(--ieval-neon-glow);
      }
      .ieval-mini-3d {
        width: 40px;
        height: 40px;
        object-fit: contain;
        filter: drop-shadow(0 4px 10px var(--ieval-neon-glow));
      }
      @media (max-width: 960px) {
        .ieval-hero-v2 { flex-direction: column; align-items: stretch; padding: 1.15rem; }
        .ieval-hero-v2-cards { justify-content: space-between; }
        .ieval-hero-v2-mini { flex: 1; width: auto; }
        .ieval-exam-card { flex-direction: column; align-items: stretch; padding: 1rem; }
        .ieval-exam-cover { width: 100%; height: 170px; }
        .ieval-present-btn { width: 100%; justify-content: center; }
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
              <div class="ieval-brand-title">MENTIX</div>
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
          <button type="button" class="ieval-nav-btn ${this.activeTab === 'invitations' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('invitations')">
            ${this.navIcon('mail')}<span>Invitaciones</span>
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

          <!-- Banner Principal Mejorado en HTML/CSS (sin fondo blanco, texto real) -->
          <div class="ieval-hero-v2">
            <div class="ieval-hero-v2-left">
              <div class="ieval-hero-v2-avatar">
                <img src="assets/student_portal_banner_group.jpg" alt="Estudiantes" style="object-fit:cover;object-position:left center;" />
              </div>
              <div class="ieval-hero-v2-copy">
                <div class="ieval-hero-v2-pill">
                  <span>Tu prueba está lista</span>
                </div>
                <h2>¡Es tu momento de <span class="ieval-hero-v2-shine">brillar!</span></h2>
                <p>Lee las instrucciones, verifica el tiempo y avanza pregunta por pregunta.</p>
              </div>
            </div>
            <div class="ieval-hero-v2-cards" data-phase="${this.phase || 'list'}">
              <div class="ieval-hero-v2-mini">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="40" height="40" class="ieval-mini-3d" />
                <span>Lee las<br/>instrucciones</span>
              </div>
              <div class="ieval-hero-v2-mini">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Stopwatch/3D/stopwatch_3d.png" alt="" width="40" height="40" class="ieval-mini-3d" />
                <span>Controla<br/>tu tiempo</span>
              </div>
              <div class="ieval-hero-v2-mini">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Chart%20increasing/3D/chart_increasing_3d.png" alt="" width="40" height="40" class="ieval-mini-3d" />
                <span>Avanza<br/>a tu ritmo</span>
              </div>
            </div>
          </div>

          ${this.activeTab === 'exam' ? (this.phase === 'list' ? this.renderExamListTab() : (this.phase === 'ready' ? this.renderReadyScreen() : this.renderExamTab(examTitle, total, answeredCount, progressPct, answeredPct))) : ''}
          ${this.activeTab === 'results' ? this.renderResultsTab(examTitle) : ''}
          ${this.activeTab === 'history' ? this.renderHistoryTab() : ''}
          ${this.activeTab === 'certificates' ? this.renderCertificatesTab(userName) : ''}
          ${this.activeTab === 'invitations' ? this.renderInvitationsTab() : ''}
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
    const u = window.appState?.currentUser || { name: 'Estudiante' };
    const hist = this.getHistory();
    const inProg = this.getAllInProgress();
    const allResults = hist.slice();
    const toGrade10 = (pct) => (Math.round((Number(pct || 0) / 10) * 10) / 10).toFixed(1);

    const totalExams = allResults.length;
    const avgPct = totalExams > 0 ? Math.round(allResults.reduce((a, b) => a + Number(b.pct || 0), 0) / totalExams) : 0;
    const bestPct = totalExams > 0 ? Math.max(...allResults.map(h => Number(h.pct || 0))) : 0;
    const totalCorrect = allResults.reduce((a, b) => a + Number(b.correct || 0), 0);
    const totalQuestions = allResults.reduce((a, b) => a + Number(b.total || 0), 0);
    const avgGrade = toGrade10(avgPct);

    return `
      <div class="ieval-card" style="margin-bottom:1.15rem;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.1rem;">
          <div>
            <h3 style="margin:0; font-size:1.25rem; font-weight:950; color:#0f172a;">📊 Mis Resultados — ${this.esc(u.name || 'Estudiante')}</h3>
            <p style="margin:0.2rem 0 0; font-size:0.86rem; color:#64748b;">Resumen individual de calificaciones, progreso y desempeño en tus evaluaciones.</p>
          </div>
          <span style="padding:0.35rem 0.85rem; border-radius:999px; background:#eef2ff; color:#4f46e5; font-weight:900; font-size:0.84rem;">
            ${totalExams} ${totalExams === 1 ? 'evaluación completada' : 'evaluaciones completadas'}
          </span>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:0.85rem; margin-bottom:1.15rem;">
          <div style="padding:1rem; border-radius:16px; background:linear-gradient(135deg,#eef2ff,#ffffff); border:1.5px solid #c7d2fe;">
            <div style="font-size:0.74rem; font-weight:850; color:#6366f1; text-transform:uppercase;">Promedio General</div>
            <div style="font-size:1.7rem; font-weight:950; color:#4f46e5;">${avgPct}%</div>
            <div style="font-size:0.78rem; font-weight:800; color:#64748b;">Nota: ${avgGrade} / 10</div>
          </div>
          <div style="padding:1rem; border-radius:16px; background:linear-gradient(135deg,#ecfdf5,#ffffff); border:1.5px solid #a7f3d0;">
            <div style="font-size:0.74rem; font-weight:850; color:#059669; text-transform:uppercase;">Mejor Calificación</div>
            <div style="font-size:1.7rem; font-weight:950; color:#059669;">${bestPct}%</div>
            <div style="font-size:0.78rem; font-weight:800; color:#64748b;">Nota: ${toGrade10(bestPct)} / 10</div>
          </div>
          <div style="padding:1rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="font-size:0.74rem; font-weight:850; color:#64748b; text-transform:uppercase;">Aciertos Totales</div>
            <div style="font-size:1.7rem; font-weight:950; color:#0f172a;">${totalCorrect}/${totalQuestions}</div>
            <div style="font-size:0.78rem; font-weight:800; color:#64748b;">Respuestas correctas</div>
          </div>
          <div style="padding:1rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="font-size:0.74rem; font-weight:850; color:#64748b; text-transform:uppercase;">En Progreso</div>
            <div style="font-size:1.7rem; font-weight:950; color:#d97706;">${inProg.length}</div>
            <div style="font-size:0.78rem; font-weight:800; color:#64748b;">Por terminar</div>
          </div>
        </div>

        <div style="margin-bottom:0.4rem;">
          <div style="display:flex; justify-content:space-between; font-size:0.8rem; font-weight:800; color:#475569; margin-bottom:0.3rem;">
            <span>Progreso de desempeño</span>
            <span>${avgPct}%</span>
          </div>
          <div style="height:9px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
            <div style="width:${avgPct}%; height:100%; background:linear-gradient(90deg,#4f46e5,#10b981); border-radius:999px;"></div>
          </div>
        </div>
      </div>

      <div class="ieval-card">
        <h3 style="margin:0 0 0.9rem; font-size:1.1rem; font-weight:950; color:#0f172a;">📝 Calificaciones por Examen</h3>
        ${allResults.length === 0 ? `
          <div style="text-align:center; padding:1.75rem 1rem; color:#64748b;">
            <p style="margin:0 0 1rem;">Aún no tienes calificaciones registradas. Completa una prueba para ver tu nota aquí.</p>
            <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.setTab('exam')">Ir a Presentar prueba</button>
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${allResults.map(h => {
              const pct = Number(h.pct || 0);
              const passed = pct >= 60;
              const grade10 = h.teacherGrade !== undefined ? h.teacherGrade : toGrade10(pct);
              return `
                <div style="padding:1rem 1.15rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.85rem;">
                  <div>
                    <div style="font-weight:950; color:#0f172a; font-size:1rem;">${this.esc(h.examTitle)}</div>
                    <div style="font-size:0.78rem; color:#64748b; margin-top:0.15rem;">
                      ${new Date(h.finishedAt).toLocaleString()} · ${h.correct}/${h.total} aciertos · Puntaje ${h.score || 0}
                    </div>
                    ${h.teacherComment ? `<div style="margin-top:0.35rem; font-size:0.82rem; color:#4338ca; font-weight:750;">💬 Profesor: ${this.esc(h.teacherComment)}</div>` : ''}
                  </div>
                  <div style="display:flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
                    <span style="padding:0.32rem 0.78rem; border-radius:999px; background:#eef2ff; color:#4f46e5; font-weight:900; font-size:0.85rem;">${pct}%</span>
                    <span style="padding:0.32rem 0.78rem; border-radius:999px; background:#ffffff; border:1.5px solid #cbd5e1; color:#0f172a; font-weight:900; font-size:0.85rem;">Nota: ${grade10} / 10</span>
                    <span style="padding:0.32rem 0.78rem; border-radius:999px; background:${passed ? '#dcfce7' : '#fee2e2'}; color:${passed ? '#15803d' : '#b91c1c'}; font-weight:900; font-size:0.82rem;">${passed ? '✓ Aprobado' : '✕ Reprobado'}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderInvitationsTab() {
    setTimeout(() => this.loadPendingInvitations(), 0);
    return `
      <div class="ieval-card" style="max-width:760px; margin:0 auto;">
        <div style="display:flex; align-items:center; gap:12px; margin-bottom:1.25rem;">
          <div style="width:46px; height:46px; border-radius:14px; background:linear-gradient(135deg,#6366f1,#8b5cf6); color:#fff; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
            ${this.navIcon('mail')}
          </div>
          <div>
            <h2 style="margin:0; font-size:1.35rem; font-weight:800; color:#0f172a;">Invitaciones a asignaturas</h2>
            <p style="margin:2px 0 0; color:#64748b; font-size:0.92rem;">Acepta o rechaza las invitaciones enviadas por tus docentes.</p>
          </div>
        </div>
        <div id="ieval-invitations-list">
          <div style="padding:1.5rem; text-align:center; color:#64748b;">⏳ Cargando invitaciones...</div>
        </div>
      </div>
    `;
  },

  async loadPendingInvitations() {
    const listEl = document.getElementById('ieval-invitations-list');
    if (!listEl) return;
    const u = window.appState?.currentUser || {};
    const email = String(u.email || '').toLowerCase().trim();
    if (!email || !window.supabaseService?.client) {
      listEl.innerHTML = `<div style="padding:1.5rem; text-align:center; color:#64748b;">📭 No tienes invitaciones pendientes por ahora.</div>`;
      return;
    }
    try {
      const { data: invites, error } = await window.supabaseService.client
        .from('subject_invitations')
        .select('*')
        .eq('student_email', email)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error || !Array.isArray(invites) || invites.length === 0) {
        listEl.innerHTML = `<div style="padding:1.5rem; text-align:center; color:#64748b;">📭 No tienes invitaciones pendientes por ahora.</div>`;
        return;
      }
      const subjIds = [...new Set(invites.map(i => String(i.subject_id || '')).filter(Boolean))];
      let subjMap = {};
      if (subjIds.length > 0) {
        const { data: subjs } = await window.supabaseService.client
          .from('subjects')
          .select('id, name, level, access_code')
          .in('id', subjIds);
        if (Array.isArray(subjs)) subjs.forEach(s => { subjMap[String(s.id)] = s; });
      }
      listEl.innerHTML = invites.map(inv => {
        const subj = subjMap[String(inv.subject_id)] || {};
        const sName = String(subj.name || inv.subject_name || 'Nueva Asignatura').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
        const sLevel = String(subj.level || 'Asignatura').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
        return `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap; padding:1rem 1.25rem; border:1.5px solid #e2e8f0; border-radius:16px; margin-bottom:0.85rem; background:#f8fafc;">
            <div>
              <div style="font-size:1.1rem; font-weight:800; color:#0f172a;">${sName}</div>
              <div style="font-size:0.85rem; color:#64748b; margin-top:2px;">${sLevel} · Invitación pendiente</div>
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" onclick="window.InstitutionalExamView.respondInvitation('${inv.id}', '${inv.subject_id}', true)" style="padding:0.6rem 1.2rem; border-radius:10px; border:none; background:linear-gradient(135deg,#6366f1,#7c3aed); color:#fff; font-weight:700; cursor:pointer;">Unirse</button>
              <button type="button" onclick="window.InstitutionalExamView.respondInvitation('${inv.id}', '${inv.subject_id}', false)" style="padding:0.6rem 1.1rem; border-radius:10px; border:1.5px solid #cbd5e1; background:#fff; color:#475569; font-weight:700; cursor:pointer;">Rechazar</button>
            </div>
          </div>
        `;
      }).join('');
    } catch (e) {
      listEl.innerHTML = `<div style="padding:1.5rem; text-align:center; color:#64748b;">📭 No tienes invitaciones pendientes por ahora.</div>`;
    }
  },

  async respondInvitation(inviteId, subjectId, accept) {
    if (!window.supabaseService?.client) return;
    const u = window.appState?.currentUser || {};
    try {
      await window.supabaseService.client
        .from('subject_invitations')
        .update({ status: accept ? 'accepted' : 'rejected' })
        .eq('id', inviteId);
      if (accept) {
        if (typeof window.supabaseService.enrollStudentInSubject === 'function') {
          await window.supabaseService.enrollStudentInSubject(subjectId, u);
        }
        const res = await window.supabaseService.getAssignedExamsForStudentSubject('', subjectId, u.email || '');
        u.groupId = subjectId;
        if (res?.subject?.access_code) u.groupCode = res.subject.access_code;
        if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
        const examsList = Array.isArray(res?.exams) ? res.exams : [];
        const fallbackObj = examsList[0] || { id: 'pending_empty', title: res?.subject?.name || 'Asignatura', _groupName: res?.subject?.name || 'Asignatura', questions: [] };
        this.start(fallbackObj, { fromGroup: true, availableExams: examsList, isLoading: false });
      } else {
        this.loadPendingInvitations();
      }
    } catch (e) {}
  },

  navIcon(name) {
    const common = 'width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="ieval-nav-ico" aria-hidden="true"';
    switch (name) {
      case 'play': return `<svg ${common}><circle cx="12" cy="12" r="9.5"/><path d="m10 8.6 5.4 3.4-5.4 3.4Z"/></svg>`;
      case 'chart': return `<svg ${common}><path d="M3.5 20.5h17"/><rect x="4.5" y="12" width="3" height="6.5" rx="0.6"/><rect x="10.5" y="8" width="3" height="10.5" rx="0.6"/><rect x="16.5" y="4" width="3" height="14.5" rx="0.6"/></svg>`;
      case 'clock': return `<svg ${common}><circle cx="12" cy="12" r="9.5"/><path d="M12 6.8V12l3.6 2.2"/></svg>`;
      case 'award': return `<svg ${common}><circle cx="12" cy="9.2" r="5.7"/><path d="m8.7 13.8-1.5 7 4.8-2.6 4.8 2.6-1.5-7"/><path d="m10 9.3 1.4 1.4 2.7-2.9"/></svg>`;
      case 'mail': return `<svg ${common}><rect x="2.5" y="4.5" width="19" height="15" rx="2.8"/><path d="m21 7-9 5.8L3 7"/></svg>`;
      case 'help': return `<svg ${common}><circle cx="12" cy="12" r="9.5"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2"/><circle cx="12" cy="16.9" r="0.6" fill="currentColor"/></svg>`;
      case 'logout': return `<svg ${common}><path d="M9.5 20.5H5.2a1.7 1.7 0 0 1-1.7-1.7V5.2a1.7 1.7 0 0 1 1.7-1.7h4.3"/><path d="m16 16.6 4.6-4.6L16 7.4"/><path d="M20.6 12H9.5"/></svg>`;
      default: return '';
    }
  },

  renderCertificatesTab(userName) {
    const hist = this.getHistory();
    const earned = hist;

    const isFemaleName = (fullName) => {
      const first = String(fullName || '').trim().split(/\s+/)[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!first) return false;
      const maleExceptions = new Set(['luca', 'joshua', 'borja', 'bautista', 'mustafa', 'misael']);
      if (maleExceptions.has(first)) return false;
      const femaleNonA = new Set(['belen', 'carmen', 'rocio', 'pilar', 'mercedes', 'dolores', 'luz', 'sol', 'mar', 'flor', 'paz', 'beatriz', 'raquel', 'esther', 'ester', 'ruth', 'noemi', 'abigail', 'ines', 'iris', 'ingrid', 'astrid', 'liz', 'yuli', 'yuliet', 'karen', 'katherine', 'stephanie', 'nicole', 'michelle', 'melanie', 'natalie', 'valerie', 'zoe', 'chloe', 'eimy', 'amy', 'emily', 'ashley', 'kimberly', 'kelly', 'jennifer', 'stephany', 'wendy', 'cindy', 'nancy', 'mary', 'lizeth', 'lisseth', 'janeth', 'margaret', 'elizabeth', 'sarah', 'edith', 'judith', 'miriam', 'yamile', 'yurani', 'leidy', 'lady', 'deisy', 'daisy', 'angie', 'jenny', 'shirley', 'vivian', 'solange', 'giselle', 'araceli', 'aylen', 'maylen']);
      return first.endsWith('a') || femaleNonA.has(first);
    };
    const fem = isFemaleName(userName);

    const TIERS = [
      { min: 100, max: 100, level: 'LEYENDA',                           range: '100%',     bg: 'linear-gradient(155deg,#06b6d4 0%,#0284c7 55%,#0c4a6e 100%)', border: '#00f5d4', glow: 'rgba(0,245,212,0.5)',   pillBg: '#cffafe', pillColor: '#155e75', msg: (t) => `¡Perfección absoluta! Eres leyenda en ${t}` },
      { min: 95,  max: 99,  level: fem ? 'MAESTRA' : 'MAESTRO',         range: '95–99%',   bg: 'linear-gradient(155deg,#f59e0b 0%,#b45309 55%,#78350f 100%)', border: '#fde047', glow: 'rgba(250,204,21,0.5)',  pillBg: '#fef3c7', pillColor: '#92400e', msg: (t) => `¡Felicidades, eres ${fem ? 'maestra' : 'maestro'} en ${t}!` },
      { min: 90,  max: 94,  level: fem ? 'EXPERTA' : 'EXPERTO',         range: '90–94%',   bg: 'linear-gradient(155deg,#a855f7 0%,#7e22ce 55%,#3b0764 100%)', border: '#e879f9', glow: 'rgba(232,121,249,0.5)', pillBg: '#f3e8ff', pillColor: '#6b21a8', msg: (t) => `¡Felicidades, eres ${fem ? 'experta' : 'experto'} en el tema de ${t}!` },
      { min: 85,  max: 89,  level: 'ESPECIALISTA', range: '85–89%',   bg: 'linear-gradient(155deg,#2563eb 0%,#1d4ed8 55%,#1e1b4b 100%)', border: '#38bdf8', glow: 'rgba(56,189,248,0.5)',  pillBg: '#dbeafe', pillColor: '#1e40af', msg: (t) => `¡Sobresaliente! Eres especialista en ${t}` },
      { min: 80,  max: 84,  level: fem ? 'AVANZADA' : 'AVANZADO',       range: '80–84%',   bg: 'linear-gradient(155deg,#6366f1 0%,#4338ca 55%,#1e1b4b 100%)', border: '#818cf8', glow: 'rgba(129,140,248,0.5)', pillBg: '#e0e7ff', pillColor: '#3730a3', msg: (t) => `¡Excelente! Pasaste con nivel avanzado en ${t}` },
      { min: 75,  max: 79,  level: fem ? 'DESTACADA' : 'DESTACADO',     range: '75–79%',   bg: 'linear-gradient(155deg,#14b8a6 0%,#0f766e 55%,#134e4a 100%)', border: '#2dd4bf', glow: 'rgba(45,212,191,0.5)',  pillBg: '#ccfbf1', pillColor: '#115e59', msg: (t) => `¡Muy bien! Desempeño destacado en ${t}` },
      { min: 70,  max: 74,  level: 'COMPETENTE',                        range: '70–74%',   bg: 'linear-gradient(155deg,#10b981 0%,#059669 55%,#064e3b 100%)', border: '#34d399', glow: 'rgba(52,211,153,0.5)',  pillBg: '#dcfce7', pillColor: '#166534', msg: (t) => `¡Buen trabajo! Nivel competente en ${t}` },
      { min: 65,  max: 69,  level: fem ? 'INTERMEDIA' : 'INTERMEDIO',   range: '65–69%',   bg: 'linear-gradient(155deg,#84cc16 0%,#4d7c0f 55%,#365314 100%)', border: '#bef264', glow: 'rgba(190,242,100,0.45)',pillBg: '#ecfccb', pillColor: '#3f6212', msg: (t) => `¡Pasaste el examen de ${t}!` },
      { min: 60,  max: 64,  level: fem ? 'APROBADA' : 'APROBADO',       range: '60–64%',   bg: 'linear-gradient(155deg,#ec4899 0%,#be185d 55%,#831843 100%)', border: '#f472b6', glow: 'rgba(244,114,182,0.45)',pillBg: '#fce7f3', pillColor: '#9d174d', msg: (t) => `¡Prueba aprobada en ${t}! Sigue subiendo` },
      { min: 0,   max: 59,  level: 'EN PROGRESO',                        range: '0–59%',    bg: 'linear-gradient(155deg,#3b82f6 0%,#1e40af 55%,#172554 100%)', border: '#60a5fa', glow: 'rgba(59,130,246,0.38)', pillBg: '#dbeafe', pillColor: '#1e3a8a', msg: (t) => `¡Sigue practicando ${t} para subir de nivel!` }
    ];

    const getTier = (pct) => {
      const p = Number(pct || 0);
      return TIERS.find(t => p >= t.min && p <= t.max) || TIERS[TIERS.length - 1];
    };

    const hexBadge = (t, centerTitle, size = 400, certData = null) => {
      const h = Math.round(size * 1.15);
      if (certData) {
        const grade10 = (Number(certData.pct || 0) / 10).toFixed(1);
        const crown3D = `<svg width="44" height="32" viewBox="0 0 48 34" style="filter:drop-shadow(0 5px 6px rgba(0,0,0,0.5));"><defs><linearGradient id="cg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="35%" stop-color="#fde047"/><stop offset="75%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient><radialGradient id="cgGem" cx="35%" cy="30%" r="65%"><stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1d4ed8"/></radialGradient></defs><path d="M5 25L2 8l12 9 10-13 10 13 12-9-3 17H5z" fill="url(#cg1)" stroke="#fef9c3" stroke-width="1.4" stroke-linejoin="round"/><rect x="5" y="25" width="38" height="5" rx="2.5" fill="url(#cg1)" stroke="#fef08a" stroke-width="1"/><circle cx="24" cy="17" r="2.6" fill="url(#cgGem)"/><circle cx="13" cy="20" r="2" fill="url(#cgGem)"/><circle cx="35" cy="20" r="2" fill="url(#cgGem)"/></svg>`;
        const brain3D = `<svg width="46" height="40" viewBox="0 0 40 36" style="filter:drop-shadow(0 5px 8px rgba(0,0,0,0.55));"><defs><radialGradient id="brL" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="40%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1e3a8a"/></radialGradient><radialGradient id="brR" cx="32%" cy="28%" r="70%"><stop offset="0%" stop-color="#fae8ff"/><stop offset="40%" stop-color="#c084fc"/><stop offset="100%" stop-color="#701a75"/></radialGradient></defs><path d="M19.5 5C14.5 5 11 8 10.5 12 6.8 12.8 4.5 15.8 4.5 19.5c0 3 1.8 5.5 4.4 6.7.5 3.2 3.3 5.3 6.6 5.3 1.6 0 3-.6 4-1.6V5z" fill="url(#brL)" stroke="#e0f2fe" stroke-width="1.2"/><path d="M20.5 5C25.5 5 29 8 29.5 12c3.7.8 6 3.8 6 7.5 0 3-1.8 5.5-4.4 6.7-.5 3.2-3.3 5.3-6.6 5.3-1.6 0-3-.6-4-1.6V5z" fill="url(#brR)" stroke="#fae8ff" stroke-width="1.2"/><path d="M12.5 14.5c2 .6 3.2 2 3.2 3.8M11 21.5c1.8-.4 3.2.5 3.8 2M27.5 14.5c-2 .6-3.2 2-3.2 3.8M29 21.5c-1.8-.4-3.2.5-3.8 2" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.85"/></svg>`;
        const trophy3D = `<svg width="26" height="26" viewBox="0 0 28 28" style="filter:drop-shadow(0 4px 5px rgba(0,0,0,0.5));"><defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="35%" stop-color="#fde047"/><stop offset="75%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#78350f"/></linearGradient></defs><path d="M7 4h14v6a7 7 0 01-14 0V4z" fill="url(#tg)" stroke="#fef9c3" stroke-width="1"/><path d="M3 6h4v4a4 4 0 01-4-4zm18 0h4a4 4 0 01-4 4V6z" fill="none" stroke="url(#tg)" stroke-width="2.2"/><rect x="12.5" y="16.5" width="3" height="4.5" fill="url(#tg)"/><rect x="8.5" y="21" width="11" height="3" rx="1.2" fill="url(#tg)" stroke="#fef08a" stroke-width="0.8"/></svg>`;
        return `
          <div style="position:relative; width:${size}px; max-width:100%; min-height:${h}px; margin:0 auto; filter:drop-shadow(0 18px 28px ${t.glow}) drop-shadow(0 6px 0 rgba(15,23,42,0.35));">
            <svg viewBox="0 0 360 414" preserveAspectRatio="none" shape-rendering="geometricPrecision" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2;">
              <defs>
                <linearGradient id="goldBlueBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#fef08a"/>
                  <stop offset="25%" stop-color="#f59e0b"/>
                  <stop offset="50%" stop-color="#38bdf8"/>
                  <stop offset="75%" stop-color="#fbbf24"/>
                  <stop offset="100%" stop-color="#b45309"/>
                </linearGradient>
              </defs>
              <polygon points="180,6 354,72 354,342 180,408 6,342 6,72" fill="none" stroke="url(#goldBlueBorder)" stroke-width="11" stroke-linejoin="round"/>
            </svg>
            <div style="position:relative; z-index:1; width:100%; height:100%; min-height:${h}px; clip-path:polygon(50% 1.5%, 98.5% 17.5%, 98.5% 82.5%, 50% 98.5%, 1.5% 82.5%, 1.5% 17.5%); background:radial-gradient(circle at 28% 18%, rgba(255,255,255,0.28) 0%, transparent 52%), ${t.bg}; color:#ffffff; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:2.6rem 2.2rem; box-sizing:border-box; text-align:center; gap:0.42rem; font-family:'Georgia', 'Times New Roman', serif; text-shadow:0 2px 6px rgba(0,0,0,0.45);">
              ${crown3D}
              <div style="display:flex; align-items:center; gap:0.55rem; font-family:'Inter', system-ui, sans-serif; font-size:1.3rem; font-weight:950; letter-spacing:3px;">
                ${brain3D}
                <span>MENTIX<sup style="font-size:0.62rem; opacity:0.9;">®</sup></span>
              </div>
              <div style="background:linear-gradient(180deg,#fef08a 0%,#f59e0b 65%,#b45309 100%); color:#451a03; font-family:'Georgia', serif; font-size:0.72rem; font-weight:900; letter-spacing:1.6px; padding:0.28rem 1.15rem; border-radius:999px; box-shadow:0 4px 10px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.7); text-shadow:none; margin:0.1rem 0;">INSIGNIA OFICIAL</div>
              <div style="font-size:0.86rem; line-height:1.3; margin-top:0.2rem; max-width:92%; word-break:break-word;">Asignatura: <strong>${centerTitle}</strong></div>
              <div style="font-size:0.78rem; display:inline-flex; align-items:center; justify-content:center; gap:0.45rem; white-space:nowrap; margin-top:0.15rem;">
                <span>Aprobación:</span>
                <span style="background:linear-gradient(180deg,#fef08a 0%,#f59e0b 100%); color:#451a03; padding:0.18rem 0.72rem; border-radius:999px; font-family:'Inter', system-ui, sans-serif; font-weight:900; font-variant-numeric:tabular-nums; line-height:1.2; text-shadow:none; box-shadow:0 3px 8px rgba(0,0,0,0.3);">${certData.pct}% · ${Number(certData.pct) >= 60 ? 'APROBADO' : 'EN PROGRESO'}</span>
              </div>
              <div style="margin-top:0.35rem; display:flex; align-items:center; gap:0.35rem; font-family:'Inter', system-ui, sans-serif; font-size:0.78rem; font-weight:900; letter-spacing:2px; opacity:0.98;">
                ${trophy3D}
                <span>NIVEL: ${t.level}</span>
              </div>
            </div>
          </div>
        `;
      }
      return `
        <div style="width:${size}px; height:${h}px; clip-path:polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%); background:${t.border}; padding:4px; filter:drop-shadow(0 10px 20px ${t.glow}); display:flex; align-items:center; justify-content:center; margin:0 auto;">
          <div style="width:100%; height:100%; clip-path:polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%); background:${t.bg}; color:#ffffff; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:0.85rem 0.8rem; box-sizing:border-box; text-align:center;">
            <div style="font-size:${size > 150 ? '0.76rem' : '0.66rem'}; font-weight:950; letter-spacing:0.6px; display:flex; align-items:center; gap:0.25rem;">
              <span>MENTIX</span>
              <span style="display:inline-flex; align-items:center; justify-content:center; width:14px; height:14px; border-radius:4px; background:#f59e0b; color:#fff; font-size:0.58rem;">✓</span>
            </div>
            <div style="font-size:${size > 150 ? '0.7rem' : '0.6rem'}; opacity:0.88; font-weight:700; margin-bottom:0.35rem;">certified</div>
            <div style="width:74%; height:1px; background:rgba(255,255,255,0.45); margin-bottom:0.42rem;"></div>
            <div style="font-size:${size > 150 ? '0.9rem' : '0.76rem'}; font-weight:950; line-height:1.18; max-height:3.5em; overflow:hidden; word-break:break-word;">${centerTitle}</div>
            <div style="width:74%; height:1px; background:rgba(255,255,255,0.45); margin:0.42rem 0 0.35rem;"></div>
            <div style="font-size:${size > 150 ? '0.68rem' : '0.58rem'}; font-weight:900; letter-spacing:2px; opacity:0.95;">${t.level}</div>
          </div>
        </div>
      `;
    };

    return `
      <div class="ieval-card" style="margin-bottom:1.15rem;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.15rem;">
          <div>
            <h3 style="margin:0; font-size:1.25rem; font-weight:950; color:#0f172a;">🏅 Mis Certificados — ${this.esc(userName)}</h3>
            <p style="margin:0.2rem 0 0; font-size:0.86rem; color:#64748b;">Los certificados cambian de color y nivel según tu calificación.</p>
          </div>
          <span style="padding:0.32rem 0.8rem; border-radius:999px; background:#ede9fe; color:#5b3fd6; font-weight:900; font-size:0.84rem;">
            ${earned.length} ${earned.length === 1 ? 'certificado' : 'certificados'}
          </span>
        </div>

        ${earned.length === 0 ? `
          <div style="text-align:center; padding:1.75rem 1rem; color:#64748b;">
            <p style="margin:0 0 1rem;">Aún no tienes certificados obtenidos. Presenta una evaluación para ganar tu insignia.</p>
            <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.setTab('exam')">Ir a Presentar prueba</button>
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:2rem;">
            ${earned.map(h => {
              const t = getTier(h.pct);
              const title = this.esc(h.examTitle);
              const student = this.esc(userName);
              const grade10 = (Number(h.pct || 0) / 10).toFixed(1);
              return `
                <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:1.75rem; padding:0.5rem 0;">
                  <div style="flex:0 0 auto; display:flex; align-items:center; justify-content:center;">
                    ${hexBadge(t, title, 340, { student, pct: h.pct })}
                  </div>
                  <div style="flex:1 1 460px; max-width:680px; background:linear-gradient(135deg,#ffffff 0%,#f5f3ff 52%,#eef2ff 100%); border:2px solid #c7d2fe; border-radius:24px; padding:1.5rem 1.75rem; box-shadow:0 18px 40px rgba(79,70,229,0.16); display:flex; flex-wrap:wrap; align-items:center; gap:1.5rem; position:relative; overflow:hidden;">
                    <div style="flex:0 0 auto; display:flex; flex-direction:column; align-items:center;">
                      <div style="width:170px; height:195px; clip-path:polygon(50% 0%, 98% 22%, 98% 78%, 50% 100%, 2% 78%, 2% 22%); background:linear-gradient(135deg,#fde047,#f59e0b,#38bdf8,#a855f7); padding:4px; filter:drop-shadow(0 12px 22px rgba(99,102,241,0.35));">
                        <div style="width:100%; height:100%; clip-path:polygon(50% 0%, 98% 22%, 98% 78%, 50% 100%, 2% 78%, 2% 22%); background:${t.bg}; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0.75rem;">
                          <div style="font-size:0.72rem; font-weight:950; letter-spacing:2px; margin-bottom:0.25rem;">MENTIX®</div>
                          <div style="background:linear-gradient(180deg,#fef08a,#f59e0b); color:#451a03; font-size:0.82rem; font-weight:950; padding:0.2rem 0.85rem; border-radius:999px; letter-spacing:1px; box-shadow:0 3px 8px rgba(0,0,0,0.3);">${t.level}</div>
                          <div style="font-size:1.75rem; font-weight:950; margin-top:0.3rem; line-height:1;">${h.pct}%</div>
                          <div style="font-size:0.85rem; color:#fde047; margin-top:0.2rem;">★ ★ ★</div>
                        </div>
                      </div>
                    </div>
                    <div style="flex:1 1 250px; min-width:0;">
                      <div style="display:flex; align-items:center; gap:0.5rem; margin-bottom:0.45rem;">
                        <span style="font-size:1.2rem; font-weight:950; color:#1e1b4b; letter-spacing:-0.02em;">Mentix®</span>
                      </div>
                      <div style="display:inline-block; background:linear-gradient(90deg,#312e81,#4338ca); color:#fff; font-size:0.82rem; font-weight:900; letter-spacing:1.2px; padding:0.35rem 1rem; border-radius:999px; border:1.5px solid #fbbf24; margin-bottom:0.85rem;">CERTIFICADO OFICIAL - MENTIX</div>
                      <div style="display:flex; flex-direction:column; gap:0.42rem; font-size:0.95rem; color:#1e293b;">
                        <div>🏅 <strong>Otorgado a:</strong> <span style="color:#4f46e5; font-weight:900; font-size:1.15rem;">${student}</span></div>
                        <div>🎓 <strong>Examen:</strong> <span style="font-weight:800;">${title}</span></div>
                        <div>📈 <strong>Calificación:</strong> <span style="background:#ede9fe; color:#5b21b6; padding:0.15rem 0.65rem; border-radius:999px; font-weight:900;">${h.pct}% (Nota ${grade10})</span></div>
                      </div>
                      <div style="margin-top:0.75rem; padding:0.65rem 0.9rem; border-radius:14px; background:rgba(99,102,241,0.08); border:1px solid rgba(99,102,241,0.2); font-size:0.88rem; font-weight:700; color:#312e81; display:flex; align-items:center; gap:0.6rem;">
                        <span style="font-size:1.3rem;">🏆</span>
                        <span>${t.msg(title)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderHistoryTab() {
    const inProg = this.getAllInProgress();
    const hist = this.getHistory();
    return `
      ${inProg.length > 0 ? `
        <div class="ieval-card" style="margin-bottom:1.15rem; border-color:#c7d2fe;">
          <h3 style="margin:0 0 0.9rem; font-size:1.15rem; font-weight:950; color:#4f46e5;">⏳ Exámenes en Progreso (Continuar donde quedaste)</h3>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${inProg.map(p => {
              const tot = Math.max(1, Number(p.totalQuestions || 1));
              const ans = Number(p.answeredCount || 0);
              const pct = Math.round((ans / tot) * 100);
              const curQ = Math.min(tot, Number(p.currentIndex || 0) + 1);
              return `
                <div style="padding:1rem 1.15rem; border-radius:16px; background:linear-gradient(135deg,#eef2ff,#ffffff); border:1.5px solid #c7d2fe; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.85rem;">
                  <div style="flex:1; min-width:220px;">
                    <div style="font-weight:950; color:#0f172a; font-size:1rem;">${this.esc(p.examTitle)}</div>
                    <div style="font-size:0.8rem; color:#475569; margin:0.2rem 0 0.45rem;">
                      Pregunta <strong>${curQ}</strong> de <strong>${tot}</strong> · ${ans} respondidas (${pct}%) · Tiempo restante: <strong>${this.formatTime(p.secondsLeft || 0)}</strong>
                    </div>
                    <div style="height:7px; background:#e2e8f0; border-radius:999px; overflow:hidden; max-width:340px;">
                      <div style="width:${pct}%; height:100%; background:linear-gradient(90deg,#4f46e5,#06b6d4); border-radius:999px;"></div>
                    </div>
                  </div>
                  <button type="button" class="ieval-btn-next" style="padding:0.7rem 1.35rem;" onclick="window.InstitutionalExamView.resumeExam('${this.esc(p.examId)}')">
                    ▶ Seguir
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div class="ieval-card">
        <h3 style="margin:0 0 1rem; font-size:1.15rem; font-weight:950;">🕒 Historial de evaluaciones completadas</h3>
        ${hist.length === 0 ? `
          <p style="color:#64748b; margin:0;">Aún no tienes evaluaciones completadas.</p>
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

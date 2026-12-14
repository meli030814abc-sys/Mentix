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
      const ca = q.correctAnswer;
      const caArr = Array.isArray(ca) ? ca.map(Number).filter(n => !isNaN(n)) : [];
      const qCorrectIndex = caArr.length > 0
        ? caArr[0]
        : (ca !== undefined && ca !== null && ca !== '' && !isNaN(Number(ca)))
          ? Number(ca)
          : (q.correctIndex !== undefined && q.correctIndex !== null && q.correctIndex !== '')
            ? Number(q.correctIndex)
            : (q.correctOption !== undefined && q.correctOption !== null && q.correctOption !== '')
              ? Number(q.correctOption)
              : (q.correct !== undefined && typeof q.correct === 'number')
                ? Number(q.correct)
                : -1;
      const isOptRight = (o, idx) => !!(
        (o && (o.isCorrect === true || o.isCorrect === 'true' || o.isCorrect === 1 ||
               o.correct === true || o.correct === 'true' || o.correct === 1 ||
               o.is_correct === true || o.is_correct === 'true' || o.is_correct === 1))
        || (caArr.length > 0 && caArr.includes(idx))
        || (qCorrectIndex >= 0 && idx === qCorrectIndex)
      );
      const correctIdx = origOpts.findIndex((o, i) => isOptRight(o, i));

      let picked = [];
      if (origOpts.length <= 4) {
        picked = origOpts.map((o, i) => ({
          text: String(o?.text ?? o ?? '').trim() || `Opción ${i + 1}`,
          isCorrect: isOptRight(o, i)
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
            isCorrect: isOptRight(o, idx)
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
    this.activeTab = 'exam';
    this.phase = 'exam';
    if (window.AntiCheatEngine && typeof window.AntiCheatEngine.start === 'function') {
      try {
        window.AntiCheatEngine.start(this.challenge, {
          mode: 'institutional_eval',
          onAnnul: () => {
            this.answers = {};
            this._wasAnnulled = true;
            this.finishExam(true);
          }
        });
      } catch (e) {}
    }
    try { this.saveInProgress(); } catch (e) {}
    try { this.startTimer(); } catch (e) {}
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
    const renderCard = (ex, idx) => {
      const qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
      const mins = Math.round(this.computeTotalSeconds(ex, qCount) / 60);
      const title = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación Institucional') : (ex.title || 'Evaluación Institucional');
      const desc = ex.description || ex.shortDescription || 'Evalúa tus conocimientos con esta prueba institucional. Lee las instrucciones y presenta tu examen cuando estés listo(a).';
      const cover = ex.banner || ex.mainImage || ex.image || 'assets/projects_ui/card_data_gov.png';
      const canStart = qCount > 0;
      const examHist = this.getHistory().filter(h => String(h.examId) === String(ex.id));
      const maxAttempts = Math.max(1, Number(ex.maxAttempts || ex.max_attempts || 1));
      const attemptsUsed = examHist.length;
      const lastAttempt = examHist[0] || null;
      const annulledIds = (() => { try { const cu = window.appState?.currentUser; return JSON.parse(localStorage.getItem(`mentix_annulled_exams_${cu?.id || cu?.email || 'anon'}`) || '[]'); } catch (e) { return []; } })();
      const subjExamKey = String(ex.id) + '__' + String(ex._groupName || '');
      const wasAnnulled = !!(lastAttempt && lastAttempt.annulled && (!lastAttempt.groupName || lastAttempt.groupName === (ex._groupName || ''))) || annulledIds.includes(subjExamKey);
      const isCompleted = (attemptsUsed >= maxAttempts) || (wasAnnulled && maxAttempts <= 1);
      const modLabel = (ex.randomQuestions || String(ex.modality || '').toLowerCase().includes('aleat')) ? 'Aleatoria' : 'Única';
      return `
        <div class="ieval-exam-card">
          <div class="ieval-exam-cover">
            <img src="${esc(cover)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" />
          </div>
          <div class="ieval-exam-body">
            <span class="ieval-exam-badge">🎓 Examen institucional · ${modLabel}${lastAttempt ? (wasAnnulled ? ` · 🚫 Anulado (${lastAttempt.pct}%)` : ` · Nota: ${lastAttempt.pct}%`) : ''}</span>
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
            ${isCompleted ? (wasAnnulled ? `
              <button type="button" class="ieval-present-btn" style="background:linear-gradient(135deg,#dc2626,#991b1b);" onclick="window.InstitutionalExamView.viewIndividualResult('${esc(ex.id)}')">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                <span>Anulado</span>
              </button>
          ` : `
              <button type="button" class="ieval-present-btn" style="background:linear-gradient(135deg,#059669,#0d9488);" onclick="window.InstitutionalExamView.viewIndividualResult('${esc(ex.id)}')">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <span>Consultar<br/>evaluación</span>
              </button>
            `) : `
              <button type="button" class="ieval-present-btn" ${canStart ? '' : 'disabled'} onclick="window.InstitutionalExamView.selectExamToPresent(${idx})">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z"/></svg>
                <span>${canStart ? 'Presentar<br/>examen' : 'Próximamente'}</span>
              </button>
            `}
          </div>
        </div>
      `;
    };
    const neonGrads = [
      'linear-gradient(90deg, #7c3aed 0%, #2563eb 55%, #06b6d4 100%)',
      'linear-gradient(90deg, #059669 0%, #0d9488 55%, #10b981 100%)',
      'linear-gradient(90deg, #db2777 0%, #e11d48 55%, #f97316 100%)',
      'linear-gradient(90deg, #d97706 0%, #ea580c 55%, #f59e0b 100%)'
    ];
    const grouped = [];
    const groupIdxMap = {};
    exams.forEach((ex, idx) => {
      const gName = (ex && ex._groupName) || (this.challenge && this.challenge._groupName) || 'Asignatura';
      if (groupIdxMap[gName] === undefined) {
        groupIdxMap[gName] = grouped.length;
        grouped.push({ name: gName, items: [] });
      }
      grouped[groupIdxMap[gName]].items.push({ ex, idx });
    });
    const sectionsHtml = grouped.map((g, gIdx) => {
      const grad = neonGrads[gIdx % neonGrads.length];
      const safeName = esc(g.name);
      return `
        <div style="margin-bottom:2rem;">
          <div class="ieval-list-head" style="align-items:baseline; flex-wrap:wrap; gap:10px; margin-bottom:0.75rem;">
            <svg style="align-self:center;" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#5b3fd6" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4.5" width="16" height="17" rx="2.4"/><path d="M9 4.5V3.2h6v1.3"/><path d="m8.6 13.4 2.4 2.4 4.6-4.9"/></svg>
            <h2 style="font-size:1.85rem; font-weight:900; letter-spacing:-0.02em; margin:0; line-height:1.15; background:${grad}; -webkit-background-clip:text; -webkit-text-fill-color:transparent;">${safeName}</h2>
            <span style="font-size:1rem; font-weight:600; color:#475569;">· Exámenes disponibles</span>
            <span class="ieval-count-pill" style="align-self:center;">${g.items.length}</span>
          </div>
          <div class="ieval-exam-list">${g.items.map(it => renderCard(it.ex, it.idx)).join('')}</div>
        </div>
      `;
    }).join('');

    return `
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
      `) : sectionsHtml}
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
    if (window.AntiCheatEngine && typeof window.AntiCheatEngine.stop === 'function') {
      try { window.AntiCheatEngine.stop(); } catch (e) {}
    }
    this.clearInProgress(this.challenge?.id);

    const total = this.questions.length || 1;
    let correct = 0;
    const detail = this.questions.map((q, idx) => {
      const chosen = this.answers[idx];
      const isRight = chosen !== undefined && q.options[chosen] && q.options[chosen].isCorrect;
      if (isRight) correct++;
      const correctIdx = q.options.findIndex(o => o.isCorrect);
      return {
        qIndex: idx,
        question: q.text,
        chosen,
        chosenText: (chosen !== undefined && q.options[chosen]) ? q.options[chosen].text : '',
        correctIdx,
        correctText: (correctIdx >= 0 && q.options[correctIdx]) ? q.options[correctIdx].text : '',
        isRight
      };
    });

    const pct = Math.round((correct / total) * 100);
    const score = correct * 100;
    const u = window.appState?.currentUser;

    const wasAnnulled = !!this._wasAnnulled;
    this._wasAnnulled = false;
    this.lastResult = {
      examId: this.challenge?.id || '',
      examTitle: this.challenge?.title || 'Evaluación Institucional',
      correct,
      total,
      pct: wasAnnulled ? 0 : pct,
      score: wasAnnulled ? 0 : score,
      annulled: wasAnnulled,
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
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.28' stroke-width='1.5'%3E%3Cpath d='M28 38h16v20H28zM44 38h16v20H44z'/%3E%3Cpath d='M145 140h18v22h-18zM163 140h18v22h-18z'/%3E%3C/g%3E%3Cg fill='%23fde047' fill-opacity='0.38'%3E%3Cpolygon points='110,18 113,26 121,26 115,31 117,39 110,34 103,39 105,31 99,26 107,26'/%3E%3Cpolygon points='185,42 187,47 192,47 188,50 189,55 185,52 181,55 182,50 178,47 183,47'/%3E%3Cpolygon points='55,155 57,160 62,160 58,163 59,168 55,165 51,168 52,163 48,160 53,160'/%3E%3Ccircle cx='85' cy='105' r='2' fill='%23ffffff' fill-opacity='0.25'/%3E%3Ccircle cx='195' cy='115' r='1.8' fill='%2338bdf8' fill-opacity='0.3'/%3E%3C/g%3E%3C/svg%3E"),
          radial-gradient(circle at 82% 20%, rgba(147, 51, 234, 0.45) 0%, transparent 50%),
          linear-gradient(125deg, #3b0764 0%, #6b21a8 52%, #9333EA 100%);
        border-radius: 26px;
        width: 100%;
        box-sizing: border-box;
        height: 248px;
        min-height: 248px;
        padding: 1rem 2.25rem;
        border: 2px solid rgba(147, 51, 234, 0.75);
        margin-bottom: 1.6rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
        color: #ffffff;
        box-shadow: 0 16px 38px rgba(147, 51, 234, 0.25);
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
        width: 270px;
        min-height: 220px;
        align-self: stretch;
        flex-shrink: 0;
        position: relative;
        background: transparent;
        border: none;
        padding: 0;
        box-shadow: none;
        overflow: hidden;
        border-radius: 26px 0 0 26px;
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
        background:
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.14' stroke-width='1.5'%3E%3Cpath d='M28 38h16v20H28zM44 38h16v20H44z'/%3E%3Cpath d='M145 140h18v22h-18zM163 140h18v22h-18z'/%3E%3C/g%3E%3Cg fill='%23fde047' fill-opacity='0.26'%3E%3Cpolygon points='110,18 113,26 121,26 115,31 117,39 110,34 103,39 105,31 99,26 107,26'/%3E%3Cpolygon points='185,42 187,47 192,47 188,50 189,55 185,52 181,55 182,50 178,47 183,47'/%3E%3Cpolygon points='55,155 57,160 62,160 58,163 59,168 55,165 51,168 52,163 48,160 53,160'/%3E%3Ccircle cx='85' cy='105' r='2' fill='%23ffffff' fill-opacity='0.28'/%3E%3Ccircle cx='195' cy='115' r='1.8' fill='%2338bdf8' fill-opacity='0.32'/%3E%3C/g%3E%3C/svg%3E");
        pointer-events: none;
      }
      .ieval-hero-v2-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: 7% 50%;
        transform: scale(1.45);
        display: block;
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
        width: 148px;
        min-height: 134px;
        padding: 1.2rem 0.85rem;
        border-radius: 22px;
        background: linear-gradient(155deg, rgba(255, 255, 255, 0.14) 0%, rgba(15, 23, 42, 0.48) 100%);
        border: 1.5px solid var(--ieval-neon);
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35), 0 0 18px var(--ieval-neon-glow), inset 0 1px 0 rgba(255, 255, 255, 0.25);
        backdrop-filter: blur(10px);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.6rem;
        text-align: center;
        font-size: 0.94rem;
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
        width: 46px;
        height: 46px;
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

    const focusExamMode = this.activeTab === 'exam' && this.phase === 'exam';
    container.innerHTML = `
      <div class="ieval-shell" style="${focusExamMode ? 'grid-template-columns:1fr;' : ''}">
        <!-- Barra Lateral Izquierda (Estilo EvalPro) -->
        <aside class="ieval-sidebar" style="${focusExamMode ? 'display:none;' : ''}">
          <div class="ieval-brand">
            <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Brain/3D/brain_3d.png" alt="MENTIX" style="width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(99,102,241,0.45));" onerror="this.outerHTML='<svg class=&quot;ieval-brand-logo&quot; width=&quot;46&quot; height=&quot;46&quot; viewBox=&quot;0 0 40 36&quot;><defs><radialGradient id=&quot;mBrL&quot; cx=&quot;32%&quot; cy=&quot;28%&quot; r=&quot;70%&quot;><stop offset=&quot;0%&quot; stop-color=&quot;#e0f2fe&quot;/><stop offset=&quot;40%&quot; stop-color=&quot;#38bdf8&quot;/><stop offset=&quot;100%&quot; stop-color=&quot;#1e3a8a&quot;/></radialGradient><radialGradient id=&quot;mBrR&quot; cx=&quot;32%&quot; cy=&quot;28%&quot; r=&quot;70%&quot;><stop offset=&quot;0%&quot; stop-color=&quot;#fae8ff&quot;/><stop offset=&quot;40%&quot; stop-color=&quot;#c084fc&quot;/><stop offset=&quot;100%&quot; stop-color=&quot;#701a75&quot;/></radialGradient></defs><path d=&quot;M19.5 5C14.5 5 11 8 10.5 12 6.8 12.8 4.5 15.8 4.5 19.5c0 3 1.8 5.5 4.4 6.7.5 3.2 3.3 5.3 6.6 5.3 1.6 0 3-.6 4-1.6V5z&quot; fill=&quot;url(#mBrL)&quot;/><path d=&quot;M20.5 5C25.5 5 29 8 29.5 12c3.7.8 6 3.8 6 7.5 0 3-1.8 5.5-4.4 6.7-.5 3.2-3.3 5.3-6.6 5.3-1.6 0-3-.6-4-1.6V5z&quot; fill=&quot;url(#mBrR)&quot;/></svg>'" />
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
        </aside>
        <main class="ieval-main">
          ${this.activeTab === 'results' ? `
          <div class="ieval-hero-v2" style="background:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.30' stroke-width='1.8'%3E%3Cpath d='M25 140c15-25 40-25 50 0-20 12-38 10-50 0z'/%3E%3Cpath d='M135 45c12-20 32-20 40 0-16 10-30 8-40 0z'/%3E%3Cpath d='M130 135h16v18h-16zM146 135h16v18h-16z'/%3E%3Cpath d='M35 30h14v16H35zM49 30h14v16H49z'/%3E%3C/g%3E%3C/svg%3E&quot;), linear-gradient(125deg, #064e3b 0%, #059669 52%, #00D084 100%); min-height:220px; padding:1rem 2.25rem; border:2px solid #00D084; color:#ffffff; box-shadow:0 16px 38px rgba(0,208,132,0.28);">
            <div class="ieval-hero-v2-left" style="gap:1.4rem;">
              <div style="width:215px;height:215px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:transparent;border:none;box-shadow:none;padding:4px;">
                <img src="assets/results_banner_char.png?v=3" alt="Resultados" style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 4px #ffffff) drop-shadow(0 0 10px #ffffff) drop-shadow(0 0 22px rgba(255,255,255,0.95));" />
              </div>
              <div class="ieval-hero-v2-copy">
                <div class="ieval-hero-v2-pill" style="background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.4);color:#ffffff;font-weight:800;">
                  <span>Panel de Analítica Académica</span>
                </div>
                <h2 style="margin:0.35rem 0 0.25rem;color:#ffffff !important;">Calificaciones y <span style="color:#d1fae5 !important;">Resultados Oficiales</span></h2>
                <p style="margin:0;color:rgba(255,255,255,0.92) !important;font-weight:600;">Visualiza tu rendimiento global, distribución de aciertos, metas y reportes descargables.</p>
              </div>
            </div>
            <div class="ieval-hero-v2-cards" data-phase="results">
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Rendimiento<br/>académico</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Chart%20increasing/3D/chart_increasing_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Metas y<br/>progreso</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Reportes<br/>en PDF</span>
              </div>
            </div>
          </div>
          ` : this.activeTab === 'history' ? `
          <div class="ieval-hero-v2" style="background:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='200' viewBox='0 0 220 200'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.30' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M30 58h42a10 10 0 0 0 2-19.8 14 14 0 0 0-27-3.2A11 11 0 0 0 30 58z'/%3E%3Cpath d='M145 148h44a10 10 0 0 0 2-19.8 14 14 0 0 0-27-3.2 11 11 0 0 0-19 23z'/%3E%3Cpath d='M142 30h15v18h-15zM157 30h15v18h-15z'/%3E%3Cpath d='M36 132h15v18H36zM51 132h15v18H51z'/%3E%3C/g%3E%3C/svg%3E&quot;), linear-gradient(125deg, #1e3a8a 0%, #0369a1 52%, #007BFF 100%); min-height:220px; padding:1rem 2.25rem; border:2px solid #007BFF; color:#ffffff; box-shadow:0 16px 38px rgba(0,123,255,0.28);">
            <div class="ieval-hero-v2-left" style="gap:1.4rem;">
              <div style="width:215px;height:215px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:transparent;border:none;box-shadow:none;padding:4px;">
                <img src="assets/img/history-mascot.png" alt="Historial" style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 4px #ffffff) drop-shadow(0 0 10px #ffffff) drop-shadow(0 0 22px rgba(255,255,255,0.95));" />
              </div>
              <div class="ieval-hero-v2-copy">
                <div class="ieval-hero-v2-pill" style="background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.4);color:#ffffff;font-weight:800;">
                  <span>Historial de Evaluaciones</span>
                </div>
                <h2 style="margin:0.35rem 0 0.25rem;color:#ffffff !important;">Progreso e <span style="color:#bfdbfe !important;">Historial Académico</span></h2>
                <p style="margin:0;color:rgba(255,255,255,0.92) !important;font-weight:600;">Retoma tus evaluaciones en curso y consulta el registro completo de tus pruebas.</p>
              </div>
            </div>
            <div class="ieval-hero-v2-cards" data-phase="history">
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Stopwatch/3D/stopwatch_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Evaluaciones<br/>en progreso</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Books/3D/books_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Historial<br/>completo</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Reportes<br/>en PDF</span>
              </div>
            </div>
          </div>
          ` : this.activeTab === 'help' ? `
          <div class="ieval-hero-v2" style="background:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='200' viewBox='0 0 220 200'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.30' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='45' cy='45' r='14'/%3E%3Cpath d='M45 38v7M45 50h.01'/%3E%3Cpath d='M160 32l14 24h-28z'/%3E%3Cpath d='M160 42v6M160 52h.01'/%3E%3Ccircle cx='165' cy='150' r='14'/%3E%3Cpath d='M160 145l10 10M170 145l-10 10'/%3E%3Cpath d='M40 138l14 24H26z'/%3E%3Cpath d='M40 148v6M40 158h.01'/%3E%3C/g%3E%3C/svg%3E&quot;), linear-gradient(125deg, #881337 0%, #be123c 52%, #FF365E 100%); min-height:220px; padding:1rem 2.25rem; border:2px solid #FF365E; color:#ffffff; box-shadow:0 16px 38px rgba(255,54,94,0.28);">
            <div class="ieval-hero-v2-left" style="gap:1.4rem;">
              <div style="width:215px;height:215px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:transparent;border:none;box-shadow:none;padding:4px;">
                <img src="assets/img/help-mascot.png" alt="Ayuda" style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 4px #ffffff) drop-shadow(0 0 10px #ffffff) drop-shadow(0 0 22px rgba(255,255,255,0.95));" />
              </div>
              <div class="ieval-hero-v2-copy">
                <div class="ieval-hero-v2-pill" style="background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.4);color:#ffffff;font-weight:800;">
                  <span>Centro de Ayuda y Soporte</span>
                </div>
                <h2 style="margin:0.35rem 0 0.25rem;color:#ffffff !important;">Guía e <span style="color:#fecdd3 !important;">Instrucciones Oficiales</span></h2>
                <p style="margin:0;color:rgba(255,255,255,0.92) !important;font-weight:600;">Conoce las reglas de evaluación, el modo antitrampas y resuelve tus dudas.</p>
              </div>
            </div>
            <div class="ieval-hero-v2-cards" data-phase="help">
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Red%20question%20mark/3D/red_question_mark_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Preguntas<br/>frecuentes</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Shield/3D/shield_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Modo<br/>antitrampas</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Reglas de<br/>la prueba</span>
              </div>
            </div>
          </div>
          ` : this.activeTab === 'certificates' ? `
          <div class="ieval-hero-v2" style="background:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='200' viewBox='0 0 220 200'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.30' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolygon points='45,25 50,36 62,38 53,46 55,58 45,52 35,58 37,46 28,38 40,36'/%3E%3Ccircle cx='170' cy='45' r='14'/%3E%3Cpath d='M163 57l-3 16 10-5 10 5-3-16'/%3E%3Ccircle cx='50' cy='148' r='14'/%3E%3Cpath d='M43 160l-3 16 10-5 10 5-3-16'/%3E%3Cpolygon points='165,130 170,141 182,143 173,151 175,163 165,157 155,163 157,151 148,143 160,141'/%3E%3C/g%3E%3C/svg%3E&quot;), linear-gradient(125deg, #9a3412 0%, #d97706 52%, #FF9500 100%); min-height:220px; padding:1rem 2.25rem; border:2px solid #FF9500; color:#ffffff; box-shadow:0 16px 38px rgba(255,149,0,0.28);">
            <div class="ieval-hero-v2-left" style="gap:1.4rem;">
              <div style="width:215px;height:215px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:transparent;border:none;box-shadow:none;padding:4px;">
                <img src="assets/img/certificates-mascot.png" alt="Certificados" style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 4px #ffffff) drop-shadow(0 0 10px #ffffff) drop-shadow(0 0 22px rgba(255,255,255,0.95));" />
              </div>
              <div class="ieval-hero-v2-copy">
                <div class="ieval-hero-v2-pill" style="background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.4);color:#ffffff;font-weight:800;">
                  <span>Logros e Insignias Oficiales</span>
                </div>
                <h2 style="margin:0.35rem 0 0.25rem;color:#ffffff !important;">Certificados y <span style="color:#fef3c7 !important;">Reconocimientos</span></h2>
                <p style="margin:0;color:rgba(255,255,255,0.94) !important;font-weight:600;">Descarga tus certificados oficiales y desbloquea insignias por tu excelencia académica.</p>
              </div>
            </div>
            <div class="ieval-hero-v2-cards" data-phase="certificates">
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/1st%20place%20medal/3D/1st_place_medal_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Insignias<br/>por nivel</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Star/3D/star_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Estrellas de<br/>aprobación</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Certificados<br/>oficiales</span>
              </div>
            </div>
          </div>
          ` : this.activeTab === 'invitations' ? `
          <div class="ieval-hero-v2" style="background:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='200' viewBox='0 0 220 200'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='0.30' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='28' y='34' width='30' height='20' rx='3'/%3E%3Cpath d='M28 36l15 11 15-11'/%3E%3Crect x='155' y='138' width='32' height='22' rx='3'/%3E%3Cpath d='M155 140l16 11 16-11'/%3E%3Cpath d='M158 34l22 8-14 14-8-22z'/%3E%3Cpath d='M36 142l22 8-14 14-8-22z'/%3E%3C/g%3E%3C/svg%3E&quot;), linear-gradient(125deg, #164e63 0%, #0891b2 52%, #06B6D4 100%); min-height:220px; padding:1rem 2.25rem; border:2px solid #06B6D4; color:#ffffff; box-shadow:0 16px 38px rgba(6,182,212,0.28);">
            <div class="ieval-hero-v2-left" style="gap:1.4rem;">
              <div style="width:215px;height:215px;flex-shrink:0;display:flex;align-items:center;justify-content:center;background:transparent;border:none;box-shadow:none;padding:4px;">
                <img src="assets/img/invitations-mascot.png" alt="Invitaciones" style="width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 4px #ffffff) drop-shadow(0 0 10px #ffffff) drop-shadow(0 0 22px rgba(255,255,255,0.95));" />
              </div>
              <div class="ieval-hero-v2-copy">
                <div class="ieval-hero-v2-pill" style="background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.4);color:#ffffff;font-weight:800;">
                  <span>Asignaturas e Invitaciones</span>
                </div>
                <h2 style="margin:0.35rem 0 0.25rem;color:#ffffff !important;">Invitaciones a <span style="color:#cffafe !important;">Nuevas Materias</span></h2>
                <p style="margin:0;color:rgba(255,255,255,0.94) !important;font-weight:600;">Acepta invitaciones de tus docentes o únete con tu código de asignatura al instante.</p>
              </div>
            </div>
            <div class="ieval-hero-v2-cards" data-phase="invitations">
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Incoming%20envelope/3D/incoming_envelope_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Solicitudes<br/>pendientes</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Books/3D/books_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Nuevas<br/>asignaturas</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Check%20mark%20button/3D/check_mark_button_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Acceso<br/>inmediato</span>
              </div>
            </div>
          </div>
          ` : `
          <div class="ieval-hero-v2" style="padding:0.5rem 2.25rem 0 1.25rem; height:248px; min-height:248px;">
            <div class="ieval-hero-v2-left" style="gap:1.25rem;">
              <div style="width:245px;height:236px;flex-shrink:0;display:flex;align-items:flex-end;justify-content:center;background:transparent;border:none;box-shadow:none;padding:0;">
                <img src="assets/img/exam-students-mascot.png?v=3" alt="Estudiantes Universitarios" style="width:100%;height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 4px #ffffff) drop-shadow(0 0 10px #ffffff) drop-shadow(0 0 22px rgba(255,255,255,0.95));" />
              </div>
              <div class="ieval-hero-v2-copy">
                <div class="ieval-hero-v2-pill" style="background:rgba(255,255,255,0.18);border-color:rgba(255,255,255,0.4);color:#ffffff;font-weight:800;">
                  <span>Tu prueba está lista</span>
                </div>
                <h2 style="margin:0.35rem 0 0.25rem;color:#ffffff !important;">¡Es tu momento de <span style="color:#fde047 !important;">brillar!</span></h2>
                <p style="margin:0;color:rgba(255,255,255,0.94) !important;font-weight:600;">Lee las instrucciones, verifica el tiempo y avanza pregunta por pregunta.</p>
              </div>
            </div>
            <div class="ieval-hero-v2-cards" data-phase="${this.phase || 'list'}">
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Lee las<br/>instrucciones</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Stopwatch/3D/stopwatch_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Controla<br/>tu tiempo</span>
              </div>
              <div class="ieval-hero-v2-mini" style="background:rgba(255,255,255,0.16);border-color:rgba(255,255,255,0.34);color:#ffffff;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Chart%20increasing/3D/chart_increasing_3d.png" alt="" width="38" height="38" class="ieval-mini-3d" />
                <span style="color:#ffffff;font-weight:700;">Avanza<br/>a tu ritmo</span>
              </div>
            </div>
          </div>
          `}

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
    if (this.isFinished) return this.renderResultsTab(examTitle);
    const q = this.questions[this.currentIndex];
    const selectedOpt = this.answers[this.currentIndex];
    const letters = ['A', 'B', 'C', 'D'];
    const isLast = this.currentIndex === total - 1;
    return `
      <div class="ieval-grid">
        <section class="ieval-card">
          ${!q ? '' : `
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
    const totalErrors = Math.max(0, totalQuestions - totalCorrect);
    const totalScore = allResults.reduce((a, b) => a + Number(b.score || 0), 0);
    const avgGrade = toGrade10(avgPct);
    const goalPct = Number(this.academicGoalPct || window.appState?.academicGoalPct || 80);
    const gapPct = Math.max(0, goalPct - avgPct);
    const errPct = totalQuestions > 0 ? Math.round((totalErrors / totalQuestions) * 100) : 0;
    const corPct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    const assignedExams = Array.isArray(this.availableExams) ? this.availableExams : [];
    const doneIds = new Set(allResults.map(r => String(r.examId || '')));
    const pendingActivities = assignedExams.filter(ex => ex && !doneIds.has(String(ex.id || '')));

    const kpiCards = [
      { label: 'Promedio general', val: `${avgPct}%`, sub: `Nota: ${avgGrade} / 10`, top: '#6938EF', bg: 'linear-gradient(160deg,#f5f3ff 0%,#ffffff 65%)', valCol: '#0F172A', icoBg: 'linear-gradient(135deg,#7c3aed,#6938EF)', ico: '<path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/>' },
      { label: 'Mejor calificación', val: `${bestPct}%`, sub: `Nota: ${toGrade10(bestPct)} / 10`, top: '#059669', bg: 'linear-gradient(160deg,#ecfdf5 0%,#ffffff 65%)', valCol: '#059669', icoBg: 'linear-gradient(135deg,#10b981,#059669)', ico: '<circle cx="12" cy="9" r="5"/><path d="m9 14-1 7 4-2 4 2-1-7"/>' },
      { label: 'Aciertos totales', val: `${totalCorrect}/${totalQuestions}`, sub: 'Respuestas correctas', top: '#0284C7', bg: 'linear-gradient(160deg,#f0f9ff 0%,#ffffff 65%)', valCol: '#0284C7', icoBg: 'linear-gradient(135deg,#0ea5e9,#0284C7)', ico: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>' },
      { label: 'En progreso', val: `${inProg.length}`, sub: 'Por terminar', top: '#EA580C', bg: 'linear-gradient(160deg,#fff7ed 0%,#ffffff 65%)', valCol: '#EA580C', icoBg: 'linear-gradient(135deg,#f97316,#EA580C)', ico: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
      { label: 'Errores totales', val: `${totalErrors}`, sub: 'Respuestas incorrectas', top: '#E11D48', bg: 'linear-gradient(160deg,#fff1f2 0%,#ffffff 65%)', valCol: '#E11D48', icoBg: 'linear-gradient(135deg,#f43f5e,#E11D48)', ico: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>' },
      { label: 'Puntaje acumulado', val: `${totalScore}`, sub: 'Puntos obtenidos', top: '#4338CA', bg: 'linear-gradient(160deg,#eef2ff 0%,#ffffff 65%)', valCol: '#4338CA', icoBg: 'linear-gradient(135deg,#6366f1,#4338CA)', ico: '<path d="M18 4H6l6 8-6 8h12"/>' }
    ];

    const r = 52, circ = 2 * Math.PI * r;
    const corLen = totalQuestions > 0 ? (corPct / 100) * circ : 0;
    const errLen = totalQuestions > 0 ? (errPct / 100) * circ : 0;
    const perfBarGrad = avgPct >= 75 ? 'linear-gradient(90deg,#10b981,#059669)' : (avgPct >= 50 ? 'linear-gradient(90deg,#6938EF,#0284C7)' : 'linear-gradient(90deg,#E11D48,#EA580C)');

    return `
      <style>
        .ires-kpi-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px;margin-bottom:16px;}
        .ires-kpi-card{position:relative;overflow:hidden;border-radius:14px;padding:14px 15px;border:1px solid #e2e8f0;box-shadow:0 6px 18px rgba(15,23,42,0.05);transition:transform .18s ease,box-shadow .18s ease;display:flex;flex-direction:column;justify-content:space-between;gap:8px;}
        .ires-kpi-card:hover{transform:translateY(-3px);box-shadow:0 12px 26px rgba(15,23,42,0.09);}
        .ires-mid-grid{display:grid;grid-template-columns:46fr 29fr 25fr;gap:14px;margin-bottom:16px;}
        .ires-bot-grid{display:grid;grid-template-columns:${allResults.length <= 2 && pendingActivities.length >= 2 ? '1fr' : '72fr 28fr'};gap:14px;align-items:start;}
        .ires-panel{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px 18px;box-shadow:0 6px 20px rgba(15,23,42,0.04);}
        .ires-table{width:100%;border-collapse:collapse;font-size:13.5px;}
        .ires-table th{text-align:left;padding:10px 12px;color:#FFFFFF !important;opacity:1 !important;font-weight:600;background:#0F172A !important;white-space:nowrap;font-size:12.5px;height:40px;}
        .ires-table th:first-child{border-radius:10px 0 0 0;}
        .ires-table th:last-child{border-radius:0 10px 0 0;}
        .ires-table td{padding:11px 12px;border-bottom:1px solid #f1f5f9;color:#111827;vertical-align:middle;}
        .ires-table tbody tr:hover{background:#f8fafc;}
        .ires-act-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;border:none;border-radius:8px;padding:6px 8px;cursor:pointer;font-weight:700;font-size:11.5px;transition:transform .15s ease,opacity .15s ease;}
        .ires-act-btn:hover{transform:translateY(-1px);opacity:0.9;}
        .ires-agenda-grid{display:grid;grid-template-columns:${allResults.length <= 2 && pendingActivities.length >= 2 ? 'repeat(auto-fill,minmax(260px,1fr))' : '1fr'};gap:8px;}
        @media(max-width:1180px){.ires-kpi-grid{grid-template-columns:repeat(3,minmax(0,1fr));}.ires-mid-grid,.ires-bot-grid{grid-template-columns:1fr;}}
        @media(max-width:640px){.ires-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
      </style>

      <div class="ires-kpi-grid">
        ${kpiCards.map(k => `
          <div class="ires-kpi-card" style="background:${k.bg};border-top:4px solid ${k.top};padding:16px 18px;gap:10px;">
            <div style="position:absolute;right:-16px;bottom:-16px;width:84px;height:84px;border-radius:50%;background:${k.top};opacity:0.07;pointer-events:none;"></div>
            <div style="display:flex;align-items:center;gap:10px;">
              <div style="width:40px;height:40px;border-radius:12px;background:${k.icoBg};color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 6px 14px rgba(15,23,42,0.18);">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${k.ico}</svg>
              </div>
              <div style="font-size:13.5px;font-weight:800;color:#0F172A;line-height:1.2;">${k.label}</div>
            </div>
            <div>
              <div style="font-size:40px;font-weight:900;color:${k.valCol};line-height:1.05;letter-spacing:-0.03em;">${k.val}</div>
              <div style="font-size:13px;font-weight:600;color:#475569;margin-top:4px;">${k.sub}</div>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="ires-mid-grid">
        <div class="ires-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:16px;font-weight:800;color:#0F172A;">Progreso de desempeño</strong>
            <strong style="font-size:34px;font-weight:800;color:#0F172A;line-height:1;">${avgPct}%</strong>
          </div>
          <div style="height:12px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:6px;">
            <div style="width:${avgPct}%;height:100%;background:${perfBarGrad};border-radius:999px;transition:width .5s ease;"></div>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:700;color:#64748b;margin-bottom:14px;">
            <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;font-size:12px;">
            <div>
              <div style="width:28px;height:28px;border-radius:50%;background:#059669;color:#fff;font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin-bottom:4px;">✓</div>
              <div style="font-weight:700;color:#0F172A;">Presentadas</div>
              <div style="color:#059669;font-weight:700;">${totalExams} calificada${totalExams === 1 ? '' : 's'}</div>
            </div>
            <div>
              <div style="width:28px;height:28px;border-radius:50%;background:#6938EF;color:#fff;font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin-bottom:4px;">2</div>
              <div style="font-weight:700;color:#0F172A;">En progreso</div>
              <div style="color:#475569;">${inProg.length} por terminar</div>
            </div>
            <div>
              <div style="width:28px;height:28px;border-radius:50%;background:#0F172A;color:#fff;font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin-bottom:4px;">3</div>
              <div style="font-weight:700;color:#0F172A;">Finalizado</div>
              <div style="color:#475569;">${pendingActivities.length === 0 && totalExams > 0 ? 'Al día' : 'Completa todas'}</div>
            </div>
          </div>
        </div>

        <div class="ires-panel">
          <div style="font-size:16px;font-weight:800;color:#0F172A;margin-bottom:10px;">Distribución de respuestas</div>
          <div style="display:flex;align-items:center;gap:16px;">
            <svg width="136" height="136" viewBox="0 0 136 136" style="flex-shrink:0;">
              <circle cx="68" cy="68" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="14"/>
              <circle cx="68" cy="68" r="${r}" fill="none" stroke="#E11D48" stroke-width="14" stroke-dasharray="${errLen} ${circ}" stroke-dashoffset="-${corLen}" transform="rotate(-90 68 68)"><title>Incorrectas: ${totalErrors} (${errPct}%)</title></circle>
              <circle cx="68" cy="68" r="${r}" fill="none" stroke="#059669" stroke-width="14" stroke-dasharray="${corLen} ${circ}" transform="rotate(-90 68 68)"><title>Correctas: ${totalCorrect} (${corPct}%)</title></circle>
              <text x="68" y="66" text-anchor="middle" font-size="22" font-weight="800" fill="#0F172A">${corPct}%</text>
              <text x="68" y="83" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">Desempeño</text>
            </svg>
            <div style="font-size:13px;display:flex;flex-direction:column;gap:8px;">
              <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#059669;margin-right:6px;"></span><strong>Correctas:</strong> ${totalCorrect} (${corPct}%)</div>
              <div><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#E11D48;margin-right:6px;"></span><strong>Incorrectas:</strong> ${totalErrors} (${errPct}%)</div>
            </div>
          </div>
        </div>

        <div class="ires-panel">
          <div style="font-size:16px;font-weight:800;color:#0F172A;margin-bottom:10px;">Análisis de desempeño</div>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:12.5px;">
            <div style="display:flex;justify-content:space-between;padding:8px 11px;border-radius:10px;background:#ecfdf5;color:#065f46;font-weight:700;"><span>Nivel de aciertos</span><strong>${corPct}%</strong></div>
            <div style="display:flex;justify-content:space-between;padding:8px 11px;border-radius:10px;background:#fff7ed;color:#9a3412;font-weight:700;"><span>Oportunidades de mejora</span><strong>${errPct}%</strong></div>
            <div style="display:flex;justify-content:space-between;padding:8px 11px;border-radius:10px;background:#f5f3ff;color:#5b21b6;font-weight:700;"><span>Meta académica</span><strong>≥ ${goalPct}%</strong></div>
            <div style="display:flex;justify-content:space-between;padding:8px 11px;border-radius:10px;background:#fff1f2;color:#991b1b;font-weight:700;"><span>Brecha frente a meta</span><strong>${gapPct} pp</strong></div>
          </div>
        </div>
      </div>

      <div class="ires-bot-grid">
        <div class="ires-panel" style="overflow-x:auto;">
          <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid #e2e8f0;">
            <div style="display:flex;align-items:center;gap:9px;">
              <span style="width:32px;height:32px;border-radius:9px;background:#f5f3ff;color:#6938EF;display:inline-flex;align-items:center;justify-content:center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/></svg>
              </span>
              <h3 style="margin:0;font-size:19px;font-weight:800;color:#111827;">Calificaciones por Examen</h3>
            </div>
            <span style="padding:3px 10px;border-radius:999px;background:#f5f3ff;color:#6938EF;font-size:12px;font-weight:700;">${allResults.length} ${allResults.length === 1 ? 'evaluación' : 'evaluaciones'}</span>
          </div>
          ${allResults.length === 0 ? `
            <div style="text-align:center;padding:1.25rem;color:#475569;">Aún no tienes evaluaciones calificadas.</div>
          ` : `
            <table class="ires-table">
              <thead><tr><th style="min-width:190px;">Examen</th><th>Fecha</th><th style="text-align:center;">Aciertos</th><th style="text-align:center;">Total</th><th style="text-align:center;">Resultado</th><th style="text-align:center;">Nota</th><th style="text-align:center;">Estado</th><th style="text-align:center;">Acciones</th></tr></thead>
              <tbody>
                ${allResults.map(h => {
                  const pct = Number(h.pct || 0);
                  const passed = pct >= 50 && !h.annulled;
                  const grade10 = h.teacherGrade !== undefined ? h.teacherGrade : toGrade10(pct);
                  const dt = new Date(h.finishedAt);
                  const datePart = dt.toLocaleDateString();
                  const timePart = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  const barCol = pct >= 75 ? '#059669' : (pct >= 50 ? '#EA580C' : '#E11D48');
                  return `<tr style="height:56px;">
                    <td style="font-weight:700;color:#111827;">
                      <div style="display:flex;align-items:center;gap:8px;">
                        <span style="width:28px;height:28px;border-radius:8px;background:#eef2ff;color:#6938EF;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        </span>
                        <span>${this.esc(h.examTitle)}</span>
                      </div>
                    </td>
                    <td style="color:#475569;font-size:12px;line-height:1.25;"><div>${datePart}</div><div>${timePart}</div></td>
                    <td style="text-align:center;font-weight:600;">${h.correct || 0}</td>
                    <td style="text-align:center;font-weight:600;">${h.total || 0}</td>
                    <td style="text-align:center;">
                      <div style="font-size:17px;font-weight:800;color:${barCol};line-height:1.1;">${pct}%</div>
                      <div style="width:54px;height:4px;background:#e2e8f0;border-radius:999px;margin:4px auto 0;overflow:hidden;"><div style="width:${pct}%;height:100%;background:${barCol};border-radius:999px;"></div></div>
                    </td>
                    <td style="text-align:center;font-weight:800;color:#111827;">${grade10} / 10</td>
                    <td style="text-align:center;">
                      <span style="display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700;background:${passed ? '#ecfdf5' : '#fff1f2'};color:${passed ? '#059669' : '#E11D48'};">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">${passed ? '<polyline points="20 6 9 17 4 12"/>' : '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'}</svg>
                        ${h.annulled ? 'Anulado' : (passed ? 'Aprobado' : 'Reprobado')}
                      </span>
                    </td>
                    <td style="white-space:nowrap;text-align:center;">
                      <button type="button" class="ires-act-btn" title="Consultar detalle" onclick="window.InstitutionalExamView.viewIndividualResult('${this.esc(h.examId)}')" style="background:#e0f2fe;color:#0284C7;">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      <button type="button" class="ires-act-btn" title="Analizar desempeño" onclick="window.InstitutionalExamView.setTab('certificates')" style="background:#f3e8ff;color:#6938EF;">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>
                      </button>
                      <button type="button" class="ires-act-btn" title="Descargar informe PDF" onclick="window.InstitutionalExamView.openExamPdfReport('${this.esc(h.examId)}')" style="background:#ffe4e6;color:#E11D48;">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          `}
        </div>

        <div class="ires-panel">
          <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid #e2e8f0;">
            <div style="display:flex;align-items:center;gap:9px;">
              <span style="width:32px;height:32px;border-radius:9px;background:#f5f3ff;color:#6938EF;display:inline-flex;align-items:center;justify-content:center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              </span>
              <h3 style="margin:0;font-size:19px;font-weight:800;color:#111827;">Próximas actividades</h3>
            </div>
            <span style="padding:3px 10px;border-radius:999px;background:#f5f3ff;color:#6938EF;font-size:12px;font-weight:700;">${pendingActivities.length}</span>
          </div>
          ${pendingActivities.length === 0 ? `
            <div style="padding:1rem;border-radius:10px;background:#ecfdf5;color:#059669;font-size:13px;font-weight:700;">Estás al día con todas tus evaluaciones asignadas.</div>
          ` : `
            <div class="ires-agenda-grid">
              ${pendingActivities.slice(0, 6).map(ex => {
                const rawEnd = ex.expiresAt || ex.ends_at || null;
                const msLeft = rawEnd ? (new Date(rawEnd).getTime() - Date.now()) : null;
                const daysLeft = msLeft !== null ? Math.ceil(msLeft / 86400000) : null;
                const borderCol = daysLeft === null ? '#6938EF' : (daysLeft <= 0 ? '#E11D48' : (daysLeft <= 3 ? '#EA580C' : '#0284C7'));
                const dueLabel = this.formatAvailableUntil(ex);
                return `
                  <div onclick="window.InstitutionalExamView.setTab('exam')" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:#ffffff;border:1px solid #e2e8f0;border-left:3px solid ${borderCol};box-shadow:0 2px 8px rgba(15,23,42,0.03);cursor:pointer;">
                    <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                      <span style="width:30px;height:30px;border-radius:8px;background:#f8fafc;color:${borderCol};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      </span>
                      <div style="min-width:0;">
                        <div style="font-size:13.5px;font-weight:700;color:#111827;line-height:1.25;">${this.esc(ex.title || 'Evaluación')}</div>
                        <div style="display:flex;align-items:center;gap:5px;font-size:12px;color:#475569;margin-top:2px;">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                          <span>${this.esc(dueLabel)}</span>
                        </div>
                      </div>
                    </div>
                    <span style="color:${borderCol};display:inline-flex;align-items:center;flex-shrink:0;">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>
                    </span>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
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
      const femaleNonA = new Set(['meli', 'belen', 'carmen', 'rocio', 'pilar', 'mercedes', 'dolores', 'luz', 'sol', 'mar', 'flor', 'paz', 'beatriz', 'raquel', 'esther', 'ester', 'ruth', 'noemi', 'abigail', 'ines', 'iris', 'ingrid', 'astrid', 'liz', 'yuli', 'yuliet', 'karen', 'katherine', 'stephanie', 'nicole', 'michelle', 'melanie', 'natalie', 'valerie', 'zoe', 'chloe', 'eimy', 'amy', 'emily', 'ashley', 'kimberly', 'kelly', 'jennifer', 'stephany', 'wendy', 'cindy', 'nancy', 'mary', 'lizeth', 'lisseth', 'janeth', 'margaret', 'elizabeth', 'sarah', 'edith', 'judith', 'miriam', 'yamile', 'yurani', 'leidy', 'lady', 'deisy', 'daisy', 'angie', 'jenny', 'shirley', 'vivian', 'solange', 'giselle', 'araceli', 'aylen', 'maylen']);
      return first.endsWith('a') || femaleNonA.has(first);
    };
    const fem = isFemaleName(userName);

    const TIERS = [
      { min: 95, max: 100, stars: 3, level: 'PROFESIONAL', range: '95–100%', bg: 'linear-gradient(155deg,#f59e0b 0%,#b45309 55%,#78350f 100%)', border: '#fde047', glow: 'rgba(250,204,21,0.55)', pillBg: '#fef3c7', pillColor: '#92400e', msg: (t) => `¡Excelente y perfecto desempeño en ${t}! Nivel profesional alcanzado.` },
      { min: 80, max: 94,  stars: 2, level: 'BUENO',       range: '80–94%',  bg: 'linear-gradient(155deg,#6366f1 0%,#4338ca 55%,#1e1b4b 100%)', border: '#818cf8', glow: 'rgba(129,140,248,0.5)', pillBg: '#e0e7ff', pillColor: '#3730a3', msg: (t) => `¡Muy buen trabajo en ${t}! Estás muy cerca de la excelencia.` },
      { min: 50, max: 79,  stars: 1, level: 'EN PROCESO',  range: '50–79%',  bg: 'linear-gradient(155deg,#10b981 0%,#059669 55%,#064e3b 100%)', border: '#34d399', glow: 'rgba(52,211,153,0.5)',  pillBg: '#dcfce7', pillColor: '#166534', msg: (t) => `¡Aprobado en ${t}! Estás en proceso, sigue fortaleciendo tus conocimientos.` },
      { min: 0,  max: 49,  stars: 0, level: 'SIGUE INTENTANDO', range: '0–49%', bg: 'linear-gradient(155deg,#334155 0%,#1e293b 55%,#0f172a 100%)', border: '#94a3b8', glow: 'rgba(148,163,184,0.35)', pillBg: '#f1f5f9', pillColor: '#334155', msg: (t) => `¡Lástima, sigue intentando en ${t}! Repasa los temas y vuelve a intentarlo.` }
    ];

    const getTier = (pct) => {
      const p = Number(pct || 0);
      return TIERS.find(t => p >= t.min && p <= t.max) || TIERS[TIERS.length - 1];
    };

    const hexBadge = (t, centerTitle, size = 400, certData = null) => {
      const h = Math.round(size * 1.15);
      if (certData) {
        const crown3D = `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Crown/3D/crown_3d.png" alt="👑" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 5px 8px rgba(0,0,0,0.45));" />`;
        const brain3D = `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Brain/3D/brain_3d.png" alt="🧠" width="42" height="42" style="object-fit:contain;filter:drop-shadow(0 5px 8px rgba(0,0,0,0.45));" />`;
        const trophy3D = `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="🏆" width="28" height="28" style="object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.45));" />`;
        const star3D = (sz = 30) => `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Star/3D/star_3d.png" alt="★" width="${sz}" height="${sz}" style="object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));" />`;
        return `
          <div style="position:relative; width:${size}px; max-width:100%; min-height:${h}px; margin:0 auto; filter:drop-shadow(0 18px 28px ${t.glow}) drop-shadow(0 6px 0 rgba(15,23,42,0.35));">
            <svg viewBox="0 0 360 414" preserveAspectRatio="none" shape-rendering="geometricPrecision" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2;">
              <defs>
                <linearGradient id="pureGoldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#8a5a00"/>
                  <stop offset="22%" stop-color="#d4af37"/>
                  <stop offset="48%" stop-color="#fff0a5"/>
                  <stop offset="72%" stop-color="#c59b27"/>
                  <stop offset="100%" stop-color="#6e4400"/>
                </linearGradient>
              </defs>
              <polygon points="180,6 354,72 354,342 180,408 6,342 6,72" fill="none" stroke="url(#pureGoldBorder)" stroke-width="12" stroke-linejoin="round"/>
            </svg>
            <div style="position:relative; z-index:1; width:100%; height:100%; min-height:${h}px; clip-path:polygon(50% 1.5%, 98.5% 17.5%, 98.5% 82.5%, 50% 98.5%, 1.5% 82.5%, 1.5% 17.5%); background:radial-gradient(circle at 28% 18%, rgba(255,255,255,0.28) 0%, transparent 52%), ${t.bg}; color:#ffffff; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:1.5rem 1.8rem; box-sizing:border-box; text-align:center; gap:0.6rem; font-family:'Georgia', 'Times New Roman', serif; text-shadow:0 2px 6px rgba(0,0,0,0.45);">
              ${crown3D}
              <div style="display:flex; align-items:center; gap:0.55rem; font-family:'Inter', system-ui, sans-serif; font-size:1.3rem; font-weight:950; letter-spacing:3px;">
                ${brain3D}
                <span>MENTIX<sup style="font-size:0.62rem; opacity:0.9;">®</sup></span>
              </div>
              <div style="background:linear-gradient(180deg,#f3d478 0%,#d4af37 55%,#8a5a00 100%); color:#3b2300; font-family:'Georgia', serif; font-size:0.72rem; font-weight:900; letter-spacing:1.6px; padding:0.28rem 1.15rem; border-radius:999px; box-shadow:0 4px 10px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.7); text-shadow:none; margin:0.1rem 0;">INSIGNIA OFICIAL</div>
              <div style="font-size:0.86rem; line-height:1.3; margin-top:0.2rem; max-width:92%; word-break:break-word;">Asignatura: <strong>${centerTitle}</strong></div>
              <div style="font-size:0.78rem; display:inline-flex; align-items:center; justify-content:center; gap:0.45rem; white-space:nowrap; margin-top:0.15rem;">
                <span>Aprobación:</span>
                <span style="background:linear-gradient(180deg,#f3d478 0%,#d4af37 65%,#9a6b00 100%); color:#3b2300; padding:0.18rem 0.72rem; border-radius:999px; font-family:'Inter', system-ui, sans-serif; font-weight:900; font-variant-numeric:tabular-nums; line-height:1.2; text-shadow:none; box-shadow:0 3px 8px rgba(0,0,0,0.3);">${certData.pct}% · ${Number(certData.pct) >= 50 ? 'APROBADO' : 'EN PROGRESO'}</span>
              </div>
              <div style="margin-top:0.35rem; display:flex; align-items:center; gap:0.4rem; font-family:'Inter', system-ui, sans-serif; font-size:0.84rem; font-weight:900; letter-spacing:2px; opacity:0.98;">
                ${trophy3D}
                <span>NIVEL: ${t.level}</span>
              </div>
              ${t.stars > 0 ? `<div style="display:inline-flex;align-items:center;justify-content:center;gap:0.35rem;margin-top:0.2rem;">${Array.from({length: t.stars}, () => star3D(30)).join('')}</div>` : `<div style="font-size:0.78rem; color:#fde68a; font-weight:700; margin-top:0.2rem;">Sigue intentando</div>`}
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
              if (Number(h.pct || 0) < 50) {
                const pVal = Number(h.pct || 0);
                const salutation = fem ? 'Estimada' : 'Estimado';
                let statusBadge = 'Acreditación No Alcanzada';
                let accentColor = '#991b1b';
                let badgeBg = '#fef2f2';
                let badgeBorder = '#fecaca';
                let scoreMsg = '';
                if (pVal === 0) {
                  statusBadge = 'Sin Acreditación · 0%';
                  scoreMsg = `${salutation} <strong>${student}</strong>, la <strong>Dirección Académica de Mentix®</strong> deja constancia de que en esta evaluación obtuvo una calificación de <strong>0% (0.0 / 10.0)</strong>, ya sea por ausencia de respuestas correctas o por anulación del intento. No se alcanzó el mínimo aprobatorio del <strong>50%</strong>; es indispensable revisar los contenidos base y las normas de la prueba antes de volver a presentarla.`;
                } else if (pVal < 30) {
                  statusBadge = 'Nivel Inicial · Refuerzo Requerido';
                  accentColor = '#b91c1c';
                  scoreMsg = `${salutation} <strong>${student}</strong>, la <strong>Dirección Académica de Mentix®</strong> registra un puntaje de <strong>${pVal}% (${grade10} / 10.0)</strong>. Este resultado refleja una comprensión inicial aún insuficiente respecto al estándar mínimo del <strong>50%</strong> para obtener la insignia oficial. Te recomendamos repasar los conceptos fundamentales de <strong>${title}</strong> y practicar con material de apoyo.`;
                } else {
                  statusBadge = 'Cerca del Umbral · Por Aprobar';
                  accentColor = '#b45309';
                  badgeBg = '#fffbeb';
                  badgeBorder = '#fde68a';
                  scoreMsg = `${salutation} <strong>${student}</strong>, la <strong>Dirección Académica de Mentix®</strong> informa que obtuvo <strong>${pVal}% (${grade10} / 10.0)</strong>, quedando muy cerca del umbral mínimo aprobatorio del <strong>50%</strong>. Ya cuentas con una base parcial en <strong>${title}</strong>; refuerza los temas con mayor dificultad para alcanzar tu certificado oficial en la próxima oportunidad.`;
                }
                return `
                  <div style="max-width:780px; margin:0 auto; width:100%; background:linear-gradient(135deg,#ffffff 0%,#f8fafc 100%); border:1.5px solid #cbd5e1; border-top:4px solid ${accentColor}; border-radius:14px; padding:1.6rem 2rem; box-shadow:0 12px 30px rgba(15,23,42,0.07); font-family:'Inter',system-ui,sans-serif;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.65rem; border-bottom:1px solid #e2e8f0; padding-bottom:0.55rem;">
                      <span style="font-size:0.72rem; font-weight:800; letter-spacing:1.8px; text-transform:uppercase; color:#475569;">Dictamen Académico Oficial · Mentix®</span>
                      <span style="font-size:0.74rem; font-weight:800; color:${accentColor}; background:${badgeBg}; border:1px solid ${badgeBorder}; padding:0.2rem 0.65rem; border-radius:999px;">${statusBadge}</span>
                    </div>
                    <h3 style="margin:0 0 0.6rem; font-family:'Georgia','Times New Roman',serif; font-size:1.25rem; font-weight:700; color:#0f172a;">${title}</h3>
                    <p style="margin:0 0 0.9rem; font-size:0.93rem; color:#334155; line-height:1.7;">${scoreMsg}</p>
                    <div style="font-size:0.78rem; color:#64748b; border-top:1px dashed #cbd5e1; padding-top:0.55rem; display:flex; justify-content:space-between;">
                      <span>Dirección Académica · Mentix®</span>
                      <span>Umbral mínimo requerido: 50%</span>
                    </div>
                  </div>
                `;
              }
              return `
                <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:1.75rem; padding:0.5rem 0;">
                  <div style="flex:0 0 auto; display:flex; align-items:center; justify-content:center;">
                    ${hexBadge(t, title, 340, { student, pct: h.pct })}
                  </div>
                  <div style="flex:1 1 460px; max-width:680px; background:linear-gradient(135deg,#ffffff 0%,#f8fafc 60%,#f1f5f9 100%); border:2px solid #cbd5e1; outline:1.5px solid #d4af37; outline-offset:-8px; border-radius:18px; padding:1.75rem 2rem; box-shadow:0 16px 36px rgba(15,23,42,0.10); display:flex; flex-wrap:wrap; align-items:center; gap:1.75rem; position:relative; overflow:hidden; font-family:'Georgia','Times New Roman',serif;">
                    <div style="flex:0 0 auto; display:flex; flex-direction:column; align-items:center;">
                      <div style="width:162px; height:186px; clip-path:polygon(50% 0%, 98% 22%, 98% 78%, 50% 100%, 2% 78%, 2% 22%); background:linear-gradient(135deg,#8a5a00,#d4af37,#fff0a5,#b8860b,#6e4400); padding:4px; filter:drop-shadow(0 10px 20px rgba(15,23,42,0.22));">
                        <div style="width:100%; height:100%; clip-path:polygon(50% 0%, 98% 22%, 98% 78%, 50% 100%, 2% 78%, 2% 22%); background:linear-gradient(160deg,#0f172a 0%,#1e293b 60%,#1e1b4b 100%); color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0.75rem;">
                          <div style="font-family:'Inter',system-ui,sans-serif; font-size:0.7rem; font-weight:800; letter-spacing:2.5px; color:#f3d478; margin-bottom:0.3rem;">MENTIX®</div>
                          <div style="background:linear-gradient(180deg,#f3d478,#d4af37,#8a5a00); color:#3b2300; font-family:'Inter',system-ui,sans-serif; font-size:0.74rem; font-weight:900; padding:0.2rem 0.8rem; border-radius:999px; letter-spacing:1.2px;">${t.level}</div>
                          <div style="font-family:'Inter',system-ui,sans-serif; font-size:1.7rem; font-weight:900; margin-top:0.35rem; line-height:1;">${h.pct}%</div>
                          ${t.stars > 0 ? `<div style="display:inline-flex;align-items:center;gap:0.2rem;margin-top:0.3rem;">${Array.from({length: t.stars}, () => `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Star/3D/star_3d.png" alt="★" width="22" height="22" style="object-fit:contain;" />`).join('')}</div>` : `<div style="font-size:0.7rem; color:#cbd5e1; margin-top:0.25rem; font-weight:700;">Sin estrellas</div>`}
                        </div>
                      </div>
                    </div>
                    <div style="flex:1 1 260px; min-width:0;">
                      <div style="font-family:'Inter',system-ui,sans-serif; font-size:0.72rem; font-weight:800; letter-spacing:2.2px; text-transform:uppercase; color:#b45309; margin-bottom:0.25rem;">Certificado Oficial de Aprobación</div>
                      <div style="font-size:1.35rem; font-weight:700; color:#0f172a; border-bottom:1.5px solid #e2e8f0; padding-bottom:0.55rem; margin-bottom:0.75rem;">Mentix® Academic</div>
                      <div style="display:flex; flex-direction:column; gap:0.42rem; font-family:'Inter',system-ui,sans-serif; font-size:0.92rem; color:#334155;">
                        <div><span style="color:#64748b; font-weight:600;">Otorgado a:</span> <strong style="color:#0f172a; font-size:1.1rem; font-family:'Georgia',serif;">${student}</strong></div>
                        <div><span style="color:#64748b; font-weight:600;">Evaluación:</span> <strong style="color:#0f172a;">${title}</strong></div>
                        <div><span style="color:#64748b; font-weight:600;">Calificación:</span> <strong style="color:#1e3a8a;">${h.pct}% (Nota ${grade10} / 10.0)</strong></div>
                      </div>
                      <div style="margin-top:0.85rem; padding-top:0.65rem; border-top:1px dashed #cbd5e1; display:flex; justify-content:space-between; align-items:center; font-family:'Inter',system-ui,sans-serif; font-size:0.78rem; color:#64748b;">
                        <span>${t.msg(title)}</span>
                        <span style="font-weight:800; color:#0f172a;">MENTIX® Verificado</span>
                      </div>
                    </div>
                  </div>
                </div>
              `;
            }).join('<div style="width:100%;height:2px;background:linear-gradient(90deg,transparent,#cbd5e1 18%,#94a3b8 50%,#cbd5e1 82%,transparent);margin:0.35rem 0;"></div>')}
          </div>
        `}
      </div>
    `;
  },

  renderHistoryTab() {
    const inProg = this.getAllInProgress();
    const hist = this.getHistory();
    const toGrade10 = (pct) => (Math.round((Number(pct || 0) / 10) * 10) / 10).toFixed(1);
    return `
      <style>
        .ihis-prog-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;}
        .ihis-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;box-shadow:0 4px 14px rgba(15,23,42,0.04);transition:transform .16s ease,box-shadow .16s ease;}
        .ihis-card:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(15,23,42,0.08);}
      </style>

      ${inProg.length > 0 ? `
        <div class="ieval-card" style="margin-bottom:14px;padding:18px;border-radius:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
            <div style="display:flex;align-items:center;gap:9px;">
              <span style="width:32px;height:32px;border-radius:9px;background:#f5f3ff;color:#6938EF;display:inline-flex;align-items:center;justify-content:center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              </span>
              <h3 style="margin:0;font-size:19px;font-weight:800;color:#111827;">Evaluaciones en progreso</h3>
            </div>
            <span style="padding:3px 10px;border-radius:999px;background:#fff7ed;color:#EA580C;font-size:12px;font-weight:700;">${inProg.length} activa${inProg.length === 1 ? '' : 's'}</span>
          </div>
          <div class="ihis-prog-grid">
            ${inProg.map(p => {
              const tot = Math.max(1, Number(p.totalQuestions || 1));
              const ans = Number(p.answeredCount || 0);
              const pct = Math.round((ans / tot) * 100);
              const curQ = Math.min(tot, Number(p.currentIndex || 0) + 1);
              const sec = Number(p.secondsLeft || 0);
              const timerCol = sec < 60 ? '#E11D48' : (sec < 300 ? '#EA580C' : '#0284C7');
              return `
                <div class="ihis-card" style="border-top:3px solid #6938EF;display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                    <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                      <span style="width:34px;height:34px;border-radius:10px;background:#eef2ff;color:#6938EF;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      </span>
                      <div>
                        <div style="font-size:15.5px;font-weight:800;color:#111827;line-height:1.25;">${this.esc(p.examTitle)}</div>
                        <span style="display:inline-block;margin-top:3px;font-size:11px;font-weight:700;color:#4338CA;background:#eef2ff;padding:2px 8px;border-radius:999px;">Retomable desde el punto exacto</span>
                      </div>
                    </div>
                    <span style="padding:3px 9px;border-radius:999px;background:#fff7ed;color:#EA580C;font-size:11.5px;font-weight:700;white-space:nowrap;">En progreso</span>
                  </div>
                  <div>
                    <div style="display:flex;justify-content:space-between;font-size:12.5px;color:#475569;margin-bottom:5px;">
                      <span>Pregunta <strong style="color:#111827;">${curQ}</strong> de <strong style="color:#111827;">${tot}</strong> · ${ans} respondidas</span>
                      <strong style="color:#6938EF;">${pct}%</strong>
                    </div>
                    <div style="height:8px;background:#e2e8f0;border-radius:999px;overflow:hidden;">
                      <div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#6938EF,#0284C7);border-radius:999px;"></div>
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid #f1f5f9;">
                    <div>
                      <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;">Tiempo restante</div>
                      <div style="font-size:27px;font-weight:800;color:${timerCol};line-height:1.1;font-variant-numeric:tabular-nums;">${this.formatTime(sec)}</div>
                    </div>
                    <button type="button" onclick="window.InstitutionalExamView.resumeExam('${this.esc(p.examId)}')" style="display:inline-flex;align-items:center;gap:6px;padding:10px 16px;border-radius:10px;border:none;background:linear-gradient(135deg,#6938EF,#4338CA);color:#fff;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 6px 16px rgba(105,56,239,0.28);">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                      <span>Continuar evaluación</span>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      ` : `
        <div class="ieval-card" style="margin-bottom:14px;padding:14px 18px;border-radius:12px;display:flex;align-items:center;gap:10px;color:#475569;font-size:13.5px;font-weight:600;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.2"><polyline points="20 6 9 17 4 12"/></svg>
          <span>No tienes evaluaciones en progreso pendientes por retomar.</span>
        </div>
      `}

      <div class="ieval-card" style="padding:18px;border-radius:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #e2e8f0;">
          <div style="display:flex;align-items:center;gap:9px;">
            <span style="width:32px;height:32px;border-radius:9px;background:#f5f3ff;color:#6938EF;display:inline-flex;align-items:center;justify-content:center;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="9"/></svg>
            </span>
            <h3 style="margin:0;font-size:19px;font-weight:800;color:#111827;">Historial de evaluaciones completadas</h3>
          </div>
          <span style="padding:3px 10px;border-radius:999px;background:#f5f3ff;color:#6938EF;font-size:12px;font-weight:700;">${hist.length}</span>
        </div>
        ${hist.length === 0 ? `
          <p style="color:#475569;margin:0;font-size:13.5px;">Aún no tienes evaluaciones completadas.</p>
        ` : `
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${hist.map(h => {
              const pct = Number(h.pct || 0);
              const passed = pct >= 50 && !h.annulled;
              const grade10 = h.teacherGrade !== undefined ? h.teacherGrade : toGrade10(pct);
              const col = h.annulled ? '#E11D48' : (passed ? '#059669' : '#E11D48');
              return `
                <div class="ihis-card" style="padding:12px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;border-left:3px solid ${col};">
                  <div style="display:flex;align-items:center;gap:10px;min-width:220px;flex:1;">
                    <span style="width:34px;height:34px;border-radius:10px;background:#f8fafc;color:#6938EF;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    </span>
                    <div style="min-width:0;">
                      <div style="font-size:15px;font-weight:800;color:#111827;">${this.esc(h.examTitle)}</div>
                      <div style="font-size:12px;color:#475569;margin-top:2px;">${new Date(h.finishedAt).toLocaleString()} · <strong>${h.correct}/${h.total}</strong> aciertos</div>
                    </div>
                  </div>
                  <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                    <div style="text-align:right;min-width:85px;">
                      <div style="font-size:17px;font-weight:800;color:${col};line-height:1.1;">${pct}% <span style="font-size:12px;color:#111827;">(${grade10}/10)</span></div>
                      <div style="width:85px;height:4px;background:#e2e8f0;border-radius:999px;margin-top:4px;overflow:hidden;"><div style="width:${pct}%;height:100%;background:${col};border-radius:999px;"></div></div>
                    </div>
                    <span style="padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:700;background:${passed ? '#ecfdf5' : '#fff1f2'};color:${col};">${h.annulled ? 'Anulado' : (passed ? 'Aprobado' : 'Reprobado')}</span>
                    <div style="display:flex;gap:6px;">
                      <button type="button" title="Consultar resultados" onclick="window.InstitutionalExamView.viewIndividualResult('${this.esc(h.examId)}')" style="border:none;background:#e0f2fe;color:#0284C7;border-radius:8px;padding:6px 8px;cursor:pointer;display:inline-flex;align-items:center;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                      <button type="button" title="Análisis / Certificado" onclick="window.InstitutionalExamView.setTab('certificates')" style="border:none;background:#f3e8ff;color:#6938EF;border-radius:8px;padding:6px 8px;cursor:pointer;display:inline-flex;align-items:center;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg></button>
                      <button type="button" title="Informe PDF" onclick="window.InstitutionalExamView.openExamPdfReport('${this.esc(h.examId)}')" style="border:none;background:#ffe4e6;color:#E11D48;border-radius:8px;padding:6px 8px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font-weight:700;font-size:11.5px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>PDF</button>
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

  openExamPdfReport(examId) {
    const u = window.appState?.currentUser || { name: 'Estudiante' };
    const hist = this.getHistory().filter(h => String(h.examId) === String(examId));
    const h = hist[0];
    if (!h) return window.print();
    const pct = Number(h.pct || 0);
    const total = Number(h.total || 0);
    const correct = Number(h.correct || 0);
    const wrong = Math.max(0, total - correct);
    const errPct = total > 0 ? Math.round((wrong / total) * 100) : 0;
    const grade10 = h.teacherGrade !== undefined ? h.teacherGrade : (Math.round((pct / 10) * 10) / 10).toFixed(1);
    const passed = pct >= 50 && !h.annulled;
    const statusTxt = h.annulled ? 'Anulado' : (passed ? 'Aprobado' : 'Reprobado');
    const goalPct = Number(this.academicGoalPct || 80);
    const gap = Math.max(0, goalPct - pct);
    const examObj = (this.availableExams || []).find(ex => String(ex?.id) === String(examId))
      || (window.appState?.challenges || []).find(ex => String(ex?.id) === String(examId))
      || (String(this.challenge?.id) === String(examId) ? this.challenge : null);
    const rawQs = Array.isArray(examObj?.questions) ? examObj.questions : [];
    const findRealCorrectIdx = (qObj, opts) => {
      if (!Array.isArray(opts) || opts.length === 0) return -1;
      if (qObj && Array.isArray(qObj.correctAnswer) && qObj.correctAnswer.length > 0) {
        const n = Number(qObj.correctAnswer[0]);
        if (!isNaN(n) && n >= 0) return n;
      }
      if (qObj && qObj.correctAnswer !== undefined && qObj.correctAnswer !== null && qObj.correctAnswer !== '' && !isNaN(Number(qObj.correctAnswer))) {
        const n = Number(qObj.correctAnswer);
        if (n >= 0) return n;
      }
      const byFlag = opts.findIndex(o => o && (o.isCorrect === true || o.isCorrect === 'true' || o.isCorrect === 1 || o.correct === true || o.correct === 'true' || o.correct === 1 || o.is_correct === true || o.is_correct === 'true' || o.is_correct === 1));
      if (byFlag >= 0) return byFlag;
      if (qObj && qObj.correctIndex !== undefined && qObj.correctIndex !== null && qObj.correctIndex !== '') return Number(qObj.correctIndex);
      if (qObj && qObj.correctOption !== undefined && qObj.correctOption !== null && qObj.correctOption !== '') return Number(qObj.correctOption);
      return -1;
    };
    const detailList = Array.isArray(h.detail) && h.detail.length > 0
      ? h.detail
      : rawQs.map((q, idx) => {
          const opts = Array.isArray(q.options) ? q.options : [];
          const ci = findRealCorrectIdx(q, opts);
          return {
            qIndex: idx,
            question: q.text || q.question || '',
            chosen: undefined,
            chosenText: '',
            correctIdx: ci,
            correctText: ci >= 0 && opts[ci] ? (opts[ci].text || '') : '',
            isRight: false
          };
        });
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const detailRows = detailList.map((d, i) => {
      const qObj = rawQs.find(rq => d.question && String(rq?.text || rq?.question || '').trim() === String(d.question).trim())
        || rawQs[d.qIndex !== undefined ? d.qIndex : i];
      const opts = Array.isArray(qObj?.options) ? qObj.options : [];
      const chosenIdx = d.chosen !== undefined && d.chosen !== null ? Number(d.chosen) : -1;
      const realCIdx = findRealCorrectIdx(qObj, opts);
      const cIdx = realCIdx >= 0 ? realCIdx : (d.correctIdx !== undefined && d.correctIdx >= 0 ? Number(d.correctIdx) : -1);
      const chosenTxt = d.chosenText || (chosenIdx >= 0 && opts[chosenIdx] ? (opts[chosenIdx].text || String(opts[chosenIdx])) : '');
      const correctTxt = (cIdx >= 0 && opts[cIdx] ? (opts[cIdx].text || String(opts[cIdx])) : '') || d.correctText || '';
      const isActuallyRight = chosenIdx >= 0 && cIdx >= 0 ? (chosenIdx === cIdx) : !!d.isRight;
      const chosenLabel = chosenIdx >= 0
        ? `${letters[chosenIdx] ? letters[chosenIdx] + ') ' : ''}${this.esc(chosenTxt || 'Opción ' + (chosenIdx + 1))}`
        : '<span style="color:#64748b;font-style:italic;">Sin responder</span>';
      const correctLabel = cIdx >= 0
        ? `${letters[cIdx] ? letters[cIdx] + ') ' : ''}${this.esc(correctTxt || 'Opción ' + (cIdx + 1))}`
        : '<span style="color:#64748b;">—</span>';
      const stateBadge = isActuallyRight
        ? '<span style="color:#065f46;background:#dcfce7;padding:2px 8px;border-radius:999px;font-weight:700;font-size:11px;">✓ Correcta</span>'
        : (chosenIdx >= 0
            ? '<span style="color:#991b1b;background:#fee2e2;padding:2px 8px;border-radius:999px;font-weight:700;font-size:11px;">✕ Incorrecta</span>'
            : '<span style="color:#475569;background:#f1f5f9;padding:2px 8px;border-radius:999px;font-weight:700;font-size:11px;">— Omitida</span>');
      return `<tr>
        <td style="font-weight:700;color:#475569;">${i + 1}</td>
        <td><strong>${this.esc(d.question || qObj?.text || 'Pregunta ' + (i + 1))}</strong></td>
        <td style="color:${isActuallyRight ? '#065f46' : '#991b1b'};font-weight:600;">${chosenLabel}</td>
        <td style="color:#065f46;font-weight:700;">${correctLabel}</td>
        <td class="r">${stateBadge}</td>
      </tr>`;
    }).join('');
    const w = window.open('', '_blank', 'width=920,height=940');
    if (!w) return window.print();
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Informe - ${this.esc(h.examTitle)}</title><style>body{font-family:'Georgia','Times New Roman',serif;color:#111827;margin:36px 44px;line-height:1.5;} .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #e2e8f0;padding-bottom:14px;margin-bottom:22px;} .brand{border-left:3px solid #0F172A;padding-left:12px;font-family:'Inter',sans-serif;} .sec{color:#7f1d1d;font-family:'Inter',sans-serif;font-size:12px;font-weight:800;letter-spacing:0.8px;margin:22px 0 8px;} table{width:100%;border-collapse:collapse;font-family:'Inter',sans-serif;font-size:12.5px;} td,th{padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top;} th{background:#0F172A;color:#fff;} .r{text-align:right;white-space:nowrap;}</style></head><body>
      <div class="top"><div class="brand"><strong style="font-size:22px;">Mentix</strong><div style="font-size:10px;color:#475569;letter-spacing:1px;">PLATAFORMA DE EVALUACIÓN ACADÉMICA</div></div><div style="text-align:right;font-family:'Inter',sans-serif;"><div style="color:#7f1d1d;font-weight:800;font-size:12px;">GESTIÓN ACADÉMICA</div><div style="font-size:11px;color:#64748b;">Informe Oficial</div></div></div>
      <h1 style="color:#7f1d1d;margin:0 0 4px;font-size:26px;">Informe individual de resultados</h1>
      <div style="color:#475569;font-size:14px;margin-bottom:18px;">Evaluación de conocimientos</div>
      <div class="sec">01 &nbsp; IDENTIFICACIÓN DE LA EVALUACIÓN</div>
      <table><tr><td>Estudiante</td><td><strong>${this.esc(u.name || 'Estudiante')}</strong></td></tr><tr><td>Evaluación</td><td><strong>${this.esc(h.examTitle)}</strong></td></tr><tr><td>Fecha de presentación</td><td>${new Date(h.finishedAt).toLocaleString()}</td></tr><tr><td>Escala de calificación</td><td>0 a 10</td></tr></table>
      <div class="sec">02 &nbsp; RESULTADOS CUANTITATIVOS</div>
      <table><thead><tr><th>Indicador</th><th class="r">Resultado registrado</th></tr></thead><tbody>
        <tr><td>Preguntas de la evaluación</td><td class="r">${total}</td></tr>
        <tr><td>Respuestas correctas</td><td class="r">${correct} (${pct} %)</td></tr>
        <tr><td>Respuestas incorrectas</td><td class="r">${wrong} (${errPct} %)</td></tr>
        <tr><td>Puntaje registrado</td><td class="r">${h.score || 0}</td></tr>
        <tr><td>Calificación obtenida</td><td class="r"><strong>${grade10} / 10</strong></td></tr>
        <tr><td>Estado de la evaluación</td><td class="r"><strong>${statusTxt}</strong></td></tr>
      </tbody></table>
      <div class="sec">03 &nbsp; ANÁLISIS DEL DESEMPEÑO</div>
      <p style="font-family:'Inter',sans-serif;font-size:13px;">El estudiante obtuvo ${correct} respuestas correctas de un total de ${total} preguntas, correspondientes al ${pct} % de aciertos. El estado registrado por la plataforma es <strong>${statusTxt}</strong>.</p>
      <div style="height:10px;background:#e2e8f0;border-radius:4px;overflow:hidden;margin:10px 0 6px;"><div style="width:${pct}%;height:100%;background:#0F172A;"></div></div>
      <div style="display:flex;justify-content:space-between;font-family:'Inter',sans-serif;font-size:12px;font-weight:700;"><span>${pct} % de aciertos</span><span>Referencia: ${goalPct} % · Brecha: ${gap} puntos porcentuales</span></div>
      ${detailRows ? `
        <div class="sec">04 &nbsp; DETALLE DE PREGUNTAS Y RESPUESTAS</div>
        <table>
          <thead><tr><th>#</th><th>Pregunta</th><th>Tu respuesta</th><th>Respuesta correcta</th><th class="r">Estado</th></tr></thead>
          <tbody>${detailRows}</tbody>
        </table>
      ` : ''}
      <div class="sec">${detailRows ? '05' : '04'} &nbsp; ORIENTACIONES ACADÉMICAS</div>
      <p style="font-family:'Inter',sans-serif;font-size:13px;">Se recomienda revisar la retroalimentación disponible, reforzar los contenidos evaluados mediante ejercicios de aplicación y efectuar una nueva medición del aprendizaje, conforme a las disposiciones académicas aplicables.</p>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    w.document.close();
  },

  viewIndividualResult(examId) {
    const hist = this.getHistory().filter(h => String(h.examId) === String(examId));
    const item = hist[0];
    if (!item) return this.setTab('results');
    const grade10 = (Number(item.pct || 0) / 10).toFixed(1);
    const passed = Number(item.pct || 0) >= 50;
    document.getElementById('ieval-indiv-res-modal')?.remove();
    const m = document.createElement('div');
    m.id = 'ieval-indiv-res-modal';
    m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
    m.innerHTML = `
      <div style="width:100%;max-width:480px;background:#fff;border-radius:22px;padding:1.75rem;box-shadow:0 24px 60px rgba(0,0,0,0.35);border-top:5px solid ${passed ? '#059669' : '#d97706'};font-family:'Inter',system-ui,sans-serif;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h3 style="margin:0;font-size:1.2rem;font-weight:900;color:#0f172a;">📊 Resultado Individual</h3>
          <button type="button" onclick="document.getElementById('ieval-indiv-res-modal').remove()" style="width:32px;height:32px;border-radius:50%;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:900;">✕</button>
        </div>
        <div style="font-size:1.05rem;font-weight:800;color:#1e293b;margin-bottom:0.75rem;">${this.esc(item.examTitle || 'Evaluación')}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;margin-bottom:1.25rem;">
          <div style="padding:0.9rem;border-radius:14px;background:#f8fafc;border:1px solid #e2e8f0;text-align:center;">
            <div style="font-size:0.78rem;color:#64748b;font-weight:700;">Calificación</div>
            <div style="font-size:1.75rem;font-weight:950;color:${passed ? '#059669' : '#d97706'};">${item.pct}%</div>
          </div>
          <div style="padding:0.9rem;border-radius:14px;background:#f8fafc;border:1px solid #e2e8f0;text-align:center;">
            <div style="font-size:0.78rem;color:#64748b;font-weight:700;">Nota</div>
            <div style="font-size:1.75rem;font-weight:950;color:#1e3a8a;">${grade10} / 10</div>
          </div>
        </div>
        <div style="font-size:0.88rem;color:#475569;margin-bottom:1.25rem;">
          Respuestas correctas: <strong>${item.correct || 0} de ${item.total || 0}</strong> · Estado: <strong style="color:${passed ? '#059669' : '#d97706'};">${passed ? 'Aprobado' : 'En progreso'}</strong>
        </div>
        <button type="button" onclick="document.getElementById('ieval-indiv-res-modal').remove()" class="ieval-btn-next" style="width:100%;">Cerrar</button>
      </div>
    `;
    document.body.appendChild(m);
  },

  renderHelpTab(examTitle, total) {
    const e3d = (path, fallback) => `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/${path}" alt="${fallback}" style="width:28px;height:28px;object-fit:contain;vertical-align:middle;flex-shrink:0;" onerror="this.outerHTML='<span style=&quot;font-size:1.35rem;vertical-align:middle;&quot;>${fallback}</span>'" />`;
    return `
      <div class="ieval-card" style="width:100%; max-width:none; margin:0; padding:1.75rem 2rem; border-radius:20px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.35rem; padding-bottom:1rem; border-bottom:1.5px solid #e2e8f0;">
          <div style="display:flex; align-items:center; gap:0.85rem;">
            ${e3d('Red%20question%20mark/3D/red_question_mark_3d.png', '❓')}
            <div>
              <h3 style="margin:0; font-size:1.45rem; font-weight:900; color:#0f172a;">Guía Completa y Normativa Oficial del Portal Estudiantil MENTIX</h3>
              <p style="margin:0.2rem 0 0; font-size:0.9rem; color:#475569; font-weight:500;">Lee detenidamente cada paso y norma antes de presentar cualquier evaluación.</p>
            </div>
          </div>
          <button type="button" class="ieval-btn-next" onclick="window.InstitutionalExamView.setTab('exam')">Volver a Presentar prueba</button>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(420px, 1fr)); gap:1.1rem; color:#1e293b; font-size:0.96rem; line-height:1.7;">
          <div style="padding:1.25rem 1.4rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.6rem;">
              ${e3d('Laptop/3D/laptop_3d.png', '💻')}
              <strong style="font-size:1.05rem; color:#0f172a;">1. Acceso e ingreso a tus asignaturas</strong>
            </div>
            <ol style="margin:0; padding-left:1.25rem; display:grid; gap:0.35rem;">
              <li>Inicia sesión únicamente con tu <strong>correo institucional</strong> registrado y tu contraseña.</li>
              <li>En la pestaña <strong>Presentar prueba</strong> verás cada asignatura separada en su propia tarjeta.</li>
              <li>Verifica el nombre del examen, la modalidad (<strong>Única</strong> o <strong>Aleatoria</strong>), la duración exacta, la fecha límite y tus intentos disponibles (<code>X / Y</code>).</li>
            </ol>
          </div>

          <div style="padding:1.25rem 1.4rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.6rem;">
              ${e3d('Incoming%20envelope/3D/incoming_envelope_3d.png', '📩')}
              <strong style="font-size:1.05rem; color:#0f172a;">2. Invitaciones a nuevas asignaturas</strong>
            </div>
            <ol style="margin:0; padding-left:1.25rem; display:grid; gap:0.35rem;">
              <li>Abre la pestaña <strong>Invitaciones</strong> en el menú lateral para revisar solicitudes pendientes de tus docentes.</li>
              <li>Haz clic en <strong>Unirse</strong> para inscribirte automáticamente; los exámenes de esa materia aparecerán de inmediato en tu portal.</li>
              <li>Si la invitación no corresponde a tu curso, selecciona <strong>Rechazar</strong>.</li>
            </ol>
          </div>

          <div style="padding:1.25rem 1.4rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.6rem;">
              ${e3d('Memo/3D/memo_3d.png', '📝')}
              <strong style="font-size:1.05rem; color:#0f172a;">3. Antes de iniciar la evaluación</strong>
            </div>
            <ol style="margin:0; padding-left:1.25rem; display:grid; gap:0.35rem;">
              <li>Asegúrate de tener conexión estable a internet y batería suficiente.</li>
              <li>Lee las <strong>instrucciones específicas</strong> que configuró tu docente antes de presionar <strong>Comenzar</strong>.</li>
              <li>Si no tienes intentos disponibles o el examen está vencido, el sistema bloqueará el inicio automáticamente.</li>
            </ol>
          </div>

          <div style="padding:1.25rem 1.4rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0;">
            <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.6rem;">
              ${e3d('Stopwatch/3D/stopwatch_3d.png', '⏱️')}
              <strong style="font-size:1.05rem; color:#0f172a;">4. Durante la prueba y control de tiempo</strong>
            </div>
            <ol style="margin:0; padding-left:1.25rem; display:grid; gap:0.35rem;">
              <li>Lee cada pregunta y selecciona una opción (A, B, C o D). Tu avance se guarda automáticamente.</li>
              <li>Usa <strong>← Anterior</strong>, <strong>Siguiente →</strong> o el panel numérico para navegar entre preguntas.</li>
              <li>Si el temporizador llega a <code>00:00</code>, el examen se <strong>enviará automáticamente</strong>; las preguntas sin responder contarán como incorrectas.</li>
              <li>Si sales o se cierra la sesión sin finalizar, podrás retomar desde <strong>Historial → Continuar evaluación</strong> exactamente donde quedaste.</li>
            </ol>
          </div>

          <div style="padding:1.25rem 1.4rem; border-radius:16px; background:#fff1f2; border:1.5px solid #fecdd3; grid-column:1 / -1;">
            <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.6rem;">
              ${e3d('Warning/3D/warning_3d.png', '⚠️')}
              <strong style="font-size:1.08rem; color:#9f1239;">5. Normativa estricta de seguridad y Modo Antitrampas</strong>
            </div>
            <ol style="margin:0; padding-left:1.25rem; display:grid; gap:0.4rem; color:#881337;">
              <li><strong>Prohibido cambiar de pestaña o ventana:</strong> No abras otras pestañas, aplicaciones ni minimices el navegador durante la prueba.</li>
              <li><strong>Pantalla completa obligatoria:</strong> Si el examen exige pantalla completa, no intentes salir con <code>Esc</code> ni cambiar el tamaño de la ventana.</li>
              <li><strong>Prohibido copiar, pegar o inspeccionar:</strong> Está bloqueado copiar texto, usar clic derecho o abrir herramientas de desarrollador (<code>F12</code>).</li>
              <li><strong>Sistema de alertas y anulación:</strong> Cada infracción registra una alerta inmediata. Al superar el límite permitido, el examen se <strong>anula automáticamente con calificación de 0%</strong>, queda marcado como <strong>Anulado</strong> y se reporta al docente.</li>
              <li><strong>Rehabilitación:</strong> Un examen anulado no puede volver a presentarse a menos que el docente te asigne un nuevo intento.</li>
            </ol>
          </div>

          <div style="padding:1.25rem 1.4rem; border-radius:16px; background:#f8fafc; border:1.5px solid #e2e8f0; grid-column:1 / -1;">
            <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.6rem;">
              ${e3d('Trophy/3D/trophy_3d.png', '🏆')}
              <strong style="font-size:1.05rem; color:#0f172a;">6. Resultados, Historial, Reportes PDF y Certificados</strong>
            </div>
            <ol style="margin:0; padding-left:1.25rem; display:grid; gap:0.35rem;">
              <li>Al finalizar, el botón cambiará a <strong>Consultar evaluación</strong> para revisar tu nota individual y retroalimentación.</li>
              <li>En <strong>Mis resultados</strong> puedes ver tu promedio general, distribución de aciertos y descargar tu <strong>informe oficial en PDF</strong>.</li>
              <li>En <strong>Certificados</strong> obtendrás insignias oficiales a partir del <strong>50%</strong>: <strong>1 estrella</strong> (50%–79% En progreso), <strong>2 estrellas</strong> (80%–94% Bueno) y <strong>3 estrellas</strong> (95%–100% Profesional / Excelente).</li>
            </ol>
          </div>
        </div>
      </div>
    `;
  }
};

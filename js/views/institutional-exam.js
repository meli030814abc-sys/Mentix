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
    if (!challenge) return Math.max(300, qCount * 60);
    const rawGlobalMin = Number(
      challenge.globalTimeMinutes ||
      challenge.global_time_minutes ||
      challenge.timeLimitMinutes ||
      challenge.time_limit_minutes ||
      challenge.durationMinutes ||
      challenge.duration_minutes ||
      challenge.timeLimit ||
      0
    );
    if (rawGlobalMin > 0) return Math.round(rawGlobalMin * 60);
    const rawDurSec = Number(
      challenge.duration_seconds ||
      challenge.durationSeconds ||
      challenge.time_limit_seconds ||
      challenge.timeLimitSeconds ||
      0
    );
    if (rawDurSec > 0) return Math.round(rawDurSec);
    const perQ = Number(
      challenge.timePerQuestion ||
      challenge.time_per_question ||
      challenge.question_duration_seconds ||
      challenge.questionDurationSeconds ||
      0
    );
    if (perQ > 0) return Math.max(60, qCount * perQ);
    // Respaldo: 1 minuto por pregunta (mínimo 5 min) si no viene configurado
    return Math.max(300, qCount * 60);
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
    const subjectAcFlag = this.challenge?._antiCheatEnabled;
    const groupAcFlag = this.group?.antiCheatEnabled;
    const isAntiCheatActive = subjectAcFlag !== undefined
      ? subjectAcFlag !== false
      : (groupAcFlag !== undefined ? groupAcFlag !== false : true);
    if (isAntiCheatActive && window.AntiCheatEngine && typeof window.AntiCheatEngine.start === 'function') {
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
    } else if (window.AntiCheatEngine && typeof window.AntiCheatEngine.stop === 'function') {
      try { window.AntiCheatEngine.stop(); } catch (e) {}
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
    return 'Sin fecha límite';
  },

  renderExamListTab(isJuvenil2 = false) {
    const exams = this.availableExams || [];
    const esc = (s) => this.esc(s);
    const renderJuvenil2Card = (ex, idx) => {
      const qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
      const mins = Math.round(this.computeTotalSeconds(ex, qCount) / 60);
      const title = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación Institucional') : (ex.title || 'Evaluación Institucional');
      const cover = ex.banner || ex.mainImage || ex.image || 'assets/projects_ui/card_data_gov.png';
      const canStart = qCount > 0;
      const exSubjId = String(ex._subjectId || ex.subject_id || ex.subjectId || '');
      const exGrpName = String(ex._groupName || '').trim().toLowerCase();
      const examHist = this.getHistory().filter(h => {
        if (String(h.examId) !== String(ex.id)) return false;
        const hSubjId = String(h.subjectId || h.subject_id || '');
        const hGrpName = String(h.groupName || h._groupName || '').trim().toLowerCase();
        if (hSubjId && exSubjId) return hSubjId === exSubjId;
        if (hGrpName && exGrpName) return hGrpName === exGrpName;
        return false;
      });
      const matchedAdminSubj = (Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [])
        .flatMap(ag => Array.isArray(ag?.subjects) ? ag.subjects : [])
        .find(s => s && ((ex._groupCode && String(s.code) === String(ex._groupCode)) || (ex._groupName && String(s.name || '').trim().toLowerCase() === String(ex._groupName).trim().toLowerCase())));
      const maxAttempts = Math.max(1, Number(ex.maxAttempts || ex.max_attempts || matchedAdminSubj?.maxAttempts || 1));
      const attemptsUsed = examHist.length;
      const lastAttempt = examHist[0] || null;
      const annulledIds = (() => { try { const cu = window.appState?.currentUser; return JSON.parse(localStorage.getItem(`mentix_annulled_exams_${cu?.id || cu?.email || 'anon'}`) || '[]'); } catch (e) { return []; } })();
      const subjExamKey = String(ex.id) + '__' + String(ex._groupName || '');
      const wasAnnulled = !!(lastAttempt && lastAttempt.annulled && (!lastAttempt.groupName || lastAttempt.groupName === (ex._groupName || ''))) || annulledIds.includes(subjExamKey);
      const isCompleted = (attemptsUsed >= maxAttempts) || (wasAnnulled && maxAttempts <= 1);
      const pct = lastAttempt ? Math.min(100, Math.max(0, Number(lastAttempt.pct || 0))) : 0;
      const circ = 100.53;
      const dash = `${(pct / 100 * circ).toFixed(1)} ${circ}`;
      const neonStyles = [
        { border: '#22d3ee', glow: 'rgba(34,211,238,0.34)', ring: '#22d3ee' },
        { border: '#c084fc', glow: 'rgba(192,132,252,0.36)', ring: '#c084fc' },
        { border: '#34d399', glow: 'rgba(52,211,153,0.34)', ring: '#34d399' },
        { border: '#f472b6', glow: 'rgba(244,114,182,0.34)', ring: '#f472b6' },
        { border: '#fbbf24', glow: 'rgba(251,191,36,0.32)', ring: '#fbbf24' },
        { border: '#60a5fa', glow: 'rgba(96,165,250,0.34)', ring: '#60a5fa' }
      ];
      const nc = neonStyles[idx % neonStyles.length];
      const actionLabel = pct > 0 ? 'Continuar →' : 'Empezar →';
      const btnHtml = isCompleted
        ? (wasAnnulled
          ? `<button type="button" onclick="window.InstitutionalExamView.viewIndividualResult('${esc(ex.id)}')" style="padding:0.56rem 1.1rem;border-radius:999px;border:1px solid rgba(252,165,165,0.45);background:linear-gradient(135deg,#ef4444,#b91c1c);color:#ffffff;font-size:0.84rem;font-weight:850;cursor:pointer;white-space:nowrap;box-shadow:0 6px 18px rgba(220,38,38,0.45),inset 0 1px 1px rgba(255,255,255,0.35);">Anulado</button>`
          : `<button type="button" onclick="window.InstitutionalExamView.viewIndividualResult('${esc(ex.id)}')" style="padding:0.56rem 1.15rem;border-radius:999px;border:1px solid rgba(110,231,183,0.5);background:linear-gradient(135deg,#10b981,#0d9488);color:#ffffff;font-size:0.84rem;font-weight:850;cursor:pointer;white-space:nowrap;box-shadow:0 6px 18px rgba(16,185,129,0.48),inset 0 1px 1px rgba(255,255,255,0.35);">Ver nota →</button>`)
        : (canStart
          ? `<button type="button" onclick="window.InstitutionalExamView.selectExamToPresent(${idx})" style="padding:0.58rem 1.2rem;border-radius:999px;border:1px solid rgba(196,181,253,0.55);background:linear-gradient(135deg,#9333ea 0%,#7c3aed 48%,#4f46e5 100%);color:#ffffff;font-size:0.85rem;font-weight:850;cursor:pointer;white-space:nowrap;box-shadow:0 8px 22px rgba(124,58,237,0.58),inset 0 1px 1.5px rgba(255,255,255,0.4);transition:transform 0.18s ease,box-shadow 0.18s ease;" onmouseover="this.style.transform='translateY(-2px) scale(1.03)'" onmouseout="this.style.transform=''">${actionLabel}</button>`
          : `<button type="button" disabled style="padding:0.56rem 1.05rem;border-radius:999px;border:1px solid rgba(148,163,184,0.32);background:rgba(30,41,59,0.82);color:#cbd5e1;font-size:0.82rem;font-weight:750;cursor:not-allowed;white-space:nowrap;box-shadow:inset 0 1px 1px rgba(255,255,255,0.12);">Próximamente</button>`);
      return `
        <div class="ieval-jv2-exam-card" style="position:relative;min-height:272px;border-radius:20px;border:2px solid ${nc.border};background:#0b0f26;padding:1.25rem 1.3rem;display:flex;flex-direction:column;justify-content:space-between;gap:0.85rem;overflow:hidden;box-shadow:0 0 18px ${nc.glow},0 14px 32px rgba(2,6,23,0.56);transition:transform 0.2s ease,box-shadow 0.2s ease;" onmouseover="this.style.transform='translateY(-4px)';this.style.boxShadow='0 0 28px ${nc.glow},0 18px 38px rgba(2,6,23,0.68)'" onmouseout="this.style.transform='';this.style.boxShadow='0 0 18px ${nc.glow},0 14px 32px rgba(2,6,23,0.56)'">
          <img src="${esc(cover)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center top;filter:brightness(1.08) saturate(1.1);z-index:0;pointer-events:none;" />
          <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(11,15,38,0.06) 0%, rgba(11,15,38,0.34) 36%, rgba(11,15,38,0.88) 64%, rgba(11,15,38,0.98) 100%);z-index:1;pointer-events:none;"></div>
          <div style="position:relative;z-index:2;display:flex;justify-content:flex-end;">
            <span style="padding:0.3rem 0.74rem;border-radius:999px;background:rgba(11,15,38,0.78);border:1px solid ${nc.border};color:#f8fafc;font-size:0.75rem;font-weight:750;backdrop-filter:blur(8px);display:inline-flex;align-items:center;gap:0.38rem;box-shadow:0 4px 12px rgba(0,0,0,0.35);">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Stopwatch/3D/stopwatch_3d.png" alt="" width="15" height="15" style="object-fit:contain;" />
              <span>${mins} min</span>
              <span style="opacity:0.45;">·</span>
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="14" height="14" style="object-fit:contain;" />
              <span>${qCount} preg.</span>
            </span>
          </div>
          <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:0.7rem;">
            <h3 style="margin:0;font-size:1.22rem;font-weight:850;color:#ffffff;line-height:1.28;min-height:2.56em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 2px 14px rgba(0,0,0,0.95);">${esc(title)}</h3>
            <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
              <span style="display:inline-flex;align-items:center;gap:0.32rem;padding:0.22rem 0.6rem;border-radius:999px;background:rgba(15,23,42,0.78);border:1px solid rgba(148,163,184,0.28);font-size:0.72rem;color:#e2e8f0;font-weight:650;backdrop-filter:blur(6px);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Counterclockwise%20arrows%20button/3D/counterclockwise_arrows_button_3d.png" alt="" width="13" height="13" style="object-fit:contain;" />
                <span>Intentos: <strong style="color:#ffffff;">${attemptsUsed}/${maxAttempts}</strong></span>
              </span>
              <span style="display:inline-flex;align-items:center;gap:0.32rem;padding:0.22rem 0.6rem;border-radius:999px;background:rgba(15,23,42,0.78);border:1px solid rgba(148,163,184,0.28);font-size:0.72rem;color:#e2e8f0;font-weight:650;backdrop-filter:blur(6px);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Calendar/3D/calendar_3d.png" alt="" width="13" height="13" style="object-fit:contain;" />
                <span>${esc(this.formatAvailableUntil(ex))}</span>
              </span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;padding-top:0.15rem;">
              <div style="display:flex;align-items:center;gap:0.55rem;">
                <svg width="44" height="44" viewBox="0 0 40 40" style="transform:rotate(-90deg);flex-shrink:0;">
                  <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="3.8"/>
                  <circle cx="20" cy="20" r="16" fill="none" stroke="${nc.ring}" stroke-width="3.8" stroke-dasharray="${dash}" stroke-linecap="round"/>
                </svg>
                <div style="display:flex;flex-direction:column;line-height:1.15;">
                  <span style="font-size:0.72rem;color:#cbd5e1;font-weight:600;">Progreso</span>
                  <span style="font-size:1.05rem;font-weight:900;color:#ffffff;">${pct}%</span>
                </div>
              </div>
              ${btnHtml}
            </div>
          </div>
        </div>
      `;
    };
    const renderCard = (ex, idx) => {
      const qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
      const mins = Math.round(this.computeTotalSeconds(ex, qCount) / 60);
      const title = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación Institucional') : (ex.title || 'Evaluación Institucional');
      const desc = ex.description || ex.shortDescription || 'Evalúa tus conocimientos con esta prueba institucional. Lee las instrucciones y presenta tu examen cuando estés listo(a).';
      const cover = ex.banner || ex.mainImage || ex.image || 'assets/projects_ui/card_data_gov.png';
      const canStart = qCount > 0;
      const exSubjId2 = String(ex._subjectId || ex.subject_id || ex.subjectId || '');
      const exGrpName2 = String(ex._groupName || '').trim().toLowerCase();
      const examHist = this.getHistory().filter(h => {
        if (String(h.examId) !== String(ex.id)) return false;
        const hSubjId = String(h.subjectId || h.subject_id || '');
        const hGrpName = String(h.groupName || h._groupName || '').trim().toLowerCase();
        if (hSubjId && exSubjId2) return hSubjId === exSubjId2;
        if (hGrpName && exGrpName2) return hGrpName === exGrpName2;
        return false;
      });
      const matchedAdminSubj = (Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [])
        .flatMap(ag => Array.isArray(ag?.subjects) ? ag.subjects : [])
        .find(s => s && ((ex._groupCode && String(s.code) === String(ex._groupCode)) || (ex._groupName && String(s.name || '').trim().toLowerCase() === String(ex._groupName).trim().toLowerCase())));
      const maxAttempts = Math.max(1, Number(ex.maxAttempts || ex.max_attempts || matchedAdminSubj?.maxAttempts || 1));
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
    if (this._isMatureRender) {
      const selSubj = this._jvSelectedSubject || null;
      const activeGroup = selSubj ? grouped.find(g => g.name === selSubj) : null;
      const histAll = this.getHistory();
      if (activeGroup) {
        const mCols = activeGroup.items.length === 1 ? '1fr' : (activeGroup.items.length === 2 ? 'repeat(2,minmax(0,1fr))' : 'repeat(3,minmax(0,1fr))');
        return `
          <div style="background:#ffffff;border:1px solid #dbe3ee;border-radius:14px;padding:1.4rem 1.6rem;box-shadow:0 2px 10px rgba(30,58,95,0.05);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding-bottom:1.1rem;margin-bottom:1.25rem;border-bottom:1px solid #e2e8f0;">
              <div>
                <div style="font-size:0.7rem;font-weight:750;color:#2563eb;text-transform:uppercase;letter-spacing:0.09em;">Asignatura seleccionada</div>
                <h2 style="margin:3px 0 0;font-size:1.35rem;font-weight:850;color:#0f172a;letter-spacing:-0.02em;">${esc(activeGroup.name)} <span style="font-size:0.9rem;font-weight:600;color:#64748b;">· ${activeGroup.items.length} ${activeGroup.items.length === 1 ? 'evaluación' : 'evaluaciones'}</span></h2>
              </div>
              <button type="button" onclick="window.InstitutionalExamView._jvSelectedSubject=null;window.InstitutionalExamView.render();" style="padding:0.5rem 1.05rem;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#1e3a5f;font-size:0.82rem;font-weight:750;cursor:pointer;">← Volver a asignaturas</button>
            </div>
            <div style="display:grid;grid-template-columns:${mCols};gap:1.15rem;">
              ${activeGroup.items.map(({ ex, idx }) => {
                const qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
                const title = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación') : (ex.title || 'Evaluación');
                const canStart = qCount > 0;
                const exSubjId = String(ex._subjectId || ex.subject_id || ex.subjectId || '');
                const exGrpName = String(ex._groupName || '').trim().toLowerCase();
                const examHist = histAll.filter(h => {
                  if (String(h.examId) !== String(ex.id)) return false;
                  const hSubjId = String(h.subjectId || h.subject_id || '');
                  const hGrpName = String(h.groupName || h._groupName || '').trim().toLowerCase();
                  if (hSubjId && exSubjId) return hSubjId === exSubjId;
                  if (hGrpName && exGrpName) return hGrpName === exGrpName;
                  return false;
                });
                const maxAttempts = Math.max(1, Number(ex.maxAttempts || ex.max_attempts || 1));
                const attemptsUsed = examHist.length;
                const lastAttempt = examHist[0] || null;
                const pct = lastAttempt ? Math.min(100, Math.max(0, Number(lastAttempt.pct || 0))) : 0;
                const dateLbl = this.formatAvailableUntil(ex) || 'Sin fecha límite';
                const isExhausted = attemptsUsed >= maxAttempts;
                const btnDisabled = !canStart || isExhausted;
                const btnText = !canStart ? 'Próximamente' : (isExhausted ? 'Evaluación completada' : (attemptsUsed > 0 ? 'Continuar evaluación' : 'Presentar evaluación'));
                return `
                  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-top:3px solid #1e3a5f;border-radius:12px;padding:1.3rem 1.4rem;display:flex;flex-direction:column;justify-content:space-between;gap:0.95rem;">
                    <div style="display:flex;flex-direction:column;gap:0.5rem;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                        <span style="padding:0.18rem 0.55rem;border-radius:6px;background:#ffffff;border:1px solid #cbd5e1;color:#334155;font-size:0.7rem;font-weight:750;">Intentos: ${attemptsUsed}/${maxAttempts}</span>
                        <span style="font-size:0.74rem;color:#64748b;font-weight:600;">${qCount} ${qCount === 1 ? 'pregunta' : 'preguntas'}</span>
                      </div>
                      <h3 style="margin:0;font-size:1.08rem;font-weight:800;color:#0f172a;line-height:1.3;">${esc(title)}</h3>
                      <div style="font-size:0.78rem;color:#64748b;font-weight:500;">${esc(dateLbl)}</div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:0.45rem;">
                      <div style="width:100%;height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;">
                        <div style="width:${pct}%;height:100%;border-radius:999px;background:#1e3a5f;"></div>
                      </div>
                      <div style="font-size:0.76rem;color:#64748b;font-weight:600;">${pct}% completado</div>
                    </div>
                    <button type="button" ${btnDisabled ? 'disabled' : ''} onclick="window.InstitutionalExamView.selectExamToPresent(${idx})" style="width:100%;padding:0.68rem 1rem;border-radius:8px;border:none;background:${btnDisabled ? '#cbd5e1' : '#0f172a'};color:#ffffff;font-size:0.84rem;font-weight:750;cursor:${btnDisabled ? 'not-allowed' : 'pointer'};">
                      ${btnText}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }
      const subjCols = grouped.length === 1 ? '1fr' : (grouped.length === 2 ? 'repeat(2,minmax(0,1fr))' : 'repeat(3,minmax(0,1fr))');
      return `
        <div style="display:flex;flex-direction:column;gap:1rem;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;">
            <h2 style="margin:0;font-size:1.12rem;font-weight:850;color:#0f172a;letter-spacing:-0.015em;">Mis Asignaturas <span style="font-size:0.88rem;font-weight:600;color:#64748b;">(${grouped.length})</span></h2>
          </div>
          ${grouped.length === 0 ? `<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:2rem;text-align:center;color:#64748b;font-size:0.9rem;">No tienes asignaturas asignadas aún.</div>` : `
            <div style="display:grid;grid-template-columns:${subjCols};gap:1.15rem;">
              ${grouped.map(g => {
                const gNameNorm = String(g.name || '').trim().toLowerCase();
                const doneCount = g.items.filter(it => {
                  const exId = String(it.ex.id);
                  const exSubjId = String(it.ex._subjectId || it.ex.subject_id || it.ex.subjectId || '');
                  return histAll.some(h => {
                    if (String(h.examId) !== exId) return false;
                    const hSubjId = String(h.subjectId || h.subject_id || '');
                    const hGrpName = String(h.groupName || h._groupName || '').trim().toLowerCase();
                    if (hSubjId && exSubjId) return hSubjId === exSubjId;
                    if (hGrpName && gNameNorm) return hGrpName === gNameNorm;
                    return false;
                  });
                }).length;
                const pct = g.items.length > 0 ? Math.round((doneCount / g.items.length) * 100) : 0;
                const firstDate = this.formatAvailableUntil(g.items[0]?.ex || {}) || 'Período vigente';
                return `
                  <div style="background:#ffffff;border:1px solid #dbe3ee;border-top:3px solid #1e3a5f;border-radius:12px;padding:1.4rem 1.5rem;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;box-shadow:0 2px 8px rgba(30,58,95,0.05);">
                    <div style="display:flex;flex-direction:column;gap:0.55rem;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
                        <span style="padding:0.2rem 0.62rem;border-radius:6px;background:#f1f5f9;border:1px solid #e2e8f0;color:#475569;font-size:0.72rem;font-weight:750;">Módulo Académico</span>
                        <span style="font-size:0.76rem;color:#64748b;font-weight:700;">${g.items.length} ${g.items.length === 1 ? 'evaluación' : 'evaluaciones'}</span>
                      </div>
                      <h3 style="margin:0;font-size:1.2rem;font-weight:850;color:#0f172a;line-height:1.25;">${esc(g.name)}</h3>
                      <div style="font-size:0.8rem;color:#64748b;font-weight:500;">${esc(firstDate)}</div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:0.48rem;">
                      <div style="width:100%;height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;">
                        <div style="width:${pct}%;height:100%;border-radius:999px;background:#1e3a5f;"></div>
                      </div>
                      <div style="font-size:0.78rem;color:#64748b;font-weight:600;">${pct}% completado</div>
                    </div>
                    <button type="button" onclick="window.InstitutionalExamView._jvSelectedSubject='${esc(g.name)}';window.InstitutionalExamView.render();" style="width:100%;padding:0.72rem 1rem;border-radius:8px;border:none;background:#0f172a;color:#ffffff;font-size:0.86rem;font-weight:750;cursor:pointer;">
                      Ver asignatura
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }
    if (isJuvenil2) {
      const selSubj = this._jvSelectedSubject || null;
      const activeGroup = selSubj ? grouped.find(g => g.name === selSubj) : null;
      if (activeGroup) {
        const upCols = activeGroup.items.length === 1 ? '1fr' : (activeGroup.items.length === 2 ? 'repeat(2,minmax(0,1fr))' : (activeGroup.items.length === 3 ? 'repeat(3,minmax(0,1fr))' : 'repeat(auto-fit,minmax(210px,1fr))'));
        return `
          <div class="ieval-exam-list" style="background:linear-gradient(155deg,rgba(28,35,84,0.9) 0%,rgba(15,23,54,0.94) 100%);border:1.5px solid rgba(56,189,248,0.45);border-radius:20px;padding:1.3rem 1.4rem;margin-bottom:1.3rem;box-shadow:0 16px 38px rgba(2,6,23,0.58),inset 0 1px 0 rgba(255,255,255,0.12);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:1.05rem;flex-wrap:wrap;">
              <div style="font-weight:900;font-size:1.15rem;color:#ffffff;display:flex;align-items:center;gap:0.55rem;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Books/3D/books_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
                <span>${esc(activeGroup.name)}</span>
                <span style="font-size:0.84rem;font-weight:700;color:#94a3b8;">· Exámenes (${activeGroup.items.length})</span>
              </div>
              <button type="button" onclick="window.InstitutionalExamView._jvSelectedSubject=null;window.InstitutionalExamView.render();" style="padding:0.42rem 0.95rem;border-radius:999px;border:1px solid rgba(56,189,248,0.45);background:rgba(15,23,42,0.75);color:#38bdf8;font-size:0.8rem;font-weight:800;cursor:pointer;">← Volver a asignaturas</button>
            </div>
            <div style="display:grid;grid-template-columns:${upCols};gap:1.1rem;">
              ${activeGroup.items.map(it => renderJuvenil2Card(it.ex, it.idx)).join('')}
            </div>
          </div>
        `;
      }
      const subjCols = 'repeat(auto-fill,minmax(290px,380px))';
      const neonPalette = [
        { border: '#22d3ee', glow: 'rgba(34,211,238,0.34)', ring: '#22d3ee' },
        { border: '#c084fc', glow: 'rgba(192,132,252,0.36)', ring: '#c084fc' },
        { border: '#34d399', glow: 'rgba(52,211,153,0.34)', ring: '#34d399' },
        { border: '#f472b6', glow: 'rgba(244,114,182,0.34)', ring: '#f472b6' }
      ];
      return `
        <div class="ieval-exam-list" style="background:linear-gradient(155deg,rgba(28,35,84,0.9) 0%,rgba(15,23,54,0.94) 100%);border:1.5px solid rgba(56,189,248,0.45);border-radius:20px;padding:1.3rem 1.4rem;margin-bottom:1.3rem;box-shadow:0 16px 38px rgba(2,6,23,0.58),inset 0 1px 0 rgba(255,255,255,0.12);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:1.05rem;">
            <div style="font-weight:900;font-size:1.15rem;color:#ffffff;display:flex;align-items:center;gap:0.55rem;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Glowing%20star/3D/glowing_star_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
              <span>Mis Asignaturas</span>
              <span style="font-size:0.84rem;font-weight:700;color:#94a3b8;">(${grouped.length})</span>
            </div>
          </div>
          ${grouped.length === 0 ? `<div style="font-size:0.86rem;color:#94a3b8;padding:1rem;text-align:center;">No tienes asignaturas asignadas aún.</div>` : `
            <div style="display:grid;grid-template-columns:${subjCols};gap:1.1rem;">
              ${grouped.map((g, gIdx) => {
                const nc = neonPalette[gIdx % neonPalette.length];
                const firstEx = g.items[0]?.ex || {};
                const subjMatch = (Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [])
                  .flatMap(ag => Array.isArray(ag?.subjects) ? ag.subjects : [])
                  .find(s => s && (String(s.name || '').trim().toLowerCase() === String(g.name || '').trim().toLowerCase() || (firstEx._groupCode && String(s.code) === String(firstEx._groupCode))));
                const cov = subjMatch?.bannerUrl || firstEx.banner || firstEx.mainImage || firstEx.image || 'assets/projects_ui/card_data_gov.png';
                const hist = this.getHistory();
                const gNameNorm = String(g.name || '').trim().toLowerCase();
                const doneCount = g.items.filter(it => {
                  const exId = String(it.ex.id);
                  const exSubjId = String(it.ex._subjectId || it.ex.subject_id || it.ex.subjectId || '');
                  return hist.some(h => {
                    if (String(h.examId) !== exId) return false;
                    const hSubjId = String(h.subjectId || h.subject_id || '');
                    const hGrpName = String(h.groupName || h._groupName || '').trim().toLowerCase();
                    if (hSubjId && exSubjId) return hSubjId === exSubjId;
                    if (hGrpName && gNameNorm) return hGrpName === gNameNorm;
                    return false;
                  });
                }).length;
                const pct = g.items.length > 0 ? Math.round((doneCount / g.items.length) * 100) : 0;
                const circ = 100.53;
                const dash = `${(pct / 100 * circ).toFixed(1)} ${circ}`;
                return `
                  <div class="ieval-jv2-exam-card" style="position:relative;min-height:265px;border-radius:20px;border:2px solid ${nc.border};background:#0b0f26;padding:1.4rem;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;overflow:hidden;box-shadow:0 0 18px ${nc.glow},0 12px 30px rgba(2,6,23,0.52);">
                    <img src="${esc(cov)}" alt="" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center top;filter:brightness(1.18) saturate(1.12);z-index:0;pointer-events:none;" />
                    <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(11,15,38,0.0) 0%, rgba(11,15,38,0.16) 38%, rgba(11,15,38,0.84) 70%, rgba(11,15,38,0.96) 100%);z-index:1;pointer-events:none;"></div>
                    <div style="position:relative;z-index:2;display:flex;justify-content:flex-end;">
                      <span style="padding:0.28rem 0.72rem;border-radius:999px;background:rgba(11,15,38,0.75);border:1px solid ${nc.border};color:#f8fafc;font-size:0.74rem;font-weight:750;backdrop-filter:blur(6px);display:inline-flex;align-items:center;gap:0.35rem;">
                        <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="14" height="14" style="object-fit:contain;" />
                        <span>${g.items.length} ${g.items.length === 1 ? 'examen' : 'exámenes'}</span>
                      </span>
                    </div>
                    <div style="position:relative;z-index:2;display:flex;flex-direction:column;gap:0.9rem;">
                      <h3 style="margin:0;font-size:1.5rem;font-weight:900;color:#ffffff;line-height:1.22;text-shadow:0 2px 12px rgba(0,0,0,0.95);">${esc(g.name)}</h3>
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;">
                        <div style="display:flex;align-items:center;gap:0.55rem;">
                          <svg width="44" height="44" viewBox="0 0 40 40" style="transform:rotate(-90deg);flex-shrink:0;">
                            <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="3.8"/>
                            <circle cx="20" cy="20" r="16" fill="none" stroke="${nc.ring}" stroke-width="3.8" stroke-dasharray="${dash}" stroke-linecap="round"/>
                          </svg>
                          <div style="display:flex;flex-direction:column;line-height:1.15;">
                            <span style="font-size:0.72rem;color:#cbd5e1;font-weight:600;">Progreso</span>
                            <span style="font-size:1.05rem;font-weight:900;color:#ffffff;">${pct}%</span>
                          </div>
                        </div>
                        <button type="button" onclick="window.InstitutionalExamView._jvSelectedSubject='${esc(g.name)}';window.InstitutionalExamView.render();" style="padding:0.6rem 1.25rem;border-radius:999px;border:1px solid rgba(196,181,253,0.55);background:linear-gradient(135deg,#9333ea 0%,#7c3aed 48%,#4f46e5 100%);color:#ffffff;font-size:0.86rem;font-weight:850;cursor:pointer;white-space:nowrap;box-shadow:0 8px 22px rgba(124,58,237,0.58),inset 0 1px 1.5px rgba(255,255,255,0.4);">Ver asignatura →</button>
                      </div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }
    const sectionsHtml = grouped.map((g, gIdx) => {
      const grad = neonGrads[gIdx % neonGrads.length];
      const safeName = esc(g.name);
      if (this._isMatureRender) {
      const selSubj = this._jvSelectedSubject || null;
      const activeGroup = selSubj ? grouped.find(g => g.name === selSubj) : null;
      const histAll = this.getHistory();
      if (activeGroup) {
        const mCols = activeGroup.items.length === 1 ? '1fr' : (activeGroup.items.length === 2 ? 'repeat(2,minmax(0,1fr))' : 'repeat(3,minmax(0,1fr))');
        return `
          <div style="background:#ffffff;border:1px solid #dbe3ee;border-radius:14px;padding:1.4rem 1.6rem;box-shadow:0 2px 10px rgba(30,58,95,0.05);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;padding-bottom:1.1rem;margin-bottom:1.25rem;border-bottom:1px solid #e2e8f0;">
              <div>
                <div style="font-size:0.7rem;font-weight:750;color:#2563eb;text-transform:uppercase;letter-spacing:0.09em;">Asignatura seleccionada</div>
                <h2 style="margin:3px 0 0;font-size:1.35rem;font-weight:850;color:#0f172a;letter-spacing:-0.02em;">${esc(activeGroup.name)} <span style="font-size:0.9rem;font-weight:600;color:#64748b;">· ${activeGroup.items.length} ${activeGroup.items.length === 1 ? 'evaluación' : 'evaluaciones'}</span></h2>
              </div>
              <button type="button" onclick="window.InstitutionalExamView._jvSelectedSubject=null;window.InstitutionalExamView.render();" style="padding:0.5rem 1.05rem;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#1e3a5f;font-size:0.82rem;font-weight:750;cursor:pointer;">← Volver a asignaturas</button>
            </div>
            <div style="display:grid;grid-template-columns:${mCols};gap:1.15rem;">
              ${activeGroup.items.map(({ ex, idx }) => {
                const qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
                const title = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación') : (ex.title || 'Evaluación');
                const canStart = qCount > 0;
                const exSubjId = String(ex._subjectId || ex.subject_id || ex.subjectId || '');
                const exGrpName = String(ex._groupName || '').trim().toLowerCase();
                const examHist = histAll.filter(h => {
                  if (String(h.examId) !== String(ex.id)) return false;
                  const hSubjId = String(h.subjectId || h.subject_id || '');
                  const hGrpName = String(h.groupName || h._groupName || '').trim().toLowerCase();
                  if (hSubjId && exSubjId) return hSubjId === exSubjId;
                  if (hGrpName && exGrpName) return hGrpName === exGrpName;
                  return false;
                });
                const maxAttempts = Math.max(1, Number(ex.maxAttempts || ex.max_attempts || 1));
                const attemptsUsed = examHist.length;
                const lastAttempt = examHist[0] || null;
                const pct = lastAttempt ? Math.min(100, Math.max(0, Number(lastAttempt.pct || 0))) : 0;
                const dateLbl = this.formatAvailableUntil(ex) || 'Sin fecha límite';
                const isExhausted = attemptsUsed >= maxAttempts;
                const btnDisabled = !canStart || isExhausted;
                const btnText = !canStart ? 'Próximamente' : (isExhausted ? 'Evaluación completada' : (attemptsUsed > 0 ? 'Continuar evaluación' : 'Presentar evaluación'));
                return `
                  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-top:3px solid #1e3a5f;border-radius:12px;padding:1.3rem 1.4rem;display:flex;flex-direction:column;justify-content:space-between;gap:0.95rem;">
                    <div style="display:flex;flex-direction:column;gap:0.5rem;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                        <span style="padding:0.18rem 0.55rem;border-radius:6px;background:#ffffff;border:1px solid #cbd5e1;color:#334155;font-size:0.7rem;font-weight:750;">Intentos: ${attemptsUsed}/${maxAttempts}</span>
                        <span style="font-size:0.74rem;color:#64748b;font-weight:600;">${qCount} ${qCount === 1 ? 'pregunta' : 'preguntas'}</span>
                      </div>
                      <h3 style="margin:0;font-size:1.08rem;font-weight:800;color:#0f172a;line-height:1.3;">${esc(title)}</h3>
                      <div style="font-size:0.78rem;color:#64748b;font-weight:500;">${esc(dateLbl)}</div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:0.45rem;">
                      <div style="width:100%;height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;">
                        <div style="width:${pct}%;height:100%;border-radius:999px;background:#1e3a5f;"></div>
                      </div>
                      <div style="font-size:0.76rem;color:#64748b;font-weight:600;">${pct}% completado</div>
                    </div>
                    <button type="button" ${btnDisabled ? 'disabled' : ''} onclick="window.InstitutionalExamView.selectExamToPresent(${idx})" style="width:100%;padding:0.68rem 1rem;border-radius:8px;border:none;background:${btnDisabled ? '#cbd5e1' : '#0f172a'};color:#ffffff;font-size:0.84rem;font-weight:750;cursor:${btnDisabled ? 'not-allowed' : 'pointer'};">
                      ${btnText}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }
      const subjCols = grouped.length === 1 ? '1fr' : (grouped.length === 2 ? 'repeat(2,minmax(0,1fr))' : 'repeat(3,minmax(0,1fr))');
      return `
        <div style="display:flex;flex-direction:column;gap:1rem;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;">
            <h2 style="margin:0;font-size:1.12rem;font-weight:850;color:#0f172a;letter-spacing:-0.015em;">Mis Asignaturas <span style="font-size:0.88rem;font-weight:600;color:#64748b;">(${grouped.length})</span></h2>
          </div>
          ${grouped.length === 0 ? `<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:2rem;text-align:center;color:#64748b;font-size:0.9rem;">No tienes asignaturas asignadas aún.</div>` : `
            <div style="display:grid;grid-template-columns:${subjCols};gap:1.15rem;">
              ${grouped.map(g => {
                const gNameNorm = String(g.name || '').trim().toLowerCase();
                const doneCount = g.items.filter(it => {
                  const exId = String(it.ex.id);
                  const exSubjId = String(it.ex._subjectId || it.ex.subject_id || it.ex.subjectId || '');
                  return histAll.some(h => {
                    if (String(h.examId) !== exId) return false;
                    const hSubjId = String(h.subjectId || h.subject_id || '');
                    const hGrpName = String(h.groupName || h._groupName || '').trim().toLowerCase();
                    if (hSubjId && exSubjId) return hSubjId === exSubjId;
                    if (hGrpName && gNameNorm) return hGrpName === gNameNorm;
                    return false;
                  });
                }).length;
                const pct = g.items.length > 0 ? Math.round((doneCount / g.items.length) * 100) : 0;
                const firstDate = this.formatAvailableUntil(g.items[0]?.ex || {}) || 'Período vigente';
                return `
                  <div style="background:#ffffff;border:1px solid #dbe3ee;border-top:3px solid #1e3a5f;border-radius:12px;padding:1.4rem 1.5rem;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;box-shadow:0 2px 8px rgba(30,58,95,0.05);">
                    <div style="display:flex;flex-direction:column;gap:0.55rem;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
                        <span style="padding:0.2rem 0.62rem;border-radius:6px;background:#f1f5f9;border:1px solid #e2e8f0;color:#475569;font-size:0.72rem;font-weight:750;">Módulo Académico</span>
                        <span style="font-size:0.76rem;color:#64748b;font-weight:700;">${g.items.length} ${g.items.length === 1 ? 'evaluación' : 'evaluaciones'}</span>
                      </div>
                      <h3 style="margin:0;font-size:1.2rem;font-weight:850;color:#0f172a;line-height:1.25;">${esc(g.name)}</h3>
                      <div style="font-size:0.8rem;color:#64748b;font-weight:500;">${esc(firstDate)}</div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:0.48rem;">
                      <div style="width:100%;height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;">
                        <div style="width:${pct}%;height:100%;border-radius:999px;background:#1e3a5f;"></div>
                      </div>
                      <div style="font-size:0.78rem;color:#64748b;font-weight:600;">${pct}% completado</div>
                    </div>
                    <button type="button" onclick="window.InstitutionalExamView._jvSelectedSubject='${esc(g.name)}';window.InstitutionalExamView.render();" style="width:100%;padding:0.72rem 1rem;border-radius:8px;border:none;background:#0f172a;color:#ffffff;font-size:0.86rem;font-weight:750;cursor:pointer;">
                      Ver asignatura
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }
    if (isJuvenil2) {
        return `
          <div class="ieval-exam-list" style="background:linear-gradient(155deg,rgba(28,35,84,0.9) 0%,rgba(15,23,54,0.94) 100%);border:1.5px solid rgba(56,189,248,0.45);border-radius:20px;padding:1.3rem 1.4rem;margin-bottom:1.3rem;box-shadow:0 16px 38px rgba(2,6,23,0.58),inset 0 1px 0 rgba(255,255,255,0.12);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:1.05rem;">
              <div style="font-weight:900;font-size:1.15rem;color:#ffffff;display:flex;align-items:center;gap:0.55rem;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Glowing%20star/3D/glowing_star_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
                <span>Mis Exámenes</span>
                <span style="font-size:0.84rem;font-weight:700;color:#94a3b8;">· ${safeName} (${g.items.length})</span>
              </div>
              <span style="font-size:0.84rem;color:#38bdf8;font-weight:750;">Ver todas →</span>
            </div>
            <div style="display:grid;grid-template-columns:${g.items.length === 1 ? '1fr' : (g.items.length === 2 ? 'repeat(2,minmax(0,1fr))' : (g.items.length === 3 ? 'repeat(3,minmax(0,1fr))' : 'repeat(auto-fit,minmax(210px,1fr))'))};gap:1.1rem;">
              ${g.items.map(it => renderJuvenil2Card(it.ex, it.idx)).join('')}
            </div>
          </div>
        `;
      }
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
          <p style="color:#64748b; margin:0;">Consultando tu asignatura...</p>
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
          <h2 style="color:#0f172a !important; -webkit-text-fill-color:#0f172a !important;">¡Estás listo!</h2>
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
        const minEl = document.getElementById('inst-eval-timer-min');
        const secEl = document.getElementById('inst-eval-timer-sec');
        if (minEl && secEl) {
          const mm = String(Math.floor(this.secondsLeft / 60)).padStart(2, '0');
          const ss = String(this.secondsLeft % 60).padStart(2, '0');
          minEl.textContent = mm;
          secEl.textContent = ss;
        }
        const bar = document.getElementById('inst-eval-timer-bar');
        const pctEl = document.getElementById('inst-eval-timer-pct');
        const dotEl = document.getElementById('inst-eval-timer-dot');
        if (this.totalSeconds > 0) {
          const pct = Math.max(0, Math.min(100, Math.round((this.secondsLeft / this.totalSeconds) * 100)));
          if (bar) bar.style.width = `${pct}%`;
          if (pctEl) pctEl.textContent = `${pct}% restante`;
          if (dotEl) dotEl.style.left = `calc(${Math.max(2, Math.min(97, pct))}% - 8px)`;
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
    if (tab === 'exam' && (this.isFinished || this.phase === 'ready')) {
      this.stopTimer();
      this.isFinished = false;
      this.phase = 'list';
    }
    this.activeTab = tab;
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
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
      subjectId: String(this.challenge?._subjectId || this.challenge?.subject_id || this.challenge?.subjectId || ''),
      groupName: String(this.challenge?._groupName || this._jvSelectedSubject || ''),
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
        if (window.supabaseService && typeof window.supabaseService.recordInstitutionalExamResult === 'function') {
          window.supabaseService.recordInstitutionalExamResult({
            user: u,
            challenge: this.challenge,
            score: wasAnnulled ? 0 : score,
            maxScore: total * 100,
            pct: wasAnnulled ? 0 : pct,
            institutionId: this.group?.id || null,
            detail
          }).catch(() => {});
        }
      }
    } catch (e) {}

    this.activeTab = 'results';
    this.render();
  },

  logout() {
    this.exitToHome();
  },

  exitToHome() {
    if (this.fromGroup) {
      if (!confirm('¿Deseas salir del portal y volver a la página principal de MENTIX?')) return;
      this.stopTimer();
      this.fromGroup = false;
      if (window.appRouter) {
        window.appRouter.logout(true);
        window.appRouter.navigate('home');
      }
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
    const adminGroups = Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [];
    const firstEx = (Array.isArray(this.availableExams) && this.availableExams[0]) || this.challenge || null;
    const activeGroupCode = String(
      this.groupCode ||
      firstEx?._groupCode ||
      this.challenge?._groupCode ||
      u?.activeGroupCode ||
      u?.groupCode ||
      u?.registeredGroupCode ||
      ''
    ).trim();
    const activeGroupName = String(
      firstEx?._groupName ||
      this.challenge?._groupName ||
      ''
    ).trim().toLowerCase();
    const activeSubjectId = String(
      this.subjectId ||
      firstEx?.subjectId ||
      this.challenge?.subjectId ||
      ''
    ).trim();
    const activeExamIds = new Set(
      [this.challenge?.id, ...(Array.isArray(this.availableExams) ? this.availableExams.map(e => e?.id) : [])]
        .filter(Boolean)
        .map(x => String(x))
    );
    let matchedSubj = null;
    let activeInst = null;
    for (const g of adminGroups) {
      if (!g) continue;
      const subjs = Array.isArray(g.subjects) ? g.subjects : [];
      const foundS = subjs.find(s => s && (
        (activeSubjectId && String(s.id) === activeSubjectId) ||
        (activeGroupCode && String(s.code || '').trim() === activeGroupCode) ||
        (activeGroupName && String(s.name || '').trim().toLowerCase() === activeGroupName) ||
        (s.examId && activeExamIds.has(String(s.examId))) ||
        (Array.isArray(s.examIds) && s.examIds.some(eid => activeExamIds.has(String(eid))))
      ));
      if (foundS) { matchedSubj = foundS; activeInst = g; break; }
      if (!activeInst && (firstEx?.institutionId || this.challenge?.institutionId) && String(g.id) === String(firstEx?.institutionId || this.challenge?.institutionId)) {
        activeInst = g;
      }
    }
    const urlTheme = new URLSearchParams(window.location.search || '').get('theme');
    let syncedThemeMap = {};
    try { syncedThemeMap = JSON.parse(localStorage.getItem('mentix_theme_modes_v1') || '{}'); } catch (e) {}
    const instUuid = (activeInst?.id && window.supabaseService && typeof window.supabaseService.toUuid === 'function')
      ? window.supabaseService.toUuid(activeInst.id)
      : '';
    const syncedTheme =
      (activeSubjectId && syncedThemeMap[`subj:${activeSubjectId}`]) ||
      (matchedSubj?.id && syncedThemeMap[`subj:${String(matchedSubj.id)}`]) ||
      (activeGroupCode && syncedThemeMap[`code:${activeGroupCode}`]) ||
      (matchedSubj?.code && syncedThemeMap[`code:${String(matchedSubj.code)}`]) ||
      (activeGroupName && syncedThemeMap[`name:${activeGroupName}`]) ||
      (matchedSubj?.name && syncedThemeMap[`name:${String(matchedSubj.name).trim().toLowerCase()}`]) ||
      (activeInst?.id && syncedThemeMap[`inst:${String(activeInst.id)}`]) ||
      (instUuid && syncedThemeMap[`inst:${instUuid}`]) ||
      null;
    const effectiveThemeMode = (syncedTheme === 'juvenil' || syncedTheme === 'juvenil_2' || syncedTheme === 'maduro')
      ? syncedTheme
      : ((urlTheme === 'juvenil' || urlTheme === 'juvenil_2' || urlTheme === 'maduro')
        ? urlTheme
        : (matchedSubj?.studentThemeMode || activeInst?.studentThemeMode || 'maduro'));
    if (!this._themeSyncBound) {
      this._themeSyncBound = true;
      const refreshStudentExamsLive = async () => {
        const curEx = (Array.isArray(this.availableExams) && this.availableExams[0]) || this.challenge || null;
        const curUser = window.appState?.currentUser || {};
        const curCode = String(this.groupCode || curEx?._groupCode || curUser.activeGroupCode || curUser.groupCode || '').trim();
        const curGroupId = String(this.subjectId || curUser.groupId || '').trim();
        const curEmail = String(curUser.email || '').trim();
        if ((!curCode && !curGroupId && !curEmail) || !window.supabaseService || typeof window.supabaseService.getAssignedExamsForStudentSubject !== 'function') return;
        try {
          if (typeof window.supabaseService.invalidateCache === 'function') {
            window.supabaseService.invalidateCache('subject_exams:');
          }
          const res = await window.supabaseService.getAssignedExamsForStudentSubject(curCode, curGroupId, curEmail);
          if (res && Array.isArray(res.exams)) {
            this.availableExams = res.exams;
            if (res.exams[0] && (!this.challenge || this.phase === 'list')) {
              this.challenge = res.exams[0];
            }
            try {
              const supaSyncKey = `${curCode}|${curGroupId}|${curEmail}`;
              sessionStorage.setItem('mentix_portal_cache_' + supaSyncKey, JSON.stringify(res.exams));
            } catch (e) {}
            this.render();
          }
        } catch (e) {}
      };
      const applyLiveThemeSync = (payload = null) => {
        const vg = document.getElementById('view-game');
        if (!vg || !vg.classList.contains('active')) return;
        if (payload && payload.type === 'subject_update') {
          refreshStudentExamsLive();
          return;
        }
        this.render();
      };
      window.addEventListener('storage', (ev) => {
        if (ev.key === 'mentix_theme_sync_ping' || ev.key === 'mentix_theme_modes_v1') applyLiveThemeSync();
        if (ev.key === 'mentix_subject_sync_ping' && ev.newValue) {
          try { applyLiveThemeSync(JSON.parse(ev.newValue)); } catch (e) { applyLiveThemeSync(); }
        }
      });
      if (typeof BroadcastChannel !== 'undefined') {
        try {
          const ch = new BroadcastChannel('mentix_theme_sync');
          ch.onmessage = (ev) => applyLiveThemeSync(ev?.data || null);
        } catch (e) {}
      }
      const pullThemeFromSupabase = async (force = false) => {
        if (!window.supabaseService || typeof window.supabaseService.getInstitutions !== 'function') return;
        try {
          if (force) window.supabaseService.invalidateCache('institutions:');
          const insts = await window.supabaseService.getInstitutions();
          if (Array.isArray(insts) && insts.length > 0) {
            const tMap = JSON.parse(localStorage.getItem('mentix_theme_modes_v1') || '{}');
            let changed = false;
            const instModeById = {};
            insts.forEach(si => {
              const m = si.settings?.student_theme_mode;
              if (m) {
                instModeById[String(si.id)] = m;
                if (tMap[`inst:${String(si.id)}`] !== m) { tMap[`inst:${String(si.id)}`] = m; changed = true; }
              }
              const sm = si.settings?.subject_theme_modes || {};
              Object.keys(sm).forEach(k => {
                if (k.startsWith('name:')) {
                  if (tMap[k] !== sm[k]) { tMap[k] = sm[k]; changed = true; }
                } else {
                  if (tMap[`subj:${k}`] !== sm[k]) { tMap[`subj:${k}`] = sm[k]; changed = true; }
                  if (tMap[`code:${k}`] !== sm[k]) { tMap[`code:${k}`] = sm[k]; changed = true; }
                }
              });
            });
            // Resolver por TODOS los códigos/nombres de las asignaturas activas del estudiante en tabla subjects de Supabase
            const allEx = Array.isArray(this.availableExams) && this.availableExams.length ? this.availableExams : (this.challenge ? [this.challenge] : []);
            const codeSet = new Set();
            const nameSet = new Set();
            const baseCode = String(this.groupCode || window.appState?.currentUser?.activeGroupCode || window.appState?.currentUser?.groupCode || '').trim();
            if (baseCode) codeSet.add(baseCode);
            allEx.forEach(ex => {
              if (!ex) return;
              if (ex._groupCode) codeSet.add(String(ex._groupCode).trim());
              if (ex._groupName) nameSet.add(String(ex._groupName).trim());
            });
            const codesArr = Array.from(codeSet).filter(Boolean);
            const namesArr = Array.from(nameSet).filter(Boolean);
            if (window.supabaseService.client && (codesArr.length || namesArr.length)) {
              try {
                let subjRows = [];
                if (codesArr.length) {
                  const { data: byCode } = await window.supabaseService.client
                    .from('subjects')
                    .select('id,name,access_code,code,institution_id')
                    .in('access_code', codesArr);
                  if (Array.isArray(byCode)) subjRows.push(...byCode);
                }
                if (namesArr.length) {
                  const { data: byName } = await window.supabaseService.client
                    .from('subjects')
                    .select('id,name,access_code,code,institution_id')
                    .in('name', namesArr);
                  if (Array.isArray(byName)) subjRows.push(...byName);
                }
                if (subjRows.length > 0) {
                  const bestRow = subjRows.find(r => r && instModeById[String(r.institution_id)]) || subjRows[0];
                  if (bestRow) {
                    const instObj = insts.find(si => String(si.id) === String(bestRow.institution_id));
                    const sm = instObj?.settings?.subject_theme_modes || {};
                    const resolvedMode =
                      sm[String(bestRow.id)] ||
                      (bestRow.access_code && sm[String(bestRow.access_code)]) ||
                      (bestRow.code && sm[String(bestRow.code)]) ||
                      (bestRow.name && sm[`name:${String(bestRow.name).trim().toLowerCase()}`]) ||
                      instModeById[String(bestRow.institution_id)] ||
                      null;
                    if (resolvedMode) {
                      subjRows.forEach(sr => {
                        if (!sr) return;
                        if (sr.id && tMap[`subj:${String(sr.id)}`] !== resolvedMode) { tMap[`subj:${String(sr.id)}`] = resolvedMode; changed = true; }
                        if (sr.access_code && tMap[`code:${String(sr.access_code)}`] !== resolvedMode) { tMap[`code:${String(sr.access_code)}`] = resolvedMode; changed = true; }
                        if (sr.name) {
                          const nk = `name:${String(sr.name).trim().toLowerCase()}`;
                          if (tMap[nk] !== resolvedMode) { tMap[nk] = resolvedMode; changed = true; }
                        }
                      });
                      codesArr.forEach(c => { if (tMap[`code:${c}`] !== resolvedMode) { tMap[`code:${c}`] = resolvedMode; changed = true; } });
                      namesArr.forEach(n => { const nk = `name:${n.toLowerCase()}`; if (tMap[nk] !== resolvedMode) { tMap[nk] = resolvedMode; changed = true; } });
                      if (bestRow.institution_id && tMap[`inst:${String(bestRow.institution_id)}`] !== resolvedMode) {
                        tMap[`inst:${String(bestRow.institution_id)}`] = resolvedMode;
                        changed = true;
                      }
                    }
                  }
                }
              } catch (e) {}
            }
            if (changed) {
              localStorage.setItem('mentix_theme_modes_v1', JSON.stringify(tMap));
              applyLiveThemeSync();
            }
          }
        } catch (e) {}
      };
      pullThemeFromSupabase(true);
      if (this._themePollTimer) clearInterval(this._themePollTimer);
      this._themePollTimer = setInterval(() => {
        const vg = document.getElementById('view-game');
        if (!vg || !vg.classList.contains('active')) return;
        if (this.activeTab === 'exam' && this.phase === 'exam') return;
        pullThemeFromSupabase(true);
      }, 4000);
      window.addEventListener('focus', () => {
        const now = Date.now();
        if (this._lastThemeFocusSync && (now - this._lastThemeFocusSync) < 3000) return;
        this._lastThemeFocusSync = now;
        pullThemeFromSupabase(true);
        refreshStudentExamsLive();
      });
    }
    const isMatureTheme = effectiveThemeMode === 'maduro';
    const isJuvenilTheme = effectiveThemeMode === 'juvenil_2';
    const jvHist = this.getHistory();
    const jvCerts = jvHist.filter(h => Number(h.pct || 0) >= 50).length;
    const jvPoints = jvHist.reduce((sum, h) => sum + (Number(h.score || 0) || Math.round(Number(h.pct || 0) * 10)), 0);
    const jvRank = jvHist.length > 0 ? `#${Math.max(1, 20 - Math.min(19, Math.floor(jvPoints / 150)))}` : '—';
    container.innerHTML = `
      ${isMatureTheme ? `<style>
        .ieval-theme-mature { background:#f4f6f9 !important; font-family:'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif !important; color:#1e293b !important; }
        .ieval-theme-mature .ieval-sidebar { background:linear-gradient(180deg,#1e3a5f 0%,#162d4c 100%) !important; border-right:1px solid #264873 !important; box-shadow:4px 0 22px rgba(22,45,76,0.12) !important; }
        .ieval-theme-mature .ieval-brand-title { color:#ffffff !important; letter-spacing:-0.015em !important; font-weight:800 !important; }
        .ieval-theme-mature .ieval-brand-sub { color:#93c5fd !important; font-weight:600 !important; letter-spacing:0.08em !important; text-transform:uppercase !important; font-size:0.65rem !important; }
        .ieval-theme-mature .ieval-nav-btn { border-radius:8px !important; font-weight:600 !important; font-size:0.88rem !important; color:#cbd5e1 !important; padding:0.62rem 0.9rem !important; transition:background 0.16s ease, color 0.16s ease, border-color 0.16s ease !important; border-left:3px solid transparent !important; }
        .ieval-theme-mature .ieval-nav-btn:hover { background:rgba(255,255,255,0.08) !important; color:#ffffff !important; }
        .ieval-theme-mature .ieval-nav-btn.is-active { background:rgba(255,255,255,0.14) !important; color:#ffffff !important; box-shadow:none !important; border-left:3px solid #38bdf8 !important; font-weight:700 !important; }
        .ieval-theme-mature .ieval-main { background:#f4f6f9 !important; }
        .ieval-theme-mature .ieval-main h2, .ieval-theme-mature .ieval-main h3 { color:#0f172a !important; letter-spacing:-0.018em !important; }
        .ieval-theme-mature .ieval-hero-v2 { background:linear-gradient(125deg,#1e3a5f 0%,#244b7a 60%,#1d4ed8 100%) !important; border:1px solid rgba(147,197,253,0.35) !important; border-radius:14px !important; box-shadow:0 10px 26px rgba(30,58,95,0.18) !important; color:#ffffff !important; }
        .ieval-theme-mature .ieval-hero-v2 h1, .ieval-theme-mature .ieval-hero-v2 h2 { color:#ffffff !important; letter-spacing:-0.02em !important; }
        .ieval-theme-mature .ieval-hero-v2 p { color:#dbeafe !important; }
        .ieval-theme-mature .ieval-card, .ieval-theme-mature .ieval-exam-card { background:#ffffff !important; border-radius:12px !important; box-shadow:0 1px 3px rgba(15,23,42,0.06), 0 6px 18px rgba(30,58,95,0.05) !important; border:1px solid #dbe3ee !important; border-top:3px solid #2563eb !important; transition:transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease !important; }
        .ieval-theme-mature .ieval-exam-card:hover { transform:translateY(-2px) !important; border-color:#93c5fd !important; box-shadow:0 12px 26px rgba(30,58,95,0.11) !important; }
        .ieval-theme-mature button.ieval-btn-primary, .ieval-theme-mature .ieval-exam-card button { background:#1e3a5f !important; color:#ffffff !important; border:none !important; border-radius:8px !important; font-weight:700 !important; letter-spacing:0.01em !important; box-shadow:none !important; transition:background 0.16s ease !important; }
        .ieval-theme-mature button.ieval-btn-primary:hover, .ieval-theme-mature .ieval-exam-card button:hover { background:#2563eb !important; }
      </style>` : (isJuvenilTheme ? `<style>
        .ieval-theme-juvenil { background:radial-gradient(circle at 18% 12%, rgba(99,102,241,0.18), transparent 45%), #060d24 !important; color:#f8fafc !important; }
        .ieval-theme-juvenil .ieval-sidebar { background:linear-gradient(180deg,#0b1332 0%,#070d24 100%) !important; border-right:1px solid rgba(56,189,248,0.22) !important; }
        .ieval-theme-juvenil .ieval-brand-title { color:#ffffff !important; }
        .ieval-theme-juvenil .ieval-brand-sub { color:#38bdf8 !important; }
        .ieval-theme-juvenil .ieval-nav-btn { color:#cbd5e1 !important; border-radius:14px !important; }
        .ieval-theme-juvenil .ieval-nav-btn.is-active { background:linear-gradient(135deg,#6366f1,#0ea5e9) !important; color:#ffffff !important; box-shadow:0 6px 18px rgba(14,165,233,0.35) !important; }
        .ieval-theme-juvenil .ieval-main { background:transparent !important; }
        .ieval-theme-juvenil .ieval-card, .ieval-theme-juvenil .ieval-exam-card { background:rgba(15,23,42,0.86) !important; border:1.5px solid rgba(56,189,248,0.26) !important; color:#f8fafc !important; border-radius:18px !important; box-shadow:0 10px 28px rgba(2,6,23,0.45) !important; }
        .ieval-theme-juvenil .ieval-exam-card h3, .ieval-theme-juvenil .ieval-exam-card strong, .ieval-theme-juvenil .ieval-main h2, .ieval-theme-juvenil .ieval-main h3 { color:#ffffff !important; }
        .ieval-theme-juvenil .ieval-exam-card p, .ieval-theme-juvenil .ieval-exam-card span { color:#cbd5e1; }
        .ieval-juvenil-right { width:290px; padding:1.25rem; border-left:1px solid rgba(56,189,248,0.2); background:rgba(9,16,42,0.75); display:flex; flex-direction:column; gap:1rem; }
        .ieval-jv-quick-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:0.75rem; margin-bottom:1.25rem; }
        .ieval-jv-quick-card { background:linear-gradient(145deg,rgba(30,41,59,0.9),rgba(15,23,42,0.95)); border:1.5px solid rgba(139,92,246,0.35); border-radius:16px; padding:0.85rem; cursor:pointer; transition:transform 0.18s, border-color 0.18s; text-align:left; color:#f8fafc; }
        .ieval-jv-quick-card:hover { transform:translateY(-2px); border-color:#38bdf8; }
        @media (max-width: 1120px) { .ieval-juvenil-right { display:none !important; } .ieval-jv-quick-grid { grid-template-columns:repeat(2, minmax(0, 1fr)); } }
      </style>` : '')}
      <div class="ieval-shell ${isMatureTheme ? 'ieval-theme-mature' : (isJuvenilTheme ? 'ieval-theme-juvenil' : '')}" style="${focusExamMode ? 'grid-template-columns:1fr;' : (isJuvenilTheme ? 'grid-template-columns:250px 1fr 290px;' : '')}">
        <!-- Barra Lateral Izquierda (Estilo EvalPro) -->
        <aside class="ieval-sidebar" style="${focusExamMode ? 'display:none;' : ''}">
          <div class="ieval-brand" style="${isJuvenilTheme ? 'flex-direction:column;text-align:center;gap:0.35rem;padding:0.5rem 0 0.75rem;' : ''}">
            ${isJuvenilTheme ? `
              <svg width="86" height="76" viewBox="0 0 120 106" style="overflow:visible;filter:drop-shadow(0 0 12px rgba(99,102,241,0.75)) drop-shadow(0 0 20px rgba(217,70,239,0.55));">
                <defs>
                  <linearGradient id="jvBrL" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#6366f1"/>
                    <stop offset="48%" stop-color="#3b82f6"/>
                    <stop offset="100%" stop-color="#22d3ee"/>
                  </linearGradient>
                  <linearGradient id="jvBrR" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#e879f9"/>
                    <stop offset="52%" stop-color="#c084fc"/>
                    <stop offset="100%" stop-color="#a855f7"/>
                  </linearGradient>
                </defs>
                <!-- Hemisferio Izquierdo (Azul Neón) -->
                <g fill="none" stroke="url(#jvBrL)" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M56 14 C46 10, 35 16, 33 25 C23 26, 17 34, 18 43 C11 47, 10 58, 16 65 C15 74, 22 82, 31 82 C34 91, 46 95, 55 88 L56 85 L56 14 Z" stroke-width="3.4"/>
                  <path d="M46 21 C41 25, 42 32, 48 34 C52 35, 54 32, 55 29" stroke-width="2.5"/>
                  <path d="M33 26 C35 32, 31 38, 25 39" stroke-width="2.5"/>
                  <path d="M22 45 C28 44, 34 48, 34 55 C34 60, 29 64, 23 63" stroke-width="2.5"/>
                  <path d="M55 42 C46 41, 41 47, 42 54 C43 60, 49 62, 55 60" stroke-width="2.5"/>
                  <path d="M18 65 C25 69, 34 67, 39 73 C42 77, 40 83, 34 83" stroke-width="2.5"/>
                  <path d="M55 71 C48 70, 44 76, 46 82 C48 86, 52 87, 55 85" stroke-width="2.5"/>
                  <path d="M36 42 C40 46, 38 54, 44 58" stroke-width="2.2"/>
                </g>
                <!-- Hemisferio Derecho (Magenta-Violeta Neón) -->
                <g fill="none" stroke="url(#jvBrR)" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M64 14 C74 10, 85 16, 87 25 C97 26, 103 34, 102 43 C109 47, 110 58, 104 65 C105 74, 98 82, 89 82 C86 91, 74 95, 65 88 L64 85 L64 14 Z" stroke-width="3.4"/>
                  <path d="M74 21 C79 25, 78 32, 72 34 C68 35, 66 32, 65 29" stroke-width="2.5"/>
                  <path d="M87 26 C85 32, 89 38, 95 39" stroke-width="2.5"/>
                  <path d="M98 45 C92 44, 86 48, 86 55 C86 60, 91 64, 97 63" stroke-width="2.5"/>
                  <path d="M65 42 C74 41, 79 47, 78 54 C77 60, 71 62, 65 60" stroke-width="2.5"/>
                  <path d="M102 65 C95 69, 86 67, 81 73 C78 77, 80 83, 86 83" stroke-width="2.5"/>
                  <path d="M65 71 C72 70, 76 76, 74 82 C72 86, 68 87, 65 85" stroke-width="2.5"/>
                  <path d="M84 42 C80 46, 82 54, 76 58" stroke-width="2.2"/>
                </g>
              </svg>
              <div>
                <div class="ieval-brand-title" style="font-size:1.72rem;font-weight:950;letter-spacing:0.08em;color:#ffffff !important;line-height:1.1;">MENTIX</div>
                <div class="ieval-brand-sub" style="font-size:0.72rem;color:#cbd5e1 !important;margin-top:0.2rem;letter-spacing:0.02em;">Evalúa • Aprende • Avanza</div>
              </div>
            ` : (isMatureTheme ? `
              <div style="display:flex;align-items:center;gap:0.85rem;width:100%;padding:0.35rem 0 1rem;border-bottom:1px solid rgba(148,163,184,0.22);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Brain/3D/brain_3d.png" alt="MENTIX" style="width:58px;height:58px;object-fit:contain;flex-shrink:0;filter:drop-shadow(0 6px 14px rgba(15,23,42,0.4));" />
                <div style="min-width:0;">
                  <div class="ieval-brand-title" style="font-size:1.48rem;font-weight:900;letter-spacing:0.1em;color:#ffffff !important;line-height:1.08;">MENTIX</div>
                  <div class="ieval-brand-sub" style="font-size:0.7rem;color:#93c5fd !important;margin-top:4px;letter-spacing:0.09em;text-transform:uppercase;">Portal Académico</div>
                </div>
              </div>
            ` : `
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Brain/3D/brain_3d.png" alt="MENTIX" style="width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(99,102,241,0.45));" onerror="this.outerHTML='<svg class=&quot;ieval-brand-logo&quot; width=&quot;46&quot; height=&quot;46&quot; viewBox=&quot;0 0 40 36&quot;><defs><radialGradient id=&quot;mBrL&quot; cx=&quot;32%&quot; cy=&quot;28%&quot; r=&quot;70%&quot;><stop offset=&quot;0%&quot; stop-color=&quot;#e0f2fe&quot;/><stop offset=&quot;40%&quot; stop-color=&quot;#38bdf8&quot;/><stop offset=&quot;100%&quot; stop-color=&quot;#1e3a8a&quot;/></radialGradient><radialGradient id=&quot;mBrR&quot; cx=&quot;32%&quot; cy=&quot;28%&quot; r=&quot;70%&quot;><stop offset=&quot;0%&quot; stop-color=&quot;#fae8ff&quot;/><stop offset=&quot;40%&quot; stop-color=&quot;#c084fc&quot;/><stop offset=&quot;100%&quot; stop-color=&quot;#701a75&quot;/></radialGradient></defs><path d=&quot;M19.5 5C14.5 5 11 8 10.5 12 6.8 12.8 4.5 15.8 4.5 19.5c0 3 1.8 5.5 4.4 6.7.5 3.2 3.3 5.3 6.6 5.3 1.6 0 3-.6 4-1.6V5z&quot; fill=&quot;url(#mBrL)&quot;/><path d=&quot;M20.5 5C25.5 5 29 8 29.5 12c3.7.8 6 3.8 6 7.5 0 3-1.8 5.5-4.4 6.7-.5 3.2-3.3 5.3-6.6 5.3-1.6 0-3-.6-4-1.6V5z&quot; fill=&quot;url(#mBrR)&quot;/></svg>'" />
              <div>
                <div class="ieval-brand-title">MENTIX</div>
                <div class="ieval-brand-sub">Pruebas en Línea</div>
              </div>
            `)}
          </div>

          ${isJuvenilTheme ? `
            <button type="button" class="ieval-nav-btn ${this.activeTab === 'exam' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('exam')">
              ${this.navIcon('play')}<span>Inicio</span>
            </button>
            <button type="button" class="ieval-nav-btn" onclick="window.InstitutionalExamView.setTab('exam'); setTimeout(()=>document.querySelector('.ieval-exam-list')?.scrollIntoView({behavior:'smooth'}),80);">
              ${this.navIcon('clock')}<span>Mis Exámenes</span>
            </button>
            <button type="button" class="ieval-nav-btn ${this.activeTab === 'results' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('results')">
              ${this.navIcon('chart')}<span>Mis Resultados</span>
            </button>
            <button type="button" class="ieval-nav-btn ${this.activeTab === 'certificates' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('certificates')">
              ${this.navIcon('award')}<span>Mis Certificados</span>
            </button>
            <button type="button" class="ieval-nav-btn ${this.activeTab === 'ranking' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('ranking')">
              ${this.navIcon('award')}<span>Ranking</span>
            </button>
            <button type="button" class="ieval-nav-btn ${this.activeTab === 'profile' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('profile')">
              ${this.navIcon('clock')}<span>Mi Perfil</span>
            </button>
            <button type="button" class="ieval-nav-btn ${this.activeTab === 'invitations' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('invitations')">
              ${this.navIcon('mail')}<span>Invitaciones</span>
            </button>
            <button type="button" class="ieval-nav-btn ${this.activeTab === 'help' ? 'is-active' : ''}" onclick="window.InstitutionalExamView.setTab('help')">
              ${this.navIcon('help')}<span>Ayuda</span>
            </button>
          ` : `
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
          `}
          ${isJuvenilTheme ? `
            <div style="margin-top:0.75rem;background:linear-gradient(160deg,rgba(49,46,129,0.75),rgba(15,23,42,0.9));border:1px solid rgba(139,92,246,0.4);border-radius:16px;padding:0.85rem;text-align:center;">
              <div style="margin-bottom:0.25rem;"><img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="" width="34" height="34" style="object-fit:contain;" /></div>
              <div style="font-size:0.78rem;font-weight:800;color:#ffffff;line-height:1.3;">Tu conocimiento no tiene límites</div>
              <button type="button" onclick="window.InstitutionalExamView.setTab('exam')" style="margin-top:0.55rem;width:100%;padding:0.42rem;border-radius:10px;border:none;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;font-size:0.72rem;font-weight:800;cursor:pointer;">¡Sigue avanzando! →</button>
            </div>
          ` : ''}
          <button type="button" class="ieval-nav-btn" onclick="window.InstitutionalExamView.exitToHome()" style="margin-top:auto; color:#ef4444;">
            ${this.navIcon('logout')}<span>Salir</span>
          </button>
        </aside>
        <main class="ieval-main">
          ${isMatureTheme ? (() => {
            if (this.activeTab === 'exam' && this.phase === 'exam') {
              return `
              <div style="position:relative;min-height:215px;display:flex;align-items:center;justify-content:space-between;gap:2.2rem;flex-wrap:wrap;background:linear-gradient(125deg,#0f172a 0%,#1e3a5f 55%,#1d4ed8 100%);border:1.5px solid rgba(147,197,253,0.4);border-radius:26px;padding:2.2rem 2.8rem;margin-bottom:1.5rem;box-shadow:0 20px 48px rgba(15,23,42,0.22);overflow:hidden;">
                <svg viewBox="0 0 800 220" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.14;pointer-events:none;">
                  <path d="M0,170 C220,90 420,230 800,110 L800,220 L0,220 Z" fill="#ffffff"/>
                  <circle cx="520" cy="40" r="110" stroke="#ffffff" stroke-width="1.5" fill="none"/>
                  <circle cx="520" cy="40" r="160" stroke="#ffffff" stroke-width="1" stroke-dasharray="6 8" fill="none"/>
                </svg>
                <div style="position:relative;z-index:2;display:flex;align-items:center;gap:1.75rem;min-width:300px;flex:1;">
                  <div style="width:112px;height:112px;border-radius:26px;background:rgba(255,255,255,0.14);border:2px solid rgba(147,197,253,0.45);backdrop-filter:blur(10px);color:#ffffff;display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 14px 32px rgba(15,23,42,0.28);">
                    <svg width="56" height="56" viewBox="0 0 24 24" fill="none"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  </div>
                  <div>
                    <div style="display:inline-flex;align-items:center;gap:0.45rem;padding:0.32rem 1rem;border-radius:999px;background:rgba(56,189,248,0.2);border:1px solid rgba(147,197,253,0.5);color:#bae6fd;font-size:0.8rem;font-weight:850;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:0.55rem;">● Evaluación Institucional en Curso</div>
                    <h2 style="margin:0 0 0.4rem;font-size:2.45rem;font-weight:900;color:#ffffff !important;letter-spacing:-0.025em;line-height:1.12;">${this.esc(examTitle || 'Sesión de Evaluación Institucional')}</h2>
                    <p style="margin:0;font-size:1.12rem;color:#dbeafe !important;font-weight:500;line-height:1.45;max-width:640px;">Mantén el enfoque, analiza cada enunciado con rigor y administra tu tiempo con precisión.</p>
                  </div>
                </div>
                <div style="position:relative;z-index:2;display:flex;align-items:center;gap:0.9rem;flex-wrap:wrap;flex-shrink:0;">
                  <div style="min-width:122px;padding:1.1rem 1.2rem;border-radius:18px;background:rgba(255,255,255,0.12);border:1.5px solid rgba(255,255,255,0.24);backdrop-filter:blur(10px);color:#ffffff;text-align:center;">
                    <div style="font-size:0.7rem;color:#93c5fd;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;">Paso 1</div>
                    <div style="font-size:0.92rem;font-weight:850;margin-top:4px;">Lectura atenta</div>
                  </div>
                  <div style="min-width:122px;padding:1.1rem 1.2rem;border-radius:18px;background:rgba(255,255,255,0.12);border:1.5px solid rgba(255,255,255,0.24);backdrop-filter:blur(10px);color:#ffffff;text-align:center;">
                    <div style="font-size:0.7rem;color:#93c5fd;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;">Paso 2</div>
                    <div style="font-size:0.92rem;font-weight:850;margin-top:4px;">Gestión de tiempo</div>
                  </div>
                  <div style="min-width:122px;padding:1.1rem 1.2rem;border-radius:18px;background:rgba(255,255,255,0.12);border:1.5px solid rgba(255,255,255,0.24);backdrop-filter:blur(10px);color:#ffffff;text-align:center;">
                    <div style="font-size:0.7rem;color:#93c5fd;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;">Paso 3</div>
                    <div style="font-size:0.92rem;font-weight:850;margin-top:4px;">Integridad</div>
                  </div>
                </div>
              </div>`;
            }
            const mHist = this.getHistory();
            const mTotal = Array.isArray(this.availableExams) ? this.availableExams.length : 0;
            const mDoneIds = new Set(mHist.map(h => String(h.examId)));
            const mDone = mTotal > 0 ? Math.min(mTotal, Array.from(mDoneIds).length) : mHist.length;
            const mAvgPct = mHist.length ? Math.round(mHist.reduce((s, h) => s + Number(h.pct || 0), 0) / mHist.length) : 0;
            const mGrade = ((mAvgPct / 100) * 5).toFixed(1);
            const mComp = mTotal > 0 ? Math.round((mDone / mTotal) * 100) : 0;
            const mTabTitles = {
              exam: ['Panel Académico', 'Gestiona tus asignaturas, evaluaciones programadas y desempeño institucional.'],
              results: ['Calificaciones y Desempeño', 'Consulta tus resultados consolidados y el histórico por evaluación.'],
              history: ['Historial Académico', 'Registro detallado de todos los intentos realizados.'],
              certs: ['Certificados', 'Descarga tus constancias y certificaciones institucionales.'],
              invitations: ['Invitaciones Académicas', 'Gestiona tus solicitudes y vinculaciones a nuevas asignaturas.'],
              help: ['Ayuda y Normativa', 'Lineamientos oficiales y soporte técnico institucional.']
            };
            const [mTitle, mSub] = mTabTitles[this.activeTab] || mTabTitles.exam;
            return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:1.5rem;flex-wrap:wrap;background:#ffffff;border:1px solid #dbe3ee;border-top:3px solid #1e3a5f;border-radius:14px;padding:1.45rem 1.85rem;margin-bottom:1.25rem;box-shadow:0 2px 10px rgba(30,58,95,0.06);">
              <div style="min-width:260px;flex:1;">
                <div style="font-size:0.7rem;font-weight:750;color:#2563eb;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:0.28rem;">Institución / ${mTitle}</div>
                <h1 style="margin:0 0 0.25rem;font-size:1.65rem;font-weight:850;color:#0f172a;letter-spacing:-0.025em;line-height:1.15;">${mTitle}</h1>
                <p style="margin:0;font-size:0.88rem;color:#475569;font-weight:500;line-height:1.42;">${mSub}</p>
              </div>
              <div style="display:flex;align-items:stretch;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;flex-shrink:0;">
                <div style="padding:0.7rem 1.15rem;text-align:center;">
                  <div style="font-size:0.65rem;font-weight:750;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Promedio</div>
                  <div style="font-size:1.28rem;font-weight:900;color:#1e3a5f;margin-top:2px;">${mGrade} <span style="font-size:0.78rem;color:#64748b;font-weight:700;">/ 5.0</span></div>
                </div>
                <div style="width:1px;background:#e2e8f0;"></div>
                <div style="padding:0.7rem 1.15rem;text-align:center;">
                  <div style="font-size:0.65rem;font-weight:750;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Evaluaciones</div>
                  <div style="font-size:1.28rem;font-weight:900;color:#0f172a;margin-top:2px;">${mTotal || mHist.length}</div>
                </div>
                <div style="width:1px;background:#e2e8f0;"></div>
                <div style="padding:0.7rem 1.15rem;text-align:center;">
                  <div style="font-size:0.65rem;font-weight:750;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Cumplimiento</div>
                  <div style="font-size:1.28rem;font-weight:900;color:#2563eb;margin-top:2px;">${mComp}%</div>
                </div>
              </div>
            </div>`;
          })() : (isJuvenilTheme && this.activeTab !== 'exam' ? this.renderJuvenil2SubBanner(this.activeTab) : (this.activeTab === 'results' ? `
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
          ` : (isJuvenilTheme && this.activeTab === 'exam' && this.phase === 'list' ? `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:1rem;flex-wrap:wrap;">
            <style>
              .ieval-jv2-search-box { flex:1; min-width:240px; max-width:440px; display:flex; align-items:center; gap:0.65rem; background:linear-gradient(135deg,rgba(22,25,62,0.92),rgba(13,18,44,0.94)); border:1.5px solid rgba(139,92,246,0.42); border-radius:999px; padding:0.55rem 1.05rem; box-shadow:0 6px 20px rgba(2,6,23,0.42), inset 0 1px 0 rgba(255,255,255,0.08); transition:border-color 0.22s ease, box-shadow 0.22s ease; }
              .ieval-jv2-search-box:focus-within { border-color:#38bdf8; box-shadow:0 0 0 3px rgba(56,189,248,0.18), 0 8px 24px rgba(2,6,23,0.5); }
              #ieval-jv2-search-input::placeholder { color:#94a3b8 !important; opacity:1 !important; }
              .ieval-jv2-exam-card { transition: transform 0.24s cubic-bezier(0.22,1,0.36,1), box-shadow 0.24s ease, border-color 0.24s ease !important; }
              .ieval-jv2-exam-card:hover { transform: translateY(-5px) scale(1.01) !important; box-shadow: 0 0 26px rgba(124,58,237,0.42), 0 18px 38px rgba(2,6,23,0.68) !important; }
              .ieval-jv2-exam-card > img { transition: transform 0.45s cubic-bezier(0.22,1,0.36,1); }
              .ieval-jv2-exam-card:hover > img { transform: scale(1.06); }
              .ieval-jv2-exam-card button { transition: transform 0.18s ease, filter 0.18s ease, box-shadow 0.18s ease; }
              .ieval-jv2-exam-card button:hover { transform: translateY(-1px); filter: brightness(1.1); }
              .ieval-jv2-exam-card button:active { transform: translateY(0) scale(0.98); }
            </style>
            <div class="ieval-jv2-search-box">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Magnifying%20glass%20tilted%20left/3D/magnifying_glass_tilted_left_3d.png" alt="" width="20" height="20" style="object-fit:contain;flex-shrink:0;" />
              <input id="ieval-jv2-search-input" type="search" class="ieval-jv2-search-input" placeholder="Buscar exámenes, asignaturas..." style="background:transparent !important;background-color:transparent !important;background-image:none !important;border:none !important;box-shadow:none !important;padding:0 !important;margin:0 !important;color:#f8fafc !important;outline:none !important;width:100% !important;font-size:0.88rem !important;font-weight:500 !important;-webkit-appearance:none !important;appearance:none !important;" oninput="window.InstitutionalExamView._jvSearch=this.value.toLowerCase(); document.querySelectorAll('.ieval-exam-card, .ieval-jv2-exam-card').forEach(c=>{c.style.display=c.textContent.toLowerCase().includes(window.InstitutionalExamView._jvSearch)?'':'none';});" />
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <span style="width:36px;height:36px;border-radius:50%;background:rgba(30,41,59,0.9);border:1px solid rgba(56,189,248,0.3);display:inline-flex;align-items:center;justify-content:center;"><img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bell/3D/bell_3d.png" alt="" width="18" height="18" style="object-fit:contain;" /></span>
              <div style="display:flex;align-items:center;gap:0.5rem;">
                ${avatarHtml}
                <div>
                  <div style="font-weight:800;font-size:0.86rem;color:#fff;">${this.esc(u?.name || 'Estudiante')}</div>
                  <div style="font-size:0.72rem;color:#94a3b8;">Estudiante</div>
                </div>
              </div>
            </div>
          </div>
          <div style="position:relative; background:linear-gradient(105deg, #1b0745 0%, #24105c 40%, #0c2663 78%, #0a1f52 100%); border:1.5px solid rgba(139,92,246,0.65); border-radius:20px; padding:0 3.2rem 0 3.6rem; height:335px; min-height:335px; display:flex; align-items:center; justify-content:space-between; gap:0.5rem; margin-bottom:1.15rem; box-shadow:0 16px 40px rgba(15,23,42,0.55), inset 0 0 24px rgba(139,92,246,0.22); overflow:hidden;">
            <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); width:28px; height:28px; border-radius:50%; background:rgba(15,23,42,0.55); border:1px solid rgba(56,189,248,0.35); color:#38bdf8; display:inline-flex; align-items:center; justify-content:center; font-size:1.1rem; font-weight:900; pointer-events:none; z-index:4;">‹</span>
            <div style="flex:0 0 auto; max-width:48%; position:relative; z-index:3;">
              <div style="display:inline-flex; align-items:center; gap:0.4rem; padding:0.28rem 0.85rem; border-radius:999px; background:rgba(139,92,246,0.22); border:1px solid rgba(167,139,250,0.45); color:#e0e7ff; font-size:0.78rem; font-weight:800; letter-spacing:0.04em; text-transform:uppercase; margin-bottom:0.75rem; backdrop-filter:blur(6px);">
                <span>✨ Tu espacio de aprendizaje</span>
              </div>
              <h2 style="margin:0 0 0.7rem; font-size:3.15rem; font-weight:950; color:#ffffff !important; line-height:1.04; letter-spacing:-0.025em; text-shadow:0 4px 22px rgba(0,0,0,0.45); white-space:nowrap;">¡Bienvenido a <span style="background:linear-gradient(90deg,#38bdf8 0%,#818cf8 55%,#c084fc 100%); -webkit-background-clip:text; -webkit-text-fill-color:transparent; font-style:italic; padding-right:0.12em;">Mentix!</span></h2>
              <p style="margin:0 0 1.5rem; font-size:1.26rem; color:#e2e8f0 !important; font-weight:500; line-height:1.5; max-width:470px; text-shadow:0 2px 10px rgba(0,0,0,0.5);">Evalúa tus conocimientos, demuestra tu potencial y <strong style="color:#ffffff;font-weight:800;">alcanza tus metas</strong>.</p>
              <button type="button" onclick="document.querySelector('.ieval-exam-list')?.scrollIntoView({behavior:'smooth'})" style="padding:0.98rem 2.2rem; border-radius:14px; border:1px solid rgba(196,181,253,0.5); background:linear-gradient(135deg,#9333ea 0%,#7c3aed 48%,#4f46e5 100%); color:#ffffff; font-weight:900; font-size:1.1rem; letter-spacing:0.01em; cursor:pointer; box-shadow:0 10px 28px rgba(124,58,237,0.55), inset 0 1px 1px rgba(255,255,255,0.35); transition:transform 0.18s ease, box-shadow 0.18s ease;" onmouseover="this.style.transform='translateY(-2px) scale(1.02)'" onmouseout="this.style.transform=''">▶ Explorar mis exámenes</button>
            </div>
            <div style="flex:1; height:100%; display:flex; align-items:flex-end; justify-content:center; overflow:visible; position:relative; z-index:1; min-width:260px; margin-left:-2.5rem;">
              <img src="assets/img/mentix-juvenil2-banner.jpg?v=1" alt="Estudiantes Mentix" style="height:134%; width:auto; max-width:none; object-fit:contain; object-position:center bottom; transform:translateY(2%); -webkit-mask-image:linear-gradient(90deg, transparent 0%, #000 30%, #000 94%, transparent 100%); mask-image:linear-gradient(90deg, transparent 0%, #000 30%, #000 94%, transparent 100%); pointer-events:none;" />
            </div>
            <div style="flex:0 0 auto; position:relative; z-index:3; text-align:right; color:#e0f2fe; font-weight:900; font-size:1.68rem; line-height:1.38; font-style:italic; letter-spacing:-0.01em; text-shadow:0 4px 16px rgba(0,0,0,0.65); padding-right:0.25rem;">
              <div>Aprende</div>
              <div style="color:#c4b5fd;">Compite</div>
              <div style="background:linear-gradient(90deg,#38bdf8,#22d3ee); -webkit-background-clip:text; -webkit-text-fill-color:transparent; border-bottom:3px solid #38bdf8; padding-bottom:3px;">Destaca</div>
            </div>
            <span style="position:absolute; right:12px; top:50%; transform:translateY(-50%); width:28px; height:28px; border-radius:50%; background:rgba(15,23,42,0.55); border:1px solid rgba(56,189,248,0.35); color:#e2e8f0; display:inline-flex; align-items:center; justify-content:center; font-size:1.1rem; font-weight:900; pointer-events:none; z-index:4;">›</span>
            <div style="position:absolute; bottom:10px; left:50%; transform:translateX(-50%); display:flex; align-items:center; gap:6px; z-index:3;">
              <span style="width:16px; height:5px; border-radius:999px; background:#ffffff;"></span>
              <span style="width:5px; height:5px; border-radius:50%; background:rgba(255,255,255,0.4);"></span>
              <span style="width:5px; height:5px; border-radius:50%; background:rgba(255,255,255,0.4);"></span>
            </div>
          </div>
          ` : (isJuvenilTheme && this.phase === 'exam' ? `
          <div style="position:relative;min-height:225px;display:flex;align-items:center;justify-content:space-between;gap:2.2rem;flex-wrap:wrap;background:linear-gradient(120deg,#090d24 0%,#1e1b4b 36%,#4f46e5 70%,#06b6d4 100%);border:2px solid rgba(56,189,248,0.6);border-radius:28px;padding:2.3rem 2.8rem;margin-bottom:1.5rem;box-shadow:0 22px 52px rgba(15,23,42,0.34),inset 0 1px 0 rgba(255,255,255,0.22);overflow:hidden;">
            <svg viewBox="0 0 800 225" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.16;pointer-events:none;">
              <path d="M0,185 C200,95 450,235 800,115 L800,225 L0,225 Z" fill="#38bdf8"/>
              <circle cx="480" cy="50" r="120" stroke="#ffffff" stroke-width="1.4" fill="none"/>
              <circle cx="480" cy="50" r="175" stroke="#ffffff" stroke-width="1" stroke-dasharray="5 8" fill="none"/>
            </svg>
            <div style="position:relative;z-index:2;display:flex;align-items:center;gap:1.85rem;min-width:300px;flex:1;">
              <div style="width:120px;height:120px;border-radius:28px;background:rgba(56,189,248,0.2);border:2px solid rgba(125,211,252,0.55);display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 16px 36px rgba(2,132,199,0.34),inset 0 1px 0 rgba(255,255,255,0.35);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Rocket/3D/rocket_3d.png" alt="" width="82" height="82" style="object-fit:contain;filter:drop-shadow(0 0 1.8px #ffffff) drop-shadow(0 0 3.5px #ffffff) drop-shadow(0 8px 16px rgba(0,0,0,0.3));" />
              </div>
              <div>
                <div style="display:inline-flex;align-items:center;gap:0.45rem;padding:0.32rem 1.05rem;border-radius:999px;background:rgba(56,189,248,0.24);border:1px solid rgba(125,211,252,0.55);color:#bae6fd;font-size:0.82rem;font-weight:850;letter-spacing:0.09em;text-transform:uppercase;margin-bottom:0.55rem;">⚡ Modo Evaluación Activo</div>
                <h2 style="margin:0 0 0.4rem;font-size:2.6rem;font-weight:900;color:#ffffff !important;letter-spacing:-0.025em;line-height:1.1;text-shadow:0 4px 18px rgba(15,23,42,0.42);">¡Demuestra todo tu <span style="color:#38bdf8 !important;">potencial!</span></h2>
                <p style="margin:0;font-size:1.14rem;color:#e2e8f0 !important;font-weight:500;line-height:1.45;max-width:620px;">Concentración total: analiza cada pregunta con calma y supera tu mejor marca.</p>
              </div>
            </div>
            <div style="position:relative;z-index:2;display:flex;align-items:center;gap:0.95rem;flex-wrap:wrap;">
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.55rem;width:128px;height:116px;padding:0.9rem;border-radius:20px;background:rgba(255,255,255,0.15);border:1.5px solid rgba(255,255,255,0.3);backdrop-filter:blur(10px);color:#ffffff;font-size:0.88rem;font-weight:850;text-align:center;box-shadow:0 10px 24px rgba(15,23,42,0.24);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bullseye/3D/bullseye_3d.png" alt="" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 2.5px #ffffff);" />
                <span>Enfoque total</span>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.55rem;width:128px;height:116px;padding:0.9rem;border-radius:20px;background:rgba(255,255,255,0.15);border:1.5px solid rgba(255,255,255,0.3);backdrop-filter:blur(10px);color:#ffffff;font-size:0.88rem;font-weight:850;text-align:center;box-shadow:0 10px 24px rgba(15,23,42,0.24);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Stopwatch/3D/stopwatch_3d.png" alt="" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 2.5px #ffffff);" />
                <span>Controla el reloj</span>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.55rem;width:128px;height:116px;padding:0.9rem;border-radius:20px;background:rgba(255,255,255,0.15);border:1.5px solid rgba(255,255,255,0.3);backdrop-filter:blur(10px);color:#ffffff;font-size:0.88rem;font-weight:850;text-align:center;box-shadow:0 10px 24px rgba(15,23,42,0.24);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Rocket/3D/rocket_3d.png" alt="" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 2.5px #ffffff);" />
                <span>Paso a paso</span>
              </div>
            </div>
          </div>
          ` : (this.phase === 'exam' ? `
          <div style="position:relative;min-height:225px;display:flex;align-items:center;justify-content:space-between;gap:2.2rem;flex-wrap:wrap;background:linear-gradient(120deg,#064e3b 0%,#059669 36%,#0d9488 68%,#0284c7 100%);border:2px solid rgba(110,231,183,0.7);border-radius:28px;padding:2.3rem 2.8rem;margin-bottom:1.5rem;box-shadow:0 22px 50px rgba(13,148,136,0.3),inset 0 1px 0 rgba(255,255,255,0.28);overflow:hidden;">
            <svg viewBox="0 0 800 225" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.16;pointer-events:none;">
              <path d="M0,185 C220,90 460,240 800,115 L800,225 L0,225 Z" fill="#ffffff"/>
              <circle cx="480" cy="45" r="120" stroke="#ffffff" stroke-width="1.5" fill="none"/>
              <circle cx="480" cy="45" r="175" stroke="#ffffff" stroke-width="1" stroke-dasharray="6 8" fill="none"/>
            </svg>
            <div style="position:relative;z-index:2;display:flex;align-items:center;gap:1.85rem;min-width:300px;flex:1;">
              <div style="width:120px;height:120px;border-radius:28px;background:rgba(255,255,255,0.22);border:2px solid rgba(255,255,255,0.5);display:flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 16px 36px rgba(6,78,59,0.3),inset 0 1px 0 rgba(255,255,255,0.38);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Graduation%20cap/3D/graduation_cap_3d.png" alt="" width="84" height="84" style="object-fit:contain;filter:drop-shadow(0 0 1.8px #ffffff) drop-shadow(0 0 3.5px #ffffff) drop-shadow(0 8px 16px rgba(0,0,0,0.24));" />
              </div>
              <div>
                <div style="display:inline-flex;align-items:center;gap:0.45rem;padding:0.32rem 1.05rem;border-radius:999px;background:rgba(255,255,255,0.24);border:1px solid rgba(255,255,255,0.52);color:#ffffff;font-size:0.82rem;font-weight:850;letter-spacing:0.09em;text-transform:uppercase;margin-bottom:0.55rem;">✨ Evaluación en progreso</div>
                <h2 style="margin:0 0 0.4rem;font-size:2.6rem;font-weight:900;color:#ffffff !important;line-height:1.1;letter-spacing:-0.025em;text-shadow:0 4px 16px rgba(6,78,59,0.3);">¡Tú puedes lograrlo, <span style="color:#fef08a !important;">confía en ti!</span></h2>
                <p style="margin:0;font-size:1.14rem;color:rgba(255,255,255,0.96) !important;font-weight:600;line-height:1.45;max-width:620px;">Respira profundo, lee con cuidado cada opción y avanza seguro pregunta por pregunta.</p>
              </div>
            </div>
            <div style="position:relative;z-index:2;display:flex;align-items:center;gap:0.95rem;flex-wrap:wrap;">
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.55rem;width:128px;height:116px;padding:0.9rem;border-radius:20px;background:rgba(255,255,255,0.2);border:1.5px solid rgba(255,255,255,0.42);backdrop-filter:blur(10px);color:#ffffff;font-size:0.88rem;font-weight:850;text-align:center;box-shadow:0 10px 24px rgba(6,78,59,0.2);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 2.5px #ffffff);" />
                <span>Lee con calma</span>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.55rem;width:128px;height:116px;padding:0.9rem;border-radius:20px;background:rgba(255,255,255,0.2);border:1.5px solid rgba(255,255,255,0.42);backdrop-filter:blur(10px);color:#ffffff;font-size:0.88rem;font-weight:850;text-align:center;box-shadow:0 10px 24px rgba(6,78,59,0.2);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Stopwatch/3D/stopwatch_3d.png" alt="" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 2.5px #ffffff);" />
                <span>Cuida tu tiempo</span>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.55rem;width:128px;height:116px;padding:0.9rem;border-radius:20px;background:rgba(255,255,255,0.2);border:1.5px solid rgba(255,255,255,0.42);backdrop-filter:blur(10px);color:#ffffff;font-size:0.88rem;font-weight:850;text-align:center;box-shadow:0 10px 24px rgba(6,78,59,0.2);">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Glowing%20star/3D/glowing_star_3d.png" alt="" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 2.5px #ffffff);" />
                <span>A tu ritmo</span>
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
          `)))))}

          ${isJuvenilTheme && this.activeTab === 'exam' && this.phase === 'list' ? `
            <div class="ieval-jv-quick-grid">
              <button type="button" class="ieval-jv-quick-card" style="background:linear-gradient(135deg,#064e3b,#0d9488);border-color:#34d399;display:flex;align-items:center;justify-content:space-between;gap:0.75rem;" onclick="window.InstitutionalExamView.setTab('results')">
                <div style="display:flex;align-items:center;gap:0.75rem;">
                  <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bar%20chart/3D/bar_chart_3d.png" alt="" width="34" height="34" style="object-fit:contain;" />
                  <div>
                    <div style="font-weight:900;font-size:0.9rem;">Ver Resultados</div>
                    <div style="font-size:0.74rem;color:#ccfbf1;">Analiza tu desempeño (${jvHist.length} completados)</div>
                  </div>
                </div>
                <span style="font-weight:900;">›</span>
              </button>
              <button type="button" class="ieval-jv-quick-card" style="background:linear-gradient(135deg,#78350f,#b45309);border-color:#fbbf24;display:flex;align-items:center;justify-content:space-between;gap:0.75rem;" onclick="window.InstitutionalExamView.setTab('certificates')">
                <div style="display:flex;align-items:center;gap:0.75rem;">
                  <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Sports%20medal/3D/sports_medal_3d.png" alt="" width="34" height="34" style="object-fit:contain;" />
                  <div>
                    <div style="font-weight:900;font-size:0.9rem;">Obtener Certificado</div>
                    <div style="font-size:0.74rem;color:#fef3c7;">Certifica tus logros (${jvCerts} obtenidos)</div>
                  </div>
                </div>
                <span style="font-weight:900;">›</span>
              </button>
            </div>
          ` : ''}

          ${(() => { this._isMatureRender = isMatureTheme; return this.activeTab === 'exam' ? (this.phase === 'list' ? this.renderExamListTab(isJuvenilTheme) : (this.phase === 'ready' ? this.renderReadyScreen() : this.renderExamTab(examTitle, total, answeredCount, progressPct, answeredPct))) : ''; })()}
          ${this.activeTab === 'results' ? this.renderResultsTab(examTitle) : ''}
          ${this.activeTab === 'history' ? this.renderHistoryTab() : ''}
          ${this.activeTab === 'certificates' ? this.renderCertificatesTab(userName) : ''}
          ${this.activeTab === 'ranking' ? this.renderRankingTab() : ''}
          ${this.activeTab === 'invitations' ? this.renderInvitationsTab() : ''}
          ${this.activeTab === 'profile' ? this.renderProfileTab() : ''}
          ${this.activeTab === 'help' ? this.renderHelpTab(examTitle, total) : ''}

          ${isJuvenilTheme && this.activeTab === 'exam' && this.phase === 'list' ? (() => {
            const nowMs = Date.now();
            const doneExamIds = new Set(jvHist.map(h => String(h.examId || '')));
            const monthsEs = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
            const upcomingExams = (this.availableExams || []).filter(ex => {
              if (!ex || doneExamIds.has(String(ex.id || ''))) return false;
              const rawStart = ex.starts_at || ex.startsAt || ex.available_from || ex.availableFrom || null;
              const rawEnd = ex.availableUntil || ex.available_until || ex.ends_at || ex.endsAt || null;
              const startMs = rawStart ? Date.parse(rawStart) : NaN;
              const endMs = rawEnd ? Date.parse(rawEnd) : NaN;
              return (Number.isFinite(startMs) && startMs > nowMs) || (Number.isFinite(endMs) && endMs > nowMs);
            });
            return `
            <div style="margin-top:1.15rem;">
              <div style="background:linear-gradient(155deg,rgba(36,20,74,0.88) 0%,rgba(19,17,48,0.92) 100%);border:1.5px solid rgba(192,132,252,0.42);border-radius:20px;padding:1.15rem 1.3rem;box-shadow:0 14px 34px rgba(2,6,23,0.52),inset 0 1px 0 rgba(255,255,255,0.1);">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:0.9rem;">
                  <div style="font-weight:900;font-size:1.08rem;color:#ffffff;display:flex;align-items:center;gap:0.55rem;">
                    <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Calendar/3D/calendar_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
                    <span>Próximos Exámenes</span>
                  </div>
                  <span style="font-size:0.82rem;color:#38bdf8;font-weight:750;">Ver calendario →</span>
                </div>
                ${upcomingExams.length > 0 ? (() => {
                  const upList = upcomingExams.slice(0, 6);
                  const upCols = upList.length === 1 ? '1fr' : (upList.length === 2 ? 'repeat(2,minmax(0,1fr))' : (upList.length === 3 ? 'repeat(3,minmax(0,1fr))' : 'repeat(auto-fit,minmax(240px,1fr))'));
                  return `<div style="display:grid;grid-template-columns:${upCols};gap:0.9rem;">${upList.map(ex => {
                  const rawDate = ex.starts_at || ex.startsAt || ex.available_from || ex.availableFrom || ex.availableUntil || ex.available_until || ex.ends_at || ex.endsAt;
                  const dt = new Date(rawDate);
                  const dayNum = String(dt.getDate()).padStart(2, '0');
                  const monLbl = monthsEs[dt.getMonth()];
                  const timeStr = dt.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true });
                  const qCount = Array.isArray(ex.questions) ? ex.questions.length : 0;
                  const idx = (this.availableExams || []).indexOf(ex);
                  const subjName = ex._groupName || matchedSubj?.name || 'Asignatura';
                  const exTitle = window.fixMojibake ? window.fixMojibake(ex.title || 'Evaluación') : (ex.title || 'Evaluación');
                  const mins = Math.round(this.computeTotalSeconds(ex, qCount) / 60);
                  const onClickDetail = qCount > 0
                    ? `window.InstitutionalExamView.selectExamToPresent(${idx})`
                    : `window.showToast ? window.showToast('📅 ${this.esc(exTitle)} programado para el ${dayNum} ${monLbl} (${mins} min).', 'info') : alert('Programado para el ${dayNum} ${monLbl}.')`;
                  return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:0.9rem;padding:0.9rem 1rem;background:linear-gradient(135deg,rgba(30,27,75,0.85),rgba(15,23,42,0.9));border:1px solid rgba(139,92,246,0.34);border-radius:16px;min-width:0;">
                    <div style="display:flex;align-items:center;gap:0.9rem;min-width:0;">
                      <div style="width:58px;height:62px;border-radius:14px;background:linear-gradient(155deg,#4f46e5,#7c3aed);border:1px solid rgba(196,181,253,0.48);display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 6px 16px rgba(99,102,241,0.42),inset 0 1px 1px rgba(255,255,255,0.32);">
                        <span style="font-size:1.25rem;font-weight:950;color:#ffffff;line-height:1.05;">${dayNum}</span>
                        <span style="font-size:0.75rem;font-weight:750;color:#e0e7ff;line-height:1.1;margin-top:2px;">${monLbl}</span>
                      </div>
                      <div style="min-width:0;">
                        <div style="font-weight:850;font-size:0.96rem;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this.esc(subjName)}</div>
                        <div style="font-size:0.85rem;color:#cbd5e1;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this.esc(exTitle)}</div>
                        <div style="font-size:0.76rem;color:#94a3b8;margin-top:0.25rem;display:flex;align-items:center;gap:0.35rem;">
                          <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Alarm%20clock/3D/alarm_clock_3d.png" alt="" width="15" height="15" style="object-fit:contain;" />
                          <span>${this.esc(timeStr)}</span>
                        </div>
                      </div>
                    </div>
                    <button type="button" onclick="${onClickDetail}" style="padding:0.56rem 1.2rem;border-radius:999px;border:1px solid rgba(196,181,253,0.52);background:linear-gradient(135deg,#9333ea 0%,#7c3aed 48%,#4f46e5 100%);color:#ffffff;font-weight:850;font-size:0.82rem;cursor:pointer;white-space:nowrap;box-shadow:0 8px 20px rgba(124,58,237,0.5),inset 0 1px 1.5px rgba(255,255,255,0.38);flex-shrink:0;">Ver detalles →</button>
                  </div>`;
                }).join('')}</div>`;
                })() : `
                  <div style="padding:1.15rem 1.2rem;background:linear-gradient(135deg,rgba(30,27,75,0.45),rgba(15,23,42,0.55));border:1px dashed rgba(139,92,246,0.35);border-radius:16px;font-size:0.86rem;color:#cbd5e1;display:flex;align-items:center;justify-content:center;gap:0.65rem;">
                    <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Tear-off%20calendar/3D/tear-off_calendar_3d.png" alt="" width="26" height="26" style="object-fit:contain;" />
                    <span>No tienes exámenes programados para una fecha próxima por ahora.</span>
                  </div>
                `}
              </div>
            </div>`;
          })() : ''}
        </main>
        ${isJuvenilTheme && !focusExamMode ? `
        <aside class="ieval-juvenil-right" style="gap:1rem;">
          <div style="background:linear-gradient(180deg,#16153a 0%,#10112c 100%);border:1.5px solid rgba(139,92,246,0.42);border-radius:20px;padding:1.15rem;box-shadow:0 12px 32px rgba(2,6,23,0.55);display:flex;flex-direction:column;gap:0.95rem;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span style="font-weight:900;font-size:1.06rem;color:#ffffff;letter-spacing:-0.01em;">Tu Perfil</span>
              <button type="button" onclick="window.InstitutionalExamView.setTab('profile')" style="padding:0.3rem 0.85rem;border-radius:999px;border:1px solid rgba(167,139,250,0.48);background:linear-gradient(135deg,rgba(124,58,237,0.45),rgba(79,70,229,0.5));color:#e0e7ff;font-size:0.74rem;font-weight:750;cursor:pointer;display:inline-flex;align-items:center;gap:0.3rem;">✏️ Editar</button>
            </div>
            <div style="display:flex;align-items:center;gap:0.85rem;">
              <div style="width:66px;height:66px;border-radius:50%;overflow:hidden;border:2.5px solid rgba(56,189,248,0.7);box-shadow:0 0 16px rgba(56,189,248,0.32);flex-shrink:0;display:flex;align-items:center;justify-content:center;background:#1e293b;">
                <div style="transform:scale(1.65);display:flex;align-items:center;justify-content:center;">${avatarHtml}</div>
              </div>
              <div style="min-width:0;">
                <div style="font-weight:900;font-size:1rem;color:#ffffff;line-height:1.25;">${this.esc(u?.name || 'Estudiante')}</div>
                <div style="font-size:0.78rem;color:#94a3b8;font-weight:600;margin-top:3px;">Estudiante</div>
              </div>
            </div>
            <div style="background:rgba(30,27,75,0.78);border:1px solid rgba(139,92,246,0.34);border-radius:999px;padding:0.48rem 0.85rem;font-size:0.74rem;color:#e0f2fe;font-weight:700;display:flex;align-items:center;justify-content:center;gap:0.4rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Classical%20building/3D/classical_building_3d.png" alt="" width="16" height="16" style="object-fit:contain;flex-shrink:0;" />
              <span style="overflow:hidden;text-overflow:ellipsis;">${this.esc(activeInst?.name || matchedSubj?.name || 'Estudiante MENTIX')}</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;padding:0.2rem 0;">
              <div style="display:flex;flex-direction:column;align-items:center;gap:3px;border-right:1px solid rgba(148,163,184,0.16);padding:0.2rem 0.25rem;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Star/3D/star_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
                <div style="font-size:1.05rem;font-weight:900;color:#ffffff;margin-top:2px;">${jvPoints}</div>
                <div style="font-size:0.7rem;color:#94a3b8;font-weight:600;">Puntos</div>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;gap:3px;border-right:1px solid rgba(148,163,184,0.16);padding:0.2rem 0.25rem;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
                <div style="font-size:1.05rem;font-weight:900;color:#ffffff;margin-top:2px;">${jvCerts}</div>
                <div style="font-size:0.7rem;color:#94a3b8;font-weight:600;">Logros</div>
              </div>
              <div style="display:flex;flex-direction:column;align-items:center;gap:3px;padding:0.2rem 0.25rem;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bar%20chart/3D/bar_chart_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
                <div style="font-size:1.05rem;font-weight:900;color:#ffffff;margin-top:2px;">${jvRank}</div>
                <div style="font-size:0.7rem;color:#94a3b8;font-weight:600;">Ranking</div>
              </div>
            </div>
            <div style="position:relative;overflow:hidden;background:linear-gradient(125deg,#5b21b6 0%,#4338ca 48%,#0284c7 84%,#22d3ee 100%);border:1px solid rgba(167,139,250,0.48);border-radius:16px;padding:1.05rem 1.05rem;color:#ffffff;display:flex;align-items:center;gap:0.75rem;box-shadow:0 8px 24px rgba(56,189,248,0.28);">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Rocket/3D/rocket_3d.png" alt="" width="40" height="40" style="object-fit:contain;flex-shrink:0;filter:drop-shadow(0 4px 10px rgba(0,0,0,0.35));position:relative;z-index:2;" />
              <div style="font-weight:850;font-size:0.9rem;line-height:1.3;position:relative;z-index:2;max-width:135px;">¡Tú puedes llegar más lejos!</div>
              <svg viewBox="0 0 90 54" width="84" height="50" style="position:absolute;right:-4px;bottom:-4px;opacity:0.65;pointer-events:none;z-index:1;">
                <path d="M6 48 L30 28 L46 36 L78 8 M62 8 L78 8 L78 24" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
          </div>

          <div style="background:linear-gradient(180deg,#151538 0%,#0f1029 100%);border:1.5px solid rgba(139,92,246,0.34);border-radius:18px;padding:1.05rem 1.1rem;box-shadow:0 10px 26px rgba(2,6,23,0.48);">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.85rem;">
              <div style="font-weight:900;font-size:0.96rem;color:#ffffff;">Actividad Reciente</div>
              <button type="button" onclick="window.InstitutionalExamView.setTab('history')" style="background:none;border:none;color:#38bdf8;font-size:0.76rem;font-weight:750;cursor:pointer;padding:0;">Ver todas →</button>
            </div>
            ${jvHist.length === 0 ? `
              <div style="padding:0.75rem 0.6rem;border-radius:12px;background:rgba(30,41,59,0.42);border:1px dashed rgba(139,92,246,0.28);font-size:0.78rem;color:#94a3b8;line-height:1.45;text-align:center;">
                Presenta una evaluación para registrar tu avance aquí.
              </div>
            ` : jvHist.slice(0, 3).map(h => `
              <div style="padding:0.55rem 0;border-bottom:1px solid rgba(148,163,184,0.12);font-size:0.78rem;display:flex;align-items:center;gap:0.65rem;">
                <span style="width:28px;height:28px;border-radius:50%;background:rgba(16,185,129,0.2);border:1px solid rgba(52,211,153,0.4);color:#34d399;display:inline-flex;align-items:center;justify-content:center;font-size:0.8rem;font-weight:900;flex-shrink:0;">✓</span>
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:800;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Examen completado</div>
                  <div style="color:#38bdf8;font-weight:700;font-size:0.72rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this.esc(h.title || 'Evaluación')}</div>
                </div>
                <span style="font-size:0.7rem;color:#94a3b8;font-weight:700;white-space:nowrap;">${h.pct || 0}%</span>
              </div>
            `).join('')}
          </div>

          <div style="position:relative;overflow:hidden;min-height:126px;background:radial-gradient(circle at 22% 55%,rgba(168,85,247,0.52),transparent 58%),linear-gradient(125deg,#0b0e2e 0%,#1e1554 52%,#4c1d95 85%,#6d28d9 100%);border:1.5px solid rgba(139,92,246,0.48);border-radius:18px;padding:1.1rem 1.15rem;display:flex;align-items:center;gap:0.95rem;box-shadow:0 12px 30px rgba(2,6,23,0.55);">
            <div style="position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="" width="64" height="64" style="object-fit:contain;filter:drop-shadow(0 0 18px rgba(251,191,36,0.7));position:relative;z-index:2;" />
              <div style="width:54px;height:10px;border-radius:50%;background:radial-gradient(ellipse at center,rgba(168,85,247,0.85) 0%,rgba(56,189,248,0.25) 65%,transparent 100%);margin-top:-4px;z-index:1;"></div>
            </div>
            <div style="font-size:0.95rem;font-weight:900;color:#ffffff;line-height:1.32;text-shadow:0 2px 10px rgba(0,0,0,0.65);position:relative;z-index:2;">Grandes logros comienzan con un solo examen</div>
          </div>
        </aside>
        ` : ''}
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
      <style>
        html, body, .ieval-shell, .ieval-juvenil-shell, .ieval-main, #view-game { background: #f4f6fb !important; background-image: none !important; color: #0f172a !important; font-family: 'Inter', system-ui, -apple-system, sans-serif !important; -webkit-font-smoothing: antialiased !important; text-rendering: optimizeLegibility !important; }
        .ieval-shell, .ieval-juvenil-shell, .ieval-main { max-width: none !important; width: 100% !important; padding: 1rem 2rem !important; box-sizing: border-box !important; }
        .ieval-grid, .ieval-juvenil-shell .ieval-grid { grid-template-columns: 1fr 370px !important; gap: 2rem !important; max-width: none !important; width: 100% !important; margin: 0 auto !important; }
        .ieval-card, .ieval-juvenil-shell .ieval-card { background: #ffffff !important; border: 1.5px solid #e2e8f0 !important; color: #0f172a !important; padding: 2.6rem 3rem !important; box-shadow: 0 8px 26px rgba(15,23,42,0.06) !important; border-radius: 22px !important; }
        .ieval-card h3, .ieval-juvenil-shell .ieval-card h3 { color: #0f172a !important; font-size: 1.65rem !important; font-weight: 850 !important; line-height: 1.42 !important; }
        .ieval-card p, .ieval-juvenil-shell .ieval-card p { color: #334155 !important; font-size: 1.12rem !important; }
        .ieval-option, .ieval-juvenil-shell .ieval-option { background: #f8fafc !important; color: #0f172a !important; border: 1.5px solid #cbd5e1 !important; padding: 1.4rem 1.7rem !important; font-size: 1.2rem !important; font-weight: 600 !important; border-radius: 16px !important; }
        .ieval-option strong, .ieval-juvenil-shell .ieval-option strong { color: #1e1b4b !important; }
        .ieval-option span, .ieval-juvenil-shell .ieval-option span { color: #0f172a !important; }
        .ieval-option:hover, .ieval-juvenil-shell .ieval-option:hover { background: #eef2ff !important; border-color: #6366f1 !important; }
        .ieval-option.is-selected, .ieval-juvenil-shell .ieval-option.is-selected { background: #eef2ff !important; border-color: #4f46e5 !important; color: #1e1b4b !important; box-shadow: 0 0 0 3px rgba(79,70,229,0.14) !important; }
        .ieval-option.is-selected span, .ieval-juvenil-shell .ieval-option.is-selected span { color: #1e1b4b !important; }
        .ieval-qnum, .ieval-juvenil-shell .ieval-qnum { background: #f8fafc !important; color: #0f172a !important; border: 1.5px solid #cbd5e1 !important; font-weight: 800 !important; min-height: 48px !important; font-size: 1.05rem !important; }
        .ieval-qnum.is-current, .ieval-juvenil-shell .ieval-qnum.is-current { border-color: #4f46e5 !important; background: #eef2ff !important; color: #4338ca !important; }
        .ieval-qnum.is-answered, .ieval-juvenil-shell .ieval-qnum.is-answered { background: #10b981 !important; border-color: #059669 !important; color: #ffffff !important; }
        .ieval-btn-next, .ieval-btn-finish { color: #ffffff !important; font-weight: 800 !important; padding: 1rem 2.1rem !important; font-size: 1.1rem !important; }
        .ieval-btn-prev { color: #0f172a !important; font-weight: 700 !important; background: #f1f5f9 !important; border: 1.5px solid #cbd5e1 !important; padding: 1rem 1.85rem !important; font-size: 1.06rem !important; }
        .ieval-btn-prev:disabled { color: #94a3b8 !important; background: #f8fafc !important; }
      </style>
      <div class="ieval-grid">
        <section class="ieval-card" style="background:#ffffff !important;border:1.5px solid #e2e8f0 !important;color:#0f172a !important;box-shadow:0 8px 26px rgba(15,23,42,0.06) !important;">
          ${!q ? '' : `
            <!-- Enunciado de la Pregunta -->
            <div style="display:flex; align-items:flex-start; gap:1rem; margin-bottom:1.65rem;">
              <div style="width:44px; height:44px; border-radius:50%; background:#ede9fe; color:#4f46e5 !important; font-weight:950; font-size:1.15rem; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                ${this.currentIndex + 1}
              </div>
              <div style="flex:1; min-width:0;">
                <h3 style="margin:0; font-size:1.65rem !important; font-weight:850 !important; color:#0f172a !important; -webkit-text-fill-color:#0f172a !important; line-height:1.42 !important;">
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
          <!-- Tiempo Restante (Flip-Clock 3D Premium Aprobado) -->
          <div style="padding:2px; border-radius:24px; background:linear-gradient(135deg,#a78bfa 0%,#818cf8 45%,#38bdf8 100%); box-shadow:0 14px 34px rgba(79,70,229,0.12);">
            <div class="ieval-card" style="padding:1.35rem 1.4rem !important; background:#ffffff !important; border:none !important; color:#0f172a !important; display:flex; flex-direction:column; gap:1.1rem; position:relative; box-shadow:none !important; border-radius:22px !important;">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:0.65rem;">
                <div style="display:flex; align-items:center; gap:0.55rem; min-width:0;">
                  <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Stopwatch/3D/stopwatch_3d.png" alt="" width="28" height="28" style="object-fit:contain; flex-shrink:0;" />
                  <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                    <span style="font-size:0.78rem; font-weight:950; color:#0f172a !important; text-transform:uppercase; letter-spacing:0.05em; line-height:1.1; white-space:nowrap;">Tiempo restante</span>
                    <span style="display:inline-flex; align-items:center; gap:0.3rem; width:fit-content; padding:0.14rem 0.5rem; border-radius:999px; background:${this.isPaused ? '#fef3c7' : '#dcfce7'}; font-size:0.62rem; font-weight:900; color:${this.isPaused ? '#92400e' : '#047857'} !important; text-transform:uppercase; letter-spacing:0.04em; white-space:nowrap;">
                      <span style="width:6px; height:6px; border-radius:50%; background:${this.isPaused ? '#f59e0b' : '#10b981'}; display:inline-block;"></span>
                      ${this.isPaused ? 'En pausa' : 'En vivo'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onclick="window.InstitutionalExamView.togglePause()"
                  title="${this.isPaused ? 'Reanudar' : 'Pausar'}"
                  style="padding:0.42rem 0.9rem; border-radius:999px; border:1.5px solid #e2e8f0; background:#f8fafc; color:#0f172a; font-weight:800; cursor:pointer; font-size:0.76rem; white-space:nowrap; flex-shrink:0; transition:all 0.15s ease;"
                >
                  ${this.isPaused ? '▶ Seguir' : '⏸ Pausar'}
                </button>
              </div>
              ${(() => {
                const mm = String(Math.floor(this.secondsLeft / 60)).padStart(2, '0');
                const ss = String(this.secondsLeft % 60).padStart(2, '0');
                const pct = this.totalSeconds > 0 ? Math.max(0, Math.min(100, Math.round((this.secondsLeft / this.totalSeconds) * 100))) : 100;
                const statusLabel = this.isPaused ? 'En pausa' : (pct <= 20 ? 'Últimos minutos' : 'Tiempo activo');
                const statusColor = this.isPaused ? '#d97706' : (pct <= 20 ? '#dc2626' : '#059669');
                return `
                  <div id="inst-eval-timer-text" style="display:none;">${this.formatTime(this.secondsLeft)}</div>
                  <div style="display:flex; align-items:center; justify-content:center; gap:0.65rem;">
                    <div style="position:relative; flex:1; height:112px; border-radius:18px; background:linear-gradient(160deg,#4338ca 0%,#6366f1 42%,#9333ea 100%); border:1.5px solid rgba(196,181,253,0.45); display:flex; flex-direction:column; align-items:center; justify-content:center; box-shadow:0 12px 24px rgba(99,102,241,0.34), inset 0 2px 3px rgba(255,255,255,0.35); overflow:hidden;">
                      <span style="position:absolute; left:0; right:0; top:0; height:48%; background:linear-gradient(180deg,rgba(255,255,255,0.22) 0%,rgba(255,255,255,0.04) 100%); pointer-events:none;"></span>
                      <span style="position:absolute; left:0; right:0; top:50%; height:1.5px; background:rgba(15,23,42,0.2); pointer-events:none;"></span>
                      <span style="position:absolute; left:-3px; top:calc(50% - 7px); width:7px; height:14px; border-radius:4px; background:rgba(30,27,75,0.35);"></span>
                      <span style="position:absolute; right:-3px; top:calc(50% - 7px); width:7px; height:14px; border-radius:4px; background:rgba(30,27,75,0.35);"></span>
                      <span id="inst-eval-timer-min" style="font-size:3.1rem; font-weight:950; color:#ffffff !important; line-height:0.95; letter-spacing:-0.03em; font-variant-numeric:tabular-nums; position:relative; z-index:2; text-shadow:0 3px 10px rgba(0,0,0,0.22);">${mm}</span>
                      <span style="font-size:0.68rem; font-weight:850; color:rgba(255,255,255,0.88) !important; text-transform:uppercase; letter-spacing:0.14em; margin-top:4px; position:relative; z-index:2;">Min</span>
                    </div>
                    <div style="display:flex; flex-direction:column; gap:12px; align-items:center; justify-content:center;">
                      <span style="width:9px; height:9px; border-radius:50%; background:linear-gradient(135deg,#6366f1,#38bdf8); box-shadow:0 0 8px rgba(99,102,241,0.45);"></span>
                      <span style="width:9px; height:9px; border-radius:50%; background:linear-gradient(135deg,#6366f1,#38bdf8); box-shadow:0 0 8px rgba(56,189,248,0.45);"></span>
                    </div>
                    <div style="position:relative; flex:1; height:112px; border-radius:18px; background:linear-gradient(160deg,#0369a1 0%,#0284c7 45%,#06b6d4 100%); border:1.5px solid rgba(186,230,253,0.45); display:flex; flex-direction:column; align-items:center; justify-content:center; box-shadow:0 12px 24px rgba(2,132,199,0.34), inset 0 2px 3px rgba(255,255,255,0.35); overflow:hidden;">
                      <span style="position:absolute; left:0; right:0; top:0; height:48%; background:linear-gradient(180deg,rgba(255,255,255,0.22) 0%,rgba(255,255,255,0.04) 100%); pointer-events:none;"></span>
                      <span style="position:absolute; left:0; right:0; top:50%; height:1.5px; background:rgba(15,23,42,0.2); pointer-events:none;"></span>
                      <span style="position:absolute; left:-3px; top:calc(50% - 7px); width:7px; height:14px; border-radius:4px; background:rgba(12,74,110,0.35);"></span>
                      <span style="position:absolute; right:-3px; top:calc(50% - 7px); width:7px; height:14px; border-radius:4px; background:rgba(12,74,110,0.35);"></span>
                      <span id="inst-eval-timer-sec" style="font-size:3.1rem; font-weight:950; color:#ffffff !important; line-height:0.95; letter-spacing:-0.03em; font-variant-numeric:tabular-nums; position:relative; z-index:2; text-shadow:0 3px 10px rgba(0,0,0,0.22);">${ss}</span>
                      <span style="font-size:0.68rem; font-weight:850; color:rgba(255,255,255,0.88) !important; text-transform:uppercase; letter-spacing:0.14em; margin-top:4px; position:relative; z-index:2;">Seg</span>
                    </div>
                  </div>
                  <div style="display:flex; flex-direction:column; gap:0.5rem;">
                    <div style="position:relative; width:100%; height:9px; border-radius:999px; background:#eef2ff;">
                      <div id="inst-eval-timer-bar" style="width:${pct}%; height:100%; background:linear-gradient(90deg,#7c3aed 0%,#2563eb 52%,#06b6d4 100%); border-radius:999px; transition:width 0.5s linear;"></div>
                      <span id="inst-eval-timer-dot" style="position:absolute; top:50%; left:calc(${Math.max(2, Math.min(97, pct))}% - 8px); transform:translateY(-50%); width:16px; height:16px; border-radius:50%; background:#06b6d4; border:3px solid #ffffff; box-shadow:0 0 10px rgba(6,182,212,0.75); transition:left 0.5s linear;"></span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.74rem; font-weight:750;">
                      <span id="inst-eval-timer-pct" style="color:#64748b !important;">${pct}% restante</span>
                      <span style="display:inline-flex; align-items:center; gap:0.32rem; color:${statusColor} !important;">
                        <span style="width:7px; height:7px; border-radius:50%; background:${statusColor}; display:inline-block;"></span>
                        ${statusLabel}
                      </span>
                    </div>
                  </div>
                `;
              })()}
            </div>
          </div>

          <!-- Progreso General -->
          <div class="ieval-card" style="padding:1.15rem 1.25rem;background:#ffffff !important;border:1.5px solid #e2e8f0 !important;color:#0f172a !important;box-shadow:0 8px 26px rgba(15,23,42,0.06) !important;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.6rem;">
              <span style="font-size:0.88rem; font-weight:900; color:#0f172a !important;">Progreso general</span>
              <span style="font-size:0.78rem; font-weight:800; color:#475569 !important;">${answeredCount} de ${total} preguntas</span>
            </div>
            <div style="width:100%; height:9px; border-radius:999px; background:#e2e8f0; overflow:hidden;">
              <div style="width:${answeredPct}%; height:100%; background:linear-gradient(90deg,#10b981,#34d399); border-radius:999px; transition:width 0.25s ease;"></div>
            </div>
          </div>

          <!-- Navegación de Preguntas -->
          <div class="ieval-card" style="padding:1.15rem 1.25rem;background:#ffffff !important;border:1.5px solid #e2e8f0 !important;color:#0f172a !important;box-shadow:0 8px 26px rgba(15,23,42,0.06) !important;">
            <div style="font-size:0.9rem; font-weight:900; color:#0f172a !important; margin-bottom:0.85rem;">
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

  selectResultsSubject(key) {
    this.selectedResultsSubjectKey = String(key || '');
    this._resultsMoreOpen = false;
    this.render();
  },

  toggleResultsMoreMenu(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    const menu = document.getElementById('ires-more-subjects-menu');
    if (!menu) return;
    const isOpen = menu.style.display === 'block';
    menu.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) {
      const closeHandler = (e) => {
        const m = document.getElementById('ires-more-subjects-menu');
        if (m && !m.contains(e.target)) {
          m.style.display = 'none';
          document.removeEventListener('click', closeHandler);
        }
      };
      setTimeout(() => document.addEventListener('click', closeHandler), 0);
    }
  },

  renderResultsTab(examTitle) {
    const u = window.appState?.currentUser || { name: 'Estudiante' };
    const rawHist = this.getHistory();
    const rawInProg = this.getAllInProgress();
    const rawAssigned = Array.isArray(this.availableExams) ? this.availableExams : [];

    // Construir catálogo único de asignaturas del estudiante (desde asignaciones + historial)
    const normSubj = (s) => String(s || '').trim().toLowerCase();
    const subjMap = new Map();
    const registerSubj = (id, name) => {
      const cleanName = String(name || '').trim();
      if (!cleanName || cleanName.toLowerCase() === 'general' || cleanName.toLowerCase() === 'evaluación institucional') return;
      const key = normSubj(cleanName);
      if (!subjMap.has(key)) {
        subjMap.set(key, { key, id: id ? String(id) : '', name: cleanName });
      } else if (id && !subjMap.get(key).id) {
        subjMap.get(key).id = String(id);
      }
    };
    const subjExamIdsMap = new Map();
    rawAssigned.forEach(ex => {
      if (!ex) return;
      const sName = ex._subjectName || ex.subjectName || ex._groupName || ex.groupName;
      registerSubj(ex._subjectId || ex.subjectId, sName);
      const k = normSubj(sName);
      if (k && ex.id) {
        if (!subjExamIdsMap.has(k)) subjExamIdsMap.set(k, new Set());
        subjExamIdsMap.get(k).add(String(ex.id));
      }
    });
    rawHist.forEach(h => {
      if (!h) return;
      registerSubj(h.subjectId, h.subjectName || h.groupName);
    });
    const subjectsList = Array.from(subjMap.values());

    const matchesSubject = (item, subj) => {
      if (!subj || !item) return true;
      const itemId = String(item._subjectId || item.subjectId || '').trim();
      const itemName = normSubj(item._subjectName || item.subjectName || item._groupName || item.groupName || '');
      if (subj.id && itemId) return itemId === subj.id;
      const isGenericName = !itemName || itemName === 'general' || itemName === 'evaluación institucional' || itemName === 'evaluacion institucional';
      if (!isGenericName) return itemName === subj.key;
      // Si el intento histórico no tenía asignatura etiquetada, asociarlo por examId a la asignatura que contiene ese examen
      const exId = String(item.examId || item.id || '').trim();
      const assignedSet = subjExamIdsMap.get(subj.key);
      if (exId && assignedSet && assignedSet.has(exId)) return true;
      return false;
    };

    // Seleccionar asignatura activa por defecto (priorizando la primera con resultados si aún no eligió una)
    let activeSubj = null;
    if (subjectsList.length > 0) {
      activeSubj = subjectsList.find(s => s.key === this.selectedResultsSubjectKey)
        || subjectsList.find(s => rawHist.some(h => matchesSubject(h, s)))
        || subjectsList[0];
      this.selectedResultsSubjectKey = activeSubj.key;
    }

    const hist = activeSubj ? rawHist.filter(h => matchesSubject(h, activeSubj)) : rawHist;
    const inProg = activeSubj ? rawInProg.filter(ip => matchesSubject(ip, activeSubj)) : rawInProg;
    const allResults = hist.slice();
    const toGrade10 = (pct) => (Math.round((Number(pct || 0) / 10) * 10) / 10).toFixed(1);

    // Barra selector de asignaturas estilo Google con botón desplegable "Más ⌄"
    const esc = (s) => this.esc(s);
    const maxVisibleTabs = 3;
    const visibleSubjs = subjectsList.slice(0, maxVisibleTabs);
    const extraSubjs = subjectsList.slice(maxVisibleTabs);
    // Si la asignatura activa está en "extra", incluirla en las visibles para verla resaltada
    if (activeSubj && extraSubjs.some(s => s.key === activeSubj.key)) {
      visibleSubjs[maxVisibleTabs - 1] = activeSubj;
    }
    const countForSubj = (s) => rawHist.filter(h => matchesSubject(h, s)).length;
    const isMature = !!this._isMatureRender;
    const subjectSelectorHtml = subjectsList.length === 0 ? '' : `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;background:#ffffff;border:1px solid ${isMature ? '#dbe3ee' : '#e2e8f0'};border-radius:${isMature ? '12px' : '16px'};padding:0.75rem 1.05rem;box-shadow:0 2px 10px rgba(15,23,42,0.04);margin-bottom:${isMature ? '0' : '16px'};">
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          <span style="font-size:0.74rem;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;margin-right:0.25rem;">Asignatura:</span>
          ${visibleSubjs.map(s => {
            const isAct = activeSubj && s.key === activeSubj.key;
            const actBg = isMature ? '#1e3a5f' : '#0f172a';
            const cnt = countForSubj(s);
            return `
              <button type="button" onclick="window.InstitutionalExamView.selectResultsSubject('${esc(s.key)}')" style="display:inline-flex;align-items:center;gap:0.45rem;padding:0.46rem 0.95rem;border-radius:10px;border:1px solid ${isAct ? actBg : '#e2e8f0'};background:${isAct ? actBg : '#f8fafc'};color:${isAct ? '#ffffff' : '#0f172a'};font-size:0.84rem;font-weight:${isAct ? '800' : '650'};cursor:pointer;transition:all 0.15s ease;">
                <span>${esc(s.name)}</span>
                <span style="padding:0.08rem 0.44rem;border-radius:999px;font-size:0.7rem;font-weight:800;background:${isAct ? 'rgba(255,255,255,0.2)' : '#e2e8f0'};color:${isAct ? '#ffffff' : '#475569'};">${cnt}</span>
              </button>`;
          }).join('')}

          <div style="position:relative;display:inline-block;">
            <button type="button" onclick="window.InstitutionalExamView.toggleResultsMoreMenu(event)" style="display:inline-flex;align-items:center;gap:0.38rem;padding:0.46rem 0.9rem;border-radius:10px;border:1px solid #e2e8f0;background:#f1f5f9;color:#0f172a;font-size:0.84rem;font-weight:700;cursor:pointer;transition:background 0.15s ease;">
              <span>Más</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
            <div id="ires-more-subjects-menu" style="display:none;position:absolute;top:calc(100% + 6px);left:0;min-width:230px;max-height:280px;overflow-y:auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;box-shadow:0 14px 34px rgba(15,23,42,0.16);padding:0.38rem;z-index:80;">
              <div style="padding:0.35rem 0.65rem;font-size:0.68rem;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;">Todas tus asignaturas (${subjectsList.length})</div>
              ${subjectsList.map(s => {
                const isAct = activeSubj && s.key === activeSubj.key;
                const cnt = countForSubj(s);
                return `
                  <button type="button" onclick="window.InstitutionalExamView.selectResultsSubject('${esc(s.key)}')" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:0.6rem;padding:0.52rem 0.7rem;border-radius:8px;border:none;background:${isAct ? '#eff6ff' : 'transparent'};color:${isAct ? '#1d4ed8' : '#0f172a'};font-size:0.84rem;font-weight:${isAct ? '800' : '600'};text-align:left;cursor:pointer;">
                    <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${isAct ? '✓ ' : ''}${esc(s.name)}</span>
                    <span style="font-size:0.72rem;font-weight:750;color:#64748b;background:#f1f5f9;padding:0.1rem 0.45rem;border-radius:999px;">${cnt}</span>
                  </button>`;
              }).join('')}
            </div>
          </div>
        </div>
        ${activeSubj ? `<div style="font-size:0.78rem;font-weight:700;color:#475569;">Mostrando resultados de <strong style="color:#0f172a;">${esc(activeSubj.name)}</strong></div>` : ''}
      </div>
    `;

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

    if (this._isMatureRender) {
      const chrono = allResults.slice().reverse().slice(-8);
      const grade5 = ((avgPct / 100) * 5).toFixed(1);
      const chartW = 560, chartH = 232, padL = 42, padR = 24, padT = 22, padB = 34;
      const plotW = chartW - padL - padR;
      const plotH = chartH - padT - padB;
      const barStep = chrono.length > 0 ? (plotW / chrono.length) : plotW;
      const barW = Math.min(44, Math.max(18, barStep * 0.48));
      const pts = chrono.map((h, i) => {
        const cx = padL + barStep * i + barStep / 2;
        const p = Math.min(100, Math.max(0, Number(h.pct || 0)));
        const y = padT + plotH - (p / 100) * plotH;
        const bh = Math.max(4, (p / 100) * plotH);
        return { cx, y, bh, p, label: `Eval ${i + 1}`, title: h.examTitle || 'Evaluación' };
      });
      const goalY = padT + plotH - (Math.min(100, Math.max(0, goalPct)) / 100) * plotH;
      const splinePath = pts.length > 1
        ? pts.reduce((acc, pt, i) => {
            if (i === 0) return `M${pt.cx.toFixed(1)},${pt.y.toFixed(1)}`;
            const prev = pts[i - 1];
            const mx = ((prev.cx + pt.cx) / 2).toFixed(1);
            return `${acc} C${mx},${prev.y.toFixed(1)} ${mx},${pt.y.toFixed(1)} ${pt.cx.toFixed(1)},${pt.y.toFixed(1)}`;
          }, '')
        : '';
      // 240-degree executive arc gauge (radius 56, center 80,82)
      const gR = 56, gCx = 80, gCy = 82;
      const arcSpan = 240;
      const startDeg = 150;
      const polar = (deg, r = gR) => {
        const rad = (deg * Math.PI) / 180;
        return [gCx + r * Math.cos(rad), gCy + r * Math.sin(rad)];
      };
      const arcPath = (pctVal) => {
        const clamped = Math.min(100, Math.max(0.5, pctVal));
        const endDeg = startDeg + (clamped / 100) * arcSpan;
        const [x1, y1] = polar(startDeg);
        const [x2, y2] = polar(endDeg);
        const large = ((clamped / 100) * arcSpan) > 180 ? 1 : 0;
        return `M${x1.toFixed(1)},${y1.toFixed(1)} A${gR},${gR} 0 ${large} 1 ${x2.toFixed(1)},${y2.toFixed(1)}`;
      };
      const gaugeTicks = [0, 20, 40, 60, 80, 100].map(v => {
        const d = startDeg + (v / 100) * arcSpan;
        const [ix, iy] = polar(d, gR - 10);
        const [ox, oy] = polar(d, gR - 5);
        return `<line x1="${ix.toFixed(1)}" y1="${iy.toFixed(1)}" x2="${ox.toFixed(1)}" y2="${oy.toFixed(1)}" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/>`;
      }).join('');
      return `
        <div style="display:flex;flex-direction:column;gap:1.15rem;">
          ${subjectSelectorHtml}
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:1rem;">
            <div style="background:#ffffff;border:1px solid #dbe3ee;border-top:3px solid #1e3a5f;border-radius:12px;padding:1.15rem 1.25rem;box-shadow:0 2px 8px rgba(30,58,95,0.04);">
              <div style="font-size:0.7rem;font-weight:750;color:#64748b;text-transform:uppercase;letter-spacing:0.07em;">Promedio General</div>
              <div style="font-size:1.75rem;font-weight:900;color:#0f172a;margin-top:4px;line-height:1.1;">${grade5} <span style="font-size:0.88rem;color:#64748b;font-weight:600;">/ 5.0</span></div>
              <div style="font-size:0.76rem;color:#475569;margin-top:4px;">Equivalente a ${avgPct}%</div>
            </div>
            <div style="background:#ffffff;border:1px solid #dbe3ee;border-top:3px solid #2563eb;border-radius:12px;padding:1.15rem 1.25rem;box-shadow:0 2px 8px rgba(30,58,95,0.04);">
              <div style="font-size:0.7rem;font-weight:750;color:#64748b;text-transform:uppercase;letter-spacing:0.07em;">Evaluaciones</div>
              <div style="font-size:1.75rem;font-weight:900;color:#0f172a;margin-top:4px;line-height:1.1;">${totalExams}</div>
              <div style="font-size:0.76rem;color:#475569;margin-top:4px;">${inProg.length} en curso</div>
            </div>
            <div style="background:#ffffff;border:1px solid #dbe3ee;border-top:3px solid #0d9488;border-radius:12px;padding:1.15rem 1.25rem;box-shadow:0 2px 8px rgba(30,58,95,0.04);">
              <div style="font-size:0.7rem;font-weight:750;color:#64748b;text-transform:uppercase;letter-spacing:0.07em;">Precisión Global</div>
              <div style="font-size:1.75rem;font-weight:900;color:#0f172a;margin-top:4px;line-height:1.1;">${corPct}%</div>
              <div style="font-size:0.76rem;color:#475569;margin-top:4px;">${totalCorrect} de ${totalQuestions} ítems</div>
            </div>
            <div style="background:#ffffff;border:1px solid #dbe3ee;border-top:3px solid #334155;border-radius:12px;padding:1.15rem 1.25rem;box-shadow:0 2px 8px rgba(30,58,95,0.04);">
              <div style="font-size:0.7rem;font-weight:750;color:#64748b;text-transform:uppercase;letter-spacing:0.07em;">Mejor Resultado</div>
              <div style="font-size:1.75rem;font-weight:900;color:#0f172a;margin-top:4px;line-height:1.1;">${bestPct}%</div>
              <div style="font-size:0.76rem;color:#475569;margin-top:4px;">Meta institucional: ${goalPct}%</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:minmax(0,1.65fr) minmax(270px,1fr);gap:1.15rem;">
            <div style="background:#ffffff;border:1px solid #dbe3ee;border-radius:14px;padding:1.35rem 1.5rem;box-shadow:0 4px 16px rgba(30,58,95,0.06);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;margin-bottom:0.9rem;">
                <div>
                  <div style="font-size:1.02rem;font-weight:850;color:#0f172a;letter-spacing:-0.015em;">Trayectoria Académica · Barras & Tendencia</div>
                  <div style="font-size:0.76rem;color:#64748b;">Comparativa por evaluación frente a la meta institucional (${goalPct}%)</div>
                </div>
                <div style="display:flex;align-items:center;gap:0.65rem;font-size:0.7rem;font-weight:750;color:#475569;">
                  <span style="display:inline-flex;align-items:center;gap:0.3rem;"><span style="width:9px;height:9px;border-radius:2px;background:#2563eb;display:inline-block;"></span>Nota</span>
                  <span style="display:inline-flex;align-items:center;gap:0.3rem;"><span style="width:12px;height:2.5px;background:#0d9488;display:inline-block;border-radius:2px;"></span>Tendencia</span>
                  <span style="display:inline-flex;align-items:center;gap:0.3rem;"><span style="width:12px;height:0;border-top:2px dashed #f59e0b;display:inline-block;"></span>Meta</span>
                </div>
              </div>
              ${pts.length === 0 ? `<div style="padding:3.2rem 1rem;text-align:center;color:#64748b;font-size:0.86rem;">Aún no hay evaluaciones finalizadas para graficar.</div>` : `
                <svg viewBox="0 0 ${chartW} ${chartH}" style="width:100%;height:auto;display:block;">
                  <defs>
                    <linearGradient id="matureBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#2563eb"/>
                      <stop offset="100%" stop-color="#1e3a5f"/>
                    </linearGradient>
                    <linearGradient id="matureBarLow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#94a3b8"/>
                      <stop offset="100%" stop-color="#64748b"/>
                    </linearGradient>
                  </defs>
                  ${[0, 25, 50, 75, 100].map(v => {
                    const gy = (padT + plotH - (v / 100) * plotH).toFixed(1);
                    return `
                      <line x1="${padL}" y1="${gy}" x2="${chartW - padR}" y2="${gy}" stroke="#edf2f7" stroke-width="1"/>
                      <text x="${padL - 8}" y="${Number(gy) + 4}" text-anchor="end" fill="#64748b" font-size="10.5" font-weight="650">${v}%</text>
                    `;
                  }).join('')}
                  <line x1="${padL}" y1="${goalY.toFixed(1)}" x2="${chartW - padR}" y2="${goalY.toFixed(1)}" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="5 4"/>
                  <rect x="${(chartW - padR - 64).toFixed(1)}" y="${(goalY - 11).toFixed(1)}" width="62" height="17" rx="4" fill="#fffbeb" stroke="#fcd34d" stroke-width="1"/>
                  <text x="${(chartW - padR - 33).toFixed(1)}" y="${(goalY + 1).toFixed(1)}" text-anchor="middle" fill="#b45309" font-size="9.5" font-weight="800">Meta ${goalPct}%</text>
                  ${pts.map(pt => `
                    <rect x="${(pt.cx - barW / 2).toFixed(1)}" y="${(padT + plotH - pt.bh).toFixed(1)}" width="${barW.toFixed(1)}" height="${pt.bh.toFixed(1)}" rx="7" fill="${pt.p >= 60 ? 'url(#matureBarGrad)' : 'url(#matureBarLow)'}" opacity="0.92"/>
                  `).join('')}
                  ${splinePath ? `<path d="${splinePath}" fill="none" stroke="#0d9488" stroke-width="2.8" stroke-linecap="round"/>` : ''}
                  ${pts.map(pt => `
                    <circle cx="${pt.cx.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.5" fill="#ffffff" stroke="#0d9488" stroke-width="2.5"/>
                    <rect x="${(pt.cx - 19).toFixed(1)}" y="${Math.max(2, pt.y - 24).toFixed(1)}" width="38" height="16" rx="5" fill="#0f172a"/>
                    <text x="${pt.cx.toFixed(1)}" y="${Math.max(13, pt.y - 13).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="800">${pt.p}%</text>
                    <text x="${pt.cx.toFixed(1)}" y="${chartH - 9}" text-anchor="middle" fill="#475569" font-size="10.5" font-weight="700">${pt.label}</text>
                  `).join('')}
                </svg>
              `}
            </div>

            <div style="background:linear-gradient(180deg,#ffffff 0%,#f8fafc 100%);border:1px solid #dbe3ee;border-radius:14px;padding:1.35rem 1.45rem;box-shadow:0 4px 16px rgba(30,58,95,0.06);display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div style="font-size:1.02rem;font-weight:850;color:#0f172a;letter-spacing:-0.015em;">Índice de Precisión</div>
                <div style="font-size:0.76rem;color:#64748b;">Medidor ejecutivo de dominio académico</div>
              </div>
              <div style="display:flex;align-items:center;justify-content:center;padding:0.4rem 0;">
                <svg width="164" height="148" viewBox="0 0 160 144">
                  <defs>
                    <linearGradient id="matureGaugeGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stop-color="#2563eb"/>
                      <stop offset="100%" stop-color="#0d9488"/>
                    </linearGradient>
                  </defs>
                  <path d="${arcPath(100)}" fill="none" stroke="#e2e8f0" stroke-width="11" stroke-linecap="round"/>
                  ${corPct > 0 ? `<path d="${arcPath(corPct)}" fill="none" stroke="url(#matureGaugeGrad)" stroke-width="11" stroke-linecap="round"/>` : ''}
                  ${gaugeTicks}
                  <text x="80" y="80" text-anchor="middle" fill="#0f172a" font-size="26" font-weight="900">${corPct}%</text>
                  <text x="80" y="97" text-anchor="middle" fill="#64748b" font-size="9.5" font-weight="800" letter-spacing="1.2">PRECISIÓN</text>
                  <rect x="48" y="109" width="64" height="20" rx="10" fill="#eef2ff" stroke="#c7d2fe"/>
                  <text x="80" y="122" text-anchor="middle" fill="#1e3a5f" font-size="10" font-weight="850">${grade5} / 5.0</text>
                </svg>
              </div>
              <div style="display:flex;flex-direction:column;gap:0.55rem;border-top:1px solid #e2e8f0;padding-top:0.8rem;">
                <div style="width:100%;height:9px;border-radius:999px;background:#e2e8f0;overflow:hidden;display:flex;">
                  <div style="width:${corPct}%;height:100%;background:linear-gradient(90deg,#1e3a5f,#0d9488);"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.78rem;">
                  <span style="color:#0f172a;font-weight:750;">Aciertos: <strong style="color:#0d9488;">${totalCorrect}</strong></span>
                  <span style="color:#64748b;font-weight:650;">Por reforzar: <strong style="color:#334155;">${totalErrors}</strong></span>
                </div>
              </div>
            </div>
          </div>

          <div style="background:#ffffff;border:1px solid #dbe3ee;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(15,23,42,0.04);">
            <div style="padding:1.05rem 1.4rem;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;">
              <div style="font-size:0.98rem;font-weight:800;color:#0f172a;">Registro Detallado por Evaluación</div>
              <span style="font-size:0.76rem;color:#64748b;font-weight:600;">${allResults.length} registros</span>
            </div>
            ${allResults.length === 0 ? `<div style="padding:2rem;text-align:center;color:#64748b;font-size:0.86rem;">Sin evaluaciones registradas todavía.</div>` : `
              <div style="overflow-x:auto;">
                <table style="width:100%;border-collapse:collapse;font-size:0.84rem;text-align:left;">
                  <thead>
                    <tr style="background:#f8fafc;border-bottom:1px solid #e2e8f0;color:#475569;font-size:0.72rem;text-transform:uppercase;letter-spacing:0.06em;">
                      <th style="padding:0.75rem 1.25rem;font-weight:750;">Evaluación</th>
                      <th style="padding:0.75rem 1rem;font-weight:750;">Asignatura</th>
                      <th style="padding:0.75rem 1rem;font-weight:750;">Aciertos</th>
                      <th style="padding:0.75rem 1rem;font-weight:750;min-width:150px;">Rendimiento</th>
                      <th style="padding:0.75rem 1.25rem;font-weight:750;text-align:right;">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${allResults.map(h => {
                      const p = Math.min(100, Math.max(0, Number(h.pct || 0)));
                      const st = p >= 80 ? ['Sobresaliente', '#0f766e', '#f0fdfa', '#99f6e4'] : (p >= 60 ? ['Aprobado', '#1d4ed8', '#eff6ff', '#bfdbfe'] : ['Por mejorar', '#b91c1c', '#fef2f2', '#fecaca']);
                      return `
                        <tr style="border-bottom:1px solid #f1f5f9;">
                          <td style="padding:0.85rem 1.25rem;font-weight:750;color:#0f172a;">${esc(h.examTitle || 'Evaluación')}</td>
                          <td style="padding:0.85rem 1rem;color:#475569;">${esc(h.groupName || 'General')}</td>
                          <td style="padding:0.85rem 1rem;color:#334155;font-weight:650;">${Number(h.correct || 0)} / ${Number(h.total || 0)}</td>
                          <td style="padding:0.85rem 1rem;">
                            <div style="display:flex;align-items:center;gap:0.6rem;">
                              <div style="flex:1;height:6px;border-radius:999px;background:#e2e8f0;overflow:hidden;">
                                <div style="width:${p}%;height:100%;background:${p >= 60 ? '#1e3a5f' : '#dc2626'};"></div>
                              </div>
                              <span style="font-weight:800;color:#0f172a;min-width:36px;">${p}%</span>
                            </div>
                          </td>
                          <td style="padding:0.85rem 1.25rem;text-align:right;">
                            <span style="padding:0.2rem 0.65rem;border-radius:6px;background:${st[2]};border:1px solid ${st[3]};color:${st[1]};font-size:0.72rem;font-weight:750;">${st[0]}</span>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;
    }

    const assignedExams = activeSubj ? rawAssigned.filter(ex => matchesSubject(ex, activeSubj)) : rawAssigned;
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

      ${subjectSelectorHtml}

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
            <div style="font-size:13px;display:flex;flex-direction:column;gap:8px;color:#0F172A !important;-webkit-text-fill-color:#0F172A !important;">
              <div style="color:#0F172A !important;-webkit-text-fill-color:#0F172A !important;"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#059669;margin-right:6px;"></span><strong style="color:#0F172A !important;-webkit-text-fill-color:#0F172A !important;">Correctas:</strong> ${totalCorrect} (${corPct}%)</div>
              <div style="color:#0F172A !important;-webkit-text-fill-color:#0F172A !important;"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#E11D48;margin-right:6px;"></span><strong style="color:#0F172A !important;-webkit-text-fill-color:#0F172A !important;">Incorrectas:</strong> ${totalErrors} (${errPct}%)</div>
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
              <h3 style="margin:0;font-size:19px;font-weight:800;color:#111827 !important;-webkit-text-fill-color:#111827 !important;">Calificaciones por Examen</h3>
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
              <h3 style="margin:0;font-size:19px;font-weight:800;color:#111827 !important;-webkit-text-fill-color:#111827 !important;">Próximas actividades</h3>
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
    const isMature = !!this._isMatureRender;
    const initialListHtml = this._cachedInvitationsHtml
      || `<div style="padding:2rem; text-align:center; color:${isMature ? '#64748b' : '#94a3b8'}; font-size:0.9rem;">Consultando invitaciones pendientes...</div>`;
    if (isMature) {
      return `
        <div style="width:100%; box-sizing:border-box; background:#ffffff; border:1px solid #dbe3ee; border-top:3px solid #1e3a5f; border-radius:16px; padding:1.55rem 1.75rem; color:#0f172a; box-shadow:0 4px 16px rgba(30,58,95,0.06);">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; padding-bottom:1.1rem; margin-bottom:1.3rem; border-bottom:1px solid #e2e8f0;">
            <div style="display:flex; align-items:center; gap:0.9rem;">
              <div style="width:46px; height:46px; border-radius:12px; background:#eff6ff; border:1px solid #bfdbfe; color:#1e3a5f; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              <div>
                <h2 style="margin:0; font-size:1.25rem; font-weight:850; color:#0f172a !important;">Invitaciones Académicas</h2>
                <p style="margin:3px 0 0; color:#475569; font-size:0.86rem;">Revisa y gestiona las invitaciones formales enviadas por tus docentes o institución.</p>
              </div>
            </div>
            <button type="button" onclick="window.InstitutionalExamView.loadPendingInvitations()" style="padding:0.46rem 1rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#1e3a5f; font-size:0.8rem; font-weight:750; cursor:pointer;">↻ Actualizar</button>
          </div>
          <div id="ieval-invitations-list">${initialListHtml}</div>
        </div>
      `;
    }
    return `
      <div style="width:100%; box-sizing:border-box; background:linear-gradient(160deg,#151738 0%,#0b0e24 100%); border:1.5px solid rgba(129,140,248,0.34); border-radius:20px; padding:1.5rem 1.7rem; color:#f8fafc; box-shadow:0 14px 36px rgba(2,6,23,0.48);">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; padding-bottom:1.1rem; margin-bottom:1.3rem; border-bottom:1px solid rgba(148,163,184,0.16);">
          <div style="display:flex; align-items:center; gap:0.9rem;">
            <div style="width:48px; height:48px; border-radius:14px; background:rgba(129,140,248,0.16); border:1px solid rgba(129,140,248,0.42); color:#a5b4fc; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </div>
            <div>
              <h2 style="margin:0; font-size:1.25rem; font-weight:900; color:#ffffff !important;">Invitaciones Académicas</h2>
              <p style="margin:3px 0 0; color:#94a3b8; font-size:0.86rem;">Revisa y gestiona las invitaciones formales enviadas por tus docentes o institución.</p>
            </div>
          </div>
          <button type="button" onclick="window.InstitutionalExamView.loadPendingInvitations()" style="padding:0.46rem 1rem; border-radius:999px; border:1px solid rgba(129,140,248,0.4); background:rgba(15,23,42,0.72); color:#c7d2fe; font-size:0.78rem; font-weight:750; cursor:pointer;">↻ Actualizar</button>
        </div>
        <div id="ieval-invitations-list">${initialListHtml}</div>
      </div>
    `;
  },

  async loadPendingInvitations() {
    const listEl = document.getElementById('ieval-invitations-list');
    if (!listEl) return;
    const isMature = !!this._isMatureRender;
    const emptyHtml = isMature ? `
      <div style="padding:2.6rem 1.5rem; text-align:center; border-radius:14px; background:#f8fafc; border:1.5px dashed #cbd5e1; display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
        <div style="width:60px; height:60px; border-radius:16px; background:#eff6ff; border:1px solid #bfdbfe; color:#1e3a5f; display:flex; align-items:center; justify-content:center;">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.9"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <div style="font-size:1.05rem; font-weight:850; color:#0f172a;">Sin invitaciones pendientes</div>
        <div style="font-size:0.84rem; color:#475569; max-width:380px; line-height:1.45;">Cuando un docente o administrador te invite a una nueva asignatura, aparecerá aquí para que puedas aceptarla o rechazarla.</div>
      </div>` : `
      <div style="padding:2.6rem 1.5rem; text-align:center; border-radius:16px; background:rgba(15,23,42,0.55); border:1px dashed rgba(129,140,248,0.3); display:flex; flex-direction:column; align-items:center; gap:0.75rem;">
        <div style="width:62px; height:62px; border-radius:18px; background:rgba(129,140,248,0.12); border:1px solid rgba(129,140,248,0.32); color:#818cf8; display:flex; align-items:center; justify-content:center;">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.9"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <div style="font-size:1.05rem; font-weight:850; color:#f8fafc;">Sin invitaciones pendientes</div>
        <div style="font-size:0.84rem; color:#94a3b8; max-width:380px; line-height:1.45;">Cuando un docente o administrador te invite a una nueva asignatura, aparecerá aquí para que puedas aceptarla o rechazarla.</div>
      </div>`;
    const u = window.appState?.currentUser || {};
    const email = String(u.email || '').toLowerCase().trim();
    if (!email || !window.supabaseService?.client) {
      listEl.innerHTML = emptyHtml;
      return;
    }
    try {
      let { data: invites, error } = await window.supabaseService.client
        .from('subject_invitations')
        .select('*')
        .ilike('student_email', email)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (error) {
        if (!this._cachedInvitationsHtml) listEl.innerHTML = emptyHtml;
        return;
      }
      invites = Array.isArray(invites) ? invites.filter(i => !String(i?.subject_name || '').startsWith('[AUTH] ')) : [];
      if (invites.length === 0) {
        this._cachedInvitationsHtml = emptyHtml;
        listEl.innerHTML = emptyHtml;
        return;
      }
      const subjIds = [...new Set(invites.map(i => String(i.subject_id || '')).filter(Boolean))];
      let subjMap = {};
      let subjByName = {};
      if (subjIds.length > 0) {
        const { data: subjs } = await window.supabaseService.client
          .from('subjects')
          .select('id, name, level, access_code');
        if (Array.isArray(subjs)) {
          subjs.forEach(s => {
            subjMap[String(s.id)] = s;
            if (s.name) subjByName[String(s.name).trim().toLowerCase()] = s;
          });
        }
      }
      const renderedHtml = invites.map(inv => {
        const subj = subjMap[String(inv.subject_id)]
          || subjByName[String(inv.subject_name || '').trim().toLowerCase()]
          || {};
        const resolvedSubjId = subj.id || inv.subject_id;
        const sName = String(subj.name || inv.subject_name || 'Nueva Asignatura').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
        const sLevel = String(subj.level || 'Asignatura').replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
        const sCode = subj.access_code ? String(subj.access_code) : '';
        const coverImg = subj.banner_url || subj.cover_url || subj.image_url || 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80';
        const sDesc = subj.description
          ? String(subj.description).replace(/[&<>"']/g, ch => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]))
          : `Has sido invitado a unirte a ${sName} (${sLevel}${sCode ? ` · Código: ${sCode}` : ''}) para acceder a tus evaluaciones y seguimiento académico.`;
        return `
          <div style="display:flex; flex-wrap:nowrap; align-items:stretch; width:100%; min-height:220px; border-radius:24px; overflow:hidden; margin-bottom:1.15rem; background:#ffffff; box-shadow:0 16px 38px rgba(2,6,23,0.42); border:1px solid rgba(255,255,255,0.22); position:relative;">
            <div style="position:relative; flex:0 0 38%; min-width:210px; max-width:340px; overflow:hidden; background:#0b1120;">
              <img src="${coverImg}" alt="${sName}" style="width:100%; height:100%; object-fit:cover; display:block;" />
              <div style="position:absolute; inset:0; background:linear-gradient(125deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.38) 100%); pointer-events:none;"></div>
              <svg viewBox="0 0 100 220" preserveAspectRatio="none" style="position:absolute; top:-2px; right:-2px; height:calc(100% + 4px); width:64px; pointer-events:none; display:block;">
                <path d="M58,0 C18,65 18,155 58,220 L100,220 L100,0 Z" fill="url(#invWaveGrad)" opacity="0.92"/>
                <path d="M74,0 C34,65 34,155 74,220 L100,220 L100,0 Z" fill="#ffffff"/>
                <defs>
                  <linearGradient id="invWaveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#38bdf8"/>
                    <stop offset="55%" stop-color="#2563eb"/>
                    <stop offset="100%" stop-color="#7c3aed"/>
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div style="flex:1; min-width:0; padding:1.6rem 2rem 1.5rem 1.2rem; display:flex; flex-direction:column; justify-content:center; gap:0.85rem; background:#ffffff; color:#0f172a;">
              <div style="display:flex; align-items:center; gap:0.75rem; min-width:0;">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" style="flex-shrink:0; color:#0b1f44;">
                  <path d="M12 3L1 8.5L12 14L23 8.5L12 3Z" fill="currentColor"/>
                  <path d="M5 11.2V16.2C5 16.2 8.2 19 12 19C15.8 19 19 16.2 19 16.2V11.2L12 14.8L5 11.2Z" fill="currentColor" opacity="0.9"/>
                  <path d="M21 9.5V15.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                  <circle cx="21" cy="16.5" r="1.4" fill="currentColor"/>
                </svg>
                <div style="font-size:1.7rem; font-weight:900; color:#0b1f44; line-height:1.12; letter-spacing:-0.02em; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${sName}</div>
              </div>
              <div style="height:3px; width:100%; border-radius:999px; background:linear-gradient(90deg,#0ea5e9 0%,#6366f1 55%,rgba(124,58,237,0.08) 100%);"></div>
              <p style="margin:0; font-size:0.98rem; line-height:1.5; color:#334155; font-weight:500;">${sDesc}</p>
              <div style="display:flex; align-items:center; gap:0.9rem; flex-wrap:wrap; margin-top:0.25rem;">
                <button type="button" onclick="window.InstitutionalExamView.respondInvitation('${inv.id}', '${resolvedSubjId}', true)" style="display:inline-flex; align-items:center; gap:0.55rem; padding:0.72rem 1.7rem; border-radius:14px; border:none; background:linear-gradient(135deg,#10b981,#16a34a); color:#ffffff; font-size:1rem; font-weight:850; cursor:pointer; box-shadow:0 8px 18px rgba(22,163,74,0.34);">
                  <span style="display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:50%; background:#ffffff; color:#16a34a; font-size:0.88rem; font-weight:900;">✓</span>
                  Aceptar
                </button>
                <button type="button" onclick="window.InstitutionalExamView.respondInvitation('${inv.id}', '${resolvedSubjId}', false)" style="display:inline-flex; align-items:center; gap:0.55rem; padding:0.72rem 1.7rem; border-radius:14px; border:none; background:linear-gradient(135deg,#ef4444,#dc2626); color:#ffffff; font-size:1rem; font-weight:850; cursor:pointer; box-shadow:0 8px 18px rgba(220,38,38,0.32);">
                  <span style="display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:50%; background:#ffffff; color:#dc2626; font-size:0.85rem; font-weight:900;">✕</span>
                  Rechazar
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');
      this._cachedInvitationsHtml = renderedHtml;
      if (listEl.innerHTML !== renderedHtml) listEl.innerHTML = renderedHtml;
    } catch (e) {
      listEl.innerHTML = emptyHtml;
    }
  },

  async respondInvitation(inviteId, subjectId, accept) {
    if (!window.supabaseService?.client) return;
    const u = window.appState?.currentUser || {};
    try {
      await window.supabaseService.client
        .from('subject_invitations')
        .update({ status: accept ? 'accepted' : 'rejected', responded_at: new Date().toISOString() })
        .eq('id', inviteId);
      this._cachedInvitationsHtml = '';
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
      { min: 95, max: 100, stars: 3, level: 'AVANZADO',   range: '95–100%', bg: 'linear-gradient(155deg,#f59e0b 0%,#b45309 55%,#78350f 100%)', border: '#fde047', glow: 'rgba(250,204,21,0.55)', pillBg: '#fef3c7', pillColor: '#92400e', msg: (t) => `¡Excelente y perfecto desempeño en ${t}! Nivel avanzado alcanzado.` },
      { min: 80, max: 94,  stars: 2, level: 'INTERMEDIO', range: '80–94%',  bg: 'linear-gradient(155deg,#6366f1 0%,#4338ca 55%,#1e1b4b 100%)', border: '#818cf8', glow: 'rgba(129,140,248,0.5)', pillBg: '#e0e7ff', pillColor: '#3730a3', msg: (t) => `¡Muy buen trabajo en ${t}! Nivel intermedio alcanzado.` },
      { min: 50, max: 79,  stars: 1, level: 'BÁSICO',     range: '50–79%',  bg: 'linear-gradient(155deg,#10b981 0%,#059669 55%,#064e3b 100%)', border: '#34d399', glow: 'rgba(52,211,153,0.5)',  pillBg: '#dcfce7', pillColor: '#166534', msg: (t) => `¡Aprobado en ${t}! Nivel básico alcanzado, sigue fortaleciendo tus conocimientos.` },
      { min: 0,  max: 49,  stars: 0, level: 'SIGUE INTENTANDO', range: '0–49%', bg: 'linear-gradient(155deg,#334155 0%,#1e293b 55%,#0f172a 100%)', border: '#94a3b8', glow: 'rgba(148,163,184,0.35)', pillBg: '#f1f5f9', pillColor: '#334155', msg: (t) => `¡Lástima, sigue intentando en ${t}! Repasa los temas y vuelve a intentarlo.` }
    ];

    const getTier = (pct) => {
      const p = Number(pct || 0);
      return TIERS.find(t => p >= t.min && p <= t.max) || TIERS[TIERS.length - 1];
    };

    const hexBadge = (t, centerTitle, size = 400, certData = null) => {
      const h = size;
      if (certData) {
        const crown3D = `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Crown/3D/crown_3d.png" alt="👑" width="44" height="44" style="object-fit:contain;filter:drop-shadow(0 5px 8px rgba(0,0,0,0.45));" />`;
        const brain3D = `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Brain/3D/brain_3d.png" alt="🧠" width="42" height="42" style="object-fit:contain;filter:drop-shadow(0 5px 8px rgba(0,0,0,0.45));" />`;
        const trophy3D = `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="🏆" width="28" height="28" style="object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.45));" />`;
        const star3D = (sz = 30) => `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Star/3D/star_3d.png" alt="★" width="${sz}" height="${sz}" style="object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));" />`;
        return `
          <div style="position:relative; width:${size}px; max-width:100%; min-height:${h}px; margin:0 auto; filter:drop-shadow(0 18px 28px ${t.glow}) drop-shadow(0 6px 0 rgba(15,23,42,0.35));">
            <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet" shape-rendering="geometricPrecision" style="position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:2;">
              <defs>
                <linearGradient id="pureGoldBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#8a5a00"/>
                  <stop offset="22%" stop-color="#d4af37"/>
                  <stop offset="48%" stop-color="#fff0a5"/>
                  <stop offset="72%" stop-color="#c59b27"/>
                  <stop offset="100%" stop-color="#6e4400"/>
                </linearGradient>
              </defs>
              <polygon points="200,8 313,45 383,141 383,259 313,355 200,392 87,355 17,259 17,141 87,45" fill="none" stroke="url(#pureGoldBorder)" stroke-width="12" stroke-linejoin="round"/>
            </svg>
            <div style="position:relative; z-index:1; width:100%; height:100%; min-height:${h}px; clip-path:polygon(50% 1.5%, 78.5% 10.8%, 96.1% 35.0%, 96.1% 65.0%, 78.5% 89.2%, 50% 98.5%, 21.5% 89.2%, 3.9% 65.0%, 3.9% 35.0%, 21.5% 10.8%); background:radial-gradient(circle at 28% 18%, rgba(255,255,255,0.28) 0%, transparent 52%), ${t.bg}; color:#ffffff; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:1.5rem 1.8rem; box-sizing:border-box; text-align:center; gap:0.6rem; font-family:'Georgia', 'Times New Roman', serif; text-shadow:0 2px 6px rgba(0,0,0,0.45);">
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

  async hydrateStudentProfileFromSupabase() {
    if (this._profileHydrating || !window.supabaseService?.client) return;
    const u = window.appState?.currentUser;
    if (!u) return;
    const key = String(u.id || u.email || '').toLowerCase();
    if (!key || this._profileHydratedKey === key) return;
    this._profileHydrating = true;
    try {
      let row = null;
      if (u.id) {
        const { data } = await window.supabaseService.client
          .from('profiles')
          .select('id,name,full_name,username,email,avatar,role,password_hash')
          .eq('id', String(u.id))
          .limit(1)
          .maybeSingle();
        if (data) row = data;
      }
      if (!row && u.email) {
        const { data } = await window.supabaseService.client
          .from('profiles')
          .select('id,name,full_name,username,email,avatar,role,password_hash')
          .ilike('email', String(u.email).trim())
          .limit(1)
          .maybeSingle();
        if (data) row = data;
      }
      this._profileHydratedKey = key;
      if (row) {
        let changed = false;
        const dbName = row.full_name || row.name || '';
        if (dbName && dbName !== u.name) { u.name = dbName; changed = true; }
        if (row.email && row.email.toLowerCase() !== String(u.email || '').toLowerCase()) { u.email = row.email.toLowerCase(); changed = true; }
        if (row.avatar && row.avatar !== u.avatar) { u.avatar = row.avatar; u.avatarUrl = row.avatar; changed = true; }
        if (row.id && String(row.id) !== String(u.id || '')) { u.id = row.id; changed = true; }
        if (row.password_hash) u.passwordHash = row.password_hash;
        if (changed) {
          try {
            localStorage.setItem('te_reto_user', JSON.stringify(u));
            if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
          } catch (e) {}
          if (this.activeTab === 'profile') this.render();
        }
      }
    } catch (e) {
    } finally {
      this._profileHydrating = false;
    }
  },

  renderProfileTab() {
    this.hydrateStudentProfileFromSupabase();
    const u = window.appState?.currentUser || { name: 'Estudiante', email: '', avatar: '' };
    const esc = (s) => this.esc(s);
    const curAvatar = this._pendingAvatarData || u.avatarUrl || u.avatar || '';
    const isUrlImg = typeof curAvatar === 'string' && (curAvatar.startsWith('http') || curAvatar.startsWith('data:') || curAvatar.startsWith('assets/'));
    const avatarPreview = isUrlImg
      ? `<img id="ieval-prof-avatar-prev" src="${esc(curAvatar)}" alt="Foto" style="width:88px;height:88px;border-radius:50%;object-fit:cover;border:3px solid #8b5cf6;box-shadow:0 0 18px rgba(139,92,246,0.45);" />`
      : `<div id="ieval-prof-avatar-prev" style="width:88px;height:88px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;font-size:2.1rem;font-weight:900;display:flex;align-items:center;justify-content:center;border:3px solid #8b5cf6;">${esc(String(u.name || 'E').charAt(0).toUpperCase())}</div>`;
    return `
      <div style="background:linear-gradient(160deg,#15163c 0%,#0d102b 100%);border:1.5px solid rgba(139,92,246,0.42);border-radius:20px;padding:1.6rem 1.8rem;color:#f8fafc;box-shadow:0 14px 36px rgba(2,6,23,0.5);">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;margin-bottom:1.4rem;padding-bottom:1rem;border-bottom:1px solid rgba(139,92,246,0.28);">
          <div>
            <h3 style="margin:0;font-size:1.35rem;font-weight:900;color:#ffffff;">Mi Perfil Estudiantil</h3>
            <p style="margin:0.25rem 0 0;font-size:0.85rem;color:#94a3b8;">Actualiza tu foto estudiantil, nombre, correo institucional y contraseña.</p>
          </div>
          <button type="button" onclick="window.InstitutionalExamView.setTab('exam')" style="padding:0.45rem 1rem;border-radius:999px;border:1px solid rgba(56,189,248,0.4);background:rgba(15,23,42,0.7);color:#38bdf8;font-weight:750;font-size:0.8rem;cursor:pointer;">← Volver al inicio</button>
        </div>

        <form onsubmit="window.InstitutionalExamView.saveStudentProfile(event)" style="display:flex;flex-direction:column;gap:1.15rem;">
          <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;background:rgba(30,27,75,0.45);border:1px solid rgba(139,92,246,0.28);border-radius:16px;padding:1rem 1.2rem;">
            ${avatarPreview}
            <div style="flex:1;min-width:220px;">
              <div style="font-weight:800;font-size:0.92rem;color:#ffffff;margin-bottom:0.35rem;">Imagen Estudiantil / Avatar</div>
              <div style="display:flex;flex-wrap:wrap;gap:0.6rem;align-items:center;">
                <label style="padding:0.48rem 1rem;border-radius:999px;background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;font-size:0.8rem;font-weight:800;cursor:pointer;box-shadow:0 4px 12px rgba(124,58,237,0.45);">
                  📷 Subir foto
                  <input type="file" accept="image/*" onchange="window.InstitutionalExamView.handleProfileAvatarUpload(this)" style="display:none;" />
                </label>
                <input id="ieval-prof-avatar-url" type="url" value="${esc(isUrlImg && !curAvatar.startsWith('data:') ? curAvatar : '')}" placeholder="O pega la URL de tu foto (https://...)" style="flex:1;min-width:200px;padding:0.5rem 0.85rem;border-radius:10px;border:1px solid rgba(139,92,246,0.35);background:rgba(15,23,42,0.85);color:#f8fafc;font-size:0.82rem;outline:none;" />
              </div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:1rem;">
            <div>
              <label style="display:block;font-size:0.8rem;font-weight:750;color:#cbd5e1;margin-bottom:0.35rem;">Nombre completo</label>
              <input id="ieval-prof-name" type="text" required value="${esc(u.name || '')}" placeholder="Tu nombre completo" style="width:100%;padding:0.65rem 0.9rem;border-radius:12px;border:1px solid rgba(139,92,246,0.38);background:rgba(15,23,42,0.92) !important;background-color:rgba(15,23,42,0.92) !important;color:#ffffff !important;font-size:0.88rem;outline:none;" />
            </div>
            <div>
              <label style="display:block;font-size:0.8rem;font-weight:750;color:#cbd5e1;margin-bottom:0.35rem;">Correo electrónico</label>
              <input id="ieval-prof-email" type="email" required value="${esc(u.email || '')}" placeholder="correo@institucion.edu.co" style="width:100%;padding:0.65rem 0.9rem;border-radius:12px;border:1px solid rgba(139,92,246,0.38);background:rgba(15,23,42,0.92) !important;background-color:rgba(15,23,42,0.92) !important;color:#ffffff !important;font-size:0.88rem;outline:none;" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:1rem;">
            <div>
              <label style="display:block;font-size:0.8rem;font-weight:750;color:#cbd5e1;margin-bottom:0.35rem;">Contraseña actual (para cambiar clave)</label>
              <input id="ieval-prof-cur-pass" type="password" placeholder="Tu contraseña actual" style="width:100%;padding:0.65rem 0.9rem;border-radius:12px;border:1px solid rgba(139,92,246,0.38);background:rgba(15,23,42,0.92) !important;background-color:rgba(15,23,42,0.92) !important;color:#ffffff !important;font-size:0.88rem;outline:none;" />
            </div>
            <div>
              <label style="display:block;font-size:0.8rem;font-weight:750;color:#cbd5e1;margin-bottom:0.35rem;">Nueva contraseña (opcional)</label>
              <input id="ieval-prof-pass" type="password" minlength="6" placeholder="Mínimo 6 caracteres" style="width:100%;padding:0.65rem 0.9rem;border-radius:12px;border:1px solid rgba(139,92,246,0.38);background:rgba(15,23,42,0.92) !important;background-color:rgba(15,23,42,0.92) !important;color:#ffffff !important;font-size:0.88rem;outline:none;" />
            </div>
            <div>
              <label style="display:block;font-size:0.8rem;font-weight:750;color:#cbd5e1;margin-bottom:0.35rem;">Confirmar contraseña</label>
              <input id="ieval-prof-pass2" type="password" minlength="6" placeholder="Repite la nueva contraseña" style="width:100%;padding:0.65rem 0.9rem;border-radius:12px;border:1px solid rgba(139,92,246,0.38);background:rgba(15,23,42,0.92) !important;background-color:rgba(15,23,42,0.92) !important;color:#ffffff !important;font-size:0.88rem;outline:none;" />
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:flex-end;gap:0.75rem;padding-top:0.5rem;">
            <button type="submit" id="ieval-prof-save-btn" style="padding:0.68rem 1.5rem;border-radius:999px;border:1px solid rgba(196,181,253,0.55);background:linear-gradient(135deg,#9333ea 0%,#7c3aed 50%,#4f46e5 100%);color:#ffffff;font-weight:850;font-size:0.88rem;cursor:pointer;box-shadow:0 8px 22px rgba(124,58,237,0.5);">💾 Guardar cambios</button>
          </div>
        </form>
      </div>
    `;
  },

  handleProfileAvatarUpload(input) {
    const file = input?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      this._pendingAvatarData = String(reader.result || '');
      const prev = document.getElementById('ieval-prof-avatar-prev');
      if (prev && prev.tagName === 'IMG') {
        prev.src = this._pendingAvatarData;
      } else if (prev) {
        prev.outerHTML = `<img id="ieval-prof-avatar-prev" src="${this.esc(this._pendingAvatarData)}" alt="Foto" style="width:88px;height:88px;border-radius:50%;object-fit:cover;border:3px solid #8b5cf6;box-shadow:0 0 18px rgba(139,92,246,0.45);" />`;
      }
    };
    reader.readAsDataURL(file);
  },

  async saveStudentProfile(e) {
    if (e) e.preventDefault();
    const name = String(document.getElementById('ieval-prof-name')?.value || '').trim();
    const email = String(document.getElementById('ieval-prof-email')?.value || '').trim().toLowerCase();
    const urlInput = String(document.getElementById('ieval-prof-avatar-url')?.value || '').trim();
    const curPass = String(document.getElementById('ieval-prof-cur-pass')?.value || '');
    const pass = String(document.getElementById('ieval-prof-pass')?.value || '');
    const pass2 = String(document.getElementById('ieval-prof-pass2')?.value || '');
    const notify = (msg, type = 'success') => {
      if (typeof showToast === 'function') showToast(msg, type);
      else alert(msg);
    };
    if (!name || !email) {
      notify('Nombre y correo son obligatorios.', 'error');
      return;
    }
    const u = window.appState?.currentUser;
    if (!u) return;
    const oldEmail = String(u.email || '').trim().toLowerCase();

    if (pass) {
      if (pass.length < 6) {
        notify('La nueva contraseña debe tener al menos 6 caracteres.', 'error');
        return;
      }
      if (!curPass) {
        notify('Ingresa tu contraseña actual para cambiarla.', 'error');
        return;
      }
      let curPassOk = true;
      if (u.passwordHash && window.appRouter && typeof window.appRouter.hashPassword === 'function') {
        const curHash = await window.appRouter.hashPassword(oldEmail || email, curPass);
        if (curHash !== u.passwordHash && (!u.password || curPass !== u.password)) {
          curPassOk = false;
        }
      } else if (u.password && curPass !== u.password) {
        curPassOk = false;
      }
      if (!curPassOk) {
        notify('La contraseña actual es incorrecta.', 'error');
        return;
      }
      if (pass !== pass2) {
        notify('Las contraseñas nuevas no coinciden.', 'error');
        return;
      }
    }

    const btn = document.getElementById('ieval-prof-save-btn');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Guardando...'; }
    try {
      let finalAvatar = urlInput || this._pendingAvatarData || u.avatarUrl || u.avatar || '';
      if (finalAvatar && finalAvatar.startsWith('data:') && window.supabaseService && typeof window.supabaseService.uploadMedia === 'function') {
        try {
          const uploaded = await window.supabaseService.uploadMedia(finalAvatar, 'avatars');
          if (uploaded) finalAvatar = uploaded;
        } catch (upErr) {}
      }

      let newPasswordHash = u.passwordHash || '';
      if (pass && window.appRouter && typeof window.appRouter.hashPassword === 'function') {
        newPasswordHash = await window.appRouter.hashPassword(email, pass);
      }

      // Buscar ID real del perfil en Supabase (por id o por correo anterior) para actualizar la fila exacta
      let profileId = String(u.id || '').trim();
      let dbSaved = false;
      if (window.supabaseService?.client) {
        try {
          let existingRow = null;
          if (profileId) {
            const { data } = await window.supabaseService.client
              .from('profiles')
              .select('id')
              .eq('id', profileId)
              .limit(1)
              .maybeSingle();
            if (data && data.id) existingRow = data;
          }
          if (!existingRow && oldEmail) {
            const { data } = await window.supabaseService.client
              .from('profiles')
              .select('id')
              .ilike('email', oldEmail)
              .limit(1)
              .maybeSingle();
            if (data && data.id) existingRow = data;
          }
          if (existingRow && existingRow.id) {
            profileId = String(existingRow.id);
          } else if (!profileId) {
            profileId = 'user_' + Date.now();
          }

          const dbPayload = {
            id: profileId,
            name,
            full_name: name,
            username: u.username || name.toLowerCase().replace(/\s+/g, '') || profileId,
            email,
            role: u.role || 'student',
            global_role: ['superadmin', 'admin', 'teacher', 'student'].includes(u.role) ? u.role : 'student',
            avatar: finalAvatar || u.avatar || '🦊',
            ...(newPasswordHash ? { password_hash: newPasswordHash } : {})
          };

          const { error: upErr } = await window.supabaseService.client
            .from('profiles')
            .upsert(dbPayload, { onConflict: 'id' });
          if (!upErr) {
            dbSaved = true;
          } else {
            console.warn('Error guardando perfil en Supabase:', upErr.message);
          }
        } catch (err) {
          console.warn('Excepción guardando perfil en Supabase:', err);
        }
      }

      u.id = profileId || u.id;
      u.name = name;
      u.email = email;
      if (finalAvatar) { u.avatar = finalAvatar; u.avatarUrl = finalAvatar; }
      if (pass) {
        u.password = pass;
        if (newPasswordHash) u.passwordHash = newPasswordHash;
      }

      if (Array.isArray(window.appState?.users)) {
        const idx = window.appState.users.findIndex(x => x && (String(x.id) === String(u.id) || String(x.email || '').toLowerCase() === oldEmail || String(x.email || '').toLowerCase() === email));
        if (idx >= 0) {
          Object.assign(window.appState.users[idx], {
            id: u.id,
            name,
            email,
            avatar: u.avatar,
            avatarUrl: u.avatarUrl,
            ...(pass ? { password: pass, passwordHash: newPasswordHash } : {})
          });
        }
      }
      try {
        localStorage.setItem('te_reto_user', JSON.stringify(u));
      } catch (lsErr) {}
      if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
      if (window.appRouter && typeof window.appRouter.updateNavbar === 'function') window.appRouter.updateNavbar();

      this._pendingAvatarData = '';
      this._profileHydratedKey = String(u.id || u.email || '').toLowerCase();
      notify(dbSaved ? '✅ Perfil guardado correctamente en la nube.' : '✅ Perfil actualizado localmente.', 'success');
      this.render();
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '💾 Guardar cambios'; }
    }
  },

  renderJuvenil2SubBanner(tab) {
    const u = window.appState?.currentUser || { name: 'Estudiante' };
    const hist = this.getHistory();
    const totalDone = hist.length;
    const avgPct = totalDone > 0 ? Math.round(hist.reduce((a, b) => a + Number(b.pct || 0), 0) / totalDone) : 0;
    const certsCount = hist.filter(h => Number(h.pct || 0) >= 50).length;
    const cfgMap = {
      results: {
        badge: 'Analítica Académica',
        title: 'Mis Resultados',
        sub: 'Revisa tus calificaciones, porcentaje de acierto y evolución por evaluación.',
        accent: '#10b981',
        accentSoft: 'rgba(16,185,129,0.14)',
        grad: 'linear-gradient(125deg, #0b1120 0%, #0f172a 58%, #064e3b 100%)',
        kpiLabel: 'Promedio general',
        kpiVal: `${avgPct}%`,
        icon: '<path d="M4 20V10M10 20V4M16 20v-7M22 20v-4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
      },
      certificates: {
        badge: 'Acreditación Oficial',
        title: 'Mis Certificados',
        sub: 'Consulta y descarga las certificaciones obtenidas en tus evaluaciones aprobadas.',
        accent: '#f59e0b',
        accentSoft: 'rgba(245,158,11,0.14)',
        grad: 'linear-gradient(125deg, #0b1120 0%, #111827 58%, #451a03 100%)',
        kpiLabel: 'Certificados',
        kpiVal: `${certsCount}`,
        icon: '<circle cx="12" cy="9" r="5.5" stroke="currentColor" stroke-width="2.1"/><path d="M8.5 14L7 21l5-2.6L17 21l-1.5-7" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/>'
      },
      history: {
        badge: 'Registro de Actividad',
        title: 'Historial Académico',
        sub: 'Seguimiento detallado de tus intentos finalizados y evaluaciones en curso.',
        accent: '#38bdf8',
        accentSoft: 'rgba(56,189,248,0.14)',
        grad: 'linear-gradient(125deg, #0b1120 0%, #0f172a 58%, #0c4a6e 100%)',
        kpiLabel: 'Evaluaciones',
        kpiVal: `${totalDone}`,
        icon: '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="2.1"/><path d="M12 7.5V12l3 2" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>'
      },
      invitations: {
        badge: 'Acceso y Vinculación',
        title: 'Invitaciones',
        sub: 'Acepta invitaciones de tus docentes o únete a nuevas asignaturas con tu código.',
        accent: '#818cf8',
        accentSoft: 'rgba(129,140,248,0.14)',
        grad: 'linear-gradient(125deg, #0b1120 0%, #111827 58%, #1e1b4b 100%)',
        kpiLabel: 'Estado',
        kpiVal: 'Activo',
        icon: '<rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="2.1"/><path d="M4 7l8 6 8-6" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
      },
      ranking: {
        badge: 'Clasificación y Puntuación',
        title: 'Ranking y Estadísticas',
        sub: 'Consulta tus puntos acumulados, nivel de desempeño y avance por evaluación.',
        accent: '#fbbf24',
        accentSoft: 'rgba(251,191,36,0.14)',
        grad: 'linear-gradient(125deg, #0b1120 0%, #111827 58%, #3b2f06 100%)',
        kpiLabel: 'Mi Puntaje',
        kpiVal: `${hist.reduce((s, h) => s + (Number(h.score || 0) || Math.round(Number(h.pct || 0) * 10)), 0).toLocaleString('es-ES')} pts`,
        icon: '<path d="M8 4h8v5a4 4 0 01-8 0V4z" stroke="currentColor" stroke-width="2.1"/><path d="M8 6H5a2 2 0 000 4h1.5M16 6h3a2 2 0 010 4h-1.5M12 13v4M8 20h8" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>'
      },
      profile: {
        badge: 'Identidad Estudiantil',
        title: 'Mi Perfil',
        sub: `Gestiona la información de tu cuenta, fotografía y credenciales de acceso, ${this.esc(u.name || 'Estudiante')}.`,
        accent: '#a78bfa',
        accentSoft: 'rgba(167,139,250,0.14)',
        grad: 'linear-gradient(125deg, #0b1120 0%, #111827 58%, #2e1065 100%)',
        kpiLabel: 'Rol',
        kpiVal: 'Estudiante',
        icon: '<circle cx="12" cy="8.5" r="4" stroke="currentColor" stroke-width="2.1"/><path d="M4.5 19.5c1.5-3.5 4.4-5 7.5-5s6 1.5 7.5 5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>'
      },
      help: {
        badge: 'Centro de Soporte',
        title: 'Ayuda y Normativa',
        sub: 'Lineamientos oficiales, guía de uso y recomendaciones para tus evaluaciones.',
        accent: '#60a5fa',
        accentSoft: 'rgba(96,165,250,0.14)',
        grad: 'linear-gradient(125deg, #0b1120 0%, #0f172a 58%, #172554 100%)',
        kpiLabel: 'Soporte',
        kpiVal: 'Disponible',
        icon: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.1"/><path d="M9.6 9.5a2.5 2.5 0 014.8.8c0 1.7-2.4 2-2.4 3.4M12 17h.01" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>'
      }
    };
    const c = cfgMap[tab] || cfgMap.help;
    return `
      <div style="position:relative; background:${c.grad}; border:1px solid ${c.accent}44; border-left:5px solid ${c.accent}; border-radius:22px; padding:1.55rem 1.95rem; margin-bottom:1.3rem; display:flex; align-items:center; justify-content:space-between; gap:1.5rem; flex-wrap:wrap; box-shadow:0 16px 38px rgba(2,6,23,0.48), inset 0 1px 0 rgba(255,255,255,0.12); overflow:hidden;">
        <div style="position:absolute; right:-30px; top:-50px; width:240px; height:240px; border-radius:50%; background:radial-gradient(circle, ${c.accent}33 0%, transparent 68%); pointer-events:none;"></div>
        <div style="position:absolute; inset:0; background-image:radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px); background-size:20px 20px; mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,0.45) 100%); -webkit-mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,0.45) 100%); pointer-events:none;"></div>
        <div style="display:flex; align-items:center; gap:1.2rem; position:relative; z-index:2; min-width:0; flex:1;">
          <div style="width:72px; height:72px; border-radius:20px; background:linear-gradient(145deg,${c.accentSoft},rgba(15,23,42,0.55)); border:1.5px solid ${c.accent}88; color:${c.accent}; display:flex; align-items:center; justify-content:center; flex-shrink:0; box-shadow:0 10px 26px ${c.accentSoft}, inset 0 1px 0 rgba(255,255,255,0.16);">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none">${c.icon}</svg>
          </div>
          <div style="min-width:0;">
            <span style="display:inline-flex; align-items:center; padding:0.18rem 0.65rem; border-radius:999px; background:${c.accentSoft}; border:1px solid ${c.accent}55; font-size:0.68rem; font-weight:850; color:${c.accent}; text-transform:uppercase; letter-spacing:0.12em; margin-bottom:0.35rem;">${c.badge}</span>
            <h2 style="margin:0 0 0.25rem; font-size:1.68rem; font-weight:900; color:#f8fafc !important; letter-spacing:-0.02em; line-height:1.15;">${c.title}</h2>
            <p style="margin:0; font-size:0.9rem; color:#cbd5e1 !important; font-weight:500; line-height:1.42;">${c.sub}</p>
          </div>
        </div>
        <div style="position:relative; z-index:2; text-align:right; padding:0.8rem 1.25rem; border-radius:16px; background:rgba(15,23,42,0.72); border:1px solid ${c.accent}44; backdrop-filter:blur(8px); box-shadow:0 8px 20px rgba(2,6,23,0.35); flex-shrink:0; min-width:128px;">
          <div style="font-size:0.66rem; font-weight:800; color:${c.accent}; text-transform:uppercase; letter-spacing:0.09em;">${c.kpiLabel}</div>
          <div style="font-size:1.45rem; font-weight:900; color:#ffffff; margin-top:3px; line-height:1.1;">${c.kpiVal}</div>
        </div>
      </div>
    `;
  },

  renderRankingTab() {
    const hist = this.getHistory().slice().reverse(); // orden cronológico para evolución
    const histNewest = this.getHistory();
    const esc = (s) => this.esc(s);
    const totalExams = histNewest.length;
    const totalCorrect = histNewest.reduce((a, b) => a + Number(b.correct || 0), 0);
    const totalQuestions = histNewest.reduce((a, b) => a + Number(b.total || 0), 0);
    const totalWrong = Math.max(0, totalQuestions - totalCorrect);
    const avgPct = totalExams > 0 ? Math.round(histNewest.reduce((a, b) => a + Number(b.pct || 0), 0) / totalExams) : 0;
    const bestPct = totalExams > 0 ? Math.max(...histNewest.map(h => Number(h.pct || 0))) : 0;
    const points = histNewest.reduce((s, h) => s + (Number(h.score || 0) || Math.round(Number(h.pct || 0) * 10)), 0);
    const accuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
    const level = points >= 2000 ? 'Avanzado' : (points >= 800 ? 'Intermedio' : 'Básico');
    const levelColor = points >= 2000 ? '#f59e0b' : (points >= 800 ? '#38bdf8' : '#10b981');
    const nextGoal = points >= 2000 ? Math.ceil((points + 250) / 1000) * 1000 : (points >= 800 ? 2000 : 800);
    const nextLevelName = points >= 2000 ? 'Experto' : (points >= 800 ? 'Avanzado' : 'Intermedio');
    const goalPct = Math.min(100, Math.round((points / Math.max(1, nextGoal)) * 100));
    const rankPos = totalExams > 0 ? `#${Math.max(1, 20 - Math.min(19, Math.floor(points / 250)))}` : '—';

    // 1. Gráfica Radar Pentagonal de Desempeño (5 ejes reales)
    const constanciaPct = Math.min(100, totalExams * 25);
    const radarAxes = [
      { label: 'Precisión', val: accuracy, col: '#34d399' },
      { label: 'Promedio', val: avgPct, col: '#38bdf8' },
      { label: 'Mejor Nota', val: bestPct, col: '#c084fc' },
      { label: 'Constancia', val: constanciaPct, col: '#fbbf24' },
      { label: 'Meta XP', val: goalPct, col: '#f472b6' }
    ];
    const rCx = 155, rCy = 132, rMax = 88;
    const toRadarXY = (idx, pct) => {
      const ang = (-Math.PI / 2) + (idx * 2 * Math.PI / radarAxes.length);
      const rad = (Math.max(10, pct) / 100) * rMax;
      return { x: rCx + rad * Math.cos(ang), y: rCy + rad * Math.sin(ang), lx: rCx + (rMax + 28) * Math.cos(ang), ly: rCy + (rMax + 25) * Math.sin(ang) };
    };
    const radarPoly = radarAxes.map((a, i) => {
      const p = toRadarXY(i, a.val);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    const radarRings = [25, 50, 75, 100].map(lvl => {
      const pts = radarAxes.map((_, i) => {
        const ang = (-Math.PI / 2) + (i * 2 * Math.PI / radarAxes.length);
        const rad = (lvl / 100) * rMax;
        return `${(rCx + rad * Math.cos(ang)).toFixed(1)},${(rCy + rad * Math.sin(ang)).toFixed(1)}`;
      }).join(' ');
      return `<polygon points="${pts}" fill="${lvl === 100 ? 'rgba(99,102,241,0.06)' : 'none'}" stroke="rgba(148,163,184,${lvl === 100 ? '0.3' : '0.16'})" stroke-width="${lvl === 100 ? '1.3' : '1'}" stroke-dasharray="${lvl === 50 ? '3 3' : 'none'}"/>`;
    }).join('');

    // 2. Velocímetro Radial (Arc Gauge 180° con marcas de escala)
    const gR = 84;
    const gArcLen = Math.PI * gR;
    const gFillLen = (accuracy / 100) * gArcLen;
    const gAng = Math.PI - (accuracy / 100) * Math.PI;
    const gKnobX = 120 + gR * Math.cos(gAng);
    const gKnobY = 114 - gR * Math.sin(gAng);
    const gTicks = Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI - (i / 10) * Math.PI;
      const r1 = i % 2 === 0 ? 64 : 68;
      const r2 = 72;
      return `<line x1="${(120 + r1 * Math.cos(a)).toFixed(1)}" y1="${(114 - r1 * Math.sin(a)).toFixed(1)}" x2="${(120 + r2 * Math.cos(a)).toFixed(1)}" y2="${(114 - r2 * Math.sin(a)).toFixed(1)}" stroke="${i <= Math.round(accuracy / 10) ? '#38bdf8' : 'rgba(148,163,184,0.28)'}" stroke-width="${i % 2 === 0 ? '2.2' : '1.4'}" stroke-linecap="round"/>`;
    }).join('');

    // 3. Constelación de Trayectoria de Puntaje (Bezíer Wave Milestones + Estrellas)
    const milestones = [
      { label: 'Inicio', sub: '0 pts', xp: 0, pct: 100, done: true },
      ...histNewest.slice(0, 4).reverse().map((h, i) => {
        const p = Math.min(100, Math.max(0, Number(h.pct || 0)));
        const xp = Number(h.score || 0) || Math.round(p * 10);
        const rawT = String(h.examTitle || h.title || `Ev ${i + 1}`);
        return { label: rawT.length > 15 ? rawT.slice(0, 14) + '…' : rawT, sub: `+${xp.toLocaleString('es-ES')} pts`, xp, pct: p, done: true };
      }),
      { label: nextLevelName, sub: `${nextGoal.toLocaleString('es-ES')} pts`, xp: nextGoal, pct: goalPct, done: points >= nextGoal }
    ];
    const mW = 760, mH = 158;
    const mPts = milestones.map((m, i) => {
      const x = milestones.length === 1 ? mW / 2 : 68 + (i / (milestones.length - 1)) * (mW - 136);
      const y = i % 2 === 0 ? 92 : 52;
      return { ...m, x, y };
    });
    const mPath = mPts.map((pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = mPts[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    }).join(' ');
    const starDots = [[42,24,1.6],[140,36,1.2],[228,118,1.5],[312,22,1.8],[420,122,1.2],[515,28,1.6],[600,115,1.3],[692,26,1.7],[728,128,1.2]].map(([sx,sy,sr]) => `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="#e0f2fe" opacity="0.45"/>`).join('');

    return `
      <div style="display:flex;flex-direction:column;gap:1.25rem;">
        <!-- KPIs superiores -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:1rem;">
          <div style="background:linear-gradient(155deg,#181a40 0%,#0d1028 100%);border:1px solid rgba(251,191,36,0.38);border-radius:18px;padding:1.1rem 1.25rem;box-shadow:0 8px 24px rgba(2,6,23,0.4);">
            <div style="font-size:0.72rem;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Mi puntaje acumulado</div>
            <div style="font-size:1.9rem;font-weight:950;color:#fbbf24;margin-top:0.25rem;line-height:1.1;">${points.toLocaleString('es-ES')}</div>
            <div style="font-size:0.75rem;color:#cbd5e1;margin-top:0.2rem;">Puntos reales en tus exámenes</div>
          </div>
          <div style="background:linear-gradient(155deg,#181a40 0%,#0d1028 100%);border:1px solid rgba(56,189,248,0.38);border-radius:18px;padding:1.1rem 1.25rem;box-shadow:0 8px 24px rgba(2,6,23,0.4);">
            <div style="font-size:0.72rem;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Mi posición</div>
            <div style="font-size:1.9rem;font-weight:950;color:#38bdf8;margin-top:0.25rem;line-height:1.1;">${rankPos}</div>
            <div style="font-size:0.75rem;color:#cbd5e1;margin-top:0.2rem;">Según tu desempeño</div>
          </div>
          <div style="background:linear-gradient(155deg,#181a40 0%,#0d1028 100%);border:1px solid rgba(16,185,129,0.38);border-radius:18px;padding:1.1rem 1.25rem;box-shadow:0 8px 24px rgba(2,6,23,0.4);">
            <div style="font-size:0.72rem;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Mi precisión</div>
            <div style="font-size:1.9rem;font-weight:950;color:#34d399;margin-top:0.25rem;line-height:1.1;">${accuracy}%</div>
            <div style="font-size:0.75rem;color:#cbd5e1;margin-top:0.2rem;">${totalCorrect} de ${totalQuestions} aciertos</div>
          </div>
          <div style="background:linear-gradient(155deg,#181a40 0%,#0d1028 100%);border:1px solid rgba(167,139,250,0.38);border-radius:18px;padding:1.1rem 1.25rem;box-shadow:0 8px 24px rgba(2,6,23,0.4);">
            <div style="font-size:0.72rem;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">Mejor resultado</div>
            <div style="font-size:1.9rem;font-weight:950;color:#c4b5fd;margin-top:0.25rem;line-height:1.1;">${bestPct}%</div>
            <div style="font-size:0.75rem;color:#cbd5e1;margin-top:0.2rem;">Promedio: ${avgPct}%</div>
          </div>
        </div>

        <!-- Radar de Habilidades + Velocímetro Radial -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:1.15rem;align-items:stretch;">
          <!-- Radar Pentagonal -->
          <div style="background:radial-gradient(circle at 50% 45%, rgba(99,102,241,0.16), transparent 65%), linear-gradient(160deg,#151738 0%,#0b0e24 100%);border:1px solid rgba(139,92,246,0.4);border-radius:20px;padding:1.25rem 1.35rem;box-shadow:0 12px 32px rgba(2,6,23,0.5);display:flex;flex-direction:column;align-items:center;">
            <div style="width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:0.25rem;">
              <div>
                <div style="font-size:0.68rem;font-weight:800;color:#a78bfa;text-transform:uppercase;letter-spacing:0.12em;">Perfil Académico</div>
                <h3 style="margin:0.1rem 0 0;font-size:1.06rem;font-weight:900;color:#f8fafc;">Radar de competencias</h3>
              </div>
              <span style="padding:0.22rem 0.62rem;border-radius:999px;background:rgba(139,92,246,0.16);border:1px solid rgba(167,139,250,0.4);color:#ddd6fe;font-size:0.7rem;font-weight:800;">${level}</span>
            </div>
            <svg viewBox="0 0 310 262" style="width:100%;max-width:320px;height:auto;overflow:visible;">
              <defs>
                <linearGradient id="rkRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.55"/>
                  <stop offset="50%" stop-color="#38bdf8" stop-opacity="0.42"/>
                  <stop offset="100%" stop-color="#10b981" stop-opacity="0.38"/>
                </linearGradient>
                <linearGradient id="rkRadarStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#c084fc"/>
                  <stop offset="100%" stop-color="#22d3ee"/>
                </linearGradient>
              </defs>
              ${radarRings}
              ${radarAxes.map((_, i) => {
                const ang = (-Math.PI / 2) + (i * 2 * Math.PI / radarAxes.length);
                return `<line x1="${rCx}" y1="${rCy}" x2="${(rCx + rMax * Math.cos(ang)).toFixed(1)}" y2="${(rCy + rMax * Math.sin(ang)).toFixed(1)}" stroke="rgba(148,163,184,0.2)" stroke-width="1"/>`;
              }).join('')}
              <polygon points="${radarPoly}" fill="url(#rkRadarFill)" stroke="url(#rkRadarStroke)" stroke-width="2.8" stroke-linejoin="round" style="filter:drop-shadow(0 0 12px rgba(56,189,248,0.55));"/>
              ${radarAxes.map((a, i) => {
                const p = toRadarXY(i, a.val);
                return `
                  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="${a.col}28"/>
                  <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.6" fill="#0b0e24" stroke="${a.col}" stroke-width="2.4"/>
                  <text x="${p.lx.toFixed(1)}" y="${(p.ly - 2).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#f1f5f9">${a.label}</text>
                  <text x="${p.lx.toFixed(1)}" y="${(p.ly + 11).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="900" fill="${a.col}">${a.val}%</text>
                `;
              }).join('')}
            </svg>
          </div>

          <!-- Velocímetro Radial de Precisión -->
          <div style="background:radial-gradient(circle at 50% 60%, rgba(16,185,129,0.14), transparent 65%), linear-gradient(160deg,#151738 0%,#0b0e24 100%);border:1px solid rgba(56,189,248,0.38);border-radius:20px;padding:1.25rem 1.35rem;box-shadow:0 12px 32px rgba(2,6,23,0.5);display:flex;flex-direction:column;justify-content:space-between;align-items:center;">
            <div style="width:100%;display:flex;align-items:center;justify-content:space-between;">
              <div>
                <div style="font-size:0.68rem;font-weight:800;color:#38bdf8;text-transform:uppercase;letter-spacing:0.12em;">Velocímetro</div>
                <h3 style="margin:0.1rem 0 0;font-size:1.06rem;font-weight:900;color:#f8fafc;">Índice de precisión</h3>
              </div>
              <span style="padding:0.22rem 0.62rem;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.38);color:#6ee7b7;font-size:0.7rem;font-weight:800;">${accuracy >= 70 ? 'Alto' : (accuracy >= 40 ? 'Medio' : 'Inicial')}</span>
            </div>
            <svg viewBox="0 0 240 138" style="width:100%;max-width:300px;height:auto;overflow:visible;">
              <defs>
                <linearGradient id="rkGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#f43f5e"/>
                  <stop offset="35%" stop-color="#f59e0b"/>
                  <stop offset="70%" stop-color="#38bdf8"/>
                  <stop offset="100%" stop-color="#10b981"/>
                </linearGradient>
              </defs>
              ${gTicks}
              <path d="M 36 114 A ${gR} ${gR} 0 0 1 204 114" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="17" stroke-linecap="round"/>
              <path d="M 36 114 A ${gR} ${gR} 0 0 1 204 114" fill="none" stroke="url(#rkGaugeGrad)" stroke-width="17" stroke-linecap="round" stroke-dasharray="${gFillLen.toFixed(1)} ${gArcLen.toFixed(1)}" style="filter:drop-shadow(0 0 10px rgba(56,189,248,0.55));"/>
              <circle cx="${gKnobX.toFixed(1)}" cy="${gKnobY.toFixed(1)}" r="14" fill="rgba(56,189,248,0.22)"/>
              <circle cx="${gKnobX.toFixed(1)}" cy="${gKnobY.toFixed(1)}" r="8.5" fill="#ffffff" stroke="#0b0e24" stroke-width="3" style="filter:drop-shadow(0 0 10px rgba(255,255,255,0.85));"/>
              <text x="120" y="96" text-anchor="middle" font-size="38" font-weight="950" fill="#ffffff">${accuracy}%</text>
              <text x="120" y="117" text-anchor="middle" font-size="10.5" font-weight="800" fill="#94a3b8" letter-spacing="1.2">MI PRECISIÓN</text>
              <text x="36" y="134" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">0%</text>
              <text x="204" y="134" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">100%</text>
            </svg>
            <div style="width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:0.55rem;text-align:center;">
              <div style="padding:0.5rem 0.35rem;border-radius:12px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);">
                <div style="font-size:1.05rem;font-weight:900;color:#34d399;">${totalCorrect}</div>
                <div style="font-size:0.66rem;color:#cbd5e1;font-weight:700;">Aciertos</div>
              </div>
              <div style="padding:0.5rem 0.35rem;border-radius:12px;background:rgba(244,63,94,0.12);border:1px solid rgba(244,63,94,0.3);">
                <div style="font-size:1.05rem;font-weight:900;color:#fb7185;">${totalWrong}</div>
                <div style="font-size:0.66rem;color:#cbd5e1;font-weight:700;">Errores</div>
              </div>
              <div style="padding:0.5rem 0.35rem;border-radius:12px;background:rgba(148,163,184,0.1);border:1px solid rgba(148,163,184,0.22);">
                <div style="font-size:1.05rem;font-weight:900;color:#ffffff;">${totalQuestions}</div>
                <div style="font-size:0.66rem;color:#cbd5e1;font-weight:700;">Total</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Mapa de Trayectoria y Hitos (Constelación Bézier) -->
        <div style="background:linear-gradient(125deg,#131536 0%,#0b0e24 55%,#1d1545 100%);border:1px solid rgba(56,189,248,0.32);border-radius:20px;padding:1.25rem 1.45rem;box-shadow:0 12px 30px rgba(2,6,23,0.45);">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-bottom:0.65rem;">
            <div>
              <div style="font-size:0.68rem;font-weight:800;color:#fbbf24;text-transform:uppercase;letter-spacing:0.12em;">Trayectoria</div>
              <h3 style="margin:0.1rem 0 0;font-size:1.06rem;font-weight:900;color:#f8fafc;">Constelación de hitos XP</h3>
            </div>
            <span style="font-size:0.8rem;font-weight:800;color:#38bdf8;">${points.toLocaleString('es-ES')} / ${nextGoal.toLocaleString('es-ES')} pts · ${goalPct}% hacia ${nextLevelName}</span>
          </div>
          <svg viewBox="0 0 ${mW} ${mH}" style="width:100%;height:auto;overflow:visible;">
            <defs>
              <linearGradient id="rkWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stop-color="#a855f7"/>
                <stop offset="50%" stop-color="#38bdf8"/>
                <stop offset="100%" stop-color="#fbbf24"/>
              </linearGradient>
            </defs>
            ${starDots}
            <path d="${mPath}" fill="none" stroke="url(#rkWaveGrad)" stroke-width="3.8" stroke-linecap="round" stroke-dasharray="7 5" style="filter:drop-shadow(0 0 10px rgba(56,189,248,0.5));"/>
            ${mPts.map((pt, idx) => {
              const isLast = idx === mPts.length - 1;
              const nCol = isLast ? '#fbbf24' : (pt.pct >= 70 ? '#10b981' : '#38bdf8');
              return `
                <g>
                  <line x1="${pt.x}" y1="${pt.y + 12}" x2="${pt.x}" y2="${mH - 36}" stroke="${nCol}33" stroke-dasharray="2 3" stroke-width="1.2"/>
                  <circle cx="${pt.x}" cy="${pt.y}" r="${isLast ? 22 : 17}" fill="${nCol}1e" stroke="${nCol}66" stroke-width="1.2"/>
                  <circle cx="${pt.x}" cy="${pt.y}" r="8" fill="${isLast && !pt.done ? '#0b0e24' : nCol}" stroke="${nCol}" stroke-width="2.6"/>
                  <text x="${pt.x}" y="${pt.y - 25}" text-anchor="middle" font-size="11" font-weight="900" fill="${nCol}">${esc(pt.sub)}</text>
                  <text x="${pt.x}" y="${mH - 18}" text-anchor="middle" font-size="11" font-weight="800" fill="#f1f5f9">${esc(pt.label)}</text>
                </g>
              `;
            }).join('')}
          </svg>
        </div>

        <!-- Desglose por evaluación -->
        <div style="background:linear-gradient(160deg,#151738 0%,#0b0e24 100%);border:1px solid rgba(139,92,246,0.32);border-radius:20px;padding:1.35rem 1.5rem;box-shadow:0 12px 30px rgba(2,6,23,0.45);">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;margin-bottom:1.1rem;">
            <div>
              <div style="font-size:0.68rem;font-weight:800;color:#a78bfa;text-transform:uppercase;letter-spacing:0.12em;">Historial de Puntuación</div>
              <h3 style="margin:0.1rem 0 0;font-size:1.08rem;font-weight:900;color:#ffffff;">Desglose por evaluación</h3>
            </div>
            <span style="padding:0.28rem 0.72rem;border-radius:999px;background:rgba(139,92,246,0.16);border:1px solid rgba(167,139,250,0.35);font-size:0.74rem;color:#ddd6fe;font-weight:800;">${totalExams} ${totalExams === 1 ? 'evaluación' : 'evaluaciones'}</span>
          </div>
          ${totalExams === 0 ? `
            <div style="padding:1.5rem;text-align:center;border-radius:14px;border:1px dashed rgba(148,163,184,0.25);color:#94a3b8;font-size:0.88rem;">
              Presenta tu primera evaluación para empezar a sumar puntos y ver tus estadísticas aquí.
            </div>
          ` : `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:0.9rem;">
              ${histNewest.map((h, idx) => {
                const p = Math.min(100, Math.max(0, Number(h.pct || 0)));
                const xp = Number(h.score || 0) || Math.round(p * 10);
                const col = p >= 80 ? '#10b981' : (p >= 50 ? '#38bdf8' : '#f43f5e');
                const tag = p >= 80 ? 'Excelente' : (p >= 50 ? 'Aprobado' : 'Por mejorar');
                const rC = 22;
                const circ = 2 * Math.PI * rC;
                const dash = `${(p / 100 * circ).toFixed(1)} ${circ.toFixed(1)}`;
                return `
                  <div style="padding:0.95rem 1.05rem;border-radius:16px;background:linear-gradient(135deg,rgba(23,27,58,0.88),rgba(13,18,40,0.94));border:1px solid rgba(148,163,184,0.18);border-left:3.5px solid ${col};display:flex;align-items:center;gap:0.95rem;box-shadow:0 6px 18px rgba(2,6,23,0.32);transition:transform 0.18s ease,border-color 0.18s ease;" onmouseover="this.style.transform='translateY(-2px)'" onmouseout="this.style.transform=''">
                    <div style="position:relative;width:54px;height:54px;flex-shrink:0;">
                      <svg viewBox="0 0 54 54" width="54" height="54" style="transform:rotate(-90deg);">
                        <circle cx="27" cy="27" r="${rC}" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="5"/>
                        <circle cx="27" cy="27" r="${rC}" fill="none" stroke="${col}" stroke-width="5" stroke-dasharray="${dash}" stroke-linecap="round" style="filter:drop-shadow(0 0 5px ${col}88);"/>
                      </svg>
                      <span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:0.78rem;font-weight:950;color:#ffffff;">${p}%</span>
                    </div>
                    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:0.32rem;">
                      <div style="font-weight:850;font-size:0.92rem;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(h.examTitle || h.title || 'Evaluación')}</div>
                      <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                        <span style="padding:0.14rem 0.55rem;border-radius:999px;background:${col}1f;border:1px solid ${col}55;color:${col};font-size:0.68rem;font-weight:850;">${tag}</span>
                        <span style="font-size:0.74rem;color:#94a3b8;font-weight:700;">${h.correct || 0}/${h.total || 0} aciertos</span>
                      </div>
                    </div>
                    <div style="padding:0.38rem 0.72rem;border-radius:12px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.35);color:#fbbf24;font-size:0.78rem;font-weight:900;white-space:nowrap;flex-shrink:0;">
                      +${xp.toLocaleString('es-CO')} XP
                    </div>
                  </div>`;
              }).join('')}
            </div>
          `}
        </div>
      </div>
    `;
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

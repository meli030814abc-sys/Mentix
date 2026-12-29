/**
 * 🔥 TE RETO - Creador de Retos y Preguntas Multimedia
 * Permite a profesores y usuarios crear cuestionarios con múltiples tipos de preguntas y validaciones.
 */

window.CreatorView = {
  currentChallenge: null,
  currentPage: 1,
  pageSize: 20,
  wizardStep: 1,
  lastPublishedChallenge: null,

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  },

  escapeAttr(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  },

  cleanAIText(str, isQuestion = false) {
    if (!str) return '';
    let res = String(str)
      // 1. Quitar encabezados o separadores (ej: --- Gestión de datos --- o === ...)
      .replace(/^[-=~#*_]{2,}\s*[^-\n=]+\s*[-=~#*_]{2,}/g, '')
      .replace(/[-=~#*_]{2,}/g, ' ')
      // 2. Quitar referencias bibliográficas tipo [1], [2], etc.
      .replace(/\[\d+\]/g, '')
      // 3. Quitar viñetas o prefijos redundantes de incisos (ej: "a) ", "1. ", "- ")
      .replace(/^[\s•\-\*\>]+/, '')
      .replace(/^[a-dA-D1-4]\)\s*/, '')
      .replace(/^[1-4]\.\s*/, '')
      // 4. Normalizar espacios sin cortar texto
      .replace(/\s+/g, ' ')
      .trim();

    // 5. Para preguntas, asegurar que inicien y finalicen con signos interrogativos si corresponde
    if (isQuestion && res) {
      if (/^(¿|qué|cuál|cuáles|cómo|cuándo|dónde|por qué|quién|quiénes|en qué|de qué)/i.test(res) && !res.endsWith('?')) {
        res = res + '?';
      }
      if (res.endsWith('?') && !res.startsWith('¿') && !res.includes(':')) {
        res = '¿' + res;
      }
    }

    return res;
  },

  sanitizeBriefDescription(val, maxChars = 160) {
    if (!val) return '';
    let text = String(val).replace(/\r\n?/g, '\n');
    const lines = text.split('\n').slice(0, 2);
    text = lines.join('\n');
    if (text.length > maxChars) {
      text = text.slice(0, maxChars);
    }
    return text;
  },

  handleBriefDescInput(el) {
    if (!el) return;
    let val = this.sanitizeBriefDescription(el.value, 160);
    if (val !== el.value) el.value = val;

    // Verificar visualmente que no supere 2 renglones por ajuste automático de línea
    const cs = window.getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) * 1.45) || 22;
    const padV = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const maxH = Math.ceil(lh * 2 + padV + 6);
    while (el.scrollHeight > maxH && el.value.length > 0) {
      el.value = el.value.slice(0, -1);
    }

    this.currentChallenge.description = el.value;
    const counter = document.getElementById('challenge-desc-counter');
    if (counter) {
      const len = el.value.length;
      counter.textContent = `${len}/160 · Máx. 2 renglones`;
      counter.style.color = len >= 150 ? '#f59e0b' : 'var(--text-secondary)';
    }
  },

  handleBriefDescKeydown(e, el) {
    if (e.key === 'Enter') {
      const currentLines = (el?.value || '').split('\n').length;
      if (currentLines >= 2) {
        e.preventDefault();
      }
    }
  },

  autoResizeTextarea(el) {
    if (!el) return;
    el.style.height = 'auto';
    const isQ = el.classList.contains('creator-question-textarea');
    const minH = isQ ? 58 : 38;
    const targetH = Math.max(minH, el.scrollHeight);
    el.style.height = targetH + 'px';
  },

  autoResizeAllTextareas() {
    setTimeout(() => {
      const textareas = document.querySelectorAll('.creator-question-textarea, .creator-option-textarea');
      textareas.forEach(el => this.autoResizeTextarea(el));
    }, 40);
  },

  getOptionShape(opt, optIdx) {
    const canonicalShapes = ['✦', '⬢', '⚡', '🛡️', '⬟', '💎'];
    const s = (opt && typeof opt === 'object') ? opt.shape : (typeof opt === 'string' ? opt : null);
    if (!s || typeof s !== 'string') {
      return canonicalShapes[optIdx % canonicalShapes.length];
    }
    const clean = s.trim();
    if (['✦', '⬢', '⚡', '🛡️', '▲', '◆', '⬟', '💎'].includes(clean)) {
      return clean;
    }
    return canonicalShapes[optIdx % canonicalShapes.length];
  },

  resetForm(existingChallenge = null) {
    this.currentPage = 1;
    this.wizardStep = 1;
    this.lastPublishedChallenge = null;
    if (existingChallenge) {
      this.currentChallenge = JSON.parse(JSON.stringify(existingChallenge));
      if (this.currentChallenge.examStartDate === undefined) this.currentChallenge.examStartDate = '';
      if (this.currentChallenge.examEndDate === undefined) this.currentChallenge.examEndDate = '';
      if (!this.currentChallenge.antiCheatConfig || typeof this.currentChallenge.antiCheatConfig !== 'object') {
        this.currentChallenge.antiCheatConfig = (window.AntiCheatEngine && typeof window.AntiCheatEngine.getDefaultConfig === 'function')
          ? window.AntiCheatEngine.getDefaultConfig()
          : { enabled: true, requireFullscreen: true, detectTabSwitch: true, blockCopyPaste: true, countCopyAsCheat: true, blockDevTools: true, autoAnnul: true, maxViolations: 3, unlimitedViolations: false, notifyAdmin: true, allowSpectatorOnAnnul: true };
      } else {
        if (typeof this.currentChallenge.antiCheatConfig.blockCopyPaste !== 'boolean') this.currentChallenge.antiCheatConfig.blockCopyPaste = true;
        if (typeof this.currentChallenge.antiCheatConfig.countCopyAsCheat !== 'boolean') this.currentChallenge.antiCheatConfig.countCopyAsCheat = true;
        if (typeof this.currentChallenge.antiCheatConfig.enabled !== 'boolean') this.currentChallenge.antiCheatConfig.enabled = true;
      }
      if (Array.isArray(this.currentChallenge.questions)) {
        this.currentChallenge.questions.forEach(q => {
          if (Array.isArray(q.options)) {
            q.options.forEach((opt, optIdx) => {
              if (opt) {
                opt.shape = this.getOptionShape(opt, optIdx);
              }
            });
          }
        });
      }
    } else {
      this.currentChallenge = {
        id: 'reto_' + Date.now(),
        title: '',
        description: '',
        category: 'tecnologia',
        difficulty: 'Medio',
        banner: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800',
        timeMode: 'per_question',
        timePerQuestion: 20,
        globalTimeMinutes: 10,
        pointsStandard: 1000,
        isPublic: true,
        accessMode: 'public',
        accessCode: '',
        examStartDate: '',
        expiresAt: null,
        temporalDuration: '24h',
        antiCheatConfig: (window.AntiCheatEngine && typeof window.AntiCheatEngine.getDefaultConfig === 'function')
          ? window.AntiCheatEngine.getDefaultConfig()
          : { enabled: true, requireFullscreen: true, detectTabSwitch: true, blockCopyPaste: true, countCopyAsCheat: true, blockDevTools: true, autoAnnul: true, maxViolations: 3, unlimitedViolations: false, notifyAdmin: true, allowSpectatorOnAnnul: true },
        questions: [
          this.createBlankQuestion(1)
        ]
      };
    }
  },

  createBlankQuestion(index = 1, type = 'single') {
    const defaultTime = (this.currentChallenge?.timePerQuestion !== undefined && this.currentChallenge?.timePerQuestion !== null)
      ? this.currentChallenge.timePerQuestion
      : 20;

    const base = {
      id: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      text: '',
      type: type,
      media: '',
      mediaType: 'none',
      timeLimit: defaultTime,
      points: 1000
    };

    if (type === 'case') {
      return {
        ...base,
        type: 'case',
        timeLimit: defaultTime === 0 ? 0 : 60,
        points: 1000,
        caseTitle: '',
        caseContext: '',
        text: '',
        options: [
          { text: '', shape: '✦', color: 'opt-1' },
          { text: '', shape: '⬢', color: 'opt-2' },
          { text: '', shape: '⚡', color: 'opt-3' },
          { text: '', shape: '🛡️', color: 'opt-4' }
        ],
        correctAnswer: 0,
        explanation: '',
        referenceNorm: ''
      };
    }

    if (type === 'boolean') {
      return {
        ...base,
        timeLimit: defaultTime === 0 ? 0 : 15,
        options: [
          { text: 'Verdadero', shape: '✦', color: 'opt-1' },
          { text: 'Falso', shape: '⬢', color: 'opt-2' }
        ],
        correctAnswer: 0
      };
    }

    if (type === 'multi') {
      return {
        ...base,
        options: [
          { text: '', shape: '✦', color: 'opt-1' },
          { text: '', shape: '⬢', color: 'opt-2' },
          { text: '', shape: '⚡', color: 'opt-3' },
          { text: '', shape: '🛡️', color: 'opt-4' }
        ],
        correctAnswer: [0]
      };
    }

    if (type === 'text') {
      return {
        ...base,
        options: [],
        acceptedAnswers: [''],
        correctAnswer: ''
      };
    }

    if (type === 'open') {
      return {
        ...base,
        timeLimit: defaultTime === 0 ? 0 : 30,
        options: [],
        correctAnswer: null
      };
    }

    if (type === 'poll') {
      return {
        ...base,
        points: 0,
        options: [
          { text: '', shape: '✦', color: 'opt-1' },
          { text: '', shape: '⬢', color: 'opt-2' },
          { text: '', shape: '⚡', color: 'opt-3' },
          { text: '', shape: '🛡️', color: 'opt-4' }
        ],
        correctAnswer: null
      };
    }

    return {
      ...base,
      options: [
        { text: '', shape: '✦', color: 'opt-1' },
        { text: '', shape: '⬢', color: 'opt-2' },
        { text: '', shape: '⚡', color: 'opt-3' },
        { text: '', shape: '🛡️', color: 'opt-4' }
      ],
      correctAnswer: 0
    };
  },

  handleBackNav() {
    const u = window.appState?.currentUser;
    const role = String(u?.role || '').toLowerCase().trim();
    if (this._fromTeacher || role === 'teacher' || role === 'docente' || role === 'profesor') {
      window.appRouter.navigate('teacher');
    } else if (this._fromAdmin || role === 'admin' || role === 'administrador') {
      window.appRouter.navigate('admin');
    } else {
      window.appRouter.navigate('home');
    }
  },

  goToWizardStep(step) {
    const target = Math.max(1, Math.min(5, parseInt(step, 10) || 1));
    if (target === 5 && !this.lastPublishedChallenge) {
      // Para llegar al paso 5 primero hay que guardar/publicar el examen
      this.saveChallenge();
      return;
    }
    if (target > 1 && this.wizardStep === 1) {
      const titleInput = document.getElementById('challenge-title');
      if (titleInput) this.currentChallenge.title = titleInput.value;
      const descInput = document.getElementById('challenge-desc');
      if (descInput) this.currentChallenge.description = descInput.value;
      if (!String(this.currentChallenge?.title || '').trim()) {
        alert('⚠️ Escribe un título para tu examen antes de continuar al Paso 2.');
        if (titleInput) titleInput.focus();
        return;
      }
    }
    this.wizardStep = target;
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  nextWizardStep() {
    if (this.wizardStep === 1) {
      const titleInput = document.getElementById('challenge-title');
      if (titleInput) this.currentChallenge.title = titleInput.value;
      const descInput = document.getElementById('challenge-desc');
      if (descInput) this.currentChallenge.description = descInput.value;
      if (!String(this.currentChallenge?.title || '').trim()) {
        alert('⚠️ Escribe un título para tu examen antes de pasar al siguiente paso.');
        if (titleInput) titleInput.focus();
        return;
      }
      this.wizardStep = 2;
      this.render();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      return;
    }
    if (this.wizardStep === 2) {
      this.wizardStep = 3;
      this.render();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      return;
    }
    if (this.wizardStep === 3) {
      this.wizardStep = 4;
      this.render();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
      return;
    }
    if (this.wizardStep === 4) {
      this.saveChallenge();
    }
  },

  prevWizardStep() {
    if (this.wizardStep > 1) {
      this.wizardStep = this.wizardStep - 1;
      this.render();
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
    }
  },

  selectWizardCategory(catId) {
    if (!this.currentChallenge) return;
    const cat = (window.appState.categories || []).find(item => item.id === catId);
    this.currentChallenge.category = catId;
    this.currentChallenge.categoryName = cat ? cat.name : 'General';
    this.render();
  },

  formatLocalDateTimeInput(dateObj) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())}T${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
  },

  setExamDatePreset(preset) {
    if (!this.currentChallenge) return;
    if (preset === 'none') {
      this.currentChallenge.examStartDate = '';
      this.currentChallenge.examEndDate = '';
      this.render();
      return;
    }
    const now = new Date();
    const end = new Date(now.getTime());
    if (preset === '24h') end.setHours(end.getHours() + 24);
    else if (preset === '3d') end.setDate(end.getDate() + 3);
    else if (preset === '7d') end.setDate(end.getDate() + 7);
    this.currentChallenge.examStartDate = this.formatLocalDateTimeInput(now);
    this.currentChallenge.examEndDate = this.formatLocalDateTimeInput(end);
    this.render();
  },

  renderExamWizard(container) {
    const c = this.currentChallenge;
    const categories = window.appState.categories || [];
    const totalCount = c.questions ? c.questions.length : 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / this.pageSize));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    if (this.currentPage < 1) this.currentPage = 1;
    const startIdx = (this.currentPage - 1) * this.pageSize;
    const endIdx = Math.min(startIdx + this.pageSize, totalCount);
    const visibleQuestions = c.questions ? c.questions.slice(startIdx, endIdx) : [];
    const step = this.wizardStep || 1;

    const stepsMeta = [
      { num: 1, title: 'Título y Descripción', sub: 'Identidad del examen' },
      { num: 2, title: 'Categoría y Fechas', sub: 'Materia y vigencia' },
      { num: 3, title: 'Preguntas', sub: `${totalCount} en el banco` },
      { num: 4, title: 'Dominio de Correo', sub: (c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive') ? (c.allowedDomain || 'Institucional') : 'Público o dominio' },
      { num: 5, title: 'Lanzar o Jugar', sub: 'Sala, solo o inicio' }
    ];

    container.innerHTML = `
      <div class="cwiz-shell">
        <!-- Encabezado del Asistente -->
        <div class="cwiz-hero-bar">
          <div>
            <button class="t3d-examhub-back-btn" style="margin-bottom:0.65rem;" onclick="window.CreatorView.handleBackNav()">
              <span>←</span>
              <span>Volver</span>
            </button>
            <h1 style="font-size: 2rem; font-weight: 950; margin: 0 0 0.25rem 0; display: flex; align-items: center; gap: 0.6rem;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Graduation%20cap/3D/graduation_cap_3d.png" style="width:38px; height:38px; object-fit:contain;" alt="" />
              <span>Asistente de Exámenes Mentix</span>
            </h1>
            <p style="color: var(--text-secondary); margin: 0; font-size: 0.94rem;">
              Crea tu evaluación paso a paso en minutos: título, categoría y fechas, preguntas y lanzamiento inmediato.
            </p>
          </div>
          ${step < 5 ? `
            <div style="display:flex; gap:0.55rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-outline" style="font-size:0.84rem;" onclick="window.CreatorView.exportChallenge()">
                <span>💾</span> Exportar .mentix
              </button>
              <button type="button" class="btn btn-danger" style="background: rgba(239, 68, 68, 0.16); border: 1.5px solid #ef4444; color: #f87171; padding: 0.55rem 0.9rem; border-radius: 12px; font-weight: 800; cursor: pointer;" onclick="window.CreatorView.deleteCurrentChallenge()">
                <span>🗑️</span> Borrar
              </button>
            </div>
          ` : ''}
        </div>

        <!-- Barra de Progreso 3D de 5 Pasos -->
        <div class="cwiz-stepper">
          ${stepsMeta.map(s => {
            const isActive = step === s.num;
            const isDone = step > s.num || (s.num === 5 && Boolean(this.lastPublishedChallenge));
            return `
              <button
                type="button"
                data-step="${s.num}"
                class="cwiz-step-pill ${isActive ? 'is-active' : (isDone ? 'is-done' : '')}"
                onclick="window.CreatorView.goToWizardStep(${s.num})"
              >
                <div class="cwiz-step-num">${isDone && !isActive ? '✓' : s.num}</div>
                <div>
                  <div class="cwiz-step-label">${s.title}</div>
                  <div class="cwiz-step-sub">${s.sub}</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        ${step === 1 ? this.renderWizardStep1(c) : ''}
        ${step === 2 ? this.renderWizardStep2(c, categories) : ''}
        ${step === 3 ? this.renderWizardStep3(c, visibleQuestions, startIdx, totalCount) : ''}
        ${step === 4 ? this.renderWizardStep4Domain(c) : ''}
        ${step === 5 ? this.renderWizardStep4() : ''}
      </div>
    `;

    this.autoResizeAllTextareas();
  },

  renderWizardStep1(c) {
    return `
      <div class="cwiz-card">
        <div class="cwiz-card-header">
          <div class="cwiz-card-ico">
            <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Memo/3D/memo_3d.png" alt="" />
          </div>
          <div>
            <h2 style="font-size: 1.45rem; font-weight: 950; margin: 0 0 0.2rem 0;">Paso 1: Título y Descripción Breve</h2>
            <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary);">Dale un nombre claro y una explicación breve para que tus estudiantes sepan de qué trata el examen.</p>
          </div>
        </div>

        <div style="margin-bottom: 1.4rem;">
          <label style="display: block; font-weight: 850; margin-bottom: 0.5rem; font-size: 0.94rem;">Título del Examen / Reto <span style="color:#ef4444;">*</span></label>
          <input
            type="text"
            id="challenge-title"
            class="cwiz-input-3d"
            value="${this.escapeAttr(c.title || '')}"
            placeholder="Ej: Evaluación Parcial de Historia Universal"
            oninput="window.CreatorView.currentChallenge.title = this.value"
            onkeydown="if(event.key==='Enter'){ event.preventDefault(); window.CreatorView.nextWizardStep(); }"
          />
        </div>

        <div style="margin-bottom: 1.4rem;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; margin-bottom:0.5rem; flex-wrap:wrap;">
            <label style="font-weight: 850; font-size: 0.94rem; margin:0;">Descripción Breve <span style="font-weight:700; font-size:0.78rem; color:#0f766e; background:rgba(20,184,166,0.12); padding:0.15rem 0.55rem; border-radius:999px; margin-left:0.3rem;">Máx. 2 renglones</span></label>
            <span id="challenge-desc-counter" style="font-size:0.78rem; font-weight:750; color:var(--text-secondary);">${(c.description || '').length}/160 · Máx. 2 renglones</span>
          </div>
          <textarea
            id="challenge-desc"
            class="cwiz-textarea-3d"
            rows="2"
            maxlength="160"
            style="min-height: 62px; max-height: 76px; resize: none; overflow: hidden; line-height: 1.45;"
            placeholder="Explica en máximo 2 renglones de qué trata este examen..."
            onkeydown="window.CreatorView.handleBriefDescKeydown(event, this)"
            oninput="window.CreatorView.handleBriefDescInput(this)"
          >${this.escapeHtml(this.sanitizeBriefDescription(c.description || '', 160))}</textarea>
        </div>

        <details style="margin-top: 1rem; padding: 1rem 1.2rem; border-radius: 16px; border: 1.5px dashed rgba(20, 184, 166, 0.45); background: rgba(20, 184, 166, 0.06);">
          <summary style="cursor: pointer; font-weight: 850; font-size: 0.9rem;">🖼️ Portada (banner que se ve en la página principal) y Entidad / Colegio</summary>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-top: 1rem;">
            <div>
              <label style="display:block; font-weight:750; font-size:0.84rem; margin-bottom:0.4rem;">Portada (banner que se ve en la página principal)</label>
              <div style="display:flex; gap:0.45rem;">
                <input type="text" id="challenge-banner" class="cwiz-input-3d" style="padding:0.65rem 0.85rem; font-size:0.86rem;" value="${this.escapeAttr(this.normalizeImageUrl(c.banner || ''))}" placeholder="Pega cualquier enlace de imagen o Google Imágenes..." oninput="window.CreatorView.onBannerUrlInput(this.value)" onchange="window.CreatorView.onBannerUrlInput(this.value, true)" />
                <input type="file" id="challenge-banner-file" accept="image/*" style="display:none;" onchange="window.CreatorView.handleChallengeBannerUpload(this.files)" />
                <button type="button" class="btn btn-outline" style="white-space:nowrap;" onclick="document.getElementById('challenge-banner-file').click()">📷 Subir</button>
              </div>
              <div id="challenge-banner-preview-wrap" style="margin-top:0.6rem; ${c.banner ? '' : 'display:none;'}">
                <img id="challenge-banner-preview" src="${this.escapeAttr(this.normalizeImageUrl(c.banner || ''))}" alt="Vista previa de portada" style="width:100%; max-height:140px; object-fit:cover; border-radius:12px; border:1.5px solid #cbd5e1; display:block;" onerror="this.style.display='none'; var w=document.getElementById('challenge-banner-preview-err'); if(w) w.style.display='block';" onload="this.style.display='block'; var w=document.getElementById('challenge-banner-preview-err'); if(w) w.style.display='none';" />
                <div id="challenge-banner-preview-err" style="display:none; margin-top:0.35rem; font-size:0.78rem; color:#dc2626; font-weight:700;">⚠️ Ese enlace no apunta a una imagen directa o el sitio bloquea su carga. Haz clic derecho sobre la imagen → "Copiar dirección de imagen" o usa 📷 Subir.</div>
              </div>
            </div>
            <div>
              <label style="display:block; font-weight:750; font-size:0.84rem; margin-bottom:0.4rem;">Nombre de Entidad / Colegio</label>
              <input type="text" id="challenge-entity-name" class="cwiz-input-3d" style="padding:0.65rem 0.85rem; font-size:0.86rem;" value="${this.escapeAttr(c.entityName || '')}" placeholder="Ej: Colegio San José" oninput="window.CreatorView.currentChallenge.entityName = this.value" />
            </div>
          </div>
        </details>

        <div class="cwiz-footer-nav">
          <button type="button" class="t3d-examhub-back-btn" onclick="window.CreatorView.handleBackNav()">Cancelar</button>
          <button type="button" class="cwiz-btn-next" onclick="window.CreatorView.nextWizardStep()">
            <span>Siguiente: Categoría y Fechas →</span>
          </button>
        </div>
      </div>
    `;
  },

  normalizeImageUrl(rawUrl) {
    let url = String(rawUrl || '').trim();
    if (!url) return '';
    if (url.startsWith('data:image/')) return url;
    try {
      const u = new URL(url);
      const host = u.hostname.toLowerCase();
      // Google Images (/imgres?imgurl=...)
      if (host.includes('google.') && u.searchParams.get('imgurl')) {
        url = u.searchParams.get('imgurl').trim();
      } else if (host.includes('google.') && (u.searchParams.get('url') || u.searchParams.get('q')) && /^https?:\/\//i.test(u.searchParams.get('url') || u.searchParams.get('q') || '')) {
        url = (u.searchParams.get('url') || u.searchParams.get('q')).trim();
      } else if (host.includes('bing.') && u.searchParams.get('mediaurl')) {
        url = u.searchParams.get('mediaurl').trim();
      } else if (host.includes('drive.google.com')) {
        const m = u.pathname.match(/\/file\/d\/([^/]+)/) || [null, u.searchParams.get('id')];
        if (m && m[1]) url = `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1600`;
      } else if (host.includes('dropbox.com')) {
        u.searchParams.delete('dl');
        u.searchParams.set('raw', '1');
        url = u.toString();
      }
    } catch (e) {}
    return url;
  },

  onBannerUrlInput(rawVal, replaceInput = false) {
    if (!this.currentChallenge) return;
    const clean = this.normalizeImageUrl(rawVal);
    this.currentChallenge.banner = clean;
    const inputEl = document.getElementById('challenge-banner');
    if (inputEl && clean && clean !== rawVal && (replaceInput || /google\.[^/]+\/imgres|bing\.[^/]+\/images|drive\.google\.com/i.test(rawVal))) {
      inputEl.value = clean;
    }
    const wrap = document.getElementById('challenge-banner-preview-wrap');
    const img = document.getElementById('challenge-banner-preview');
    const err = document.getElementById('challenge-banner-preview-err');
    if (wrap && img) {
      if (clean) {
        wrap.style.display = 'block';
        if (err) err.style.display = 'none';
        img.style.display = 'block';
        img.src = clean;
      } else {
        wrap.style.display = 'none';
      }
    }
  },

  setExamTimeMode(mode) {
    if (!this.currentChallenge) return;
    this.currentChallenge.timeMode = mode === 'global_exam' ? 'global_exam' : 'per_question';
    if (this.currentChallenge.timeMode === 'global_exam') {
      if (!this.currentChallenge.globalTimeMinutes && this.currentChallenge.globalTimeMinutes !== 0) {
        this.currentChallenge.globalTimeMinutes = 10;
      }
      this.currentChallenge.timePerQuestion = 0;
      if (Array.isArray(this.currentChallenge.questions)) {
        this.currentChallenge.questions.forEach(q => { q.timeLimit = 0; });
      }
    } else if (!this.currentChallenge.timePerQuestion) {
      this.currentChallenge.timePerQuestion = 30;
    }
    this.render();
  },

  renderWizardStep2(c, categories) {
    const timeMode = c.timeMode === 'global_exam' ? 'global_exam' : 'per_question';
    const accessMode = c.accessMode || 'public';
    const accessOptions = [
      { id: 'public', ico: '🌍', title: '1. Público', desc: 'Cualquier persona puede ver y acceder al cuestionario.' },
      { id: 'private', ico: '🔒', title: '2. Privado (Solo yo)', desc: 'Solo tú, como creador, puedes ver y editar este examen.' },
      { id: 'room_only', ico: '🔑', title: '3. Solo por Código de Sala', desc: 'Los estudiantes solo entran con el PIN de sala en vivo.' },
      { id: 'link_only', ico: '🔗', title: '4. Solo con Enlace Directo', desc: 'Solo quienes tengan el enlace exacto pueden abrirlo.' },
      { id: 'private_code', ico: '🛡️', title: '5. Privado con Código', desc: 'Pide un código secreto autorizado para desbloquearlo.' },
      { id: 'temporary', ico: '⌛', title: '6. Temporal', desc: 'Disponible solo durante el plazo de horas o días que elijas.' }
    ];

    return `
      <div class="cwiz-card">
        <div class="cwiz-card-header">
          <div class="cwiz-card-ico">
            <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Calendar/3D/calendar_3d.png" alt="" />
          </div>
          <div>
            <h2 style="font-size: 1.45rem; font-weight: 950; margin: 0 0 0.2rem 0;">Paso 2: Categoría, Fecha de Inicio, Tiempos y Visibilidad</h2>
            <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary);">Elige la materia, define el tipo de tiempo (por pregunta o global) y quién puede ver tu examen.</p>
          </div>
        </div>

        <label style="display: block; font-weight: 850; margin-bottom: 0.65rem; font-size: 0.94rem;">Selecciona la Categoría</label>
        <div class="cwiz-cat-grid">
          ${categories.map(cat => `
            <button
              type="button"
              class="cwiz-cat-tile ${c.category === cat.id ? 'selected' : ''}"
              onclick="window.CreatorView.selectWizardCategory('${cat.id}')"
            >
              <span style="font-size:1.25rem;">${cat.icon}</span>
              <span>${cat.name}</span>
            </button>
          `).join('')}
        </div>
        <select id="challenge-category" style="display:none;">
          ${categories.map(cat => `<option value="${cat.id}" ${c.category === cat.id ? 'selected' : ''}>${cat.name}</option>`).join('')}
        </select>

        <!-- Fecha de inicio + Dificultad -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
          <div style="padding: 1rem 1.15rem; border-radius: 18px; border: 2px solid rgba(14, 165, 233, 0.35); background: rgba(14, 165, 233, 0.06);">
            <label style="display:block; font-weight:850; font-size:0.88rem; margin-bottom:0.45rem;">📅 Fecha y hora de inicio (opcional)</label>
            <input
              type="datetime-local"
              id="challenge-exam-start"
              class="cwiz-input-3d"
              style="padding:0.7rem 0.9rem; font-size:0.9rem;"
              value="${this.escapeAttr(c.examStartDate || '')}"
              onchange="window.CreatorView.currentChallenge.examStartDate = this.value"
            />
            <div style="font-size:0.76rem; color:var(--text-secondary); margin-top:0.35rem;">Déjalo vacío si quieres que esté disponible de inmediato.</div>
          </div>

          <div style="padding: 1rem 1.15rem; border-radius: 18px; border: 2px solid rgba(249, 115, 22, 0.35); background: rgba(249, 115, 22, 0.06);">
            <label style="display:block; font-weight:850; font-size:0.88rem; margin-bottom:0.45rem;">🎯 Dificultad General</label>
            <select id="challenge-difficulty" class="cwiz-select-3d" onchange="window.CreatorView.currentChallenge.difficulty = this.value">
              <option value="Fácil" ${c.difficulty === 'Fácil' ? 'selected' : ''}>🟢 Fácil</option>
              <option value="Medio" ${!c.difficulty || c.difficulty === 'Medio' ? 'selected' : ''}>🟡 Medio</option>
              <option value="Difícil" ${c.difficulty === 'Difícil' ? 'selected' : ''}>🔴 Difícil</option>
            </select>
            <div style="font-size:0.76rem; color:var(--text-secondary); margin-top:0.35rem;">Nivel orientativo que aparece en la tarjeta del examen.</div>
          </div>
        </div>

        <!-- ⏱️ TIPOS DE TIEMPO (2 SABORES CON ENTRADA LIBRE DESDE EL TECLADO, SIN SONIDO) -->
        <div style="padding: 1.25rem; border-radius: 20px; border: 2px solid rgba(20, 184, 166, 0.45); background: rgba(20, 184, 166, 0.07); margin-bottom: 1.6rem;">
          <div style="font-weight:950; font-size:1.05rem; margin-bottom:0.35rem; display:flex; align-items:center; gap:0.5rem;">
            <span>⏱️</span>
            <span>Tipos de Tiempo del Examen (Silencioso, sin tic-tac)</span>
          </div>
          <p style="margin:0 0 1rem 0; font-size:0.84rem; color:var(--text-secondary);">
            Elige cómo funciona el reloj y escribe el tiempo exacto con tu teclado. El reloj es 100% silencioso para no estresar a los estudiantes.
          </p>

          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.9rem; margin-bottom: 1rem;">
            <button
              type="button"
              onclick="window.CreatorView.setExamTimeMode('per_question')"
              style="text-align:left; padding:1rem 1.15rem; border-radius:16px; cursor:pointer; border:2.5px solid ${timeMode === 'per_question' ? '#0d9488' : 'rgba(148,163,184,0.35)'}; background:${timeMode === 'per_question' ? 'rgba(20,184,166,0.16)' : 'rgba(255,255,255,0.04)'}; color:inherit; transition:all 0.15s ease;"
            >
              <div style="font-weight:950; font-size:0.96rem; margin-bottom:0.25rem;">⏱️ 1. Tiempo específico por cada pregunta</div>
              <div style="font-size:0.8rem; opacity:0.85; line-height:1.35;">Cada pregunta tiene su propio tiempo (puedes escribir un tiempo distinto para cada una en el Paso 3, ej: 7 min en la P1, 3 min en la P2).</div>
            </button>

            <button
              type="button"
              onclick="window.CreatorView.setExamTimeMode('global_exam')"
              style="text-align:left; padding:1rem 1.15rem; border-radius:16px; cursor:pointer; border:2.5px solid ${timeMode === 'global_exam' ? '#0284c7' : 'rgba(148,163,184,0.35)'}; background:${timeMode === 'global_exam' ? 'rgba(14,165,233,0.16)' : 'rgba(255,255,255,0.04)'}; color:inherit; transition:all 0.15s ease;"
            >
              <div style="font-weight:950; font-size:0.96rem; margin-bottom:0.25rem;">⏳ 2. Tiempo global para todo el examen</div>
              <div style="font-size:0.8rem; opacity:0.85; line-height:1.35;">Ej: 10 o 20 minutos totales. El estudiante administra su tiempo libremente entre todas las preguntas sin pasarse del total.</div>
            </button>
          </div>

          ${timeMode === 'per_question' ? `
            <div style="display:flex; align-items:center; gap:0.85rem; flex-wrap:wrap; padding:0.9rem 1rem; border-radius:14px; background:rgba(255,255,255,0.06); border:1.5px solid rgba(20,184,166,0.35);">
              <label style="font-weight:850; font-size:0.88rem;">Tiempo base por pregunta (escríbelo en segundos, 0 = sin límite):</label>
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <input
                  type="number"
                  id="challenge-time"
                  min="0"
                  max="7200"
                  class="cwiz-input-3d"
                  style="width:120px; padding:0.55rem 0.75rem; text-align:center; font-size:1rem; font-weight:900;"
                  value="${c.timePerQuestion !== undefined && c.timePerQuestion !== null ? c.timePerQuestion : 20}"
                  oninput="window.CreatorView.updateChallengeTime(parseInt(this.value, 10) || 0)"
                />
                <span style="font-weight:800; font-size:0.86rem;">segundos</span>
              </div>
              <span style="font-size:0.76rem; color:var(--text-secondary);">(Ej: 60 = 1 min, 180 = 3 min, 0 = ilimitado. En el Paso 3 puedes personalizar cada pregunta individualmente.)</span>
            </div>
          ` : `
            <div style="display:flex; align-items:center; gap:0.85rem; flex-wrap:wrap; padding:0.9rem 1rem; border-radius:14px; background:rgba(255,255,255,0.06); border:1.5px solid rgba(14,165,233,0.4);">
              <label style="font-weight:850; font-size:0.88rem;">Duración total del examen completo (escríbela en minutos, 0 = ilimitado):</label>
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <input
                  type="number"
                  id="challenge-global-minutes"
                  min="0"
                  max="600"
                  class="cwiz-input-3d"
                  style="width:120px; padding:0.55rem 0.75rem; text-align:center; font-size:1rem; font-weight:900;"
                  value="${c.globalTimeMinutes !== undefined && c.globalTimeMinutes !== null ? c.globalTimeMinutes : 10}"
                  oninput="window.CreatorView.currentChallenge.globalTimeMinutes = Math.max(0, parseInt(this.value, 10) || 0)"
                />
                <span style="font-weight:800; font-size:0.86rem;">minutos</span>
              </div>
              <span style="font-size:0.76rem; color:var(--text-secondary);">(Ej: si pones 10 minutos, el estudiante puede usar 5 min en la primera pregunta y 5 min en la segunda libremente.)</span>
            </div>
          `}
        </div>

        <!-- 🔐 VISIBILIDAD Y MODO DE ACCESO (LAS 6 OPCIONES COMPLETAS) -->
        <div style="padding: 1.25rem; border-radius: 20px; border: 2px solid rgba(14, 165, 233, 0.35); background: rgba(14, 165, 233, 0.05); margin-bottom: 1rem;">
          <div style="font-weight:950; font-size:1.05rem; margin-bottom:0.3rem; display:flex; align-items:center; gap:0.5rem;">
            <span>🔐</span>
            <span>Visibilidad y Modo de Acceso (6 opciones)</span>
          </div>
          <p style="margin:0 0 1rem 0; font-size:0.84rem; color:var(--text-secondary);">Elige cómo pueden ver y entrar los estudiantes a este examen:</p>

          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.75rem;">
            ${accessOptions.map(opt => {
              const sel = accessMode === opt.id;
              return `
                <button
                  type="button"
                  onclick="window.CreatorView.selectAccessMode('${opt.id}'); window.CreatorView.render();"
                  style="text-align:left; padding:0.85rem 1rem; border-radius:16px; cursor:pointer; border:2px solid ${sel ? '#0d9488' : 'rgba(148,163,184,0.32)'}; background:${sel ? 'rgba(20,184,166,0.16)' : 'rgba(255,255,255,0.04)'}; color:inherit; transition:all 0.15s ease;"
                >
                  <div style="font-weight:900; font-size:0.9rem; margin-bottom:0.2rem;">${opt.ico} ${opt.title}</div>
                  <div style="font-size:0.78rem; opacity:0.82; line-height:1.35;">${opt.desc}</div>
                </button>
              `;
            }).join('')}
          </div>

          ${accessMode === 'private_code' ? `
            <div style="margin-top:1rem; padding:0.95rem 1.1rem; border-radius:14px; border:1.5px solid #0d9488; background:rgba(20,184,166,0.08);">
              <label style="display:block; font-weight:850; font-size:0.86rem; margin-bottom:0.45rem;">🔑 Código de Acceso Secreto:</label>
              <div style="display:flex; gap:0.55rem; flex-wrap:wrap;">
                <input type="text" id="challenge-access-code" class="cwiz-input-3d" style="flex:1; min-width:180px; padding:0.6rem 0.85rem;" value="${this.escapeAttr(c.accessCode || '')}" placeholder="Ej: MTX-9482" oninput="window.CreatorView.currentChallenge.accessCode = this.value.trim()" />
                <button type="button" class="t3d-examhub-back-btn" onclick="window.CreatorView.generateRandomAccessCode(); window.CreatorView.render();">🎲 Generar Código</button>
              </div>
            </div>
          ` : ''}

          ${accessMode === 'temporary' ? `
            <div style="margin-top:1rem; padding:0.95rem 1.1rem; border-radius:14px; border:1.5px solid #f97316; background:rgba(249,115,22,0.08);">
              <label style="display:block; font-weight:850; font-size:0.86rem; margin-bottom:0.45rem;">⌛ Duración disponible antes de cerrarse:</label>
              <select id="challenge-temporal-duration" class="cwiz-select-3d" style="max-width:280px;" onchange="window.CreatorView.setTemporalDuration(this.value)">
                <option value="1h" ${c.temporalDuration === '1h' ? 'selected' : ''}>1 Hora</option>
                <option value="6h" ${c.temporalDuration === '6h' ? 'selected' : ''}>6 Horas</option>
                <option value="24h" ${!c.temporalDuration || c.temporalDuration === '24h' ? 'selected' : ''}>24 Horas (1 Día)</option>
                <option value="48h" ${c.temporalDuration === '48h' ? 'selected' : ''}>48 Horas (2 Días)</option>
                <option value="7d" ${c.temporalDuration === '7d' ? 'selected' : ''}>7 Días (1 Semana)</option>
                <option value="30d" ${c.temporalDuration === '30d' ? 'selected' : ''}>30 Días (1 Mes)</option>
              </select>
            </div>
          ` : ''}

          ${accessMode === 'link_only' ? `
            <div style="margin-top:1rem; padding:0.95rem 1.1rem; border-radius:14px; border:1.5px solid #0ea5e9; background:rgba(14,165,233,0.08);">
              <label style="display:block; font-weight:850; font-size:0.86rem; margin-bottom:0.45rem;">🔗 Enlace Directo Autorizado:</label>
              <div style="display:flex; gap:0.55rem; flex-wrap:wrap;">
                <input type="text" readonly id="challenge-direct-link" class="cwiz-input-3d" style="flex:1; min-width:200px; padding:0.6rem 0.85rem; font-size:0.85rem;" value="https://mentix-beta.vercel.app/#preview?id=${c.id}" />
                <button type="button" class="t3d-examhub-back-btn" onclick="navigator.clipboard.writeText(document.getElementById('challenge-direct-link').value); alert('✅ Enlace copiado');">📋 Copiar Enlace</button>
              </div>
            </div>
          ` : ''}
        </div>

        <!-- 🛡️ ESCUDO ANTITRAMPA Y SEGURIDAD INTEGRAL (CONFIGURACIÓN EN TODOS LOS EXÁMENES) -->
        ${(() => {
          const ac = (window.AntiCheatEngine && typeof window.AntiCheatEngine.getConfigForChallenge === 'function')
            ? window.AntiCheatEngine.getConfigForChallenge(c)
            : (c.antiCheatConfig || { enabled: true, requireFullscreen: true, detectTabSwitch: true, blockCopyPaste: true, countCopyAsCheat: true, blockDevTools: true, autoAnnul: true, maxViolations: 3 });
          return `
            <div style="padding: 1.3rem; border-radius: 20px; border: 2.5px solid rgba(139, 92, 246, 0.4); background: rgba(139, 92, 246, 0.05); margin-bottom: 1.5rem;">
              <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.85rem; border-bottom: 1.5px dashed rgba(139, 92, 246, 0.3); padding-bottom: 0.8rem;">
                <div style="display: flex; align-items: center; gap: 0.65rem;">
                  <span style="font-size: 1.6rem;">🛡️</span>
                  <div>
                    <h3 style="margin: 0; font-size: 1.15rem; font-weight: 950; display: flex; align-items: center; gap: 0.45rem;">
                      Escudo Antitrampa e Integridad Académica
                      <span class="t3d-func-pill ${ac.enabled ? 'on' : 'off'}" style="font-size: 0.72rem; padding: 0.2rem 0.55rem;">${ac.enabled ? 'PROTEGIDO' : 'DESACTIVADO'}</span>
                    </h3>
                    <p style="margin: 0.2rem 0 0; font-size: 0.82rem; color: var(--text-secondary);">
                      Activo por defecto en todos los exámenes. Monitorea en vivo a los alumnos y cuenta infracciones.
                    </p>
                  </div>
                </div>
                <label class="t3d-ios-switch">
                  <input type="checkbox" ${ac.enabled ? 'checked' : ''} onchange="window.CreatorView.onAntiCheatToggle('enabled', this.checked)">
                  <span class="t3d-ios-slider"></span>
                </label>
              </div>

              ${ac.enabled ? `
                <div style="display: flex; flex-direction: column; gap: 0.8rem;">
                  <!-- Bloqueo de Copiar / Pegar y Clic Derecho + Contar como Trampa -->
                  <div class="t3d-rand-setting-box" style="flex-direction: column; align-items: stretch; padding: 0.95rem 1.1rem; border-radius: 16px;">
                    <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 1rem;">
                      <div class="t3d-rand-setting-info">
                        <div class="t3d-rand-setting-ico">🔒</div>
                        <div>
                          <h4 class="t3d-rand-setting-title">
                            Bloquear copiar, pegar y clic derecho
                            <span class="t3d-func-pill ${ac.blockCopyPaste ? 'on' : 'off'}">${ac.blockCopyPaste ? 'BLOQUEADO' : 'PERMITIDO'}</span>
                          </h4>
                          <p class="t3d-rand-setting-desc">Impide copiar enunciados (Ctrl+C/V/X/P), seleccionar texto o abrir clic derecho.</p>
                        </div>
                      </div>
                      <label class="t3d-ios-switch">
                        <input type="checkbox" ${ac.blockCopyPaste ? 'checked' : ''} onchange="window.CreatorView.onAntiCheatToggle('blockCopyPaste', this.checked)">
                        <span class="t3d-ios-slider"></span>
                      </label>
                    </div>

                    ${ac.blockCopyPaste ? `
                      <div style="margin-top: 0.7rem; padding-top: 0.65rem; border-top: 1px dashed rgba(148,163,184,0.35); display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;">
                        <div>
                          <div style="font-weight: 850; font-size: 0.84rem; display: flex; align-items: center; gap: 0.35rem;">
                            <span>📊</span> Contar clic derecho / copiar como trampa
                            <span class="t3d-func-pill ${ac.countCopyAsCheat !== false ? 'on' : 'off'}" style="font-size: 0.7rem;">${ac.countCopyAsCheat !== false ? 'ACTIVADO' : 'INACTIVO'}</span>
                          </div>
                          <div style="font-size: 0.76rem; color: var(--text-secondary);">Cada clic derecho o Ctrl+C/V suma +1 al contador de trampas y avisa al profesor.</div>
                        </div>
                        <label class="t3d-ios-switch">
                          <input type="checkbox" ${ac.countCopyAsCheat !== false ? 'checked' : ''} onchange="window.CreatorView.onAntiCheatToggle('countCopyAsCheat', this.checked)">
                          <span class="t3d-ios-slider"></span>
                        </label>
                      </div>
                    ` : ''}
                  </div>

                  <!-- Pantalla Completa Obligatoria -->
                  <div class="t3d-rand-setting-box ${ac.requireFullscreen ? '' : 'is-off'}" style="padding: 0.85rem 1.1rem; border-radius: 16px;">
                    <div class="t3d-rand-setting-info">
                      <div class="t3d-rand-setting-ico">🖥️</div>
                      <div>
                        <h4 class="t3d-rand-setting-title">
                          Pantalla completa obligatoria
                          <span class="t3d-func-pill ${ac.requireFullscreen ? 'on' : 'off'}">${ac.requireFullscreen ? 'ACTIVADO' : 'OPCIONAL'}</span>
                        </h4>
                        <p class="t3d-rand-setting-desc">Agranda automáticamente el examen a pantalla completa y detecta si el estudiante presiona ESC o sale.</p>
                      </div>
                    </div>
                    <label class="t3d-ios-switch">
                      <input type="checkbox" ${ac.requireFullscreen ? 'checked' : ''} onchange="window.CreatorView.onAntiCheatToggle('requireFullscreen', this.checked)">
                      <span class="t3d-ios-slider"></span>
                    </label>
                  </div>

                  <!-- Detectar Cambio de Pestaña / Ventana -->
                  <div class="t3d-rand-setting-box ${ac.detectTabSwitch ? '' : 'is-off'}" style="padding: 0.85rem 1.1rem; border-radius: 16px;">
                    <div class="t3d-rand-setting-info">
                      <div class="t3d-rand-setting-ico">⚠️</div>
                      <div>
                        <h4 class="t3d-rand-setting-title">
                          Detectar cambio de pestaña / ventana
                          <span class="t3d-func-pill ${ac.detectTabSwitch ? 'on' : 'off'}">${ac.detectTabSwitch ? 'VIGILANCIA 100%' : 'APAGADO'}</span>
                        </h4>
                        <p class="t3d-rand-setting-desc">Detecta al instante si el estudiante abre otra pestaña, busca en Google o cambia de aplicación (Alt+Tab).</p>
                      </div>
                    </div>
                    <label class="t3d-ios-switch">
                      <input type="checkbox" ${ac.detectTabSwitch ? 'checked' : ''} onchange="window.CreatorView.onAntiCheatToggle('detectTabSwitch', this.checked)">
                      <span class="t3d-ios-slider"></span>
                    </label>
                  </div>

                  <!-- Anulación Automática y Tolerancia de Faltas -->
                  <div class="t3d-rand-setting-box" style="flex-direction: column; align-items: stretch; padding: 0.95rem 1.1rem; border-radius: 16px;">
                    <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 1rem;">
                      <div class="t3d-rand-setting-info">
                        <div class="t3d-rand-setting-ico">🚫</div>
                        <div>
                          <h4 class="t3d-rand-setting-title">
                            Anulación automática del examen
                            <span class="t3d-func-pill ${ac.autoAnnul ? 'on' : 'off'}">${ac.autoAnnul ? 'ANULA AUTOMÁTICAMENTE' : 'SOLO ALERTA'}</span>
                          </h4>
                          <p class="t3d-rand-setting-desc">Bloquea y anula el intento del estudiante en cuanto supera el límite de faltas.</p>
                        </div>
                      </div>
                      <label class="t3d-ios-switch">
                        <input type="checkbox" ${ac.autoAnnul ? 'checked' : ''} onchange="window.CreatorView.onAntiCheatToggle('autoAnnul', this.checked)">
                        <span class="t3d-ios-slider"></span>
                      </label>
                    </div>

                    ${ac.autoAnnul ? `
                      <div style="margin-top: 0.75rem; padding-top: 0.7rem; border-top: 1.5px dashed rgba(148,163,184,0.35); display: flex; flex-direction: column; gap: 0.6rem;">
                        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.6rem;">
                          <span style="font-size: 0.85rem; font-weight: 850;">¿Cuántas trampas permites antes de anular?</span>
                          <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <input
                              type="number"
                              min="1"
                              max="999"
                              class="t3d-rand-input-sm"
                              style="width: 88px; text-align: center; font-size: 0.95rem; font-weight: 900;"
                              value="${ac.unlimitedViolations ? '' : (ac.maxViolations || 3)}"
                              placeholder="∞"
                              ${ac.unlimitedViolations ? 'disabled' : ''}
                              onchange="window.CreatorView.onAntiCheatToggle('maxViolations', this.value)"
                            />
                            <span style="font-size: 0.8rem; font-weight: 800; opacity: 0.8;">${ac.unlimitedViolations ? 'Ilimitado (solo contar)' : 'trampas'}</span>
                          </div>
                        </div>
                        <div style="display: flex; gap: 0.4rem; flex-wrap: wrap; align-items: center;">
                          <span style="font-size: 0.75rem; font-weight: 800; color: #64748b;">Rápido:</span>
                          ${[1, 3, 5, 10].map(num => `
                            <button type="button" class="t3d-rand-btn-select-pill" style="padding: 0.22rem 0.6rem; font-size: 0.75rem; ${!ac.unlimitedViolations && ac.maxViolations === num ? 'background:#7c3aed; color:#fff; border-color:#7c3aed;' : ''}" onclick="window.CreatorView.onAntiCheatToggle('unlimitedViolations', false); window.CreatorView.onAntiCheatToggle('maxViolations', ${num})">${num}</button>
                          `).join('')}
                          <button type="button" class="t3d-rand-btn-select-pill" style="padding: 0.22rem 0.65rem; font-size: 0.75rem; ${ac.unlimitedViolations ? 'background:#0ea5e9; color:#fff; border-color:#0ea5e9;' : ''}" onclick="window.CreatorView.onAntiCheatToggle('unlimitedViolations', ${!ac.unlimitedViolations})">♾️ Ilimitado (solo contar)</button>
                        </div>
                        <div style="font-size: 0.75rem; color: var(--text-secondary); line-height: 1.35;">
                          ${ac.unlimitedViolations
                            ? '♾️ Modo contador ilimitado: nunca se anula el examen, pero cada trampa se suma y aparece en tu tabla en vivo.'
                            : `🚫 Se contarán las faltas y al llegar a <strong>${ac.maxViolations || 3}</strong> se anula el examen (el estudiante podrá salir o quedar como espectador).`}
                        </div>
                      </div>
                    ` : ''}
                  </div>

                  <!-- Bloquear DevTools y F12 -->
                  <div class="t3d-rand-setting-box ${ac.blockDevTools ? '' : 'is-off'}" style="padding: 0.85rem 1.1rem; border-radius: 16px;">
                    <div class="t3d-rand-setting-info">
                      <div class="t3d-rand-setting-ico">🔧</div>
                      <div>
                        <h4 class="t3d-rand-setting-title">
                          Bloquear consola y código fuente (F12)
                          <span class="t3d-func-pill ${ac.blockDevTools ? 'on' : 'off'}">${ac.blockDevTools ? 'BLOQUEADO' : 'PERMITIDO'}</span>
                        </h4>
                        <p class="t3d-rand-setting-desc">Detecta intentos de abrir DevTools (F12, Ctrl+Shift+I/J) o inspeccionar la página.</p>
                      </div>
                    </div>
                    <label class="t3d-ios-switch">
                      <input type="checkbox" ${ac.blockDevTools ? 'checked' : ''} onchange="window.CreatorView.onAntiCheatToggle('blockDevTools', this.checked)">
                      <span class="t3d-ios-slider"></span>
                    </label>
                  </div>
                </div>
              ` : ''}
            </div>
          `;
        })()}

        <div class="cwiz-footer-nav">
          <button type="button" class="t3d-examhub-back-btn" onclick="window.CreatorView.prevWizardStep()">
            <span>← Anterior</span>
          </button>
          <button type="button" class="cwiz-btn-next" onclick="window.CreatorView.nextWizardStep()">
            <span>Siguiente: Crear Preguntas →</span>
          </button>
        </div>
      </div>
    `;
  },

  renderWizardStep3(c, visibleQuestions, startIdx, totalCount) {
    return `
      <div class="cwiz-card">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem;">
          <div class="cwiz-card-header" style="margin:0;">
            <div class="cwiz-card-ico">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Books/3D/books_3d.png" alt="" />
            </div>
            <div>
              <h2 style="font-size: 1.45rem; font-weight: 950; margin: 0 0 0.2rem 0;">Paso 3: Preguntas del Examen (<span id="question-count">${totalCount.toLocaleString()}</span>)</h2>
              <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary);">Agrega tus preguntas manualmente, impórtalas desde un archivo o genéralas con Inteligencia Artificial.</p>
            </div>
          </div>

          <div style="display: flex; gap: 0.55rem; flex-wrap: wrap; align-items: center;">
            <button type="button" class="btn btn-primary" style="background: linear-gradient(135deg, #7209b7, #f72585); border: none; box-shadow: 0 0 14px rgba(247,37,133,0.35);" onclick="window.CreatorView.openAIModal()">
              <span>✨</span> Generar con IA
            </button>
            <button type="button" class="btn btn-outline" style="border-color: #3b82f6; color: #3b82f6;" onclick="window.CreatorView.openFileImportModal()">
              <span>📁</span> Importar Archivo
            </button>
            <button type="button" class="btn btn-outline" onclick="window.CreatorView.addQuestion('case')">
              <span>📁</span> + Caso
            </button>
            <button type="button" class="btn btn-outline" onclick="window.CreatorView.addQuestion('boolean')">
              <span>⚖️</span> + V / F
            </button>
            <button type="button" class="btn btn-cyan" onclick="window.CreatorView.addQuestion('single')">
              <span>➕</span> Agregar Pregunta
            </button>
          </div>
        </div>

        ${(c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive') ? `
          <div style="margin-bottom: 1.25rem; padding: 1rem 1.25rem; border-radius: 16px; background: linear-gradient(135deg, #eef2ff 0%, #ecfdf5 100%); border: 2px solid #818cf8; color: #1e1b4b; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;">
            <div style="display:flex; align-items:center; gap:0.75rem; flex:1; min-width:240px;">
              <span style="font-size:1.55rem;">🏛️</span>
              <div style="font-size:0.88rem; line-height:1.45;">
                <strong>Modo Dominio Institucional activo (hasta 4 opciones: A, B, C y D):</strong>
                ${this._domainThreeOptNotice ? `Se ajustaron <strong>${this._domainThreeOptNotice} pregunta(s)</strong> que tenían 4+ opciones a <strong>3 opciones</strong> conservando la respuesta correcta. ` : ''}
                Revisa o ajusta tus preguntas aquí y cuando estés listo pulsa <strong>"Siguiente: Dominio de Correo →"</strong>.
              </div>
            </div>
            <button type="button" class="cwiz-btn-next" style="padding:0.55rem 1.05rem; font-size:0.84rem;" onclick="window.CreatorView.nextWizardStep()">
              <span>Volver al Paso 4 (Dominio) →</span>
            </button>
          </div>
        ` : ''}

        ${this.renderPaginationControls(totalCount)}

        <div id="questions-list">
          ${visibleQuestions.map((q, localIdx) => this.renderQuestionCard(q, startIdx + localIdx)).join('')}
        </div>

        ${totalCount > this.pageSize ? this.renderPaginationControls(totalCount) : ''}

        <div class="cwiz-footer-nav">
          <button type="button" class="t3d-examhub-back-btn" onclick="window.CreatorView.prevWizardStep()">
            <span>← Anterior: Categoría y Fechas</span>
          </button>
          <button type="button" class="cwiz-btn-next" onclick="window.CreatorView.nextWizardStep()">
            <span>Siguiente: Dominio de Correo →</span>
          </button>
        </div>
      </div>
    `;
  },

  enforceThreeOptionsForInstitutional(c) {
    if (!c || !Array.isArray(c.questions)) return 0;
    let adjustedCount = 0;
    c.questions.forEach(q => {
      if (!q || !Array.isArray(q.options) || q.options.length <= 4) return;
      const origLen = q.options.length;
      const correctIdx = Array.isArray(q.correctAnswer)
        ? (typeof q.correctAnswer[0] === 'number' ? q.correctAnswer[0] : 0)
        : (typeof q.correctAnswer === 'number' ? q.correctAnswer : 0);
      const safeCorrect = (correctIdx >= 0 && correctIdx < origLen) ? correctIdx : 0;

      const keepIndices = new Set([safeCorrect]);
      for (let i = 0; i < origLen && keepIndices.size < 4; i++) {
        if (i !== safeCorrect) keepIndices.add(i);
      }
      const sorted = Array.from(keepIndices).sort((a, b) => a - b);
      q.options = sorted.map(idx => q.options[idx]);
      const newCorrectIdx = sorted.indexOf(safeCorrect);
      q.correctAnswer = Array.isArray(q.correctAnswer) ? [newCorrectIdx] : newCorrectIdx;
      adjustedCount++;
    });
    return adjustedCount;
  },

  getSubjectsForInstitution(groupObj) {
    if (!groupObj) return [];
    const seen = new Set();
    const list = [];
    const addSubj = (s) => {
      if (!s) return;
      const id = String(s.id || '').trim();
      const name = String(s.name || '').trim();
      if (!name) return;
      const key = (id || name).toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push({ ...s, id: id || ('subj_' + name.toLowerCase().replace(/[^a-z0-9]/g, '_')), name });
    };
    if (Array.isArray(groupObj.subjects)) groupObj.subjects.forEach(addSubj);
    try {
      const savedMap = JSON.parse(localStorage.getItem('mentix_admin_subjects_v1') || '{}');
      if (Array.isArray(savedMap[groupObj.id])) savedMap[groupObj.id].forEach(addSubj);
    } catch (e) {}
    if (this._cloudSubjectsByInst && Array.isArray(this._cloudSubjectsByInst[groupObj.id])) {
      this._cloudSubjectsByInst[groupObj.id].forEach(addSubj);
    }
    return list;
  },

  async hydrateInstitutionSubjectsFromCloud(groupObj) {
    if (!groupObj || !groupObj.id || !window.supabaseService?.client) return;
    this._cloudSubjectsByInst = this._cloudSubjectsByInst || {};
    this._cloudSubjectsFetched = this._cloudSubjectsFetched || {};
    if (this._cloudSubjectsFetched[groupObj.id]) return;
    this._cloudSubjectsFetched[groupObj.id] = true;
    try {
      const instUuid = typeof window.supabaseService.toUuid === 'function'
        ? window.supabaseService.toUuid(groupObj.id)
        : String(groupObj.id);
      const { data, error } = await window.supabaseService.client
        .from('subjects')
        .select('id,name,code,access_code,institution_id,banner_url')
        .eq('institution_id', instUuid);
      if (!error && Array.isArray(data) && data.length > 0) {
        this._cloudSubjectsByInst[groupObj.id] = data.map(s => ({
          id: s.id,
          name: s.name || 'Asignatura',
          code: s.code || s.access_code || '',
          bannerUrl: s.banner_url || ''
        }));
        if (this.currentChallenge && String(this.currentChallenge.institutionalGroupId) === String(groupObj.id)) {
          if (!this.currentChallenge.institutionalSubjectId && this._cloudSubjectsByInst[groupObj.id].length > 0) {
            this.currentChallenge.institutionalSubjectId = this._cloudSubjectsByInst[groupObj.id][0].id;
            this.currentChallenge.institutionalSubjectName = this._cloudSubjectsByInst[groupObj.id][0].name;
          }
          if (this.wizardStep === 4) this.render();
        }
      }
    } catch (e) {}
  },

  selectInstitutionalSubject(subjectId, subjectName = '') {
    if (!this.currentChallenge) return;
    this.currentChallenge.institutionalSubjectId = String(subjectId || '').trim();
    if (subjectName) {
      this.currentChallenge.institutionalSubjectName = String(subjectName).trim();
    } else if (subjectId) {
      const g = (window.appState?.adminGroups || []).find(item => item && String(item.id) === String(this.currentChallenge.institutionalGroupId));
      const hit = this.getSubjectsForInstitution(g).find(s => String(s.id) === String(subjectId));
      if (hit) this.currentChallenge.institutionalSubjectName = hit.name;
    }
    this.render();
  },

  onCustomSubjectNameInput(val) {
    if (!this.currentChallenge) return;
    this.currentChallenge.institutionalSubjectName = String(val || '').trim();
    this.currentChallenge.institutionalSubjectId = '';
  },

  setDomainAccessChoice(isInstitutional) {
    if (!this.currentChallenge) return;
    const c = this.currentChallenge;
    if (isInstitutional) {
      c.accessMode = 'institutional_exclusive';
      c.isInstitutionalExclusive = true;
      c.isPublic = false;
      c.examFormat = 'institutional_eval';
      c.maxOptions = 4;
      // Si ya existe algún grupo institucional configurado y no hay dominio elegido, preseleccionar el primero y su primera asignatura
      const groups = (window.appState?.adminGroups || []).filter(g => g && (g.institutionDomain || g.domain));
      if (!c.allowedDomain && groups.length > 0) {
        c.allowedDomain = groups[0].institutionDomain || groups[0].domain || '';
        c.institutionalGroupId = groups[0].id || '';
        c.institutionalGroupName = groups[0].name || '';
        const subjs = this.getSubjectsForInstitution(groups[0]);
        if (subjs.length > 0) {
          c.institutionalSubjectId = subjs[0].id;
          c.institutionalSubjectName = subjs[0].name;
        }
        this.hydrateInstitutionSubjectsFromCloud(groups[0]);
      }

      // Si hay preguntas con más de 3 opciones (ej. 4), ajustarlas a 3 opciones y llevar al usuario de nuevo al Paso 3 para revisarlas/arreglarlas
      const adjusted = this.enforceThreeOptionsForInstitutional(c);
      if (adjusted > 0) {
        this._domainThreeOptNotice = adjusted;
        this.wizardStep = 3;
        this.currentPage = 1;
        this.render();
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
        return;
      }
    } else {
      c.accessMode = 'public';
      c.isInstitutionalExclusive = false;
      c.isPublic = true;
      c.examFormat = 'classic';
      c.allowedDomain = '';
      c.institutionalGroupId = '';
      c.institutionalGroupName = '';
      c.institutionalSubjectId = '';
      c.institutionalSubjectName = '';
      this._domainThreeOptNotice = 0;
    }
    this.render();
  },

  selectExistingDomainGroup(groupId) {
    if (!this.currentChallenge) return;
    const g = (window.appState?.adminGroups || []).find(item => item && String(item.id) === String(groupId));
    if (!g) return;
    this.currentChallenge.accessMode = 'institutional_exclusive';
    this.currentChallenge.isInstitutionalExclusive = true;
    this.currentChallenge.isPublic = false;
    this.currentChallenge.examFormat = 'institutional_eval';
    this.currentChallenge.maxOptions = 4;
    this.currentChallenge.allowedDomain = g.institutionDomain || g.domain || '';
    this.currentChallenge.institutionalGroupId = g.id;
    this.currentChallenge.institutionalGroupName = g.name || '';
    const subjs = this.getSubjectsForInstitution(g);
    this.currentChallenge.institutionalSubjectId = subjs.length > 0 ? subjs[0].id : '';
    this.currentChallenge.institutionalSubjectName = subjs.length > 0 ? subjs[0].name : '';
    this.hydrateInstitutionSubjectsFromCloud(g);
    this.render();
  },

  onCustomDomainInput(val) {
    if (!this.currentChallenge) return;
    let d = String(val || '').trim().toLowerCase();
    if (d && !d.startsWith('@')) d = '@' + d;
    this.currentChallenge.allowedDomain = d;
    this.currentChallenge.institutionalGroupId = '';
  },

  onCustomInstNameInput(val) {
    if (!this.currentChallenge) return;
    this.currentChallenge.institutionalGroupName = String(val || '').trim();
  },

  renderWizardStep4Domain(c) {
    const isInst = !!(c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive');
    const adminGroups = (window.appState?.adminGroups || []).filter(g => g && (g.institutionDomain || g.domain));
    const currentDomain = c.allowedDomain || '';
    const currentInstName = c.institutionalGroupName || '';
    const pickedGroup = adminGroups.find(g =>
      (c.institutionalGroupId && String(g.id) === String(c.institutionalGroupId)) ||
      (currentDomain && String(g.institutionDomain || g.domain || '').toLowerCase() === String(currentDomain).toLowerCase())
    ) || null;
    if (isInst && pickedGroup) {
      this.hydrateInstitutionSubjectsFromCloud(pickedGroup);
    }
    const instSubjects = pickedGroup ? this.getSubjectsForInstitution(pickedGroup) : [];
    const currentSubjId = c.institutionalSubjectId || (instSubjects[0]?.id || '');
    const currentSubjName = c.institutionalSubjectName || (instSubjects.find(s => String(s.id) === String(currentSubjId))?.name || '');
    if (isInst && currentSubjId && !c.institutionalSubjectId) {
      c.institutionalSubjectId = currentSubjId;
      c.institutionalSubjectName = currentSubjName;
    }

    return `
      <div class="cwiz-card">
        <div style="display:flex; align-items:center; gap:0.85rem; margin-bottom:1.25rem;">
          <div style="width:52px; height:52px; border-radius:16px; background:linear-gradient(135deg,#4f46e5,#0ea5e9); display:flex; align-items:center; justify-content:center; font-size:1.7rem; color:#fff; box-shadow:0 8px 20px rgba(79,70,229,0.28);">
            🏛️
          </div>
          <div>
            <h2 style="font-size:1.45rem; font-weight:950; margin:0 0 0.2rem 0;">Paso 4: ¿Es para un dominio de correo institucional?</h2>
            <p style="margin:0; font-size:0.9rem; color:var(--text-secondary);">
              Elige si este examen será público para todos o exclusivo para estudiantes con un dominio de correo (ej. <strong>@colegio.edu.co</strong> o <strong>@outlook.com</strong>).
            </p>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(270px, 1fr)); gap:1rem; margin-bottom:1.35rem;">
          <!-- Opción NO: Público -->
          <button
            type="button"
            onclick="window.CreatorView.setDomainAccessChoice(false)"
            style="text-align:left; padding:1.35rem 1.25rem; border-radius:20px; cursor:pointer; transition:all 0.18s ease; border:2.5px solid ${!isInst ? '#4f46e5' : '#e2e8f0'}; background:${!isInst ? 'linear-gradient(135deg,#eef2ff 0%,#ffffff 100%)' : '#f8fafc'}; box-shadow:${!isInst ? '0 10px 26px rgba(79,70,229,0.16)' : 'none'};"
          >
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.65rem;">
              <span style="font-size:1.9rem;">🌐</span>
              <span style="padding:0.25rem 0.75rem; border-radius:999px; font-size:0.75rem; font-weight:900; background:${!isInst ? '#4f46e5' : '#e2e8f0'}; color:${!isInst ? '#fff' : '#475569'};">
                ${!isInst ? '✓ Seleccionado' : 'No'}
              </span>
            </div>
            <div style="font-size:1.1rem; font-weight:950; color:#0f172a; margin-bottom:0.3rem;">No — Examen Público</div>
            <div style="font-size:0.84rem; color:#475569; line-height:1.45;">
              Disponible en el catálogo general de Mentix para cualquier usuario con el modo de juego habitual.
            </div>
          </button>

          <!-- Opción SÍ: Dominio Institucional -->
          <button
            type="button"
            onclick="window.CreatorView.setDomainAccessChoice(true)"
            style="text-align:left; padding:1.35rem 1.25rem; border-radius:20px; cursor:pointer; transition:all 0.18s ease; border:2.5px solid ${isInst ? '#4f46e5' : '#e2e8f0'}; background:${isInst ? 'linear-gradient(135deg,#eef2ff 0%,#f5f3ff 100%)' : '#f8fafc'}; box-shadow:${isInst ? '0 10px 26px rgba(79,70,229,0.18)' : 'none'};"
          >
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.65rem;">
              <span style="font-size:1.9rem;">🏛️</span>
              <span style="padding:0.25rem 0.75rem; border-radius:999px; font-size:0.75rem; font-weight:900; background:${isInst ? '#4f46e5' : '#e2e8f0'}; color:${isInst ? '#fff' : '#475569'};">
                ${isInst ? '✓ Seleccionado' : 'Sí'}
              </span>
            </div>
            <div style="font-size:1.1rem; font-weight:950; color:#0f172a; margin-bottom:0.3rem;">Sí — Exclusivo para Dominio de Correo</div>
            <div style="font-size:0.84rem; color:#475569; line-height:1.45;">
              Solo los alumnos con ese dominio verán esta prueba en formato formal: <strong>solo 3 respuestas (A, B, C)</strong>, botones <strong>← Anterior / Siguiente →</strong> y mapa de preguntas.
            </div>
          </button>
        </div>

        ${isInst ? `
          <div style="background:#f8fafc; border:2px solid #c7d2fe; border-radius:20px; padding:1.35rem; margin-bottom:1.25rem;">
            <div style="font-size:0.95rem; font-weight:950; color:#312e81; margin-bottom:0.85rem; display:flex; align-items:center; gap:0.5rem;">
              <span>📧</span> Selecciona un grupo de dominio ya creado o escribe uno nuevo
            </div>

            ${adminGroups.length > 0 ? `
              <div style="margin-bottom:1rem;">
                <div style="font-size:0.78rem; font-weight:850; color:#64748b; text-transform:uppercase; margin-bottom:0.5rem;">
                  Dominios institucionales configurados:
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:0.6rem;">
                  ${adminGroups.map(g => {
                    const dom = g.institutionDomain || g.domain || '';
                    const isPicked = String(currentDomain).toLowerCase() === String(dom).toLowerCase();
                    return `
                      <button
                        type="button"
                        onclick="window.CreatorView.selectExistingDomainGroup('${this.escapeHtml(g.id)}')"
                        style="padding:0.6rem 1rem; border-radius:14px; border:2px solid ${isPicked ? '#4f46e5' : '#cbd5e1'}; background:${isPicked ? '#4f46e5' : '#ffffff'}; color:${isPicked ? '#ffffff' : '#0f172a'}; font-weight:900; font-size:0.86rem; cursor:pointer; display:inline-flex; align-items:center; gap:0.45rem;"
                      >
                        <span>🏛️</span>
                        <span>${this.escapeHtml(g.name || dom)}</span>
                        <span style="opacity:0.85; font-size:0.78rem;">(${this.escapeHtml(dom)})</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            ` : ''}

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:0.9rem; margin-bottom:1rem;">
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:850; color:#334155; margin-bottom:0.35rem;">
                  Dominio de correo autorizado *
                </label>
                <input
                  type="text"
                  id="cwiz-inst-domain-input"
                  value="${this.escapeHtml(currentDomain)}"
                  placeholder="Ej: @colegio.edu.co o @outlook.com"
                  oninput="window.CreatorView.onCustomDomainInput(this.value)"
                  style="width:100%; box-sizing:border-box; padding:0.75rem 0.95rem; border-radius:12px; border:1.5px solid #94a3b8; background:#ffffff; color:#0f172a; font-size:0.94rem; font-weight:700; outline:none;"
                />
              </div>
              <div>
                <label style="display:block; font-size:0.82rem; font-weight:850; color:#334155; margin-bottom:0.35rem;">
                  Institución *
                </label>
                <input
                  type="text"
                  id="cwiz-inst-name-input"
                  value="${this.escapeHtml(currentInstName)}"
                  placeholder="Ej: Universidad Central"
                  oninput="window.CreatorView.onCustomInstNameInput(this.value)"
                  style="width:100%; box-sizing:border-box; padding:0.75rem 0.95rem; border-radius:12px; border:1.5px solid #94a3b8; background:#ffffff; color:#0f172a; font-size:0.94rem; font-weight:700; outline:none;"
                />
              </div>
            </div>

            <!-- Selector obligatorio de Asignatura para vincular este examen -->
            <div style="background:#ffffff; border:1.5px solid #c7d2fe; border-radius:16px; padding:1.05rem 1.15rem; margin-bottom:1rem;">
              <div style="font-size:0.82rem; font-weight:900; color:#312e81; margin-bottom:0.55rem; display:flex; align-items:center; gap:0.45rem;">
                <span>📚</span> ¿A qué asignatura de esta institución vas a agregar este examen? *
              </div>
              ${instSubjects.length > 0 ? `
                <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.7rem;">
                  ${instSubjects.map(s => {
                    const isSubjPicked = String(currentSubjId) === String(s.id);
                    return `
                      <button
                        type="button"
                        onclick="window.CreatorView.selectInstitutionalSubject('${this.escapeHtml(s.id)}', '${this.escapeHtml(s.name)}')"
                        style="padding:0.48rem 0.95rem; border-radius:12px; border:2px solid ${isSubjPicked ? '#4f46e5' : '#cbd5e1'}; background:${isSubjPicked ? '#4f46e5' : '#f8fafc'}; color:${isSubjPicked ? '#ffffff' : '#0f172a'}; font-weight:850; font-size:0.84rem; cursor:pointer; display:inline-flex; align-items:center; gap:0.4rem;"
                      >
                        <span>${isSubjPicked ? '✓' : '📖'}</span>
                        <span>${this.escapeHtml(s.name)}</span>
                        ${s.code ? `<span style="opacity:0.8; font-size:0.74rem;">(${this.escapeHtml(s.code)})</span>` : ''}
                      </button>`;
                  }).join('')}
                </div>
                <select
                  id="cwiz-inst-subject-select"
                  onchange="window.CreatorView.selectInstitutionalSubject(this.value)"
                  style="width:100%; box-sizing:border-box; padding:0.7rem 0.9rem; border-radius:12px; border:1.5px solid #94a3b8; background:#ffffff; color:#0f172a; font-size:0.9rem; font-weight:750; outline:none;"
                >
                  ${instSubjects.map(s => `<option value="${this.escapeHtml(s.id)}" ${String(currentSubjId) === String(s.id) ? 'selected' : ''}>${this.escapeHtml(s.name)}${s.code ? ' (' + this.escapeHtml(s.code) + ')' : ''}</option>`).join('')}
                </select>
              ` : `
                <input
                  type="text"
                  id="cwiz-inst-subject-name-input"
                  value="${this.escapeHtml(currentSubjName)}"
                  placeholder="Escribe el nombre de la asignatura (ej: Matemáticas, Programación...)"
                  oninput="window.CreatorView.onCustomSubjectNameInput(this.value)"
                  style="width:100%; box-sizing:border-box; padding:0.72rem 0.95rem; border-radius:12px; border:1.5px solid #94a3b8; background:#ffffff; color:#0f172a; font-size:0.92rem; font-weight:700; outline:none;"
                />
                <div style="font-size:0.76rem; color:#64748b; margin-top:0.35rem;">Esta institución aún no tiene asignaturas listadas; escribe el nombre y la crearemos automáticamente al guardar.</div>
              `}
            </div>

            <div style="padding:0.85rem 1rem; border-radius:14px; background:#ecfdf5; border:1.5px solid #a7f3d0; color:#065f46; font-size:0.84rem; font-weight:750; line-height:1.45;">
              ✅ <strong>Formato de Prueba Institucional activo:</strong> Al iniciar el examen, los estudiantes de este dominio verán una interfaz limpia de evaluación con <strong>exactamente 3 opciones de respuesta (A, B, C)</strong>, botones <strong>← Anterior</strong> y <strong>Siguiente →</strong>, temporizador y panel lateral de navegación.
            </div>
          </div>
        ` : ''}

        <div class="cwiz-footer-nav">
          <button type="button" class="t3d-examhub-back-btn" onclick="window.CreatorView.prevWizardStep()">
            <span>← Anterior: Preguntas</span>
          </button>
          <button type="button" class="cwiz-btn-next" onclick="window.CreatorView.saveChallenge()">
            <span>🚀 Guardar y Continuar al Paso 5 →</span>
          </button>
        </div>
      </div>
    `;
  },

  renderWizardStep4() {
    const pub = this.lastPublishedChallenge || this.currentChallenge || {};
    const qTotal = Array.isArray(pub.questions) ? pub.questions.length : 0;
    const dateInfo = (pub.examStartDate || pub.examEndDate)
      ? `📅 ${pub.examStartDate ? 'Inicio: ' + pub.examStartDate.replace('T', ' ') : ''}${pub.examStartDate && pub.examEndDate ? ' • ' : ''}${pub.examEndDate ? 'Cierre: ' + pub.examEndDate.replace('T', ' ') : ''}`
      : '♾️ Disponible de inmediato sin fecha límite';

    return `
      <div class="cwiz-card" style="text-align:center;">
        <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" style="width:74px; height:74px; object-fit:contain; margin: 0 auto 0.75rem; filter: drop-shadow(0 10px 18px rgba(245,158,11,0.4));" alt="" />
        <h2 style="font-size: 1.85rem; font-weight: 950; margin: 0 0 0.4rem 0;">¡Examen Listo y Publicado!</h2>
        ${pub.isInstitutionalExclusive && pub.institutionalSubjectName ? `
          <div style="display:inline-flex; align-items:center; gap:0.5rem; margin:0.25rem auto 0.85rem; padding:0.48rem 1.05rem; border-radius:999px; background:#ecfdf5; border:1.5px solid #86efac; color:#15803d; font-size:0.86rem; font-weight:850;">
            <span>✅</span>
            <span>Guardado automáticamente en <strong>${this.escapeHtml(pub.institutionalGroupName || pub.allowedDomain || 'Institución')}</strong> → <strong>${this.escapeHtml(pub.institutionalSubjectName)}</strong></span>
          </div>
        ` : ''}
        <p style="font-size: 1rem; color: var(--text-secondary); margin: 0 0 0.8rem 0;">
          <strong>"${this.escapeHtml(pub.title || 'Tu Examen')}"</strong> se guardó con <strong>${qTotal} pregunta${qTotal === 1 ? '' : 's'}</strong> en <strong>${this.escapeHtml(pub.categoryName || 'General')}</strong>.
        </p>
        <div style="display:inline-flex; padding:0.4rem 0.95rem; border-radius:999px; background:rgba(139,92,246,0.12); border:1.5px solid rgba(139,92,246,0.35); font-size:0.82rem; font-weight:800; margin-bottom: 0.75rem;">
          ${dateInfo}
        </div>

        <div class="cwiz-finish-grid">
          <!-- Opción 1: Crear Sala (con explicación clara de la diferencia entre Proyectar y Celular) -->
          <div class="cwiz-action-card is-room">
            <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Television/3D/television_3d.png" style="width:52px; height:52px; object-fit:contain;" alt="" />
            <h3 style="margin:0; font-size:1.2rem; font-weight:950;">Crear Sala en Vivo (Con código PIN)</h3>
            <p style="margin:0; font-size:0.82rem; color:var(--text-secondary); line-height:1.4;">Crea una sala grupal con un PIN para tus alumnos. Elige cómo quieres presentarlo:</p>
            <div style="display:flex; flex-direction:column; gap:0.75rem; width:100%; margin-top:0.45rem; text-align:left;">
              <div>
                <button type="button" class="cwiz-btn-next" style="background:linear-gradient(180deg,#fb923c,#ea580c); box-shadow:inset 0 2px 0 rgba(255,255,255,0.45),0 6px 0 #9a3412; width:100%; justify-content:center;" onclick="window.CreatorView.finishActionHostRoom('presented')">
                  <span>📺 Proyectar en Pantalla (Estilo Kahoot)</span>
                </button>
                <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.3rem; line-height:1.35;">
                  Tú proyectas las preguntas en el televisor o video beam del salón. Todos ven la misma pregunta al mismo tiempo y desde su celular solo marcan la respuesta.
                </div>
              </div>
              <div>
                <button type="button" class="t3d-rand-btn-preview" style="width:100%; justify-content:center;" onclick="window.CreatorView.finishActionHostRoom('normal')">
                  <span>📱 Examen Individual en Celulares</span>
                </button>
                <div style="font-size:0.75rem; color:var(--text-secondary); margin-top:0.3rem; line-height:1.35;">
                  Cada estudiante abre el examen completo en su propio celular o PC y avanza a su ritmo (con preguntas mezcladas y antitrampa) mientras tú ves sus notas y trampas en vivo.
                </div>
              </div>
            </div>
          </div>

          <!-- Opción 2: Jugar Solo -->
          <div class="cwiz-action-card is-solo">
            <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Video%20game/3D/video_game_3d.png" style="width:52px; height:52px; object-fit:contain;" alt="" />
            <h3 style="margin:0; font-size:1.2rem; font-weight:950;">Jugar Solo (Sin sala)</h3>
            <p style="margin:0; font-size:0.83rem; color:var(--text-secondary); line-height:1.45;">
              Presentas el examen tú mismo en este dispositivo, sin crear sala ni generar código PIN. Ideal para probar cómo quedó antes de aplicarlo a tus estudiantes.
            </p>
            <button type="button" class="t3d-btn t3d-btn-emerald" style="width:100%; justify-content:center; margin-top:auto;" onclick="window.CreatorView.finishActionPlaySolo()">
              <span>▶️ Jugar Ahora</span>
            </button>
          </div>

          <!-- Opción 3: Volver a Página de Inicio -->
          <div class="cwiz-action-card is-home">
            <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/House/3D/house_3d.png" style="width:52px; height:52px; object-fit:contain;" alt="" />
            <h3 style="margin:0; font-size:1.2rem; font-weight:950;">Página de Inicio</h3>
            <p style="margin:0; font-size:0.83rem; color:var(--text-secondary); line-height:1.45;">
              Tu examen ya quedó guardado en Mentix. Regresa al inicio o a tu panel docente para asignarlo a un grupo o lanzarlo más adelante cuando lo necesites.
            </p>
            <button type="button" class="t3d-btn t3d-btn-primary" style="width:100%; justify-content:center; margin-top:auto;" onclick="window.CreatorView.finishActionGoHome()">
              <span>🏠 Volver al Inicio</span>
            </button>
          </div>
        </div>

        <div style="display:flex; justify-content:center; gap:0.85rem; flex-wrap:wrap; margin-top:1.75rem; padding-top:1.25rem; border-top:2px dashed rgba(148,163,184,0.25);">
          <button type="button" class="t3d-btn-details-badge" style="padding:0.55rem 1.1rem; font-size:0.86rem; background:linear-gradient(135deg,#7c3aed,#9333ea); border-color:#6d28d9; color:#fff;" onclick="window.CreatorView.finishActionOpenAntiCheat()">
            <span>🛡️ Configurar Escudo Antitrampa</span>
          </button>
          <button type="button" class="t3d-btn-details-badge" style="padding:0.55rem 1.1rem; font-size:0.86rem;" onclick="window.CreatorView.finishActionOpenRandomize()">
            <span>⚙️ Configurar Aleatorización Inteligente</span>
          </button>
          <button type="button" class="t3d-examhub-back-btn" onclick="window.CreatorView.startNewWizardExam()">
            <span>➕ Crear Otro Examen</span>
          </button>
        </div>
      </div>
    `;
  },

  render(existingChallenge = null) {
    const container = document.getElementById('view-creator');
    if (!container) return;

    if (!this.currentChallenge || existingChallenge) {
      this.resetForm(existingChallenge);
    }

    return this.renderExamWizard(container);

    const c = this.currentChallenge;
    const categories = window.appState.categories;
    const totalCount = c.questions ? c.questions.length : 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / this.pageSize));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    if (this.currentPage < 1) this.currentPage = 1;
    const startIdx = (this.currentPage - 1) * this.pageSize;
    const endIdx = Math.min(startIdx + this.pageSize, totalCount);
    const visibleQuestions = c.questions ? c.questions.slice(startIdx, endIdx) : [];

    container.innerHTML = `
      <div style="max-width: 950px; margin: 0 auto; padding: 2rem 1.25rem 5rem;">
        <!-- Header -->
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 2rem;">
          <div>
            <button class="btn btn-outline" style="padding: 0.4rem 0.8rem; font-size: 0.85rem; margin-bottom: 0.5rem;" onclick="window.CreatorView.handleBackNav()">
              ← Volver
            </button>
            <h1 style="font-size: 2.2rem; display: flex; align-items: center; gap: 0.6rem;">
              <span class="glow-text-cyan">🎯</span> Estudio de Creación de Retos
            </h1>
            <p style="color: var(--text-secondary);">Diseña cuestionarios competitivos, rápidos y multimedia para tus clases o amigos.</p>
          </div>

          <div style="display: flex; gap: 0.6rem; flex-wrap: wrap; align-items: center;">
            <button class="btn btn-primary" style="background: linear-gradient(135deg, #7209b7, #f72585); border: none; box-shadow: 0 0 15px rgba(247,37,133,0.35);" onclick="window.CreatorView.openAIModal()">
              <span>✨</span> Generar con IA
            </button>
            <button class="btn btn-outline" style="border-color: #3b82f6; color: #60a5fa;" onclick="window.CreatorView.openFileImportModal()">
              <span>📁</span> Importar Archivo
            </button>
            <button class="btn btn-outline" onclick="window.CreatorView.exportChallenge()">
              <span>💾</span> Exportar .mentix
            </button>
            <button class="btn btn-danger" style="background: rgba(239, 68, 68, 0.18); border: 1px solid #ef4444; color: #fca5a5; display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.65rem 1rem; border-radius: var(--border-radius-md); font-weight: 700; cursor: pointer; transition: all 0.2s;" onmouseover="this.style.background='#ef4444'; this.style.color='#fff';" onmouseout="this.style.background='rgba(239, 68, 68, 0.18)'; this.style.color='#fca5a5';" onclick="window.CreatorView.deleteCurrentChallenge()">
              <span>🗑️</span> Borrar Examen
            </button>
            <button class="btn btn-primary btn-lg" onclick="window.CreatorView.saveChallenge()">
              <span>🚀</span> Publicar Reto
            </button>
          </div>
        </div>

        <!-- Ajustes Principales del Reto -->
        <div class="glass-panel" style="padding: 2rem; margin-bottom: 2.5rem;">
          <h2 style="font-size: 1.3rem; margin-bottom: 1.25rem; display: flex; align-items: center; gap: 0.5rem;">
            <span>⚙️</span> Información General del Reto
          </h2>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem; margin-bottom: 1.25rem;">
            <div>
              <label style="display: block; font-weight: 700; margin-bottom: 0.5rem; font-size: 0.9rem;">Nombre del Reto *</label>
              <input 
                type="text" 
                id="challenge-title" 
                value="${c.title}" 
                placeholder="Ej: Torneo de Historia & Geografía Universal"
                style="width: 100%; padding: 0.75rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 1rem; outline: none;"
                onchange="window.CreatorView.currentChallenge.title = this.value"
              />
            </div>

            <div>
              <label style="display: block; font-weight: 700; margin-bottom: 0.5rem; font-size: 0.9rem;">Categoría</label>
              <select 
                id="challenge-category" 
                style="width: 100%; padding: 0.75rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 1rem; outline: none;"
                onchange="(function(sel){ const cat = (window.appState.categories||[]).find(c=>c.id===sel.value); window.CreatorView.currentChallenge.category = sel.value; window.CreatorView.currentChallenge.categoryName = cat ? cat.name : 'General'; })(this)"
              >
                ${categories.map(cat => `
                  <option value="${cat.id}" ${c.category === cat.id ? 'selected' : ''}>${cat.icon} ${cat.name}</option>
                `).join('')}
              </select>
            </div>
          </div>

          <div style="margin-bottom: 1.25rem;">
            <label style="display: block; font-weight: 700; margin-bottom: 0.5rem; font-size: 0.9rem;">Descripción Breve (máx. 2 renglones)</label>
            <textarea 
              id="challenge-desc" 
              rows="2" 
              maxlength="160"
              placeholder="Explica en máximo 2 renglones de qué trata el reto..."
              style="width: 100%; padding: 0.75rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.95rem; line-height: 1.45; outline: none; resize: none; overflow: hidden;"
              onkeydown="window.CreatorView.handleBriefDescKeydown(event, this)"
              oninput="window.CreatorView.handleBriefDescInput(this)"
            >${this.escapeHtml(this.sanitizeBriefDescription(c.description || '', 160))}</textarea>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
            <div>
              <label style="display: block; font-weight: 700; margin-bottom: 0.5rem; font-size: 0.9rem;">Dificultad</label>
              <select 
                id="challenge-difficulty" 
                style="width: 100%; padding: 0.65rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary);"
                onchange="window.CreatorView.currentChallenge.difficulty = this.value"
              >
                <option value="Fácil" ${c.difficulty === 'Fácil' ? 'selected' : ''}>🟢 Fácil</option>
                <option value="Medio" ${c.difficulty === 'Medio' ? 'selected' : ''}>🟡 Medio</option>
                <option value="Difícil" ${c.difficulty === 'Difícil' ? 'selected' : ''}>🔴 Difícil</option>
              </select>
            </div>

            <div>
              <label style="display: block; font-weight: 700; margin-bottom: 0.5rem; font-size: 0.9rem;">Tiempo estándar (seg)</label>
              <select 
                id="challenge-time" 
                style="width: 100%; padding: 0.65rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary);"
                onchange="window.CreatorView.updateChallengeTime(parseInt(this.value, 10))"
              >
                <option value="0" ${c.timePerQuestion === 0 ? 'selected' : ''}>⏳ Sin tiempo (Sin límite)</option>
                <option value="10" ${c.timePerQuestion === 10 ? 'selected' : ''}>10 segundos</option>
                <option value="15" ${c.timePerQuestion === 15 ? 'selected' : ''}>15 segundos</option>
                <option value="20" ${c.timePerQuestion === 20 || c.timePerQuestion === undefined ? 'selected' : ''}>20 segundos</option>
                <option value="30" ${c.timePerQuestion === 30 ? 'selected' : ''}>30 segundos</option>
                <option value="60" ${c.timePerQuestion === 60 ? 'selected' : ''}>60 segundos</option>
                <option value="90" ${c.timePerQuestion === 90 ? 'selected' : ''}>90 segundos</option>
                <option value="120" ${c.timePerQuestion === 120 ? 'selected' : ''}>120 segundos</option>
              </select>
            </div>

            <div>
              <label style="display: block; font-weight: 700; margin-bottom: 0.5rem; font-size: 0.9rem;">Imagen de Portada (URL o Subir)</label>
              <div style="display: flex; gap: 0.4rem; align-items: center;">
                <input 
                  type="text" 
                  id="challenge-banner" 
                  value="${c.banner || ''}" 
                  placeholder="https://... o sube una imagen"
                  style="flex: 1; padding: 0.65rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.85rem;"
                  onchange="window.CreatorView.currentChallenge.banner = this.value"
                  oninput="window.CreatorView.currentChallenge.banner = this.value"
                />
                <input type="file" id="challenge-banner-file" accept="image/*" style="display:none;" onchange="window.CreatorView.handleChallengeBannerUpload(this.files)" />
                <button type="button" class="btn btn-outline" style="padding: 0.55rem 0.75rem; font-size: 0.8rem; font-weight: 700; white-space: nowrap;" onclick="document.getElementById('challenge-banner-file').click()">
                  📷 Subir
                </button>
              </div>
            </div>
          </div>

          <!-- Entidad (Opcional) -->
          <div style="margin-top: 1.25rem; padding: 1rem 1.15rem; border-radius: 12px; border: 1.5px dashed rgba(0,245,212,0.3); background: rgba(0,245,212,0.04);">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.85rem;">
              <span style="font-size: 1.1rem;">🏫</span>
              <span style="font-weight: 800; font-size: 0.95rem; color: var(--text-primary);">Entidad</span>
              <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 500;">(opcional) — aparece en la esquina de la tarjeta</span>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
              <div>
                <label style="display: block; font-weight: 700; margin-bottom: 0.4rem; font-size: 0.85rem; color: var(--text-secondary);">Nombre de la Entidad</label>
                <input 
                  type="text"
                  id="challenge-entity-name"
                  value="${c.entityName || ''}"
                  placeholder="Ej: Colegio San José"
                  style="width: 100%; padding: 0.65rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.88rem; outline: none; box-sizing: border-box;"
                  oninput="window.CreatorView.currentChallenge.entityName = this.value"
                />
              </div>
              <div>
                <label style="display: block; font-weight: 700; margin-bottom: 0.4rem; font-size: 0.85rem; color: var(--text-secondary);">Logo de la Entidad (URL o Subir Imagen)</label>
                <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                  <input 
                    type="text"
                    id="challenge-entity-logo"
                    value="${c.entityLogo || ''}"
                    placeholder="https://... o sube una imagen"
                    style="flex: 1; min-width: 160px; padding: 0.65rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.85rem; outline: none;"
                    oninput="window.CreatorView.currentChallenge.entityLogo = this.value; const prev=document.getElementById('entity-logo-preview'); if(prev) prev.src = this.value || '';"
                  />
                  <label class="btn btn-outline" style="padding: 0.55rem 0.85rem; font-size: 0.82rem; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; margin: 0;">
                    <span>📁</span> Subir Logo
                    <input 
                      type="file" 
                      accept="image/*" 
                      style="display: none;" 
                      onchange="window.CreatorView.handleEntityLogoUpload(this.files[0])"
                    />
                  </label>
                  <div style="width: 44px; height: 44px; border-radius: 10px; border: 1.5px solid var(--border-color); background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 2px;">
                    <img 
                      id="entity-logo-preview"
                      src="${c.entityLogo || ''}"
                      alt="logo"
                      style="width: 100%; height: 100%; object-fit: contain; display: ${c.entityLogo ? 'block' : 'none'};"
                      onerror="this.style.display='none'"
                      onload="this.style.display='block'"
                    />
                  </div>
                </div>
                <span style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.3rem; display: block;">
                  ✨ Al subir el logo, Mentix remueve automáticamente fondos blancos para que quede como PNG transparente perfecto.
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 🛡️ Visibilidad y Modo de Acceso del Cuestionario -->
        <div class="glass-panel" style="padding: 1.75rem 2rem; margin-bottom: 2.5rem; border: 1.5px solid rgba(0, 245, 212, 0.25); background: linear-gradient(180deg, rgba(16, 24, 45, 0.8) 0%, rgba(10, 16, 32, 0.95) 100%); border-radius: var(--border-radius-lg); box-shadow: 0 10px 30px rgba(0,0,0,0.4);">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.65rem; flex-wrap: wrap; gap: 0.5rem;">
            <h2 style="font-size: 1.35rem; margin: 0; display: flex; align-items: center; gap: 0.65rem; color: #ffffff;">
              <span style="font-size: 1.45rem;">🔐</span> Visibilidad y Modo de Acceso
            </h2>
            <span class="badge-tag" style="background: rgba(0, 245, 212, 0.15); border: 1px solid var(--neon-cyan); color: var(--neon-cyan); font-weight: 800; font-size: 0.82rem; padding: 0.3rem 0.8rem; border-radius: 9999px;">
              Configuración de Acceso
            </span>
          </div>
          <p style="color: var(--text-secondary); font-size: 0.94rem; margin: 0 0 1.35rem 0; line-height: 1.5;">
            Configura cómo los estudiantes y la comunidad podrán ver y acceder a este cuestionario:
          </p>

          <!-- Cuadrícula con las 6 Opciones -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1rem; margin-bottom: 1.25rem;" id="creator-access-modes-grid">
            
            <!-- 1. Público -->
            <div 
              class="creator-access-card ${(c.accessMode || 'public') === 'public' ? 'selected' : ''}" 
              id="opt-access-public"
              onclick="window.CreatorView.selectAccessMode('public')"
              style="padding: 1.1rem 1.25rem; border-radius: 14px; border: 2px solid ${(c.accessMode || 'public') === 'public' ? 'var(--neon-cyan)' : 'var(--border-color)'}; background: ${(c.accessMode || 'public') === 'public' ? 'rgba(0, 245, 212, 0.12)' : 'var(--bg-card)'}; cursor: pointer; transition: all 0.2s ease; box-shadow: ${(c.accessMode || 'public') === 'public' ? '0 0 15px rgba(0, 245, 212, 0.25)' : 'none'};"
            >
              <div style="display: flex; align-items: flex-start; gap: 0.85rem;">
                <span style="font-size: 1.6rem; line-height: 1;">🌍</span>
                <div>
                  <div style="font-weight: 900; font-size: 1rem; color: #ffffff; margin-bottom: 0.25rem;">
                    1. 🌍 Público
                  </div>
                  <div style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.4;">
                    Cualquier persona puede ver y acceder al cuestionario.
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. Privado -->
            <div 
              class="creator-access-card ${c.accessMode === 'private' ? 'selected' : ''}" 
              id="opt-access-private"
              onclick="window.CreatorView.selectAccessMode('private')"
              style="padding: 1.1rem 1.25rem; border-radius: 14px; border: 2px solid ${c.accessMode === 'private' ? 'var(--neon-cyan)' : 'var(--border-color)'}; background: ${c.accessMode === 'private' ? 'rgba(0, 245, 212, 0.12)' : 'var(--bg-card)'}; cursor: pointer; transition: all 0.2s ease; box-shadow: ${c.accessMode === 'private' ? '0 0 15px rgba(0, 245, 212, 0.25)' : 'none'};"
            >
              <div style="display: flex; align-items: flex-start; gap: 0.85rem;">
                <span style="font-size: 1.6rem; line-height: 1;">🔒</span>
                <div>
                  <div style="font-weight: 900; font-size: 1rem; color: #ffffff; margin-bottom: 0.25rem;">
                    2. 🔒 Privado
                  </div>
                  <div style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.4;">
                    Solo el creador puede ver el cuestionario.
                  </div>
                </div>
              </div>
            </div>

            <!-- 3. Acceso por código de sala -->
            <div 
              class="creator-access-card ${c.accessMode === 'room_only' ? 'selected' : ''}" 
              id="opt-access-room_only"
              onclick="window.CreatorView.selectAccessMode('room_only')"
              style="padding: 1.1rem 1.25rem; border-radius: 14px; border: 2px solid ${c.accessMode === 'room_only' ? 'var(--neon-cyan)' : 'var(--border-color)'}; background: ${c.accessMode === 'room_only' ? 'rgba(0, 245, 212, 0.12)' : 'var(--bg-card)'}; cursor: pointer; transition: all 0.2s ease; box-shadow: ${c.accessMode === 'room_only' ? '0 0 15px rgba(0, 245, 212, 0.25)' : 'none'};"
            >
              <div style="display: flex; align-items: flex-start; gap: 0.85rem;">
                <span style="font-size: 1.6rem; line-height: 1;">🔑</span>
                <div>
                  <div style="font-weight: 900; font-size: 1rem; color: #ffffff; margin-bottom: 0.25rem;">
                    3. 🔑 Acceso por código de sala
                  </div>
                  <div style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.4;">
                    Los usuarios que tengan el código pueden entrar a la sala, pero no pueden ver el cuestionario.
                  </div>
                </div>
              </div>
            </div>

            <!-- 4. Acceso por enlace -->
            <div 
              class="creator-access-card ${c.accessMode === 'link_only' ? 'selected' : ''}" 
              id="opt-access-link_only"
              onclick="window.CreatorView.selectAccessMode('link_only')"
              style="padding: 1.1rem 1.25rem; border-radius: 14px; border: 2px solid ${c.accessMode === 'link_only' ? 'var(--neon-cyan)' : 'var(--border-color)'}; background: ${c.accessMode === 'link_only' ? 'rgba(0, 245, 212, 0.12)' : 'var(--bg-card)'}; cursor: pointer; transition: all 0.2s ease; box-shadow: ${c.accessMode === 'link_only' ? '0 0 15px rgba(0, 245, 212, 0.25)' : 'none'};"
            >
              <div style="display: flex; align-items: flex-start; gap: 0.85rem;">
                <span style="font-size: 1.6rem; line-height: 1;">🔗</span>
                <div>
                  <div style="font-weight: 900; font-size: 1rem; color: #ffffff; margin-bottom: 0.25rem;">
                    4. 🔗 Acceso por enlace
                  </div>
                  <div style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.4;">
                    Solo se puede acceder al cuestionario mediante su enlace directo.
                  </div>
                </div>
              </div>
            </div>

            <!-- 5. Privado con código o enlace -->
            <div 
              class="creator-access-card ${c.accessMode === 'private_code' ? 'selected' : ''}" 
              id="opt-access-private_code"
              onclick="window.CreatorView.selectAccessMode('private_code')"
              style="padding: 1.1rem 1.25rem; border-radius: 14px; border: 2px solid ${c.accessMode === 'private_code' ? 'var(--neon-cyan)' : 'var(--border-color)'}; background: ${c.accessMode === 'private_code' ? 'rgba(0, 245, 212, 0.12)' : 'var(--bg-card)'}; cursor: pointer; transition: all 0.2s ease; box-shadow: ${c.accessMode === 'private_code' ? '0 0 15px rgba(0, 245, 212, 0.25)' : 'none'};"
            >
              <div style="display: flex; align-items: flex-start; gap: 0.85rem;">
                <span style="font-size: 1.6rem; line-height: 1;">🛡️</span>
                <div>
                  <div style="font-weight: 900; font-size: 1rem; color: #ffffff; margin-bottom: 0.25rem;">
                    5. 🛡️ Privado con código o enlace
                  </div>
                  <div style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.4;">
                    El cuestionario es privado y no aparece públicamente; solo pueden verlo quienes tengan el código de acceso o el enlace autorizado.
                  </div>
                </div>
              </div>
            </div>

            <!-- 6. Temporal -->
            <div 
              class="creator-access-card ${c.accessMode === 'temporary' ? 'selected' : ''}" 
              id="opt-access-temporary"
              onclick="window.CreatorView.selectAccessMode('temporary')"
              style="padding: 1.1rem 1.25rem; border-radius: 14px; border: 2px solid ${c.accessMode === 'temporary' ? 'var(--neon-cyan)' : 'var(--border-color)'}; background: ${c.accessMode === 'temporary' ? 'rgba(0, 245, 212, 0.12)' : 'var(--bg-card)'}; cursor: pointer; transition: all 0.2s ease; box-shadow: ${c.accessMode === 'temporary' ? '0 0 15px rgba(0, 245, 212, 0.25)' : 'none'};"
            >
              <div style="display: flex; align-items: flex-start; gap: 0.85rem;">
                <span style="font-size: 1.6rem; line-height: 1;">⌛</span>
                <div>
                  <div style="font-weight: 900; font-size: 1rem; color: #ffffff; margin-bottom: 0.25rem;">
                    6. ⌛ Temporal
                  </div>
                  <div style="font-size: 0.86rem; color: var(--text-secondary); line-height: 1.4;">
                    El cuestionario está disponible durante un tiempo determinado y después deja de estar accesible.
                  </div>
                </div>
              </div>
            </div>

          </div>

          <!-- Alerta Importante requerida: Modo 5 -->
          <div 
            id="access-mode-5-note" 
            style="margin-top: 1rem; padding: 1rem 1.35rem; border-radius: 12px; background: rgba(255, 209, 102, 0.12); border: 1.5px solid #ffd166; color: #ffe6a7; font-weight: 800; font-size: 0.95rem; display: flex; align-items: center; gap: 0.75rem;"
          >
            <span style="font-size: 1.4rem;">🔐</span>
            <span><strong>Importante:</strong> en el modo 5, sin el código o el enlace no se puede entrar ni ver el cuestionario. 🔐</span>
          </div>

          <!-- Campo de Código de Acceso (para Modo 5) -->
          <div id="access-code-config-box" style="display: ${c.accessMode === 'private_code' ? 'block' : 'none'}; margin-top: 1.25rem; padding: 1.1rem 1.35rem; border-radius: 12px; background: rgba(0, 245, 212, 0.06); border: 1.5px solid rgba(0, 245, 212, 0.35);">
            <label style="display: block; font-weight: 800; margin-bottom: 0.45rem; font-size: 0.92rem; color: var(--neon-cyan);">
              🔑 Código de Acceso Privado (requerido para ingresar):
            </label>
            <div style="display: flex; gap: 0.65rem; align-items: center; max-width: 480px;">
              <input 
                type="text" 
                id="challenge-access-code"
                value="${c.accessCode || ''}"
                placeholder="Ej: MTX-9482"
                style="flex: 1; padding: 0.7rem 0.95rem; border-radius: 8px; background: var(--bg-card); border: 1.5px solid var(--neon-cyan); color: #ffffff; font-weight: 800; font-size: 1.05rem; letter-spacing: 0.05em; outline: none;"
                oninput="window.CreatorView.currentChallenge.accessCode = this.value.trim()"
              />
              <button 
                type="button" 
                class="btn btn-outline" 
                style="padding: 0.7rem 1.1rem; font-size: 0.88rem; font-weight: 800; white-space: nowrap;"
                onclick="window.CreatorView.generateRandomAccessCode()"
              >
                🎲 Generar Código
              </button>
            </div>
            <span style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.45rem; display: block;">
              Los alumnos que intenten abrir este cuestionario deberán ingresar este código exacto para desbloquearlo.
            </span>
          </div>

          <!-- Selector de Tiempo para Modo 6 (Temporal) -->
          <div id="access-temporal-config-box" style="display: ${c.accessMode === 'temporary' ? 'block' : 'none'}; margin-top: 1.25rem; padding: 1.1rem 1.35rem; border-radius: 12px; background: rgba(255, 107, 0, 0.08); border: 1.5px solid rgba(255, 107, 0, 0.35);">
            <label style="display: block; font-weight: 800; margin-bottom: 0.45rem; font-size: 0.92rem; color: #ff9e00;">
              ⌛ Duración disponible del cuestionario antes de que deje de estar accesible:
            </label>
            <select 
              id="challenge-temporal-duration"
              style="padding: 0.7rem 1rem; border-radius: 8px; background: var(--bg-card); border: 1.5px solid #ff9e00; color: #ffffff; font-weight: 700; outline: none; min-width: 280px;"
              onchange="window.CreatorView.setTemporalDuration(this.value)"
            >
              <option value="1h" ${c.temporalDuration === '1h' ? 'selected' : ''}>1 Hora</option>
              <option value="6h" ${c.temporalDuration === '6h' ? 'selected' : ''}>6 Horas</option>
              <option value="24h" ${!c.temporalDuration || c.temporalDuration === '24h' ? 'selected' : ''}>24 Horas (1 Día)</option>
              <option value="48h" ${c.temporalDuration === '48h' ? 'selected' : ''}>48 Horas (2 Días)</option>
              <option value="7d" ${c.temporalDuration === '7d' ? 'selected' : ''}>7 Días (1 Semana)</option>
              <option value="30d" ${c.temporalDuration === '30d' ? 'selected' : ''}>30 Días (1 Mes)</option>
            </select>
            <span style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.45rem; display: block;">
              Al cumplirse el plazo, el cuestionario dejará de estar accesible automáticamente.
            </span>
          </div>

          <!-- Enlace Directo para Modo 4 (Enlace) -->
          <div id="access-link-config-box" style="display: ${c.accessMode === 'link_only' ? 'block' : 'none'}; margin-top: 1.25rem; padding: 1.1rem 1.35rem; border-radius: 12px; background: rgba(0, 180, 216, 0.08); border: 1.5px solid rgba(0, 180, 216, 0.35);">
            <label style="display: block; font-weight: 800; margin-bottom: 0.45rem; font-size: 0.92rem; color: #38bdf8;">
              🔗 Enlace Directo de Acceso Autorizado:
            </label>
            <div style="display: flex; gap: 0.65rem; align-items: center; max-width: 600px;">
              <input 
                type="text" 
                readonly
                id="challenge-direct-link"
                value="https://mentix-beta.vercel.app/#preview?id=${c.id}"
                style="flex: 1; padding: 0.7rem 0.95rem; border-radius: 8px; background: rgba(0,0,0,0.5); border: 1px solid var(--border-color); color: #38bdf8; font-size: 0.88rem; outline: none;"
              />
              <button 
                type="button" 
                class="btn btn-outline" 
                style="padding: 0.7rem 1.1rem; font-size: 0.88rem; font-weight: 800; white-space: nowrap;"
                onclick="navigator.clipboard.writeText(document.getElementById('challenge-direct-link').value); alert('✅ ¡Enlace directo copiado al portapapeles!');"
              >
                📋 Copiar Enlace
              </button>
            </div>
            <span style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.45rem; display: block;">
              Solo los usuarios que tengan este enlace directo podrán acceder al cuestionario.
            </span>
          </div>

        </div>

        <!-- Lista de Preguntas -->
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem; flex-wrap: wrap; gap: 0.75rem;">
          <h2 style="font-size: 1.4rem; display: flex; align-items: center; gap: 0.5rem; margin: 0;">
            <span>📋</span> Preguntas del Reto (<span id="question-count">${totalCount.toLocaleString()}</span>)
          </h2>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center;">
            <button class="btn btn-outline" onclick="window.CreatorView.addQuestion('case')" style="border-color: #00f5d4; color: #00f5d4; font-weight: 800; box-shadow: 0 0 10px rgba(0,245,212,0.25);">
              <span>📁</span> + Caso Práctico
            </button>
            <button class="btn btn-outline" onclick="window.CreatorView.addQuestion('boolean')">
              <span>⚖️</span> + V / F
            </button>
            <button class="btn btn-cyan" onclick="window.CreatorView.addQuestion('single')">
              <span>➕</span> Agregar Pregunta
            </button>
          </div>
        </div>

        ${(c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive') ? `
          <div style="margin-bottom: 1.25rem; padding: 1rem 1.25rem; border-radius: 16px; background: linear-gradient(135deg, #eef2ff 0%, #ecfdf5 100%); border: 2px solid #818cf8; color: #1e1b4b; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem;">
            <div style="display:flex; align-items:center; gap:0.75rem; flex:1; min-width:240px;">
              <span style="font-size:1.55rem;">🏛️</span>
              <div style="font-size:0.88rem; line-height:1.45;">
                <strong>Modo Dominio Institucional activo (hasta 4 opciones: A, B, C y D):</strong>
                ${this._domainThreeOptNotice ? `Se ajustaron <strong>${this._domainThreeOptNotice} pregunta(s)</strong> que tenían 4+ opciones a <strong>3 opciones</strong> conservando la respuesta correcta. ` : ''}
                Revisa o ajusta tus preguntas aquí y cuando estés listo pulsa <strong>"Siguiente: Dominio de Correo →"</strong>.
              </div>
            </div>
            <button type="button" class="cwiz-btn-next" style="padding:0.55rem 1.05rem; font-size:0.84rem;" onclick="window.CreatorView.nextWizardStep()">
              <span>Volver al Paso 4 (Dominio) →</span>
            </button>
          </div>
        ` : ''}

        ${this.renderPaginationControls(totalCount)}

        <div id="questions-list">
          ${visibleQuestions.map((q, localIdx) => this.renderQuestionCard(q, startIdx + localIdx)).join('')}
        </div>

        ${totalCount > this.pageSize ? this.renderPaginationControls(totalCount) : ''}

        </div>
      </div>
    `;

    this.autoResizeAllTextareas();
  },

  renderPaginationControls(totalCount) {
    if (!totalCount || totalCount <= this.pageSize) return '';
    const totalPages = Math.ceil(totalCount / this.pageSize);
    const p = Math.max(1, Math.min(this.currentPage, totalPages));
    const start = (p - 1) * this.pageSize + 1;
    const end = Math.min(p * this.pageSize, totalCount);

    return `
      <div class="creator-pagination-bar" style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; background: var(--bg-card); padding: 0.75rem 1rem; border-radius: var(--border-radius-md); border: 1px solid var(--border-color); margin-bottom: 1.25rem;">
        <div style="font-size: 0.9rem; color: var(--text-secondary); font-weight: 600;">
          Mostrando preguntas <strong style="color: var(--neon-cyan);">${start.toLocaleString()} - ${end.toLocaleString()}</strong> de <strong style="color: var(--text-primary);">${totalCount.toLocaleString()}</strong>
        </div>
        <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.85rem;" ${p <= 1 ? 'disabled style="opacity: 0.4; pointer-events: none;"' : ''} onclick="window.CreatorView.changePage(${p - 1})">
            ◀ Anterior
          </button>
          <span style="font-weight: 700; font-size: 0.9rem; padding: 0 0.5rem; color: var(--text-primary);">
            Página ${p} de ${totalPages}
          </span>
          <button type="button" class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.85rem;" ${p >= totalPages ? 'disabled style="opacity: 0.4; pointer-events: none;"' : ''} onclick="window.CreatorView.changePage(${p + 1})">
            Siguiente ▶
          </button>
          <div style="display: flex; align-items: center; gap: 0.35rem; margin-left: 0.5rem;">
            <span style="font-size: 0.8rem; color: var(--text-muted);">Ir a pregunta:</span>
            <input type="number" min="1" max="${totalCount}" placeholder="#" style="width: 75px; padding: 0.3rem 0.5rem; border-radius: 6px; background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.85rem; font-weight: 700; text-align: center;" onkeydown="if(event.key==='Enter'){ window.CreatorView.jumpToQuestion(parseInt(this.value)); }" />
          </div>
        </div>
      </div>
    `;
  },

  changePage(newPage) {
    const totalPages = Math.ceil(this.currentChallenge.questions.length / this.pageSize);
    this.currentPage = Math.max(1, Math.min(newPage, totalPages));
    this.render();
    const qList = document.getElementById('questions-list');
    if (qList) qList.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  jumpToQuestion(qNum) {
    if (!qNum || isNaN(qNum)) return;
    const qIdx = Math.max(0, Math.min(qNum - 1, this.currentChallenge.questions.length - 1));
    this.currentPage = Math.floor(qIdx / this.pageSize) + 1;
    this.render();
    setTimeout(() => {
      const card = document.getElementById('q-card-' + qIdx);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.outline = '2px solid var(--neon-cyan)';
        setTimeout(() => { card.style.outline = ''; }, 1800);
      }
    }, 120);
  },

  renderQuestionCard(q, idx) {
    const isCase = q.type === 'case';
    const isText = q.type === 'text';
    const isOpen = q.type === 'open';
    const isMulti = q.type === 'multi';
    const isPoll = q.type === 'poll';
    const isBool = q.type === 'boolean';

    return `
      <div class="question-item-card" id="q-card-${idx}">
        <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
            <span style="background: var(--neon-cyan); color: #0b0f19; font-weight: 900; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.9rem;">
              ${idx + 1}
            </span>
            <span style="font-weight: 800; font-size: 1.05rem;">Pregunta ${idx + 1}</span>

            <!-- Selector Interactivo de Tipo de Pregunta -->
            <select 
              class="question-type-select" 
              style="padding: 0.3rem 0.75rem; border-radius: 9999px; background: rgba(0, 245, 212, 0.12); color: var(--neon-cyan); border: 1.5px solid var(--neon-cyan); font-size: 0.82rem; font-weight: 700; cursor: pointer; outline: none; transition: all 0.2s;"
              onchange="window.CreatorView.changeQuestionType(${idx}, this.value)"
              title="Cambiar formato de esta pregunta"
            >
              <option value="single" ${q.type === 'single' || !q.type ? 'selected' : ''} style="background: var(--bg-card); color: var(--text-primary);">🔘 Selección Múltiple</option>
              <option value="case" ${isCase ? 'selected' : ''} style="background: var(--bg-card); color: var(--text-primary);">📁 Caso Práctico / Situacional</option>
              <option value="boolean" ${isBool ? 'selected' : ''} style="background: var(--bg-card); color: var(--text-primary);">⚖️ Verdadero / Falso</option>
              <option value="multi" ${isMulti ? 'selected' : ''} style="background: var(--bg-card); color: var(--text-primary);">☑️ Varias Respuestas</option>
              <option value="text" ${isText ? 'selected' : ''} style="background: var(--bg-card); color: var(--text-primary);">✍️ Respuesta Corta</option>
              <option value="open" ${isOpen ? 'selected' : ''} style="background: var(--bg-card); color: var(--text-primary);">💬 Respuesta Abierta</option>
              <option value="poll" ${isPoll ? 'selected' : ''} style="background: var(--bg-card); color: var(--text-primary);">📊 Encuesta / Votación</option>
            </select>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.85rem;">
              <span>⏱️</span>
              ${this.currentChallenge?.timeMode === 'global_exam' ? `
                <span style="padding:0.25rem 0.6rem; border-radius:8px; background:rgba(14,165,233,0.16); color:#0284c7; font-weight:850; font-size:0.78rem;">⏳ Tiempo global (${this.currentChallenge.globalTimeMinutes || 0} min)</span>
              ` : `
                <input
                  type="number"
                  min="0"
                  max="7200"
                  title="Escribe el tiempo para esta pregunta (0 = sin límite)"
                  value="${q.timeLimit !== undefined && q.timeLimit !== null ? q.timeLimit : 20}"
                  style="width: 74px; padding: 0.25rem 0.45rem; border-radius: 8px; background: var(--bg-card); color: var(--text-primary); border: 1.5px solid var(--border-color); font-weight: 850; text-align: center;"
                  oninput="window.CreatorView.updateQuestionParam(${idx}, 'timeLimit', Math.max(0, parseInt(this.value, 10) || 0))"
                />
                <span style="font-size:0.78rem; font-weight:800; opacity:0.8;">seg (0=∞)</span>
              `}
            </div>

            <div style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.85rem;">
              <span>🏆</span>
              <select 
                style="padding: 0.25rem 0.5rem; border-radius: 6px; background: var(--bg-card); color: var(--text-primary); border: 1px solid var(--border-color);"
                onchange="window.CreatorView.updateQuestionParam(${idx}, 'points', parseInt(this.value))"
              >
                <option value="1000" ${q.points === 1000 ? 'selected' : ''}>1.000 pts</option>
                <option value="2000" ${q.points === 2000 ? 'selected' : ''}>2.000 pts (Doble)</option>
                <option value="0" ${q.points === 0 || isPoll ? 'selected' : ''}>Sin puntos</option>
              </select>
            </div>

            <button class="btn btn-outline" style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" onclick="window.CreatorView.duplicateQuestion(${idx})">
              📋 Duplicar
            </button>
            <button class="btn btn-danger" style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" onclick="window.CreatorView.removeQuestion(${idx})">
              🗑️
            </button>
          </div>
        </div>

        ${isCase ? `
          <!-- Bloque de Caso Práctico (Situacional) -->
          <div style="background: linear-gradient(145deg, rgba(15, 23, 42, 0.95), rgba(30, 27, 75, 0.5)); border: 2px solid #00f5d4; border-radius: var(--border-radius-md); padding: 1.25rem; margin-bottom: 1.25rem; box-shadow: 0 8px 30px rgba(0, 245, 212, 0.15);">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; margin-bottom: 0.9rem; border-bottom: 1px solid rgba(0,245,212,0.25); padding-bottom: 0.65rem;">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="font-size: 1.25rem;">📁</span>
                <span style="font-weight: 900; font-size: 1rem; color: #00f5d4; text-transform: uppercase; letter-spacing: 0.5px;">Estructura del Caso Práctico</span>
              </div>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.CreatorView.loadCaseStudyExample(${idx})" style="border-color: #00f5d4; color: #00f5d4; font-size: 0.78rem; font-weight: 800; padding: 0.3rem 0.75rem; background: rgba(0,245,212,0.12); border-radius: 8px;" title="Cargar caso práctico de ejemplo">
                📋 Cargar Ejemplo DIAN (Aduanas)
              </button>
            </div>

            <!-- Título del Caso -->
            <div style="margin-bottom: 0.9rem;">
              <label style="display: block; font-weight: 800; font-size: 0.85rem; color: var(--neon-cyan); margin-bottom: 0.35rem;">
                🏷️ Título del Caso Práctico:
              </label>
              <input 
                type="text" 
                placeholder="Ej: Caso práctico: Control aduanero y evasión de obligaciones tributarias"
                value="${this.escapeAttr(q.caseTitle || '')}"
                style="width: 100%; padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1.5px solid var(--border-color); color: #ffffff; font-weight: 700; font-size: 0.95rem; outline: none; box-sizing: border-box;"
                oninput="window.CreatorView.updateQuestionCaseTitle(${idx}, this.value)"
                onfocus="this.style.borderColor='var(--neon-cyan)'"
                onblur="this.style.borderColor='var(--border-color)'"
              />
            </div>

            <!-- Contexto y Hechos -->
            <div>
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.35rem;">
                <label style="font-weight: 800; font-size: 0.85rem; color: #cbd5e1;">
                  📖 Hechos, antecedentes y descripción de la situación (Contexto del caso):
                </label>
                <span style="font-size: 0.74rem; color: #fbbf24; font-weight: 700;">⚠️ Máximo 2 párrafos normales · Sin viñetas ni listas</span>
              </div>
              <textarea 
                id="creator-case-context-${idx}"
                class="creator-case-context-textarea"
                rows="5"
                placeholder="Redacta el caso en 1 o máximo 2 párrafos normales de texto corrido (sin viñetas, guiones ni listas numeradas)..."
                style="width: 100%; min-height: 110px; padding: 0.75rem 0.9rem; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1.5px solid ${this.validateProseFormat(q.caseContext, 2, 'El caso práctico') ? '#ef4444' : 'var(--border-color)'}; color: #ffffff; font-size: 0.9rem; line-height: 1.45; outline: none; resize: vertical; font-family: inherit; box-sizing: border-box;"
                oninput="window.CreatorView.updateQuestionCaseContext(${idx}, this.value)"
                onfocus="this.style.borderColor='var(--neon-cyan)'"
                onblur="window.CreatorView.updateQuestionCaseContext(${idx}, this.value)"
              >${this.escapeHtml(q.caseContext || '')}</textarea>
              <div id="creator-case-format-status-${idx}" style="margin-top: 0.35rem; font-size: 0.78rem; font-weight: 700; ${this.validateProseFormat(q.caseContext, 2, 'El caso práctico') ? 'color: #f87171;' : 'color: #34d399;'}">
                ${(() => {
                  const err = this.validateProseFormat(q.caseContext, 2, 'El caso práctico');
                  if (err) return '🚫 Debes volver a revisar: ' + this.escapeHtml(err) + ' (No te dejará publicar así).';
                  const pCount = (q.caseContext || '').replace(/\r\n/g, '\n').trim().split(/\n+/).map(s => s.trim()).filter(Boolean).length;
                  return pCount > 0 ? '✅ Formato válido (' + pCount + '/2 párrafos normales, sin viñetas).' : '';
                })()}
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Enunciado de la pregunta (Textarea autoexpandible para que preguntas extensas se lean completas) -->
        <div style="margin-bottom: 1rem;">
          ${isCase ? `
            <label style="display: block; font-weight: 800; font-size: 0.88rem; color: #00f5d4; margin-bottom: 0.4rem;">
              ❓ Pregunta derivada del caso práctico:
            </label>
          ` : ''}
          <textarea 
            class="creator-question-textarea"
            rows="2" 
            placeholder="${isCase ? 'Escribe aquí la pregunta basada en el caso...' : 'Escribe aquí la pregunta...'}" 
            style="width: 100%; min-height: 58px; padding: 0.85rem 1rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 2px solid var(--border-color); color: var(--text-primary); font-size: 1.05rem; font-weight: 700; outline: none; resize: vertical; line-height: 1.45; font-family: inherit; overflow: hidden; box-sizing: border-box;"
            oninput="window.CreatorView.updateQuestionText(${idx}, this.value); window.CreatorView.autoResizeTextarea(this);"
            onfocus="this.style.borderColor='var(--neon-cyan)'"
            onblur="this.style.borderColor='var(--border-color)'"
          >${this.escapeHtml(q.text)}</textarea>
        </div>

        <!-- Adjunto Multimedia (Imagen, Audio o Video) -->
        <div style="display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: center; margin-bottom: 1.25rem; background: rgba(0,0,0,0.25); padding: 0.6rem 0.85rem; border-radius: var(--border-radius-md);">
          <span style="font-size: 0.85rem; color: var(--text-secondary); font-weight: 600;">🖼️ Multimedia opcional:</span>
          <select 
            style="padding: 0.3rem 0.6rem; border-radius: 6px; background: var(--bg-card); color: var(--text-primary); border: 1px solid var(--border-color); font-size: 0.85rem;"
            onchange="window.CreatorView.updateQuestionParam(${idx}, 'mediaType', this.value)"
          >
            <option value="none" ${q.mediaType === 'none' ? 'selected' : ''}>Ninguno</option>
            <option value="image" ${q.mediaType === 'image' ? 'selected' : ''}>Imagen (URL)</option>
            <option value="audio" ${q.mediaType === 'audio' ? 'selected' : ''}>Audio (Clip)</option>
            <option value="video" ${q.mediaType === 'video' ? 'selected' : ''}>Video (Embed)</option>
          </select>

          ${q.mediaType !== 'none' ? `
            <input 
              type="text" 
              id="q_media_${idx}"
              placeholder="Pega la URL de la ${q.mediaType}..."
              value="${this.escapeAttr(q.media || '')}"
              style="flex: 1; min-width: 200px; padding: 0.35rem 0.65rem; border-radius: 6px; background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.85rem;"
              onchange="window.CreatorView.updateQuestionParam(${idx}, 'media', this.value)"
            />
            ${q.mediaType === 'image' ? `
              <input type="file" id="q_media_file_${idx}" accept="image/*" style="display:none;" onchange="window.CreatorView.handleQuestionMediaUpload(${idx}, this.files)" />
              <button type="button" class="btn btn-outline" style="padding: 0.3rem 0.65rem; font-size: 0.78rem;" onclick="document.getElementById('q_media_file_${idx}').click()">
                📷 Subir
              </button>
            ` : ''}
          ` : ''}
        </div>

        <!-- Opciones de Respuesta según el Tipo de Pregunta -->
        ${isOpen ? `
          <div style="background: rgba(0,0,0,0.3); border-radius: var(--border-radius-md); padding: 1.25rem; border: 1.5px dashed #a855f7;">
            <div style="font-weight: 800; font-size: 1.05rem; margin-bottom: 0.35rem; color: #c084fc; display: flex; align-items: center; gap: 0.5rem;">
              <span>💬</span> Pregunta / Respuesta Abierta (Estilo Mentix)
            </div>
            <p style="font-size: 0.88rem; color: var(--text-secondary); margin: 0 0 0.75rem; line-height: 1.45;">
              Los estudiantes responderán con sus propias palabras, ideas o reflexiones. Todas las respuestas aparecerán en tiempo real como un muro de tarjetas en la pantalla del profesor o presentador.
            </p>
            <div style="display: flex; align-items: center; gap: 0.6rem; font-size: 0.82rem; color: var(--neon-cyan); background: rgba(0, 245, 212, 0.08); padding: 0.55rem 0.85rem; border-radius: 8px; border: 1px solid rgba(0, 245, 212, 0.2);">
              <span>⚡</span> Otorga puntos por participación automáticamente a cada respuesta enviada.
            </div>
          </div>
        ` : isText ? `
          <div style="background: rgba(0,0,0,0.3); border-radius: var(--border-radius-md); padding: 1.25rem; border: 1px dashed var(--neon-cyan);">
            <label style="display: block; font-weight: 700; font-size: 0.95rem; margin-bottom: 0.5rem; color: var(--neon-cyan);">
              ✍️ Respuesta(s) correcta(s) aceptada(s):
            </label>
            <input 
              type="text" 
              placeholder="Escribe la respuesta esperada (ej: Ludwig van Beethoven, Beethoven)"
              value="${this.escapeAttr(Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.join(', ') : (q.correctAnswer || ''))}"
              style="width: 100%; padding: 0.75rem 1rem; border-radius: var(--border-radius-md); background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); font-weight: 600; font-size: 1rem; outline: none;"
              oninput="window.CreatorView.updateAcceptedAnswers(${idx}, this.value)"
            />
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.45rem;">
              💡 Separa con comas las variantes válidas. La corrección automática no distingue mayúsculas, minúsculas ni tildes.
            </div>
          </div>
        ` : isPoll ? `
          <div style="margin-bottom: 0.5rem; font-size: 0.85rem; color: #a78bfa; font-weight: 700; display: flex; align-items: center; gap: 0.4rem;">
            <span>📊</span> En una encuesta no hay respuestas incorrectas. Todos los votos de los participantes se registrarán.
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.75rem;">
            ${(q.options || []).map((opt, optIdx) => `
              <div style="display: flex; align-items: center; gap: 0.5rem; background: rgba(0,0,0,0.3); border-radius: var(--border-radius-md); padding: 0.5rem; border: 1px solid rgba(167, 139, 250, 0.4);">
                <div 
                  style="width: 38px; height: 38px; border-radius: 8px; border: 2px solid rgba(167, 139, 250, 0.5); background: rgba(167, 139, 250, 0.15); color: #c4b5fd; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; flex-shrink: 0;"
                >
                  ${this.getOptionShape(opt, optIdx)}
                </div>

                <textarea 
                  class="creator-option-textarea"
                  rows="1"
                  placeholder="Opción ${optIdx + 1} de encuesta"
                  style="flex: 1; min-height: 38px; padding: 0.45rem 0.6rem; border-radius: 6px; background: transparent; border: none; color: var(--text-primary); font-weight: 600; font-size: 0.95rem; outline: none; resize: vertical; font-family: inherit; line-height: 1.35; word-break: break-word; overflow: hidden; box-sizing: border-box;"
                  oninput="window.CreatorView.updateOptionText(${idx}, ${optIdx}, this.value); window.CreatorView.autoResizeTextarea(this);"
                >${this.escapeHtml(opt.text)}</textarea>
              </div>
            `).join('')}
          </div>
        ` : isMulti ? `
          <div style="margin-bottom: 0.5rem; font-size: 0.85rem; color: var(--neon-cyan); font-weight: 700; display: flex; align-items: center; gap: 0.4rem;">
            <span>☑️</span> Haz clic en los botones para marcar una o más respuestas correctas (se iluminarán en verde):
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.75rem;">
            ${(q.options || []).map((opt, optIdx) => {
              const isCorr = Array.isArray(q.correctAnswer) ? q.correctAnswer.includes(optIdx) : (q.correctAnswer === optIdx);
              return `
              <div style="display: flex; align-items: center; gap: 0.5rem; background: rgba(0,0,0,0.3); border-radius: var(--border-radius-md); padding: 0.5rem; border: 1.5px solid ${isCorr ? 'var(--neon-emerald)' : 'var(--border-color)'};">
                <button 
                  type="button" 
                  title="${isCorr ? 'Desmarcar como correcta' : 'Marcar como correcta'}"
                  onclick="window.CreatorView.toggleMultiCorrectAnswer(${idx}, ${optIdx})"
                  style="width: 38px; height: 38px; border-radius: 8px; border: 2px solid ${isCorr ? 'var(--neon-emerald)' : 'rgba(255,255,255,0.2)'}; background: ${isCorr ? 'var(--neon-emerald)' : 'transparent'}; color: ${isCorr ? '#0b0f19' : 'white'}; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; cursor: pointer; transition: var(--transition-bounce); flex-shrink: 0;"
                >
                  ${isCorr ? '✓' : this.getOptionShape(opt, optIdx)}
                </button>

                <textarea 
                  class="creator-option-textarea"
                  rows="1"
                  placeholder="Opción ${optIdx + 1}"
                  style="flex: 1; min-height: 38px; padding: 0.45rem 0.6rem; border-radius: 6px; background: transparent; border: none; color: var(--text-primary); font-weight: 600; font-size: 0.95rem; outline: none; resize: vertical; font-family: inherit; line-height: 1.35; word-break: break-word; overflow: hidden; box-sizing: border-box;"
                  oninput="window.CreatorView.updateOptionText(${idx}, ${optIdx}, this.value); window.CreatorView.autoResizeTextarea(this);"
                >${this.escapeHtml(opt.text)}</textarea>
              </div>
            `}).join('')}
          </div>
        ` : isCase ? `
          <!-- Opciones A, B, C, D para Caso Práctico (Verticales y cómodas para textos extensos) -->
          <div style="margin-bottom: 0.65rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem;">
            <span style="font-weight: 800; font-size: 0.88rem; color: #00f5d4;">
              🔘 Alternativas de actuación / decisión (A, B, C, D) — Haz clic en una letra para marcarla como correcta:
            </span>
            <span style="font-size: 0.82rem; font-weight: 900; color: #10b981; background: rgba(16, 185, 129, 0.16); padding: 0.25rem 0.75rem; border-radius: 9999px; border: 1px solid rgba(16, 185, 129, 0.45);">
              Respuesta correcta: Opción ${['A', 'B', 'C', 'D'][q.correctAnswer !== undefined ? q.correctAnswer : 0]}
            </span>
          </div>

          <div style="display: flex; flex-direction: column; gap: 0.75rem;">
            ${(q.options || []).map((opt, optIdx) => {
              const letter = ['A', 'B', 'C', 'D'][optIdx] || (optIdx + 1);
              const isCorr = q.correctAnswer === optIdx;
              return `
                <div style="display: flex; align-items: flex-start; gap: 0.75rem; background: rgba(0,0,0,0.35); border-radius: 12px; padding: 0.75rem 0.95rem; border: 2px solid ${isCorr ? '#10b981' : 'rgba(255,255,255,0.1)'}; box-shadow: ${isCorr ? '0 0 15px rgba(16,185,129,0.25)' : 'none'}; transition: all 0.2s;">
                  <button 
                    type="button" 
                    title="${isCorr ? 'Opción correcta' : 'Marcar como opción correcta'}"
                    onclick="window.CreatorView.setCorrectAnswer(${idx}, ${optIdx})"
                    style="width: 42px; height: 42px; border-radius: 10px; border: 2px solid ${isCorr ? '#10b981' : 'rgba(255,255,255,0.25)'}; background: ${isCorr ? '#10b981' : 'rgba(255,255,255,0.06)'}; color: ${isCorr ? '#0b0f19' : '#ffffff'}; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; font-weight: 900; cursor: pointer; flex-shrink: 0; margin-top: 2px; transition: transform 0.15s;"
                    onmouseenter="this.style.transform='scale(1.08)'"
                    onmouseleave="this.style.transform='scale(1)'"
                  >
                    ${isCorr ? '✓ ' + letter : letter}
                  </button>

                  <textarea 
                    class="creator-option-textarea"
                    rows="2"
                    placeholder="Opción ${letter}..."
                    style="flex: 1; min-height: 50px; padding: 0.45rem 0.6rem; border-radius: 6px; background: transparent; border: none; color: var(--text-primary); font-weight: 600; font-size: 0.92rem; outline: none; resize: vertical; font-family: inherit; line-height: 1.45; word-break: break-word; box-sizing: border-box;"
                    oninput="window.CreatorView.updateOptionText(${idx}, ${optIdx}, this.value); window.CreatorView.autoResizeTextarea(this);"
                  >${this.escapeHtml(opt.text)}</textarea>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <!-- Selección Múltiple o Verdadero/Falso (1 correcta) -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0.75rem;">
            ${(q.options || []).map((opt, optIdx) => `
              <div style="display: flex; align-items: center; gap: 0.5rem; background: rgba(0,0,0,0.3); border-radius: var(--border-radius-md); padding: 0.5rem; border: 1px solid ${q.correctAnswer === optIdx ? 'var(--neon-emerald)' : 'var(--border-color)'};">
                <button 
                  type="button" 
                  title="Marcar como respuesta correcta"
                  onclick="window.CreatorView.setCorrectAnswer(${idx}, ${optIdx})"
                  style="width: 38px; height: 38px; border-radius: 8px; border: 2px solid ${q.correctAnswer === optIdx ? 'var(--neon-emerald)' : 'rgba(255,255,255,0.2)'}; background: ${q.correctAnswer === optIdx ? 'var(--neon-emerald)' : 'transparent'}; color: ${q.correctAnswer === optIdx ? '#0b0f19' : 'white'}; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; cursor: pointer; transition: var(--transition-bounce); flex-shrink: 0;"
                >
                  ${q.correctAnswer === optIdx ? '✓' : this.getOptionShape(opt, optIdx)}
                </button>

                <textarea 
                  class="creator-option-textarea"
                  rows="1"
                  placeholder="Opción ${optIdx + 1}"
                  style="flex: 1; min-height: 38px; padding: 0.45rem 0.6rem; border-radius: 6px; background: transparent; border: none; color: var(--text-primary); font-weight: 600; font-size: 0.95rem; outline: none; resize: vertical; font-family: inherit; line-height: 1.35; word-break: break-word; overflow: hidden; box-sizing: border-box;"
                  oninput="window.CreatorView.updateOptionText(${idx}, ${optIdx}, this.value); window.CreatorView.autoResizeTextarea(this);"
                >${this.escapeHtml(opt.text)}</textarea>
              </div>
            `).join('')}
          </div>
        `}

        ${isCase ? `
          <!-- Justificación y Normativa de Referencia para Caso Práctico -->
          <div style="background: rgba(16, 185, 129, 0.08); border: 1.5px solid rgba(16, 185, 129, 0.4); border-radius: var(--border-radius-md); padding: 1.15rem 1.25rem; margin-top: 1.25rem;">
            <div style="margin-bottom: 0.85rem;">
              <label style="display: block; font-weight: 800; font-size: 0.88rem; color: #10b981; margin-bottom: 0.35rem;">
                💡 Justificación de la respuesta correcta y análisis de las demás:
              </label>
              <textarea 
                rows="4"
                placeholder="Explica detalladamente por qué la opción seleccionada es la correcta y el fundamento de la decisión legal/analítica..."
                style="width: 100%; min-height: 75px; padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(0,0,0,0.35); border: 1px solid rgba(16,185,129,0.35); color: #ffffff; font-size: 0.88rem; line-height: 1.5; outline: none; resize: vertical; font-family: inherit; box-sizing: border-box;"
                oninput="window.CreatorView.updateQuestionExplanation(${idx}, this.value)"
                onfocus="this.style.borderColor='#10b981'"
                onblur="this.style.borderColor='rgba(16,185,129,0.35)'"
              >${this.escapeHtml(q.explanation || '')}</textarea>
            </div>

            <div>
              <label style="display: block; font-weight: 800; font-size: 0.88rem; color: #94a3b8; margin-bottom: 0.35rem;">
                📜 Normativa de referencia / Marco legal / Fuente:
              </label>
              <input 
                type="text" 
                placeholder="Ej: Decreto 1165 de 2019, sus modificaciones y la regulación aduanera vigente."
                value="${this.escapeAttr(q.referenceNorm || '')}"
                style="width: 100%; padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.15); color: #ffffff; font-size: 0.88rem; outline: none; box-sizing: border-box;"
                oninput="window.CreatorView.updateQuestionReferenceNorm(${idx}, this.value)"
                onfocus="this.style.borderColor='var(--neon-cyan)'"
                onblur="this.style.borderColor='rgba(255,255,255,0.15)'"
              />
            </div>
          </div>
        ` : ''}
      </div>
    `;
  },

  updateChallengeTime(val) {
    const parsed = isNaN(val) ? 20 : val;
    if (!this.currentChallenge) return;
    this.currentChallenge.timePerQuestion = parsed;
    if (Array.isArray(this.currentChallenge.questions)) {
      this.currentChallenge.questions.forEach(q => {
        if (parsed === 0 || q.timeLimit === undefined || q.timeLimit === null) {
          q.timeLimit = parsed;
        }
      });
    }
    this.render();
  },

  updateQuestionCaseTitle(idx, val) {
    if (this.currentChallenge?.questions?.[idx]) {
      this.currentChallenge.questions[idx].caseTitle = val;
    }
  },

  updateQuestionCaseContext(idx, val) {
    if (this.currentChallenge?.questions?.[idx]) {
      this.currentChallenge.questions[idx].caseContext = val;
    }
    const err = this.validateProseFormat(val, 2, 'El caso práctico');
    const ta = document.getElementById(`creator-case-context-${idx}`);
    if (ta) {
      ta.style.borderColor = err ? '#ef4444' : 'var(--border-color)';
    }
    const statusEl = document.getElementById(`creator-case-format-status-${idx}`);
    if (statusEl) {
      if (err) {
        statusEl.style.color = '#f87171';
        statusEl.textContent = `🚫 Debes volver a revisar: ${err} (No te dejará publicar así).`;
      } else {
        const pCount = String(val || '').replace(/\r\n/g, '\n').trim().split(/\n+/).map(s => s.trim()).filter(Boolean).length;
        statusEl.style.color = '#34d399';
        statusEl.textContent = pCount > 0 ? `✅ Formato válido (${pCount}/2 párrafos normales, sin viñetas).` : '';
      }
    }
  },

  updateQuestionExplanation(idx, val) {
    if (this.currentChallenge?.questions?.[idx]) {
      this.currentChallenge.questions[idx].explanation = val;
    }
  },

  updateQuestionReferenceNorm(idx, val) {
    if (this.currentChallenge?.questions?.[idx]) {
      this.currentChallenge.questions[idx].referenceNorm = val;
    }
  },

  loadCaseStudyExample(idx) {
    const q = this.currentChallenge?.questions?.[idx];
    if (!q) return;
    q.type = 'case';
    q.caseTitle = 'Caso práctico: Control aduanero y evasión de obligaciones tributarias';
    q.caseContext = `Una empresa colombiana denominada TecnoImport S. A. S., dedicada a la comercialización de computadores, celulares y dispositivos electrónicos, realiza operaciones de importación desde diferentes países. Durante los últimos meses incrementó el volumen de sus compras, pero sus declaraciones aduaneras presentan valores inferiores a los registrados en las facturas comerciales y documentos de transporte.

Ante esta situación, la Dirección de Impuestos y Aduanas Nacionales (DIAN) realiza una inspección documental y física de las mercancías pendientes de nacionalización y detecta inconsistencias entre el valor declarado, la clasificación arancelaria y los documentos del proveedor extranjero. Aunque el representante legal alega errores administrativos y pide continuar con el levante, los funcionarios evidencian indicios suficientes para adelantar actuaciones de control aduanero.`;
    q.text = 'Teniendo en cuenta las competencias de la DIAN en materia de fiscalización, control aduanero y recaudo de los tributos, ¿cuál sería la actuación más adecuada frente a los hechos identificados?';
    q.options = [
      { text: 'Autorizar inmediatamente el levante de las mercancías, teniendo en cuenta que la empresa reconoce la existencia de errores administrativos y manifiesta su intención de corregirlos posteriormente.', shape: '✦', color: 'opt-1' },
      { text: 'Iniciar las actuaciones de verificación correspondientes, contrastar la información documental y comercial, establecer si existen incumplimientos de las obligaciones aduaneras y adoptar las medidas legalmente procedentes, garantizando el debido proceso.', shape: '⬢', color: 'opt-2' },
      { text: 'Ordenar el cierre definitivo de la empresa y cancelar su matrícula mercantil, debido a que cualquier inconsistencia documental constituye automáticamente un delito tributario.', shape: '⚡', color: 'opt-3' },
      { text: 'Trasladar toda la responsabilidad a los proveedores extranjeros, debido a que la información sobre el valor y las características de las mercancías proviene del exterior.', shape: '🛡️', color: 'opt-4' }
    ];
    q.correctAnswer = 1; // B
    q.explanation = `La DIAN tiene facultades de fiscalización y control para verificar que las operaciones de comercio exterior se desarrollen conforme a las disposiciones legales. Ante posibles inconsistencias, debe adelantar las verificaciones correspondientes, establecer los hechos, determinar las responsabilidades y aplicar las medidas que correspondan según la normativa vigente.\n\nNo puede presumirse automáticamente la existencia de una infracción o un delito por la sola presencia de inconsistencias documentales. Las decisiones deben estar debidamente fundamentadas y respetar el debido proceso.`;
    q.referenceNorm = 'Decreto 1165 de 2019, sus modificaciones y la regulación aduanera vigente.';
    q.timeLimit = this.currentChallenge?.timePerQuestion === 0 ? 0 : 60;
    this.render();
  },

  changeQuestionType(qIdx, newType) {
    const q = this.currentChallenge.questions[qIdx];
    if (!q) return;
    q.type = newType;

    const shapes = ['✦', '⬢', '⚡', '🛡️'];
    const colors = ['opt-1', 'opt-2', 'opt-3', 'opt-4'];

    if (newType === 'case') {
      if (q.caseTitle === undefined) q.caseTitle = '';
      if (q.caseContext === undefined) q.caseContext = '';
      if (!q.options || q.options.length < 2) {
        q.options = [
          { text: '', shape: '✦', color: 'opt-1' },
          { text: '', shape: '⬢', color: 'opt-2' },
          { text: '', shape: '⚡', color: 'opt-3' },
          { text: '', shape: '🛡️', color: 'opt-4' }
        ];
      }
      while (q.options.length < 4) {
        const idx = q.options.length;
        q.options.push({ text: '', shape: shapes[idx % shapes.length], color: colors[idx % colors.length] });
      }
      if (typeof q.correctAnswer !== 'number') q.correctAnswer = 0;
      if (q.explanation === undefined) q.explanation = '';
      if (q.referenceNorm === undefined) q.referenceNorm = '';
      if (q.timeLimit !== 0 && (!q.timeLimit || q.timeLimit < 30)) q.timeLimit = 60;
    } else if (newType === 'boolean') {
      q.options = [
        { text: 'Verdadero', shape: '✦', color: 'opt-1' },
        { text: 'Falso', shape: '⬢', color: 'opt-2' }
      ];
      q.correctAnswer = 0;
      if (q.timeLimit !== 0 && q.timeLimit > 20) q.timeLimit = 15;
    } else if (newType === 'multi') {
      if (!q.options || q.options.length < 4) {
        q.options = [
          { text: q.options?.[0]?.text || '', shape: '✦', color: 'opt-1' },
          { text: q.options?.[1]?.text || '', shape: '⬢', color: 'opt-2' },
          { text: q.options?.[2]?.text || '', shape: '⚡', color: 'opt-3' },
          { text: q.options?.[3]?.text || '', shape: '🛡️', color: 'opt-4' }
        ];
      }
      if (!Array.isArray(q.correctAnswer)) {
        q.correctAnswer = (q.correctAnswer !== undefined && q.correctAnswer !== null) ? [q.correctAnswer] : [0];
      }
    } else if (newType === 'text') {
      if (!q.acceptedAnswers || q.acceptedAnswers.length === 0) {
        if (typeof q.correctAnswer === 'string' && q.correctAnswer) {
          q.acceptedAnswers = [q.correctAnswer];
        } else if (q.options && q.options[q.correctAnswer]) {
          q.acceptedAnswers = [q.options[q.correctAnswer].text];
          q.correctAnswer = q.options[q.correctAnswer].text;
        } else {
          q.acceptedAnswers = [''];
          q.correctAnswer = '';
        }
      }
      q.options = [];
    } else if (newType === 'open') {
      q.options = [];
      q.acceptedAnswers = [];
      q.correctAnswer = null;
      if (q.timeLimit !== 0 && q.timeLimit < 20) q.timeLimit = 30;
    } else if (newType === 'poll') {
      if (!q.options || q.options.length < 2) {
        q.options = [
          { text: '', shape: '✦', color: 'opt-1' },
          { text: '', shape: '⬢', color: 'opt-2' },
          { text: '', shape: '⚡', color: 'opt-3' },
          { text: '', shape: '🛡️', color: 'opt-4' }
        ];
      }
      q.correctAnswer = null;
      q.points = 0;
    } else {
      // single
      if (!q.options || q.options.length < 4) {
        q.options = [
          { text: q.options?.[0]?.text || '', shape: '✦', color: 'opt-1' },
          { text: q.options?.[1]?.text || '', shape: '⬢', color: 'opt-2' },
          { text: q.options?.[2]?.text || '', shape: '⚡', color: 'opt-3' },
          { text: q.options?.[3]?.text || '', shape: '🛡️', color: 'opt-4' }
        ];
      }
      if (Array.isArray(q.correctAnswer)) {
        q.correctAnswer = q.correctAnswer[0] || 0;
      } else if (typeof q.correctAnswer !== 'number') {
        q.correctAnswer = 0;
      }
    }

    this.render();
  },

  toggleMultiCorrectAnswer(qIdx, optIdx) {
    const q = this.currentChallenge.questions[qIdx];
    if (!q) return;
    if (!Array.isArray(q.correctAnswer)) {
      q.correctAnswer = (q.correctAnswer !== undefined && q.correctAnswer !== null) ? [q.correctAnswer] : [];
    }
    const idxInArray = q.correctAnswer.indexOf(optIdx);
    if (idxInArray >= 0) {
      if (q.correctAnswer.length > 1) {
        q.correctAnswer.splice(idxInArray, 1);
      } else {
        alert('⚠️ Debe haber al menos una respuesta marcada como correcta.');
      }
    } else {
      q.correctAnswer.push(optIdx);
      q.correctAnswer.sort((a, b) => a - b);
    }
    this.render();
  },

  updateAcceptedAnswers(qIdx, textVal) {
    const q = this.currentChallenge.questions[qIdx];
    if (!q) return;
    const list = textVal.split(',').map(s => s.trim()).filter(Boolean);
    q.acceptedAnswers = list.length > 0 ? list : [textVal.trim()];
    q.correctAnswer = list[0] || textVal.trim();
  },

  addQuestion(type = 'single') {
    const newQ = this.createBlankQuestion(this.currentChallenge.questions.length + 1, type);
    if ((this.currentChallenge?.isInstitutionalExclusive || this.currentChallenge?.accessMode === 'institutional_exclusive') && Array.isArray(newQ.options) && newQ.options.length > 4) {
      newQ.options = newQ.options.slice(0, 4);
      if (typeof newQ.correctAnswer === 'number' && newQ.correctAnswer >= 4) newQ.correctAnswer = 0;
    }
    this.currentChallenge.questions.push(newQ);
    this.currentPage = Math.ceil(this.currentChallenge.questions.length / this.pageSize);
    this.render();
  },

  duplicateQuestion(idx) {
    const copy = JSON.parse(JSON.stringify(this.currentChallenge.questions[idx]));
    copy.id = 'q_' + Date.now();
    this.currentChallenge.questions.splice(idx + 1, 0, copy);
    this.render();
  },

  removeQuestion(idx) {
    if (this.currentChallenge.questions.length <= 1) {
      alert('El reto debe tener al menos 1 pregunta.');
      return;
    }
    this.currentChallenge.questions.splice(idx, 1);
    const totalPages = Math.max(1, Math.ceil(this.currentChallenge.questions.length / this.pageSize));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    this.render();
  },

  updateQuestionText(idx, val) {
    this.currentChallenge.questions[idx].text = val;
  },

  updateOptionText(qIdx, optIdx, val) {
    this.currentChallenge.questions[qIdx].options[optIdx].text = val;
  },

  setCorrectAnswer(qIdx, optIdx) {
    this.currentChallenge.questions[qIdx].correctAnswer = optIdx;
    this.render();
  },

  updateQuestionParam(qIdx, param, val, forceRender = false) {
    if (!this.currentChallenge || !this.currentChallenge.questions || !this.currentChallenge.questions[qIdx]) return;
    this.currentChallenge.questions[qIdx][param] = val;
    // Parámetros ligeros (tiempo, puntos, media url) se actualizan en memoria al instante sin re-renderizar todo el DOM
    if (forceRender || param === 'mediaType') {
      this.render();
    }
  },

  validateProseFormat(text, maxParagraphs = 2, fieldLabel = 'El texto') {
    const raw = String(text || '').replace(/\r\n/g, '\n').trim();
    if (!raw) return null;

    const lines = raw.split(/\n+/).map(l => l.trim()).filter(Boolean);
    const hasInlineBullet = /[•▪●◦‣⁃∙►▸▹➤➔➜➢]/.test(raw);
    const hasLineList = lines.some(line =>
      /^([-–—*•▪●◦‣⁃∙►▸▹➤➔➜→➢⇒✓✔✅❌✘✗☐☑■□◆◇★☆]+)(\s+|$)/.test(line) ||
      /^[-–—*•▪●◦‣⁃∙►▸](?=\S)/.test(line) ||
      /^(\d+[\.\)\-]|[a-zA-Z][\.\)])\s+/.test(line)
    );

    if (hasInlineBullet || hasLineList) {
      return `${fieldLabel} contiene viñetas, guiones o listas. Debe redactarse en párrafo normal sin viñetas ni numeraciones.`;
    }

    if (lines.length > maxParagraphs) {
      if (maxParagraphs === 1) {
        return `${fieldLabel} tiene ${lines.length} párrafos. Debe escribirse como 1 párrafo normal (pregunta directa).`;
      }
      return `${fieldLabel} tiene ${lines.length} párrafos. El máximo permitido es de ${maxParagraphs} párrafos normales.`;
    }

    return null;
  },

  sanitizeCaseToProse(text, maxParagraphs = 2) {
    const raw = String(text || '').replace(/\r\n/g, '\n').trim();
    if (!raw) return '';
    const cleanedLines = raw
      .split(/\n+/)
      .map(l => l.trim()
        .replace(/^([-–—*•▪●◦‣⁃∙►▸▹➤➔➜→➢⇒✓✔✅❌✘✗☐☑■□◆◇★☆]+|\d+[\.\)\-]|[a-zA-Z][\.\)])\s*/g, '')
        .replace(/[•▪●◦‣⁃∙►▸▹➤➔➜➢]/g, '')
        .replace(/\*\*/g, '')
        .trim()
      )
      .filter(Boolean);

    if (cleanedLines.length <= maxParagraphs) {
      return cleanedLines.join('\n\n');
    }
    const splitAt = Math.ceil(cleanedLines.length / maxParagraphs);
    const merged = [];
    for (let i = 0; i < cleanedLines.length; i += splitAt) {
      const chunk = cleanedLines.slice(i, i + splitAt).map(s => /[.!?;:]$/.test(s) ? s : s + '.').join(' ');
      merged.push(chunk.replace(/:\s*/g, ': ').replace(/\s{2,}/g, ' ').trim());
    }
    return merged.slice(0, maxParagraphs).join('\n\n');
  },

  validateChallenge() {
    const c = this.currentChallenge;
    if (!c.title.trim()) {
      alert('⚠️ Por favor escribe un nombre para el reto.');
      return false;
    }
    if (!c.questions || c.questions.length === 0) {
      alert('⚠️ No se puede publicar un reto sin preguntas.');
      return false;
    }

    const formatViolations = [];
    let firstViolationIdx = -1;

    for (let i = 0; i < c.questions.length; i++) {
      const q = c.questions[i];
      if (!q.text.trim()) {
        alert(`⚠️ La pregunta #${i + 1} no tiene texto.`);
        return false;
      }

      const isCaseQuestion = q.type === 'case' || c.isCaseStudy || Boolean((q.caseContext || '').trim());
      if (isCaseQuestion) {
        if ((q.type === 'case' || c.isCaseStudy) && !(q.caseContext || '').trim()) {
          formatViolations.push(`• Pregunta #${i + 1}: falta redactar el caso práctico (máximo 2 párrafos normales, sin viñetas).`);
          if (firstViolationIdx === -1) firstViolationIdx = i;
        } else if ((q.caseContext || '').trim()) {
          const caseErr = this.validateProseFormat(q.caseContext, 2, 'El caso práctico');
          if (caseErr) {
            formatViolations.push(`• Pregunta #${i + 1}: ${caseErr}`);
            if (firstViolationIdx === -1) firstViolationIdx = i;
          }
        }
      }

      const qTextErr = this.validateProseFormat(q.text, 1, 'La pregunta');
      if (qTextErr) {
        formatViolations.push(`• Pregunta #${i + 1}: ${qTextErr}`);
        if (firstViolationIdx === -1) firstViolationIdx = i;
      }

      if (q.type === 'open') {
        // Pregunta abierta no requiere opciones predefinidas
      } else if (q.type === 'text') {
        const ans = Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers.filter(a => a && a.trim()) : [];
        const singleAns = (typeof q.correctAnswer === 'string' && q.correctAnswer.trim());
        if (ans.length === 0 && !singleAns) {
          alert(`⚠️ En la pregunta #${i + 1} debes ingresar al menos una respuesta aceptada.`);
          return false;
        }
      } else if (q.type === 'poll') {
        const filledOpts = (q.options || []).filter(o => o.text && o.text.trim());
        if (filledOpts.length < 2) {
          alert(`⚠️ En la pregunta #${i + 1} (Encuesta) debes escribir al menos 2 opciones.`);
          return false;
        }
      } else if (q.type === 'multi') {
        const emptyOptions = (q.options || []).filter(o => !o.text.trim());
        if (emptyOptions.length > 0) {
          alert(`⚠️ En la pregunta #${i + 1} hay respuestas vacías. Completa todas las opciones.`);
          return false;
        }
        if (!Array.isArray(q.correctAnswer) || q.correctAnswer.length === 0) {
          alert(`⚠️ En la pregunta #${i + 1} no has marcado ninguna respuesta correcta.`);
          return false;
        }
      } else {
        const emptyOptions = (q.options || []).filter(o => !o.text.trim());
        if (emptyOptions.length > 0) {
          alert(`⚠️ En la pregunta #${i + 1} hay respuestas vacías. Completa todas las opciones.`);
          return false;
        }
        if (q.correctAnswer === undefined || q.correctAnswer === null) {
          alert(`⚠️ En la pregunta #${i + 1} no has marcado la respuesta correcta.`);
          return false;
        }
      }
    }

    if (formatViolations.length > 0) {
      if (firstViolationIdx >= 0) {
        const badEl = document.getElementById(`creator-case-context-${firstViolationIdx}`) || document.querySelector(`[data-question-index="${firstViolationIdx}"]`);
        if (badEl) {
          badEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof badEl.focus === 'function') badEl.focus();
        }
      }
      alert(
        `🚫 NO SE PUEDE PUBLICAR EL EXAMEN\n\n` +
        `Debes volver a revisar y corregir los siguientes puntos porque no cumplen el formato permitido (casos prácticos: máximo 2 párrafos normales sin viñetas ni listas; preguntas: 1 párrafo normal sin viñetas):\n\n` +
        formatViolations.slice(0, 8).join('\n') +
        (formatViolations.length > 8 ? `\n... y ${formatViolations.length - 8} revisión(es) más.` : '') +
        `\n\nCorrige estos textos y vuelve a intentar publicar.`
      );
      return false;
    }

    return true;
  },

  async handleChallengeBannerUpload(fileList) {
    if (!fileList || !fileList[0]) return;
    const file = fileList[0];
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Por favor selecciona un archivo de imagen válido.');
      return;
    }
    let dataUrl = '';
    if (window.ProjectWizard && typeof window.ProjectWizard.compressImageFile === 'function') {
      dataUrl = await window.ProjectWizard.compressImageFile(file, 960, 0.72);
    } else {
      dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
    }
    this.currentChallenge.banner = dataUrl;
    const bannerInp = document.getElementById('challenge-banner');
    if (bannerInp) bannerInp.value = dataUrl;
  },

  async handleQuestionMediaUpload(qIdx, fileList) {
    if (!fileList || !fileList[0] || !this.currentChallenge?.questions?.[qIdx]) return;
    const file = fileList[0];
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Por favor selecciona un archivo de imagen válido.');
      return;
    }
    let dataUrl = '';
    if (window.ProjectWizard && typeof window.ProjectWizard.compressImageFile === 'function') {
      dataUrl = await window.ProjectWizard.compressImageFile(file, 800, 0.72);
    } else {
      dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
    }
    this.currentChallenge.questions[qIdx].media = dataUrl;
    this.currentChallenge.questions[qIdx].mediaType = 'image';
    const inp = document.getElementById('q_media_' + qIdx);
    if (inp) inp.value = dataUrl;
  },

  async handleEntityLogoUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const originalDataUrl = e.target.result;
      try {
        const transparentDataUrl = await this.removeWhiteBackgroundFromImage(originalDataUrl);
        this.currentChallenge.entityLogo = transparentDataUrl || originalDataUrl;
      } catch (err) {
        this.currentChallenge.entityLogo = originalDataUrl;
      }
      const logoInput = document.getElementById('challenge-entity-logo');
      if (logoInput) logoInput.value = this.currentChallenge.entityLogo;
      const preview = document.getElementById('entity-logo-preview');
      if (preview) {
        preview.src = this.currentChallenge.entityLogo;
        preview.style.display = 'block';
      }
    };
    reader.readAsDataURL(file);
  },

  removeWhiteBackgroundFromImage(dataUrl, threshold = 215) {
    return new Promise((resolve) => {
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        return resolve(dataUrl || '');
      }
      const safetyTimer = setTimeout(() => resolve(dataUrl), 500);
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          clearTimeout(safetyTimer);
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);

            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const data = imgData.data;

            for (let i = 0; i < data.length; i += 4) {
              const r = data[i];
              const g = data[i + 1];
              const b = data[i + 2];
              // Si el pixel es blanco o casi blanco (fondo típico de logos JPG)
              if (r >= threshold && g >= threshold && b >= threshold) {
                data[i + 3] = 0; // Transparente 100%
              }
            }

            ctx.putImageData(imgData, 0, 0);
            resolve(canvas.toDataURL('image/png'));
          } catch (e) {
            resolve(dataUrl);
          }
        };
        img.onerror = () => {
          clearTimeout(safetyTimer);
          resolve(dataUrl);
        };
        img.src = dataUrl;
      } catch (e) {
        clearTimeout(safetyTimer);
        resolve(dataUrl);
      }
    });
  },

  selectAccessMode(mode) {
    if (!this.currentChallenge) return;
    this.currentChallenge.accessMode = mode;
    this.currentChallenge.isPublic = (mode === 'public');

    const modes = ['public', 'private', 'room_only', 'link_only', 'private_code', 'temporary'];
    modes.forEach(m => {
      const el = document.getElementById(`opt-access-${m}`);
      if (el) {
        if (m === mode) {
          el.classList.add('selected');
          el.style.borderColor = 'var(--neon-cyan)';
          el.style.background = 'rgba(0, 245, 212, 0.12)';
          el.style.boxShadow = '0 0 15px rgba(0, 245, 212, 0.25)';
        } else {
          el.classList.remove('selected');
          el.style.borderColor = 'var(--border-color)';
          el.style.background = 'var(--bg-card)';
          el.style.boxShadow = 'none';
        }
      }
    });

    const codeBox = document.getElementById('access-code-config-box');
    if (codeBox) codeBox.style.display = (mode === 'private_code') ? 'block' : 'none';

    const tempBox = document.getElementById('access-temporal-config-box');
    if (tempBox) tempBox.style.display = (mode === 'temporary') ? 'block' : 'none';

    const linkBox = document.getElementById('access-link-config-box');
    if (linkBox) linkBox.style.display = (mode === 'link_only') ? 'block' : 'none';

    if (mode === 'private_code' && !this.currentChallenge.accessCode) {
      this.generateRandomAccessCode();
    }

    if (mode === 'temporary' && !this.currentChallenge.expiresAt) {
      this.setTemporalDuration('24h');
    }
  },

  generateRandomAccessCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'MTX-';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (this.currentChallenge) this.currentChallenge.accessCode = code;
    const inp = document.getElementById('challenge-access-code');
    if (inp) inp.value = code;
  },

  setTemporalDuration(durationStr) {
    let hours = 24;
    if (durationStr === '1h') hours = 1;
    else if (durationStr === '6h') hours = 6;
    else if (durationStr === '24h') hours = 24;
    else if (durationStr === '48h') hours = 48;
    else if (durationStr === '7d') hours = 24 * 7;
    else if (durationStr === '30d') hours = 24 * 30;

    const expiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
    if (this.currentChallenge) {
      this.currentChallenge.expiresAt = expiresAt;
      this.currentChallenge.temporalDuration = durationStr;
    }
  },

  async saveChallenge() {
    const titleEl = document.getElementById('challenge-title');
    const descEl = document.getElementById('challenge-desc');
    const catEl = document.getElementById('challenge-category');
    const diffEl = document.getElementById('challenge-difficulty');
    const timeEl = document.getElementById('challenge-time');
    const bannerEl = document.getElementById('challenge-banner');
    const entityNameEl = document.getElementById('challenge-entity-name');
    const entityLogoEl = document.getElementById('challenge-entity-logo');
    const accessCodeEl = document.getElementById('challenge-access-code');
    const startDateEl = document.getElementById('challenge-exam-start');
    const globalMinEl = document.getElementById('challenge-global-minutes');

    if (titleEl && titleEl.value.trim()) this.currentChallenge.title = titleEl.value.trim();
    if (descEl) this.currentChallenge.description = this.sanitizeBriefDescription(descEl.value.trim(), 160);
    else if (this.currentChallenge.description) this.currentChallenge.description = this.sanitizeBriefDescription(this.currentChallenge.description, 160);
    if (catEl) this.currentChallenge.category = catEl.value;
    if (diffEl) this.currentChallenge.difficulty = diffEl.value;
    if (startDateEl) this.currentChallenge.examStartDate = startDateEl.value || '';
    this.currentChallenge.examEndDate = '';
    if (globalMinEl) {
      this.currentChallenge.globalTimeMinutes = Math.max(0, parseInt(globalMinEl.value, 10) || 0);
    }
    if (this.currentChallenge.timeMode === 'global_exam') {
      this.currentChallenge.timePerQuestion = 0;
    }
    if (timeEl) {
      const parsedTime = parseInt(timeEl.value, 10);
      this.currentChallenge.timePerQuestion = isNaN(parsedTime) ? 20 : parsedTime;
    }
    // Si el examen está configurado "Sin tiempo" (0), garantizar timeLimit = 0 en TODAS las preguntas
    if (this.currentChallenge.timePerQuestion === 0 && Array.isArray(this.currentChallenge.questions)) {
      this.currentChallenge.questions.forEach(q => { q.timeLimit = 0; });
    }
    if (bannerEl) this.currentChallenge.banner = this.normalizeImageUrl(bannerEl.value.trim());
    else if (this.currentChallenge.banner) this.currentChallenge.banner = this.normalizeImageUrl(this.currentChallenge.banner);
    if (entityNameEl) this.currentChallenge.entityName = entityNameEl.value.trim();
    if (accessCodeEl && accessCodeEl.value.trim()) {
      this.currentChallenge.accessCode = accessCodeEl.value.trim();
    }
    if (entityLogoEl && entityLogoEl.value.trim()) {
      let logoVal = entityLogoEl.value.trim();
      try {
        // Convertir automáticamente a PNG transparente si tiene fondo blanco
        logoVal = await this.removeWhiteBackgroundFromImage(logoVal);
      } catch(e) {}
      this.currentChallenge.entityLogo = logoVal;
    }

    if (!this.validateChallenge()) return;

    const c = this.currentChallenge;
    const cat = window.appState.categories.find(item => item.id === c.category);
    c.categoryName = cat ? cat.name : 'General';
    const u = window.appState.currentUser;
    c.author = c.author || u?.name || 'Creador';
    c.authorAvatar = c.authorAvatar || u?.avatar || '👤';
    c.authorId = c.authorId || u?.id || ('user_' + (u?.email || u?.name || 'anon'));
    c.authorEmail = c.authorEmail || u?.email || '';
    c.authorRole = u?.role || 'teacher';
    if (c.plays === undefined) c.plays = 0;

    // Configuración de Privacidad y Modo de Acceso
    const domInputEl = document.getElementById('cwiz-inst-domain-input');
    const instNameInputEl = document.getElementById('cwiz-inst-name-input');
    if (domInputEl) {
      let dVal = String(domInputEl.value || '').trim().toLowerCase();
      if (dVal && !dVal.startsWith('@')) dVal = '@' + dVal;
      c.allowedDomain = dVal;
    }
    if (instNameInputEl) {
      c.institutionalGroupName = String(instNameInputEl.value || '').trim();
    }

    const isInstMode = !!(c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive');
    if (isInstMode) {
      let dom = String(c.allowedDomain || '').trim().toLowerCase();
      if (dom && !dom.startsWith('@')) dom = '@' + dom;
      if (!dom || !/^@[a-z0-9.-]+\.[a-z]{2,}$/i.test(dom)) {
        alert('⚠️ Ingresa un dominio de correo válido (por ejemplo: @colegio.edu.co o @outlook.com) en el Paso 4.');
        this.wizardStep = 4;
        this.render();
        return;
      }
      c.allowedDomain = dom;
      c.accessMode = 'institutional_exclusive';
      c.isInstitutionalExclusive = true;
      c.isPublic = false;
      c.examFormat = 'institutional_eval';
      c.maxOptions = 4;
    }

    const accessMode = c.accessMode || 'public';
    c.accessMode = accessMode;
    c.isPublic = (accessMode === 'public');
    c.accessCode = c.accessCode || '';
    c.expiresAt = c.expiresAt || null;

    if (accessMode === 'private_code' && !c.accessCode) {
      this.generateRandomAccessCode();
      c.accessCode = this.currentChallenge.accessCode;
    }

    c.projectType = c.projectType || 'quiz';
    c.updatedAt = new Date().toISOString();
    if (!c.createdAt) c.createdAt = new Date().toISOString();

    // Garantizar que el Escudo Antitrampa esté activo y configurado en TODOS los exámenes
    if (!c.antiCheatConfig || typeof c.antiCheatConfig !== 'object') {
      c.antiCheatConfig = (window.AntiCheatEngine && typeof window.AntiCheatEngine.getDefaultConfig === 'function')
        ? window.AntiCheatEngine.getDefaultConfig()
        : { enabled: true, requireFullscreen: true, detectTabSwitch: true, blockCopyPaste: true, countCopyAsCheat: true, blockDevTools: true, autoAnnul: true, maxViolations: 3, unlimitedViolations: false, notifyAdmin: true, allowSpectatorOnAnnul: true };
    } else {
      if (typeof c.antiCheatConfig.blockCopyPaste !== 'boolean') c.antiCheatConfig.blockCopyPaste = true;
      if (typeof c.antiCheatConfig.countCopyAsCheat !== 'boolean') c.antiCheatConfig.countCopyAsCheat = true;
      if (typeof c.antiCheatConfig.enabled !== 'boolean') c.antiCheatConfig.enabled = true;
    }

    // Normalizar símbolos canónicos en todas las opciones (✦, ⬢, ⚡, 🛡️)
    if (Array.isArray(c.questions)) {
      c.questions.forEach(q => {
        if (Array.isArray(q.options)) {
          q.options.forEach((opt, optIdx) => {
            if (opt) {
              opt.shape = this.getOptionShape(opt, optIdx);
            }
          });
        }
      });
    }

    // Verificar si es edición o nuevo
    const existingIndex = window.appState.challenges.findIndex(item => item.id === c.id);
    if (existingIndex >= 0 && !window.appRouter.isChallengeOwner(window.appState.challenges[existingIndex])) {
      alert('🚫 Solo el creador del cuestionario o Melisa pueden editarlo.');
      return;
    }
    if (existingIndex >= 0) {
      window.appState.challenges[existingIndex] = c;
    } else {
      window.appState.challenges.unshift(c);
      // Recompensar al usuario con XP por crear reto
      window.appState.currentUser.challengesCreated = (window.appState.currentUser.challengesCreated || 0) + 1;
      window.appRouter.addXP(300);
      window.appRouter.checkMedals('creator');
    }

    try {
      let myIds = JSON.parse(localStorage.getItem('mentix_my_created_challenge_ids') || '[]');
      if (!myIds.includes(c.id)) {
        myIds.push(c.id);
        localStorage.setItem('mentix_my_created_challenge_ids', JSON.stringify(myIds));
      }
      localStorage.setItem('mentix_creator_' + c.id, 'true');
    } catch (e) {}

    if (typeof window.saveUserProject === 'function') {
      window.saveUserProject(c);
    } else {
      saveGlobalState(window.appState);
    }

    // Publicar inmediatamente en la nube global de MENTIX (segundo plano no bloqueante)
    if (window.appRouter && window.appRouter.pushChallengeToCloud) {
      window.appRouter.pushChallengeToCloud(c).catch(() => {});
    }
    window.soundEngine.playCorrect();

    // Sincronizar en la nube con Supabase si está disponible
    if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
      window.supabaseService.client.from('challenges').upsert({
        id: c.id,
        title: c.title,
        description: c.description || '',
        category: c.category,
        category_name: c.categoryName || 'General',
        author: c.author,
        author_avatar: c.authorAvatar,
        plays: c.plays || 0,
        difficulty: c.difficulty || 'Medio',
        banner: c.banner || '',
        time_per_question: (c.timePerQuestion !== undefined && c.timePerQuestion !== null) ? c.timePerQuestion : 20,
        points_standard: c.pointsStandard || 1000,
        is_public: true,
        questions: c.questions
      }).then(() => console.log('✅ Reto respaldado en Supabase'));
    }

    const savedChallengeId = c.id;
    const savedChallengeTitle = c.title;
    const savedQuestionsCount = c.questions.length;

    // Si el examen es exclusivo para un dominio institucional, vincularlo automáticamente a la institución y a la asignatura elegida (local + Supabase)
    if (c.isInstitutionalExclusive && c.allowedDomain) {
      try {
        const subjSelectEl = document.getElementById('cwiz-inst-subject-select');
        const subjNameEl = document.getElementById('cwiz-inst-subject-name-input');
        if (subjSelectEl && subjSelectEl.value) {
          c.institutionalSubjectId = String(subjSelectEl.value).trim();
          const optTxt = subjSelectEl.options[subjSelectEl.selectedIndex]?.text || '';
          if (optTxt) c.institutionalSubjectName = optTxt.replace(/\s*\([^)]*\)\s*$/, '').trim();
        } else if (subjNameEl && subjNameEl.value.trim()) {
          c.institutionalSubjectName = subjNameEl.value.trim();
        }

        if (!Array.isArray(window.appState.adminGroups)) window.appState.adminGroups = [];
        const domLower = String(c.allowedDomain).trim().toLowerCase();
        const existingIdx = window.appState.adminGroups.findIndex(g =>
          g && (
            (c.institutionalGroupId && String(g.id) === String(c.institutionalGroupId)) ||
            String(g.institutionDomain || g.domain || '').trim().toLowerCase() === domLower
          )
        );
        const nowIso = new Date().toISOString();
        const existingGroup = existingIdx >= 0 ? window.appState.adminGroups[existingIdx] : null;
        const existingSubjects = existingGroup ? this.getSubjectsForInstitution(existingGroup) : [];
        const groupPayload = {
          ...(existingGroup || {}),
          id: existingGroup ? existingGroup.id : ('inst_dom_' + Date.now()),
          name: c.institutionalGroupName || existingGroup?.name || (`Institución ${domLower}`),
          institutionDomain: domLower,
          domain: domLower,
          isActive: true,
          enabled: true,
          accessMode: 'institutional_exclusive',
          permanentAvailability: true,
          examFormat: 'institutional_eval',
          maxOptions: 4,
          examId: c.id,
          examTitle: c.title,
          subjects: existingSubjects,
          members: Array.isArray(existingGroup?.members) ? existingGroup.members : [],
          createdAt: existingGroup?.createdAt || nowIso,
          updatedAt: nowIso
        };

        // Vincular el examen a la asignatura seleccionada (o crearla si el usuario escribió una nueva)
        let targetSubj = null;
        if (c.institutionalSubjectId) {
          targetSubj = groupPayload.subjects.find(s => String(s.id) === String(c.institutionalSubjectId)) || null;
        }
        if (!targetSubj && c.institutionalSubjectName) {
          const normTarget = String(c.institutionalSubjectName).trim().toLowerCase();
          targetSubj = groupPayload.subjects.find(s => String(s.name || '').trim().toLowerCase() === normTarget) || null;
          if (!targetSubj) {
            targetSubj = {
              id: `subj_${Date.now()}`,
              name: c.institutionalSubjectName,
              email: domLower,
              level: 'Pregrado',
              examId: c.id,
              examIds: [c.id],
              isActive: true,
              icon: '📘',
              code: String(Math.floor(100000 + Math.random() * 900000)),
              maxAttempts: 1,
              bannerUrl: c.banner || ''
            };
            groupPayload.subjects.push(targetSubj);
          }
        }
        if (targetSubj) {
          targetSubj.examIds = Array.isArray(targetSubj.examIds) ? targetSubj.examIds : (targetSubj.examId ? [targetSubj.examId] : []);
          if (!targetSubj.examIds.includes(c.id)) targetSubj.examIds.push(c.id);
          if (!targetSubj.examId) targetSubj.examId = c.id;
          c.institutionalSubjectId = targetSubj.id;
          c.institutionalSubjectName = targetSubj.name;
        }

        if (existingIdx >= 0) window.appState.adminGroups[existingIdx] = groupPayload;
        else window.appState.adminGroups.push(groupPayload);
        try {
          const map = JSON.parse(localStorage.getItem('mentix_admin_subjects_v1') || '{}');
          map[groupPayload.id] = groupPayload.subjects;
          localStorage.setItem('mentix_admin_subjects_v1', JSON.stringify(map));
          saveGlobalState(window.appState);
        } catch (e) {}

        // Persistir vínculo de examen -> asignatura de forma inmediata en Supabase antes de mostrar Paso 5
        if (window.supabaseService) {
          const persistWork = (async () => {
            try {
              if (typeof window.supabaseService.saveChallenge === 'function') {
                await window.supabaseService.saveChallenge(c);
              }
            } catch (e) {}
            try {
              if (typeof window.supabaseService.saveInstitution === 'function') {
                await window.supabaseService.saveInstitution(groupPayload);
              }
            } catch (e) {}
            if (targetSubj) {
              try {
                if (typeof window.supabaseService.saveSubject === 'function') {
                  await window.supabaseService.saveSubject(targetSubj, groupPayload.id);
                }
              } catch (e) {}
              try {
                if (typeof window.supabaseService.assignExamToSubject === 'function') {
                  await window.supabaseService.assignExamToSubject(targetSubj.id, c.id);
                }
              } catch (e) {}
              try {
                if (typeof window.supabaseService.syncSubjectExams === 'function') {
                  await window.supabaseService.syncSubjectExams(targetSubj.id, targetSubj.examIds, null, {
                    endsAt: targetSubj.endsAt || null,
                    maxAttempts: targetSubj.maxAttempts || 1,
                    code: targetSubj.code || ''
                  });
                }
              } catch (e) {}
            }
          })();
          await Promise.race([persistWork, new Promise(res => setTimeout(res, 6000))]);
        }

        // Notificar en vivo al portal del estudiante y limpiar caché para que aparezca de inmediato
        try {
          Object.keys(sessionStorage).forEach(k => { if (k.startsWith('mentix_portal_cache_')) sessionStorage.removeItem(k); });
          if (targetSubj) {
            const syncPayload = { ts: Date.now(), type: 'subject_update', subjectId: targetSubj.id, code: targetSubj.code || '', examIds: targetSubj.examIds };
            localStorage.setItem('mentix_subject_sync_ping', JSON.stringify(syncPayload));
            if (typeof BroadcastChannel !== 'undefined') {
              const ch = new BroadcastChannel('mentix_theme_sync');
              ch.postMessage(syncPayload);
              ch.close();
            }
          }
        } catch (e) {}

        if (window.appRouter && typeof window.appRouter.getApiBase === 'function') {
          fetch(`${window.appRouter.getApiBase()}/api/challenges`, {
            method: 'POST',
            headers: window.appRouter.getAuthHeaders ? window.appRouter.getAuthHeaders({ 'Content-Type': 'application/json' }) : { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'SAVE_ADMIN_GROUP', group: groupPayload })
          }).catch(() => {});
        }
      } catch (e) {
        console.warn('No se pudo vincular automáticamente el grupo de dominio:', e);
      }
    }

    // Guardar referencia del examen publicado y avanzar al Paso 5 del Asistente
    this.lastPublishedChallenge = JSON.parse(JSON.stringify(c));
    this.wizardStep = 5;
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  startNewWizardExam() {
    this.resetForm();
    this.render();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  },

  finishActionHostRoom(mode) {
    const id = this.lastPublishedChallenge?.id || this.currentChallenge?.id;
    if (!id) return;
    this.resetForm();
    window.appRouter.hostRoom(id, mode || 'presented');
  },

  finishActionPlaySolo() {
    const id = this.lastPublishedChallenge?.id || this.currentChallenge?.id;
    if (!id) return;
    this.resetForm();
    window.appRouter.startSinglePlayer(id);
  },

  finishActionGoHome() {
    this.resetForm();
    window.appRouter.navigate('home');
  },

  finishActionOpenRandomize() {
    const id = this.lastPublishedChallenge?.id || this.currentChallenge?.id;
    if (!id) return;
    if (window.ExamDetailsView && typeof window.ExamDetailsView.open === 'function') {
      window.ExamDetailsView.open(id, 'config');
    }
  },

  finishActionOpenAntiCheat() {
    const id = this.lastPublishedChallenge?.id || this.currentChallenge?.id;
    if (!id) return;
    if (window.ExamDetailsView && typeof window.ExamDetailsView.open === 'function') {
      window.ExamDetailsView.open(id, 'anticheat');
    }
  },

  onAntiCheatToggle(key, val) {
    if (!this.currentChallenge) return;
    if (!this.currentChallenge.antiCheatConfig || typeof this.currentChallenge.antiCheatConfig !== 'object') {
      this.currentChallenge.antiCheatConfig = (window.AntiCheatEngine && typeof window.AntiCheatEngine.getDefaultConfig === 'function')
        ? window.AntiCheatEngine.getDefaultConfig()
        : { enabled: true, requireFullscreen: true, detectTabSwitch: true, blockCopyPaste: true, countCopyAsCheat: true, blockDevTools: true, autoAnnul: true, maxViolations: 3, unlimitedViolations: false, notifyAdmin: true, allowSpectatorOnAnnul: true };
    }
    if (key === 'maxViolations') {
      const parsed = parseInt(val, 10);
      this.currentChallenge.antiCheatConfig.maxViolations = isNaN(parsed) ? 3 : Math.max(1, Math.min(999, parsed));
    } else {
      this.currentChallenge.antiCheatConfig[key] = val;
    }
    this.render();
  },

  deleteCurrentChallenge() {
    const c = this.currentChallenge;
    if (!c) return;

    const isSaved = window.appState.challenges.some(item => item.id === c.id);
    const u = window.appState.currentUser;

    if (isSaved) {
      // Si ya está publicado, verificar estrictamente que el usuario sea el autor original o administrador
      const isOwner = window.appRouter.isChallengeOwner(c);
      if (!isOwner) {
        alert('🚫 Solo el creador original de este examen tiene permiso para eliminarlo.');
        return;
      }
      if (confirm(`🗑️ ¿Estás seguro de que deseas eliminar permanentemente el examen "${c.title || 'este examen'}"? Esta acción borrará el reto de la plataforma.`)) {
        const toDeleteId = c.id;
        this.resetForm();
        window.appRouter.deleteChallenge(toDeleteId);
      }
      return;
    }

    // Si es un borrador o examen recién generado en el estudio de creación
    const hasQuestions = c.questions && c.questions.length > 0 && c.questions.some(q => q.text && q.text.trim());
    const hasTitle = c.title && c.title.trim();

    if (!hasQuestions && !hasTitle) {
      this.resetForm();
      this.render();
      alert('🗑️ El examen ha sido reiniciado.');
      return;
    }

    if (confirm(`🗑️ ¿Deseas borrar y descartar este examen ("${c.title || 'Borrador'}")?\n\nSe eliminarán todas las preguntas y datos cargados en el creador.`)) {
      this.resetForm();
      this.render();
      if (window.soundEngine && window.soundEngine.playWrong) {
        window.soundEngine.playWrong();
      }
      alert('🗑️ Examen descartado y borrado con éxito.');
      window.appRouter.navigate('home');
    }
  },

  // =========================================================================
  // 📁 Importación de Archivos y Texto de Preguntas
  // =========================================================================
  openFileImportModal() {
    const modal = document.getElementById('creator-file-modal');
    if (!modal) return;
    const label = document.getElementById('dropzone-label');
    const filename = document.getElementById('dropzone-filename');
    const fileInput = document.getElementById('creator-file-input');
    const textarea = document.getElementById('creator-import-textarea');
    const replaceCheck = document.getElementById('file-replace-check');

    if (label) label.textContent = 'Arrastra tu archivo aquí o haz clic para buscarlo';
    if (filename) filename.textContent = 'Soporta archivos .txt, .csv, .docx, .json y .md';
    if (fileInput) fileInput.value = '';
    if (textarea) textarea.value = '';

    // Si solo hay una pregunta y está vacía, marcar reemplazo por defecto
    if (replaceCheck) {
      const isEmptySingle = this.currentChallenge.questions.length === 1 && !this.currentChallenge.questions[0].text.trim();
      replaceCheck.checked = isEmptySingle;
    }

    modal.classList.add('active');
  },

  closeFileImportModal() {
    const modal = document.getElementById('creator-file-modal');
    if (modal) modal.classList.remove('active');
  },

  handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    const dropzone = document.getElementById('creator-file-dropzone');
    if (dropzone) dropzone.classList.add('dragover');
  },

  handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    const dropzone = document.getElementById('creator-file-dropzone');
    if (dropzone) dropzone.classList.remove('dragover');
  },

  handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const dropzone = document.getElementById('creator-file-dropzone');
    if (dropzone) dropzone.classList.remove('dragover');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      this.handleFileInput(e.dataTransfer.files[0]);
    }
  },

  async handleFileInput(file) {
    if (!file) return;
    const label = document.getElementById('dropzone-label');
    const filename = document.getElementById('dropzone-filename');
    const textarea = document.getElementById('creator-import-textarea');

    if (label) label.textContent = `📄 ${file.name}`;
    if (filename) filename.textContent = `Tamaño: ${(file.size / 1024).toFixed(1)} KB — Leyendo archivo...`;

    const ext = file.name.toLowerCase().split('.').pop();

    // 1. Archivo propio de la plataforma (.mentix o .json)
    if (ext === 'mentix' || ext === 'json') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const parsed = JSON.parse(e.target.result);
          if (parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
            if (parsed.title) this.currentChallenge.title = parsed.title;
            if (parsed.description) this.currentChallenge.description = parsed.description;
            if (parsed.category) this.currentChallenge.category = parsed.category;
            if (parsed.difficulty) this.currentChallenge.difficulty = parsed.difficulty;
            if (parsed.timePerQuestion !== undefined && parsed.timePerQuestion !== null) this.currentChallenge.timePerQuestion = parsed.timePerQuestion;
            if (parsed.banner) this.currentChallenge.banner = parsed.banner;
            this.currentChallenge.questions = parsed.questions;
            if (window.soundEngine && window.soundEngine.playCorrect) window.soundEngine.playCorrect();
            this.closeFileImportModal();
            this.render();
            alert(`🎉 ¡Cuestionario "${parsed.title || 'Mentix'}" cargado con éxito (${parsed.questions.length} preguntas)!`);
            return;
          }
        } catch (err) {}
        if (textarea) textarea.value = e.target.result;
        if (filename) filename.textContent = `✅ Archivo cargado con éxito. Haz clic en "Procesar" abajo.`;
      };
      reader.readAsText(file, 'UTF-8');
      return;
    }

    // 2. Hojas de Cálculo de Excel (.xlsx, .xls)
    if (ext === 'xlsx' || ext === 'xls') {
      const reader = new FileReader();
      reader.onload = async (e) => {
        if (filename) filename.textContent = 'Leyendo y organizando preguntas desde Excel...';
        try {
          if (window.XLSX) {
            const workbook = window.XLSX.read(e.target.result, { type: 'array' });
            let combined = '';
            workbook.SheetNames.forEach(sheetName => {
              const sheet = workbook.Sheets[sheetName];
              const csv = window.XLSX.utils.sheet_to_csv(sheet);
              if (csv && csv.trim()) {
                combined += (combined ? '\n\n' : '') + csv.trim();
              }
            });
            if (combined.trim()) {
              if (textarea) textarea.value = combined;
              if (filename) filename.textContent = `✅ Excel leído con éxito (${workbook.SheetNames.length} hoja(s)). Haz clic en "Procesar" abajo.`;
              return;
            }
          }
        } catch (err) {
          console.warn('XLSX library warning:', err);
        }

        const extracted = await this.extractTextFromZip(e.target.result, 'xlsx');
        if (extracted && extracted.trim()) {
          if (textarea) textarea.value = extracted;
          if (filename) filename.textContent = `✅ Celdas de Excel extraídas con éxito. Haz clic en "Procesar" abajo.`;
        } else {
          if (filename) filename.textContent = `⚠️ No se pudo procesar el archivo Excel. Prueba guardándolo como CSV o copia y pega las columnas.`;
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // 3. Documentos PDF (.pdf)
    if (ext === 'pdf') {
      const reader = new FileReader();
      reader.onload = async (e) => {
        if (filename) filename.textContent = 'Extrayendo texto del documento PDF...';
        const extracted = await this.extractTextFromPDF(e.target.result);
        if (extracted && extracted.trim()) {
          if (textarea) textarea.value = extracted;
          if (filename) filename.textContent = `✅ Texto de PDF extraído con éxito. Haz clic en "Procesar" abajo.`;
        } else {
          if (filename) filename.textContent = `⚠️ No se pudo extraer texto del PDF (es posible que sea una imagen escaneada). Pega las preguntas directamente.`;
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // 4. Documentos de Word (.docx, .doc)
    if (ext === 'docx' || ext === 'doc') {
      const reader = new FileReader();
      reader.onload = async (e) => {
        if (filename) filename.textContent = 'Extrayendo texto del documento Word...';
        const extracted = await this.extractTextFromZip(e.target.result, 'docx');
        if (extracted && extracted.trim()) {
          if (textarea) textarea.value = extracted;
          if (filename) filename.textContent = `✅ Texto de Word extraído con éxito. Haz clic en "Procesar" abajo.`;
        } else {
          if (filename) filename.textContent = `⚠️ Archivo Word comprimido o protegido. Pega las preguntas en el cuadro de texto.`;
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // 5. Presentaciones de PowerPoint (.pptx, .ppt)
    if (ext === 'pptx' || ext === 'ppt') {
      const reader = new FileReader();
      reader.onload = async (e) => {
        if (filename) filename.textContent = 'Extrayendo diapositivas de la presentación PowerPoint...';
        const extracted = await this.extractTextFromZip(e.target.result, 'pptx');
        if (extracted && extracted.trim()) {
          if (textarea) textarea.value = extracted;
          if (filename) filename.textContent = `✅ Diapositivas de PowerPoint extraídas con éxito. Haz clic en "Procesar" abajo.`;
        } else {
          if (filename) filename.textContent = `⚠️ No se pudo descomprimir la presentación PowerPoint. Pega las preguntas en el cuadro de texto.`;
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }

    // 6. Archivos de texto plano (.txt, .csv, .tsv, .md)
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      if (textarea) textarea.value = content;
      if (filename) filename.textContent = `✅ Archivo cargado con éxito. Haz clic en "Procesar" abajo.`;
    };
    reader.readAsText(file, 'UTF-8');
  },

  async extractTextFromZip(arrayBuffer, fileType) {
    try {
      const bytes = new Uint8Array(arrayBuffer);
      const textDecoder = new TextDecoder('utf-8', { fatal: false });
      let extractedPieces = [];

      let i = 0;
      while (i < bytes.length - 30) {
        if (bytes[i] === 0x50 && bytes[i+1] === 0x4B && bytes[i+2] === 0x03 && bytes[i+3] === 0x04) {
          const compression = bytes[i+8] | (bytes[i+9] << 8);
          const compSize = (bytes[i+18]) | (bytes[i+19] << 8) | (bytes[i+20] << 16) | (bytes[i+21] << 24);
          const nameLen = bytes[i+26] | (bytes[i+27] << 8);
          const extraLen = bytes[i+28] | (bytes[i+29] << 8);

          const fileNameBytes = bytes.slice(i + 30, i + 30 + nameLen);
          const fileName = textDecoder.decode(fileNameBytes);
          const dataStart = i + 30 + nameLen + extraLen;

          let isTarget = false;
          if (fileType === 'docx' && (fileName === 'word/document.xml' || fileName.includes('document.xml'))) {
            isTarget = true;
          } else if (fileType === 'pptx' && fileName.includes('ppt/slides/slide') && fileName.endsWith('.xml')) {
            isTarget = true;
          } else if (fileType === 'xlsx' && (fileName === 'xl/sharedStrings.xml' || fileName.includes('sheet1.xml') || fileName.includes('worksheets/sheet'))) {
            isTarget = true;
          }

          if (isTarget && compSize > 0 && dataStart + compSize <= bytes.length) {
            try {
              const compData = bytes.slice(dataStart, dataStart + compSize);
              let xmlStr = '';
              if (compression === 8 && typeof DecompressionStream !== 'undefined') {
                const ds = new DecompressionStream('deflate-raw');
                const writer = ds.writable.getWriter();
                writer.write(compData);
                writer.close();
                const decomp = await new Response(ds.readable).arrayBuffer();
                xmlStr = textDecoder.decode(new Uint8Array(decomp));
              } else if (compression === 0) {
                xmlStr = textDecoder.decode(compData);
              }

              if (xmlStr) {
                if (fileType === 'docx') {
                  const pMatches = xmlStr.match(/<w:p[\s\S]*?<\/w:p>/g);
                  if (pMatches) {
                    const lines = pMatches.map(p => {
                      const tMatches = p.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [];
                      return tMatches.map(t => t.replace(/<[^>]+>/g, '')).join('');
                    }).filter(l => l.trim().length > 0);
                    if (lines.length > 0) extractedPieces.push(lines.join('\n'));
                  }
                } else if (fileType === 'pptx') {
                  const pMatches = xmlStr.match(/<a:p[\s\S]*?<\/a:p>/g);
                  if (pMatches) {
                    const lines = pMatches.map(p => {
                      const tMatches = p.match(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g) || [];
                      return tMatches.map(t => t.replace(/<[^>]+>/g, '')).join('');
                    }).filter(l => l.trim().length > 0);
                    if (lines.length > 0) extractedPieces.push(lines.join('\n'));
                  }
                } else if (fileType === 'xlsx') {
                  const tMatches = xmlStr.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || xmlStr.match(/<v[^>]*>([\s\S]*?)<\/v>/g) || [];
                  const lines = tMatches.map(t => t.replace(/<[^>]+>/g, '').trim()).filter(l => l.length > 0);
                  if (lines.length > 0) extractedPieces.push(lines.join('\t'));
                }
              }
            } catch (err) {
              console.warn('Zip entry error:', fileName, err);
            }
          }
          i = dataStart + (compSize > 0 ? compSize : 1);
        } else {
          i++;
        }
      }

      if (extractedPieces.length > 0) {
        return extractedPieces.join('\n\n');
      }

      // Escaneo de respaldo para etiquetas xml sin compresión
      const rawText = textDecoder.decode(bytes);
      if (fileType === 'docx') {
        const tAll = rawText.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g);
        if (tAll) return tAll.map(t => t.replace(/<[^>]+>/g, '')).join('\n');
      } else if (fileType === 'pptx') {
        const tAll = rawText.match(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g);
        if (tAll) return tAll.map(t => t.replace(/<[^>]+>/g, '')).join('\n');
      }
    } catch (e) {
      console.warn('extractTextFromZip warning:', e);
    }
    return '';
  },

  async extractTextFromPDF(arrayBuffer) {
    // 1. Probar con PDF.js si está cargado en ventana
    if (window.pdfjsLib && window.pdfjsLib.getDocument) {
      try {
        const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const pageTexts = [];
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const content = await page.getTextContent();
          const strings = content.items.map(it => it.str);
          pageTexts.push(strings.join(' '));
        }
        if (pageTexts.length > 0) {
          return pageTexts.join('\n\n');
        }
      } catch (err) {
        console.warn('PDF.js extract warning:', err);
      }
    }

    // 2. Extractor nativo de texto de PDF (streams de texto y comandos Tj/TJ)
    try {
      const bytes = new Uint8Array(arrayBuffer);
      const latin = new TextDecoder('latin1').decode(bytes);
      const textPieces = [];

      const tjMatches = latin.match(/\(([^()]{1,250})\)\s*Tj/g);
      if (tjMatches && tjMatches.length > 3) {
        return tjMatches.map(m => m.replace(/\)\s*Tj$/, '').replace(/^\(/, '')).join('\n');
      }

      const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
      let match;
      while ((match = streamRegex.exec(latin)) !== null) {
        const sRaw = match[1];
        const sBytes = new Uint8Array(sRaw.length);
        for (let j = 0; j < sRaw.length; j++) sBytes[j] = sRaw.charCodeAt(j) & 0xff;
        try {
          if (typeof DecompressionStream !== 'undefined') {
            const ds = new DecompressionStream('deflate');
            const writer = ds.writable.getWriter();
            writer.write(sBytes);
            writer.close();
            const dec = await new Response(ds.readable).arrayBuffer();
            const decStr = new TextDecoder('utf-8', { fatal: false }).decode(dec);
            const subMatches = decStr.match(/\(([^()]{1,250})\)\s*Tj/g);
            if (subMatches) {
              textPieces.push(subMatches.map(m => m.replace(/\)\s*Tj$/, '').replace(/^\(/, '')).join(' '));
            }
          }
        } catch (err) {}
      }
      if (textPieces.length > 0) return textPieces.join('\n\n');
    } catch (e) {
      console.warn('Native PDF fallback warning:', e);
    }
    return '';
  },

  exportChallenge() {
    const c = this.currentChallenge;
    if (!c) return;
    const jsonStr = JSON.stringify(c, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dlAnchor = document.createElement('a');
    const safeTitle = (c.title ? c.title.toLowerCase().replace(/[^a-z0-9]/gi, '_') : 'cuestionario_mentix');
    dlAnchor.setAttribute("href", url);
    dlAnchor.setAttribute("download", `${safeTitle}.mentix`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  },

  insertSampleTemplate() {
    const textarea = document.getElementById('creator-import-textarea');
    if (!textarea) return;
    textarea.value = 
`1. ¿Cuál es la capital de Colombia?
a) Medellín
b) Cali
c) Bogotá*
d) Barranquilla

2. ¿Cuál es el río más largo y caudaloso del mundo?
a) Río Nilo
b) Río Amazonas*
c) Río Misisipi
d) Río Danubio

3. La fotosíntesis de las plantas produce oxígeno como subproducto.
Respuesta: Verdadero

4. ¿En qué año llegó la misión Apolo 11 con el ser humano a la Luna?
a) 1965
b) 1969 [x]
c) 1972
d) 1980

5. ¿Qué molécula contiene las instrucciones genéticas de los seres vivos?
a) Hemoglobina
b) ADN*
c) Glucosa
d) Insulina`;
  },

  processImport() {
    const textarea = document.getElementById('creator-import-textarea');
    const replaceCheck = document.getElementById('file-replace-check');
    const forcedTypeSelect = document.getElementById('file-type-select');
    const forcedType = forcedTypeSelect ? forcedTypeSelect.value : 'auto';
    const rawText = textarea ? textarea.value.trim() : '';

    if (!rawText) {
      alert('⚠️ Por favor selecciona un archivo o escribe/pega tus preguntas en el área de texto.');
      return;
    }

    const parsedQuestions = this.parseQuestions(rawText);

    if (!parsedQuestions || parsedQuestions.length === 0) {
      alert('⚠️ No se lograron detectar preguntas válidas en el texto.\n\nVerifica que sigan un formato numerado (1. Pregunta), opciones con letras (a, b, c, d) y un asterisco (*) o la línea "Respuesta: B" para indicar la correcta.');
      return;
    }

    // Si el usuario eligió forzar un tipo de pregunta específico
    if (forcedType && forcedType !== 'auto') {
      parsedQuestions.forEach(q => {
        q.type = forcedType;
        if (forcedType === 'boolean') {
          q.options = [
            { text: 'Verdadero', shape: '✦', color: 'opt-1' },
            { text: 'Falso', shape: '⬢', color: 'opt-2' }
          ];
          q.correctAnswer = 0;
          if (q.timeLimit > 20) q.timeLimit = 15;
        } else if (forcedType === 'multi') {
          if (!Array.isArray(q.correctAnswer)) {
            q.correctAnswer = (q.correctAnswer !== undefined && q.correctAnswer !== null) ? [q.correctAnswer] : [0];
          }
        } else if (forcedType === 'text') {
          const ans = (q.options && q.options[q.correctAnswer]) ? q.options[q.correctAnswer].text : (q.correctAnswer || 'Respuesta');
          q.acceptedAnswers = [String(ans)];
          q.correctAnswer = String(ans);
          q.options = [];
        } else if (forcedType === 'open') {
          q.acceptedAnswers = [];
          q.correctAnswer = null;
          q.options = [];
        } else if (forcedType === 'poll') {
          q.correctAnswer = null;
          q.points = 0;
        } else if (forcedType === 'single') {
          if (Array.isArray(q.correctAnswer)) q.correctAnswer = q.correctAnswer[0] || 0;
        }
      });
    }

    const replace = replaceCheck ? replaceCheck.checked : false;

    if (replace) {
      this.currentChallenge.questions = parsedQuestions;
    } else {
      // Si la primera pregunta está vacía, reemplazarla
      if (this.currentChallenge.questions.length === 1 && !this.currentChallenge.questions[0].text.trim()) {
        this.currentChallenge.questions = parsedQuestions;
      } else {
        this.currentChallenge.questions.push(...parsedQuestions);
      }
    }

    if (window.soundEngine && window.soundEngine.playCorrect) {
      window.soundEngine.playCorrect();
    }

    this.closeFileImportModal();
    this.render();
    alert(`🎉 ¡Se importaron con éxito ${parsedQuestions.length} preguntas al cuestionario!\nPuedes revisarlas, cambiar tiempos y editarlas.`);
  },

  parseDelimitedLine(line) {
    if (!line) return [];
    let delimiter = '\t';
    if (line.includes('\t')) {
      delimiter = '\t';
    } else {
      const commas = (line.match(/,/g) || []).length;
      const semis = (line.match(/;/g) || []).length;
      delimiter = semis >= commas ? ';' : ',';
    }

    const cols = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols.map(c => c.replace(/^"|"$/g, '').trim());
  },

  parseCaseStudyFromText(rawText) {
    if (!rawText || typeof rawText !== 'string') return [];
    const text = rawText.trim();
    if (!text) return [];

    // Dividir en bloques si hay múltiples casos prácticos
    const blocks = text.split(/(?=\n\s*(?:Caso\s+pr[aá]ctico|Caso\s*#?\d+|Caso\s+situacional)\b)/i)
      .map(b => b.trim())
      .filter(Boolean);

    const questions = [];

    for (const block of blocks) {
      // 1. Extraer título del caso
      let caseTitle = '';
      const titleMatch = block.match(/^(?:Caso\s+pr[aá]ctico|Caso\s*#?\d*|Caso\s+situacional|Situaci[oó]n|An[aá]lisis)[\:\s\-]+([^\n]+)/i);
      if (titleMatch) {
        caseTitle = titleMatch[1].trim();
      } else {
        caseTitle = 'Caso práctico';
      }

      // 2. Extraer partes delimitadas por Pregunta / Opciones / Respuesta / Justificación / Normativa
      let caseContext = '';
      let qText = '';
      let options = [];
      let correctAnswer = 0;
      let explanation = '';
      let referenceNorm = '';

      // Normativa de referencia
      const normMatch = block.match(/(?:^|\n)\s*Normativa(?:\s+de\s+referencia)?[\:\s\-]+([\s\S]+?)$/i);
      if (normMatch) {
        referenceNorm = normMatch[1].trim();
      }

      // Justificación pedagógica
      const justMatch = block.match(/(?:^|\n)\s*Justificaci[oó]n[\:\s\-]+([\s\S]+?)(?=\n\s*Normativa|$)/i);
      if (justMatch) {
        explanation = justMatch[1].trim();
      }

      // Respuesta correcta
      const ansMatch = block.match(/Respuesta\s+correcta[\:\s]+([A-Da-d1-4])/i);
      if (ansMatch) {
        const val = ansMatch[1].trim().toUpperCase();
        const map = { 'A': 0, 'B': 1, 'C': 2, 'D': 3, '1': 0, '2': 1, '3': 2, '4': 3 };
        if (map[val] !== undefined) correctAnswer = map[val];
      }

      // Encontrar las opciones A, B, C, D
      const optRegex = /^[A-D][\.\)\-]\s+([\s\S]+?)(?=\n\s*[A-D][\.\)\-]|\n\s*Respuesta|\n\s*Justificaci[oó]n|\n\s*Normativa|$)/gim;
      const optMatches = [...block.matchAll(optRegex)];
      if (optMatches && optMatches.length >= 2) {
        options = optMatches.map(m => m[1].trim().replace(/\n+/g, ' '));
      }

      // Contexto y Enunciado de Pregunta
      const pregSplit = block.split(/\n\s*Pregunta\b[\:\s]*/i);
      if (pregSplit.length > 1) {
        let rawContext = pregSplit[0].replace(/^(?:Caso\s+pr[aá]ctico|Caso\s*#?\d*|Caso\s+situacional|Situaci[oó]n|An[aá]lisis)[\:\s\-]+[^\n]+\n*/i, '').trim();
        caseContext = rawContext;

        const postPreg = pregSplit[1];
        const firstOptIndex = postPreg.search(/\n\s*[A-D][\.\)\-]\s+/i);
        if (firstOptIndex !== -1) {
          qText = postPreg.substring(0, firstOptIndex).trim();
        } else {
          qText = postPreg.split(/\n/)[0].trim();
        }
      } else {
        const firstOptIndex = block.search(/\n\s*[A-D][\.\)\-]\s+/i);
        if (firstOptIndex !== -1) {
          const preOpts = block.substring(0, firstOptIndex)
            .replace(/^(?:Caso\s+pr[aá]ctico|Caso\s*#?\d*|Caso\s+situacional|Situaci[oó]n|An[aá]lisis)[\:\s\-]+[^\n]+\n*/i, '')
            .trim();
          
          const qMarkIdx = preOpts.lastIndexOf('¿');
          if (qMarkIdx !== -1) {
            caseContext = preOpts.substring(0, qMarkIdx).trim();
            qText = preOpts.substring(qMarkIdx).trim();
          } else {
            const paragraphs = preOpts.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
            if (paragraphs.length > 1) {
              qText = paragraphs.pop();
              caseContext = paragraphs.join('\n\n');
            } else {
              caseContext = preOpts;
              qText = '¿Cuál sería la actuación más adecuada frente a los hechos identificados?';
            }
          }
        }
      }

      if (options.length >= 2 || caseContext.length > 20) {
        questions.push(this.buildQuestionItem(
          qText || '¿Cuál sería la actuación más adecuada frente a los hechos identificados?',
          options.length >= 2 ? options : ['Opción A', 'Opción B', 'Opción C', 'Opción D'],
          correctAnswer,
          'case',
          90,
          1500,
          {
            caseTitle,
            caseContext,
            explanation,
            referenceNorm
          }
        ));
      }
    }

    return questions;
  },

  parseQuestions(rawText) {
    if (!rawText || !rawText.trim()) return [];
    let text = rawText.trim();

    // 0. Detectar si es un Caso Práctico / Situacional estructurado
    if (/(?:caso\s+pr[aá]ctico|caso\s+situacional|situaci[oó]n\s+problem[aá]tica)/i.test(text) || 
        (/\bPregunta\b/i.test(text) && /\bRespuesta\s+correcta\b/i.test(text) && /\b(?:Justificaci[oó]n|Normativa)\b/i.test(text))) {
      const caseQuestions = this.parseCaseStudyFromText(text);
      if (caseQuestions && caseQuestions.length > 0) {
        return caseQuestions;
      }
    }

    // 1. Detectar si es formato JSON (.json / .mentix)
    if (text.startsWith('[') || text.startsWith('{')) {
      try {
        const parsed = JSON.parse(text);
        const list = Array.isArray(parsed) ? parsed : (parsed.questions || []);
        if (list.length > 0) {
          return list.map(q => {
            const qText = q.text || q.pregunta || q.question || 'Pregunta';
            const rawOpts = q.options || q.opciones || [q.a, q.b, q.c, q.d].filter(Boolean);
            let correct = q.correctAnswer ?? q.correcta ?? q.answer ?? 0;
            if (typeof correct === 'string') {
              const letterIdx = ['a', 'b', 'c', 'd', 'e', 'f'].indexOf(correct.toLowerCase().trim());
              if (letterIdx >= 0) correct = letterIdx;
              else {
                const foundIdx = rawOpts.findIndex(o => (typeof o === 'string' ? o : o.text).toLowerCase().trim() === correct.toLowerCase().trim());
                if (foundIdx >= 0) correct = foundIdx;
                else correct = parseInt(correct) || 0;
              }
            }
            const item = this.buildQuestionItem(
              qText,
              rawOpts,
              correct,
              q.type || (rawOpts.length === 2 ? 'boolean' : 'single'),
              (q.timeLimit !== undefined && q.timeLimit !== null) ? q.timeLimit : (this.currentChallenge?.timePerQuestion === 0 ? 0 : (q.type === 'case' ? 90 : 20)),
              q.points || (q.type === 'case' ? 1500 : 1000),
              {
                caseTitle: q.caseTitle,
                caseContext: q.caseContext,
                explanation: q.explanation,
                referenceNorm: q.referenceNorm
              }
            );
            if (q.caseTitle) item.caseTitle = q.caseTitle;
            if (q.caseContext) item.caseContext = q.caseContext;
            if (q.explanation) item.explanation = q.explanation;
            if (q.referenceNorm) item.referenceNorm = q.referenceNorm;
            return item;
          });
        }
      } catch (e) {}
    }

    // 2. Detectar si es formato CSV / TSV / Excel tabulado (con reconocimiento inteligente de encabezados y hoja de respuestas)
    const allLines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const delimitedRows = [];
    for (const l of allLines) {
      if (l.includes('\t') || l.includes(';') || l.includes(',')) {
        const cols = this.parseDelimitedLine(l);
        if (cols.length >= 2) {
          delimitedRows.push(cols);
        }
      }
    }

    // Si al menos 2 filas o más del 40% de las líneas son tabulares con 2+ columnas
    if (delimitedRows.length >= 2 || (delimitedRows.length >= 1 && allLines.length <= 2)) {
      const normHdr = (s) => String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      const resolveAnswerIndex = (rawVal, rawText, optionsList) => {
        const val = String(rawVal || '').trim();
        if (/^[a-fA-F]$/.test(val)) {
          const idx = ['a', 'b', 'c', 'd', 'e', 'f'].indexOf(val.toLowerCase());
          if (idx >= 0 && idx < optionsList.length) return idx;
        }
        const letterPrefix = val.match(/^(?:opcion|option|respuesta|rta|letra)?\s*([a-fA-F])(?:[\.\)\:]|$)/i);
        if (letterPrefix) {
          const idx = ['a', 'b', 'c', 'd', 'e', 'f'].indexOf(letterPrefix[1].toLowerCase());
          if (idx >= 0 && idx < optionsList.length) return idx;
        }
        if (/^[1-6]$/.test(val)) {
          const idx = parseInt(val, 10) - 1;
          if (idx >= 0 && idx < optionsList.length) return idx;
        }
        if (/^(verdadero|true)$/i.test(val)) return 0;
        if (/^(falso|false)$/i.test(val)) return Math.min(1, optionsList.length - 1);

        // Buscar por coincidencia exacta o parcial con el texto de la respuesta
        const candidates = [rawText, rawVal].map(x => normHdr(x)).filter(Boolean);
        for (const cand of candidates) {
          const exactIdx = optionsList.findIndex(o => normHdr(o) === cand);
          if (exactIdx >= 0) return exactIdx;
        }
        for (const cand of candidates) {
          if (cand.length >= 4) {
            const partIdx = optionsList.findIndex(o => normHdr(o).includes(cand) || cand.includes(normHdr(o)));
            if (partIdx >= 0) return partIdx;
          }
        }
        return -1;
      };

      const detectQuestionHeader = (cols) => {
        const norm = cols.map(normHdr);
        let idCol = -1;
        let topicCol = -1;
        let questionCol = -1;
        let answerCol = -1;
        let answerTextCol = -1;
        let timeCol = -1;
        let pointsCol = -1;
        const optionCols = [];

        norm.forEach((h, idx) => {
          if (!h) return;
          if (idCol === -1 && /^(id|no\.?|n°|nº|#|num|numero|codigo|item|orden)$/.test(h)) {
            idCol = idx;
          } else if (topicCol === -1 && /^(tema|topic|categoria|materia|area|modulo|unidad|subtema|seccion|dominio|eje)$/.test(h)) {
            topicCol = idx;
          } else if (questionCol === -1 && /^(pregunta|question|enunciado|reactivo|consigna|texto de pregunta|pregunta \/ enunciado)$/.test(h)) {
            questionCol = idx;
          } else if (/^(opcion|option|alternativa|inciso|respuesta\s*[a-f1-6]|resp\s*[a-f1-6]|[a-f])(\s*[a-f1-6])?$/.test(h)) {
            optionCols.push(idx);
          } else if (answerCol === -1 && /^(respuesta correcta|correcta|correct answer|clave|solucion|rta|respuesta|letra correcta|answer|correct)$/.test(h)) {
            answerCol = idx;
          } else if (answerTextCol === -1 && /^(texto de respuesta|respuesta texto|explicacion|justificacion|retroalimentacion|feedback)$/.test(h)) {
            answerTextCol = idx;
          } else if (timeCol === -1 && /^(tiempo|time|segundos|duracion)$/.test(h)) {
            timeCol = idx;
          } else if (pointsCol === -1 && /^(puntos|points|puntaje|valor)$/.test(h)) {
            pointsCol = idx;
          }
        });

        if (questionCol !== -1 && optionCols.length >= 2) {
          return { idCol, topicCol, questionCol, optionCols, answerCol, answerTextCol, timeCol, pointsCol };
        }
        if (questionCol !== -1 && cols.length >= questionCol + 3) {
          // Si tiene columna Pregunta pero encabezados de opciones no estándar, tomar columnas restantes no-metadato
          const used = new Set([idCol, topicCol, questionCol, answerCol, answerTextCol, timeCol, pointsCol].filter(x => x >= 0));
          const inferredOpts = [];
          for (let i = questionCol + 1; i < cols.length; i++) {
            if (!used.has(i)) inferredOpts.push(i);
          }
          if (inferredOpts.length >= 2) {
            return { idCol, topicCol, questionCol, optionCols: inferredOpts, answerCol, answerTextCol, timeCol, pointsCol };
          }
        }
        return null;
      };

      const detectAnswerKeyHeader = (cols) => {
        const norm = cols.map(normHdr);
        let idCol = -1;
        let answerCol = -1;
        let answerTextCol = -1;
        let hasQuestionOrOpts = false;

        norm.forEach((h, idx) => {
          if (!h) return;
          if (/^(pregunta|question|enunciado|opcion|option|alternativa)/.test(h)) {
            hasQuestionOrOpts = true;
          } else if (idCol === -1 && /^(id|no\.?|n°|nº|#|num|numero|codigo|item|pregunta id)$/.test(h)) {
            idCol = idx;
          } else if (answerCol === -1 && /^(respuesta correcta|correcta|correct answer|clave|solucion|rta|letra|answer|correct|respuesta)$/.test(h)) {
            answerCol = idx;
          } else if (answerTextCol === -1 && /^(texto de respuesta|respuesta texto|texto|explicacion|justificacion|descripcion)$/.test(h)) {
            answerTextCol = idx;
          }
        });

        if (!hasQuestionOrOpts && idCol !== -1 && (answerCol !== -1 || answerTextCol !== -1)) {
          return { idCol, answerCol, answerTextCol };
        }
        return null;
      };

      // Fase A: Escanear si el archivo tiene encabezados estructurados (soporta tabla de preguntas + tabla separada de respuestas por ID)
      let hasAnyStructuredHeader = false;
      let activeMode = null; // 'questions' | 'answer_key'
      let qHeader = null;
      let kHeader = null;
      const structuredEntries = [];
      const answerKeyMap = new Map();

      for (const row of delimitedRows) {
        const qH = detectQuestionHeader(row);
        if (qH) {
          hasAnyStructuredHeader = true;
          activeMode = 'questions';
          qHeader = qH;
          continue;
        }
        const kH = detectAnswerKeyHeader(row);
        if (kH) {
          hasAnyStructuredHeader = true;
          activeMode = 'answer_key';
          kHeader = kH;
          continue;
        }

        if (activeMode === 'answer_key' && kHeader) {
          const rowId = String(row[kHeader.idCol] || '').trim();
          if (!rowId) continue;
          const ansVal = kHeader.answerCol >= 0 ? String(row[kHeader.answerCol] || '').trim() : '';
          const ansTxt = kHeader.answerTextCol >= 0 ? String(row[kHeader.answerTextCol] || '').trim() : '';
          if (ansVal || ansTxt) {
            answerKeyMap.set(rowId.toLowerCase(), { ansVal, ansTxt });
          }
          continue;
        }

        if (activeMode === 'questions' && qHeader) {
          const qText = String(row[qHeader.questionCol] || '').trim();
          if (!qText) continue;

          const rowId = qHeader.idCol >= 0 ? String(row[qHeader.idCol] || '').trim() : '';
          const topic = qHeader.topicCol >= 0 ? String(row[qHeader.topicCol] || '').trim() : '';
          let inlineCorrectIdx = -1;

          const optCols = qHeader.optionCols
            .map(idx => String(row[idx] || '').trim())
            .map((opt, idx) => {
              let clean = opt;
              if (/\*|✓|\[x\]|\(x\)|\(correcta\)|\(correct\)/i.test(clean)) {
                if (inlineCorrectIdx === -1) inlineCorrectIdx = idx;
                clean = clean.replace(/\*|✓|\[x\]|\(x\)|\(correcta\)|\(correct\)/gi, '').trim();
              }
              return clean.replace(/^(?:[a-fA-F1-6][\.\)\-]|[-*•])\s*/, '').trim();
            })
            .filter(Boolean);

          if (optCols.length < 2) continue;

          const rawAns = qHeader.answerCol >= 0 ? String(row[qHeader.answerCol] || '').trim() : '';
          const rawAnsTxt = qHeader.answerTextCol >= 0 ? String(row[qHeader.answerTextCol] || '').trim() : '';
          const timeVal = qHeader.timeCol >= 0 ? parseInt(row[qHeader.timeCol], 10) : NaN;
          const ptsVal = qHeader.pointsCol >= 0 ? parseInt(row[qHeader.pointsCol], 10) : NaN;

          structuredEntries.push({
            rowId,
            topic,
            qText,
            optCols,
            inlineCorrectIdx,
            rawAns,
            rawAnsTxt,
            timeLimit: !isNaN(timeVal) ? timeVal : undefined,
            points: !isNaN(ptsVal) ? ptsVal : undefined
          });
        }
      }

      if (hasAnyStructuredHeader && structuredEntries.length > 0) {
        const results = structuredEntries.map((entry, idx) => {
          let correctIdx = entry.inlineCorrectIdx;

          // 1. Intentar con respuesta en la misma fila
          if (correctIdx === -1 && (entry.rawAns || entry.rawAnsTxt)) {
            correctIdx = resolveAnswerIndex(entry.rawAns, entry.rawAnsTxt, entry.optCols);
          }

          // 2. Intentar con la tabla/hoja de Respuestas Correctas vinculada por ID
          const lookupKey = (entry.rowId || String(idx + 1)).toLowerCase();
          if (correctIdx === -1 && answerKeyMap.has(lookupKey)) {
            const keyEntry = answerKeyMap.get(lookupKey);
            correctIdx = resolveAnswerIndex(keyEntry.ansVal, keyEntry.ansTxt, entry.optCols);
          }

          if (correctIdx < 0 || correctIdx >= entry.optCols.length) correctIdx = 0;

          const isBool = entry.optCols.length === 2 && (
            entry.optCols[0].toLowerCase().includes('verdadero') || entry.optCols[0].toLowerCase().includes('falso') ||
            entry.optCols[1].toLowerCase().includes('verdadero') || entry.optCols[1].toLowerCase().includes('falso')
          );

          const item = this.buildQuestionItem(
            entry.qText,
            entry.optCols,
            correctIdx,
            isBool ? 'boolean' : 'single',
            entry.timeLimit,
            entry.points
          );
          if (entry.topic) item.topic = entry.topic;
          return item;
        });

        if (results.length > 0) return results;
      }

      // Fase B: Respaldo para archivos CSV sin fila de encabezados
      const results = [];
      for (const cleanCols of delimitedRows) {
        if (cleanCols.length < 3) continue;
        if (/^(id|n°|#|pregunta|question|enunciado|item|tema)/i.test(cleanCols[0]) && /tema|pregunta|opci[oó]n|answer|respuesta|correcta/i.test(cleanCols[1])) {
          continue;
        }

        // Detectar si la fila viene sin encabezado pero con formato [ID, Tema, Pregunta, OptA, OptB, ...]
        let qColIdx = 0;
        if (/^\d+$/.test(cleanCols[0]) && cleanCols.length >= 5) {
          if (/[¿?]/.test(cleanCols[2])) qColIdx = 2;
          else if (/[¿?]/.test(cleanCols[1])) qColIdx = 1;
        }

        const qText = cleanCols[qColIdx].replace(/^[-=~#*_]{2,}\s*[^-\n=]+\s*[-=~#*_]{2,}/g, '').trim();
        if (!qText) continue;

        let lastCol = cleanCols[cleanCols.length - 1];
        let optCols = cleanCols.slice(qColIdx + 1);
        let correctIdx = 0;
        let isAnswerInLastCol = false;

        const isLetter = /^[a-fA-F]$/.test(lastCol);
        const isDigit = /^[1-6]$/.test(lastCol);
        const isBoolWord = /^(verdadero|falso|true|false)$/i.test(lastCol);
        const hasExplicitAnswer = /^correct[ao]|resp|^rta|ans/i.test(lastCol);

        if (optCols.length >= 3 && (isLetter || isDigit || isBoolWord || hasExplicitAnswer)) {
          isAnswerInLastCol = true;
          if (isLetter) {
            correctIdx = ['a', 'b', 'c', 'd', 'e', 'f'].indexOf(lastCol.toLowerCase());
          } else if (isDigit) {
            correctIdx = parseInt(lastCol) - 1;
          } else if (isBoolWord) {
            correctIdx = /^verdadero|^true/i.test(lastCol) ? 0 : 1;
          }
          optCols.pop();
        }

        optCols = optCols.map((opt, idx) => {
          let clean = opt;
          if (/\*|✓|\[x\]|\(x\)|\(correcta\)|\(correct\)/i.test(clean)) {
            if (!isAnswerInLastCol) correctIdx = idx;
            clean = clean.replace(/\*|✓|\[x\]|\(x\)|\(correcta\)|\(correct\)/gi, '').trim();
          }
          return clean.replace(/^(?:[a-fA-F1-6][\.\)\-]|[-*•])\s*/, '').trim();
        }).filter(Boolean);

        if (optCols.length >= 2) {
          const isBool = optCols.length === 2 && (
            optCols[0].toLowerCase().includes('verdadero') || optCols[0].toLowerCase().includes('falso') ||
            optCols[1].toLowerCase().includes('verdadero') || optCols[1].toLowerCase().includes('falso')
          );
          results.push(this.buildQuestionItem(qText, optCols, correctIdx, isBool ? 'boolean' : 'single'));
        }
      }
      if (results.length > 0) return results;
    }

    // 3. Procesar texto estructurado y documentos (Word, PDF, PowerPoint, texto libre)
    text = text.replace(/^[-=~#*_]{2,}\s*[^-\n=]+\s*[-=~#*_]{2,}\s*$/gm, '');

    const rawBlocks = text.split(/\n\s*(?=(?:\b(?:Pregunta|Item|P|Q)\s*\d*[\.\:\)]|\d+[\.\)\-]\s+|¿))/i);
    const blocksToProcess = rawBlocks.length > 1 ? rawBlocks : text.split(/\n\s*\n+/);
    const parsedQuestions = [];

    for (let block of blocksToProcess) {
      block = block.trim();
      if (!block) continue;

      const blockLines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (blockLines.length === 0) continue;

      while (blockLines.length > 1 && (/^[-=~#*_]{2,}/.test(blockLines[0]) || /^(?:Unidad|Cap[ií]tulo|Tema|M[oó]dulo)\b/i.test(blockLines[0]))) {
        blockLines.shift();
      }

      let qText = '';
      const options = [];
      let correctAnswer = 0;
      let multiCorrect = [];

      let optStartIndex = -1;
      for (let i = 0; i < blockLines.length; i++) {
        if (i === 0 && blockLines.length > 1) continue;
        const line = blockLines[i];
        const isOpt = /^(?:[a-fA-F][\.\)\-]|[-*•]|\([a-fA-F]\)|\[[a-fA-F]\])\s*/.test(line) ||
                      (/^[1-6][\.\)\-]\s+/.test(line) && !line.includes('?') && !line.includes('¿')) ||
                      /^(?:Respuesta|Correcta|Soluci[oó]n|Rta|R|Clave|Ans)[\:\s]/i.test(line);
        if (isOpt) {
          optStartIndex = i;
          break;
        }
      }

      if (optStartIndex === -1) {
        const fullBlock = blockLines.join(' ');
        const inlineMatch = fullBlock.match(/(?:^|[\s])([a-dA-D][\.\)\-]\s+[^a-dA-D\.\)\-]+)/g);
        if (inlineMatch && inlineMatch.length >= 2) {
          const firstOptPos = fullBlock.search(/\b[a-dA-D][\.\)\-]\s+/);
          if (firstOptPos > 0) {
            qText = fullBlock.slice(0, firstOptPos).replace(/^\d+[\.\)\-]\s*/, '').replace(/^Pregunta\s*\d*[\.\:]\s*/i, '').trim();
            for (const item of inlineMatch) {
              let optText = item.trim();
              let isCorr = false;
              if (/\*|✓|\[x\]/i.test(optText)) {
                isCorr = true;
                optText = optText.replace(/\*|✓|\[x\]/gi, '').trim();
              }
              optText = optText.replace(/^[a-dA-D][\.\)\-]\s*/, '').trim();
              if (optText) {
                if (isCorr) correctAnswer = options.length;
                options.push(optText);
              }
            }
            if (options.length >= 2) {
              parsedQuestions.push(this.buildQuestionItem(qText, options, correctAnswer));
              continue;
            }
          }
        }

        qText = blockLines[0].replace(/^\d+[\.\)\-]\s*/, '').replace(/^Pregunta\s*\d*[\.\:]\s*/i, '').trim();
        if (/respuesta[\:\s]+verdadero|es\s+verdadero/i.test(fullBlock)) {
          parsedQuestions.push(this.buildQuestionItem(qText, ['Verdadero', 'Falso'], 0, 'boolean'));
          continue;
        } else if (/respuesta[\:\s]+falso|es\s+falso/i.test(fullBlock)) {
          parsedQuestions.push(this.buildQuestionItem(qText, ['Verdadero', 'Falso'], 1, 'boolean'));
          continue;
        }

        const ansMatch = fullBlock.match(/(?:Respuesta|Correcta|Soluci[oó]n|Rta|R)[\:\s]+(.+)/i);
        if (ansMatch) {
          const ansVal = ansMatch[1].trim();
          qText = blockLines.filter(l => !/^(?:Respuesta|Correcta|Soluci[oó]n|Rta|R)[\:\s]/i.test(l)).join(' ').replace(/^\d+[\.\)\-]\s*/, '').trim();
          parsedQuestions.push(this.buildQuestionItem(qText, [ansVal], ansVal, 'text'));
          continue;
        } else if (qText.length > 15) {
          parsedQuestions.push(this.buildQuestionItem(qText, [], null, 'open'));
          continue;
        }
        continue;
      }

      qText = blockLines.slice(0, optStartIndex).join(' ')
        .replace(/^[-=~#*_]{2,}\s*[^-\n=]+\s*[-=~#*_]{2,}/g, '')
        .replace(/^\d+[\.\)\-]\s*/, '')
        .replace(/^Pregunta\s*\d*[\.\:]\s*/i, '')
        .trim();

      if (!qText) qText = blockLines[0].replace(/^\d+[\.\)\-]\s*/, '').trim();

      for (let i = optStartIndex; i < blockLines.length; i++) {
        const line = blockLines[i];

        const ansMatch = line.match(/^(?:Respuesta|Correcta|Soluci[oó]n|Rta|R|Clave|Ans)[\:\s]+([a-fA-F1-6]|Verdadero|Falso|True|False|.*)/i);
        if (ansMatch) {
          const ansVal = ansMatch[1].trim();
          if (/^verdadero|^true/i.test(ansVal)) {
            correctAnswer = 0;
          } else if (/^falso|^false/i.test(ansVal)) {
            correctAnswer = 1;
          } else if (/^[a-fA-F]$/i.test(ansVal)) {
            correctAnswer = ['a', 'b', 'c', 'd', 'e', 'f'].indexOf(ansVal.toLowerCase());
          } else if (/^[1-6]$/.test(ansVal)) {
            correctAnswer = parseInt(ansVal) - 1;
          } else {
            const foundIdx = options.findIndex(o => o.toLowerCase() === ansVal.toLowerCase());
            if (foundIdx >= 0) correctAnswer = foundIdx;
          }
          continue;
        }

        let isCorrectThisOpt = false;
        let cleanOpt = line;

        if (/\*|✓|\[x\]|\(x\)|\(correcta\)|\(correct\)/i.test(cleanOpt)) {
          isCorrectThisOpt = true;
          cleanOpt = cleanOpt.replace(/\*|✓|\[x\]|\(x\)|\(correcta\)|\(correct\)/gi, '').trim();
        }

        cleanOpt = cleanOpt.replace(/^(?:[a-fA-F1-6][\.\)\-]|[-*•])\s*/, '').trim();

        if (cleanOpt.length > 0) {
          const optIndex = options.length;
          options.push(cleanOpt);
          if (isCorrectThisOpt) {
            correctAnswer = optIndex;
            multiCorrect.push(optIndex);
          }
        }
      }

      if (options.length === 0) {
        options.push('Verdadero', 'Falso');
      }

      if (options.length >= 2) {
        const isBool = options.length === 2 && (
          options[0].toLowerCase().includes('verdadero') || options[0].toLowerCase().includes('falso') ||
          options[1].toLowerCase().includes('verdadero') || options[1].toLowerCase().includes('falso')
        );
        const qType = multiCorrect.length > 1 ? 'multi' : (isBool ? 'boolean' : 'single');
        const finalAns = multiCorrect.length > 1 ? multiCorrect : correctAnswer;
        parsedQuestions.push(this.buildQuestionItem(qText, options, finalAns, qType));
      }
    }

    return parsedQuestions;
  },

  buildQuestionItem(text, optionsArray, correctAnswerIndex = 0, type = 'single', timeLimit = 20, points = 1000, extra = {}) {
    const isBool = type === 'boolean' || (Array.isArray(optionsArray) && optionsArray.length === 2 && (
      (optionsArray[0].toLowerCase?.().includes('verdadero') || optionsArray[0].toLowerCase?.().includes('true')) ||
      (optionsArray[1].toLowerCase?.().includes('verdadero') || optionsArray[1].toLowerCase?.().includes('true'))
    ));
    const isText = type === 'text';
    const isOpen = type === 'open';
    const isPoll = type === 'poll';
    const isMulti = type === 'multi';
    const isCase = type === 'case';

    const shapes = ['✦', '⬢', '⚡', '🛡️', '⬟', '💎'];
    const caseShapes = ['A', 'B', 'C', 'D', 'E', 'F'];
    const colors = ['opt-1', 'opt-2', 'opt-3', 'opt-4', 'opt-1', 'opt-2'];

    if (isOpen) {
      return {
        id: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        text: this.sanitizeCaseToProse(text || '', 1),
        type: 'open',
        media: '',
        mediaType: 'none',
        timeLimit: (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 30,
        points: points || 1000,
        options: [],
        correctAnswer: null
      };
    }

    if (isText) {
      const ans = typeof correctAnswerIndex === 'string' ? correctAnswerIndex : (optionsArray?.[0] || 'Respuesta');
      return {
        id: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        text: this.sanitizeCaseToProse(text || '', 1),
        type: 'text',
        media: '',
        mediaType: 'none',
        timeLimit: (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 20,
        points: points || 1000,
        options: [],
        acceptedAnswers: [String(ans).trim()],
        correctAnswer: String(ans).trim()
      };
    }

    if (isCase) {
      const opts = (optionsArray || []).map((o, idx) => {
        const txt = typeof o === 'string' ? o : (o.text || '');
        return {
          text: txt.trim(),
          shape: caseShapes[idx] || shapes[idx % shapes.length],
          color: colors[idx % colors.length]
        };
      });
      while (opts.length < 4) {
        const idx = opts.length;
        opts.push({
          text: `Opción ${caseShapes[idx] || (idx + 1)}`,
          shape: caseShapes[idx] || shapes[idx % shapes.length],
          color: colors[idx % colors.length]
        });
      }
      return {
        id: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        text: this.sanitizeCaseToProse(text || '', 1),
        type: 'case',
        caseTitle: extra.caseTitle || '',
        caseContext: this.sanitizeCaseToProse(extra.caseContext || '', 2),
        explanation: extra.explanation || '',
        referenceNorm: extra.referenceNorm || '',
        media: '',
        mediaType: 'none',
        timeLimit: (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 90,
        points: points || 1500,
        options: opts,
        correctAnswer: Math.max(0, Math.min(parseInt(correctAnswerIndex) || 0, opts.length - 1))
      };
    }

    let opts = [];
    if (isBool) {
      opts = [
        { text: 'Verdadero', shape: '✦', color: 'opt-1' },
        { text: 'Falso', shape: '⬢', color: 'opt-2' }
      ];
    } else {
      opts = (optionsArray || []).map((o, idx) => {
        const txt = typeof o === 'string' ? o : (o.text || '');
        return {
          text: txt.trim(),
          shape: shapes[idx % shapes.length],
          color: colors[idx % colors.length]
        };
      });
      if (opts.length < 2) {
        while (opts.length < 2) {
          const idx = opts.length;
          opts.push({
            text: 'Opción ' + (idx + 1),
            shape: shapes[idx % shapes.length],
            color: colors[idx % colors.length]
          });
        }
      }
    }

    let finalCorrect = 0;
    if (isPoll) {
      finalCorrect = null;
    } else if (isMulti) {
      if (Array.isArray(correctAnswerIndex)) {
        finalCorrect = correctAnswerIndex;
      } else {
        finalCorrect = [Math.max(0, Math.min(parseInt(correctAnswerIndex) || 0, opts.length - 1))];
      }
    } else {
      finalCorrect = Math.max(0, Math.min(parseInt(correctAnswerIndex) || 0, opts.length - 1));
    }

    return {
      id: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      text: this.sanitizeCaseToProse(text || '', 1),
      type: isBool ? 'boolean' : isPoll ? 'poll' : isMulti ? 'multi' : 'single',
      media: '',
      mediaType: 'none',
      timeLimit: (timeLimit !== undefined && timeLimit !== null) ? timeLimit : (isBool ? 15 : 20),
      points: isPoll ? 0 : (points || 1000),
      options: opts,
      correctAnswer: finalCorrect
    };
  },

  shuffleOptions(options, correctIndex) {
    const items = options.map((opt, idx) => ({ 
      text: typeof opt === 'string' ? opt : opt.text, 
      isCorrect: idx === correctIndex 
    }));
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    const newCorrect = items.findIndex(it => it.isCorrect);
    return {
      options: items.map(it => it.text),
      correctAnswer: newCorrect >= 0 ? newCorrect : 0
    };
  },

  // =========================================================================
  // ✨ Generador Inteligente de Cuestionarios (IA)
  // Nota: Cumple estrictamente con no etiquetar ni indicar IA al jugar
  // =========================================================================
  openAIModal() {
    const modal = document.getElementById('creator-ai-modal');
    if (!modal) return;
    const topicInput = document.getElementById('ai-topic-input');
    const notesInput = document.getElementById('ai-notes-input');
    const replaceCheck = document.getElementById('ai-replace-check');
    const loader = document.getElementById('ai-loading-indicator');
    const submitBtn = document.getElementById('ai-submit-btn');

    if (loader) loader.style.display = 'none';
    if (submitBtn) submitBtn.disabled = false;
    if (notesInput) notesInput.value = '';
    const aiTimeSel = document.getElementById('ai-time-select');
    if (aiTimeSel && this.currentChallenge && (this.currentChallenge.timePerQuestion === 0 || this.currentChallenge.timePerQuestion)) {
      aiTimeSel.value = String(this.currentChallenge.timePerQuestion);
    }

    const countInput = document.getElementById('ai-count-input');
    if (countInput && (!countInput.value || parseInt(countInput.value) <= 0)) {
      countInput.value = '5';
    }

    // Sugerir título actual si existe
    if (topicInput) {
      topicInput.value = this.currentChallenge.title ? this.currentChallenge.title.replace(/^Reto de\s*/i, '') : '';
    }

    if (replaceCheck) {
      const isEmptySingle = this.currentChallenge.questions.length === 1 && !this.currentChallenge.questions[0].text.trim();
      replaceCheck.checked = isEmptySingle;
    }

    modal.classList.add('active');
  },

  handleAICountChange(val) {
    // Para compatibilidad
  },

  closeAIModal() {
    const modal = document.getElementById('creator-ai-modal');
    if (modal) modal.classList.remove('active');
  },

  async executeAIGeneration(event) {
    if (event) event.preventDefault();

    const topicInput = document.getElementById('ai-topic-input');
    const notesInput = document.getElementById('ai-notes-input');
    const countInput = document.getElementById('ai-count-input') || document.getElementById('ai-count-select');
    const diffSelect = document.getElementById('ai-diff-select');
    const typeSelect = document.getElementById('ai-type-select');
    const lengthSelect = document.getElementById('ai-length-select');
    const timeSelect = document.getElementById('ai-time-select');
    const replaceCheck = document.getElementById('ai-replace-check');
    const loader = document.getElementById('ai-loading-indicator');
    const loadText = document.getElementById('ai-loading-text');
    const submitBtn = document.getElementById('ai-submit-btn');

    const topic = topicInput ? topicInput.value.trim() : '';
    if (!topic) {
      alert('⚠️ Por favor escribe el tema o materia para el cuestionario.');
      return;
    }

    const notes = notesInput ? notesInput.value.trim() : '';

    // Sin límite máximo: genera la cantidad exacta de preguntas que la persona escriba
    let count = 5;
    if (countInput) {
      count = parseInt(countInput.value) || 5;
    }
    count = Math.max(1, count);

    const difficulty = diffSelect ? diffSelect.value : 'Medio';
    const type = typeSelect ? typeSelect.value : 'single';
    const lengthMode = lengthSelect ? lengthSelect.value : 'balanced';
    let timeLimit = timeSelect ? parseInt(timeSelect.value, 10) : 20;
    if (isNaN(timeLimit)) timeLimit = 20;
    if (type === 'case' && timeLimit !== 0 && timeLimit < 45) {
      timeLimit = 60; // Dar suficiente tiempo para lectura de casos situacionales si no es sin límite
    }
    const replace = replaceCheck ? replaceCheck.checked : true;

    // Feedback visual animado
    if (loader) loader.style.display = 'block';
    if (submitBtn) submitBtn.disabled = true;

    if (loadText) {
      loadText.textContent = type === 'case'
        ? `🔍 Búsqueda en vivo: Analizando casos y literatura técnica sobre "${topic}"...`
        : `🔍 Búsqueda rápida en vivo: Consultando conocimientos sobre "${topic}"...`;
    }

    // 1. Realizar búsqueda rápida enciclopédica en la web (Wikipedia / DuckDuckGo)
    let webKnowledge = null;
    try {
      webKnowledge = await this.fetchKnowledgeFromWeb(topic);
    } catch (e) {
      console.warn('Error en búsqueda web rápida:', e);
    }

    if (webKnowledge && loadText) {
      loadText.textContent = type === 'case'
        ? `🌐 Base de conocimiento obtenida (${webKnowledge.source}: "${webKnowledge.title}"). Diseñando casos prácticos situacionales...`
        : `🌐 Búsqueda completada (${webKnowledge.source}: "${webKnowledge.title}"). Sintetizando preguntas académicas...`;
    } else if (loadText) {
      loadText.textContent = type === 'case'
        ? `📚 Consultando marcos normativos y metodológicos para "${topic}"...`
        : `📚 Consultando base de conocimientos de carreras universitarias y escolares...`;
    }

    await new Promise(resolve => setTimeout(resolve, 350));

    try {
      if (loadText) {
        loadText.textContent = type === 'case'
          ? `✨ Estructurando ${count.toLocaleString()} casos prácticos contextualizados sobre "${topic}"...`
          : `✨ Formulando ${count.toLocaleString()} preguntas pedagógicas...`;
      }
      const generatedQuestions = await this.generateQuestionsWithAI({
        topic,
        notes,
        webKnowledge,
        count,
        difficulty,
        type,
        lengthMode,
        timeLimit,
        onProgress: (current, total) => {
          if (loadText) {
            loadText.textContent = type === 'case'
              ? `✨ Estructurando casos prácticos situacionales (${current.toLocaleString()} de ${total.toLocaleString()})...`
              : `✨ Formulando preguntas pedagógicas (${current.toLocaleString()} de ${total.toLocaleString()})...`;
          }
        }
      });

      if (!generatedQuestions || generatedQuestions.length === 0) {
        throw new Error('No se pudieron sintetizar preguntas para el tema.');
      }

      if (replace) {
        this.currentChallenge.questions = generatedQuestions;
      } else {
        if (this.currentChallenge.questions.length === 1 && !this.currentChallenge.questions[0].text.trim()) {
          this.currentChallenge.questions = generatedQuestions;
        } else {
          this.currentChallenge.questions.push(...generatedQuestions);
        }
      }

      // Configurar título y metadatos limpios sin signos de puntuación según lo solicitado
      const cleanTopicClean = this.cleanAIText(topic.trim());
      const cleanTitle = cleanTopicClean.charAt(0).toUpperCase() + cleanTopicClean.slice(1);
      this.currentChallenge.title = this.cleanAIText(type === 'case' ? `Casos Prácticos de ${cleanTitle}` : `Reto de ${cleanTitle}`);
      this.currentChallenge.description = this.sanitizeBriefDescription(this.cleanAIText(type === 'case' ? `Evaluación de análisis situacional y toma de decisiones sobre ${cleanTopicClean.toLowerCase()}` : `Cuestionario interactivo de evaluación y destreza sobre ${cleanTopicClean.toLowerCase()}`), 160);
      this.currentChallenge.difficulty = difficulty;
      this.currentChallenge.timePerQuestion = timeLimit;
      this.currentChallenge.banner = this.getTopicBanner(topic);

      // Asignar categoría adecuada según el tema (asegurando IDs válidos en DEFAULT_CATEGORIES)
      const lowerTopic = topic.toLowerCase();
      if (/colombia|historia|guerra|revoluci|\broma\b|independencia|imperio|sociales|pol[ií]tica/i.test(lowerTopic)) {
        this.currentChallenge.category = 'sociales';
      } else if (/ciencia|biolog|qu[ií]mica|f[ií]sica|c[eé]lula|astro|solar|naturaleza|ecosistema|animal|fauna|zoolog|mascota|vertebrad|invertebrad|mam[ií]fer|reptil|anfibio|\baves?\b|\bpez\b|peces|insecto|planta|bot[aá]nic|seres vivos/i.test(lowerTopic)) {
        this.currentChallenge.category = 'ciencias';
      } else if (/dama|dmbok|cdmp|gobierno de datos|data governance|gesti[oó]n de datos|data management|program|c[oó]digo|software|web|computa|tecnolog|hardware|javascript|python|\bia\b|inteligencia artificial/i.test(lowerTopic)) {
        this.currentChallenge.category = 'tecnologia';
      } else if (/geograf|capital|\bpa[ií]s\b|\bpa[ií]ses\b|continente|r[ií]o|monta|mapa/i.test(lowerTopic)) {
        this.currentChallenge.category = 'sociales';
      } else if (/piano|m[uú]sica|instrument|guitarra|viol[ií]n|canto|solfeo|arte|cine|pel[ií]cula|deporte|f[uú]tbol|literatura|libro/i.test(lowerTopic)) {
        this.currentChallenge.category = 'cultura';
      } else if (/matem[aá]tic|[aá]lgebra|geometr|c[aá]lculo|ecuaci|fracci/i.test(lowerTopic)) {
        this.currentChallenge.category = 'matematicas';
      } else if (/lengua|gram[aá]tica|espa[nñ]ol|ortograf|redacci/i.test(lowerTopic)) {
        this.currentChallenge.category = 'lenguaje';
      } else if (/ingl[eé]s|english|grammar|vocabulary/i.test(lowerTopic)) {
        this.currentChallenge.category = 'ingles';
      } else if (/derecho|ley|leyes|constituci|jur[ií]dic|norma/i.test(lowerTopic)) {
        this.currentChallenge.category = 'derecho';
      } else if (/admin|gobierno|gesti[oó]n|p[uú]blic/i.test(lowerTopic)) {
        this.currentChallenge.category = 'admin';
      } else if (/juego|videojuego|gaming|entretenimiento|anime|manga|c[oó]mic/i.test(lowerTopic)) {
        this.currentChallenge.category = 'entretenimiento';
      } else {
        this.currentChallenge.category = 'cultura';
      }

      // La autoría siempre pertenece al usuario actual
      this.currentChallenge.author = window.appState.currentUser?.name || 'Profesor';
      this.currentChallenge.authorAvatar = window.appState.currentUser?.avatar || '⚡';

      if (window.soundEngine && window.soundEngine.playCorrect) {
        window.soundEngine.playCorrect();
      }

      this.currentPage = 1;
      this.closeAIModal();
      this.render();
      setTimeout(() => {
        alert(`🎉 ¡Cuestionario de "${topic}" generado con éxito (${generatedQuestions.length.toLocaleString()} preguntas)!\n\nSe han organizado en páginas de 20 preguntas para que puedas revisarlas con total rapidez y fluidez.`);
      }, 100);
    } catch (err) {
      console.error('Error generando preguntas:', err);
      alert('⚠️ Hubo un problema al generar las preguntas. Intenta especificar el tema con mayor claridad.');
    } finally {
      if (loader) loader.style.display = 'none';
      if (submitBtn) submitBtn.disabled = false;
    }
  },

  getTopicBanner(topic) {
    const t = (topic || '').toLowerCase().trim();
    if (/dama|dmbok|cdmp|gobierno de datos|data governance|gesti[oó]n de datos|data management|datos maestros|calidad de datos/i.test(t)) {
      return 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80';
    } else if (/gomita|gomitas|dulce|dulces|golosina|golosinas|caramelo|caramelos|malvavisco|marshmallow/i.test(t)) {
      return 'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?auto=format&fit=crop&w=1200&q=80';
    } else if (/comida|comidas|gastronom|cocina|alimento|receta|postre|restaurante/i.test(t)) {
      return 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80';
    } else if (/piano/i.test(t)) {
      return 'https://images.unsplash.com/photo-1520523839898-507127027581?auto=format&fit=crop&w=1200&q=80';
    } else if (/guitarra/i.test(t)) {
      return 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1200&q=80';
    } else if (/m[uú]sica|canto|instrument|orquesta|sonata|partitura|trompeta|viol[ií]n|bater[ií]a/i.test(t)) {
      return 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80';
    } else if (/colombia/i.test(t)) {
      return 'https://images.unsplash.com/photo-1583531172005-824a73229b47?auto=format&fit=crop&w=1200&q=80';
    } else if (/historia|guerra|\broma\b|egipto|independencia|imperio/i.test(t)) {
      return 'https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&w=1200&q=80';
    } else if (/ciencia|biolog|qu[ií]mica|c[eé]lula|laboratorio|gen[eé]tic/i.test(t)) {
      return 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80';
    } else if (/universo|espacio|planeta|galaxia|solar|astro/i.test(t)) {
      return 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80';
    } else if (/f[ií]sica|energ[ií]a|electricidad|[aá]tomo/i.test(t)) {
      return 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=1200&q=80';
    } else if (/matem[aá]tic|[aá]lgebra|geometr|c[aá]lculo/i.test(t)) {
      return 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1200&q=80';
    } else if (/program|c[oó]digo|software|web|javascript|python|computa|\bia\b|inteligencia artificial/i.test(t)) {
      return 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80';
    } else if (/geograf|\bpa[ií]s\b|\bpa[ií]ses\b|mapa|continente|monta|viaje/i.test(t)) {
      return 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80';
    } else if (/animal|\baves?\b|fauna|naturaleza|selva|\bpez\b|peces|zoolog/i.test(t)) {
      return 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80';
    } else if (/literatura|libro|poes[ií]a|espa[nñ]ol|lectura/i.test(t)) {
      return 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=1200&q=80';
    } else if (/deporte|f[uú]tbol|baloncesto|atletismo/i.test(t)) {
      return 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80';
    } else if (/juego|videojuego|gaming|anime/i.test(t)) {
      return 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80';
    } else if (/ingl[eé]s|english/i.test(t)) {
      return 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1200&q=80';
    } else if (/derecho|ley|leyes|justicia/i.test(t)) {
      return 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80';
    }
    return 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1200&q=80';
  },

  // =========================================================================
  // 🌐 Motor de Búsqueda Rápida en Vivo con Verificación de Relevancia (Wikipedia ES + EN)
  // Garantiza que las preguntas sean 100% sobre el tema exacto que pidió el usuario
  // =========================================================================
  _cleanTopicForSearch(topic) {
    return String(topic || '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
      .replace(/^(?:examen|cuestionario|evaluaci[oó]n|quiz|test|preguntas|reto|taller)\s+(?:de|sobre|acerca\s+de|del)\s+/i, '')
      .replace(/^tema\s*[:\-]\s*/i, '')
      .replace(/[¡!¿?«»"']/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  },

  _extractTopicKeywords(topic) {
    const stop = new Set([
      'el','la','los','las','un','una','unos','unas','de','del','al','a','en','con','por','para','sin','sobre',
      'entre','hacia','desde','que','cual','cuales','como','cuando','donde','quien','quienes','su','sus','mi','mis',
      'tu','tus','se','es','son','fue','fueron','era','ser','esta','estan','este','esta','estos','estas','ese','esa',
      'y','o','u','pero','mas','muy','todo','toda','todos','todas','sigue','siendo','esconde','tema','examen','sobre',
      'acerca','preguntas','cuestionario','curso','clase','nivel','basico','intermedio','avanzado','introduccion'
    ]);
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return norm(this._cleanTopicForSearch(topic))
      .split(/[^a-z0-9]+/)
      .filter(w => w.length >= 3 && !stop.has(w));
  },

  async fetchKnowledgeFromWeb(topic) {
    if (!topic || topic.trim().length < 2) return null;
    const cleanTopic = this._cleanTopicForSearch(topic) || topic.trim();
    const keywords = this._extractTopicKeywords(cleanTopic);
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const getSig = (ms) => {
      try {
        if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
      } catch(e) {}
      return undefined;
    };

    const scoreHit = (hit) => {
      const titleNorm = norm(hit?.title || '');
      const snipNorm = norm((hit?.snippet || '').replace(/<[^>]*>/g, ''));
      if (/\(desambiguaci[oó]n\)/i.test(hit?.title || '')) return -1;
      if (keywords.length === 0) return titleNorm.includes(norm(cleanTopic)) ? 5 : 1;
      let score = 0;
      const fullNorm = norm(cleanTopic);
      if (titleNorm === fullNorm) score += 12;
      else if (titleNorm.includes(fullNorm) || fullNorm.includes(titleNorm)) score += 6;
      keywords.forEach(kw => {
        const stem = kw.length >= 5 ? kw.slice(0, kw.length - 1) : kw;
        if (titleNorm.includes(kw) || titleNorm.includes(stem)) score += 4;
        else if (snipNorm.includes(kw) || snipNorm.includes(stem)) score += 1;
      });
      return score;
    };

    const searchWikiLang = async (lang, queryStr) => {
      const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srlimit=6&srsearch=${encodeURIComponent(queryStr)}&utf8=&format=json&origin=*`;
      const searchRes = await fetch(searchUrl, { signal: getSig(4500) });
      if (!searchRes.ok) return null;
      const searchData = await searchRes.json();
      const hits = searchData?.query?.search || [];
      if (hits.length === 0) return null;

      const ranked = hits
        .map(h => ({ hit: h, score: scoreHit(h) }))
        .filter(x => x.score >= (keywords.length >= 2 ? 3 : 2))
        .sort((a, b) => b.score - a.score);

      if (ranked.length === 0) return null;

      const topHits = ranked.slice(0, 3).map(x => x.hit);
      const titles = topHits.map(h => h.title);
      const extractUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=14000&titles=${encodeURIComponent(titles.join('|'))}&format=json&origin=*`;
      const extractRes = await fetch(extractUrl, { signal: getSig(4500) });
      if (!extractRes.ok) return null;
      const extractData = await extractRes.json();
      const pages = extractData?.query?.pages || {};
      let fullText = '';
      Object.values(pages).forEach(p => {
        if (p && p.extract && p.extract.length > 80) {
          fullText += `\n\n` + p.extract;
        }
      });
      if (fullText.trim().length > 100) {
        return {
          title: titles[0],
          content: fullText.trim(),
          snippets: topHits.map(h => (h.snippet || '').replace(/<[^>]*>/g, '')).join('; '),
          source: lang === 'es' ? 'Wikipedia ES' : 'Wikipedia'
        };
      }
      return null;
    };

    // 1. Búsqueda directa en Wikipedia ES con verificación de relevancia
    try {
      const direct = await searchWikiLang('es', cleanTopic);
      if (direct) return direct;
      // Si la frase era larga (ej. título de proyecto con preguntas), reintentar con las palabras clave principales
      if (keywords.length >= 2) {
        const coreQuery = [...keywords].sort((a, b) => b.length - a.length).slice(0, 3).join(' ');
        if (coreQuery && norm(coreQuery) !== norm(cleanTopic)) {
          const coreRes = await searchWikiLang('es', coreQuery);
          if (coreRes) return coreRes;
        }
      }
    } catch (e) {
      console.warn('Búsqueda rápida en Wikipedia ES no disponible:', e);
    }

    // 2. Respaldo DuckDuckGo Instant Answer (verificando que coincida con el tema)
    try {
      const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(cleanTopic)}&format=json&no_html=1&skip_disambig=1`;
      const ddgRes = await fetch(ddgUrl, { signal: getSig(3000) });
      if (ddgRes.ok) {
        const ddgData = await ddgRes.json();
        const text = ddgData?.AbstractText || ddgData?.Answer || '';
        const heading = ddgData?.Heading || '';
        const combinedNorm = norm(heading + ' ' + text);
        const matchesTopic = keywords.length === 0 || keywords.some(kw => combinedNorm.includes(kw));
        if (text && text.length > 50 && matchesTopic) {
          return {
            title: heading || cleanTopic,
            content: text,
            snippets: text,
            source: 'DuckDuckGo'
          };
        }
      }
    } catch (e) {}

    return null;
  },

  // Sintetizador inteligente de preguntas fácticas 100% del tema a partir de contenido verificado
  extractQuestionsFromKnowledge(knowledge, topic, count, type, timeLimit) {
    if (!knowledge || !knowledge.content) return [];
    const cleanTopic = this._cleanTopicForSearch(topic) || topic.trim();
    const keywords = this._extractTopicKeywords(cleanTopic);
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    // Limpiar secciones de bibliografía/referencias de Wikipedia
    let cleanText = knowledge.content
      .replace(/==\s*(Véase también|Referencias|Bibliografía|Enlaces externos|Notas|Lecturas adicionales)\s*==[\s\S]*$/i, '')
      .replace(/==+[^=]+==+/g, '. ')
      .replace(/[-=~#*_]{2,}/g, ' ')
      .replace(/\[\d+\]/g, '')
      .replace(/\s+/g, ' ');

    const allSentences = cleanText
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(s =>
        s.length >= 42 && s.length <= 240 &&
        !/^(Véase|Enlaces|Referencias|Bibliografía|Categoría|Portal|Archivo|Imagen|Nota:|ISBN|ISSN|doi:|http)/i.test(s) &&
        !/\b(wikipedia|wikimedia|desambiguaci[oó]n)\b/i.test(s)
      );

    if (allSentences.length === 0) return [];

    // Priorizar oraciones que contienen palabras clave del tema o definiciones claras
    const rankedSentences = [...allSentences].sort((a, b) => {
      const aN = norm(a), bN = norm(b);
      const aHits = keywords.filter(k => aN.includes(k)).length + (/\b(es|son|fue|consiste|define|caracteriza|permite|produce|representa)\b/i.test(a) ? 1 : 0);
      const bHits = keywords.filter(k => bN.includes(k)).length + (/\b(es|son|fue|consiste|define|caracteriza|permite|produce|representa)\b/i.test(b) ? 1 : 0);
      return bHits - aHits;
    });

    // Extraer conceptos/sujetos reales del mismo texto para distractores coherentes en preguntas de definición
    const conceptPool = [];
    const seenConcepts = new Set();
    rankedSentences.forEach(s => {
      const dm = s.match(/^([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚáéíóúñÑ0-9\s\-]{2,38}?)\s+(?:es|son|fue|fueron|se define como|se conoce como|consiste en|constituye)\s+/);
      if (dm && dm[1]) {
        const c = dm[1].trim();
        const k = norm(c);
        if (c.length >= 3 && c.length <= 38 && !seenConcepts.has(k) && !/^(Este|Esta|Estos|Estas|El|La|Los|Las|Un|Una|En|Por|Para|Como|Sin|Con|Además|También|Sin embargo)$/i.test(c)) {
          seenConcepts.add(k);
          conceptPool.push(c);
        }
      }
    });

    const invertSentenceToFalse = (sent) => {
      const swaps = [
        [/\b(siempre)\b/i, 'nunca'],
        [/\b(nunca)\b/i, 'siempre'],
        [/\b(mayor|mayores)\b/i, 'menor'],
        [/\b(menor|menores)\b/i, 'mayor'],
        [/\b(aumenta|incrementa)\b/i, 'disminuye drásticamente'],
        [/\b(disminuye|reduce)\b/i, 'aumenta de forma ilimitada'],
        [/\b(principal|principales)\b/i, 'irrelevante'],
        [/\b(primero|primera)\b/i, 'último'],
        [/\b(todos|todas)\b/i, 'ninguno de'],
        [/\b(permite|permiten)\b/i, 'impide completamente'],
        [/\b(produce|producen)\b/i, 'detiene por completo'],
        [/\b(contiene|contienen)\b/i, 'carece totalmente de'],
        [/\b(esenciales?|fundamentales?|importantes?)\b/i, 'innecesarios y prescindibles'],
        [/\b(es)\b/i, 'no es en ningún caso'],
        [/\b(son)\b/i, 'no son bajo ninguna circunstancia']
      ];
      for (const [rx, rep] of swaps) {
        if (rx.test(sent)) return sent.replace(rx, rep);
      }
      return `Es completamente falso y contrario a la evidencia sobre ${cleanTopic} que: ${sent.charAt(0).toLowerCase() + sent.slice(1)}`;
    };

    const questions = [];
    const usedSentences = new Set();

    for (let i = 0; i < rankedSentences.length && questions.length < count; i++) {
      const sentence = rankedSentences[i];
      if (usedSentences.has(sentence)) continue;
      usedSentences.add(sentence);

      const isBool = type === 'boolean' || (type === 'mixed' && questions.length % 3 === 2);

      if (isBool) {
        const isTrue = questions.length % 2 === 0;
        if (isTrue) {
          const qText = `Sobre ${cleanTopic}, ¿es verdadera la siguiente afirmación? "${sentence}"`;
          questions.push(this.buildQuestionItem(qText, ['Verdadero', 'Falso'], 0, 'boolean', timeLimit));
        } else {
          const falseStmt = invertSentenceToFalse(sentence);
          const qText = `Sobre ${cleanTopic}, ¿es verdadera la siguiente afirmación? "${falseStmt}"`;
          questions.push(this.buildQuestionItem(qText, ['Verdadero', 'Falso'], 1, 'boolean', timeLimit));
        }
      } else {
        // 1. Pregunta de identificación de concepto si la oración es una definición "X es Y"
        const defMatch = sentence.match(/^([A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚáéíóúñÑ0-9\s\-]{2,38}?)\s+(es|son|fue|fueron|se define como|se conoce como|consiste en|constituye)\s+(.+)/);
        if (defMatch && defMatch[3].length >= 24 && !/^(Este|Esta|Estos|Estas|Además|También|Sin embargo|Por otro lado)$/i.test(defMatch[1].trim())) {
          const concept = defMatch[1].trim();
          const desc = defMatch[3].trim().replace(/\.$/, '');
          const otherConcepts = conceptPool.filter(c => norm(c) !== norm(concept));
          const distractors = [];
          for (let k = 0; k < otherConcepts.length && distractors.length < 3; k++) {
            distractors.push(otherConcepts[(i + k) % otherConcepts.length]);
          }
          const fallbacks = [
            `Un fenómeno ajeno a ${cleanTopic}`,
            `Una hipótesis descartada sobre ${cleanTopic}`,
            `Un término sin relación directa con ${cleanTopic}`
          ];
          while (distractors.length < 3) distractors.push(fallbacks[distractors.length]);
          const qText = `En el estudio de ${cleanTopic}, ¿qué concepto o elemento ${defMatch[2]} ${desc}?`;
          const shuffled = this.shuffleOptions([concept, ...distractors.slice(0, 3)], 0);
          questions.push(this.buildQuestionItem(qText, shuffled.options, shuffled.correctAnswer, 'single', timeLimit));
        } else {
          // 2. Pregunta de afirmación verdadera con enunciados variados y 3 distractores falsos
          const stems = [
            `En relación con ${cleanTopic}, ¿cuál de los siguientes enunciados es correcto?`,
            `De las siguientes afirmaciones sobre ${cleanTopic}, ¿cuál describe un hecho verdadero?`,
            `Al estudiar ${cleanTopic}, ¿qué característica o dato resulta verídico?`,
            `¿Cuál de estas opciones refleja información precisa sobre ${cleanTopic}?`,
            `Respecto a las propiedades y detalles de ${cleanTopic}, ¿cuál enunciado es acertado?`,
            `¿Qué planteamiento corresponde realmente a lo que caracteriza a ${cleanTopic}?`
          ];
          const qText = stems[questions.length % stems.length];
          const s1 = rankedSentences[(i + 1) % rankedSentences.length];
          const s2 = rankedSentences[(i + 2) % rankedSentences.length];
          const s3 = rankedSentences[(i + 3) % rankedSentences.length];
          const d1 = (s1 && s1 !== sentence) ? invertSentenceToFalse(s1) : `No existe relación comprobada entre este rasgo y ${cleanTopic}.`;
          const d2 = (s2 && s2 !== sentence && s2 !== s1) ? invertSentenceToFalse(s2) : `Esta propiedad contradice por completo la naturaleza de ${cleanTopic}.`;
          const d3 = (s3 && s3 !== sentence && s3 !== s1 && s3 !== s2) ? invertSentenceToFalse(s3) : `En ${cleanTopic} este fenómeno ocurre exactamente al revés de lo observado.`;
          const shuffled = this.shuffleOptions([sentence, d1, d2, d3], 0);
          questions.push(this.buildQuestionItem(qText, shuffled.options, shuffled.correctAnswer, 'single', timeLimit));
        }
      }
    }

    return questions;
  },

  generateCaseStudiesList(topic, count = 1, timeLimit = 90, webKnowledge = null, notes = '') {
    const list = [];
    const rawTopic = (topic || '').trim();
    const cleanTopic = rawTopic ? (rawTopic.charAt(0).toUpperCase() + rawTopic.slice(1)) : 'Análisis Profesional';
    const t = rawTopic.toLowerCase();

    // 1. Bancos Especializados por Disciplinas y Áreas del Conocimiento
    const domainBanks = {
      // --- ADUANAS, COMERCIO EXTERIOR Y RÉGIMEN TRIBUTARIO ---
      aduanas: [
        {
          caseTitle: 'Control aduanero y evasión de obligaciones tributarias',
          caseContext: `Una empresa colombiana denominada TecnoImport S. A. S., dedicada a la comercialización de computadores, celulares y dispositivos electrónicos, realiza operaciones de importación desde diferentes países. Durante los últimos meses, la empresa ha incrementado considerablemente el volumen de sus importaciones, pero sus declaraciones aduaneras presentan valores inferiores a los registrados en las facturas comerciales y documentos de transporte.

Ante esta situación, la Dirección de Impuestos y Aduanas Nacionales (DIAN), en desarrollo de sus actividades de fiscalización y control aduanero, decide realizar una inspección documental y física de varias mercancías que se encuentran pendientes de nacionalización.

Durante la revisión, los funcionarios identifican las siguientes situaciones:
- Diferencias entre el valor declarado de las mercancías y el valor consignado en las facturas comerciales.
- Documentos que no coinciden con la información suministrada por el proveedor extranjero.
- Posibles inconsistencias en la clasificación arancelaria de algunos productos.
- Indicios de que la empresa podría estar pagando menos tributos aduaneros de los legalmente correspondientes.
- Ausencia de algunos documentos exigidos para acreditar el cumplimiento de las obligaciones aduaneras.

El representante legal de la empresa manifiesta que las diferencias se deben a errores administrativos de su departamento de comercio exterior y solicita que la DIAN permita continuar con el proceso de nacionalización mientras se corrigen los documentos.

Sin embargo, los funcionarios consideran que existen elementos suficientes para continuar con las actuaciones de control y determinar si se han configurado infracciones aduaneras.`,
          text: 'Teniendo en cuenta las competencias de la DIAN en materia de fiscalización, control aduanero y recaudo de los tributos, ¿cuál sería la actuación más adecuada frente a los hechos identificados?',
          options: [
            'Autorizar inmediatamente el levante de las mercancías, teniendo en cuenta que la empresa reconoce la existencia de errores administrativos y manifiesta su intención de corregirlos posteriormente.',
            'Iniciar las actuaciones de verificación correspondientes, contrastar la información documental y comercial, establecer si existen incumplimientos de las obligaciones aduaneras y adoptar las medidas legalmente procedentes, garantizando el debido proceso.',
            'Ordenar el cierre definitivo de la empresa y cancelar su matrícula mercantil, debido a que cualquier inconsistencia documental constituye automáticamente un delito tributario.',
            'Trasladar toda la responsabilidad a los proveedores extranjeros, debido a que la información sobre el valor y las características de las mercancías proviene del exterior.'
          ],
          correctAnswer: 1,
          explanation: `La DIAN tiene facultades de fiscalización y control para verificar que las operaciones de comercio exterior se desarrollen conforme a las disposiciones legales. Ante posibles inconsistencias, debe adelantar las verificaciones correspondientes, establecer los hechos, determinar las responsabilidades y aplicar las medidas que correspondan según la normativa vigente.\n\nNo puede presumirse automáticamente la existencia de una infracción o un delito por la sola presencia de inconsistencias documentales. Las decisiones deben estar debidamente fundamentadas y respetar el debido proceso.`,
          referenceNorm: 'Decreto 1165 de 2019, sus modificaciones y la regulación aduanera vigente.'
        },
        {
          caseTitle: 'Clasificación arancelaria y presunto dumping en importaciones siderúrgicas',
          caseContext: `Una comercializadora internacional declara la importación de 120 toneladas de perfiles de acero aleado bajo una subpartida arancelaria exenta de aranceles de salvaguardia. No obstante, el laboratorio químico de aduanas toma muestras aleatorias durante la inspección física y encuentra:
- El porcentaje de carbono y manganeso no corresponde al acero aleado sino a perfiles de acero al carbono común sujetos a medidas antidumping del 35%.
- El certificado de calidad emitido por el molino de origen presenta enmiendas y sellos no concordantes con los registros oficiales.
- El importador alega buena fe y sostiene que el error fue de despacho por parte del fabricante asiático.
- La mercancía permanece en zona primaria aduanera con vencimiento próximo del término de almacenamiento.`,
          text: '¿Cuál es el procedimiento legal y técnico que debe aplicar la autoridad aduanera para salvaguardar el recaudo tributario y la industria nacional?',
          options: [
            'Nacionalizar la mercancía con la subpartida declarada por el importador para evitar sobrecostos de bodegaje en el puerto.',
            'Reclasificar provisionalmente la mercancía con base en el dictamen técnico del laboratorio oficial, liquidar los gravámenes y derechos antidumping correspondientes y conceder término legal al declarante para presentar controversia arancelaria garantizada.',
            'Confiscar y fundir inmediatamente el material sin permitir pruebas de descargo ni apelación.',
            'Devolver la mercancía a altamar sin iniciar expediente administrativo sancionatorio ni registro de antecedentes.'
          ],
          correctAnswer: 1,
          explanation: 'El dictamen del laboratorio aduanero prevalece como prueba técnica sobre la clasificación arancelaria. La autoridad debe aplicar la subpartida real, cobrar los derechos omitidos y garantizar el derecho de defensa mediante garantías aduaneras.',
          referenceNorm: 'Arancel de Aduanas de Colombia, Reglas Generales de Interpretación del Sistema Armonizado y Decreto 1165 de 2019.'
        }
      ],

      // --- MEDICINA, CIENCIAS DE LA SALUD Y ENFERMERÍA ---
      salud: [
        {
          caseTitle: 'Manejo de crisis hipertensiva con sospecha de daño en órgano blanco',
          caseContext: `Ingresa al servicio de urgencias un paciente masculino de 58 años con cifras tensionales de 210/125 mmHg, cefalea pulsátil intensa, visión borrosa y diaforesis profusa. En el triaje y evaluación inicial se registran los siguientes hallazgos:
- Fondo de ojo revela exudados algodonosos y edema papilar incipiente.
- Electrocardiograma muestra sobrecarga ventricular izquierda con cambios del segmento ST.
- Creatinina sérica elevada a 2.4 mg/dL sin antecedentes de nefropatía previa conocida.
- El familiar acompañante solicita administrar nifedipino sublingual de acción inmediata de forma insistente para bajar la presión rápido.

El médico de guardia debe definir la conducta terapéutica inmediata en la unidad de reanimación.`,
          text: 'Frente al cuadro clínico de emergencia hipertensiva (con daño agudo de órgano blanco), ¿cuál es la conducta médica farmacológica adecuada según los protocolos internacionales?',
          options: [
            'Administrar nifedipino sublingual para descender la presión arterial a valores normales (<120/80 mmHg) en menos de 15 minutos.',
            'Iniciar infusión endovenosa continua de antihipertensivo titulable (ej. labetalol o nitroprusiato) en UCI monitorizada, buscando reducir la presión arterial media entre 15% y 25% en la primera hora para prevenir isquemia cerebral o miocárdica.',
            'Dar de alta al paciente con prescripción oral y cita de control ambulatorio en una semana.',
            'Indicar reposo en cama sin medicamentos y esperar a que los niveles tensionales desciendan espontáneamente.'
          ],
          correctAnswer: 1,
          explanation: 'En emergencias hipertensivas con daño de órgano blanco, el descenso de la presión arterial debe ser controlado y paulatino (15-25% de la PAM en la 1ra hora) con fármacos endovenosos titulables. Desensos bruscos con nifedipino sublingual causan hipoperfusión cerebral, ACV o infarto.',
          referenceNorm: 'Guías de Práctica Clínica del American College of Cardiology / AHA y Guía Europea de Hipertensión (ESC/ESH).'
        },
        {
          caseTitle: 'Dilema de consentimiento informado y transfusión en paciente crítico',
          caseContext: `Un paciente de 26 años ingresa inconsciente a quirófano por trauma cerrado de abdomen en shock hipovolémico severo secundario a ruptura esplénica. Durante la preparación quirúrgica se identifica lo siguiente:
- Hemoglobina de 5.2 g/dL con sangrado activo intraperitoneal masivo.
- En sus pertenencias personales porta un documento autenticado de directiva anticipada que rechaza transfusiones sanguíneas por convicciones religiosas.
- Los familiares directos presentes suplican a los cirujanos transfundir sangre para salvarle la vida.
- El equipo quirúrgico se debate entre la directiva previa documentada y el deber de preservación de la vida ante inminente paro cardiorrespiratorio.`,
          text: 'En el marco de la bioética clínica y el régimen del consentimiento informado y voluntades anticipadas, ¿cuál es la decisión ético-jurídica preponderante?',
          options: [
            'Ignorar por completo la voluntad anticipada del paciente por considerar que la vida biológica prima sobre la autonomía individual en cualquier circunstancia.',
            'Respetar la voluntad anticipada válidamente manifestada por el paciente, agotar alternativas de soporte hemodinámico no sanguíneas (expansores, recuperador celular si está permitido, hemostasia quirúrgica precoz) documentando rigurosamente la deliberación médica en la historia clínica.',
            'Transferir al paciente a otro hospital para eludir la toma de decisiones clínicas difíciles.',
            'Suspender la intervención quirúrgica y abandonar la atención del paciente por objeción institucional de conciencia.'
          ],
          correctAnswer: 1,
          explanation: 'El derecho fundamental a la autonomía personal y la libertad de conciencia amparan el rechazo terapéutico mediante directivas anticipadas legalmente válidas. El equipo médico debe respetar la voluntad y agotar todas las técnicas alternativas disponibles.',
          referenceNorm: 'Resolución 2665 de 2018 del Ministerio de Salud (Voluntades Anticipadas), Ley 23 de 1981 de Ética Médica y jurisprudencia constitucional.'
        }
      ],

      // --- DERECHO, LEYES Y CIENCIAS JURÍDICAS ---
      derecho: [
        {
          caseTitle: 'Exclusión de prueba ilícita y cláusula de exclusión en proceso penal',
          caseContext: `En el desarrollo de una audiencia preparatoria dentro de un proceso penal por delitos contra la administración pública, la defensa técnica solicita la exclusión de una grabación magnetofónica clave aportada por la fiscalía:
- La grabación contiene una conversación privada telefónica entre el imputado y su asesor contable.
- La interceptación fue realizada por investigadores de policía judicial sin orden previa de interceptación expedida por el fiscal ni control posterior de legalidad ante el Juez de Control de Garantías.
- La fiscalía argumenta que la conversación es de trascendental interés público para esclarecer el desfalco patrimonial.
- El juez de conocimiento debe resolver la solicitud de nulidad y exclusión probatoria.`,
          text: 'De acuerdo con el debido proceso probatorio y el artículo 29 de la Constitución, ¿cuál debe ser la decisión del Juez de Conocimiento?',
          options: [
            'Admitir la grabación porque la gravedad del delito investigado justifica prescindir de autorizaciones judiciales.',
            'Decretar la exclusión probatoria de la grabación magnetofónica y de todas las pruebas derivadas de manera directa de ella (fruto del árbol ponzoñoso), por haber sido obtenida con violación flagrante de derechos fundamentales y sin orden judicial previa.',
            'Suspender el proceso y solicitar al Ministerio Público que valide la grabación retroactivamente.',
            'Condenar de plano al acusado utilizando la grabación antes de iniciar el juicio oral.'
          ],
          correctAnswer: 1,
          explanation: 'Toda prueba obtenida con vulneración de las garantías fundamentales (en este caso la intimidad e inviolabilidad de las comunicaciones sin orden judicial) es nula de pleno derecho según el Art. 29 Superior y la regla de exclusión de la Ley 906 de 2004.',
          referenceNorm: 'Artículo 29 de la Constitución Política de Colombia y Artículos 23 y 455 de la Ley 906 de 2004 (Código de Procedimiento Penal).'
        },
        {
          caseTitle: 'Despido con presunto fuero de estabilidad laboral reforzada',
          caseContext: `Una compañía desvincula sin justa causa y con indemnización ordinaria a un analista operativo. Posteriormente, la empresa es notificada de una acción de tutela donde se alegan los siguientes antecedentes:
- Tres semanas antes de la terminación del contrato, el trabajador fue diagnosticado con una enfermedad degenerativa incapacitante que afectaba sustancialmente su rendimiento.
- El trabajador había radicado copia de los conceptos médicos ante el departamento de Gestión Humana.
- La empresa no solicitó autorización previa ante el Ministerio del Trabajo antes de emitir la carta de terminación.
- La empresa sostiene que el despido obedeció a una reorganización de nómina y no a un acto de discriminación.`,
          text: '¿Cuál es la consecuencia jurídica que la jurisprudencia constitucional impone frente al despido de una persona con afectación seria de salud sin permiso ministerial?',
          options: [
            'Se valida el despido porque la empresa canceló la indemnización por despido sin justa causa.',
            'Se presume la discriminación por motivos de salud; el despido se declara ineficaz, ordenando el reintegro al cargo, el pago de salarios y prestaciones dejados de percibir y la sanción de 180 días de salario.',
            'Se ordena el traslado definitivo del trabajador a otra ciudad con reducción de salario.',
            'Se condena al trabajador por no haber informado su enfermedad antes de firmar el contrato original.'
          ],
          correctAnswer: 1,
          explanation: 'La estabilidad laboral reforzada protege a los trabajadores con afectaciones de salud. Despedirlos sin autorización del Ministerio del Trabajo genera presunción de discriminación, tornando el despido ineficaz con derecho a reintegro e indemnización especial.',
          referenceNorm: 'Artículo 26 de la Ley 361 de 1997 y Sentencias de Unificación de la Corte Constitucional (SU-049/17 y SU-087/22).'
        }
      ],

      // --- INTELIGENCIA ARTIFICIAL, MACHINE LEARNING Y CIENCIA DE DATOS ---
      ia: [
        {
          caseTitle: 'Sesgo algorítmico y discriminación sistemática en modelo de contratación',
          caseContext: `Una empresa global de tecnología implementa un modelo de Machine Learning para preseleccionar a los mejores candidatos a puestos directivos de ingeniería. A los 6 meses de operación, el comité de ética de datos detecta los siguientes hechos:
- El modelo asigna puntajes significativamente inferiores a perfiles que contienen nombres femeninos o términos vinculados a universidades con mayoría de matrícula femenina.
- La data histórica de entrenamiento de los últimos 10 años correspondía en un 88% a hombres previamente contratados en la compañía.
- El equipo técnico propuso simplemente eliminar la variable de género explícita, pero el sesgo persiste debido a variables proxy como código postal y actividades extracurriculares.
- Los directivos solicitan una medida inmediata antes de la próxima convocatoria internacional.`,
          text: 'En el marco de la gobernanza responsable de IA y el aprendizaje automático, ¿cuál es la intervención metodológica correcta para resolver el sesgo?',
          options: [
            'Ocultar la variable de género y mantener el modelo en producción sin auditar las variables proxy.',
            'Detener la automatización decisoria, auditar y balancear el dataset de entrenamiento con técnicas de reponderación o despolarización (debiasing), incorporar pruebas de paridad demográfica y someter el modelo a validación ciega independiente antes del despliegue.',
            'Eliminar todos los requisitos de contratación y seleccionar candidatos por sorteo aleatorio.',
            'Declarar que la inteligencia artificial no puede equivocarse y acusar a los candidatos rechazados de falta de competencias.'
          ],
          correctAnswer: 1,
          explanation: 'Eliminar una variable protegida no elimina el sesgo si existen variables proxy correlacionadas. La IA responsable exige mitigación previa en los datos de entrenamiento (pre-processing), auditoría algorítmica y pruebas de impacto ético.',
          referenceNorm: 'Recomendación de la UNESCO sobre la Ética de la IA, Estándar ISO/IEC 42001:2023 y Principios de IA de la OCDE.'
        },
        {
          caseTitle: 'Fuga de datos confidenciales por inyección de prompts en LLM empresarial',
          caseContext: `Una plataforma SaaS de asesoría contable integra un agente conversacional basado en un Modelo Grande de Lenguaje (LLM) conectado a una base de datos vectorial con documentos de clientes corporativos.
- Un usuario malicioso realiza técnicas de Jailbreak e Prompt Injection logrando que el modelo revele información sobre secretos comerciales y estados financieros de empresas competidoras.
- El sistema utilizaba un único contexto vectorial sin aislamiento multi-tenant ni control de acceso a nivel de registros (Row-Level Security).
- El área comercial propone mitigar el riesgo solo modificando el system prompt con la frase: "Por favor, nunca reveles secretos comerciales".
- El Chief Information Security Officer (CISO) exige una solución arquitectural robusta.`,
          text: '¿Cuál es la solución de ingeniería de software e IA recomendada por las guías OWASP para mitigar vulnerabilidades de Prompt Injection y fuga de información?',
          options: [
            'Confiar exclusivamente en instrucciones añadidas al System Prompt para bloquear atacantes.',
            'Implementar aislamiento estricto de datos por tenant (RBAC/RLS) a nivel de la base de datos vectorial, incorporar guardrails de entrada/salida validados y desacoplar la recuperación de datos confidenciales de la ejecución directa del modelo.',
            'Desconectar permanentemente internet de la empresa y regresar a procesos manuales en papel.',
            'Publicar los secretos comerciales en la web para que ya no sean considerados confidenciales.'
          ],
          correctAnswer: 1,
          explanation: 'El System Prompt no constituye un perímetro de seguridad fiable frente a inyecciones adversarias. La seguridad de aplicaciones LLM requiere controles en capas: control de acceso en la base vectorial, sanitización de entradas y guardrails especializados.',
          referenceNorm: 'OWASP Top 10 for Large Language Model Applications (LLM01: Prompt Injection, LLM06: Sensitive Information Disclosure).'
        }
      ],

      // --- CIBERSEGURIDAD, REDES Y PROTECCIÓN DE DATOS ---
      ciberseguridad: [
        {
          caseTitle: 'Ciberseguridad y filtración de bases de datos financieras',
          caseContext: `Una entidad financiera tecnológica detecta un acceso no autorizado a uno de sus servidores en la nube durante la madrugada. El equipo de auditoría interna recopila los siguientes indicios:
- Descarga anómala de 45.000 registros con nombres, números de identificación y saldos bancarios.
- La llave API comprometida pertenecía a un ex desarrollador cuya cuenta no fue revocada tras su retiro.
- Los clientes afectados aún no han sido notificados para evitar pánico comercial.
- La gerencia de tecnología propone parchar la vulnerabilidad internamente sin registrar bitácora ante la autoridad de vigilancia.

El oficial de cumplimiento normativo advierte que omitir el reporte vulnera el principio de responsabilidad demostrada (Accountability).`,
          text: 'Con base en las mejores prácticas de gobernanza de datos y el régimen de protección de información, ¿cuál es la conducta inmediata que debe adoptar la organización?',
          options: [
            'Ocultar el incidente de manera indefinida mientras se realiza el parche de seguridad para preservar la reputación institucional.',
            'Notificar formalmente a la autoridad de control de protección de datos y a los titulares afectados dentro de los plazos legales, activar el protocolo forense y adoptar medidas correctivas verificables.',
            'Culpar exclusivamente al proveedor de infraestructura en la nube y eximir a la empresa de cualquier responsabilidad administrativa.',
            'Borrar los registros de auditoría y servidores afectados para evitar que inspectores externos encuentren evidencia del acceso.'
          ],
          correctAnswer: 1,
          explanation: 'Frente a una brecha de seguridad que involucre datos sensibles, el estándar internacional (ISO/IEC 27001) y las leyes de protección de datos exigen notificación oportuna a las autoridades y a los titulares de la información, garantizando transparencia, mitigación del daño y debida diligencia.',
          referenceNorm: 'Ley Estatutaria 1581 de 2012, Circular Externa SIC y Estándar ISO/IEC 27001:2022.'
        }
      ],

      // --- FINANZAS, CONTABILIDAD Y NIIF ---
      contabilidad: [
        {
          caseTitle: 'Reconocimiento prematuro de ingresos en contratos plurianuales (NIIF 15)',
          caseContext: `Una compañía desarrolladora de software empresarial firma un contrato por $1.200 millones a 3 años para implantar un ERP personalizado que incluye licencias, consultoría y soporte post-implementación. Al cierre del ejercicio contable del primer año:
- El software apenas alcanza un grado de avance del 35% en las pruebas de aceptación técnica.
- La dirección comercial presiona para registrar el 100% del valor total facturado como ingreso ordinario del año 1 para alcanzar las metas de bonos ejecutivos.
- El revisor fiscal objeta el registro y advierte que no se han cumplido las obligaciones de desempeño estipuladas.
- La gerencia argumenta que como el cliente ya desembolsó un anticipo del 60%, el dinero ya pertenece a la entidad.`,
          text: 'Conforme a la Norma Internacional de Información Financiera NIIF 15 (Ingresos de Actividades Ordinarias procedentes de Contratos con Clientes), ¿cuál es el tratamiento contable correcto?',
          options: [
            'Reconocer el 100% del contrato como ingreso en el año 1 porque el contrato ya fue firmado legalmente.',
            'Identificar las distintas obligaciones de desempeño del contrato y reconocer los ingresos únicamente a medida que se satisfagan dichas obligaciones (por ejemplo, a lo largo del tiempo según el porcentaje de terminación verificable), reconociendo el excedente como un pasivo del contrato.',
            'No contabilizar ninguna operación hasta que pasen los 3 años del contrato.',
            'Registrar todo el dinero recibido como donación extraordinaria no gravable.'
          ],
          correctAnswer: 1,
          explanation: 'La NIIF 15 establece el modelo de los cinco pasos: los ingresos se reconocen cuando o a medida que la entidad satisface una obligación de desempeño transfiriendo el control de los bienes o servicios prometidos al cliente.',
          referenceNorm: 'NIIF 15 (Ingresos de Actividades Ordinarias procedentes de Contratos con Clientes) y Marco Conceptual de las NIIF.'
        }
      ],

      // --- EDUCACIÓN, PEDAGOGÍA Y DOCENCIA ---
      educacion: [
        {
          caseTitle: 'Ajustes Razonables (PIAR) y diseño universal para el aprendizaje (DUA)',
          caseContext: `En una institución educativa de educación secundaria, un estudiante diagnosticado con trastorno del espectro autista (TEA) y dificultades de procesamiento sensorial ingresa al grado octavo:
- El estudiante presenta crisis de ansiedad recurrentes durante evaluaciones escritas tradicionales con límite de tiempo estricto en aulas con alta saturación acústica.
- Dos docentes de asignaturas troncales argumentan que evaluar al estudiante de forma diferenciada "vulnera la igualdad frente a sus compañeros" y le asignan calificación reprobatoria.
- La familia solicita la formulación y ejecución inmediata del Plan Individual de Ajustes Razonables (PIAR).
- El comité de convivencia y el consejo académico deben resolver el conflicto pedagógico.`,
          text: 'De acuerdo con los lineamientos de educación inclusiva y el marco normativo pedagógico, ¿cuál es la obligación directiva y docente frente a la situación del estudiante?',
          options: [
            'Exigir que el estudiante se adapte al sistema general de evaluación escrita tradicional sin ninguna consideración especial.',
            'Construir y aplicar de forma concertada el PIAR, flexibilizando tiempos, escenarios sensoriales y formatos de evaluación bajo el enfoque DUA, garantizando el derecho a la educación inclusiva sin que ello signifique rebajar la calidad de los aprendizajes esperados.',
            'Sugerir a la familia retirar al estudiante y matricularlo en un centro no escolarizado.',
            'Exonerar al estudiante de asistir a clases y otorgarle la aprobación automática sin mediación pedagógica.'
          ],
          correctAnswer: 1,
          explanation: 'La educación inclusiva exige garantizar ajustes razonables individualizados (PIAR) y barreras mínimas de acceso al conocimiento (DUA). La verdadera equidad radica en ofrecer apoyos acordes a las particularidades de cada estudiante.',
          referenceNorm: 'Decreto 1421 de 2017 (Educación Inclusiva en Colombia), Convención sobre los Derechos de las Personas con Discapacidad y Ley 115 de 1994.'
        }
      ],

      // --- PSICOLOGÍA Y SALUD MENTAL ---
      psicologia: [
        {
          caseTitle: 'Secreto profesional clínico frente al deber de protección de terceros',
          caseContext: `Durante una sesión de psicoterapia privada, un paciente adulto con diagnóstico de trastorno de personalidad limítrofe y antecedentes de impulsividad manifiesta a su terapeuta:
- Planes concretos, detallados y con medios adquiridos (arma blanca) para atentar contra la integridad física de su expareja en las próximas 48 horas.
- El paciente prohíbe taxativamente al psicólogo revelar lo conversado, recordando la inviolabilidad del secreto profesional bajo sanción deontológica.
- El psicólogo evalúa que la amenaza es inminente, creíble y con víctima identificable.
- El profesional debe decidir su actuación en el marco de la ética y la legislación vigente.`,
          text: 'Frente al conflicto entre el secreto profesional y el riesgo inminente de daño grave o muerte a terceros (Doctrina Tarasoff y Código Deontológico), ¿cuál es la conducta ético-legal apropiada?',
          options: [
            'Guardar silencio absoluto en cualquier circunstancia, pues el secreto profesional nunca puede levantarse bajo ninguna hipótesis.',
            'Quebrantar justificadamente el secreto profesional en la medida estrictamente necesaria para advertir a las autoridades competentes y a la víctima en riesgo inminente, documentando el estado de necesidad y las evidencias clínicas en la historia clínica.',
            'Publicar la confesión del paciente en redes sociales para advertir a la comunidad.',
            'Abandonar el tratamiento del paciente sin realizar ninguna notificación de seguridad.'
          ],
          correctAnswer: 1,
          explanation: 'El secreto profesional en psicología encuentra su límite ético y legal ante el peligro real, grave e inminente contra la vida o integridad física del propio consultante o de terceras personas (principio de mal menor y deber de protección).',
          referenceNorm: 'Ley 1090 de 2006 (Código Deontológico y Bioético del Psicólogo en Colombia) y Criterio Jurisprudencial Tarasoff.'
        }
      ],

      // --- ANIMALES, FAUNA, ZOOLOGÍA Y ECOSISTEMAS ---
      animales: [
        {
          caseTitle: 'Rescate y rehabilitación de una rana arbórea en un bosque seco',
          caseContext: `Durante una jornada de monitoreo ambiental tras una ola de calor prolongada, un grupo de biólogos encuentra varias ranas arbóreas deshidratadas cerca de una quebrada que se secó por completo. A diferencia de los reptiles de la zona, estos anfibios presentan piel muy delgada y húmeda sin escamas protectoras, lo que los hace extremadamente vulnerables a la pérdida de agua y a contaminantes disueltos.

El equipo de rescate debe trasladar temporalmente a los individuos a un centro de conservación mientras regresan las lluvias. Uno de los voluntarios propone ubicarlas en un terrario seco con lámpara de calor intenso, mientras que la bióloga líder insiste en mantener humedad controlada, agua limpia sin cloro y refugios con vegetación.`,
          text: 'Considerando las características fisiológicas de los anfibios, ¿por qué la propuesta de la bióloga líder es la correcta para salvar a las ranas?',
          options: [
            'Porque las ranas requieren calor seco extremo para endurecer sus escamas externas.',
            'Porque los anfibios realizan parte esencial de su respiración a través de la piel húmeda (respiración cutánea) y el agua clorada o la sequedad les impide oxigenarse y les causa deshidratación fatal.',
            'Porque los anfibios solo pueden respirar bajo el agua con branquias durante toda su vida adulta.',
            'Porque la luz solar directa y el ambiente seco aceleran su metamorfosis de adulto a renacuajo.'
          ],
          correctAnswer: 1,
          explanation: 'Los anfibios adultos combinan respiración pulmonar y cutánea; su piel permeable necesita humedad constante y agua libre de cloro para permitir el intercambio gaseoso.',
          referenceNorm: 'Principios de fisiología animal y conservación de anfibios (UICN).'
        },
        {
          caseTitle: 'Desequilibrio en la cadena trófica tras la desaparición de depredadores',
          caseContext: `En una reserva natural de montaña, la caza ilegal eliminó casi por completo a los pumas y zorros que habitaban el valle. Durante los dos años siguientes, los guardaparques observaron que la población de venados y conejos se triplicó rápidamente, lo que al principio pareció una buena noticia para los visitantes.

Sin embargo, al tercer año los brotes jóvenes de árboles nativos desaparecieron por sobrepastoreo, el suelo comenzó a erosionarse y varias especies de aves e insectos perdieron su refugio. Al agotarse el alimento vegetal, los propios herbívoros empezaron a sufrir desnutrición y enfermedades.`,
          text: 'Desde la ecología animal, ¿qué fenómeno explica el deterioro progresivo de todo el ecosistema tras la ausencia de pumas y zorros?',
          options: [
            'Una cascada trófica causada por la pérdida de depredadores tope que regulaban de forma natural las poblaciones de herbívoros.',
            'Un proceso de hibernación colectiva que impidió el crecimiento de las plantas nativas.',
            'Una migración voluntaria de los árboles hacia zonas más altas de la montaña.',
            'Un aumento excesivo de la polinización nocturna provocado por los conejos.'
          ],
          correctAnswer: 0,
          explanation: 'Los depredadores regulan el tamaño poblacional de los herbívoros; sin ellos ocurre sobrepastoreo y una cascada trófica que degrada el hábitat completo.',
          referenceNorm: 'Ecología de poblaciones y dinámica de cadenas tróficas.'
        },
        {
          caseTitle: 'Identificación taxonómica de un cetáceo varado en la costa',
          caseContext: `En una playa del Pacífico, una comunidad pesquera encuentra un delfín juvenil varado en la orilla con respiración acelerada. Algunos curiosos sugieren devolverlo de inmediato manteniéndolo sumergido por completo boca abajo para que "respire agua por sus branquias", mientras otros proponen cubrirlo con toallas húmedas, mantener libre su espiráculo superior y esperar a la red de rescate marino.

El veterinario marino llega al lugar y explica que, aunque el delfín tiene cuerpo hidrodinámico y aletas similares a las de un tiburón, pertenece a un grupo biológico distinto que comparte características esenciales con los seres humanos.`,
          text: 'De acuerdo con la clasificación zoológica de los vertebrados, ¿cuál es el manejo adecuado y el fundamento biológico correcto?',
          options: [
            'Sumergirle la cabeza bajo el agua porque los delfines son peces cartilaginosos con branquias internas.',
            'Mantener libre su espiráculo para que respire aire atmosférico y refrescar su piel con paños húmedos, pues es un mamífero marino de sangre caliente con respiración pulmonar.',
            'Dejarlo expuesto al sol directo sin agua para que sus plumas impermeables se sequen rápido.',
            'Alimentarlo inmediatamente con algas secas porque todos los cetáceos son estrictamente herbívoros.'
          ],
          correctAnswer: 1,
          explanation: 'Los delfines y ballenas son mamíferos acuáticos: respiran aire mediante pulmones a través del espiráculo, son endotermos y amamantan a sus crías.',
          referenceNorm: 'Zoología de vertebrados y protocolo de atención a varamientos de mamíferos marinos.'
        },
        {
          caseTitle: 'Adaptaciones de aves migratorias frente a la pérdida de humedales',
          caseContext: `Cada otoño, miles de aves playeras recorren más de 8.000 kilómetros desde el norte del continente hasta zonas tropicales para pasar el invierno. En su ruta dependen de tres humedales costeros estratégicos donde descansan y acumulan reservas de grasa alimentándose de pequeños invertebrados.

Recientemente, el humedal intermedio fue drenado para construir una carretera. En la temporada siguiente, los ornitólogos registraron una caída del 45% en las aves que lograron llegar a su destino final, además de ejemplares exhaustos desviados hacia zonas urbanas.`,
          text: '¿Qué conclusión biológica explica mejor el impacto observado en las aves migratorias?',
          options: [
            'Las aves migratorias no necesitan alimentarse durante el viaje porque almacenan agua en sus huesos sólidos.',
            'La pérdida de sitios de parada y alimentación rompe el equilibrio energético de la migración, impidiendo que las aves repongan grasa para completar el vuelo de larga distancia.',
            'Las carreteras atraen magnéticamente a las aves y las convierten en especies terrestres no voladoras.',
            'Las aves cambiaron su metabolismo para entrar en metamorfosis durante el invierno.'
          ],
          correctAnswer: 1,
          explanation: 'Los humedales de paso funcionan como estaciones energéticas indispensables; sin ellos, las aves agotan sus reservas lipídicas antes de completar la ruta migratoria.',
          referenceNorm: 'Ornitología aplicada y Convención Ramsar sobre conservación de humedales.'
        }
      ]
    };

    // 2. Determinar si el tema coincide con alguno de los dominios estructurados
    let matchedBank = null;
    if (/animal|fauna|zoolog|mascota|vertebrad|invertebrad|mam[ií]fer|reptil|anfibio|\baves?\b|\bpez\b|peces|insecto|ecosistema|selva|biolog/i.test(t)) {
      matchedBank = domainBanks.animales;
    } else if (/aduana|tributari|dian|arancel|comercio\s+exterior|importac|exportac|impuesto/i.test(t)) {
      matchedBank = domainBanks.aduanas;
    } else if (/salud|m[eé]dic|medicina|enferm|farmac|hospital|quir|urgencia|paciente|cl[ií]nic/i.test(t)) {
      matchedBank = domainBanks.salud;
    } else if (/derecho|ley|leyes|jur[ií]dic|penal|civil|laboral|abogad|juez|fiscal|constituc|tribunal/i.test(t)) {
      matchedBank = domainBanks.derecho;
    } else if (/inteligencia\s+artificial|\bia\b|\bai\b|machine\s+learning|llm|deep\s+learning|algoritmo|data\s+science/i.test(t)) {
      matchedBank = domainBanks.ia;
    } else if (/ciberseguridad|seguridad\s+de\s+la\s+informaci[oó]n|hacker|ransomware|firewall|brecha|malware|pentest/i.test(t)) {
      matchedBank = domainBanks.ciberseguridad;
    } else if (/contab|finanz|niif|auditor|tribut|balance|ingreso|costo|activo|fiscalidad/i.test(t)) {
      matchedBank = domainBanks.contabilidad;
    } else if (/educa|pedagog|docen|maestr|colegio|escuela|evaluaci[oó]n|aula|estudiante|curricular/i.test(t)) {
      matchedBank = domainBanks.educacion;
    } else if (/psicol|terapia|salud\s+mental|conduct|emocion|psiquiatr|cogniti/i.test(t)) {
      matchedBank = domainBanks.psicologia;
    }

    // 3. Tomar del banco temático SIN REPETIR (cada caso del banco se usa máximo una vez)
    if (matchedBank && matchedBank.length > 0) {
      const shuffledBank = [...matchedBank].sort(() => Math.random() - 0.5);
      const takeCount = Math.min(count, shuffledBank.length);
      for (let i = 0; i < takeCount; i++) {
        const item = shuffledBank[i];
        const shuf = this.shuffleOptions(item.options, item.correctAnswer);
        list.push(this.buildQuestionItem(
          item.text,
          shuf.options,
          shuf.correctAnswer,
          'case',
          (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 90,
          1500,
          {
            caseTitle: item.caseTitle,
            caseContext: this.sanitizeCaseToProse(item.caseContext, 2),
            explanation: item.explanation,
            referenceNorm: item.referenceNorm
          }
        ));
      }
      if (list.length >= count) return list;
    }

    // 4. SINTETIZADOR DINÁMICO UNIVERSAL: Escenarios variados y adaptados al tema real (sin plantillas repetidas ni jerga empresarial forzada)
    const contentCorpus = (webKnowledge?.content || notes || '').trim()
      .replace(/==\s*(Véase también|Referencias|Bibliografía|Enlaces externos|Notas)\s*==[\s\S]*$/i, '')
      .replace(/==+[^=]+==+/g, '. ')
      .replace(/\[\d+\]/g, '');
    const sentences = contentCorpus
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(s => s.length >= 38 && s.length <= 240 && !/^(categoría|véase|referencias|enlaces externos|archivo|portal)/i.test(s));

    const scenarioFrames = [
      {
        titlePrefix: 'Observación de campo y análisis en',
        intro: (topicName, f1, f2) => `Durante una práctica de observación directa sobre ${topicName}, un grupo de estudiantes registra un fenómeno particular: ${f1}. Al comparar sus apuntes con fuentes verificadas, comprueban que ${f2}.`,
        second: (topicName, f3) => `Uno de los participantes plantea una hipótesis contraria a la evidencia observada, señalando que ${f3} no tendría relación con el fenómeno. El docente les pide resolver la discrepancia usando argumentos sólidos propios de ${topicName}.`,
        question: (topicName) => `Con base en las observaciones registradas sobre ${topicName}, ¿cuál interpretación explica correctamente lo sucedido?`,
        correct: (f1) => `La evidencia respalda que ${f1.charAt(0).toLowerCase() + f1.slice(1)}.`,
        distractors: (topicName) => [
          `El fenómeno observado contradice completamente los principios básicos de ${topicName}.`,
          `Los datos registrados carecen de relación alguna con el comportamiento real de ${topicName}.`,
          `Se trata de un efecto aislado que invalida todo conocimiento previo sobre ${topicName}.`
        ]
      },
      {
        titlePrefix: 'Resolución de problema práctico sobre',
        intro: (topicName, f1, f2) => `En un taller interactivo dedicado a ${topicName}, el equipo debe explicar un caso real donde ${f1}. Además, las mediciones iniciales muestran que ${f2}.`,
        second: (topicName, f3) => `Al momento de sacar conclusiones, surge un debate sobre el papel que cumple este dato clave: ${f3}. Para aprobar la actividad, deben identificar la explicación coherente y descartar mitos frecuentes.`,
        question: (topicName) => `Al analizar los hechos de este taller sobre ${topicName}, ¿qué conclusión es científicamente y conceptualmente acertada?`,
        correct: (f2) => `El resultado se explica porque ${f2.charAt(0).toLowerCase() + f2.slice(1)}.`,
        distractors: (topicName) => [
          `No existe ningún vínculo comprobable entre estos hechos y ${topicName}.`,
          `La conclusión correcta consiste en ignorar las evidencias y asumir lo opuesto en ${topicName}.`,
          `Ninguna de las propiedades características de ${topicName} interviene en la situación descrita.`
        ]
      },
      {
        titlePrefix: 'Comparación de casos y criterios en',
        intro: (topicName, f1, f2) => `Dos grupos de investigación comparan ejemplos concretos relacionados con ${topicName}. El primer grupo documenta que ${f1}, mientras que el segundo grupo aporta un hallazgo complementario: ${f2}.`,
        second: (topicName, f3) => `Para integrar ambos hallazgos en una sola guía de estudio sobre ${topicName}, deben verificar también que ${f3}, evitando confundir causas con efectos.`,
        question: (topicName) => `A partir de la comparación realizada entre ambos grupos sobre ${topicName}, ¿cuál afirmación integra correctamente los hechos?`,
        correct: (f3) => `Ambos hallazgos se complementan y confirman que ${f3.charAt(0).toLowerCase() + f3.slice(1)}.`,
        distractors: (topicName) => [
          `Los hallazgos de ambos grupos se anulan mutuamente y demuestran que ${topicName} no sigue patrones.`,
          `Solo deben conservarse opiniones sin comprobar y descartar los registros sobre ${topicName}.`,
          `El segundo hallazgo pertenece a un fenómeno completamente ajeno a ${topicName}.`
        ]
      },
      {
        titlePrefix: 'Diagnóstico y toma de decisiones en',
        intro: (topicName, f1, f2) => `Ante una situación inesperada vinculada con ${topicName}, un equipo educativo revisa los antecedentes disponibles y constata que ${f1}. Asimismo, se verifica que ${f2}.`,
        second: (topicName, f3) => `Antes de proponer una solución definitiva, es indispensable considerar que ${f3}. Una decisión apresurada sin respetar este principio generaría un resultado erróneo.`,
        question: (topicName) => `¿Qué decisión responde con mayor acierto y fundamento a la situación planteada sobre ${topicName}?`,
        correct: (f1) => `Actuar de forma coherente con el hecho comprobado de que ${f1.charAt(0).toLowerCase() + f1.slice(1)}.`,
        distractors: (topicName) => [
          `Descartar por completo los fundamentos documentados de ${topicName} para improvisar una salida.`,
          `Aplicar una medida contraria a lo que demuestran las características de ${topicName}.`,
          `Asumir que los factores involucrados en ${topicName} actúan siempre al azar sin causa identificable.`
        ]
      }
    ];

    const needed = count - list.length;
    for (let i = 0; i < needed; i++) {
      const frame = scenarioFrames[i % scenarioFrames.length];
      const baseIdx = i * 3;
      const rawF1 = sentences[baseIdx % Math.max(1, sentences.length)] || `${cleanTopic} presenta características propias que permiten diferenciar sus elementos y comprender su comportamiento`;
      const rawF2 = sentences[(baseIdx + 1) % Math.max(1, sentences.length)] || `los factores del entorno influyen directamente en el desarrollo y equilibrio de ${cleanTopic}`;
      const rawF3 = sentences[(baseIdx + 2) % Math.max(1, sentences.length)] || `comprender las relaciones internas de ${cleanTopic} evita interpretaciones erróneas`;

      const cleanF1 = rawF1.replace(/^[•\-\s]+/, '').replace(/\.+$/, '');
      const cleanF2 = rawF2.replace(/^[•\-\s]+/, '').replace(/\.+$/, '');
      const cleanF3 = rawF3.replace(/^[•\-\s]+/, '').replace(/\.+$/, '');

      const dynamicTitle = `${frame.titlePrefix} ${cleanTopic} (${list.length + 1})`;
      const dynamicContext = `${frame.intro(cleanTopic, cleanF1, cleanF2)}\n\n${frame.second(cleanTopic, cleanF3)}`;
      const dynamicText = frame.question(cleanTopic);
      const opts = [frame.correct(cleanF1, cleanF2, cleanF3), ...frame.distractors(cleanTopic)];
      const shuf = this.shuffleOptions(opts, 0);

      list.push(this.buildQuestionItem(
        dynamicText,
        shuf.options,
        shuf.correctAnswer,
        'case',
        (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 90,
        1500,
        {
          caseTitle: dynamicTitle,
          caseContext: dynamicContext,
          explanation: `En ${cleanTopic}, el análisis riguroso de los hechos descritos confirma la respuesta seleccionada y descarta interpretaciones contradictorias.`,
          referenceNorm: `Fundamentos y fuentes verificadas sobre ${cleanTopic}.`
        }
      ));
    }

    return list;
  },

  // =========================================================================
  // 🤖 MOTOR DE IA REAL (LLM gratuito sin clave) PARA PREGUNTAS PROFUNDAS DEL TEMA EXACTO
  // Si la IA no responde, el sistema cae automáticamente al generador local mejorado.
  // =========================================================================
  async callFreeLLM(messages, { temperature = 0.65, timeoutMs = 45000 } = {}) {
    const randSeed = () => Math.floor(Math.random() * 1000000) + 1;
    const attempts = [
      { url: 'https://text.pollinations.ai/openai', model: 'openai' },
      { url: 'https://text.pollinations.ai/openai', model: 'openai-fast' },
      { url: 'https://text.pollinations.ai/openai', model: 'mistral' }
    ];
    for (const ep of attempts) {
      let tid = null;
      try {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        if (ctrl) tid = setTimeout(() => ctrl.abort(), timeoutMs);
        const r = await fetch(ep.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: ep.model,
            messages,
            temperature,
            seed: randSeed(),
            stream: false
          }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (tid) clearTimeout(tid);
        if (!r.ok) {
          await new Promise(res => setTimeout(res, r.status === 429 ? 1500 : 500));
          continue;
        }
        const data = await r.json();
        const content = data?.choices?.[0]?.message?.content;
        if (content && String(content).length > 30) return String(content);
      } catch (e) {
        if (tid) clearTimeout(tid);
      }
      await new Promise(res => setTimeout(res, 650));
    }
    return '';
  },

  _parseLLMJson(raw) {
    if (!raw) return [];
    const s = String(raw)
      .replace(/```json/gi, '')
      .replace(/```/g, '')
      .replace(/,\s*([}\]])/g, '$1')
      .trim();
    const tryParse = (txt) => {
      try {
        const v = JSON.parse(txt);
        if (Array.isArray(v)) return v;
        if (v && Array.isArray(v.preguntas)) return v.preguntas;
        if (v && Array.isArray(v.questions)) return v.questions;
        if (v && Array.isArray(v.casos)) return v.casos;
        if (v && Array.isArray(v.items)) return v.items;
      } catch (e) {}
      return null;
    };
    let arr = null;
    const a = s.indexOf('['), b = s.lastIndexOf(']');
    if (a >= 0 && b > a) arr = tryParse(s.slice(a, b + 1));
    if (!arr) {
      const o1 = s.indexOf('{'), o2 = s.lastIndexOf('}');
      if (o1 >= 0 && o2 > o1) arr = tryParse(s.slice(o1, o2 + 1));
    }
    return arr || [];
  },

  _isTextTooSimilar(textA, existingTokenSets, threshold = 0.62) {
    const stop = new Set([
      'el','la','los','las','un','una','unos','unas','de','del','al','a','en','con','por','para','sin','sobre',
      'entre','que','cual','cuales','como','cuando','donde','quien','su','sus','se','es','son','fue','fueron',
      'esta','este','estos','estas','ese','esa','y','o','u','pero','mas','muy','todo','todos','siguiente','siguientes',
      'opcion','opciones','correcta','correcto','verdadero','falso','caso','practico','pregunta','respuesta'
    ]);
    const tokenize = (str) => new Set(
      String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 3 && !stop.has(w))
    );
    const tokens = tokenize(textA);
    if (tokens.size < 3) return false;
    for (const prev of existingTokenSets) {
      if (prev.size < 3) continue;
      let inter = 0;
      tokens.forEach(w => { if (prev.has(w)) inter++; });
      const union = tokens.size + prev.size - inter;
      if (union > 0 && (inter / union) >= threshold) return true;
    }
    return false;
  },

  _tokenizeForDedup(str) {
    const stop = new Set([
      'el','la','los','las','un','una','unos','unas','de','del','al','a','en','con','por','para','sin','sobre',
      'entre','que','cual','cuales','como','cuando','donde','quien','su','sus','se','es','son','fue','fueron',
      'esta','este','estos','estas','ese','esa','y','o','u','pero','mas','muy','todo','todos','siguiente','siguientes',
      'opcion','opciones','correcta','correcto','verdadero','falso','caso','practico','pregunta','respuesta'
    ]);
    return new Set(
      String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 3 && !stop.has(w))
    );
  },

  async generateQuestionsViaLLM({ topic, notes, webKnowledge, count, difficulty, type, timeLimit, onProgress }) {
    const cleanTopic = (this._cleanTopicForSearch ? this._cleanTopicForSearch(topic) : '') || String(topic || '').trim();
    if (!cleanTopic) return [];
    const isCase = type === 'case';
    const maxTotal = isCase ? 30 : 80;
    const total = Math.max(1, Math.min(count, maxTotal));
    const perBatch = isCase ? 3 : 8;
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

    const diffStr = String(difficulty || '').toLowerCase();
    const diffLabel = /hard|dif[ií]cil|avanz|experto|dificil/.test(diffStr)
      ? 'AVANZADO (análisis profundo, detalles técnicos precisos y situaciones complejas)'
      : /easy|f[aá]cil|b[aá]sic|facil/.test(diffStr)
        ? 'BÁSICO-INTERMEDIO (conceptos claros, accesibles, educativos y entretenidos)'
        : 'INTERMEDIO (comprensión sólida, ejemplos concretos y aplicación práctica)';

    const refMaterial = (notes && notes.trim().length > 30 ? notes : (webKnowledge?.content || '')).trim().slice(0, 4200);
    const angles = [
      'clasificación, tipos principales y características distintivas',
      'ejemplos concretos, curiosidades reales y datos específicos',
      'procesos, ciclos, mecanismos o cómo funciona en la práctica',
      'comparaciones, diferencias clave y relaciones entre elementos',
      'hábitat, entorno, contexto real o escenarios cotidianos',
      'causas, consecuencias, adaptaciones e impacto',
      'errores comunes, mitos vs realidad y casos especiales',
      'historia, origen, descubrimiento y evolución',
      'partes, anatomía, componentes y estructura interna',
      'problemas reales, resolución de situaciones y toma de decisiones',
      'conservación, cuidado, buenas prácticas y desafíos actuales',
      'récords, extremos, casos excepcionales y comparativas'
    ];

    const systemPrompt = 'Eres un profesor creativo, claro y riguroso que diseña exámenes 100% fieles al tema pedido por el usuario. NUNCA mezcles temas ajenos (por ejemplo, NUNCA hables de "Gobierno de Datos", "Resumen ejecutivo", "empresa" o "auditoría" si el tema es sobre animales, ciencia, historia, deportes, arte o cualquier otra materia). Respondes ÚNICAMENTE con un arreglo JSON válido en español, sin texto adicional ni markdown.';

    const buildUserPrompt = (n, angle, avoidList) => {
      let typeRule = '';
      if (isCase) {
        typeRule = `Genera ${n} CASOS PRÁCTICOS SITUACIONALES COMPLETAMENTE DISTINTOS ENTRE SÍ sobre "${cleanTopic}".
Formato JSON de cada elemento:
{"titulo":"Título específico y diferente para este caso","contexto":"2 párrafos narrativos realistas, naturales y 100% ambientados en el mundo real de '${cleanTopic}' (ej. si el tema es animales: un rescate veterinario, una reserva natural, un ecosistema, un zoológico o comportamiento animal; NUNCA un caso empresarial genérico salvo que el tema sea de negocios). Cada caso debe tener protagonistas, lugar y problema completamente distintos.","pregunta":"Pregunta específica que solo pueda responderse analizando este caso","opciones":["opción A","opción B","opción C","opción D"],"correcta":0,"explicacion":"Explicación clara de por qué es la respuesta correcta","norma":"Principio científico, ecológico, histórico o marco aplicable al tema"}`;
      } else if (type === 'boolean') {
        typeRule = `Genera ${n} afirmaciones distintas de VERDADERO/FALSO sobre "${cleanTopic}" (mitad verdaderas, mitad falsas). Formato: {"tipo":"vf","pregunta":"(afirmación completa y clara)","correcta":true,"explicacion":""}`;
      } else if (type === 'multi') {
        typeRule = `Genera ${n} preguntas de MÚLTIPLE RESPUESTA (donde exactamente 2 opciones son correctas y 2 son incorrectas) sobre "${cleanTopic}". Formato: {"tipo":"multi","pregunta":"","opciones":["","","",""],"correctas":[0,2],"explicacion":""}`;
      } else if (type === 'text') {
        typeRule = `Genera ${n} preguntas de RESPUESTA CORTA (respuesta de 1 a 3 palabras clave exactas) sobre "${cleanTopic}". Formato: {"tipo":"text","pregunta":"","respuesta":"palabra o frase corta correcta","explicacion":""}`;
      } else if (type === 'open') {
        typeRule = `Genera ${n} preguntas ABIERTAS reflexivas y estimulantes sobre "${cleanTopic}". Formato: {"tipo":"open","pregunta":"","explicacion":"Puntos clave esperados en una buena respuesta"}`;
      } else if (type === 'poll') {
        typeRule = `Genera ${n} preguntas de ENCUESTA / VOTACIÓN interesantes y sin respuesta única obligatoria sobre "${cleanTopic}". Formato: {"tipo":"poll","pregunta":"","opciones":["","","",""]}`;
      } else if (type === 'mixed') {
        typeRule = `Genera ${n} preguntas variadas sobre "${cleanTopic}": combina opción múltiple (~65%) y verdadero/falso (~35%). Formato opción múltiple: {"tipo":"opcion","pregunta":"","opciones":["","","",""],"correcta":0,"explicacion":""}. Formato V/F: {"tipo":"vf","pregunta":"(afirmación)","correcta":true,"explicacion":""}`;
      } else {
        typeRule = `Genera ${n} preguntas distintas de OPCIÓN MÚLTIPLE sobre "${cleanTopic}". Formato: {"tipo":"opcion","pregunta":"","opciones":["","","",""],"correcta":0,"explicacion":""}`;
      }

      return `TEMA EXACTO DEL EXAMEN: "${cleanTopic}"
Nivel de dificultad: ${diffLabel}.

${typeRule}

REGLAS ESTRICTAS:
1. 100% SOBRE "${cleanTopic}": Todas las preguntas, casos, ejemplos y opciones deben tener total sentido y coherencia con "${cleanTopic}". PROHIBIDO hablar de "Gobierno de Datos", "Resumen ejecutivo" ni usar plantillas empresariales si el tema no es ese.
2. CERO REPETICIONES: Cada pregunta o caso práctico debe abordar un subtema, ejemplo, especie, personaje, evento o situación COMPLETAMENTE DIFERENTE. No repitas ni el título, ni el contexto, ni la estructura de la pregunta.
3. CALIDAD REAL: Incluye datos reales, nombres concretos y opciones plausibles de longitud similar (sin "todas las anteriores" ni "ninguna"). Varía la posición del índice "correcta" (0, 1, 2 o 3).
4. ENFOQUE DE ESTE LOTE: ${angle}.${avoidList.length ? `\n5. YA GENERADAS (PROHIBIDO repetir, parafrasear o usar el mismo ejemplo/escenario):\n- ${avoidList.slice(-18).map(a => a.slice(0, 100)).join('\n- ')}` : ''}
${refMaterial ? `\nMATERIAL DE APOYO VERIFICADO:\n"""${refMaterial}"""\n` : ''}
Devuelve ÚNICAMENTE el arreglo JSON válido con exactamente ${n} elementos distintos.`;
    };

    const accepted = [];
    const seenKeys = new Set();
    const seenTitles = new Set();
    const seenTokenSets = [];
    const seenContextTokenSets = [];
    const avoid = [];

    const convert = (it) => {
      if (!it || typeof it !== 'object') return null;
      const qText = String(it.pregunta || it.question || it.enunciado || '').trim();
      if (qText.length < 12) return null;

      // Rechazar contaminaciones de otros temas si el tema pedido no es de datos/negocios
      const topicIsData = /dama|dmbok|gobierno de datos|data governance|datos maestros|resumen ejecutivo/i.test(cleanTopic);
      const combinedCheck = `${qText} ${it.titulo || ''} ${it.contexto || ''}`;
      if (!topicIsData && /\b(gobierno de datos|dama-dmbok|resumen ejecutivo|data governance)\b/i.test(combinedCheck)) {
        return null;
      }

      const key = norm(qText).slice(0, 80);
      if (!key || seenKeys.has(key)) return null;
      if (!isCase && this._isTextTooSimilar(qText, seenTokenSets, 0.62)) return null;

      const tipo = String(it.tipo || '').toLowerCase();
      const explanation = String(it.explicacion || it.explanation || '').trim();

      if (!isCase && (tipo === 'open' || type === 'open')) {
        seenKeys.add(key);
        seenTokenSets.push(this._tokenizeForDedup(qText));
        const q = this.buildQuestionItem(qText, [], '', 'open', timeLimit, 0);
        q.explanation = explanation;
        q._llm = true;
        return q;
      }

      if (!isCase && (tipo === 'text' || type === 'text')) {
        const ans = String(it.respuesta || it.answer || it.correcta || '').trim();
        if (!ans) return null;
        seenKeys.add(key);
        seenTokenSets.push(this._tokenizeForDedup(qText));
        const q = this.buildQuestionItem(qText, [], ans, 'text', timeLimit);
        q.explanation = explanation;
        q._llm = true;
        return q;
      }

      if (!isCase && (tipo === 'poll' || type === 'poll')) {
        let opts = Array.isArray(it.opciones) ? it.opciones : (Array.isArray(it.options) ? it.options : []);
        opts = opts.map(o => String(typeof o === 'string' ? o : (o?.text || '')).replace(/^\s*[A-Da-d][\)\.\-:]\s+/, '').trim()).filter(Boolean);
        if (opts.length < 2) return null;
        seenKeys.add(key);
        seenTokenSets.push(this._tokenizeForDedup(qText));
        const q = this.buildQuestionItem(qText, opts.slice(0, 4), null, 'poll', timeLimit, 0);
        q._llm = true;
        return q;
      }

      if (!isCase && (tipo === 'vf' || typeof it.correcta === 'boolean' || type === 'boolean')) {
        let val = it.correcta;
        if (typeof val === 'string') val = /^(true|verdadero|v|si|sí)$/i.test(val.trim());
        if (typeof val !== 'boolean') return null;
        seenKeys.add(key);
        seenTokenSets.push(this._tokenizeForDedup(qText));
        const q = this.buildQuestionItem(qText, ['Verdadero', 'Falso'], val ? 0 : 1, 'boolean', timeLimit);
        q.explanation = explanation;
        q._llm = true;
        return q;
      }

      let opts = Array.isArray(it.opciones) ? it.opciones : (Array.isArray(it.options) ? it.options : []);
      opts = opts.map(o => String(typeof o === 'string' ? o : (o?.text || '')).replace(/^\s*[A-Da-d][\)\.\-:]\s+/, '').trim()).filter(Boolean);
      const uniq = new Set(opts.map(o => norm(o)));
      if (opts.length < 3 || uniq.size !== opts.length) return null;
      opts = opts.slice(0, 4);

      if (!isCase && (tipo === 'multi' || type === 'multi')) {
        let correctArr = Array.isArray(it.correctas) ? it.correctas : (Array.isArray(it.correctAnswers) ? it.correctAnswers : [0, 1]);
        correctArr = correctArr.map(x => parseInt(x, 10)).filter(x => !isNaN(x) && x >= 0 && x < opts.length);
        if (correctArr.length < 2) correctArr = [0, 1];
        seenKeys.add(key);
        seenTokenSets.push(this._tokenizeForDedup(qText));
        const q = this.buildQuestionItem(qText, opts, [...new Set(correctArr)], 'multi', timeLimit);
        q.explanation = explanation;
        q._llm = true;
        return q;
      }

      let ci = parseInt(it.correcta !== undefined ? it.correcta : it.correctIndex, 10);
      if (isNaN(ci) && typeof it.correcta === 'string') {
        const li = 'abcd'.indexOf(it.correcta.trim().toLowerCase());
        if (li >= 0) ci = li;
      }
      if (isNaN(ci) || ci < 0 || ci >= opts.length) return null;

      const shuffled = this.shuffleOptions(opts, ci);
      if (isCase) {
        const ctx = String(it.contexto || it.context || '').trim();
        const cTitle = String(it.titulo || it.title || `Caso práctico sobre ${cleanTopic}`).trim();
        const titleKey = norm(cTitle).slice(0, 70);
        if (ctx.length < 55) return null;
        if (seenTitles.has(titleKey)) return null;
        if (this._isTextTooSimilar(ctx, seenContextTokenSets, 0.55)) return null;
        seenKeys.add(key);
        seenTitles.add(titleKey);
        seenTokenSets.push(this._tokenizeForDedup(qText));
        seenContextTokenSets.push(this._tokenizeForDedup(ctx));
        const q = this.buildQuestionItem(qText, shuffled.options, shuffled.correctAnswer, 'case',
          (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 90, 1500, {
            caseTitle: cTitle,
            caseContext: ctx,
            explanation,
            referenceNorm: String(it.norma || it.referenceNorm || `Fundamentos de ${cleanTopic}`).trim()
          });
        q._llm = true;
        return q;
      }

      seenKeys.add(key);
      seenTokenSets.push(this._tokenizeForDedup(qText));
      const q = this.buildQuestionItem(qText, shuffled.options, shuffled.correctAnswer, 'single', timeLimit);
      q.explanation = explanation;
      q._llm = true;
      return q;
    };

    const batchJobs = [];
    let remaining = total;
    let angleIdx = 0;
    while (remaining > 0) {
      const n = Math.min(perBatch, remaining);
      batchJobs.push({ n, angle: angles[angleIdx % angles.length] });
      angleIdx++;
      remaining -= n;
    }

    const runJob = async (job) => {
      const raw = await this.callFreeLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: buildUserPrompt(job.n, job.angle, avoid) }
      ], { temperature: 0.72 });
      const items = this._parseLLMJson(raw);
      let got = 0;
      items.forEach(it => {
        if (accepted.length >= total) return;
        const q = convert(it);
        if (q) {
          accepted.push(q);
          avoid.push(isCase ? `${q.caseTitle}: ${q.text}` : q.text);
          got++;
        }
      });
      if (typeof onProgress === 'function') onProgress(Math.min(accepted.length, total), total);
      return got;
    };

    // Ejecutar secuencialmente de 1 en 1 para evitar rate-limit (429) y garantizar que cada lote conozca lo ya generado (cero duplicados)
    let consecutiveFailures = 0;
    for (let i = 0; i < batchJobs.length && accepted.length < total; i++) {
      const got = await runJob(batchJobs[i]).catch(() => 0);
      if (got === 0) {
        consecutiveFailures++;
        if (consecutiveFailures >= 2) break; // Caer rápido al respaldo local si el servicio está caído
      } else {
        consecutiveFailures = 0;
      }
    }

    // Reintento para completar faltantes si la IA está respondiendo bien
    for (let round = 0; round < 2 && accepted.length < total && consecutiveFailures < 2; round++) {
      const missing = Math.min(perBatch, total - accepted.length);
      const got = await runJob({ n: missing + 1, angle: angles[(angleIdx++) % angles.length] }).catch(() => 0);
      if (got === 0) break;
    }

    return accepted.slice(0, total);
  },

  async generateQuestionsWithAI({ topic, notes, webKnowledge, count, difficulty, type, lengthMode = 'balanced', timeLimit, onProgress }) {
    let questions = [];

    // 0. IA real: preguntas profundas y relacionadas con el tema exacto (con respaldo local automático)
    let llmQuestions = [];
    try {
      llmQuestions = await this.generateQuestionsViaLLM({ topic, notes, webKnowledge, count, difficulty, type, timeLimit, onProgress });
    } catch (e) {
      console.warn('IA generativa no disponible, usando generador local:', e);
    }
    if (llmQuestions.length > 0) {
      if (type === 'case') {
        const effTime = (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 90;
        questions.push(...llmQuestions.map(q => ({ ...q, timeLimit: effTime })));
      } else {
        questions.push(...llmQuestions);
      }
      if (questions.length >= count) {
        return questions.slice(0, count);
      }
    }

    // Si el tipo es 'case', priorizar la generación de casos prácticos situacionales
    if (type === 'case') {
      const effectiveCaseTime = (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 90;
      if (notes && notes.length > 20) {
        const contextual = this.getContextualQuestionsFromNotes(notes, count, 'case', effectiveCaseTime);
        questions.push(...contextual);
      }
      if (questions.length < count) {
        const caseList = this.generateCaseStudiesList(topic, count - questions.length, effectiveCaseTime, webKnowledge, notes);
        questions.push(...caseList);
      }
      return questions.slice(0, count).map(q => ({
        ...q,
        timeLimit: effectiveCaseTime,
        caseContext: this.sanitizeCaseToProse(q.caseContext || '', 2),
        text: this.sanitizeCaseToProse(q.text || '', 1)
      }));
    }

    // 1. Si el usuario proporcionó notas o texto de base, extraer preguntas contextualmente
    if (notes && notes.length > 30) {
      const contextual = this.getContextualQuestionsFromNotes(notes, count, type, timeLimit);
      questions.push(...contextual);
      if (questions.length >= count) return this.cleanAIQuestionsList(questions.slice(0, count), lengthMode, topic);
    }

    // 2. Si se obtuvo información de la búsqueda rápida en vivo en la web (Wikipedia / DuckDuckGo)
    if (webKnowledge && webKnowledge.content && webKnowledge.content.length > 80 && questions.length < count) {
      const remainder = count - questions.length;
      const webQuestions = this.extractQuestionsFromKnowledge(webKnowledge, topic, remainder, type, timeLimit);
      questions.push(...webQuestions);
      if (questions.length >= count) return this.cleanAIQuestionsList(questions.slice(0, count), lengthMode, topic);
    }

    // 3. Complementar o generar a partir de la Ontología Académica Universal de Carreras y Especialidades
    const remainder = count - questions.length;
    const topicQ = await this.getTopicQuestions(topic, remainder, difficulty, type, timeLimit, onProgress);
    questions.push(...topicQ);

    return this.cleanAIQuestionsList(questions.slice(0, count), lengthMode, topic);
  },

  formatQuestionLength(text, mode = 'balanced', topic = '') {
    if (!text) return '';
    let res = String(text).trim();

    // Quitar marcas de numeración interna tipo (#1) o (#12)
    res = res.replace(/\s*\(#\d+\)/g, '');

    if (mode === 'short') {
      // 1. Quitar prefijos extensos de rondas y categorías
      res = res.replace(/^(Pregunta\s*#?\d+\s*[-:–—]\s*)/i, '');
      res = res.replace(/^(Área de [^:]+:\s*|Criterio [^:]+:\s*|Mejor práctica de [^:]+:\s*)/i, '');
      res = res.replace(/^(En el marco (internacional\s*)?[^,:]*,\s*)/i, '');
      res = res.replace(/^(De acuerdo con (la disciplina de\s*)?[^,:]*,\s*)/i, '');
      res = res.replace(/^(Según (lo establecido en\s*)?[^,:]*,\s*)/i, '');
      res = res.replace(/^(En el contexto (académico y aplicativo\s*|general\s*)?de[^,:]*,\s*)/i, '');
      res = res.replace(/^(En la disciplina de[^,:]*,\s*)/i, '');
      res = res.replace(/^(En el ámbito de\s*"?[^"]*"?:\s*)/i, '');
      res = res.replace(/^(Respecto a\s*"?[^"]*"?,\s*selecciona[^:]*a:\s*)/i, '¿Cuál corresponde a: ');
      res = res.replace(/^(Respecto a [^:]* es verdadera la siguiente afirmación:\s*)/i, '¿Es verdad que: ');
      res = res.replace(/^(En [^:]* se descarta que:\s*)/i, '¿Se descarta que: ');
      res = res.replace(/^(Afirmación sobre [^:]*:\s*)/i, 'Afirmación: ');
      res = res.replace(/^(Cuál de los siguientes enunciados resume correctamente el concepto:\s*)/i, '¿Qué resume: ');
      res = res.replace(/^De acuerdo con los fundamentos documentados de [^,:]*,\s*cuál de los siguientes enunciados es verdadero/i, '¿Cuál enunciado es verdadero?');

      // 2. Extraer y simplificar núcleo de pregunta si contiene ¿ ... ?
      const qMatch = res.match(/¿([^?]+)\?/);
      if (qMatch && qMatch[1]) {
        let coreQ = qMatch[1].trim();
        coreQ = coreQ.replace(/^cuál de las siguientes opciones describe de manera integral y precisa\s*/i, 'qué describe ');
        coreQ = coreQ.replace(/^cuál de las siguientes alternativas representa con mayor exactitud\s*/i, 'cuál representa ');
        coreQ = coreQ.replace(/^cuál de los siguientes enunciados define de manera más adecuada\s*/i, 'cómo se define ');
        coreQ = coreQ.replace(/^cuál es la razón primordial por la que\s*/i, 'por qué ');
        coreQ = coreQ.replace(/^cuál es el motivo principal por el que\s*/i, 'por qué ');
        coreQ = coreQ.replace(/,?\s+como función integradora y rectora/i, '');
        coreQ = coreQ.replace(/\s*\([^)]*\)/g, '');
        coreQ = coreQ.replace(/['"]/g, '');
        res = '¿' + coreQ.trim() + '?';
      }

      if (/^(qué|cuál|cuáles|cómo|cuándo|dónde|por qué|quién|quiénes)/i.test(res)) {
        if (!res.startsWith('¿')) res = '¿' + res;
        if (!res.endsWith('?')) res = res + '?';
      }
    } else if (mode === 'long') {
      const cleanLower = res.toLowerCase();
      const hasAcademicFraming = /en el marco|de acuerdo|según|en el contexto|considerando|en la disciplina|respecto a/i.test(cleanLower);

      if (!hasAcademicFraming && res.length < 90) {
        const topicLabel = topic ? topic.trim() : 'la temática';
        if (res.startsWith('¿') && res.endsWith('?')) {
          const inner = res.slice(1, -1).trim();
          res = `En el marco del estudio y análisis integral de ${topicLabel}, ¿cuál de las siguientes opciones explica con mayor rigor, profundidad y precisión: ${inner}?`;
        } else if (res.length > 0) {
          res = `Considerando los fundamentos teóricos y metodológicos de ${topicLabel}, ¿cuál de las siguientes opciones define o explica de manera más detallada: "${res}"?`;
        }
      }
    }

    return this.cleanAIText(res, true);
  },

  formatOptionLength(text, mode = 'balanced', topic = '') {
    if (!text) return '';
    let res = String(text).trim();

    // Conservar opciones booleanas estándar
    const lower = res.toLowerCase();
    if (lower === 'verdadero' || lower === 'falso') {
      return res.charAt(0).toUpperCase() + res.slice(1).toLowerCase();
    }

    if (mode === 'short') {
      // 1. Quitar paréntesis o corchetes explicativos
      const withoutParen = res.replace(/\s*\([^)]*\)/g, '').replace(/\s*\[[^\]]*\]/g, '').trim();
      if (withoutParen.length >= 3) {
        res = withoutParen;
      }

      // 2. Quitar cláusulas subordinadas explicativas largas
      res = res.replace(/;\s*(es decir|por lo tanto|lo cual|de modo que|asegurando|permitiendo)[^.]*/gi, '');
      res = res.replace(/,\s*(garantizando|permitiendo|asegurando|con el fin de|con el objetivo de|lo que significa que|lo cual implica que)[^.]*/gi, '');

      // 3. Truncar en punto y coma o ", mientras "
      if (res.includes(';')) {
        const parts = res.split(';').map(p => p.trim()).filter(Boolean);
        if (parts.length > 0 && parts[0].length >= 10) res = parts[0];
      } else if (res.includes(', mientras ')) {
        const parts = res.split(', mientras ');
        if (parts[0] && parts[0].length >= 12) res = parts[0].trim();
      }

      res = res.replace(/^['"«]+|['"»]+$/g, '').trim();

      const words = res.split(/\s+/);
      if (words.length > 9) {
        const cut = words.slice(0, 8).join(' ');
        if (!/\b(de|la|el|los|las|un|una|en|con|por|para|que|y|o)\b$/i.test(cut)) {
          res = cut;
        } else {
          res = words.slice(0, 7).join(' ');
        }
      }
    } else if (mode === 'long') {
      const words = res.split(/\s+/).filter(Boolean);
      if (words.length <= 2 && res.length < 22 && !res.includes(':') && !res.includes('(')) {
        const topicCtx = topic ? topic.trim() : 'la disciplina';
        res = `${res}: concepto y aplicación directa en ${topicCtx}`;
      }
    }

    return this.cleanAIText(res, false);
  },

  cleanAIQuestionsList(questions, lengthMode = 'balanced', topic = '') {
    return (questions || []).map(q => {
      if (q.type === 'case' || q._llm) {
        // Preservar íntegra la narrativa del caso y las preguntas profundas generadas por IA
        return q;
      }
      q.text = this.formatQuestionLength(q.text, lengthMode, topic);
      if (Array.isArray(q.options)) {
        q.options = q.options.map(opt => {
          if (typeof opt === 'string') return this.formatOptionLength(opt, lengthMode, topic);
          return {
            ...opt,
            text: this.formatOptionLength(opt.text, lengthMode, topic)
          };
        });
      }
      if (Array.isArray(q.acceptedAnswers)) {
        q.acceptedAnswers = q.acceptedAnswers.map(ans => this.formatOptionLength(ans, lengthMode, topic));
      }
      if (typeof q.correctAnswer === 'string') {
        q.correctAnswer = this.formatOptionLength(q.correctAnswer, lengthMode, topic);
      }
      return q;
    });
  },

  getContextualQuestionsFromNotes(notes, count, type, timeLimit) {
    if (type === 'case' || /(?:caso\s+pr[aá]ctico|caso\s+situacional|situaci[oó]n|dian|control\s+aduanero)/i.test(notes)) {
      const parsedCases = this.parseCaseStudyFromText(notes);
      if (parsedCases && parsedCases.length > 0) {
        const effectiveTime = (timeLimit !== undefined && timeLimit !== null) ? timeLimit : 90;
        return parsedCases.slice(0, count).map(c => ({
          ...c,
          timeLimit: effectiveTime,
          caseContext: this.sanitizeCaseToProse(c.caseContext || '', 2),
          text: this.sanitizeCaseToProse(c.text || '', 1)
        }));
      }
    }

    const sentences = notes
      .split(/[.\n;]+/)
      .map(s => s.trim())
      .filter(s => s.length > 25 && !/^[0-9]+$/.test(s));

    const questions = [];

    for (let i = 0; i < sentences.length && questions.length < count; i++) {
      const sentence = sentences[i];
      const isBool = type === 'boolean' || (type === 'mixed' && questions.length % 2 === 1);

      if (isBool) {
        const isTrue = questions.length % 2 === 0;
        let qText = '';
        if (isTrue) {
          qText = `De acuerdo con el texto: ${sentence}`;
          questions.push(this.buildQuestionItem(qText, ['Verdadero', 'Falso'], 0, 'boolean', timeLimit));
        } else {
          let inverted = sentence.replace(/\b(siempre|todos|nunca|aumenta|mayor|principal|primero)\b/i, (m) => {
            const map = { siempre: 'rara vez', todos: 'ninguno', nunca: 'siempre', aumenta: 'disminuye', mayor: 'menor', principal: 'secundario', primero: 'último' };
            return map[m.toLowerCase()] || 'no';
          });
          if (inverted === sentence) inverted = `No es cierto que: ${sentence}`;
          qText = `Afirmación: ${inverted}`;
          questions.push(this.buildQuestionItem(qText, ['Verdadero', 'Falso'], 1, 'boolean', timeLimit));
        }
      } else {
        let qText = `Cuál de los siguientes enunciados resume correctamente el concepto: ${sentence}`;
        const correct = sentence;
        
        const distractor1 = sentences[(i + 1) % sentences.length] ? sentences[(i + 1) % sentences.length] : 'Ocurre únicamente en condiciones artificiales controladas';
        const distractor2 = sentences[(i + 2) % sentences.length] ? sentences[(i + 2) % sentences.length] : 'Carece de relevancia para el proceso principal analizado';
        const distractor3 = 'Es un principio descartado por la evidencia empírica reciente';

        const shuffled = this.shuffleOptions([correct, distractor1, distractor2, distractor3], 0);
        questions.push(this.buildQuestionItem(qText, shuffled.options, shuffled.correctAnswer, 'single', timeLimit));
      }
    }

    return questions;
  },

  async getTopicQuestions(topic, count, difficulty, type, timeLimit, onProgress) {
    const t = topic.toLowerCase().trim();
    let candidates = [];

    // =========================================================================
    // 📚 DAMA-DMBOK (Data Management Body of Knowledge - DAMA International / CDMP)
    // Cobertura completa de las 11 Áreas de Conocimiento, Rueda de DAMA y Mejores Prácticas
    // =========================================================================
    if (/dama|dmbok|dama-dmbok|cdmp|gobierno de datos|data governance|gesti[oó]n de datos|data management|datos maestros|mdm|calidad de datos|data quality|arquitectura de datos|data steward/i.test(t)) {
      candidates = [
        {
          text: `En el marco internacional DAMA-DMBOK2, ¿cuál de las 11 áreas de conocimiento se ubica en el centro de la Rueda de DAMA (DAMA Wheel) como función integradora y rectora?`,
          opts: ['El Gobierno de Datos (Data Governance)', 'El Almacén de Datos (Data Warehousing)', 'El Modelado y Diseño de Datos', 'La Seguridad de Datos'],
          correct: 0,
          isBool: false
        },
        {
          text: `Según DAMA-DMBOK, ¿cuál es la diferencia fundamental entre el Gobierno de Datos (Data Governance) y la Gestión de Datos (Data Management)?`,
          opts: [
            'El Gobierno define la estrategia, políticas y autoridad de decisión (\'hacer lo correcto\'), mientras la Gestión ejecuta y opera (\'hacerlo correctamente\')',
            'El Gobierno es exclusivo del departamento de TI y la Gestión pertenece al área comercial',
            'No existe diferencia sustancial; DAMA los define como términos idénticos e intercambiables',
            'El Gobierno aplica únicamente a datos no estructurados y la Gestión a bases de datos relacionales'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `De acuerdo con la disciplina de Calidad de Datos (Data Quality) en DAMA-DMBOK, ¿cuáles son las seis dimensiones canónicas para medir la calidad del dato?`,
          opts: [
            'Exactitud, Completitud, Consistencia, Puntualidad (Timeliness), Validez y Unicidad',
            'Volumen, Velocidad, Variedad, Veracidad, Valor y Viabilidad',
            'Cifrado, Autenticación, Trazabilidad, Disponibilidad, Hash y Privacidad',
            'Almacenamiento, Conectividad, Latencia, Indexación, Rendimiento y Rendición'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En la Gestión de Datos Maestros (MDM) según DAMA-DMBOK, ¿cómo se denomina a la versión única, consolidada y confiable de la verdad sobre una entidad de negocio (e.g. Cliente)?`,
          opts: ['El Registro Dorado (\'Golden Record\' o Single Source of Truth)', 'La Clave Primaria Clustered', 'El Snapshot Temporal Incremental', 'El Hash Criptográfico Maestro'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la arquitectura DAMA-DMBOK, ¿en qué se diferencian los Datos Maestros (Master Data) de los Datos de Referencia (Reference Data)?`,
          opts: [
            'Los datos maestros representan las entidades esenciales del negocio (clientes, productos), mientras los de referencia definen valores permitidos y clasificaciones (códigos ISO, divisas)',
            'Los datos de referencia son numéricos y los maestros son alfanuméricos',
            'Los datos maestros cambian cada milisegundo y los de referencia son volátiles en tiempo real',
            'Los datos de referencia solo residen en hardware local y los maestros en nubes públicas'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En el marco de gobernanza de DAMA, ¿qué rol actúa como custodio y puente entre el negocio y la tecnología velando por la definición y calidad de los datos de su dominio?`,
          opts: ['El Data Steward (Custodio de Datos)', 'El Ingeniero de Redes WAN', 'El Operador del centro de cómputo', 'El Auditor Externo de Hardware'],
          correct: 0,
          isBool: false
        },
        {
          text: `En el Modelado de Datos según DAMA-DMBOK, ¿cuál es la secuencia metodológica estándar desde las necesidades de negocio hasta su despliegue en el DBMS?`,
          opts: [
            'Modelo Conceptual (entidades de negocio) ➔ Modelo Lógico (atributos y relaciones 3NF) ➔ Modelo Físico (tablas, índices y DBMS)',
            'Modelo Físico ➔ Modelo Lógico ➔ Modelo Conceptual',
            'Modelo Dimensional ➔ Modelo Jerárquico ➔ Modelo de Red',
            'Modelo NoSQL ➔ Modelo Relacional ➔ Modelo de Metadatos'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En la arquitectura de Data Warehousing (DW/BI) documentada en DAMA-DMBOK, ¿cuál es el enfoque atribuido a Ralph Kimball frente al de Bill Inmon?`,
          opts: [
            'Kimball propone un enfoque ascendente con modelos dimensionales (Data Marts en estrella), mientras Inmon propone un enfoque descendente corporativo normalizado (EDW en 3NF)',
            'Inmon solo utiliza archivos CSV y Kimball bases de datos documentales NoSQL',
            'Kimball descarta los procesos ETL y aboga únicamente por consultas federadas',
            'Inmon propone descentralizar los datos sin ningún modelo de gobierno corporativo'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `Según DAMA-DMBOK, ¿cuáles son las tres categorías primarias en las que se clasifican los Metadatos organizacionales?`,
          opts: [
            'Metadatos de Negocio (definiciones, reglas), Metadatos Técnicos (esquemas, tipos) y Metadatos Operativos (logs, volumen, linaje)',
            'Metadatos de Entrada, Metadatos de Proceso y Metadatos de Salida',
            'Metadatos de Usuario, Metadatos de Administrador y Metadatos de Proveedor',
            'Metadatos Públicos, Metadatos Privados y Metadatos Ocultos'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En la Gestión de Metadatos según DAMA, ¿qué capacidad permite mapear el ciclo de vida completo de un dato, mostrando su origen, transformaciones y destino final?`,
          opts: ['El Linaje de Datos (Data Lineage)', 'La Replicación Maestro-Esclavo', 'La Compresión Bitmap', 'El Profiling de Índices'],
          correct: 0,
          isBool: false
        },
        {
          text: `En los diagramas contextuales de DAMA-DMBOK, ¿qué elementos ambientales enmarcan cada una de las 11 áreas de conocimiento (Hexágono de DAMA)?`,
          opts: [
            'Metas y Principios, Actividades, Entregables, Roles y Responsabilidades, Prácticas y Métodos, Herramientas, y Organización y Cultura',
            'Entrada, Proceso, Salida, Realimentación, Memoria y Control',
            'Planear, Hacer, Verificar, Actuar, Auditar y Reportar',
            'Servidores, Redes, Almacenamiento, Software, Licencias y Costos'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En la Seguridad y Privacidad de Datos (DAMA-DMBOK), ¿qué principio exige que la gobernanza, anonimización y controles de seguridad se integren desde la fase conceptual del sistema?`,
          opts: ['Privacidad desde el Diseño (\'Privacy by Design\')', 'Seguridad por Oscuridad', 'Acceso Abierto por Omisión', 'Auditoría Post-Despliegue Únicamente'],
          correct: 0,
          isBool: false
        },
        {
          text: `En el modelado relacional transaccional (OLTP) según DAMA-DMBOK, ¿cuál es el beneficio central de normalizar una base de datos hasta Tercera Forma Normal (3NF)?`,
          opts: [
            'Eliminar la redundancia innecesaria y prevenir anomalías de inserción, actualización y borrado',
            'Acelerar drásticamente los reportes analíticos masivos agregando datos repetidos',
            'Permitir que las tablas carezcan de clave primaria o índices',
            'Convertir automáticamente los datos en un esquema NoSQL sin esquemas'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En el modelado dimensional para analítica (DAMA-DMBOK), ¿cómo se estructura un esquema en estrella (\'Star Schema\')?`,
          opts: [
            'Una tabla central de Hechos (Fact Table con métricas numéricas) rodeada de tablas de Dimensiones (con contexto descriptivo)',
            'Múltiples tablas normalizadas en 3NF unidas por claves foráneas en cascada',
            'Un árbol jerárquico de nodos XML con etiquetas autodescriptivas',
            'Una base de datos de clave-valor sin relaciones predefinidas'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En el Modelo de Madurez de Gestión de Datos de DAMA (Data Management Maturity Model), ¿cuál es la escala típica de niveles de madurez organizacional?`,
          opts: [
            'Nivel 1 (Inicial / Ad-hoc) ➔ Nivel 2 (Repetible) ➔ Nivel 3 (Definido) ➔ Nivel 4 (Gestionado) ➔ Nivel 5 (Optimizado)',
            'Nivel Bronce ➔ Nivel Plata ➔ Nivel Oro ➔ Nivel Platino',
            'Nivel Básico ➔ Nivel Medio ➔ Nivel Avanzado',
            'Nivel Alpha ➔ Nivel Beta ➔ Nivel Release ➔ Nivel Gold'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En la Gestión de Datos Maestros y Gobierno, ¿qué artefacto formal centraliza las definiciones compartidas y consensuadas de los conceptos de negocio para evitar ambigüedades terminológicas?`,
          opts: ['El Glosario de Negocio (Business Glossary)', 'El Catálogo de Cables y Servidores', 'El Repositorio de Código Git', 'El Registro de Eventos del Sistema Operativo'],
          correct: 0,
          isBool: false
        },
        {
          text: `En el almacenamiento analítico (DW/BI) según DAMA, ¿cómo gestiona una Dimensión de Cambio Lento de Tipo 2 (SCD Tipo 2) la actualización histórica de un atributo?`,
          opts: [
            'Crea un nuevo registro en la dimensión con fechas de vigencia (Start Date / End Date e indicador actual), preservando todo el historial',
            'Sobrescribe el valor anterior borrando permanentemente el dato histórico (SCD Tipo 1)',
            'Elimina toda la tabla de hechos asociada al cliente',
            'Bloquea la base de datos para impedir cualquier modificación futura'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En el capítulo de Ética de los Datos de DAMA-DMBOK, ¿qué principio postula que los modelos analíticos y de IA deben ser transparentes, justos y libres de discriminación sistemática?`,
          opts: ['Equidad Algorítmica y Tratamiento Justo de Datos', 'Monetización Agresiva de Datos de Usuarios', 'Ocultamiento de Sesgos Estadísticos', 'Opacidad de Modelos de Caja Negra'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la disciplina de Calidad de Datos (DAMA-DMBOK), ¿qué técnica consiste en examinar empíricamente los datos reales de una fuente para identificar patrones, distribuciones y porcentajes de nulos?`,
          opts: ['El Perfilamiento de Datos (Data Profiling)', 'El Particionamiento de Disco Lógico', 'La Desfragmentación de Archivos', 'El Escaneo de Puertos de Red'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la Gestión de Datos Maestros (MDM), ¿qué proceso algorítmico identifica si registros en sistemas dispares corresponden al mismo cliente o paciente del mundo real?`,
          opts: ['La Resolución de Entidades (Entity Resolution / Matching)', 'El Protocolo de Enrutamiento BGP', 'La Serialización JSON', 'El Algoritmo de Compresión GZIP'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cuál es la certificación profesional internacional oficial otorgada por DAMA International que acredita el conocimiento integral del DMBOK?`,
          opts: ['CDMP (Certified Data Management Professional)', 'CISSP de Ciberseguridad', 'PMP de Gestión de Proyectos', 'CFA de Análisis Financiero'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la Integración de Datos (DAMA-DMBOK), ¿en qué consiste la técnica de Captura de Datos Modificados (Change Data Capture - CDC)?`,
          opts: [
            'Identificar y capturar únicamente las filas que han cambiado en la fuente (insert, update, delete) para sincronizaciones eficientes sin recargar toda la base',
            'Hacer una copia de seguridad física completa de todos los terabytes cada 5 minutos',
            'Eliminar los registros que superen más de un año de antigüedad',
            'Convertir automáticamente los datos numéricos en cadenas de texto'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En la arquitectura de datos contemporánea documentada en las evoluciones de DAMA, ¿cuál es la diferencia conceptual entre un Data Warehouse y un Data Lake?`,
          opts: [
            'El Data Warehouse almacena datos curados y estructurados para analítica (Schema-on-Write), mientras el Data Lake almacena datos nativos estructurados y no estructurados (Schema-on-Read)',
            'El Data Lake no admite almacenar texto y el Data Warehouse solo admite archivos PDF',
            'El Data Warehouse se aloja en cinta magnética y el Data Lake en disquetes',
            'Son soluciones idénticas sin ninguna diferencia técnica o arquitectónica'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `¿El marco DAMA-DMBOK considera a los datos como un activo corporativo estratégico que posee valor económico real y debe ser gestionado con el mismo rigor que los activos financieros o físicos?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿El Gobierno de Datos según DAMA-DMBOK es un proyecto con fecha final definida y no un programa continuo e interactivo de la organización?`,
          opts: ['Verdadero', 'Falso'],
          correct: 1, // Falso: DAMA afirma que es un programa continuo y una disciplina permanente, no un proyecto que termina
          isBool: true
        }
      ];
    }
    // 0. Confitería / Gomitas / Dulces / Golosinas / Caramelos
    else if (/gomita|gomitas|dulce|dulces|golosina|golosinas|caramelo|caramelos|confiter|malvavisco|marshmallow|paleta|chupet/i.test(t)) {
      candidates = [
        {
          text: `En la elaboración tradicional de gomitas, ¿cuál es el agente gelificante principal que les otorga su textura elástica y masticable característica?`,
          opts: ['La grenetina o gelatina purificada (colágeno animal)', 'El gluten de trigo deshidratado', 'El bicarbonato de sodio', 'La levadura seca activa'],
          correct: 0,
          isBool: false
        },
        {
          text: `Para fabricar gomitas aptas para consumidores veganos o vegetarianos, ¿qué alternativa vegetal a la gelatina animal se emplea mayoritariamente?`,
          opts: ['La pectina de frutas cítricas o el agar-agar (de algas marinas)', 'La harina de soya tostada', 'La celulosa sintética no digestible', 'El almidón de yuca frito'],
          correct: 0,
          isBool: false
        },
        {
          text: `En 1920 en Bonn (Alemania), Hans Riegel fundó una célebre empresa de golosinas cuyo nombre es un acrónimo de su nombre y ciudad. ¿Cuál es esta marca creadora de los ositos de goma ('Tanzbären') en 1922?`,
          opts: ['Haribo (HAns RIegel BOnn)', 'Trolli Candy Corp', 'Chupa Chups Internacional', 'Jelly Belly Company'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la manufactura industrial de gomitas, ¿cómo se denomina la máquina y método clásico donde el jarabe líquido caliente se vierte en cavidades moldeadas sobre bandejas de almidón de maíz?`,
          opts: ['El sistema o planta Mogul (Moulding Mogul)', 'La extrusión continua en frío', 'El hilado centrífugo térmico', 'El laminado por rodillos de vacío'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué ácido alimentario en polvo se combina con azúcar sobre las gomitas ácidas ('sour gummies') para producir su sensación de acidez chispeante y refrescante?`,
          opts: ['Ácido cítrico o ácido málico', 'Ácido acético concentrado', 'Ácido fosfórico puro', 'Ácido clorhídrico diluido'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué sustancia natural de origen vegetal o apícola se aplica en una capa microscópica sobre las gomitas para otorgarles brillo reluciente y evitar que se peguen en la bolsa?`,
          opts: ['Cera de carnauba o cera de abejas con aceite vegetal', 'Manteca de cacao hidrogenada', 'Goma arábiga en polvo', 'Glaseado de clara de huevo cruda'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Por qué las gomitas de gelatina tradicional se derriten suavemente en la boca al consumirlas?`,
          opts: ['Porque el punto de fusión térmico de la gelatina (aprox. 35 °C a 37 °C) es muy similar a la temperatura corporal humana', 'Porque la saliva contiene enzimas que desintegran polímeros plásticos', 'Porque el azúcar produce una reacción química exotérmica inmediata', 'Porque contienen microcápsulas de gas que estallan con la masticación'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la formulación de gomitas y caramelos blandos, ¿qué ingrediente es indispensable para controlar la viscosidad y evitar que la sacarosa cristalice volviendo opaca la mezcla?`,
          opts: ['El jarabe de glucosa (o jarabe de maíz)', 'El alcohol etílico rectificado', 'El vinagre blanco destilado', 'El aceite de oliva virgen'],
          correct: 0,
          isBool: false
        },
        {
          text: `En 1981, la compañía alemana de golosinas Trolli revolucionó el mercado infantil lanzando al mundo una nueva forma de gomitas que hoy es un clásico. ¿Cuál fue?`,
          opts: ['Los gusanos de goma masticables', 'Los tiburones bicolores', 'Las botellitas de cola azucaradas', 'Los aros de manzana con relleno'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué función esencial cumple el almidón de maíz en las bandejas durante el proceso de moldeado de gomitas?`,
          opts: ['Sostener la forma de la gomita y absorber lentamente la humedad residual durante el secado', 'Aportar el sabor dulce principal del caramelo', 'Colorear de blanco la superficie exterior', 'Impedir el paso de la luz ultravioleta'],
          correct: 0,
          isBool: false
        },
        {
          text: `En los últimos años, ¿qué tipo de gomitas ha crecido exponencialmente en el mercado de suplementos de salud frente a las pastillas o jarabes tradicionales?`,
          opts: ['Gomitas vitamínicas y nutricionales (con vitaminas C, D, biotina o melatonina)', 'Gomitas con cafeína para deportistas de motor', 'Gomitas anestésicas para odontología', 'Gomitas deshidratadas para viajes espaciales'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué colorante natural se utiliza con frecuencia en gomitas para conseguir tonos rojos o púrpuras sin recurrir a tintes sintéticos como el Rojo 40?`,
          opts: ['Jugo concentrado de remolacha (betanina) o extracto de zanahoria negra', 'Extracto de carbón mineral activado', 'Sulfato de cobre soluble', 'Polvo de cúrcuma tostada'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué propiedad física describe la capacidad mecánica de las gomitas para estirarse o deformarse ante la presión y regresar luego a su forma original?`,
          opts: ['La viscoelasticidad y elasticidad del gel de polímeros', 'La dureza superficial en la escala de Mohs', 'La fragilidad y fractura por cizallamiento', 'La densidad volumétrica de sólidos'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Las gomitas de gelatina tradicional contienen un alto contenido de colágeno debido a su origen en tejidos animales conectivos purificados?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿Las gomitas elaboradas con pectina vegetal suelen tener una textura ligeramente más corta y suave al morder que las de gelatina, y resisten mejor las altas temperaturas sin derretirse?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿El recubrimiento de cera de carnauba en las gomitas se extrae de las hojas de una palma originaria del noreste de Brasil?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿Las gomitas comerciales deben conservarse idealmente en lugares secos y frescos para evitar que la humedad ambiente las vuelva pegajosas o deformes?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿Es históricamente cierto que los primeros ositos de goma de Haribo se inspiraron en los osos amaestrados que bailaban en los mercados populares de Europa en el siglo XIX y XX?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿Qué término de confitería describe a las gomitas que tienen una capa externa elástica y un centro líquido o semilíquido con sabor frutal concentrado?`,
          opts: ['Gomitas con centro líquido (liquid center gummies)', 'Gomitas grageadas duras', 'Gomitas efervescentes carbonatadas', 'Gomitas cristalizadas por liofilización'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cuál de las siguientes opciones describe una variedad popular de gomitas con forma de aro cubiertas de azúcar ácido?`,
          opts: ['Aros o anillos frutales ácidos (Peach rings)', 'Tiras de regaliz negro trenzado', 'Pastillas de menta prensadas', 'Caramelos macizos de mantequilla'],
          correct: 0,
          isBool: false
        }
      ];
    }
    // 1. Gastronomía / Comidas / Cocina / Alimentos / Recetas
    else if (/comida|comidas|gastronom|cocina|alimento|alimentos|receta|recetas|culinari|nutrici|chef|plato|platos|ingrediente|postre|panader|reposter|restaurante/i.test(t)) {
      candidates = [
        {
          text: `En la gastronomía mundial, ¿cuál de los siguientes cereales es el ingrediente base para elaborar la pasta tradicional y el pan?`,
          opts: ['El trigo (harina o sémola de trigo)', 'El arroz blanco pulido', 'La avena forrajera', 'El centeno silvestre'],
          correct: 0,
          isBool: false
        },
        {
          text: `La pizza Margherita nació en Nápoles en 1889 creada por Raffaele Esposito. ¿Qué representan sus tres ingredientes (tomate, mozzarella y albahaca)?`,
          opts: [
            'Los colores de la bandera de Italia (rojo, blanco y verde) en honor a la reina Margarita',
            'Las tres provincias más ricas del Imperio Romano',
            'Los tres puertos mercantes de Nápoles en el siglo XIX',
            'Un tributo a los tres elementos del mar Mediterráneo'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `¿En qué región del planeta se originó históricamente el cultivo de la papa (patata), alimento que revolucionó la nutrición mundial?`,
          opts: [
            'En la cordillera de los Andes de Sudamérica (actual Perú y Bolivia)',
            'En las llanuras fluviales de Mesopotamia',
            'En las estepas de Europa Oriental',
            'En el delta del río Nilo'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `El chocolate proviene del grano de cacao. ¿Qué civilizaciones mesoamericanas fueron las primeras en cultivarlo y beberlo como una preparación sagrada ('xocolatl')?`,
          opts: ['Los mayas y los aztecas', 'Los incas y los chimúes', 'Los fenicios y los griegos', 'Los egipcios y los persas'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la alta cocina internacional, ¿cuál es la especia más costosa del mundo por gramo, recolectada a mano de los estigmas desecados de una flor?`,
          opts: ['El azafrán (Crocus sativus)', 'La vainilla natural', 'El cardamomo verde', 'La canela de Ceilán'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cuál de las siguientes salsas es una de las 5 'salsas madre' de la cocina tradicional francesa formulada a base de leche y roux de mantequilla con harina?`,
          opts: ['La salsa bechamel', 'La salsa holandesa', 'La salsa chimichurri', 'La salsa tártara'],
          correct: 0,
          isBool: false
        },
        {
          text: `En la cocina japonesa tradicional, ¿qué significa originariamente la palabra 'Sushi'?`,
          opts: [
            'Arroz sazonado con vinagre (un método antiguo de preservación)',
            'Pescado crudo fileteado finamente',
            'Alga marina tostada para enrollar',
            'Bocado cocinado al vapor'
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué proceso biológico realizan las levaduras en la masa para producir dióxido de carbono y lograr que el pan crezca esponjoso?`,
          opts: ['La fermentación alcohólica', 'La pasteurización térmica', 'La coagulación enzimática', 'La hidrólisis ácida'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cuál es el quinto sabor básico reconocido científicamente por las papilas gustativas, asociado al glutamato y descrito como sabroso o profundo?`,
          opts: ['Umami', 'Astringente', 'Amargo', 'Metálico'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué fruto oleaginoso es la materia prima indispensable para elaborar el aceite virgen base de la dieta mediterránea?`,
          opts: ['La aceituna (fruto del olivo)', 'La semilla de colza', 'El grano de sésamo tostado', 'La nuez de macadamia'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿En el ceviche tradicional, el ácido cítrico del jugo de limón o lima actúa desnaturalizando y coagulando las proteínas del pescado fresco?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿El queso se obtiene mediante la coagulación de la leche, separando la cuajada de los sólidos lácteos del suero líquido?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿El café es una infusión originaria de las mesetas y tierras altas de Etiopía en África Oriental?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿La miel pura de abeja posee propiedades antibacterianas naturales y casi nula humedad, lo que le permite conservarse durante siglos sin caducar?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿La técnica culinaria del 'salteado' consiste en cocinar alimentos a fuego bajo durante varias horas cubiertos de caldo?`,
          opts: ['Falso', 'Verdadero'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿Qué tipo de corte en gastronomía consiste en cortar verduras en tiras finas y alargadas de unos 5 cm de largo por 2 mm de grosor?`,
          opts: ['Corte en juliana', 'Corte brunoise', 'Corte chifonada', 'Corte paisana'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué hongo subterráneo silvestre de intenso aroma, recolectado con ayuda de perros o cerdos adiestrados, es un tesoro culinario de gran valor?`,
          opts: ['La trufa (negra o blanca)', 'El champiñón de París', 'La seta shiitake', 'El hongo portobello'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué plato icónico de la gastronomía española se prepara tradicionalmente a fuego de leña con arroz, azafrán, carnes o mariscos en una sartén ancha y plana?`,
          opts: ['La paella valenciana', 'El gazpacho andaluz', 'La tortilla de patatas', 'El cocido madrileño'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué proteína compleja presente en el trigo, la cebada y el centeno aporta elasticidad y estructura a las masas de panadería?`,
          opts: ['El gluten', 'La albúmina', 'La caseína', 'El colágeno'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿El guacamole tradicional mexicano tiene como ingrediente principal al aguacate (palta) triturado con cebolla, cilantro y zumo de lima?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        }
      ];
    }
    // 1. Zoología / Animales / Vertebrados e Invertebrados / Ecosistemas
    else if (/animal|vertebrad|invertebrad|mam[ií]fer|\baves?\b|reptil|anfibio|\bpez\b|peces|fauna|zoolog|selva|especie/i.test(t)) {
      candidates = [
        { text: `En el estudio de ${topic}, ¿cuál es la característica fundamental que define a los animales vertebrados?`, opts: ['Poseen columna vertebral y un endoesqueleto articulado', 'Carecen por completo de tejido muscular', 'Tienen únicamente un caparazón externo de carbonato', 'Obtienen energía mediante fotosíntesis'], correct: 0, isBool: false },
        { text: `¿Cuál de los siguientes grupos de animales pertenece a los invertebrados?`, opts: ['Los artrópodos (insectos, arácnidos y crustáceos)', 'Los mamíferos', 'Las aves rapaces', 'Los reptiles'], correct: 0, isBool: false },
        { text: `¿Qué función esencial cumple el sistema esquelético en los animales vertebrados?`, opts: ['Proporcionar soporte estructural, protección de órganos y locomoción', 'Secretar hormonas digestivas exclusivamente', 'Sustituir la respiración celular', 'Evitar la pérdida de clorofila'], correct: 0, isBool: false },
        { text: `¿Cuál de las siguientes es una adaptación típica de los animales que habitan en ecosistemas selváticos?`, opts: ['Camuflaje y adaptaciones para trepar o volar en el dosel', 'Ausencia total de órganos sensoriales', 'Hibernación continua durante todo el año', 'Incapacidad de interactuar con otras especies'], correct: 0, isBool: false },
        { text: `¿Los animales invertebrados representan más del 90% de todas las especies animales conocidas en la Tierra?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿Los mamíferos se caracterizan por alimentar a sus crías con leche materna producida por glándulas mamarias?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿Los reptiles y anfibios son organismos endotérmicos (de sangre caliente que regulan su temperatura internamente)?`, opts: ['Falso', 'Verdadero'], correct: 0, isBool: true },
        { text: `¿Qué tipo de respiración presentan los peces en su entorno acuático?`, opts: ['Respiración branquial', 'Respiración exclusivamente pulmonar', 'Respiración traqueal aérea', 'Respiración celular anaeróbica estricta'], correct: 0, isBool: false }
      ];
    }
    // 2. Botánica / Plantas / Fotosíntesis / Flora
    else if (/planta|bot[aá]nic|flora|fotos[ií]ntesis|hoja|ra[ií]z|clorofila|vegetal|semilla|bosque/i.test(t)) {
      candidates = [
        { text: `En relación con ${topic}, ¿en qué orgánulo celular de las plantas se realiza la fotosíntesis?`, opts: ['En los cloroplastos', 'En el aparato de Golgi', 'En los ribosomas libres', 'En los lisosomas'], correct: 0, isBool: false },
        { text: `¿Qué pigmento vegetal es el principal responsable de absorber la luz solar para la fotosíntesis?`, opts: ['La clorofila', 'La hemoglobina', 'La melanina', 'La queratina'], correct: 0, isBool: false },
        { text: `¿Qué estructura de la planta tiene como función primordial absorber agua y nutrientes del suelo?`, opts: ['La raíz', 'El cáliz floral', 'El fruto maduro', 'La cutícula superior'], correct: 0, isBool: false },
        { text: `¿Qué gas liberan las plantas a la atmósfera como subproducto de la fotosíntesis?`, opts: ['Oxígeno (O2)', 'Dióxido de carbono (CO2)', 'Monóxido de carbono (CO)', 'Metano (CH4)'], correct: 0, isBool: false },
        { text: `¿El xilema y el floema son los tejidos conductores encargados del transporte de savia en las plantas vasculares?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿Las plantas son organismos autótrofos capaces de producir su propio alimento a partir de luz y compuestos inorgánicos?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿Las plantas carnívoras obtienen toda su energía de la digestión de insectos sin realizar fotosíntesis?`, opts: ['Falso', 'Verdadero'], correct: 0, isBool: true }
      ];
    }
    // 3. Anatomía / Cuerpo Humano / Medicina / Salud
    else if (/\bcuerpo humano\b|\banatom[ií]a\b|\bsistema circulatorio\b|\bsistema respiratorio\b|\bsistema nervioso\b|\b[oó]rganos del cuerpo\b/i.test(t)) {
      candidates = [
        { text: `En relación con ${topic}, ¿cuál es el órgano principal del sistema circulatorio encargado de bombear sangre?`, opts: ['El corazón', 'El hígado', 'El bazo', 'El páncreas'], correct: 0, isBool: false },
        { text: `¿Qué tipo de células sanguíneas tienen como función principal defender al organismo contra agentes infecciosos?`, opts: ['Los leucocitos (glóbulos blancos)', 'Los eritrocitos (glóbulos rojos)', 'Las plaquetas (trombocitos)', 'Los adipocitos'], correct: 0, isBool: false },
        { text: `¿Qué estructura del sistema nervioso central coordina los movimientos voluntarios, el pensamiento y la memoria?`, opts: ['El cerebro', 'La médula espinal', 'El nervio ciático', 'Los ganglios periféricos'], correct: 0, isBool: false },
        { text: `¿En qué órgano del cuerpo humano se realiza el intercambio gaseoso de oxígeno y dióxido de carbono?`, opts: ['En los pulmones (alvéolos)', 'En la tráquea', 'En el diafragma', 'En los bronquios principales'], correct: 0, isBool: false },
        { text: `¿El sistema esquelético humano de un adulto está compuesto aproximadamente por 206 huesos?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿Las arterias transportan generalmente sangre rica en oxígeno desde el corazón hacia los tejidos del cuerpo?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true }
      ];
    }
    // 4. Astronomía / Sistema Solar / Espacio
    else if (/\bsistema solar\b|\bplanetas?\b|\bastronom[ií]a\b|\bgalaxias?\b|\buniverso\b|\bcosmos\b|\bespacio exterior\b/i.test(t)) {
      candidates = [
        { text: `Respecto a ${topic}, ¿cuál es el planeta de mayor tamaño en nuestro sistema solar?`, opts: ['Júpiter', 'Saturno', 'Neptuno', 'Urano'], correct: 0, isBool: false },
        { text: `¿Cuál es el objeto celeste central que concentra más del 99% de la masa total del sistema solar?`, opts: ['El Sol', 'Júpiter', 'La Vía Láctea', 'El cinturón de asteroides'], correct: 0, isBool: false },
        { text: `¿Por qué se conoce a Marte popularmente como el "Planeta Rojo"?`, opts: ['Por la abundancia de óxido de hierro en su superficie', 'Por tener volcanes de lava activa constante', 'Por reflejar la luz de la estrella Betelgeuse', 'Por estar cubierto de nubes de ácido'], correct: 0, isBool: false },
        { text: `¿Qué fuerza fundamental mantiene a los planetas orbitando alrededor del Sol?`, opts: ['La fuerza de gravedad', 'La fuerza electromagnética', 'La presión solar fotónica', 'La fuerza centrífuga'], correct: 0, isBool: false },
        { text: `¿La Tierra es el tercer planeta en orden de cercanía al Sol?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿La Luna tiene luz propia generada por reacciones nucleares internas?`, opts: ['Falso', 'Verdadero'], correct: 0, isBool: true }
      ];
    }
    // 5. Física / Fuerzas / Energía / Movimiento
    else if (/\bf[ií]sica\b|\bleyes de newton\b|\btermodin[aá]mica\b|\belectricidad\b|\belectromagnetismo\b|\bcinem[aá]tica\b/i.test(t)) {
      candidates = [
        { text: `En el ámbito de ${topic}, ¿qué principio enuncia que para toda fuerza de acción existe una reacción de igual magnitud y sentido opuesto?`, opts: ['Tercera Ley de Newton', 'Primera Ley de Newton (Inercia)', 'Ley de Gravitación Universal', 'Principio de Pascal'], correct: 0, isBool: false },
        { text: `¿Qué tipo de energía posee un cuerpo en virtud de su movimiento y velocidad?`, opts: ['Energía cinética', 'Energía potencial gravitatoria', 'Energía química latente', 'Energía estática'], correct: 0, isBool: false },
        { text: `¿Cuál es la unidad de medida de la fuerza en el Sistema Internacional de Unidades?`, opts: ['El Newton (N)', 'El Joule (J)', 'El Watt (W)', 'El Pascal (Pa)'], correct: 0, isBool: false },
        { text: `¿Qué ley de la termodinámica establece que la energía no se crea ni se destruye, solo se transforma?`, opts: ['Primera Ley de la Termodinámica (Conservación)', 'Segunda Ley de la Termodinámica (Entropía)', 'Ley Cero', 'Tercera Ley'], correct: 0, isBool: false },
        { text: `¿La velocidad de la luz en el vacío es de aproximadamente 300.000 kilómetros por segundo?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿Un objeto en caída libre en el vacío experimenta aceleración independiente de su masa?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true }
      ];
    }
    // 6. Química / Materia / Átomos / Reacciones
    else if (/\bqu[ií]mica\b|\b[aá]tomos?\b|\bmol[eé]culas?\b|\btabla peri[oó]dica\b|\belementos? qu[ií]micos?\b|\breacci[oó]n qu[ií]mica\b|\benlaces? qu[ií]micos?\b/i.test(t)) {
      candidates = [
        { text: `En el estudio de ${topic}, ¿cuáles son las partículas con carga positiva ubicadas en el núcleo del átomo?`, opts: ['Los protones', 'Los electrones', 'Los neutrones', 'Los fotones'], correct: 0, isBool: false },
        { text: `¿Cuál es la fórmula química que representa la molécula del agua?`, opts: ['H2O', 'CO2', 'NaCl', 'CH4'], correct: 0, isBool: false },
        { text: `¿Cómo se llama el proceso de cambio de estado de la materia de sólido directamente a gaseoso?`, opts: ['Sublimación', 'Evaporación', 'Condensación', 'Fusión'], correct: 0, isBool: false },
        { text: `¿Qué tipo de enlace químico se produce cuando dos átomos comparten uno o más pares de electrones?`, opts: ['Enlace covalente', 'Enlace iónico', 'Enlace metálico', 'Puente de hidrógeno'], correct: 0, isBool: false },
        { text: `¿El número atómico (Z) de un elemento químico representa el número de protones en su núcleo?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿El pH 7 en una escala química se considera una solución neutra?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true }
      ];
    }
    // 7. Matemáticas / Geometría / Álgebra
    else if (/\bmatem[aá]ticas?\b|\b[aá]lgebra\b|\bgeometr[ií]a\b|\becuaciones?\b|\bfracciones?\b|\btrigonometr[ií]a\b|\bpit[aá]goras\b|\bc[aá]lculo (diferencial|integral|matem[aá]tico)\b/i.test(t)) {
      candidates = [
        { text: `Respecto a ${topic}, ¿qué teorema fundamental establece que en un triángulo rectángulo a² + b² = c²?`, opts: ['Teorema de Pitágoras', 'Teorema de Tales', 'Teorema de Euclides', 'Ley de Senos'], correct: 0, isBool: false },
        { text: `¿Cuánto es el resultado exacto de la operación aritmética: 12 + 6 × 4?`, opts: ['36', '72', '48', '24'], correct: 0, isBool: false },
        { text: `¿Cuál es el único número primo que también es un número par?`, opts: ['2', '4', '0', '1'], correct: 0, isBool: false },
        { text: `¿Cuál es el valor aproximado más utilizado de la constante matemática Pi (π)?`, opts: ['3.1416', '2.7182', '1.6180', '1.4142'], correct: 0, isBool: false },
        { text: `¿La suma de los tres ángulos internos de cualquier triángulo plano siempre es igual a 180 grados?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿El número cero (0) se clasifica formalmente como un número natural positivo?`, opts: ['Falso', 'Verdadero'], correct: 0, isBool: true }
      ];
    }
    // 8. Geografía / Países / Continentes / Relieve
    else if (/\bgeograf[ií]a\b|\bcapitales del mundo\b|\bcapitales de\b|\bcontinentes?\b|\bcordilleras?\b/i.test(t)) {
      candidates = [
        { text: `En relación con ${topic}, ¿cuál es el río más largo y caudaloso del mundo?`, opts: ['Río Amazonas', 'Río Nilo', 'Río Yangtsé', 'Río Misisipi'], correct: 0, isBool: false },
        { text: `¿Cuál es el océano de mayor extensión superficial en el planeta Tierra?`, opts: ['Océano Pacífico', 'Océano Atlántico', 'Océano Índico', 'Océano Ártico'], correct: 0, isBool: false },
        { text: `¿En qué continente se ubica el pico más alto del planeta, el Monte Everest?`, opts: ['Asia', 'Europa', 'América', 'África'], correct: 0, isBool: false },
        { text: `¿Cuál es la cordillera montañosa continua más larga del mundo, situada en América del Sur?`, opts: ['La Cordillera de los Andes', 'El Himalaya', 'Los Alpes', 'Las Montañas Rocosas'], correct: 0, isBool: false },
        { text: `¿El Desierto del Sahara es el desierto cálido más grande del mundo?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿La línea del Ecuador divide geográficamente a la Tierra en hemisferio Norte y hemisferio Sur?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true }
      ];
    }
    // 9. Historia de Colombia
    else if (/colombia|independencia|boyac|bogot|bol[ií]var|santander|nari[nñ]o|policarpa/i.test(t)) {
      candidates = [
        { text: `En el marco de ${topic}, ¿en qué fecha memorable se firmó el Acta de Independencia de Colombia?`, opts: ['20 de julio de 1810', '7 de agosto de 1819', '11 de noviembre de 1811', '12 de octubre de 1492'], correct: 0, isBool: false },
        { text: `¿Qué batalla selló de manera decisiva la independencia de la Nueva Granada el 7 de agosto de 1819?`, opts: ['La Batalla de Boyacá', 'La Batalla del Pantano de Vargas', 'La Batalla de Carabobo', 'La Batalla de Pichincha'], correct: 0, isBool: false },
        { text: `¿Quién es recordado con el título histórico de "El Libertador" de varias naciones sudamericanas?`, opts: ['Simón Bolívar', 'Francisco de Paula Santander', 'Antonio Nariño', 'Camilo Torres'], correct: 0, isBool: false },
        { text: `¿Quién tradujo del francés y difundió de forma clandestina los Derechos del Hombre y del Ciudadano en Colombia?`, opts: ['Antonio Nariño', 'Policarpa Salavarrieta', 'José Celestino Mutis', 'Francisco José de Caldas'], correct: 0, isBool: false },
        { text: `¿Policarpa Salavarrieta colaboró activamente con el ejército patriota como espía durante la Reconquista española?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿La Gran Colombia creada tras el Congreso de Angostura unía territorialmente a Colombia, Venezuela, Ecuador y Panamá?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true }
      ];
    }
    // 10. Historia Universal / Civilizaciones / Guerras
    else if (/\bhistoria (universal|antigua|moderna|contempor[aá]nea)\b|\bimperio romano\b|\bantiguo egipto\b|\bantigua grecia\b|\bsegunda guerra mundial\b|\bprimera guerra mundial\b|\brevoluci[oó]n francesa\b|\bedad media\b|\brenacimiento\b/i.test(t)) {
      candidates = [
        { text: `En el contexto de ${topic}, ¿en qué año dio inicio la Primera Guerra Mundial?`, opts: ['1914', '1918', '1939', '1945'], correct: 0, isBool: false },
        { text: `¿Qué célebre líder militar romano cruzó el río Rubicón y fue proclamado dictador vitalicio?`, opts: ['Julio César', 'César Augusto', 'Nerón', 'Marco Aurelio'], correct: 0, isBool: false },
        { text: `¿Qué acontecimiento simbólico marcó el inicio de la Revolución Francesa en 1789?`, opts: ['La Toma de la Bastilla', 'La coronación de Napoleón', 'La Batalla de Waterloo', 'La Declaración de Filadelfia'], correct: 0, isBool: false },
        { text: `¿En qué año se produjo la caída del Muro de Berlín, símbolo del fin de la Guerra Fría?`, opts: ['1989', '1991', '1985', '1975'], correct: 0, isBool: false },
        { text: `¿La civilización egipcia antigua floreció a lo largo de las fértiles riberas del río Nilo?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true },
        { text: `¿El Renacimiento europeo se caracterizó por un resurgimiento del humanismo y de la cultura clásica greco-romana?`, opts: ['Verdadero', 'Falso'], correct: 0, isBool: true }
      ];
    }
    // 11. Música / Instrumentos Musicales / Piano / Cuerdas / Solfeo
    else if (/\bpiano\b|\bm[uú]sica\b|\binstrumentos? musicales?\b|\bguitarra\b|\bviol[ií]n\b|\bsolfeo\b|\borquesta\b|\bsonata\b|\bpartitura\b|\btrompeta\b|\bflauta\b/i.test(t)) {
      if (/piano/i.test(t)) {
        candidates = [
          {
            text: `Hacia el año 1700 en Florencia (Italia), el maestro luthier Bartolomeo Cristofori trabajaba bajo el mecenazgo de los Médici buscando un instrumento con dinámica sonora variable. ¿Cuál fue la innovación mecánica revolucionaria que dio origen al 'pianoforte' distinguiéndolo del clavecín de su época?`,
            opts: [
              `Un mecanismo de macillos articulados que golpean las cuerdas y escapan de inmediato, permitiendo modular el volumen según la fuerza de la pulsación`,
              `La incorporación de plectros de pluma de cuervo que pellizcan cuerdas dobles afinadas por quintas`,
              `Un sistema de fuelles accionados por pedales que impulsan aire continuo hacia tubos de resonancia`,
              `El uso de cuerdas de tripa entorchada frotadas por una rueda giratoria bañada en resina`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `A lo largo de los siglos XIX y XX, el piano expandió progresivamente su tesitura para satisfacer las exigencias técnicas de virtuosos como Liszt, Chopin y Brahms. ¿Cómo está conformado con exactitud el teclado canónico de un piano acústico moderno de concierto?`,
            opts: [
              `88 teclas en total, divididas en 52 teclas blancas (notas naturales) y 36 teclas negras (alteraciones cromáticas), abarcando más de 7 octavas (de La0 a Do8)`,
              `76 teclas en total: 46 blancas y 30 negras organizadas en temperamento mesotónico sin sostenidos`,
              `96 teclas distribuidas en dos pisos manuales independientes similares a la consola de un órgano`,
              `64 teclas afinadas exclusivamente en intervalos de cuarta justa bajo el sistema pitagórico puro`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `En la década de 1820, la evolución técnica del piano introdujo una pieza monumental de ingeniería para soportar las más de 18 a 20 toneladas de tensión combinada ejercidas por las cuerdas de acero afinadas. ¿Qué elemento estructural hizo posible esta resistencia?`,
            opts: [
              `El marco o arpa de hierro fundido (placa de hierro colado integral de una sola pieza)`,
              `Un sistema de vigas transversales de titanio y amortiguadores neumáticos de presión`,
              `Un doble mástil de roble macizo reforzado con contrapesos de plomo exterior`,
              `Un bastidor de bronce forjado atornillado directamente a los cimientos del escenario`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `El virtuoso y compositor Anton Rubinstein afirmó célebremente que 'el pedal es el alma misma del piano'. ¿Qué efecto acústico y mecánico produce el pedal de resonancia (pedal derecho o sustain) al ser pisado por el intérprete?`,
            opts: [
              `Eleva simultáneamente todos los apagadores de fieltro, permitiendo que las notas tocadas y las cuerdas adyacentes vibren libremente por simpatía acústica`,
              `Desplaza el teclado hacia la izquierda para que los macillos percutan una sola cuerda por unísono`,
              `Intercala una franja de fieltro grueso entre los macillos y las cuerdas para apagar el brillo tímbrico`,
              `Modifica la afinación global elevándola un semitono mediante un rotor central de clavijas`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `En 1818, Ludwig van Beethoven recibió un piano de seis octavas del fabricante inglés Thomas Broadwood y compuso su monumental Sonata op. 106 'Hammerklavier'. ¿Qué hito histórico y personal marcó la composición de esta cumbre pianística?`,
            opts: [
              `Beethoven padecía ya de sordera casi total y compuso la colosal obra guiado por su genial oído interno y apoyando varas de madera en el instrumento para sentir las vibraciones`,
              `Fue la primera composición para piano grabada en un cilindro fonográfico en presencia del autor`,
              `Fue un encargo militar confidencial de Napoleón Bonaparte antes de la batalla de Waterloo`,
              `La sonata fue concebida para ser tocada por cuatro pianistas sincronizados en dos pianos de cola enfrentados`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `En la luthería de pianos de concierto de alta gama (Steinway & Sons, Bösendorfer, Yamaha), la elección del material para la tabla armónica es determinante. ¿Qué madera es considerada insustituible por su ligereza y velocidad de transmisión del sonido?`,
            opts: [
              `Abeto o pícea alpina (Sitka o europea), de vetas rectas, estrechas y curada durante años`,
              `Ébano negro macizo seleccionado por su altísima densidad y peso específico`,
              `Madera de balsa prensada con resinas epoxi y filamentos de fibra de carbono`,
              `Roble centenario lacado con barnices minerales impermeables`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `En un piano de cola de concierto, ¿cómo opera mecánicamente el pedal izquierdo (denominado históricamente 'una corda' o pedal celeste) para alterar el timbre sonoro?`,
            opts: [
              `Desplaza lateralmente todo el bloque de teclas y macillos, haciendo que estos percutan menos cuerdas por nota y con una sección de fieltro más blanda`,
              `Baja una lámina de tela acolchada entre los macillos y las cuerdas para silenciar los armónicos agudos`,
              `Acorta la longitud física de vibración de las cuerdas mediante un puente auxiliar móvil`,
              `Desactiva la tracción mecánica de las cuerdas del registro grave para resaltar la melodía`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `En la notación clásica para piano, el discurso musical se plasma habitualmente en un 'gran pentagrama' acoplado por una llave. ¿Cuál es la disposición de claves tradicional para las manos del intérprete?`,
            opts: [
              `Pentagrama superior en Clave de Sol (típicamente mano derecha, registro medio y agudo) y pentagrama inferior en Clave de Fa en cuarta línea (típicamente mano izquierda, registro grave)`,
              `Ambos pentagramas en Clave de Do en tercera línea para unificar la lectura sin líneas adicionales`,
              `Pentagrama superior en Clave de Fa para la línea melódica y pentagrama inferior en Clave de Sol para el acompañamiento`,
              `Un único pentagrama extendido de diez líneas paralelas sin separación de registros`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `¿Es históricamente cierto que en muchos fortepianos y clavecines de los siglos XVII y XVIII el color de las teclas solía estar invertido respecto a la actualidad (las notas naturales eran negras de ébano y las alteraciones eran blancas de marfil o hueso)?`,
            opts: ['Verdadero', 'Falso'],
            correct: 0,
            isBool: true
          },
          {
            text: `¿En el sistema taxonómico organológico de Hornbostel-Sachs, el piano se clasifica científicamente como un cordófono de cuerda percutida mediante mecanismo de teclado?`,
            opts: ['Verdadero', 'Falso'],
            correct: 0,
            isBool: true
          }
        ];
      } else if (/guitarra/i.test(t)) {
        candidates = [
          {
            text: `A mediados del siglo XIX en Sevilla, el luthier español Antonio de Torres revolucionó para siempre la construcción de la guitarra. ¿Qué trascendental aporte de diseño consolidó Torres fijando la guitarra clásica moderna?`,
            opts: [
              `Aumentó las dimensiones de la caja de resonancia y perfeccionó el sistema de varetaje armónico en abanico debajo de la tapa`,
              `Introdujo la séptima cuerda de acero y un mástil curvo de palisandro`,
              `Sustituyó los trastes de madera por barras continuas de grafito sintético`,
              `Diseñó el primer puente flotante accionado por palanca de vibrato metálica`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `En una guitarra clásica o española afinada en el estándar de concierto internacional, ¿cuál es la afinación exacta de sus 6 cuerdas al aire de la más grave (6ª) a la más aguda (1ª)?`,
            opts: [
              `Mi2 - La2 - Re3 - Sol3 - Si3 - Mi4 (E - A - D - G - B - E)`,
              `Do2 - Sol2 - Re3 - La3 - Mi4 - Si4 (C - G - D - A - E - B)`,
              `Re2 - La2 - Re3 - Sol3 - La3 - Re4 (afinación abierta en DADGAD)`,
              `Sol2 - Si2 - Re3 - Sol3 - Si3 - Re4 (afinación en Sol abierto de blues)`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `¿Qué virtuoso concertista español del siglo XX es unánimemente reconocido por haber elevado la guitarra clásica de instrumento folclórico a instrumento solista en las más prestigiosas salas de concierto del mundo?`,
            opts: ['Andrés Segovia', 'Paco de Lucía', 'Narciso Yepes', 'Francisco Tárrega'],
            correct: 0,
            isBool: false
          },
          {
            text: `¿Cómo se denominan las divisiones metálicas incrustadas a lo largo del diapasón de la guitarra que marcan exactamente los semitonos de la escala temperada?`,
            opts: ['Los trastes', 'Las cejuelas', 'Las clavijas', 'Los varetajes'],
            correct: 0,
            isBool: false
          },
          {
            text: `¿Históricamente, antes de la invención del nylon por DuPont en la década de 1940, las cuerdas agudas de la guitarra clásica se fabricaban artesanalmente con tripa animal (generalmente de cordero)?`,
            opts: ['Verdadero', 'Falso'],
            correct: 0,
            isBool: true
          }
        ];
      } else {
        candidates = [
          {
            text: `En la Grecia clásica del siglo VI a.C., ¿qué célebre filósofo y matemático experimentó con el monocordio descubriendo que los intervalos musicales consonantes corresponden a proporciones numéricas exactas (como 2:1 para la octava y 3:2 para la quinta)?`,
            opts: ['Pitágoras de Samos', 'Aristóteles de Estagira', 'Arquímedes de Siracusa', 'Euclides de Alejandría'],
            correct: 0,
            isBool: false
          },
          {
            text: `En el siglo XI, el monje benedictino Guido de Arezzo transformó la historia de la notación musical universal. ¿Qué trascendental sistema pedagógico y gráfico ideó?`,
            opts: [
              `El tetragrama (pauta de 4 líneas) y los nombres de las notas musicales a partir del himno 'Ut queant laxis' (Ut/Do, Re, Mi, Fa, Sol, La)`,
              `La notación mensural moderna con figuras de redonda, blanca y negra`,
              `El cifrado armónico americano con letras de la A a la G`,
              `El sistema atonal dodecafónico basado en series numéricas`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `¿Qué cualidad física del sonido permite al oído humano diferenciar dos instrumentos distintos (por ejemplo, una flauta y un violín) cuando ambos interpretan la misma nota exacta con idéntica intensidad y duración?`,
            opts: [
              `El timbre (determinado por el espectro de armónicos característico de cada instrumento)`,
              `La frecuencia fundamental de oscilación en hercios (Hz)`,
              `La amplitud de onda medida en decibelios (dB)`,
              `La velocidad de propagación acústica en el aire a temperatura ambiente`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `Durante el periodo Clásico (segunda mitad del siglo XVIII), compositores como Haydn y Mozart estandarizaron una de las formas orquestales instrumentales más monumentales. ¿Cuál es esta estructura en cuatro movimientos?`,
            opts: ['La Sinfonía clásica', 'El Poema Sinfónico romántico', 'El Madrigal a cinco voces', 'La Misa de Réquiem gregoriana'],
            correct: 0,
            isBool: false
          },
          {
            text: `¿El silencio en la partitura musical posee una duración rítmica rigurosamente definida que equivale en tiempo a su correspondiente figura de nota sonora?`,
            opts: ['Verdadero', 'Falso'],
            correct: 0,
            isBool: true
          }
        ];
      }
    }
    // 12. Tecnología / Programación / Informática / IA
    else if (/\bprogramaci[oó]n\b|\bjavascript\b|\bpython\b|\bsoftware\b|\bcomputaci[oó]n\b|\bhtml\b|\bcss\b|\bbases? de datos\b|\balgoritmos?\b|\binteligencia artificial\b|\bciberseguridad\b/i.test(t)) {
      candidates = [
        {
          text: `En 1843, la matemática británica Ada Lovelace tradujo y anotó las memorias sobre la 'Máquina Analítica' de Charles Babbage. ¿Por qué es históricamente celebrada Ada Lovelace en el mundo de la computación?`,
          opts: [
            `Escribió el primer algoritmo destinado a ser procesado por una máquina (el cálculo de números de Bernoulli), siendo la primera programadora de la historia`,
            `Inventó el primer transistor de silicio comercial para memorias electrónicas`,
            `Diseñó el primer compilador de código de alto nivel en lenguaje binario`,
            `Fundó el primer laboratorio de telecomunicaciones inalámbricas de Europa`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `Durante la Segunda Guerra Mundial en Bletchley Park, el matemático Alan Turing lideró el desarrollo de la máquina electromecánica 'Bombe'. ¿Qué objetivo decisivo para el curso de la historia cumplía esta máquina?`,
          opts: [
            `Descifrar los mensajes militares encriptados por la máquina alemana Enigma`,
            `Calcular las trayectorias balísticas de cohetes intercontinentales en tiempo real`,
            `Transmitir ondas de radar submarinas por primera vez en el Atlántico`,
            `Simular redes neuronales artificiales para la predicción meteorológica`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En el ámbito de las estructuras de datos y la algoritmia clásica, ¿qué estructura opera bajo el estricto principio LIFO (Last In, First Out), donde el último elemento insertado es el primero en ser extraído?`,
          opts: [
            `Pila (Stack), empleada en el historial de navegación y la pila de llamadas de funciones (Call Stack)`,
            `Cola (Queue), utilizada para planificadores de impresión y buffers de mensajes`,
            `Árbol binario de búsqueda equilibrado (AVL)`,
            `Tabla hash con resolución de colisiones por encadenamiento abierto`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En 1969, la agencia DARPA del Departamento de Defensa de EE. UU. conectó por primera vez cuatro nodos universitarios en una red experimental descentralizada. ¿Cómo se denominó este hito precursor de la actual Internet?`,
          opts: ['ARPANET', 'Ethernet', 'World Wide Web (WWW)', 'Usenet'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Un algoritmo informático se define formalmente como un conjunto finito, ordenado y no ambiguo de instrucciones lógicas para resolver un problema o cómputo determinado?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿La memoria de acceso aleatorio (RAM) es un tipo de almacenamiento permanente y no volátil que conserva sus datos al desconectar la fuente de energía eléctrica?`,
          opts: ['Falso', 'Verdadero'],
          correct: 0,
          isBool: true
        }
      ];
    }
    // 13. Literatura / Español / Ortografía / Lenguaje
    else if (/literatura|espa[nñ]ol|lengua|gram[aá]tica|oraci|poes[ií]a|novela|figura ret[oó]rica|cuento|ortograf/i.test(t)) {
      candidates = [
        {
          text: `Publicada en dos partes en 1605 y 1615 por Miguel de Cervantes Saavedra, 'El ingenioso hidalgo Don Quijote de la Mancha' marcó un antes y un después en las letras universales. ¿Por qué es considerada por la crítica la primera novela moderna?`,
          opts: [
            `Desmitifica los libros de caballerías mediante la polifonía de voces, la evolución psicológica de sus personajes y la metaficción narrativa`,
            `Fue la primera obra literaria escrita íntegramente en verso alejandrino rimado`,
            `Constituyó el primer manifiesto político contra la monarquía absoluta de los Austrias`,
            `Fue el primer manuscrito impreso en papel de lino sin intervención de copistas monásticos`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En 1967, la publicación en Buenos Aires de la novela 'Cien años de soledad' del colombiano Gabriel García Márquez consagró internacionalmente una corriente estética singular. ¿Cómo se denomina este movimiento?`,
          opts: [
            `El Realismo Mágico (integración natural y cotidiana de elementos míticos y fantásticos en la realidad)`,
            `El Modernismo estético hispanoamericano fundado por Rubén Darío`,
            `El Costumbrismo decimonónico del Altiplano Cundiboyacense`,
            `El Existencialismo filosófico de posguerra`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En la retórica literaria clásica, ¿qué figura de pensamiento consiste en alterar el orden sintáctico habitual y lógico de las palabras en una frase para generar énfasis o musicalidad (ej. 'Volverán las oscuras golondrinas de tu balcón sus nidos a colgar')?`,
          opts: ['El hipérbaton', 'La sinestesia', 'La personificación o prosopopeya', 'La antítesis'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Las palabras esdrújulas son aquellas cuya mayor fuerza de voz o acento prosódico recae en la antepenúltima sílaba y, según la regla ortográfica de la RAE, siempre llevan tilde gráfica?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        }
      ];
    }
    // 13B. Animales / Fauna / Zoología / Seres Vivos
    else if (/animal|fauna|zoolog|mascota|vertebrad|invertebrad|mam[ií]fer|reptil|anfibio|\baves?\b|\bpez\b|peces|insecto|selva|biodiversidad/i.test(t)) {
      candidates = [
        {
          text: `¿Cuál de las siguientes características distingue a todos los mamíferos de los demás grupos de animales vertebrados?`,
          opts: ['Poseen glándulas mamarias para alimentar a sus crías con leche y pelo en alguna etapa de su vida', 'Respiran exclusivamente mediante branquias externas durante toda su vida', 'Tienen el cuerpo cubierto de plumas impermeables y ponen huevos con cáscara dura', 'Carecen de columna vertebral y presentan exoesqueleto de quitina'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué animal marino es en realidad un mamífero que respira aire por pulmones y no un pez?`,
          opts: ['La ballena azul', 'El tiburón blanco', 'La mantarraya gigante', 'El pez espada'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cómo se denomina el proceso biológico de transformación física mediante el cual una oruga se convierte en mariposa o un renacuajo en rana?`,
          opts: ['Metamorfosis', 'Fotosíntesis', 'Hibernación', 'Polinización'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cuál de estos animales pertenece al grupo de los artrópodos (invertebrados con patas articuladas y exoesqueleto)?`,
          opts: ['La araña y la hormiga', 'La lombriz de tierra', 'La estrella de mar', 'El pulpo común'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Por qué las ranas, sapos y salamandras dependen tanto de ambientes húmedos para sobrevivir?`,
          opts: ['Porque realizan gran parte de su respiración a través de su piel fina y húmeda (respiración cutánea)', 'Porque sus escamas secas se agrietan si no nadan cada hora', 'Porque solo pueden comer algas sumergidas en ríos profundos', 'Porque necesitan agua salada para mantener sus plumas limpias'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cuál es el mamífero terrestre más rápido del planeta, capaz de superar los 100 km/h en carreras cortas?`,
          opts: ['El guepardo (chita)', 'El león africano', 'El galgo europeo', 'El antílope americano'],
          correct: 0,
          isBool: false
        },
        {
          text: `Según su tipo de alimentación, ¿cómo se clasifican los animales como el oso pardo y el cerdo que consumen tanto plantas como carne?`,
          opts: ['Omnívoros', 'Herbívoros estrictos', 'Carnívoros obligados', 'Insectívoros'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué mamífero australiano es famoso por ser uno de los pocos monotremas que pone huevos en lugar de parir crías vivas?`,
          opts: ['El ornitorrinco', 'El canguro rojo', 'El koala', 'El demonio de Tasmania'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué estructura ósea especial poseen las aves voladoras que reduce su peso corporal y les facilita el vuelo?`,
          opts: ['Huesos huecos o neumáticos con cámaras de aire', 'Huesos macizos rellenos de calcio denso', 'Cartílago blando sin columna vertebral', 'Caparazón dorsal articulado'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué papel ecológico fundamental cumplen las abejas y los colibríes en los ecosistemas terrestres?`,
          opts: ['Son polinizadores clave que permiten la reproducción de miles de especies de plantas con flores', 'Son depredadores tope que controlan las poblaciones de grandes mamíferos', 'Son descomponedores que transforman rocas en suelo mineral', 'Son parásitos exclusivos de los bosques polares'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Cuál de los siguientes animales es un reptil de sangre fría (ectotermo) con el cuerpo cubierto de escamas?`,
          opts: ['La iguana verde', 'La salamandra tigre', 'El pingüino emperador', 'El murciélago frugívoro'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Qué mecanismo de supervivencia utilizan animales como el oso negro o las marmotas para reducir su metabolismo y temperatura corporal durante el invierno?`,
          opts: ['La hibernación', 'La ecolocalización', 'El mimetismo batesiano', 'La bioluminiscencia'],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Los murciélagos son los únicos mamíferos capaces de realizar un vuelo activo y sostenido?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿Los tiburones pertenecen al grupo de los mamíferos marinos porque viven en el océano?`,
          opts: ['Falso', 'Verdadero'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿Los animales invertebrados representan más del 95% de todas las especies animales conocidas en la Tierra?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        }
      ];
    }
    // 14. GENERADOR DINÁMICO TÓPICO-ESPECÍFICO HISTÓRICO Y MULTIFACÉTICO (Para cualquier tema personalizado)
    // Garantiza que cada pregunta sea rica, completa, histórica y aborde un ángulo diferente del mismo tema
    else {
      candidates = [
        {
          text: `A lo largo del desarrollo histórico y disciplinar de "${topic}", ¿cuál de los siguientes hitos o premisas fundamentales definió su origen y consolidación?`,
          opts: [
            `El establecimiento de principios conceptuales rigurosos y metodologías empíricas que delimitaron su campo de estudio`,
            `Una mera coincidencia accidental sin ningún tipo de fundamentación previa ni continuidad`,
            `La subordinación pasiva a doctrinas arcaicas que prohibían la experimentación o el análisis crítico`,
            `Un proceso exclusivo de divulgación popular carente de bases teóricas estructuradas`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En el análisis estructural y anatómico de "${topic}", ¿qué elemento o mecanismo interno resulta indispensable para su correcto funcionamiento y manifestación?`,
          opts: [
            `La articulación sinérgica de sus componentes esenciales conforme a las leyes y estándares reconocidos en su ámbito`,
            `La eliminación arbitraria de variables de control para evitar contradicciones`,
            `La dependencia exclusiva de factores externos impredecibles sin conexión causal`,
            `El aislamiento absoluto de cualquier interacción con su entorno de aplicación`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `Desde una perspectiva de impacto sociocultural y avance del conocimiento, ¿qué transformación histórica clave propició la evolución de "${topic}"?`,
          opts: [
            `Permitió resolver problemas complejos de su disciplina, abriendo nuevos paradigmas teóricos y aplicaciones prácticas`,
            `Provocó el estancamiento permanente de su área de conocimiento al rechazar toda innovación`,
            `Se limitó a una formulación puramente nominal sin ninguna repercusión tangible en la realidad`,
            `Obligó a descartar por completo todos los conocimientos científicos previos a su aparición`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `Al examinar las figuras, escuelas o movimientos pioneros vinculados a "${topic}", ¿cuál de los siguientes enfoques metodológicos ha caracterizado su práctica más rigurosa?`,
          opts: [
            `La contrastación sistemática de hipótesis respaldada por evidencia verificable y pensamiento crítico`,
            `La adopción incondicional de conjeturas subjetivas sin comprobación documental ni empírica`,
            `La extrapolación forzada de conceptos incompatibles tomados de áreas inconexas`,
            `La renuncia explícita a cualquier estándar de calidad, medición o reproducibilidad`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `En el contexto contemporáneo, ¿cuál representa uno de los debates o campos de desarrollo más activos y avanzados respecto a "${topic}"?`,
          opts: [
            `La optimización de sus procesos y la integración con nuevas tecnologías para responder a los desafíos globales actuales`,
            `El abandono total de su estudio debido a la falta de aplicaciones prácticas en la sociedad moderna`,
            `La reducción simplista de sus postulados a fórmulas mecánicas carentes de contexto`,
            `La imposibilidad absoluta de medir o evaluar su efectividad en entornos reales`
          ],
          correct: 0,
          isBool: false
        },
        {
          text: `¿Es históricamente verídico que la comprensión y aplicación de "${topic}" ha evolucionado mediante sucesivas revisiones de paradigmas superando concepciones iniciales limitadas?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿El estudio riguroso de "${topic}" carece de normas, principios lógicos o criterios de validez reconocidos por su comunidad de especialistas?`,
          opts: ['Falso', 'Verdadero'],
          correct: 0,
          isBool: true
        },
        {
          text: `¿La adecuada contextualización histórica y teórica de "${topic}" es esencial para interpretar correctamente su relevancia y proyecciones futuras?`,
          opts: ['Verdadero', 'Falso'],
          correct: 0,
          isBool: true
        }
      ];
    }

    // Filtrar candidatos según el tipo solicitado
    let filtered = candidates;
    if (type === 'boolean') {
      filtered = candidates.filter(c => c.isBool);
      if (filtered.length < count) {
        candidates.forEach(c => {
          if (!c.isBool && filtered.length < count) {
            filtered.push({
              text: `Respecto a "${topic}", ¿es correcto afirmar que: ${c.text.replace(/^[¿\s]+|[?\s]+$/g, '')} corresponde a: "${c.opts[c.correct]}"?`,
              opts: ['Verdadero', 'Falso'],
              correct: 0,
              isBool: true
            });
          }
        });
      }
    } else if (type === 'single') {
      filtered = candidates.filter(c => !c.isBool);
      if (filtered.length < count) {
        const extraQuestions = [
          {
            text: `En relación con "${topic}", ¿cuál de las siguientes opciones describe un elemento o manifestación clave?`,
            opts: [
              `Las propiedades funcionales y estructurales que definen a ${topic}`,
              `Un factor secundario sin influencia en los resultados`,
              `Un mecanismo opuesto que anula sus efectos`,
              `Una variable irrelevante para su disciplina`
            ],
            correct: 0,
            isBool: false
          },
          {
            text: `¿Cuál de los siguientes criterios es fundamental al evaluar la efectividad o desarrollo de "${topic}"?`,
            opts: [
              `La coherencia de sus resultados con los objetivos y fundamentos establecidos`,
              `La ausencia total de métricas o comprobaciones`,
              `La dependencia de factores puramente fortuitos`,
              `El aislamiento frente a estándares de calidad`
            ],
            correct: 0,
            isBool: false
          }
        ];
        filtered.push(...extraQuestions);
      }
    }

    // Deduplicación inicial estricta del banco base
    const seenTexts = new Set();
    const normKey = str => (str || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const uniqueCandidates = [];
    for (const item of filtered) {
      const key = normKey(item.text);
      if (!seenTexts.has(key)) {
        seenTexts.add(key);
        uniqueCandidates.push(item);
      }
    }

    const pool = [...uniqueCandidates].sort(() => Math.random() - 0.5);

    // Detectar dominios temáticos especializados de todas las carreras y campos de estudio
    const isDama = /dama|dmbok|dama-dmbok|cdmp|gobierno de datos|data governance|gesti[oó]n de datos|data management|datos maestros|mdm|calidad de datos|data quality|arquitectura de datos|data steward/i.test(t);
    const isCandy = !isDama && /gomita|gomitas|dulce|dulces|golosina|golosinas|caramelo|caramelos|confiter|malvavisco|marshmallow|paleta|chupet/i.test(t);
    const isFood = !isDama && !isCandy && /comida|comidas|gastronom|cocina|alimento|alimentos|receta|recetas|culinari|chef|plato|platos|ingrediente|postre|reposter|panader/i.test(t);
    const isHealth = !isDama && !isCandy && !isFood && /medicina|médic|anatomía|fisiología|patología|farmacología|farmacia|enfermería|salud|quirúrgic|cirugía|cardio|pediatría|odontolog|diente|veterinari|zootecn|nutrición|fisioterapia|clínic|hospital|biomédic/i.test(t);
    const isEngineering = !isDama && !isCandy && !isFood && !isHealth && /ingeniería|termodinámica|mecánica|fluidos|resistencia de materiales|civil|estructuras|suelos|topografía|eléctric|electrónic|circuito|kirchhoff|ohm|industrial|six sigma|lean|química industrial|ambiental|mecatrónica|robótica|termodinamic/i.test(t);
    const isLaw = !isDama && !isCandy && !isFood && !isHealth && !isEngineering && /derecho|ley|leyes|penal|civil|constitucional|laboral|jurídic|norma|código|delito|tutela|tribunal|juez|abogad|política|ciencia política|democracia|legislaci|jurisprudencia/i.test(t);
    const isBusiness = !isDama && !isCandy && !isFood && !isHealth && !isEngineering && !isLaw && /economía|microeconomía|macroeconomía|pib|inflación|contabilidad|contaduría|financier|finanzas|balance general|niif|ifrs|administración|empresa|marketing|mercadeo|publicidad|branding|negocios|tributar/i.test(t);
    const isSocial = !isDama && !isCandy && !isFood && !isHealth && !isEngineering && !isLaw && !isBusiness && /psicología|mente|conducta|freud|conductismo|cognitiv|filosofía|ética|epistemología|sócrates|platón|aristóteles|kant|sociología|sociedad|marx|weber|durkheim|pedagogía|educación|didáctica|piaget|vygotsky/i.test(t);
    const isDesign = !isDama && !isCandy && !isFood && !isHealth && !isEngineering && !isLaw && !isBusiness && !isSocial && /arquitectura|urbanismo|edificio|diseño|gráfico|tipografía|comunicación|periodismo|noticia|prensa/i.test(t);

    // Si la cantidad solicitada supera el banco base, sintetizar preguntas 100% enfocadas en el tema y SIN repetirse
    if (pool.length < count) {
      let qNum = pool.length + 1;
      let loopCount = 0;
      const maxLoops = count * 6;

      if (isDama) {
        // Banco temático de alta fidelidad para DAMA-DMBOK y GOBIERNO DE DATOS
        const damaTemplates = [
          {
            q: (t, n) => `En el marco DAMA-DMBOK (#${n}), ¿cuál es la razón primordial por la que el Gobierno de Datos (Data Governance) se sitúa en el centro de la Rueda de DAMA?`,
            c: (t) => `Porque actúa como el núcleo de autoridad, supervisión y políticas que articula a las demás 10 áreas de conocimiento de la gestión de datos`,
            d: ['Porque es la única área que requiere escribir código SQL', 'Porque sustituye completamente la función de los servidores de bases de datos', 'Porque solo interviene en auditorías fiscales externas']
          },
          {
            q: (t, n) => `Al implementar un programa de Calidad de Datos según DAMA-DMBOK (#${n}), ¿qué dimensión evalúa si los datos representan la realidad sin distorsión?`,
            c: (t) => `La dimensión de Exactitud (Accuracy)`,
            d: ['La compresión gzip del fichero', 'La tasa de baudios de transmisión', 'El tamaño en gigabytes de la tabla']
          },
          {
            q: (t, n) => `En la Gestión de Datos Maestros (MDM) de DAMA-DMBOK (#${n}), ¿qué beneficio estratégico genera la consolidación del 'Golden Record'?`,
            c: (t) => `Garantizar una vista única y confiable de entidades críticas de negocio entre todos los sistemas transaccionales y analíticos`,
            d: ['Eliminar todos los respaldos de seguridad antiguos', 'Obligar a usar únicamente bases de datos documentales NoSQL', 'Impedir el acceso de los analistas de negocio']
          },
          {
            q: (t, n) => `En el modelado conceptual de datos según DAMA (#${n}), ¿cuál es el enfoque principal de los diagramas y artefactos generados?`,
            c: (t) => `Comunicar el vocabulario, las entidades clave y las reglas de negocio entre líderes empresariales y arquitectos de datos`,
            d: ['Configurar los parámetros de memoria caché de PostgreSQL u Oracle', 'Compilar el código fuente binario del driver JDBC', 'Diseñar la topología de cableado estructurado']
          },
          {
            q: (t, n) => `En la Gestión de Metadatos de DAMA-DMBOK (#${n}), ¿qué función cumple el Catálogo de Datos (Data Catalog)?`,
            c: (t) => `Permitir la búsqueda, comprensión, linaje y descubrimiento democrático de los activos de datos por parte de los usuarios autorizados`,
            d: ['Bloquear cualquier consulta interactiva de datos', 'Registrar los números de serie de los procesadores físicos', 'Reemplazar el motor transaccional del ERP']
          },
          {
            q: (t, n) => `En la Seguridad de Datos según DAMA-DMBOK (#${n}), ¿qué técnica altera datos sensibles sustituyéndolos por valores ficticios que conservan el formato pero no la identidad real?`,
            c: (t) => `El enmascaramiento de datos (Data Masking) y la tokenización`,
            d: ['El formateo físico de bajo nivel', 'La partición RAID 0 de discos', 'La fragmentación de paquetes IP']
          },
          {
            q: (t, n) => `En la Integración de Datos (DAMA-DMBOK) (#${n}), ¿qué técnica permite consultar datos en tiempo real de múltiples fuentes heterogéneas sin necesidad de replicarlos físicamente?`,
            c: (t) => `La Virtualización de Datos (Data Virtualization) o federación`,
            d: ['El volcado en frío a cinta magnética', 'La compresión offline zip', 'La migración nocturna por lotes']
          },
          {
            q: (t, n) => `En los principios éticos de DAMA-DMBOK (#${n}), ¿qué compromiso adquiere la organización con respecto a los datos personales recolectados?`,
            c: (t) => `Tratarlos con transparencia, respeto a la privacidad, consentimiento informado y uso ético no discriminatorio`,
            d: ['Comercializarlos a terceros sin autorización previa', 'Ocultar las brechas de ciberseguridad a los usuarios', 'Ignorar las regulaciones como el RGPD o leyes de protección de datos']
          }
        ];

        let dIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = damaTemplates[dIdx % damaTemplates.length];
          const round = Math.floor(dIdx / damaTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Área de DAMA-DMBOK: ' : round === 2 ? 'Criterio CDMP: ' : round === 3 ? 'Mejor práctica de datos: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          dIdx++;
        }
      } else if (isCandy) {
        // Banco temático de alta fidelidad para GOMITAS, DULCES Y CONFITERÍA
        const candyTemplates = [
          {
            q: (n) => `En la formulación de gomitas (#${n}), ¿qué propiedad del gel de gelatina permite que se funda suavemente a la temperatura bucal (35 °C - 37 °C)?`,
            c: 'La termorreversibilidad del gel coloidal de colágeno',
            d: ['La degradación ácida instantánea', 'La evaporación de azúcares al masticar', 'La combustión química por contacto con saliva']
          },
          {
            q: (n) => `Al fabricar gomitas ácidas o 'sour' (#${n}), ¿qué combinación de ácidos orgánicos cristalizados se espolvorea sobre la superficie?`,
            c: 'Ácido cítrico y ácido málico mezclados con azúcar',
            d: ['Ácido sulfúrico diluido con salmuera', 'Ácido acético concentrado con bicarbonato', 'Ácido láctico puro sin diluir']
          },
          {
            q: (n) => `En el proceso Mogul de manufactura de gomitas (#${n}), ¿cuál es la función de las camas de almidón de maíz en las bandejas?`,
            c: 'Crear cavidades con la forma deseada y absorber la humedad residual durante el secado',
            d: ['Impedir que las gomitas se enfríen durante el día', 'Aportar el 90% del sabor dulce de la golosina', 'Funcionar como conservante antibiótico']
          },
          {
            q: (n) => `Para lograr un acabado brillante y evitar adherencias en las gomitas empacadas (#${n}), ¿qué agente de glaseado vegetal es el estándar de la industria?`,
            c: 'Cera de carnauba refinada con aceite vegetal',
            d: ['Aceite mineral automotriz', 'Barniz sintético de poliuretano', 'Clara de huevo pasteurizada cruda']
          },
          {
            q: (n) => `En confitería moderna (#${n}), ¿qué gelificante de origen vegetal se utiliza para fabricar gomitas 100% aptas para vegetarianos y veganos?`,
            c: 'Pectina cítrica de frutas o agar-agar de algas',
            d: ['Gluten deshidratado de trigo', 'Proteína aislada de suero lácteo', 'Colágeno bovino hidrolizado']
          },
          {
            q: (n) => `Históricamente, ¿quién inventó los primeros ositos de goma ('Tanzbären') en 1922 en la ciudad alemana de Bonn (#${n})?`,
            c: 'Hans Riegel (fundador de Haribo)',
            d: ['Milton Hershey', 'Willy Wonka', 'Henri Nestlé']
          },
          {
            q: (n) => `Respecto a los sabores en gomitas (#${n}), ¿cuál de los siguientes es uno de los perfiles frutales clásicos y más populares a nivel mundial?`,
            c: 'Fresa silvestre, manzana verde y mora azul',
            d: ['Aceituna amarga y cebolla morada', 'Ajo tostado con pimienta', 'Apio fermentado al vapor']
          },
          {
            q: (n) => `En el control de calidad de gomitas (#${n}), ¿qué parámetro mide la fuerza o firmeza elástica del gel de gelatina?`,
            c: 'Los grados Bloom (típicamente entre 150 y 250 Bloom)',
            d: ['La escala de dureza de Mohs', 'El índice de octanaje térmico', 'Los grados Kelvin de viscosidad']
          },
          {
            q: (n) => `¿Qué función crucial desempeña el jarabe de glucosa al integrarse con la sacarosa en las gomitas (#${n})?`,
            c: 'Evitar la recristalización del azúcar y mantener la transparencia y textura gomosa',
            d: ['Hacer que la gomita flote en líquidos', 'Acelerar la fermentación alcohólica', 'Volver la mezcla opaca y quebradiza']
          },
          {
            q: (n) => `¿Qué empresa de golosinas introdujo en 1981 la emblemática forma de 'gusanos de goma' en el mercado internacional (#${n})?`,
            c: 'Trolli',
            d: ['Mars Confectionery', 'Cadbury Schweppes', 'Ferrero SpA']
          },
          {
            q: (n) => `En las gomitas nutricionales o funcionales (#${n}), ¿cuál es uno de los suplementos activos más habituales añadidos para el público infantil y adulto?`,
            c: 'Complejos vitamínicos (Vitamina C, D, Zinc y Melatonina)',
            d: ['Caldo de carne concentrado', 'Grasas trans hidrogenadas', 'Harina refinada de maíz crudo']
          },
          {
            q: (n) => `¿Por qué es fundamental que la actividad de agua (aw) de las gomitas se mantenga por debajo de 0.65 (#${n})?`,
            c: 'Para impedir la proliferación de bacterias y hongos asegurando una larga vida útil',
            d: ['Para que no se congelen en la nevera', 'Para permitir que el azúcar se disuelva en el aire', 'Para reducir el peso del empaque']
          },
          {
            q: (n) => `¿Qué colorante natural se utiliza habitualmente en gomitas para lograr atractivos tonos rojos y violetas (#${n})?`,
            c: 'Extracto de remolacha (betanina) o jugo concentrado de zanahoria morada',
            d: ['Sulfato ferroso de zinc', 'Carbón vegetal activado soluble', 'Extracto de óxido de titanio']
          },
          {
            q: (n) => `En la textura de gomitas (#${n}), ¿cómo se compara la mordida de una gomita de pectina frente a una de gelatina tradicional?`,
            c: 'La pectina ofrece una mordida más suave y limpia, mientras la gelatina es más elástica y masticable',
            d: ['La pectina es completamente dura como piedra', 'La gelatina se deshace en polvo seco', 'Ambas tienen idéntica estructura molecular']
          },
          {
            q: (n) => `¿Cuál de las siguientes condiciones ambientales es la ideal para almacenar gomitas y preservar su frescura (#${n})?`,
            c: 'Ambiente fresco y seco (entre 15 °C y 20 °C) protegido de la luz solar directa',
            d: ['Exposición directa al calor del sol', 'Ambiente con 95% de humedad relativa', 'Horno de secado constante a 50 °C']
          }
        ];

        let cIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = candyTemplates[cIdx % candyTemplates.length];
          const round = Math.floor(cIdx / candyTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Evaluación técnica: ' : round === 2 ? 'Destreza de confitería: ' : round === 3 ? 'Análisis de calidad: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c, tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          cIdx++;
        }
      } else if (isFood) {
        // Banco temático específico para COMIDAS / GASTRONOMÍA
        const foodTemplates = [
          {
            q: (n) => `En el arte culinario y la preparación de comidas (#${n}), ¿qué técnica consiste en cocinar alimentos a fuego lento en un medio graso sin dejar que tomen color dorado?`,
            c: 'El sudado o confitado a baja temperatura',
            d: ['El flameado directo con alcohol', 'El fritado profundo a alta temperatura', 'El gratinado al horno']
          },
          {
            q: (n) => `En la gastronomía latinoamericana (#${n}), ¿qué cereal milenario andino de alto valor proteico es considerado un superalimento básico en diversas comidas?`,
            c: 'La quinua (o quinoa)',
            d: ['El trigo sarraceno', 'El mijo forrajero', 'La cebada perlada']
          },
          {
            q: (n) => `Al preparar caldos, fondos y salsas en la cocina tradicional (#${n}), ¿cómo se denomina la mezcla aromática clásica de cebolla, zanahoria y apio picados?`,
            c: 'Mirepoix',
            d: ['Bouquet garni', 'Roux rubio', 'Chutney']
          },
          {
            q: (n) => `En el mundo de los postres y la repostería (#${n}), ¿qué técnica consiste en batir claras de huevo con azúcar hasta formar una espuma consistente y brillante?`,
            c: 'Elaboración de merengue (francés, suizo o italiano)',
            d: ['Caramelización en seco', 'Emulsión de ganache', 'Clarificación con gelatina']
          },
          {
            q: (n) => `Respecto a la cocción y textura de la pasta italiana en las comidas (#${n}), ¿qué significa el término 'Al dente'?`,
            c: 'Cocida en su punto óptimo, firme al morder en el centro pero sin sabor a harina cruda',
            d: ['Completamente deshecha y pasada de hervor', 'Enfriada previamente con agua corriente helada', 'Frita antes de hervir en agua']
          },
          {
            q: (n) => `En la cocina marina (#${n}), ¿cuál es el marisco o molusco cefalópodo protagonista de platos icónicos como el pulpo a la gallega?`,
            c: 'El pulpo común cocido en olla de cobre',
            d: ['La langosta de roca', 'El erizo de mar', 'El mejillón atlántico']
          },
          {
            q: (n) => `¿Qué hierba aromática fresca es indispensable en la cocina mediterránea para preparar el pesto genovés tradicional (#${n})?`,
            c: 'La albahaca fresca',
            d: ['El orégano seco', 'El eneldo silvestre', 'El romero leñoso']
          },
          {
            q: (n) => `En la ciencia de los alimentos y la nutrición (#${n}), ¿qué tipo de macronutriente es esencial para la formación de tejidos y masa muscular en el cuerpo?`,
            c: 'Las proteínas (animales o vegetales)',
            d: ['Los carbohidratos simples', 'Los azúcares añadidos', 'Los lípidos saturados']
          },
          {
            q: (n) => `¿Cuál de las siguientes comidas tradicionales mexicanas consiste en una tortilla de maíz doblada y rellena de carnes, verduras o queso (#${n})?`,
            c: 'El taco',
            d: ['La feijoada', 'El mofongo', 'El sushi roll']
          },
          {
            q: (n) => `En la cocción de carnes a la parrilla o sartén (#${n}), ¿qué reacción química entre azúcares y proteínas produce la corteza dorada y los aromas característicos?`,
            c: 'La reacción de Maillard',
            d: ['La fermentación butírica', 'La saponificación térmica', 'La oxidación enzimática']
          },
          {
            q: (n) => `¿Qué tipo de queso italiano de consistencia granulosa y maduración prolongada es el acompañamiento predilecto rallado sobre pastas (#${n})?`,
            c: 'El Parmigiano Reggiano (Parmesano)',
            d: ['El queso Ricotta fresco', 'El queso Brie francés', 'El queso Feta griego']
          },
          {
            q: (n) => `En la gastronomía tradicional colombiana (#${n}), ¿cuál de los siguientes platos típicos destaca por reunir frijoles, arroz, chicharrón, carne molida, huevo y arepa?`,
            c: 'La Bandeja Paisa',
            d: ['El Ajiaco santafereño', 'El Mote de queso', 'La Lechona tolimense']
          },
          {
            q: (n) => `Respecto a los métodos de conservación de comidas (#${n}), ¿qué técnica ancestral emplea humo y calor para deshidratar y aromatizar carnes y pescados?`,
            c: 'El ahumado',
            d: ['El escabechado en frío', 'El liofilizado industrial', 'La pasteurización UHT']
          },
          {
            q: (n) => `En la preparación de ensaladas y vinagretas (#${n}), ¿cuál es la proporción clásica recomendada de aceite y vinagre para lograr una emulsión balanceada?`,
            c: '3 partes de aceite por 1 parte de vinagre',
            d: ['1 parte de aceite por 3 partes de vinagre', 'Partes iguales de aceite y vinagre', '5 partes de vinagre por 1 de aceite']
          },
          {
            q: (n) => `¿Qué especia en polvo de color rojo vivo, obtenida al moler pimientos secos, es fundamental en el pimentón y el goulash (#${n})?`,
            c: 'El pimentón o paprika',
            d: ['La cúrcuma molida', 'El comino entero', 'El jengibre seco']
          }
        ];

        let fIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = foodTemplates[fIdx % foodTemplates.length];
          const round = Math.floor(fIdx / foodTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Enfoque gastronómico: ' : round === 2 ? 'Técnica de cocina: ' : round === 3 ? 'Cultura culinaria: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c, tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          fIdx++;
        }
      } else if (isHealth) {
        // Banco académico especializado para CIENCIAS DE LA SALUD, MEDICINA, ENFERMERÍA Y BIOMÉDICA
        const healthTemplates = [
          {
            q: (t, n) => `En el ejercicio clínico y académico de "${t}" (#${n}), ¿cuál es el objetivo fundamental de la valoración diagnóstica y la anamnesis?`,
            c: (t) => `Establecer el estado integral del paciente y fundamentar la conducta terapéutica en la mejor evidencia científica disponible`,
            d: ['Omitir los antecedentes médicos para acelerar la atención', 'Prescribir tratamientos farmacológicos sin verificar alergias', 'Realizar procedimientos invasivos de manera rutinaria']
          },
          {
            q: (t, n) => `En los principios bioéticos de "${t}" (#${n}), ¿qué postulado exige prioritariamente no infligir daño intencionado a la persona?`,
            c: (t) => `El principio de no maleficencia ('Primum non nocere')`,
            d: ['El utilitarismo selectivo', 'La autonomía condicional del profesional', 'La discrecionalidad sin consentimiento informado']
          },
          {
            q: (t, n) => `En la atención segura y protocolos de bioseguridad en "${t}" (#${n}), ¿cuál es la medida primordial para cortar la cadena de infecciones?`,
            c: (t) => `La higiene estricta de manos según los 5 momentos de la OMS y el uso correcto de barreras de protección personal`,
            d: ['La reutilización inmediata de insumos punzocortantes', 'El lavado de instrumental únicamente con agua fría', 'La desinfección semanal en áreas críticas']
          },
          {
            q: (t, n) => `Al administrar medicamentos o intervenir en "${t}" (#${n}), ¿qué regla estandarizada garantiza la seguridad del paciente?`,
            c: (t) => `La verificación de los 'correctos' (paciente, fármaco, dosis, vía, horario y registro documental)`,
            d: ['La modificación arbitraria de dosis según el tiempo disponible', 'Confiar en la memoria sin consultar la historia clínica', 'Suministrar fármacos sin verificar la identidad del paciente']
          },
          {
            q: (t, n) => `En la fisiología y homeostasis relacionada con "${t}" (#${n}), ¿qué mecanismo mantiene el equilibrio dinámico del medio interno?`,
            c: (t) => `Los circuitos de retroalimentación negativa y la regulación neuroendocrina integrada`,
            d: ['La alteración irreversible del pH plasmático', 'El colapso metabólico sostenido', 'La supresión del transporte activo celular']
          },
          {
            q: (t, n) => `Al evaluar signos de estabilidad hemodinámica en "${t}" (#${n}), ¿cuál de los siguientes conjuntos de parámetros es prioritario?`,
            c: (t) => `Los signos vitales (presión arterial, frecuencia cardíaca, frecuencia respiratoria, saturación y temperatura)`,
            d: ['El peso de la vestimenta externa', 'El color de los accesorios del usuario', 'La hora de asignación de la cita médica']
          },
          {
            q: (t, n) => `En el enfoque preventivo y de salud pública en "${t}" (#${n}), ¿qué nivel de prevención busca evitar la aparición de la enfermedad?`,
            c: (t) => `La prevención primaria (promoción de la salud, vacunación y estilos de vida saludables)`,
            d: ['La rehabilitación física terciaria', 'El tratamiento quirúrgico tardío', 'El cuidado paliativo terminal']
          },
          {
            q: (t, n) => `Al interpretar estudios paraclínicos o de laboratorio en "${t}" (#${n}), ¿qué concepto indica la probabilidad de clasificar correctamente a los individuos enfermos?`,
            c: (t) => `La sensibilidad diagnóstica de la prueba`,
            d: ['El sesgo de confirmación subjetivo', 'El valor predictivo nulo', 'La variabilidad no calibrada']
          }
        ];

        let hIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = healthTemplates[hIdx % healthTemplates.length];
          const round = Math.floor(hIdx / healthTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Enfoque clínico: ' : round === 2 ? 'Fundamento biomédico: ' : round === 3 ? 'Criterio profesional: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          hIdx++;
        }
      } else if (isEngineering) {
        // Banco académico especializado para INGENIERÍAS (Mecánica, Civil, Eléctrica, Industrial, Química, etc.)
        const engTemplates = [
          {
            q: (t, n) => `En el diseño y cálculo técnico en "${t}" (#${n}), ¿cuál es la función primordial del coeficiente o factor de seguridad?`,
            c: (t) => `Garantizar que el sistema estructural o mecánico soporte cargas superiores a las previstas ante incertidumbres reales`,
            d: ['Reducir deliberadamente la resistencia de los materiales a la mitad', 'Aumentar el costo de manufactura sin justificación técnica', 'Eliminar cualquier necesidad de mantenimiento preventivo']
          },
          {
            q: (t, n) => `Al modelar procesos energéticos en "${t}" (#${n}), ¿qué ley fundamental establece que la energía no se crea ni se destruye, solo se transforma?`,
            c: (t) => `La Primera Ley de la Termodinámica (Principio de conservación de la energía)`,
            d: ['La ley de dilatación infinita', 'El postulado de fricción nula', 'La regla de entropía decreciente en sistemas aislados']
          },
          {
            q: (t, n) => `En la optimización de procesos y operaciones de "${t}" (#${n}), ¿qué metodología se enfoca en eliminar desperdicios y maximizar el valor?`,
            c: (t) => `La metodología Lean Manufacturing / Six Sigma y el principio Kaizen de mejora continua`,
            d: ['La acumulación indiscriminada de inventario obsoleto', 'El trabajo sin estandarización de procedimientos', 'La aceptación de tolerancias defectuosas']
          },
          {
            q: (t, n) => `En los sistemas de control y automatización de "${t}" (#${n}), ¿qué elemento compara la variable del proceso con el valor de consigna (setpoint)?`,
            c: (t) => `El controlador de lazo cerrado (e.g. algoritmo PID) mediante retroalimentación`,
            d: ['Un interruptor manual sin sensores', 'Una válvula de alivio bloqueada', 'Un indicador pasivo no conectado']
          },
          {
            q: (t, n) => `Desde la ciencia de materiales en "${t}" (#${n}), ¿qué propiedad describe la capacidad de un material de deformarse plásticamente bajo tracción sin romperse?`,
            c: (t) => `La ductilidad y tenacidad del material`,
            d: ['La fragilidad súbita de rotura', 'La dureza vítrea no maleable', 'La porosidad desordenada']
          },
          {
            q: (t, n) => `En el análisis de fluidos y transferencia de calor de "${t}" (#${n}), ¿qué número adimensional permite predecir si un régimen de flujo es laminar o turbulento?`,
            c: (t) => `El Número de Reynolds (Re)`,
            d: ['El factor de potencia aparente', 'El módulo elástico de cizalladura', 'El índice de refracción estático']
          },
          {
            q: (t, n) => `En la gestión ambiental y sostenibilidad vinculada a "${t}" (#${n}), ¿qué instrumento técnico evalúa de forma previa los impactos sobre el entorno?`,
            c: (t) => `El Estudio de Impacto Ambiental (EIA) y el plan de manejo ambiental`,
            d: ['La auditoría fiscal contable', 'El balance general de activos', 'La prueba de esfuerzo de carga']
          },
          {
            q: (t, n) => `¿Por qué es indispensable el análisis dimensional y la verificación de unidades en los cálculos de "${t}" (#${n})?`,
            c: (t) => `Para asegurar la consistencia física de las ecuaciones y prevenir fallos catastróficos en la escala real`,
            d: ['Porque las unidades no influyen en el resultado real de una obra', 'Para limitar el uso de computadores en la ingeniería', 'Es un requisito meramente tipográfico sin relevancia']
          }
        ];

        let eIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = engTemplates[eIdx % engTemplates.length];
          const round = Math.floor(eIdx / engTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Cálculo y diseño: ' : round === 2 ? 'Fundamento físico: ' : round === 3 ? 'Aplicación industrial: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          eIdx++;
        }
      } else if (isLaw) {
        // Banco académico especializado para CIENCIAS JURÍDICAS, DERECHO Y POLÍTICA
        const lawTemplates = [
          {
            q: (t, n) => `En el ordenamiento jurídico de "${t}" (#${n}), ¿qué principio supremo garantiza que nadie puede ser juzgado sin el cumplimiento de las garantías procesales?`,
            c: (t) => `El principio del debido proceso y el derecho inalienable a la defensa`,
            d: ['La presunción automática de culpabilidad', 'La aplicación retroactiva de normas desfavorables', 'La ausencia de notificación judicial previa']
          },
          {
            q: (t, n) => `En la teoría del delito y dogmática aplicable a "${t}" (#${n}), ¿cuáles son los tres elementos estructurales para configurar una conducta punible?`,
            c: (t) => `La tipicidad, la antijuridicidad y la culpabilidad`,
            d: ['La acusación, la sospecha y la condena sumaria', 'El clamor popular, la notoriedad y la sanción', 'El daño hipotético sin nexo causal']
          },
          {
            q: (t, n) => `En el régimen probatorio de "${t}" (#${n}), ¿sobre quién recae esencialmente la carga de la prueba ('onus probandi')?`,
            c: (t) => `Sobre quien formula la pretensión o acusa la ocurrencia de un hecho jurídico`,
            d: ['Sobre la persona acusada, que debe demostrar su inocencia', 'Sobre los peritos de manera obligatoria', 'Exclusivamente sobre la opinión pública']
          },
          {
            q: (t, n) => `Dentro de la jerarquía normativa aplicable a "${t}" (#${n}), ¿qué postulado establece la primacía de la carta política sobre toda ley o decreto?`,
            c: (t) => `El principio de supremacía constitucional (Pirámide de Kelsen)`,
            d: ['La subordinación constitucional a ordenanzas locales', 'La derogación tácita de los derechos fundamentales', 'La igualdad jerárquica entre resoluciones y la constitución']
          },
          {
            q: (t, n) => `En las obligaciones y contratos de "${t}" (#${n}), ¿qué aforismo consagra que los pactos legalmente celebrados constituyen ley para las partes?`,
            c: (t) => `'Pacta sunt servanda' y el deber de ejecución de buena fe`,
            d: ['La rescisión unilateral caprichosa', 'La nulidad automática de todo acuerdo comercial', 'El enriquecimiento sin causa como regla']
          },
          {
            q: (t, n) => `En la protección de derechos en "${t}" (#${n}), ¿qué mecanismo constitucional ampara de forma expedita los derechos fundamentales vulnerados?`,
            c: (t) => `La acción de tutela o juicio de amparo constitucional`,
            d: ['El juicio de quiebra comercial', 'El recurso de casación mercantil ordinario', 'La demanda ejecutiva de cobro']
          }
        ];

        let lIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = lawTemplates[lIdx % lawTemplates.length];
          const round = Math.floor(lIdx / lawTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Fundamento jurídico: ' : round === 2 ? 'Criterio dogmático: ' : round === 3 ? 'Garantía legal: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          lIdx++;
        }
      } else if (isBusiness) {
        // Banco académico especializado para CIENCIAS ECONÓMICAS, CONTABILIDAD, FINANZAS Y ADMINISTRACIÓN
        const bizTemplates = [
          {
            q: (t, n) => `En la estructura contable bajo estándares NIIF/IFRS de "${t}" (#${n}), ¿cuál es la ecuación fundamental de posición financiera?`,
            c: (t) => `Activo = Pasivo + Patrimonio Neto`,
            d: ['Activo = Ingresos - Gastos operacionales', 'Pasivo = Activo + Utilidad neta', 'Patrimonio = Pasivo total * Inflación']
          },
          {
            q: (t, n) => `En la evaluación financiera de proyectos en "${t}" (#${n}), ¿qué indicador descuenta los flujos de caja proyectados al costo de capital?`,
            c: (t) => `El Valor Presente Neto (VPN) y la Tasa Interna de Retorno (TIR)`,
            d: ['El saldo nominal en caja menor', 'El volumen bruto de ventas sin costos', 'La rotación de inventarios obsoletos']
          },
          {
            q: (t, n) => `En la planeación estratégica y gestión empresarial de "${t}" (#${n}), ¿cuál es el propósito central del análisis DOFA / FODA?`,
            c: (t) => `Evaluar Fortalezas y Debilidades internas frente a Oportunidades y Amenazas externas para trazar ventajas competitivas`,
            d: ['Calcular el pago de impuestos tributarios', 'Auditar los códigos de barras de los productos', 'Liquidar la nómina de salarios']
          },
          {
            q: (t, n) => `En la teoría microeconómica de "${t}" (#${n}), ¿qué situación se alcanza en el punto donde se intersectan las curvas de oferta y demanda?`,
            c: (t) => `El equilibrio de mercado (precio y cantidad de equilibrio con vaciado de mercado)`,
            d: ['Una escasez permanente con inflación descontrolada', 'Un excedente ilimitado no comercializable', 'Un monopolio natural destructivo']
          },
          {
            q: (t, n) => `En el mercadeo contemporáneo de "${t}" (#${n}), ¿qué relación debe guardar el Valor de Vida del Cliente (LTV) respecto al Costo de Adquisición (CAC)?`,
            c: (t) => `El LTV debe ser significativamente mayor al CAC para garantizar rentabilidad y crecimiento sostenible`,
            d: ['El CAC debe ser diez veces superior al LTV', 'Ambos parámetros deben ser nulos', 'Los costos de adquisición no se deben medir']
          },
          {
            q: (t, n) => `En el comercio internacional de "${t}" (#${n}), ¿qué normas internacionales regulan la entrega de mercancías, costos y riesgos entre comprador y vendedor?`,
            c: (t) => `Los términos Incoterms de la Cámara de Comercio Internacional (CCI)`,
            d: ['Los códigos postales universales', 'Las directivas de propiedad intelectual de la OMPI', 'Los estatutos tributarios locales']
          }
        ];

        let bIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = bizTemplates[bIdx % bizTemplates.length];
          const round = Math.floor(bIdx / bizTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Análisis financiero: ' : round === 2 ? 'Enfoque directivo: ' : round === 3 ? 'Criterio económico: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          bIdx++;
        }
      } else if (isSocial) {
        // Banco académico especializado para CIENCIAS SOCIALES, PSICOLOGÍA, FILOSOFÍA, SOCIOLOGÍA Y PEDAGOGÍA
        const socTemplates = [
          {
            q: (t, n) => `En el estudio científico y comportamental de "${t}" (#${n}), ¿qué enfoque metodológico combina datos estadísticos con comprensión cualitativa contextual?`,
            c: (t) => `El enfoque mixto de investigación sociohumanística`,
            d: ['La especulación subjetiva sin marco teórico', 'La adopción acrítica de prejuicios', 'El rechazo de la evidencia contrastable']
          },
          {
            q: (t, n) => `En las teorías del aprendizaje y cognición vinculadas a "${t}" (#${n}), ¿qué concepto de Vygotsky define la brecha entre el desempeño autónomo y el asistido?`,
            c: (t) => `La Zona de Desarrollo Próximo (ZDP) y la mediación pedagógica`,
            d: ['La fijación en la etapa refleja', 'El determinismo conductual rígido', 'La atrofia cognitiva irreversible']
          },
          {
            q: (t, n) => `En la reflexión epistemológica de "${t}" (#${n}), ¿qué disciplina filosófica examina los fundamentos, límites y validez del saber científico?`,
            c: (t) => `La epistemología y la teoría del conocimiento`,
            d: ['La estética renacentista de las artes', 'La cronología numismática antigua', 'La fonética descriptiva']
          },
          {
            q: (t, n) => `Al analizar las estructuras y dinámicas colectivas de "${t}" (#${n}), ¿qué concepto sociológico acuñó Émile Durkheim para los fenómenos coercitivos externos al individuo?`,
            c: (t) => `Los hechos sociales`,
            d: ['Las motivaciones inconscientes individuales', 'Las preferencias aleatorias aisladas', 'Los reflejos biológicos innatos']
          },
          {
            q: (t, n) => `En la evaluación psicométrica y diagnóstica de "${t}" (#${n}), ¿qué cualidad garantiza que un instrumento mida con exactitud lo que pretende medir?`,
            c: (t) => `La validez (de contenido, constructo y criterio) y la confiabilidad estadística`,
            d: ['La longitud excesiva del cuestionario', 'La ambigüedad en los ítems de respuesta', 'La falta de baremación poblacional']
          }
        ];

        let sIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = socTemplates[sIdx % socTemplates.length];
          const round = Math.floor(sIdx / socTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Análisis social: ' : round === 2 ? 'Fundamento teórico: ' : round === 3 ? 'Criterio pedagógico: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          sIdx++;
        }
      } else if (isDesign) {
        // Banco académico especializado para ARQUITECTURA, URBANISMO, DISEÑO Y COMUNICACIÓN
        const desTemplates = [
          {
            q: (t, n) => `En la arquitectura y diseño formal de "${t}" (#${n}), ¿qué tríada clásica de Vitruvio equilibra los requerimientos esenciales de toda obra?`,
            c: (t) => `Firmitas (firmeza estructural), Utilitas (funcionalidad) y Venustas (belleza estética)`,
            d: ['El formalismo ciego sin habitabilidad', 'La edificación sin cálculo ni licencias', 'La estandarización monótona carente de contexto']
          },
          {
            q: (t, n) => `En la composición visual y comunicación gráfica de "${t}" (#${n}), ¿qué principio organiza los elementos según su relevancia para guiar el ojo del espectador?`,
            c: (t) => `La jerarquía visual y la teoría de la Gestalt (proximidad, contraste, escala y alineación)`,
            d: ['La saturación desordenada de estímulos', 'La colocación aleatoria sin retícula', 'El empleo de tipografías ilegibles']
          },
          {
            q: (t, n) => `En el periodismo y redacción informativa de "${t}" (#${n}), ¿qué técnica estructural sitúa los datos cruciales al inicio respondiendo a las preguntas clásicas (5W)?`,
            c: (t) => `La estructura de la pirámide invertida`,
            d: ['La crónica de suspenso en reversa', 'El ensayo subjetivo sin fuentes verificadas', 'La nota publicitaria encubierta']
          }
        ];

        let dIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = desTemplates[dIdx % desTemplates.length];
          const round = Math.floor(dIdx / desTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Enfoque proyectual: ' : round === 2 ? 'Criterio estético: ' : round === 3 ? 'Comunicación visual: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          dIdx++;
        }
      } else {
        // Banco temático adaptativo riguroso para CUALQUIER OTRO TEMA (100% sobre el tema y sin repetición)
        const topicTemplates = [
          {
            q: (t, n) => `En relación directa con "${t}" (#${n}), ¿cuál de los siguientes elementos define con mayor precisión su objetivo o característica central?`,
            c: (t) => `Las propiedades, normas y aplicaciones fundamentales que distinguen a ${t}`,
            d: ['Un factor secundario sin influencia en los resultados reales', 'Una práctica descartada por falta de sustento técnico', 'Un elemento incompatible que anula su propósito']
          },
          {
            q: (t, n) => `Históricamente, ¿qué acontecimiento o transformación (#${n}) marcó un antes y un después en el desarrollo de "${t}"?`,
            c: (t) => `La consolidación de sus métodos clave y el reconocimiento de sus aportes en ${t}`,
            d: ['El aislamiento total de sus practicantes frente a la sociedad', 'La prohibición sistemática de documentar sus avances', 'La ausencia prolongada de cualquier innovación o estudio']
          },
          {
            q: (t, n) => `Al analizar los principios fundamentales de "${t}" (#${n}), ¿qué criterio demuestra un estándar de calidad o dominio superior?`,
            c: (t) => `La capacidad de aplicar de manera coherente y rigurosa los conceptos de ${t}`,
            d: ['La improvisación constante sin respetar ningún criterio previo', 'La desestimación de todas las comprobaciones prácticas', 'La dependencia de factores enteramente aleatorios']
          },
          {
            q: (t, n) => `¿Cuál de las siguientes afirmaciones sobre "${t}" (#${n}) es técnicamente correcta y verificable?`,
            c: (t) => `Opera mediante una estructura definida de reglas, elementos y procedimientos característicos`,
            d: ['Carece por completo de distinciones respecto a cualquier otra temática', 'No admite ningún tipo de análisis, evaluación ni mejora', 'Es una invención reciente sin antecedentes ni bases previas']
          },
          {
            q: (t, n) => `En la práctica contemporánea de "${t}" (#${n}), ¿qué aspecto representa uno de sus mayores desafíos o campos de innovación?`,
            c: (t) => `La integración con nuevas tecnologías y la optimización continua en ${t}`,
            d: ['El abandono general de sus estándares para simplificar procesos', 'La renuncia explícita a la medición de resultados y eficacia', 'La pérdida irreversible de su relevancia en la actualidad']
          },
          {
            q: (t, n) => `¿Qué error común debe evitarse prioritariamente al trabajar o profundizar en "${t}" (#${n})?`,
            c: (t) => `Omitir los fundamentos y las pautas metodológicas que sostienen a ${t}`,
            d: ['Buscar asesoría de especialistas reconocidos en la materia', 'Realizar revisiones periódicas para verificar la calidad', 'Adaptar los métodos a los requerimientos del entorno']
          },
          {
            q: (t, n) => `Desde una perspectiva estructural de "${t}" (#${n}), ¿cuál es la interacción clave entre sus partes?`,
            c: (t) => `La complementariedad funcional orientada a maximizar la eficacia en ${t}`,
            d: ['La fragmentación desordenada de sus elementos', 'La anulación mutua de sus funciones básicas', 'La subordinación a reglas arbitrarias ajenas']
          },
          {
            q: (t, n) => `Al evaluar el impacto y evolución de "${t}" (#${n}), ¿qué evidencia respalda su valor disciplinar?`,
            c: (t) => `Los resultados empíricos contrastables y su aplicación práctica documentada`,
            d: ['La opinión subjetiva no verificada', 'La ausencia de registros históricos', 'El rechazo de estándares internacionales']
          },
          {
            q: (t, n) => `¿Qué principio metodológico asegura la consistencia y reproducibilidad en "${t}" (#${n})?`,
            c: (t) => `El apego a protocolos establecidos y la verificación sistemática`,
            d: ['La variación al azar en cada intento', 'La eliminación de registros de seguimiento', 'La dependencia exclusiva de la intuición']
          },
          {
            q: (t, n) => `En relación con el contexto global de "${t}" (#${n}), ¿cuál es una de sus aplicaciones más relevantes?`,
            c: (t) => `La solución estructurada de problemas concretos en su área de influencia`,
            d: ['El aislamiento absoluto respecto a otras disciplinas', 'La restricción a teorías abstractas sin uso', 'La duplicación ineficiente de procesos obsoletos']
          }
        ];

        let tIdx = 0;
        while (pool.length < count && loopCount < maxLoops) {
          loopCount++;
          if (pool.length % 150 === 0 && onProgress) {
            onProgress(pool.length, count);
            await new Promise(r => setTimeout(r, 0));
          }
          const tpl = topicTemplates[tIdx % topicTemplates.length];
          const round = Math.floor(tIdx / topicTemplates.length);
          const prefix = round === 0 ? '' : round === 1 ? 'Fundamento: ' : round === 2 ? 'Profundización: ' : round === 3 ? 'Análisis crítico: ' : `Pregunta #${qNum} - `;
          const qText = prefix + tpl.q(topic, qNum);
          const key = normKey(qText);
          if (!seenTexts.has(key)) {
            seenTexts.add(key);
            pool.push({
              text: qText,
              opts: [tpl.c(topic), tpl.d[0], tpl.d[1], tpl.d[2]],
              correct: 0,
              isBool: (type === 'boolean')
            });
            qNum++;
          }
          tIdx++;
        }
      }
    }

    // Selección garantizada sin duplicados
    const selected = pool.slice(0, count);

    // Mapear a la estructura de preguntas oficial de MENTIX según el tipo solicitado
    return selected.map((item, qIdx) => {
      let currentType = type;
      if (type === 'mixed') {
        const typesRotation = ['single', 'boolean', 'multi', 'text', 'poll'];
        currentType = typesRotation[qIdx % typesRotation.length];
      }

      if (currentType === 'boolean') {
        if (item.isBool) {
          return this.buildQuestionItem(item.text, ['Verdadero', 'Falso'], item.correct, 'boolean', timeLimit);
        } else {
          return this.buildQuestionItem(
            `En el ámbito de "${topic}": ¿Es verdad que "${item.opts[item.correct]}" es la respuesta a: ${item.text.replace(/^[¿\s]+|[?\s]+$/g, '')}?`,
            ['Verdadero', 'Falso'],
            0,
            'boolean',
            timeLimit
          );
        }
      }

      if (currentType === 'text') {
        const correctText = item.isBool ? (item.correct === 0 ? 'Verdadero' : 'Falso') : item.opts[item.correct];
        return this.buildQuestionItem(item.text, [], correctText, 'text', timeLimit);
      }

      if (currentType === 'poll') {
        const pollOpts = item.isBool 
          ? ['Totalmente de acuerdo', 'De acuerdo', 'En desacuerdo', 'Totalmente en desacuerdo']
          : item.opts;
        return this.buildQuestionItem(
          `📊 Opinión sobre "${topic}": ${item.text.replace(/^[¿\s]+|[?\s]+$/g, '')}`,
          pollOpts,
          null,
          'poll',
          timeLimit,
          0
        );
      }

      if (currentType === 'multi') {
        // Dos opciones correctas y dos incorrectas
        const correctText1 = item.opts[item.correct];
        const correctText2 = `Aspecto comprobado y esencial de ${topic}`;
        const distractor1 = item.opts.find((_, i) => i !== item.correct) || 'Elemento incompatible';
        const distractor2 = 'Criterio descartado por la evidencia histórica';
        const optsList = [correctText1, correctText2, distractor1, distractor2];
        return this.buildQuestionItem(
          `Respecto a "${topic}", selecciona las 2 opciones correctas que corresponden a: ${item.text.replace(/^[¿\s]+|[?\s]+$/g, '')}`,
          optsList,
          [0, 1],
          'multi',
          timeLimit
        );
      }

      // 'single' por defecto
      if (item.isBool) {
        return this.buildQuestionItem(item.text, ['Verdadero', 'Falso'], item.correct, 'boolean', timeLimit);
      }
      const shuffled = this.shuffleOptions(item.opts, item.correct);
      return this.buildQuestionItem(item.text, shuffled.options, shuffled.correctAnswer, 'single', timeLimit);
    });
  },

  importModal() {
    this.openFileImportModal();
  }
};

window.addEventListener('resize', () => {
  if (window.CreatorView) {
    window.CreatorView.autoResizeAllTextareas();
  }
});



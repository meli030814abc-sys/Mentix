/**
 * ============================================================================
 * MENTIX 3D — CENTRO DE DETALLES DEL EXAMEN Y ALEATORIZACIÓN INTELIGENTE
 * Vista 3D a pantalla completa para Administradores y Creadores de Exámenes.
 * ============================================================================
 */
window.ExamDetailsView = {
  activeExam: null,
  draftConfig: null,
  draftAntiCheat: null,
  antiCheatAlerts: [],
  draftMeta: null,
  activeTab: 'config',
  isDirty: false,
  demoSimMode: false,

  canConfigure(exam) {
    if (!exam) return false;
    const u = window.appState?.currentUser;
    const isAdmin = Boolean(u && (['admin', 'administrador'].includes(String(u.role).toLowerCase()) || u.isAdmin === true));
    if (isAdmin) return true;
    const isTeacherOwner = Boolean(window.TeacherView && typeof window.TeacherView.isOwnedByCurrentTeacher === 'function' && window.TeacherView.isOwnedByCurrentTeacher(exam));
    const isRouterOwner = Boolean(window.appRouter && typeof window.appRouter.isChallengeOwner === 'function' && window.appRouter.isChallengeOwner(exam));
    return isTeacherOwner || isRouterOwner;
  },

  open(examId, initialTab = 'config') {
    let exam = (window.appState?.challenges || []).find(c => c && String(c.id).trim() === String(examId).trim());
    if (!exam && typeof DEFAULT_CHALLENGES !== 'undefined') {
      exam = DEFAULT_CHALLENGES.find(c => c && String(c.id).trim() === String(examId).trim());
    }
    if (!exam) {
      this.showToast('⚠️ No se encontró la información del examen.', true);
      return;
    }
    if (!this.canConfigure(exam)) {
      this.showToast('🔒 Solo el administrador o el creador de este examen puede configurarlo.', true);
      return;
    }

    const total = Array.isArray(exam.questions) ? exam.questions.length : 0;
    const defaultPerStudent = total > 0 ? Math.min(10, total) : 1;
    const existingCfg = (exam.randomizationConfig && typeof exam.randomizationConfig === 'object') ? exam.randomizationConfig : {};

    this.activeExam = exam;
    this.activeTab = initialTab || 'config';
    this.isDirty = false;
    this.demoSimMode = false;

    this.draftConfig = {
      enabled: typeof existingCfg.enabled === 'boolean' ? existingCfg.enabled : true,
      questionsPerStudent: Math.max(1, Math.min(parseInt(existingCfg.questionsPerStudent, 10) || defaultPerStudent, Math.max(1, total))),
      shuffleQuestions: typeof existingCfg.shuffleQuestions === 'boolean' ? existingCfg.shuffleQuestions : true,
      shuffleOptions: typeof existingCfg.shuffleOptions === 'boolean' ? existingCfg.shuffleOptions : true,
      mandatoryQuestionIds: Array.isArray(existingCfg.mandatoryQuestionIds) ? [...existingCfg.mandatoryQuestionIds.map(String)] : [],
      distributionEnabled: Boolean(existingCfg.distributionEnabled),
      distributionRules: Array.isArray(existingCfg.distributionRules) ? JSON.parse(JSON.stringify(existingCfg.distributionRules)) : [],
      customTopics: Array.isArray(existingCfg.customTopics) ? [...existingCfg.customTopics] : []
    };

    this.draftAntiCheat = (window.AntiCheatEngine && typeof window.AntiCheatEngine.getConfigForChallenge === 'function')
      ? window.AntiCheatEngine.getConfigForChallenge(exam)
      : {
          enabled: true,
          requireFullscreen: true,
          detectTabSwitch: true,
          blockCopyPaste: true,
          blockDevTools: true,
          autoAnnul: true,
          maxViolations: 1,
          notifyAdmin: true
        };
    this.antiCheatAlerts = [];
    this.loadAntiCheatAlerts();

    this.draftMeta = {
      title: exam.title || '',
      description: exam.description || '',
      categoryName: exam.categoryName || 'General',
      timePerQuestion: typeof exam.timePerQuestion === 'number' ? exam.timePerQuestion : 20
    };

    this.ensureContainers();
    this.render();

    const modal = document.getElementById('teacher-randomize-modal');
    if (modal) {
      modal.style.display = 'flex';
      const isDark = document.body.classList.contains('teacher-theme-dark') ||
                     document.getElementById('view-teacher')?.classList.contains('teacher-theme-dark') ||
                     document.querySelector('.teacher-panel-wrapper')?.classList.contains('teacher-theme-dark') ||
                     !document.body.classList.contains('light-theme');
      modal.classList.toggle('teacher-theme-dark', isDark);
    }
  },

  close() {
    const modal = document.getElementById('teacher-randomize-modal');
    if (modal) modal.style.display = 'none';
  },

  ensureContainers() {
    if (!document.getElementById('teacher-randomize-modal')) {
      const wrap = document.createElement('div');
      wrap.innerHTML = `
        <div id="teacher-randomize-modal" class="t3d-modal-backdrop" style="display: none;">
          <div class="t3d-modal-window is-rand-modal" id="teacher-randomize-modal-content"></div>
        </div>
      `;
      document.body.appendChild(wrap.firstElementChild);
    }
    if (!document.getElementById('teacher-mandatory-modal')) {
      const wrap2 = document.createElement('div');
      wrap2.innerHTML = `
        <div id="teacher-mandatory-modal" class="t3d-modal-backdrop" style="display: none; z-index: 10060;">
          <div class="t3d-modal-window" style="max-width: 700px; width: 92vw; max-height: 86vh; overflow-y: auto;">
            <div class="t3d-modal-header">
              <h3 class="t3d-modal-title">
                <span>📌</span>
                <span>Seleccionar Preguntas Obligatorias</span>
              </h3>
              <button class="t3d-modal-close" onclick="window.ExamDetailsView.closeMandatoryModal()">&times;</button>
            </div>
            <p style="font-size: 0.86rem; color: var(--text-secondary); margin-bottom: 1rem;">
              Marca las preguntas que <strong>siempre</strong> deberán aparecer en el cuestionario de cada estudiante, sin importar la selección aleatoria.
            </p>
            <div id="teacher-mandatory-list" style="display: flex; flex-direction: column; gap: 0.65rem; max-height: 52vh; overflow-y: auto; padding-right: 0.35rem;"></div>
            <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 1.4rem; padding-top: 1rem; border-top: 1px solid rgba(148,163,184,0.2);">
              <button class="t3d-btn t3d-btn-primary" onclick="window.ExamDetailsView.closeMandatoryModal()">
                <span>Confirmar Selección</span>
              </button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(wrap2.firstElementChild);
    }
  },

  switchTab(tab) {
    this.activeTab = tab;
    this.render();
  },

  markDirty() {
    this.isDirty = true;
    const pill = document.getElementById('t3d-examhub-status-pill');
    if (pill) {
      pill.classList.add('is-dirty');
      pill.innerHTML = '<span>●</span><span>Cambios sin guardar</span>';
    }
  },

  showToast(msg, isError = false) {
    const existing = document.getElementById('t3d-examhub-toast');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.id = 't3d-examhub-toast';
    el.className = 't3d-examhub-toast';
    if (isError) {
      el.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
      el.style.boxShadow = '0 5px 0 #991b1b, 0 14px 28px rgba(220,38,38,0.45)';
    }
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3400);
  },

  toggleDemoSimMode() {
    this.demoSimMode = !this.demoSimMode;
    this.render();
  },

  getEffectiveTotal() {
    const realTotal = Array.isArray(this.activeExam?.questions) ? this.activeExam.questions.length : 0;
    return this.demoSimMode ? 20 : realTotal;
  },

  getAttempts() {
    if (!this.activeExam) return [];
    try {
      const raw = localStorage.getItem(`mentix_exam_attempts_${this.activeExam.id}`);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  },

  ico3d(path, cls = 't3d-ex-ico-sm') {
    return `<img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/${path}" class="${cls}" alt="" />`;
  },

  render() {
    const content = document.getElementById('teacher-randomize-modal-content');
    const exam = this.activeExam;
    const cfg = this.draftConfig;
    if (!content || !exam || !cfg) return;

    const realTotal = Array.isArray(exam.questions) ? exam.questions.length : 0;
    const attempts = this.getAttempts();
    const safeTitle = (this.draftMeta?.title || exam.title || 'Examen').replace(/</g, '&lt;');

    content.innerHTML = `
      <!-- BARRA SUPERIOR 3D FIJA -->
      <header class="t3d-examhub-topbar">
        <div class="t3d-examhub-top-left">
          <button type="button" class="t3d-examhub-back-btn" onclick="window.ExamDetailsView.close()">
            <span>←</span>
            <span>Volver</span>
          </button>
          <div class="t3d-rand-brand-crumbs" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            ${this.ico3d('Graduation%20cap/3D/graduation_cap_3d.png', 't3d-ex-ico-sm')}
            <span>Mentix 3D</span>
            <span>›</span>
            <span>Cuestionarios</span>
            <span>›</span>
            <strong>${safeTitle}</strong>
          </div>
          <span id="t3d-examhub-status-pill" class="t3d-examhub-status-pill ${this.isDirty ? 'is-dirty' : ''}">
            <span>${this.isDirty ? '●' : '✓'}</span>
            <span>${this.isDirty ? 'Cambios sin guardar' : 'Guardado'}</span>
          </span>
        </div>

        <div class="t3d-rand-topbar-actions">
          <button type="button" class="t3d-rand-btn-preview" onclick="window.ExamDetailsView.previewExam()" title="Probar cómo lo verá el estudiante con esta configuración">
            ${this.ico3d('Eye/3D/eye_3d.png', 't3d-ex-ico-xs')}
            <span>Vista previa</span>
          </button>
          <button type="button" id="t3d-examhub-save-btn" class="t3d-rand-btn-save" onclick="window.ExamDetailsView.saveAll()">
            ${this.ico3d('Floppy%20disk/3D/floppy_disk_3d.png', 't3d-ex-ico-xs')}
            <span>Guardar cambios</span>
          </button>
        </div>
      </header>

      <!-- CUERPO A PANTALLA COMPLETA: SIDEBAR 3D + ÁREA DE TRABAJO -->
      <div class="t3d-examhub-body">
        <aside class="t3d-examhub-sidebar">
          <button type="button" class="t3d-examhub-nav-btn ${this.activeTab === 'general' ? 'active' : ''}" onclick="window.ExamDetailsView.switchTab('general')">
            ${this.ico3d('Identification%20card/3D/identification_card_3d.png', 't3d-ex-ico-sm')}
            <span>General</span>
          </button>
          <button type="button" class="t3d-examhub-nav-btn ${this.activeTab === 'questions' ? 'active' : ''}" onclick="window.ExamDetailsView.switchTab('questions')">
            ${this.ico3d('Books/3D/books_3d.png', 't3d-ex-ico-sm')}
            <span>Preguntas</span>
            <span class="t3d-examhub-nav-count">${realTotal}</span>
          </button>
          <button type="button" class="t3d-examhub-nav-btn ${this.activeTab === 'config' ? 'active' : ''}" onclick="window.ExamDetailsView.switchTab('config')">
            ${this.ico3d('Game%20die/3D/game_die_3d.png', 't3d-ex-ico-sm')}
            <span>Aleatorización</span>
            <span class="t3d-examhub-nav-count">${cfg.enabled ? 'ON' : 'OFF'}</span>
          </button>
          <button type="button" class="t3d-examhub-nav-btn ${this.activeTab === 'anticheat' ? 'active' : ''}" onclick="window.ExamDetailsView.switchTab('anticheat')">
            ${this.ico3d('Shield/3D/shield_3d.png', 't3d-ex-ico-sm')}
            <span>Antitrampa</span>
            <span class="t3d-examhub-nav-count" style="${this.antiCheatAlerts.length > 0 ? 'background:#ef4444;color:#fff;' : ''}">${this.draftAntiCheat?.enabled !== false ? (this.antiCheatAlerts.length > 0 ? '🚨 ' + this.antiCheatAlerts.length : 'ON') : 'OFF'}</span>
          </button>
          <button type="button" class="t3d-examhub-nav-btn ${this.activeTab === 'publish' ? 'active' : ''}" onclick="window.ExamDetailsView.switchTab('publish')">
            ${this.ico3d('Rocket/3D/rocket_3d.png', 't3d-ex-ico-sm')}
            <span>Publicación</span>
          </button>
          <button type="button" class="t3d-examhub-nav-btn ${this.activeTab === 'results' ? 'active' : ''}" onclick="window.ExamDetailsView.switchTab('results')">
            ${this.ico3d('Bar%20chart/3D/bar_chart_3d.png', 't3d-ex-ico-sm')}
            <span>Resultados</span>
            <span class="t3d-examhub-nav-count">${attempts.length}</span>
          </button>

          <div style="margin-top: auto; padding-top: 1rem; border-top: 2px dashed rgba(148,163,184,0.35);">
            <button type="button" class="t3d-btn t3d-btn-amber" style="width:100%; justify-content:center; font-size:0.86rem;" onclick="window.ExamDetailsView.openInCreator()">
              ${this.ico3d('Pencil/3D/pencil_3d.png', 't3d-ex-ico-xs')}
              <span>Editar Preguntas</span>
            </button>
          </div>
        </aside>

        <main class="t3d-examhub-workspace">
          ${this.activeTab === 'general' ? this.renderGeneralTab() : ''}
          ${this.activeTab === 'questions' ? this.renderQuestionsTab() : ''}
          ${this.activeTab === 'config' ? this.renderConfigTab() : ''}
          ${this.activeTab === 'anticheat' ? this.renderAntiCheatTab() : ''}
          ${this.activeTab === 'publish' ? this.renderPublishTab() : ''}
          ${this.activeTab === 'results' ? this.renderResultsTab(attempts) : ''}
        </main>
      </div>
    `;

    if (this.activeTab === 'config') {
      this.updateSimulationPreview();
    }
  },

  renderGeneralTab() {
    const m = this.draftMeta;
    const exam = this.activeExam;
    const realTotal = Array.isArray(exam.questions) ? exam.questions.length : 0;
    return `
      <div class="t3d-rand-main-card" style="max-width: 820px;">
        <div class="t3d-rand-header-row">
          <div class="t3d-rand-header-ico">🪪</div>
          <div>
            <h2 class="t3d-rand-header-title">Información General del Examen</h2>
            <p class="t3d-rand-header-sub">Edita los datos principales de tu evaluación. Recuerda pulsar "Guardar cambios" arriba para persistir.</p>
          </div>
        </div>

        <div class="t3d-form-group">
          <label class="t3d-form-label">Título del Examen</label>
          <input type="text" class="t3d-form-input" value="${(m.title || '').replace(/"/g, '&quot;')}" oninput="window.ExamDetailsView.onMetaChange('title', this.value)" />
        </div>

        <div class="t3d-form-group">
          <label class="t3d-form-label">Descripción Breve <span style="font-size:0.76rem; font-weight:700; color:#0f766e;">(máx. 2 renglones)</span></label>
          <textarea class="t3d-form-input" rows="2" maxlength="160" style="resize:none; overflow:hidden; line-height:1.45;" onkeydown="if(event.key==='Enter' && (this.value||'').split('\n').length>=2) event.preventDefault();" oninput="var v=this.value.replace(/\r\n?/g,'\n').split('\n').slice(0,2).join('\n').slice(0,160); if(v!==this.value) this.value=v; var cs=window.getComputedStyle(this); var lh=parseFloat(cs.lineHeight)||22; var pv=(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0); var mh=Math.ceil(lh*2+pv+6); while(this.scrollHeight>mh && this.value.length>0){ this.value=this.value.slice(0,-1); } window.ExamDetailsView.onMetaChange('description', this.value)">${(m.description || '').replace(/\r\n?/g, '\n').split('\n').slice(0, 2).join('\n').slice(0, 160).replace(/</g, '&lt;')}</textarea>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div class="t3d-form-group">
            <label class="t3d-form-label">Categoría / Materia</label>
            <input type="text" class="t3d-form-input" value="${(m.categoryName || 'General').replace(/"/g, '&quot;')}" oninput="window.ExamDetailsView.onMetaChange('categoryName', this.value)" />
          </div>
          <div class="t3d-form-group">
            <label class="t3d-form-label">Tiempo por Pregunta (segundos, 0 = sin límite)</label>
            <input type="number" class="t3d-form-input" min="0" max="600" value="${m.timePerQuestion}" oninput="window.ExamDetailsView.onMetaChange('timePerQuestion', parseInt(this.value, 10) || 0)" />
          </div>
        </div>

        <div class="t3d-rand-setting-box" style="margin-top: 0.75rem;">
          <div class="t3d-rand-setting-info">
            <div class="t3d-rand-setting-ico">👨‍🏫</div>
            <div>
              <h4 class="t3d-rand-setting-title">Autor: ${(exam.author || 'Docente').replace(/</g, '&lt;')}</h4>
              <p class="t3d-rand-setting-desc">Banco actual: <strong>${realTotal}</strong> preguntas • Aleatorización: <strong>${this.draftConfig.enabled ? 'Activada' : 'Desactivada'}</strong></p>
            </div>
          </div>
          <button type="button" class="t3d-btn t3d-btn-primary" onclick="window.ExamDetailsView.switchTab('config')">
            <span>⚙️ Ir a Aleatorización</span>
          </button>
        </div>
      </div>
    `;
  },

  renderQuestionsTab() {
    const exam = this.activeExam;
    const questions = Array.isArray(exam.questions) ? exam.questions : [];
    const mandatorySet = new Set((this.draftConfig.mandatoryQuestionIds || []).map(String));

    return `
      <div class="t3d-rand-main-card">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.25rem;">
          <div class="t3d-rand-header-row" style="margin:0;">
            <div class="t3d-rand-header-ico">❓</div>
            <div>
              <h2 class="t3d-rand-header-title">Banco de Preguntas (${questions.length})</h2>
              <p class="t3d-rand-header-sub">Asigna temática, dificultad y marca preguntas obligatorias directamente desde aquí.</p>
            </div>
          </div>
          <button type="button" class="t3d-btn t3d-btn-primary" onclick="window.ExamDetailsView.openInCreator()">
            <span>➕ Agregar / Editar Preguntas</span>
          </button>
        </div>

        ${questions.length === 0 ? `
          <div style="text-align:center; padding:2.5rem; opacity:0.8;">
            <p style="font-size:1rem; font-weight:800;">Este examen aún no tiene preguntas.</p>
            <button type="button" class="t3d-btn t3d-btn-emerald" style="margin-top:0.75rem;" onclick="window.ExamDetailsView.openInCreator()">➕ Crear Preguntas Ahora</button>
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${questions.map((q, idx) => {
              const qKey = String(q.id || idx);
              const isMand = mandatorySet.has(qKey);
              const diff = String(q.difficulty || 'media').toLowerCase();
              const diffCls = diff === 'baja' ? 'is-baja' : (diff === 'alta' ? 'is-alta' : 'is-media');
              const topic = q.topic || q.category || exam.categoryName || 'General';
              const qText = (q.text || q.question || `Pregunta #${idx + 1}`).replace(/</g, '&lt;');
              return `
                <div class="t3d-rand-setting-box" style="flex-wrap:wrap; align-items:center;">
                  <div style="flex:1; min-width:240px;">
                    <div style="font-weight:900; font-size:0.9rem; margin-bottom:0.2rem;">
                      <span class="t3d-sim-chip t3d-sim-chip-bank" style="margin-right:0.4rem;">${idx + 1}</span>
                      ${qText.slice(0, 130)}${qText.length > 130 ? '...' : ''}
                    </div>
                    <div style="font-size:0.76rem; color:#64748b;">
                      ${Array.isArray(q.options) ? `${q.options.length} opciones` : 'Pregunta abierta'}
                    </div>
                  </div>
                  <div style="display:flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
                    <input
                      type="text"
                      class="t3d-rand-input-sm"
                      style="width:140px;"
                      value="${String(topic).replace(/"/g, '&quot;')}"
                      placeholder="Temática"
                      title="Temática de la pregunta"
                      oninput="window.ExamDetailsView.onQuestionMetaChange(${idx}, 'topic', this.value)"
                    />
                    <select class="t3d-rand-select-diff ${diffCls}" title="Nivel de dificultad" onchange="window.ExamDetailsView.onQuestionMetaChange(${idx}, 'difficulty', this.value)">
                      <option value="baja" ${diff === 'baja' ? 'selected' : ''}>Baja</option>
                      <option value="media" ${diff === 'media' ? 'selected' : ''}>Media</option>
                      <option value="alta" ${diff === 'alta' ? 'selected' : ''}>Alta</option>
                    </select>
                    <button
                      type="button"
                      class="t3d-rand-btn-select-pill"
                      style="${isMand ? 'background:#fef3c7; border-color:#f59e0b; color:#b45309;' : ''}"
                      onclick="window.ExamDetailsView.toggleMandatoryDirect('${qKey.replace(/'/g, "\\'")}')"
                      title="Marcar o desmarcar como pregunta obligatoria"
                    >
                      <span>${isMand ? '📌 Obligatoria' : '📌 Opcional'}</span>
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderConfigTab() {
    const exam = this.activeExam;
    const cfg = this.draftConfig;
    const realTotal = Array.isArray(exam.questions) ? exam.questions.length : 0;
    const effTotal = this.getEffectiveTotal();
    const effPerStudent = this.demoSimMode
      ? Math.min(10, Math.max(1, cfg.questionsPerStudent === 1 && realTotal <= 1 ? 10 : cfg.questionsPerStudent))
      : Math.max(1, Math.min(cfg.questionsPerStudent, Math.max(1, realTotal)));
    const mandatoryCount = (cfg.mandatoryQuestionIds || []).length;
    const existingTopics = Array.from(new Set((exam.questions || []).map(q => q.topic || q.category || exam.categoryName || 'General').filter(Boolean)));
    if (existingTopics.length === 0) existingTopics.push('General');

    return `
      <div class="t3d-rand-layout">
        <!-- COLUMNA IZQUIERDA: CONFIGURACIÓN DEL DOCENTE -->
        <div class="t3d-rand-main-card">
          <div class="t3d-rand-header-row">
            <div class="t3d-rand-header-ico">${this.ico3d('Game%20die/3D/game_die_3d.png', 't3d-ex-ico-md')}</div>
            <div>
              <h2 class="t3d-rand-header-title">Aleatorización inteligente de preguntas y respuestas</h2>
              <p class="t3d-rand-header-sub">Activa o desactiva cada regla y observa al instante cómo se comporta el motor 3D en la vista previa derecha.</p>
            </div>
          </div>

          ${realTotal < 2 ? `
            <div class="t3d-rand-demo-banner">
              <div style="font-weight:900; font-size:0.9rem; color:#92400e;">
                💡 Este examen tiene actualmente <strong>${realTotal}</strong> pregunta en su banco.
              </div>
              <div style="font-size:0.82rem; color:#78350f; line-height:1.4;">
                Para que cada estudiante reciba combinaciones distintas, agrega al menos 2 o más preguntas al banco. Mientras tanto, puedes activar el <strong>Simulador de demostración (20 preguntas)</strong> para ver en vivo cómo funciona cada botón.
              </div>
              <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
                <button type="button" class="t3d-btn t3d-btn-primary" style="padding:0.45rem 0.9rem; font-size:0.82rem;" onclick="window.ExamDetailsView.openInCreator()">
                  <span>➕ Agregar preguntas a este examen</span>
                </button>
                <button type="button" class="t3d-btn t3d-btn-amber" style="padding:0.45rem 0.9rem; font-size:0.82rem;" onclick="window.ExamDetailsView.toggleDemoSimMode()">
                  <span>${this.demoSimMode ? '🔙 Volver a mi banco real (' + realTotal + ')' : '🧪 Probar simulador con 20 preguntas'}</span>
                </button>
              </div>
            </div>
          ` : ''}

          <!-- 1. Selección aleatoria de preguntas -->
          <div class="t3d-rand-setting-box ${cfg.enabled ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Game%20die/3D/game_die_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Selección aleatoria de preguntas
                  <span class="t3d-func-pill ${cfg.enabled ? 'on' : 'off'}">${cfg.enabled ? 'Activado' : 'Desactivado'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">
                  ${cfg.enabled
                    ? 'Activo: cada estudiante recibe un subconjunto único elegido al azar del banco.'
                    : 'Desactivado: todos los estudiantes responderán todas las preguntas del banco.'}
                </p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${cfg.enabled ? 'checked' : ''} onchange="window.ExamDetailsView.onConfigChange('enabled', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>

          <!-- 2. Banco disponible vs Preguntas por estudiante -->
          <div class="t3d-rand-stats-row">
            <div class="t3d-rand-stat-card">
              <div class="t3d-rand-stat-ico">${this.ico3d('Books/3D/books_3d.png', 't3d-ex-ico-sm')}</div>
              <div class="t3d-rand-stat-content">
                <div class="t3d-rand-stat-label">Preguntas disponibles ${this.demoSimMode ? '(Demo)' : ''}</div>
                <div class="t3d-rand-stat-num">${effTotal}</div>
                <div class="t3d-rand-stat-hint">Total en el banco del examen.</div>
              </div>
            </div>
            <div class="t3d-rand-stat-card ${cfg.enabled ? '' : 'is-disabled'}">
              <div class="t3d-rand-stat-ico">${this.ico3d('Clipboard/3D/clipboard_3d.png', 't3d-ex-ico-sm')}</div>
              <div class="t3d-rand-stat-content">
                <div class="t3d-rand-stat-label">Preguntas por estudiante <span style="color:#ef4444;">*</span></div>
                <input
                  type="number"
                  id="t3d-rand-input-count"
                  class="t3d-rand-stat-input"
                  value="${effPerStudent}"
                  min="1"
                  max="${Math.max(1, effTotal)}"
                  ${cfg.enabled ? '' : 'disabled'}
                  oninput="window.ExamDetailsView.onConfigChange('questionsPerStudent', parseInt(this.value, 10) || 1)"
                />
                <div class="t3d-rand-stat-hint">
                  ${cfg.enabled
                    ? `Cada estudiante responderá <strong>${effPerStudent}</strong> de ${effTotal} preguntas.`
                    : `Modo completo: se muestran todas (${effTotal}).`}
                </div>
              </div>
            </div>
          </div>

          <!-- 3. Orden aleatorio de preguntas -->
          <div class="t3d-rand-setting-box ${cfg.shuffleQuestions ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Shuffle%20tracks%20button/3D/shuffle_tracks_button_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Orden aleatorio de preguntas
                  <span class="t3d-func-pill ${cfg.shuffleQuestions ? 'on' : 'off'}">${cfg.shuffleQuestions ? 'Activado' : 'Orden fijo'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">
                  ${cfg.shuffleQuestions
                    ? 'Mezcla la secuencia de preguntas para que ningún estudiante tenga el mismo orden.'
                    : 'Mantiene el orden secuencial original (1, 2, 3...) de las preguntas elegidas.'}
                </p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${cfg.shuffleQuestions ? 'checked' : ''} onchange="window.ExamDetailsView.onConfigChange('shuffleQuestions', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>

          <!-- 4. Orden aleatorio de opciones de respuesta -->
          <div class="t3d-rand-setting-box ${cfg.shuffleOptions ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Input%20latin%20letters/3D/input_latin_letters_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Orden aleatorio de opciones de respuesta
                  <span class="t3d-func-pill ${cfg.shuffleOptions ? 'on' : 'off'}">${cfg.shuffleOptions ? 'Activado' : 'Orden fijo'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">
                  ${cfg.shuffleOptions
                    ? 'Reordena (A, B, C, D) por estudiante conservando la calificación automática correcta.'
                    : 'Las opciones A, B, C, D aparecen siempre en el mismo orden en que fueron creadas.'}
                </p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${cfg.shuffleOptions ? 'checked' : ''} onchange="window.ExamDetailsView.onConfigChange('shuffleOptions', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>

          <!-- 5. Preguntas obligatorias -->
          <div class="t3d-rand-setting-box">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Pushpin/3D/pushpin_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Preguntas obligatorias
                  <span class="t3d-func-pill ${mandatoryCount > 0 ? 'on' : 'off'}">${mandatoryCount} fijas</span>
                </h4>
                <p class="t3d-rand-setting-desc">Aparecen siempre en todos los cuestionarios (se resaltan con borde dorado en la simulación).</p>
              </div>
            </div>
            <button type="button" class="t3d-rand-btn-select-pill" onclick="window.ExamDetailsView.openMandatoryModal()">
              <span>Seleccionar (${mandatoryCount})</span>
              <span>›</span>
            </button>
          </div>

          <!-- 6. Distribución por temática y dificultad (opcional) -->
          <div class="t3d-rand-setting-box" style="flex-direction: column; align-items: stretch;">
            <div style="display:flex; align-items:center; justify-content:space-between; width:100%; gap:1rem;">
              <div class="t3d-rand-setting-info">
                <div class="t3d-rand-setting-ico">${this.ico3d('Control%20knobs/3D/control_knobs_3d.png', 't3d-ex-ico-sm')}</div>
                <div>
                  <h4 class="t3d-rand-setting-title">
                    Distribución por temática y dificultad (opcional)
                    <span class="t3d-func-pill ${cfg.distributionEnabled ? 'on' : 'off'}">${cfg.distributionEnabled ? 'Activado' : 'Desactivado'}</span>
                  </h4>
                  <p class="t3d-rand-setting-desc">Define cuántas preguntas incluir por cada tema y nivel (Baja, Media, Alta).</p>
                </div>
              </div>
              <label class="t3d-ios-switch">
                <input type="checkbox" ${cfg.distributionEnabled ? 'checked' : ''} onchange="window.ExamDetailsView.onConfigChange('distributionEnabled', this.checked)">
                <span class="t3d-ios-slider"></span>
              </label>
            </div>

            ${cfg.distributionEnabled ? `
              <!-- Barra rápida 3D para crear nuevas temáticas personalizadas -->
              <div style="display:flex; align-items:center; gap:0.55rem; margin-top:0.85rem; flex-wrap:wrap;">
                <input
                  type="text"
                  id="t3d-new-topic-input"
                  class="t3d-rand-input-sm"
                  style="flex:1; min-width:190px; padding:0.5rem 0.75rem; border-radius:12px;"
                  placeholder="Escribe una nueva temática (ej: Historia, Álgebra, Ética)..."
                  onkeydown="if(event.key==='Enter'){ event.preventDefault(); window.ExamDetailsView.createCustomTopicFromBar(); }"
                />
                <button
                  type="button"
                  class="t3d-btn-details-badge"
                  style="padding:0.48rem 0.95rem; font-size:0.8rem;"
                  onclick="window.ExamDetailsView.createCustomTopicFromBar()"
                >
                  <span>➕ Crear temática</span>
                </button>
              </div>

              <div class="t3d-rand-dist-table-wrap">
                <table class="t3d-rand-dist-table">
                  <thead>
                    <tr>
                      <th style="width: 44%;">Temática</th>
                      <th style="width: 26%;">Dificultad</th>
                      <th style="width: 18%;">Cantidad</th>
                      <th style="width: 12%;"></th>
                    </tr>
                  </thead>
                  <tbody>
                    ${this.renderDistributionRows(cfg.distributionRules, existingTopics)}
                  </tbody>
                </table>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
                <button type="button" class="t3d-rand-btn-add-rule" onclick="window.ExamDetailsView.addDistributionRule()">
                  <span>+</span>
                  <span>Agregar regla</span>
                </button>
                <span style="font-size:0.78rem; font-weight:800; color:#64748b;">
                  Total en reglas: <strong>${(cfg.distributionRules || []).reduce((acc, r) => acc + (parseInt(r.count, 10) || 0), 0)}</strong> / ${effPerStudent} preguntas
                </span>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- COLUMNA DERECHA: EXPLICACIÓN + VISTA PREVIA INTERACTIVA + BENEFICIOS -->
        <div class="t3d-rand-right-col">
          <div class="t3d-rand-card-how">
            <h3 class="t3d-rand-card-how-title">
              ${this.ico3d('Direct%20hit/3D/direct_hit_3d.png', 't3d-ex-ico-sm')}
              <span>¿Cómo funciona?</span>
            </h3>
            <p class="t3d-rand-card-how-p">
              ${cfg.enabled
                ? `Con un banco de <strong>${effTotal}</strong> preguntas y una evaluación de <strong>${effPerStudent}</strong> preguntas, cada estudiante recibirá una selección aleatoria de <strong>${effPerStudent}</strong> preguntas${cfg.shuffleQuestions ? ' en orden distinto' : ' en orden secuencial'}${cfg.shuffleOptions ? ' y con opciones (A, B, C, D) reordenadas' : ' y con opciones en orden fijo'}.`
                : `La selección aleatoria está desactivada. Todos los estudiantes responderán las <strong>${effTotal}</strong> preguntas del banco${cfg.shuffleQuestions ? ' en orden aleatorio' : ' en orden original'}.`}
            </p>
          </div>

          <div class="t3d-rand-card-preview">
            <div class="t3d-rand-card-prev-title">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                ${this.ico3d('Eye/3D/eye_3d.png', 't3d-ex-ico-sm')}
                <span>Vista previa en vivo</span>
              </div>
              <button type="button" class="t3d-btn-details-badge" style="padding:0.28rem 0.75rem; font-size:0.76rem;" onclick="window.ExamDetailsView.updateSimulationPreview()">
                <span>🔄 Simular ahora</span>
              </button>
            </div>

            <div class="t3d-rand-prev-box">
              <div class="t3d-rand-prev-box-label">
                ${this.ico3d('Books/3D/books_3d.png', 't3d-ex-ico-xs')}
                <span>Banco de preguntas (${effTotal}${this.demoSimMode ? ' — Modo Demo' : ''})</span>
              </div>
              <div class="t3d-sim-chips-container" id="t3d-sim-bank-chips"></div>
            </div>

            <div class="t3d-rand-arrow-down">↓</div>

            <div class="t3d-rand-engine-box">
              <div class="t3d-rand-engine-title">
                ${this.ico3d('Game%20die/3D/game_die_3d.png', 't3d-ex-ico-sm')}
                <span>Motor 3D de aleatorización</span>
              </div>
              <div class="t3d-rand-engine-desc">
                ${cfg.enabled ? `Elige ${effPerStudent} preguntas` : `Usa todas (${effTotal})`} •
                ${cfg.shuffleQuestions ? 'Preguntas mezcladas' : 'Orden fijo'} •
                ${cfg.shuffleOptions ? 'Opciones A-D mezcladas' : 'Opciones fijas'}
              </div>
            </div>

            <div class="t3d-rand-arrow-down">↓</div>

            <div class="t3d-rand-student-row s1">
              <div class="t3d-rand-student-header">${this.ico3d('Student/Default/3D/student_3d_default.png', 't3d-ex-ico-xs')}<span>Estudiante 1</span></div>
              <div class="t3d-sim-chips-container" id="t3d-sim-student1-chips"></div>
              <div class="t3d-opt-preview-row" id="t3d-sim-student1-opts"></div>
            </div>

            <div class="t3d-rand-student-row s2">
              <div class="t3d-rand-student-header">${this.ico3d('Student/Default/3D/student_3d_default.png', 't3d-ex-ico-xs')}<span>Estudiante 2</span></div>
              <div class="t3d-sim-chips-container" id="t3d-sim-student2-chips"></div>
              <div class="t3d-opt-preview-row" id="t3d-sim-student2-opts"></div>
            </div>

            <div class="t3d-rand-student-row s3">
              <div class="t3d-rand-student-header">${this.ico3d('Student/Default/3D/student_3d_default.png', 't3d-ex-ico-xs')}<span>Estudiante 3</span></div>
              <div class="t3d-sim-chips-container" id="t3d-sim-student3-chips"></div>
              <div class="t3d-opt-preview-row" id="t3d-sim-student3-opts"></div>
            </div>
          </div>

          <div class="t3d-rand-card-benefits">
            <h3 class="t3d-rand-card-ben-title">
              ${this.ico3d('Check%20mark%20button/3D/check_mark_button_3d.png', 't3d-ex-ico-sm')}
              <span>Beneficios activos</span>
            </h3>
            <ul class="t3d-rand-ben-list">
              <li><span>✓</span> Evaluaciones individualizadas por estudiante.</li>
              <li><span>✓</span> Reduce la copia entre estudiantes.</li>
              <li><span>✓</span> Calificación automática exacta aunque cambie el orden.</li>
              <li><span>✓</span> Conserva el mismo cuestionario si el alumno recarga la página.</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  },

  renderPublishTab() {
    const exam = this.activeExam;
    return `
      <div class="t3d-rand-main-card" style="max-width: 820px;">
        <div class="t3d-rand-header-row">
          <div class="t3d-rand-header-ico">🚀</div>
          <div>
            <h2 class="t3d-rand-header-title">Publicación y Lanzamiento en Vivo</h2>
            <p class="t3d-rand-header-sub">Aplica este examen directamente con la configuración de aleatorización que acabas de definir.</p>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
          <div class="t3d-rand-setting-box" style="flex-direction:column; align-items:flex-start;">
            <h4 class="t3d-rand-setting-title">▶️ Probar como Estudiante</h4>
            <p class="t3d-rand-setting-desc">Ejecuta el cuestionario tal cual lo verá un alumno con el motor aleatorio.</p>
            <button type="button" class="t3d-btn t3d-btn-primary" style="width:100%; justify-content:center; margin-top:0.5rem;" onclick="window.ExamDetailsView.previewExam()">
              <span>Probar ahora</span>
            </button>
          </div>

          <div class="t3d-rand-setting-box" style="flex-direction:column; align-items:flex-start;">
            <h4 class="t3d-rand-setting-title">📺 Proyectar en Pantalla</h4>
            <p class="t3d-rand-setting-desc">Crea una sala en vivo estilo Kahoot proyectada en el salón.</p>
            <button type="button" class="t3d-btn t3d-btn-emerald" style="width:100%; justify-content:center; margin-top:0.5rem;" onclick="window.ExamDetailsView.launchRoom('presented')">
              <span>Lanzar Proyectado</span>
            </button>
          </div>

          <div class="t3d-rand-setting-box" style="flex-direction:column; align-items:flex-start;">
            <h4 class="t3d-rand-setting-title">📱 Examen en Móviles</h4>
            <p class="t3d-rand-setting-desc">Cada estudiante responde a su propio ritmo con su cuestionario único.</p>
            <button type="button" class="t3d-btn t3d-btn-cyan" style="width:100%; justify-content:center; margin-top:0.5rem;" onclick="window.ExamDetailsView.launchRoom('normal')">
              <span>Lanzar Individual</span>
            </button>
          </div>
        </div>
      </div>
    `;
  },

  renderResultsTab(attempts) {
    return `
      <div class="t3d-rand-main-card">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-bottom:1.25rem;">
          <div class="t3d-rand-header-row" style="margin:0;">
            <div class="t3d-rand-header-ico">📊</div>
            <div>
              <h2 class="t3d-rand-header-title">Resultados y Trazabilidad de Intentos (${attempts.length})</h2>
              <p class="t3d-rand-header-sub">Consulta el cuestionario exacto y el orden de preguntas que recibió cada estudiante.</p>
            </div>
          </div>
          ${attempts.length > 0 ? `
            <button type="button" class="t3d-rand-btn-preview" onclick="window.ExamDetailsView.clearAttempts()">
              <span>🗑️ Limpiar historial local</span>
            </button>
          ` : ''}
        </div>

        ${attempts.length === 0 ? `
          <div style="text-align:center; padding:2.5rem; color:#64748b;">
            <div style="font-size:2.2rem; margin-bottom:0.5rem;">🧾</div>
            <div style="font-weight:850; font-size:0.95rem;">Aún no hay intentos registrados para este examen.</div>
            <p style="font-size:0.84rem; margin-top:0.35rem;">Cuando un estudiante presente la evaluación (o uses "Vista previa"), aquí aparecerá el registro exacto de sus preguntas.</p>
          </div>
        ` : `
          <div class="t3d-rand-dist-table-wrap">
            <table class="t3d-rand-dist-table">
              <thead>
                <tr>
                  <th>Estudiante</th>
                  <th>Sala / PIN</th>
                  <th>Fecha y Hora</th>
                  <th>Preguntas asignadas (en orden exacto)</th>
                </tr>
              </thead>
              <tbody>
                ${attempts.slice().reverse().map(a => `
                  <tr>
                    <td><strong>👤 ${(a.studentName || 'Estudiante').replace(/</g, '&lt;')}</strong></td>
                    <td><code>${a.pin || 'SOLO'}</code></td>
                    <td>${a.timestamp ? new Date(a.timestamp).toLocaleString() : '—'}</td>
                    <td>
                      <div class="t3d-sim-chips-container">
                        ${(a.questionNumbers || []).map(n => `<span class="t3d-sim-chip t3d-sim-chip-s1">#${n}</span>`).join('')}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  },

  normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  },

  questionMatchesTopic(q, topic) {
    const t = this.normalizeText(topic);
    if (!t || t === 'general') return true;
    const qTopic = this.normalizeText(q.topic || q.category || '');
    if (qTopic && (qTopic === t || qTopic.includes(t) || t.includes(qTopic))) return true;
    const qBody = this.normalizeText(
      [
        q.text,
        q.question,
        q.context,
        q.explanation,
        ...(Array.isArray(q.options) ? q.options.map(o => (typeof o === 'string' ? o : (o?.text || ''))) : [])
      ].filter(Boolean).join(' ')
    );
    return qBody.includes(t);
  },

  getMatchingQuestionNumbersForRule(rule) {
    const questions = Array.isArray(this.activeExam?.questions) ? this.activeExam.questions : [];
    const targetDiff = this.normalizeText(rule?.difficulty || '');
    const exact = [];
    const byTopic = [];
    questions.forEach((q, idx) => {
      if (!this.questionMatchesTopic(q, rule?.topic)) return;
      byTopic.push(idx + 1);
      const qDiff = this.normalizeText(q.difficulty || 'media');
      if (!targetDiff || qDiff === targetDiff) exact.push(idx + 1);
    });
    return { exact, byTopic };
  },

  syncRuleToMatchingQuestions(topic, difficulty) {
    const questions = Array.isArray(this.activeExam?.questions) ? this.activeExam.questions : [];
    const t = this.normalizeText(topic);
    if (!t || t === 'general') return 0;
    let updated = 0;
    questions.forEach(q => {
      if (this.questionMatchesTopic(q, topic)) {
        q.topic = topic;
        if (difficulty) q.difficulty = String(difficulty).toLowerCase();
        updated++;
      }
    });
    return updated;
  },

  renderDistributionRows(rules, existingTopics) {
    if (!Array.isArray(rules) || rules.length === 0) {
      return `
        <tr>
          <td colspan="4" style="text-align:center; padding:1rem; color:#94a3b8; font-size:0.82rem;">
            Pulsa "+ Agregar regla" o crea una nueva temática arriba para definir la distribución.
          </td>
        </tr>
      `;
    }
    const customTopics = Array.isArray(this.draftConfig?.customTopics) ? this.draftConfig.customTopics : [];
    return rules.map((r, idx) => {
      const diff = String(r.difficulty || 'media').toLowerCase();
      const diffCls = diff === 'baja' ? 'is-baja' : (diff === 'alta' ? 'is-alta' : 'is-media');
      const topicOptions = Array.from(new Set([r.topic, ...customTopics, ...existingTopics, 'Programación', 'Bases de Datos', 'Redes', 'General'].filter(Boolean)));
      const isEditingNew = this.creatingTopicRowIdx === idx;
      const matchInfo = this.getMatchingQuestionNumbersForRule(r);
      const matchedList = matchInfo.exact.length > 0 ? matchInfo.exact : matchInfo.byTopic;
      const matchBadge = matchedList.length > 0
        ? `<div style="font-size:0.72rem; font-weight:800; color:#15803d; margin-top:0.28rem;">✅ ${matchedList.length} preg. conectada${matchedList.length > 1 ? 's' : ''} (#${matchedList.slice(0, 6).join(', #')}${matchedList.length > 6 ? '...' : ''})</div>`
        : `<div style="font-size:0.72rem; font-weight:800; color:#d97706; margin-top:0.28rem;">⚠️ 0 preg. tratan de "${String(r.topic || '').replace(/</g, '&lt;')}" aún</div>`;
      return `
        <tr>
          <td>
            ${isEditingNew ? `
              <div style="display:flex; align-items:center; gap:0.3rem;">
                <input
                  type="text"
                  id="t3d-inline-topic-input-${idx}"
                  class="t3d-rand-input-sm"
                  placeholder="Nombre de la temática..."
                  autofocus
                  onkeydown="if(event.key==='Enter'){ event.preventDefault(); window.ExamDetailsView.confirmInlineTopic(${idx}); } else if(event.key==='Escape'){ window.ExamDetailsView.cancelInlineTopic(); }"
                />
                <button type="button" class="t3d-btn-details-badge" style="padding:0.28rem 0.5rem; font-size:0.75rem;" title="Guardar temática" onclick="window.ExamDetailsView.confirmInlineTopic(${idx})">✓</button>
                <button type="button" class="t3d-rand-btn-del-rule" title="Cancelar" onclick="window.ExamDetailsView.cancelInlineTopic()">✕</button>
              </div>
            ` : `
              <select class="t3d-rand-input-sm" onchange="window.ExamDetailsView.onRuleChange(${idx}, 'topic', this.value)">
                ${topicOptions.map(t => `<option value="${String(t).replace(/"/g, '&quot;')}" ${t === r.topic ? 'selected' : ''}>${t}</option>`).join('')}
                <option value="__CREATE_NEW__">➕ Crear nueva temática...</option>
              </select>
              ${matchBadge}
            `}
          </td>
          <td>
            <select class="t3d-rand-select-diff ${diffCls}" onchange="window.ExamDetailsView.onRuleChange(${idx}, 'difficulty', this.value)">
              <option value="baja" ${diff === 'baja' ? 'selected' : ''}>Baja</option>
              <option value="media" ${diff === 'media' ? 'selected' : ''}>Media</option>
              <option value="alta" ${diff === 'alta' ? 'selected' : ''}>Alta</option>
            </select>
          </td>
          <td>
            <input type="number" class="t3d-rand-input-sm" min="1" max="100" value="${parseInt(r.count, 10) || 1}" onchange="window.ExamDetailsView.onRuleChange(${idx}, 'count', parseInt(this.value, 10) || 1)" />
          </td>
          <td style="text-align:center;">
            <button type="button" class="t3d-rand-btn-del-rule" title="Eliminar regla" onclick="window.ExamDetailsView.removeDistributionRule(${idx})">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  },

  onMetaChange(field, value) {
    if (!this.draftMeta) return;
    this.draftMeta[field] = value;
    this.markDirty();
  },

  onQuestionMetaChange(qIdx, field, value) {
    if (!this.activeExam?.questions?.[qIdx]) return;
    this.activeExam.questions[qIdx][field] = value;
    this.markDirty();
    if (field === 'difficulty') this.render();
  },

  toggleMandatoryDirect(qKey) {
    const set = new Set((this.draftConfig.mandatoryQuestionIds || []).map(String));
    if (set.has(String(qKey))) set.delete(String(qKey));
    else set.add(String(qKey));
    this.draftConfig.mandatoryQuestionIds = Array.from(set);
    this.markDirty();
    this.render();
  },

  onConfigChange(field, value) {
    if (!this.draftConfig) return;
    const effTotal = this.getEffectiveTotal();
    if (field === 'questionsPerStudent') {
      let n = parseInt(value, 10) || 1;
      if (n < 1) n = 1;
      if (effTotal > 0 && n > effTotal) n = effTotal;
      this.draftConfig.questionsPerStudent = n;
    } else {
      this.draftConfig[field] = value;
      if (field === 'distributionEnabled' && value && (!this.draftConfig.distributionRules || this.draftConfig.distributionRules.length === 0)) {
        this.draftConfig.distributionRules = [{ topic: this.activeExam?.categoryName || 'General', difficulty: 'media', count: 2 }];
      }
    }
    this.markDirty();
    this.render();
  },

  addDistributionRule() {
    if (!this.draftConfig) return;
    if (!Array.isArray(this.draftConfig.distributionRules)) this.draftConfig.distributionRules = [];
    const topics = ['Programación', 'Bases de Datos', 'Redes', this.activeExam?.categoryName || 'General'];
    const diffs = ['media', 'alta', 'baja'];
    const i = this.draftConfig.distributionRules.length;
    this.draftConfig.distributionRules.push({
      topic: topics[i % topics.length],
      difficulty: diffs[i % diffs.length],
      count: 2
    });
    this.markDirty();
    this.render();
  },

  removeDistributionRule(idx) {
    if (!Array.isArray(this.draftConfig?.distributionRules)) return;
    this.draftConfig.distributionRules.splice(idx, 1);
    this.markDirty();
    this.render();
  },

  onRuleChange(idx, field, value) {
    if (!this.draftConfig?.distributionRules?.[idx]) return;
    if (field === 'topic' && value === '__CREATE_NEW__') {
      this.creatingTopicRowIdx = idx;
      this.render();
      setTimeout(() => {
        const inp = document.getElementById(`t3d-inline-topic-input-${idx}`);
        if (inp) inp.focus();
      }, 30);
      return;
    }
    this.draftConfig.distributionRules[idx][field] = value;
    const rule = this.draftConfig.distributionRules[idx];
    if (field === 'difficulty' || field === 'topic') {
      const linked = this.syncRuleToMatchingQuestions(rule.topic, rule.difficulty);
      if (linked > 0 && field === 'difficulty') {
        this.showToast(`🔗 Dificultad "${rule.difficulty}" aplicada a ${linked} pregunta${linked > 1 ? 's' : ''} de "${rule.topic}".`);
      }
    }
    this.markDirty();
    this.render();
  },

  createCustomTopicFromBar() {
    const inp = document.getElementById('t3d-new-topic-input');
    const name = (inp?.value || '').trim();
    if (!name) {
      this.showToast('⚠️ Escribe el nombre de la nueva temática.', true);
      if (inp) inp.focus();
      return;
    }
    if (!Array.isArray(this.draftConfig.customTopics)) this.draftConfig.customTopics = [];
    if (!this.draftConfig.customTopics.some(t => t.toLowerCase() === name.toLowerCase())) {
      this.draftConfig.customTopics.unshift(name);
    }
    if (!Array.isArray(this.draftConfig.distributionRules)) this.draftConfig.distributionRules = [];
    const linked = this.syncRuleToMatchingQuestions(name, 'media');
    this.draftConfig.distributionRules.push({
      topic: name,
      difficulty: 'media',
      count: Math.max(1, linked || 2)
    });
    this.markDirty();
    this.render();
    this.showToast(linked > 0
      ? `✅ Temática "${name}" creada y conectada a ${linked} pregunta${linked > 1 ? 's' : ''}.`
      : `✅ Temática "${name}" creada y agregada.`);
  },

  confirmInlineTopic(idx) {
    const inp = document.getElementById(`t3d-inline-topic-input-${idx}`);
    const name = (inp?.value || '').trim();
    if (!name) {
      this.showToast('⚠️ Escribe un nombre para la temática.', true);
      if (inp) inp.focus();
      return;
    }
    if (!Array.isArray(this.draftConfig.customTopics)) this.draftConfig.customTopics = [];
    if (!this.draftConfig.customTopics.some(t => t.toLowerCase() === name.toLowerCase())) {
      this.draftConfig.customTopics.unshift(name);
    }
    let linked = 0;
    if (this.draftConfig.distributionRules?.[idx]) {
      this.draftConfig.distributionRules[idx].topic = name;
      linked = this.syncRuleToMatchingQuestions(name, this.draftConfig.distributionRules[idx].difficulty);
    }
    this.creatingTopicRowIdx = null;
    this.markDirty();
    this.render();
    this.showToast(linked > 0
      ? `✅ Temática "${name}" conectada a ${linked} pregunta${linked > 1 ? 's' : ''}.`
      : `✅ Temática "${name}" creada.`);
  },

  cancelInlineTopic() {
    this.creatingTopicRowIdx = null;
    this.render();
  },

  openMandatoryModal() {
    const exam = this.activeExam;
    const cfg = this.draftConfig;
    const modal = document.getElementById('teacher-mandatory-modal');
    const list = document.getElementById('teacher-mandatory-list');
    if (!exam || !cfg || !modal || !list) return;

    const questions = Array.isArray(exam.questions) ? exam.questions : [];
    const selectedSet = new Set((cfg.mandatoryQuestionIds || []).map(String));

    if (questions.length === 0) {
      list.innerHTML = `<p style="text-align:center; color:#94a3b8; padding:1.5rem;">Este examen aún no tiene preguntas en su banco.</p>`;
    } else {
      list.innerHTML = questions.map((q, idx) => {
        const qKey = String(q.id || idx);
        const checked = selectedSet.has(qKey);
        const text = (q.text || q.question || `Pregunta #${idx + 1}`).replace(/</g, '&lt;');
        return `
          <label style="display:flex; align-items:flex-start; gap:0.75rem; padding:0.75rem 0.9rem; border-radius:12px; border:1.5px solid ${checked ? '#7c3aed' : 'rgba(148,163,184,0.3)'}; background:${checked ? 'rgba(124,58,237,0.08)' : 'transparent'}; cursor:pointer;">
            <input type="checkbox" ${checked ? 'checked' : ''} style="margin-top:0.2rem; width:18px; height:18px; accent-color:#7c3aed;" onchange="window.ExamDetailsView.toggleMandatoryInPicker('${qKey.replace(/'/g, "\\'")}', this.checked)" />
            <div style="flex:1;">
              <div style="font-weight:850; font-size:0.86rem;">Pregunta #${idx + 1}</div>
              <div style="font-size:0.82rem; opacity:0.85; line-height:1.35;">${text.slice(0, 150)}${text.length > 150 ? '...' : ''}</div>
            </div>
          </label>
        `;
      }).join('');
    }

    const isDark = document.getElementById('teacher-randomize-modal')?.classList.contains('teacher-theme-dark');
    modal.classList.toggle('teacher-theme-dark', Boolean(isDark));
    modal.style.display = 'flex';
  },

  toggleMandatoryInPicker(qKey, checked) {
    const set = new Set((this.draftConfig.mandatoryQuestionIds || []).map(String));
    if (checked) set.add(String(qKey));
    else set.delete(String(qKey));
    this.draftConfig.mandatoryQuestionIds = Array.from(set);
    this.markDirty();
  },

  closeMandatoryModal() {
    const modal = document.getElementById('teacher-mandatory-modal');
    if (modal) modal.style.display = 'none';
    this.render();
  },

  cryptoRand() {
    try {
      if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
        const b = new Uint32Array(1);
        window.crypto.getRandomValues(b);
        return b[0] / 4294967296;
      }
    } catch (e) {}
    return Math.random();
  },

  strongMix(arr, avoidSame = true) {
    const out = [...arr];
    const n = out.length;
    if (n <= 1) return out;
    const orig = out.join(',');
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(this.cryptoRand() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
    }
    if (avoidSame && out.join(',') === orig) {
      const shift = 1 + Math.floor(this.cryptoRand() * (n - 1));
      return out.map((_, i) => out[(i + shift) % n]);
    }
    return out;
  },

  simulateStudent(total, target, mandatoryNums, cfg, previousOrders) {
    if (total <= 0) return [];
    let best = [];
    let bestScore = Infinity;

    for (let t = 0; t < 24; t++) {
      const picked = [];
      const seen = new Set();
      mandatoryNums.forEach(num => {
        if (num >= 1 && num <= total && !seen.has(num) && picked.length < target) {
          seen.add(num);
          picked.push(num);
        }
      });

      // Respetar reglas de distribución por temática y dificultad conectadas a las preguntas reales
      if (!this.demoSimMode && cfg.enabled && cfg.distributionEnabled && Array.isArray(cfg.distributionRules)) {
        cfg.distributionRules.forEach(rule => {
          if (!rule || !rule.count) return;
          const needed = parseInt(rule.count, 10) || 0;
          const m = this.getMatchingQuestionNumbersForRule(rule);
          const candidates = [
            ...this.strongMix(m.exact.filter(n => !seen.has(n)), false),
            ...this.strongMix(m.byTopic.filter(n => !seen.has(n) && !m.exact.includes(n)), false)
          ];
          candidates.slice(0, needed).forEach(num => {
            if (num >= 1 && num <= total && !seen.has(num) && picked.length < target) {
              seen.add(num);
              picked.push(num);
            }
          });
        });
      }
      const pool = [];
      for (let i = 1; i <= total; i++) {
        if (!seen.has(i)) pool.push(i);
      }
      const mixedPool = cfg.enabled ? this.strongMix(pool, false) : pool;
      for (let i = 0; i < mixedPool.length && picked.length < target; i++) {
        picked.push(mixedPool[i]);
      }

      const finalOrder = cfg.shuffleQuestions
        ? this.strongMix(picked, true)
        : [...picked].sort((a, b) => a - b);

      // Evaluar dispersión respecto a estudiantes previos (mínimas coincidencias posicionales)
      let score = 0;
      const sig = finalOrder.join(',');
      if (cfg.shuffleQuestions && finalOrder.length > 1) {
        finalOrder.forEach((num, idx) => {
          if (num === idx + 1) score += 2;
        });
      }
      previousOrders.forEach(prev => {
        if (prev.join(',') === sig) score += 100;
        const prevSet = new Set(prev);
        finalOrder.forEach((num, idx) => {
          if (prev[idx] === num) score += 8;
          else if (prevSet.has(num)) score += 1;
        });
      });

      if (score < bestScore) {
        bestScore = score;
        best = finalOrder;
        if (score === 0) break;
      }
    }

    previousOrders.push(best);
    return best;
  },

  renderOptionPreviewHtml(shuffleOptions, usedOptSigs) {
    const baseOpts = [
      { id: 0, label: 'Resp. 1 ✓', correct: true },
      { id: 1, label: 'Resp. 2', correct: false },
      { id: 2, label: 'Resp. 3', correct: false },
      { id: 3, label: 'Resp. 4', correct: false }
    ];
    let arr = [...baseOpts];
    if (shuffleOptions) {
      for (let attempt = 0; attempt < 16; attempt++) {
        const cand = this.strongMix(baseOpts, true);
        const sig = cand.map(x => x.id).join(',');
        arr = cand;
        if (!usedOptSigs || !usedOptSigs.has(sig)) {
          if (usedOptSigs) usedOptSigs.add(sig);
          break;
        }
      }
    }
    const letters = ['A', 'B', 'C', 'D'];
    return `<span style="opacity:0.75; margin-right:0.2rem;">Opciones:</span>` + arr.map((o, i) => `
      <span class="t3d-opt-mini-pill ${o.correct ? 'is-correct' : ''}">${letters[i]}) ${o.label}</span>
    `).join('');
  },

  updateSimulationPreview() {
    const cfg = this.draftConfig;
    const exam = this.activeExam;
    if (!cfg || !exam) return;

    const realTotal = Array.isArray(exam.questions) ? exam.questions.length : 0;
    const total = this.getEffectiveTotal();
    const target = cfg.enabled
      ? (this.demoSimMode
          ? Math.min(10, Math.max(1, cfg.questionsPerStudent === 1 && realTotal <= 1 ? 10 : cfg.questionsPerStudent))
          : Math.max(1, Math.min(cfg.questionsPerStudent, Math.max(1, total))))
      : total;

    const bankEl = document.getElementById('t3d-sim-bank-chips');
    const s1El = document.getElementById('t3d-sim-student1-chips');
    const s2El = document.getElementById('t3d-sim-student2-chips');
    const s3El = document.getElementById('t3d-sim-student3-chips');
    const o1El = document.getElementById('t3d-sim-student1-opts');
    const o2El = document.getElementById('t3d-sim-student2-opts');
    const o3El = document.getElementById('t3d-sim-student3-opts');
    if (!bankEl || !s1El || !s2El || !s3El) return;

    if (total === 0) {
      bankEl.innerHTML = `<span style="font-size:0.78rem; color:#94a3b8;">Agrega preguntas al examen o activa el Modo Demo para simular.</span>`;
      s1El.innerHTML = s2El.innerHTML = s3El.innerHTML = `<span style="font-size:0.75rem; opacity:0.65;">Sin preguntas</span>`;
      if (o1El) o1El.innerHTML = o2El.innerHTML = o3El.innerHTML = '';
      return;
    }

    // Identificar números (1-based) de preguntas obligatorias
    const mandatoryIds = new Set((cfg.mandatoryQuestionIds || []).map(String));
    const mandatoryNums = [];
    (exam.questions || []).forEach((q, idx) => {
      if (mandatoryIds.has(String(q.id || idx))) mandatoryNums.push(idx + 1);
    });
    const mandSet = new Set(mandatoryNums);

    let bankHtml = '';
    if (total <= 12) {
      for (let i = 1; i <= total; i++) {
        bankHtml += `<span class="t3d-sim-chip t3d-sim-chip-bank ${mandSet.has(i) ? 'is-mandatory' : ''}" title="${mandSet.has(i) ? 'Obligatoria' : 'Pregunta #' + i}">${i}</span>`;
      }
    } else {
      for (let i = 1; i <= 5; i++) bankHtml += `<span class="t3d-sim-chip t3d-sim-chip-bank ${mandSet.has(i) ? 'is-mandatory' : ''}">${i}</span>`;
      bankHtml += `<span style="font-weight:900; color:#94a3b8; padding:0 4px;">...</span>`;
      for (let i = total - 4; i <= total; i++) bankHtml += `<span class="t3d-sim-chip t3d-sim-chip-bank ${mandSet.has(i) ? 'is-mandatory' : ''}">${i}</span>`;
    }
    bankEl.innerHTML = bankHtml;

    const prevOrders = [];
    const r1 = this.simulateStudent(total, target, mandatoryNums, cfg, prevOrders);
    const r2 = this.simulateStudent(total, target, mandatoryNums, cfg, prevOrders);
    const r3 = this.simulateStudent(total, target, mandatoryNums, cfg, prevOrders);

    const mkChips = (arr, cls) => arr.map(n => `<span class="t3d-sim-chip ${cls} ${mandSet.has(n) ? 'is-mandatory' : ''}" title="${mandSet.has(n) ? '📌 Pregunta Obligatoria #' + n : 'Pregunta #' + n}">${n}</span>`).join('');
    s1El.innerHTML = mkChips(r1, 't3d-sim-chip-s1');
    s2El.innerHTML = mkChips(r2, 't3d-sim-chip-s2');
    s3El.innerHTML = mkChips(r3, 't3d-sim-chip-s3');

    const usedOptSigs = new Set();
    if (o1El) o1El.innerHTML = this.renderOptionPreviewHtml(cfg.shuffleOptions, usedOptSigs);
    if (o2El) o2El.innerHTML = this.renderOptionPreviewHtml(cfg.shuffleOptions, usedOptSigs);
    if (o3El) o3El.innerHTML = this.renderOptionPreviewHtml(cfg.shuffleOptions, usedOptSigs);
  },

  async saveAll() {
    const exam = this.activeExam;
    const cfg = this.draftConfig;
    const meta = this.draftMeta;
    if (!exam || !cfg) return;

    const realTotal = Array.isArray(exam.questions) ? exam.questions.length : 0;
    if (cfg.enabled && realTotal > 0) {
      if (cfg.questionsPerStudent > realTotal) {
        cfg.questionsPerStudent = realTotal;
      }
      if ((cfg.mandatoryQuestionIds || []).length > cfg.questionsPerStudent) {
        this.showToast(`⚠️ Tienes ${cfg.mandatoryQuestionIds.length} obligatorias pero el límite es ${cfg.questionsPerStudent}.`, true);
        return;
      }
    }

    const saveBtn = document.getElementById('t3d-examhub-save-btn');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span>⏳</span><span>Guardando...</span>';
    }

    // Aplicar cambios de metadatos y configuración
    if (meta) {
      if (meta.title && meta.title.trim()) exam.title = meta.title.trim();
      exam.description = meta.description || '';
      exam.categoryName = meta.categoryName || 'General';
      exam.timePerQuestion = typeof meta.timePerQuestion === 'number' ? meta.timePerQuestion : 20;
    }
    exam.randomizationConfig = JSON.parse(JSON.stringify(cfg));
    if (this.draftAntiCheat) {
      exam.antiCheatConfig = JSON.parse(JSON.stringify(this.draftAntiCheat));
    }
    exam.updatedAt = new Date().toISOString();

    if (window.appState && Array.isArray(window.appState.challenges)) {
      const idx = window.appState.challenges.findIndex(c => c && String(c.id).trim() === String(exam.id).trim());
      if (idx !== -1) {
        window.appState.challenges[idx] = { ...window.appState.challenges[idx], ...exam };
      }
    }

    // Limpiar caché de intentos solo previos para reflejar la nueva configuración
    try {
      Object.keys(sessionStorage).forEach(k => {
        if (k.startsWith(`mentix_rand_attempt_${exam.id}_`)) sessionStorage.removeItem(k);
      });
    } catch (e) {}

    if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);

    let cloudOk = false;
    if (window.supabaseService && typeof window.supabaseService.saveChallengeToSupabase === 'function') {
      try {
        cloudOk = await window.supabaseService.saveChallengeToSupabase(exam);
      } catch (e) {}
    }
    try {
      const apiBase = window.appRouter && typeof window.appRouter.getApiBase === 'function' ? window.appRouter.getApiBase() : '';
      const res = await fetch(`${apiBase}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenge: exam })
      });
      cloudOk = res.ok;
    } catch (e) {
      console.warn('Error sincronizando examen en la nube:', e);
    }

    this.isDirty = false;
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<span>💾</span><span>Guardar cambios</span>';
    }
    this.render();
    if (window.appRouter?.currentView === 'teacher' && window.TeacherView?.render) window.TeacherView.render(true);
    if (window.appRouter?.currentView === 'admin' && window.AdminView?.render) window.AdminView.render();

    this.showToast(cloudOk ? '✅ ¡Cambios guardados en la nube y localmente!' : '✅ ¡Cambios guardados localmente!');
  },

  previewExam() {
    if (!this.activeExam) return;
    if (!Array.isArray(this.activeExam.questions) || this.activeExam.questions.length === 0) {
      this.showToast('⚠️ Agrega al menos 1 pregunta antes de abrir la vista previa.', true);
      return;
    }
    this.activeExam.randomizationConfig = JSON.parse(JSON.stringify(this.draftConfig));
    if (this.draftAntiCheat) {
      this.activeExam.antiCheatConfig = JSON.parse(JSON.stringify(this.draftAntiCheat));
    }
    try {
      Object.keys(sessionStorage).forEach(k => {
        if (k.startsWith(`mentix_rand_attempt_${this.activeExam.id}_SOLO`)) sessionStorage.removeItem(k);
      });
    } catch (e) {}
    const id = this.activeExam.id;
    this.close();
    if (window.appRouter && typeof window.appRouter.startSinglePlayer === 'function') {
      window.appRouter.startSinglePlayer(id);
    }
  },

  launchRoom(mode) {
    if (!this.activeExam) return;
    this.activeExam.randomizationConfig = JSON.parse(JSON.stringify(this.draftConfig));
    if (this.draftAntiCheat) {
      this.activeExam.antiCheatConfig = JSON.parse(JSON.stringify(this.draftAntiCheat));
    }
    const id = this.activeExam.id;
    this.close();
    if (window.appRouter && typeof window.appRouter.hostRoom === 'function') {
      window.appRouter.hostRoom(id, mode || 'presented');
    }
  },

  openInCreator() {
    if (!this.activeExam) return;
    const id = this.activeExam.id;
    this.close();
    if (window.appRouter && typeof window.appRouter.editChallenge === 'function') {
      window.appRouter.editChallenge(id);
    }
  },

  clearAttempts() {
    if (!this.activeExam) return;
    try {
      localStorage.removeItem(`mentix_exam_attempts_${this.activeExam.id}`);
    } catch (e) {}
    this.render();
    this.showToast('🗑️ Historial local limpiado.');
  },

  async loadAntiCheatAlerts() {
    if (!this.activeExam || !window.AntiCheatEngine) return;
    try {
      const list = await window.AntiCheatEngine.fetchAlerts(this.activeExam.id);
      this.antiCheatAlerts = Array.isArray(list) ? list : [];
      if (this.activeTab === 'anticheat') this.render();
    } catch (e) {}
  },

  async clearAntiCheatAlerts() {
    if (!this.activeExam || !window.AntiCheatEngine) return;
    await window.AntiCheatEngine.clearAlerts(this.activeExam.id);
    this.antiCheatAlerts = [];
    this.render();
    this.showToast('🗑️ Alertas antitrampa limpiadas.');
  },

  onAntiCheatChange(field, value) {
    if (!this.draftAntiCheat) return;
    if (field === 'maxViolations') {
      const n = Math.max(1, Math.min(999, parseInt(value, 10) || 1));
      this.draftAntiCheat.maxViolations = n;
      this.draftAntiCheat.unlimitedViolations = false;
    } else if (field === 'unlimitedViolations') {
      this.draftAntiCheat.unlimitedViolations = Boolean(value);
      if (this.draftAntiCheat.unlimitedViolations) {
        this.draftAntiCheat.maxViolations = 0;
      } else if (!this.draftAntiCheat.maxViolations || this.draftAntiCheat.maxViolations < 1) {
        this.draftAntiCheat.maxViolations = 3;
      }
    } else {
      this.draftAntiCheat[field] = Boolean(value);
    }
    // Aplicar de inmediato en memoria para que si desactivas un botón ya quede puesto al hacer el examen
    if (this.activeExam) {
      this.activeExam.antiCheatConfig = JSON.parse(JSON.stringify(this.draftAntiCheat));
      if (window.appState && Array.isArray(window.appState.challenges)) {
        const idx = window.appState.challenges.findIndex(c => c && String(c.id).trim() === String(this.activeExam.id).trim());
        if (idx !== -1) window.appState.challenges[idx].antiCheatConfig = this.activeExam.antiCheatConfig;
      }
      if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
    }
    this.markDirty();
    this.render();
  },

  renderAntiCheatTab() {
    const ac = this.draftAntiCheat || (window.AntiCheatEngine ? window.AntiCheatEngine.getDefaultConfig() : {});
    const alerts = Array.isArray(this.antiCheatAlerts) ? this.antiCheatAlerts : [];

    return `
      <div class="t3d-rand-layout">
        <!-- COLUMNA IZQUIERDA: CONFIGURACIÓN ANTITRAMPA 3D -->
        <div class="t3d-rand-main-card">
          <div class="t3d-rand-header-row">
            <div class="t3d-rand-header-ico">${this.ico3d('Shield/3D/shield_3d.png', 't3d-ex-ico-md')}</div>
            <div>
              <h2 class="t3d-rand-header-title">Sistema Antitrampa e Integridad Académica</h2>
              <p class="t3d-rand-header-sub">Activo por defecto en todos los exámenes. Agranda la pantalla, detecta cambios de pestaña, avisa al Admin y anula automáticamente.</p>
            </div>
          </div>

          <!-- 1. Activar Escudo Antitrampa -->
          <div class="t3d-rand-setting-box ${ac.enabled ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Shield/3D/shield_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Escudo Antitrampa Activo
                  <span class="t3d-func-pill ${ac.enabled ? 'on' : 'off'}">${ac.enabled ? 'Protegido' : 'Desactivado'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">Activa la protección integral de seguridad en este examen.</p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${ac.enabled ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('enabled', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>

          <!-- 2. Pantalla completa obligatoria -->
          <div class="t3d-rand-setting-box ${ac.requireFullscreen ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Desktop%20computer/3D/desktop_computer_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Pantalla completa obligatoria
                  <span class="t3d-func-pill ${ac.requireFullscreen ? 'on' : 'off'}">${ac.requireFullscreen ? 'Activado' : 'Opcional'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">Agranda automáticamente el examen a pantalla completa y detecta si el estudiante presiona ESC o sale.</p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${ac.requireFullscreen ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('requireFullscreen', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>

          <!-- 3. Detectar cambio de pestaña o ventana -->
          <div class="t3d-rand-setting-box ${ac.detectTabSwitch ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Warning/3D/warning_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Detectar cambio de pestaña / ventana
                  <span class="t3d-func-pill ${ac.detectTabSwitch ? 'on' : 'off'}">${ac.detectTabSwitch ? 'Vigilancia 100%' : 'Apagado'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">Detecta al instante si el estudiante abre otra pestaña, busca en Google o cambia de aplicación (Alt+Tab).</p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${ac.detectTabSwitch ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('detectTabSwitch', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>

          <!-- 4. Anulación automática y tolerancia -->
          <div class="t3d-rand-setting-box" style="flex-direction:column; align-items:stretch;">
            <div style="display:flex; align-items:center; justify-content:space-between; width:100%; gap:1rem;">
              <div class="t3d-rand-setting-info">
                <div class="t3d-rand-setting-ico">${this.ico3d('Prohibited/3D/prohibited_3d.png', 't3d-ex-ico-sm')}</div>
                <div>
                  <h4 class="t3d-rand-setting-title">
                    Anulación automática del examen
                    <span class="t3d-func-pill ${ac.autoAnnul ? 'on' : 'off'}">${ac.autoAnnul ? 'Anula automáticamente' : 'Solo alerta'}</span>
                  </h4>
                  <p class="t3d-rand-setting-desc">Bloquea y anula el intento del estudiante en cuanto supera el límite de faltas.</p>
                </div>
              </div>
              <label class="t3d-ios-switch">
                <input type="checkbox" ${ac.autoAnnul ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('autoAnnul', this.checked)">
                <span class="t3d-ios-slider"></span>
              </label>
            </div>
            ${ac.autoAnnul ? `
              <div style="margin-top:0.85rem; padding-top:0.8rem; border-top:1.5px dashed rgba(148,163,184,0.35); display:flex; flex-direction:column; gap:0.7rem;">
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.65rem;">
                  <span style="font-size:0.85rem; font-weight:850;">¿Cuántas trampas permites antes de anular?</span>
                  <div style="display:flex; align-items:center; gap:0.5rem;">
                    <input
                      type="number"
                      min="1"
                      max="999"
                      class="t3d-rand-input-sm"
                      style="width:92px; text-align:center; font-size:0.95rem; font-weight:900;"
                      value="${ac.unlimitedViolations ? '' : (ac.maxViolations || 3)}"
                      placeholder="∞"
                      ${ac.unlimitedViolations ? 'disabled' : ''}
                      onchange="window.ExamDetailsView.onAntiCheatChange('maxViolations', this.value)"
                    />
                    <span style="font-size:0.8rem; font-weight:800; opacity:0.8;">${ac.unlimitedViolations ? 'Ilimitado (solo contar)' : 'trampas'}</span>
                  </div>
                </div>
                <div style="display:flex; gap:0.4rem; flex-wrap:wrap; align-items:center;">
                  <span style="font-size:0.75rem; font-weight:800; color:#64748b; margin-right:0.2rem;">Rápido:</span>
                  ${[1, 3, 5, 10].map(num => `
                    <button type="button" class="t3d-rand-btn-select-pill" style="padding:0.25rem 0.65rem; font-size:0.76rem; ${!ac.unlimitedViolations && ac.maxViolations === num ? 'background:#7c3aed; color:#fff; border-color:#7c3aed;' : ''}" onclick="window.ExamDetailsView.onAntiCheatChange('maxViolations', ${num})">${num}</button>
                  `).join('')}
                  <button type="button" class="t3d-rand-btn-select-pill" style="padding:0.25rem 0.7rem; font-size:0.76rem; ${ac.unlimitedViolations ? 'background:#0ea5e9; color:#fff; border-color:#0ea5e9;' : ''}" onclick="window.ExamDetailsView.onAntiCheatChange('unlimitedViolations', ${!ac.unlimitedViolations})">♾️ Ilimitado (solo contar)</button>
                </div>
                <div style="font-size:0.76rem; color:#64748b; line-height:1.35;">
                  ${ac.unlimitedViolations
                    ? '♾️ Modo contador ilimitado: nunca se anula el examen, pero cada trampa se suma y aparece en tu tabla en vivo.'
                    : `🚫 Se irán contando las faltas (1/${ac.maxViolations || 3}, 2/${ac.maxViolations || 3}...) y al llegar a <strong>${ac.maxViolations || 3}</strong> se anula el examen. El estudiante podrá <strong>salir</strong> o <strong>quedar como espectador</strong>.`}
                </div>
              </div>
            ` : ''}
          </div>

          <!-- 5. Bloquear copiar, pegar y clic derecho + Contar como trampa -->
          <div class="t3d-rand-setting-box" style="flex-direction:column; align-items:stretch;">
            <div style="display:flex; align-items:center; justify-content:space-between; width:100%; gap:1rem;">
              <div class="t3d-rand-setting-info">
                <div class="t3d-rand-setting-ico">${this.ico3d('Locked/3D/locked_3d.png', 't3d-ex-ico-sm')}</div>
                <div>
                  <h4 class="t3d-rand-setting-title">
                    Bloquear copiar, pegar y clic derecho
                    <span class="t3d-func-pill ${ac.blockCopyPaste ? 'on' : 'off'}">${ac.blockCopyPaste ? 'Bloqueado' : 'Permitido'}</span>
                  </h4>
                  <p class="t3d-rand-setting-desc">Impide copiar enunciados (Ctrl+C/V/X/P), seleccionar texto o abrir clic derecho.</p>
                </div>
              </div>
              <label class="t3d-ios-switch">
                <input type="checkbox" ${ac.blockCopyPaste ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('blockCopyPaste', this.checked)">
                <span class="t3d-ios-slider"></span>
              </label>
            </div>
            ${ac.blockCopyPaste ? `
              <div style="margin-top:0.75rem; padding-top:0.7rem; border-top:1px dashed rgba(148,163,184,0.35); display:flex; align-items:center; justify-content:space-between; gap:0.75rem;">
                <div>
                  <div style="font-weight:850; font-size:0.84rem;">📊 Contar clic derecho / copiar como trampa</div>
                  <div style="font-size:0.76rem; color:#64748b;">Cada clic derecho o Ctrl+C/V suma +1 al contador de trampas y avisa al profesor.</div>
                </div>
                <label class="t3d-ios-switch">
                  <input type="checkbox" ${ac.countCopyAsCheat !== false ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('countCopyAsCheat', this.checked)">
                  <span class="t3d-ios-slider"></span>
                </label>
              </div>
            ` : ''}
          </div>

          <!-- 6. Bloquear DevTools / F12 -->
          <div class="t3d-rand-setting-box ${ac.blockDevTools ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Wrench/3D/wrench_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Bloquear consola y código fuente (F12)
                  <span class="t3d-func-pill ${ac.blockDevTools ? 'on' : 'off'}">${ac.blockDevTools ? 'Bloqueado' : 'Permitido'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">Detecta intentos de abrir DevTools (F12, Ctrl+Shift+I/J) o inspeccionar la página.</p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${ac.blockDevTools ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('blockDevTools', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>

          <!-- 7. Notificar al Admin y Docente -->
          <div class="t3d-rand-setting-box ${ac.notifyAdmin ? '' : 'is-off'}">
            <div class="t3d-rand-setting-info">
              <div class="t3d-rand-setting-ico">${this.ico3d('Bell/3D/bell_3d.png', 't3d-ex-ico-sm')}</div>
              <div>
                <h4 class="t3d-rand-setting-title">
                  Avisar al Admin y Docente en tiempo real
                  <span class="t3d-func-pill ${ac.notifyAdmin ? 'on' : 'off'}">${ac.notifyAdmin ? 'Activo' : 'Silenciado'}</span>
                </h4>
                <p class="t3d-rand-setting-desc">Envía cada infracción y anulación al registro en la nube para revisión inmediata.</p>
              </div>
            </div>
            <label class="t3d-ios-switch">
              <input type="checkbox" ${ac.notifyAdmin ? 'checked' : ''} onchange="window.ExamDetailsView.onAntiCheatChange('notifyAdmin', this.checked)">
              <span class="t3d-ios-slider"></span>
            </label>
          </div>
        </div>

        <!-- COLUMNA DERECHA: TABLA DE TRAMPAS POR ESTUDIANTE + HISTORIAL EN VIVO -->
        <div class="t3d-rand-right-col">
          <div class="t3d-rand-card-preview">
            <div class="t3d-rand-card-prev-title">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                ${this.ico3d('Police%20car%20light/3D/police_car_light_3d.png', 't3d-ex-ico-sm')}
                <span>Tabla de Trampas (${alerts.length})</span>
              </div>
              <div style="display:flex; gap:0.4rem;">
                <button type="button" class="t3d-btn-details-badge" style="padding:0.24rem 0.65rem; font-size:0.74rem;" onclick="window.ExamDetailsView.loadAntiCheatAlerts()">🔄 Actualizar</button>
                ${alerts.length > 0 ? `<button type="button" class="t3d-rand-btn-del-rule" title="Limpiar alertas" onclick="window.ExamDetailsView.clearAntiCheatAlerts()">🗑️</button>` : ''}
              </div>
            </div>

            ${alerts.length === 0 ? `
              <div style="text-align:center; padding:2rem 1rem; color:#64748b;">
                <div style="font-size:2rem; margin-bottom:0.4rem;">✅</div>
                <div style="font-weight:850; font-size:0.9rem;">Sin infracciones registradas</div>
                <p style="font-size:0.8rem; margin-top:0.3rem;">Cada clic derecho, intento de copiar o cambio de pestaña se sumará aquí automáticamente por estudiante.</p>
              </div>
            ` : `
              <!-- Tabla Resumen por Estudiante (solo Profesor / Admin) -->
              <div class="t3d-rand-dist-table-wrap" style="margin-bottom:0.95rem;">
                <table class="t3d-rand-dist-table">
                  <thead>
                    <tr>
                      <th>Estudiante</th>
                      <th style="text-align:center;">Trampas</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${(() => {
                      const bySt = new Map();
                      alerts.forEach(a => {
                        const k = String(a.studentName || 'Estudiante').trim().toLowerCase();
                        const prev = bySt.get(k) || { name: a.studentName || 'Estudiante', count: 0, annulled: false, spectator: false, lastReason: '' };
                        prev.count = Math.max(prev.count, Number(a.violationsCount) || 0) || (prev.count + 1);
                        if (a.action === 'ANNULLED') prev.annulled = true;
                        if (a.action === 'SPECTATOR') prev.spectator = true;
                        if (!prev.lastReason && a.reason) prev.lastReason = a.reason;
                        bySt.set(k, prev);
                      });
                      return Array.from(bySt.values()).sort((a, b) => b.count - a.count).map(st => `
                        <tr>
                          <td>
                            <strong>👤 ${String(st.name).replace(/</g, '&lt;')}</strong>
                            <div style="font-size:0.7rem; color:#64748b;">${String(st.lastReason || '').slice(0, 42).replace(/</g, '&lt;')}</div>
                          </td>
                          <td style="text-align:center;">
                            <span style="padding:0.18rem 0.6rem; border-radius:999px; font-weight:950; font-size:0.78rem; background:${st.annulled ? '#fee2e2' : '#fef3c7'}; color:${st.annulled ? '#dc2626' : '#b45309'};">
                              🚨 ${st.count} ${st.count === 1 ? 'vez' : 'veces'}
                            </span>
                          </td>
                          <td>
                            <span style="font-size:0.72rem; font-weight:900; color:${st.spectator ? '#0284c7' : (st.annulled ? '#dc2626' : '#d97706')};">
                              ${st.spectator ? '👁️ Espectador' : (st.annulled ? '🚫 Anulado' : '⚠️ Vigilado')}
                            </span>
                          </td>
                        </tr>
                      `).join('');
                    })()}
                  </tbody>
                </table>
              </div>

              <div style="display:flex; flex-direction:column; gap:0.55rem; max-height:280px; overflow-y:auto;">
                ${alerts.slice(0, 20).map(a => `
                  <div style="padding:0.65rem 0.85rem; border-radius:12px; border:1.5px solid ${a.action === 'ANNULLED' ? '#ef4444' : '#f59e0b'}; background:${a.action === 'ANNULLED' ? 'rgba(239,68,68,0.08)' : 'rgba(245,158,11,0.08)'};">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; margin-bottom:0.2rem;">
                      <strong style="font-size:0.82rem;">👤 ${String(a.studentName || 'Estudiante').replace(/</g, '&lt;')}</strong>
                      <span style="padding:0.12rem 0.5rem; border-radius:999px; font-size:0.68rem; font-weight:950; background:${a.action === 'ANNULLED' ? '#dc2626' : '#d97706'}; color:#fff;">
                        ${a.action === 'ANNULLED' ? '🚫 ANULADO' : `🚨 #${a.violationsCount}${a.unlimited || !a.maxViolations ? '/∞' : '/' + a.maxViolations}`}
                      </span>
                    </div>
                    <div style="font-size:0.76rem; font-weight:700; opacity:0.9;">${String(a.reason || '').replace(/</g, '&lt;')}</div>
                    <div style="font-size:0.7rem; opacity:0.7;">🕒 ${a.timestamp ? new Date(a.timestamp).toLocaleTimeString() : '—'}</div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <div class="t3d-rand-card-benefits">
            <h3 class="t3d-rand-card-ben-title">
              ${this.ico3d('Check%20mark%20button/3D/check_mark_button_3d.png', 't3d-ex-ico-sm')}
              <span>Cobertura Antitrampa</span>
            </h3>
            <ul class="t3d-rand-ben-list">
              <li><span>✓</span> Pantalla completa automática al iniciar cualquier examen.</li>
              <li><span>✓</span> Detección instantánea de cambio de pestaña o ventana.</li>
              <li><span>✓</span> Bloqueo de copiar/pegar, clic derecho y F12.</li>
              <li><span>✓</span> Anulación automática y aviso inmediato al Admin/Profe.</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }
};

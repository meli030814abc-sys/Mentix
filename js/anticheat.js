/**
 * ============================================================================
 * MENTIX 3D — MOTOR ANTITRAMPA E INTEGRIDAD ACADÉMICA (WEB PROCTORING)
 * Activo por defecto en todos los exámenes y configurable por Admin/Creador.
 * - Pantalla completa obligatoria (Fullscreen Lock)
 * - Detección de cambio de pestaña / pérdida de foco (visibilitychange + blur)
 * - Bloqueo de copiar, pegar, cortar, clic derecho, impresión y DevTools
 * - Anulación automática del examen + notificación instantánea a Admin/Docente
 * ============================================================================
 */
window.AntiCheatEngine = {
  active: false,
  isAnnulled: false,
  isSpectator: false,
  challenge: null,
  config: null,
  context: null,
  violations: 0,
  lastViolationTs: 0,
  armed: false,
  _handlers: {},

  getDefaultConfig() {
    return {
      enabled: true,
      requireFullscreen: true,
      detectTabSwitch: true,
      blockCopyPaste: true,
      countCopyAsCheat: true,
      blockDevTools: true,
      autoAnnul: true,
      unlimitedViolations: false,
      maxViolations: 3,
      notifyAdmin: true,
      allowSpectatorOnAnnul: true
    };
  },

  getConfigForChallenge(challenge) {
    const def = this.getDefaultConfig();
    if (!challenge || !challenge.antiCheatConfig || typeof challenge.antiCheatConfig !== 'object') {
      return def;
    }
    const rawMax = parseInt(challenge.antiCheatConfig.maxViolations, 10);
    return {
      ...def,
      ...challenge.antiCheatConfig,
      countCopyAsCheat: typeof challenge.antiCheatConfig.countCopyAsCheat === 'boolean'
        ? challenge.antiCheatConfig.countCopyAsCheat
        : def.countCopyAsCheat,
      blockCopyPaste: typeof challenge.antiCheatConfig.blockCopyPaste === 'boolean'
        ? challenge.antiCheatConfig.blockCopyPaste
        : def.blockCopyPaste,
      unlimitedViolations: Boolean(challenge.antiCheatConfig.unlimitedViolations || rawMax === 0),
      maxViolations: isNaN(rawMax) ? def.maxViolations : Math.max(0, Math.min(999, rawMax))
    };
  },

  start(challenge, context = {}, onReady = null) {
    this.stop();
    this._onReadyCallback = typeof onReady === 'function' ? onReady : null;
    if (!challenge) {
      if (this._onReadyCallback) { const cb = this._onReadyCallback; this._onReadyCallback = null; cb(); }
      return;
    }

    const cfg = this.getConfigForChallenge(challenge);
    if (!cfg.enabled) {
      if (this._onReadyCallback) { const cb = this._onReadyCallback; this._onReadyCallback = null; cb(); }
      return;
    }

    this.active = true;
    this.isAnnulled = false;
    this.challenge = challenge;
    this.config = cfg;
    this.context = {
      pin: context.pin || 'SOLO',
      studentName: context.studentName || window.realtimeEngine?.localPlayer?.nickname || window.appState?.currentUser?.name || 'Estudiante',
      studentId: context.studentId || window.realtimeEngine?.localPlayer?.id || window.appState?.currentUser?.id || ('st_' + Date.now()),
      isSolo: Boolean(context.isSolo)
    };
    this.violations = 0;
    this.lastViolationTs = 0;
    this.armed = false;

    this.attachListeners();
    document.body.classList.add('mentix-anticheat-active');
    if (cfg.blockCopyPaste) {
      document.body.classList.add('mentix-no-select');
    }

    if (cfg.requireFullscreen && !this.isFullscreen()) {
      this.showFullscreenGate();
    } else {
      setTimeout(() => { this.armed = true; }, 700);
      this.renderActiveShieldBadge();
      if (this._onReadyCallback) { const cb = this._onReadyCallback; this._onReadyCallback = null; cb(); }
    }
  },

  stop() {
    this.active = false;
    this.isAnnulled = false;
    this.isSpectator = false;
    this.armed = false;
    this.detachListeners();
    document.body.classList.remove('mentix-anticheat-active', 'mentix-no-select', 'mentix-spectator-locked');
    this.removeOverlay('mentix-ac-gate');
    this.removeOverlay('mentix-ac-warn');
    this.removeOverlay('mentix-ac-annulled');
    this.removeOverlay('mentix-ac-shield-badge');
    this.removeOverlay('mentix-ac-spectator-bar');
    this.removeOverlay('mentix-ac-mini-toast');
    if (this.isFullscreen()) {
      try { document.exitFullscreen().catch(() => {}); } catch (e) {}
    }
  },

  isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
  },

  async enterFullscreen() {
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      else if (el.mozRequestFullScreen) await el.mozRequestFullScreen();
      else if (el.msRequestFullscreen) await el.msRequestFullscreen();
    } catch (e) {
      console.warn('[AntiCheat] Fullscreen no disponible en este navegador:', e);
    }
    this.removeOverlay('mentix-ac-gate');
    this.removeOverlay('mentix-ac-warn');
    this.renderActiveShieldBadge();
    setTimeout(() => { this.armed = true; }, 650);
    if (this._onReadyCallback) {
      const cb = this._onReadyCallback;
      this._onReadyCallback = null;
      cb();
    }
  },

  attachListeners() {
    const self = this;

    this._handlers.visibilitychange = () => {
      if (!self.active || !self.armed || self.isAnnulled) return;
      if (document.hidden && self.config?.detectTabSwitch) {
        self.handleViolation('Cambio de pestaña detectado (el estudiante salió del examen)');
      }
    };

    this._handlers.blur = () => {
      if (!self.active || !self.armed || self.isAnnulled) return;
      if (self.config?.detectTabSwitch) {
        setTimeout(() => {
          if (!self.active || !self.armed || self.isAnnulled) return;
          if (!document.hasFocus() || document.hidden) {
            self.handleViolation('Pérdida de foco / apertura de otra ventana o aplicación');
          }
        }, 50);
      }
    };

    this._handlers.fullscreenchange = () => {
      if (!self.active || !self.armed || self.isAnnulled) return;
      if (self.config?.requireFullscreen && !self.isFullscreen()) {
        self.handleViolation('Salida de pantalla completa durante el examen');
      }
    };

    this._handlers.selectstart = (e) => {
      if (!self.active || !self.config?.blockCopyPaste) return;
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      e.preventDefault();
      if (self.config?.countCopyAsCheat !== false && !self.isAnnulled && !self.isSpectator) {
        self.handleViolation('Intento de seleccionar texto para copiar la pregunta', { softToast: true });
      }
    };

    this._handlers.dragstart = (e) => {
      if (!self.active || !self.config?.blockCopyPaste) return;
      e.preventDefault();
      if (self.config?.countCopyAsCheat !== false && !self.isAnnulled && !self.isSpectator) {
        self.handleViolation('Intento de arrastrar texto o contenido del examen', { softToast: true });
      }
    };

    this._handlers.mouseleave = (e) => {
      if (!self.active || !self.armed || self.isAnnulled || self.isSpectator) return;
      if (e.clientY <= 0 && self.config?.detectTabSwitch) {
        self.handleViolation('Intento de salir del examen (cursor hacia las pestañas)', { softToast: true });
      }
    };

    this._handlers.contextmenu = (e) => {
      if (!self.active || !self.config?.blockCopyPaste) return;
      e.preventDefault();
      if (self.config?.countCopyAsCheat !== false && !self.isAnnulled && !self.isSpectator) {
        self.handleViolation('Clic derecho (intento de copiar pregunta)', { softToast: true });
      } else {
        self.showMiniToast('🛡️ Clic derecho bloqueado por seguridad antitrampa.');
      }
    };

    this._handlers.clipboard = (e) => {
      if (!self.active || !self.config?.blockCopyPaste) return;
      e.preventDefault();
      if (self.config?.countCopyAsCheat !== false && !self.isAnnulled && !self.isSpectator) {
        self.handleViolation(`Intento de ${e.type === 'paste' ? 'pegar' : 'copiar'} contenido del examen`, { softToast: true });
      } else {
        self.showMiniToast('🛡️ Copiar / pegar está deshabilitado durante el examen.');
      }
    };

    this._handlers.keydown = (e) => {
      if (!self.active || self.isAnnulled || self.isSpectator) return;
      const key = String(e.key || '').toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;

      if (key === 'escape' && self.config?.requireFullscreen) {
        if (self.config?.countCopyAsCheat !== false) {
          self.handleViolation('Intento de salir de pantalla completa (tecla ESC)', { softToast: true });
        }
      }

      if (e.altKey && (key === 'tab' || key === 'arrowleft' || key === 'arrowright')) {
        e.preventDefault();
        self.handleViolation('Intento de cambiar de ventana (Alt+Tab)', { softToast: true });
        return;
      }

      if (self.config?.blockCopyPaste && ctrl && ['c', 'v', 'x', 'a', 'p', 's'].includes(key)) {
        e.preventDefault();
        if (self.config?.countCopyAsCheat !== false) {
          self.handleViolation(`Atajo bloqueado (Ctrl+${key.toUpperCase()})`, { softToast: true });
        } else {
          self.showMiniToast('🛡️ Atajo de teclado bloqueado por seguridad antitrampa.');
        }
        return;
      }

      if (self.config?.blockDevTools) {
        const isDevTools = key === 'f12' || (ctrl && e.shiftKey && ['i', 'j', 'c'].includes(key)) || (ctrl && key === 'u');
        if (isDevTools) {
          e.preventDefault();
          self.handleViolation('Intento de abrir herramientas de desarrollador (DevTools / Código fuente)');
          return;
        }
        if (key === 'printscreen') {
          e.preventDefault();
          self.showMiniToast('🛡️ Captura de pantalla detectada y registrada.');
        }
      }
    };

    document.addEventListener('visibilitychange', this._handlers.visibilitychange);
    window.addEventListener('blur', this._handlers.blur);
    document.addEventListener('fullscreenchange', this._handlers.fullscreenchange);
    document.addEventListener('webkitfullscreenchange', this._handlers.fullscreenchange);
    document.addEventListener('contextmenu', this._handlers.contextmenu, true);
    document.addEventListener('copy', this._handlers.clipboard, true);
    document.addEventListener('cut', this._handlers.clipboard, true);
    document.addEventListener('paste', this._handlers.clipboard, true);
    document.addEventListener('selectstart', this._handlers.selectstart, true);
    document.addEventListener('dragstart', this._handlers.dragstart, true);
    document.addEventListener('mouseleave', this._handlers.mouseleave, true);
    document.addEventListener('keydown', this._handlers.keydown, true);
  },

  detachListeners() {
    if (this._handlers.visibilitychange) document.removeEventListener('visibilitychange', this._handlers.visibilitychange);
    if (this._handlers.blur) window.removeEventListener('blur', this._handlers.blur);
    if (this._handlers.fullscreenchange) {
      document.removeEventListener('fullscreenchange', this._handlers.fullscreenchange);
      document.removeEventListener('webkitfullscreenchange', this._handlers.fullscreenchange);
    }
    if (this._handlers.contextmenu) document.removeEventListener('contextmenu', this._handlers.contextmenu, true);
    if (this._handlers.clipboard) {
      document.removeEventListener('copy', this._handlers.clipboard, true);
      document.removeEventListener('cut', this._handlers.clipboard, true);
      document.removeEventListener('paste', this._handlers.clipboard, true);
    }
    if (this._handlers.selectstart) document.removeEventListener('selectstart', this._handlers.selectstart, true);
    if (this._handlers.dragstart) document.removeEventListener('dragstart', this._handlers.dragstart, true);
    if (this._handlers.mouseleave) document.removeEventListener('mouseleave', this._handlers.mouseleave, true);
    if (this._handlers.keydown) document.removeEventListener('keydown', this._handlers.keydown, true);
    this._handlers = {};
  },

  handleViolation(reason, opts = {}) {
    if (this.isAnnulled || this.isSpectator) return;
    // Si el usuario ya salió del examen o el examen terminó, desactivar todo y volver a modo normal
    const gameViewEl = document.getElementById('view-game');
    if (!gameViewEl || !gameViewEl.classList.contains('active')) {
      this.stop();
      return;
    }
    const now = Date.now();
    // Margen ultra-sensible: solo 200ms para evitar duplicar en el mismo tick, contando inmediatamente cada intento
    const minGap = 200;
    if (now - this.lastViolationTs < minGap) return;
    this.lastViolationTs = now;

    this.violations += 1;
    const isUnlimited = Boolean(this.config?.unlimitedViolations || this.config?.maxViolations === 0);
    const maxV = isUnlimited ? 0 : (this.config?.maxViolations || 1);
    const shouldAnnul = Boolean(!isUnlimited && this.config?.autoAnnul && this.violations >= maxV);

    const alertObj = {
      id: 'ac_' + now + '_' + Math.random().toString(36).slice(2, 6),
      examId: this.challenge?.id || '',
      examTitle: this.challenge?.title || 'Examen',
      studentName: this.context?.studentName || 'Estudiante',
      studentId: this.context?.studentId || '',
      reason: reason,
      action: shouldAnnul ? 'ANNULLED' : 'WARNING',
      violationsCount: this.violations,
      maxViolations: maxV,
      unlimited: isUnlimited,
      pin: this.context?.pin || 'SOLO',
      timestamp: now
    };

    this.persistAndNotifyAdmin(alertObj);
    this.renderActiveShieldBadge();

    if (shouldAnnul) {
      this.annulExam(alertObj);
    } else if (opts.softToast) {
      const limitTxt = isUnlimited ? '∞' : maxV;
      this.showMiniToast(`🚨 Trampa #${this.violations}/${limitTxt} registrada (${reason}) — Avisado al profesor.`);
    } else {
      this.showWarningOverlay(alertObj);
    }
  },

  persistAndNotifyAdmin(alertObj) {
    // 1. Guardar localmente para consulta inmediata
    try {
      const list = JSON.parse(localStorage.getItem('mentix_anticheat_alerts') || '[]');
      list.unshift(alertObj);
      localStorage.setItem('mentix_anticheat_alerts', JSON.stringify(list.slice(0, 250)));
    } catch (e) {}

    // 2. Enviar al servidor para notificar a Admin y Docente en cualquier dispositivo
    if (this.config?.notifyAdmin !== false) {
      try {
        const apiBase = window.appRouter && typeof window.appRouter.getApiBase === 'function' ? window.appRouter.getApiBase() : '';
        fetch(`${apiBase}/api/challenges`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'ANTICHEAT_EVENT', alert: alertObj })
        }).catch(() => {});
      } catch (e) {}
    }

    // 3. Emitir evento en tiempo real al profesor si está en sala conectada
    try {
      if (window.realtimeEngine && typeof window.realtimeEngine.broadcast === 'function') {
        window.realtimeEngine.broadcast({
          type: 'ANTICHEAT_ALERT',
          pin: alertObj.pin,
          alert: alertObj
        });
      }
      if (window.realtimeEngine && typeof window.realtimeEngine.emit === 'function') {
        window.realtimeEngine.emit('ANTICHEAT_ALERT', { pin: alertObj.pin, alert: alertObj });
      }
    } catch (e) {}
  },

  annulExam(alertObj) {
    this.isAnnulled = true;
    this.armed = false;
    try {
      const cu = window.appState?.currentUser;
      const ak = `mentix_annulled_exams_${cu?.id || cu?.email || 'anon'}`;
      const arr = JSON.parse(localStorage.getItem(ak) || '[]');
      const cid = String(this.challenge?.id || '') + '__' + String(this.challenge?._groupName || '');
      if (this.challenge?.id && !arr.includes(cid)) { arr.push(cid); localStorage.setItem(ak, JSON.stringify(arr)); }
    } catch (e) {}
    if (this.context && typeof this.context.onAnnul === 'function') {
      try { this.context.onAnnul(alertObj); } catch (e) {}
    }

    // Detener el reloj y bloquear respuestas en GameView
    if (window.GameView) {
      if (window.GameView.timerInterval) {
        clearInterval(window.GameView.timerInterval);
        window.GameView.timerInterval = null;
      }
      window.GameView.questionFinished = true;
      window.GameView.hasAnswered = true;
      if (window.GameView.room?.players?.[0] && window.GameView.isSolo) {
        window.GameView.room.players[0].score = 0;
        window.GameView.room.players[0].annulled = true;
      }
    }

    this.removeOverlay('mentix-ac-gate');
    this.removeOverlay('mentix-ac-warn');
    this.removeOverlay('mentix-ac-annulled');

    const el = document.createElement('div');
    el.id = 'mentix-ac-annulled';
    el.className = 'mentix-ac-overlay is-annulled';
    el.innerHTML = `
      <div class="mentix-ac-card is-danger">
        <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Prohibited/3D/prohibited_3d.png" style="width:78px; height:78px; object-fit:contain; margin:0 auto 0.75rem;" alt="" />
        <h2 style="font-size:1.8rem; font-weight:950; color:#dc2626; margin:0 0 0.5rem 0;">EXAMEN ANULADO</h2>
        <p style="font-size:0.96rem; font-weight:700; margin:0 0 1rem 0; line-height:1.45;">
          Alcanzaste el límite de infracciones (<strong>${alertObj.violationsCount}/${alertObj.maxViolations}</strong>). Tu examen ha sido anulado y el profesor ya fue notificado.
        </p>
        <div class="mentix-ac-reason-box">
          <div><strong>📌 Último motivo:</strong> ${String(alertObj.reason || '').replace(/</g, '&lt;')}</div>
          <div><strong>👤 Estudiante:</strong> ${String(alertObj.studentName || '').replace(/</g, '&lt;')}</div>
          <div><strong>🚨 Total de trampas:</strong> ${alertObj.violationsCount} ${alertObj.violationsCount === 1 ? 'vez' : 'veces'}</div>
          <div><strong>🕒 Hora:</strong> ${new Date(alertObj.timestamp).toLocaleTimeString()}</div>
        </div>
        <div style="display:flex; flex-direction:column; gap:0.65rem; margin-top:1.25rem;">
          <button type="button" class="t3d-rand-btn-preview" style="width:100%; justify-content:center; padding:0.8rem 1.2rem !important;" onclick="window.AntiCheatEngine.enterSpectatorMode()">
            <span>👁️ Quedarme como Espectador (Solo mirar)</span>
          </button>
          <button type="button" class="t3d-rand-btn-save" style="background:linear-gradient(180deg,#ef4444,#b91c1c) !important; box-shadow:0 5px 0 #7f1d1d !important; width:100%; justify-content:center;" onclick="window.AntiCheatEngine.exitAfterAnnul()">
            <span>🏠 Volver a Página de Inicio</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
  },

  enterSpectatorMode() {
    this.isSpectator = true;
    this.isAnnulled = true;
    this.armed = false;
    try {
      const cu = window.appState?.currentUser;
      const ak = `mentix_annulled_exams_${cu?.id || cu?.email || 'anon'}`;
      const arr = JSON.parse(localStorage.getItem(ak) || '[]');
      const cid = String(this.challenge?.id || '') + '__' + String(this.challenge?._groupName || '');
      if (this.challenge?.id && !arr.includes(cid)) { arr.push(cid); localStorage.setItem(ak, JSON.stringify(arr)); }
    } catch (e) {}
    if (this.context && typeof this.context.onAnnul === 'function') {
      try { this.context.onAnnul(alertObj); } catch (e) {}
    }
    this.removeOverlay('mentix-ac-annulled');
    this.removeOverlay('mentix-ac-warn');
    this.removeOverlay('mentix-ac-gate');
    this.removeOverlay('mentix-ac-shield-badge');

    document.body.classList.add('mentix-spectator-locked');
    // Bloquear todos los botones de respuesta visibles
    document.querySelectorAll('.game-answer-btn, .kahoot-player-pad, .kahoot-answer-card, .pedagogical-option-btn, #btn-submit-multi').forEach(btn => {
      btn.setAttribute('disabled', 'true');
      btn.style.pointerEvents = 'none';
      btn.style.opacity = '0.55';
    });

    // Notificar al profesor que el estudiante quedó como espectador
    try {
      const specEvent = {
        id: 'ac_spec_' + Date.now(),
        examId: this.challenge?.id || '',
        examTitle: this.challenge?.title || 'Examen',
        studentName: this.context?.studentName || 'Estudiante',
        studentId: this.context?.studentId || '',
        reason: 'Pasó a modo espectador tras anulación',
        action: 'SPECTATOR',
        violationsCount: this.violations,
        maxViolations: this.config?.maxViolations || 0,
        pin: this.context?.pin || 'SOLO',
        timestamp: Date.now()
      };
      if (window.realtimeEngine && typeof window.realtimeEngine.broadcast === 'function') {
        window.realtimeEngine.broadcast({ type: 'ANTICHEAT_ALERT', pin: specEvent.pin, alert: specEvent });
      }
    } catch (e) {}

    this.removeOverlay('mentix-ac-spectator-bar');
    const bar = document.createElement('div');
    bar.id = 'mentix-ac-spectator-bar';
    bar.className = 'mentix-ac-spectator-bar';
    bar.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
        <span>👁️</span>
        <strong>MODO ESPECTADOR</strong>
        <span style="opacity:0.9; font-size:0.82rem;">• Tu examen fue anulado (puedes observar hasta que terminen todos, pero no responder)</span>
      </div>
      <button type="button" class="t3d-examhub-back-btn" style="padding:0.35rem 0.85rem; font-size:0.8rem;" onclick="window.AntiCheatEngine.exitAfterAnnul()">
        <span>🏠 Salir al Inicio</span>
      </button>
    `;
    document.body.appendChild(bar);
  },

  exitAfterAnnul() {
    this.stop();
    if (window.appRouter && typeof window.appRouter.navigate === 'function') {
      window.appRouter.navigate('home');
    }
  },

  showFullscreenGate() {
    this.removeOverlay('mentix-ac-gate');
    const cfg = this.config || this.getDefaultConfig();
    const el = document.createElement('div');
    el.id = 'mentix-ac-gate';
    el.className = 'mentix-ac-overlay';
    el.innerHTML = `
      <div class="mentix-ac-card">
        <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Shield/3D/shield_3d.png" style="width:74px; height:74px; object-fit:contain; margin:0 auto 0.75rem; filter:drop-shadow(0 10px 18px rgba(124,58,237,0.35));" alt="" />
        <h2 style="font-size:1.65rem; font-weight:950; margin:0 0 0.45rem 0;">Modo Examen Protegido (Antitrampa)</h2>
        <p style="font-size:0.94rem; opacity:0.85; margin:0 0 1.15rem 0; line-height:1.45;">
          Este examen cuenta con seguridad activa. Al continuar, la pantalla se agrandará automáticamente a <strong>Pantalla Completa</strong>.
        </p>
        <div class="mentix-ac-rules-list">
          <div>🖥️ <strong>Pantalla completa obligatoria:</strong> no presiones ESC ni minimices.</div>
          <div>🪟 <strong>Prohibido cambiar de pestaña:</strong> abrir otra pestaña o app ${cfg.autoAnnul ? (cfg.maxViolations === 1 ? '<strong>anula el examen inmediatamente</strong>' : `anula el examen tras ${cfg.maxViolations} faltas`) : 'envía alerta al docente'}.</div>
          <div>🔔 <strong>Aviso en tiempo real:</strong> cualquier infracción se notifica al Administrador y Docente.</div>
          ${cfg.blockCopyPaste ? '<div>📋 <strong>Copiar, pegar y clic derecho bloqueados.</strong></div>' : ''}
        </div>
        <div style="display:flex; flex-direction:column; gap:0.65rem; margin-top:1.35rem;">
          <button type="button" class="t3d-rand-btn-save" style="width:100%; justify-content:center; font-size:1rem; padding:0.85rem 1.4rem !important;" onclick="window.AntiCheatEngine.enterFullscreen()">
            <span>🖥️ Agrandar Pantalla e Iniciar Examen</span>
          </button>
          <button type="button" class="t3d-examhub-back-btn" style="width:100%; justify-content:center;" onclick="window.AntiCheatEngine.exitAfterAnnul()">
            <span>← Cancelar y Volver</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(el);
  },

  showWarningOverlay(alertObj) {
    this.removeOverlay('mentix-ac-warn');
    this.armed = false;
    const el = document.createElement('div');
    el.id = 'mentix-ac-warn';
    el.className = 'mentix-ac-overlay';
    el.innerHTML = `
      <div class="mentix-ac-card is-warn">
        <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Warning/3D/warning_3d.png" style="width:68px; height:68px; object-fit:contain; margin:0 auto 0.65rem;" alt="" />
        <h2 style="font-size:1.55rem; font-weight:950; color:#d97706; margin:0 0 0.4rem 0;">⚠️ ADVERTENCIA ANTITRAMPA (${alertObj.violationsCount}/${alertObj.maxViolations})</h2>
        <p style="font-size:0.92rem; margin:0 0 1rem 0; line-height:1.45;">
          Se detectó: <strong>${String(alertObj.reason || '').replace(/</g, '&lt;')}</strong>.<br/>
          Se ha enviado un aviso al Administrador/Docente. Si vuelves a salir, tu examen será <strong>anulado automáticamente</strong>.
        </p>
        <button type="button" class="t3d-rand-btn-save" style="width:100%; justify-content:center;" onclick="window.AntiCheatEngine.enterFullscreen()">
          <span>🖥️ Volver a Pantalla Completa y Continuar</span>
        </button>
      </div>
    `;
    document.body.appendChild(el);
  },

  renderActiveShieldBadge() {
    this.removeOverlay('mentix-ac-shield-badge');
    const isUnlimited = Boolean(this.config?.unlimitedViolations || this.config?.maxViolations === 0);
    const maxV = isUnlimited ? '∞' : (this.config?.maxViolations || 1);
    const el = document.createElement('div');
    el.id = 'mentix-ac-shield-badge';
    el.className = 'mentix-ac-shield-badge';
    el.innerHTML = this.violations > 0
      ? `<span>🚨</span><span>Trampas: ${this.violations}/${maxV}</span>`
      : `<span>🛡️</span><span>Antitrampa (${this.violations}/${maxV})</span>`;
    document.body.appendChild(el);
  },

  showMiniToast(msg) {
    const existing = document.getElementById('mentix-ac-mini-toast');
    if (existing) existing.remove();
    const el = document.createElement('div');
    el.id = 'mentix-ac-mini-toast';
    el.className = 't3d-examhub-toast';
    el.style.background = 'linear-gradient(180deg, #f59e0b 0%, #d97706 100%)';
    el.style.boxShadow = '0 5px 0 #92400e, 0 14px 28px rgba(217,119,6,0.45)';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 2500);
  },

  removeOverlay(id) {
    const el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  },

  async fetchAlerts(examId = '') {
    let localList = [];
    try {
      localList = JSON.parse(localStorage.getItem('mentix_anticheat_alerts') || '[]');
      if (!Array.isArray(localList)) localList = [];
    } catch (e) { localList = []; }

    let cloudList = [];
    try {
      const apiBase = window.appRouter && typeof window.appRouter.getApiBase === 'function' ? window.appRouter.getApiBase() : '';
      const url = `${apiBase}/api/challenges?anticheat=1${examId ? '&examId=' + encodeURIComponent(examId) : ''}&t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) cloudList = data;
      }
    } catch (e) {}

    const mergedMap = new Map();
    [...cloudList, ...localList].forEach(a => {
      if (!a) return;
      if (examId && String(a.examId).trim() !== String(examId).trim()) return;
      mergedMap.set(a.id || `${a.examId}_${a.timestamp}_${a.studentName}`, a);
    });
    return Array.from(mergedMap.values()).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  },

  async clearAlerts(examId = '') {
    try {
      const list = JSON.parse(localStorage.getItem('mentix_anticheat_alerts') || '[]');
      const remaining = examId ? list.filter(a => a && String(a.examId).trim() !== String(examId).trim()) : [];
      localStorage.setItem('mentix_anticheat_alerts', JSON.stringify(remaining));
    } catch (e) {}
    try {
      const apiBase = window.appRouter && typeof window.appRouter.getApiBase === 'function' ? window.appRouter.getApiBase() : '';
      await fetch(`${apiBase}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'CLEAR_ANTICHEAT', examId })
      });
    } catch (e) {}
  }
};

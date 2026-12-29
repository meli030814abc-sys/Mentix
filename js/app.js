/**
 * 🔥 TE RETO - Orquestador Principal y Enrutador SPA (app.js)
 * Conecta todas las vistas, modales, autenticación, experiencia XP y sonido.
 */

// En desarrollo local (localhost/127.0.0.1), evitar tormenta de errores CORS contra el backend serverless de Vercel
// (toda la persistencia institucional y de usuarios ya corre directo contra Supabase).
(function () {
  try {
    const h = (window.location.hostname || '').toLowerCase();
    if ((h === 'localhost' || h === '127.0.0.1') && typeof window.fetch === 'function' && !window.__mentixLocalFetchWrapped) {
      window.__mentixLocalFetchWrapped = true;
      const origFetch = window.fetch.bind(window);
      window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url ? input.url : '');
        if (url && /^https?:\/\/mentix-alpha\.vercel\.app\/api\//i.test(url)) {
          const isArr = /[?&](users|deletedUsers|deleted|adminGroups|hubs|customCodes)=1/i.test(url);
          const body = isArr ? '[]' : '{"ok":true,"localSkip":true}';
          return Promise.resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } }));
        }
        return origFetch(input, init);
      };
    }
  } catch (e) {}
})();

class AppRouter {
  constructor() {
    this.currentView = 'home';
    this.historyStack = [];
    this.init();
  }

  init() {
    // Limpieza segura de residuos previos de caché
    try {
      localStorage.removeItem('mentix_interface_design');
    } catch(e) {}

    // Restaurar tema guardado (modo claro uniforme por defecto en cualquier computador)
    const savedTheme = localStorage.getItem('te_reto_theme');
    if (savedTheme !== 'dark') {
      document.body.classList.add('light-theme');
      const btn = document.getElementById('theme-toggle-btn');
      if (btn) btn.textContent = '☀️';
    }

    // Aplicar diseño exclusivo de Administrador si está configurado
    if (window.AdminView && window.AdminView.applySavedDesign) {
      window.AdminView.applySavedDesign();
    }
    this.syncDesignWithCloud();

    // Cargar estado inicial con respaldo anti-fallos
    try {
      window.appState = loadInitialState();
    } catch (initErr) {
      console.warn('Recuperando estado inicial tras excepción:', initErr);
      window.appState = {
        challenges: typeof DEFAULT_CHALLENGES !== 'undefined' ? [...DEFAULT_CHALLENGES] : [],
        users: typeof DEFAULT_USERS !== 'undefined' ? [...DEFAULT_USERS] : [],
        currentUser: typeof DEFAULT_USERS !== 'undefined' ? DEFAULT_USERS[0] : { id: 'u1', name: 'Docente', role: 'admin' },
        groups: typeof DEFAULT_GROUPS !== 'undefined' ? [...DEFAULT_GROUPS] : [],
        adminGroups: [],
        categories: typeof DEFAULT_CATEGORIES !== 'undefined' ? [...DEFAULT_CATEGORIES] : []
      };
    }

    // Actualizar navbar
    this.updateNavbar();
    // Sanear automáticamente enlaces antiguos de mentixs.vercel.app/api/challenges?(img|file)= hacia CDN directo de GitHub
    try {
      if (window.appState && Array.isArray(window.appState.challenges)) {
        this.healAssetUrlsInObject(window.appState.challenges);
      }
      const actRaw = localStorage.getItem('mentix_active_landing_project');
      if (actRaw && (actRaw.includes('mentixs.vercel.app/api/challenges?') || actRaw.includes('cdn.jsdelivr.net/gh/meli030814abc-sys/Mentix@mentix-data/'))) {
        const actObj = JSON.parse(actRaw);
        if (this.healAssetUrlsInObject(actObj)) {
          localStorage.setItem('mentix_active_landing_project', JSON.stringify(actObj));
        }
      }
      // Limpiar posibles banners antiguos de proyectos guardados con enlace caído de Vercel o jsDelivr
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        if (k.startsWith('mentix_hero_banner_') || k.startsWith('mentix_card_cover_') || k === 'mentix_projects_hero_banner') {
          const val = localStorage.getItem(k);
          if (val && (val.includes('mentixs.vercel.app/api/challenges?') || val.includes('cdn.jsdelivr.net/gh/meli030814abc-sys/Mentix@mentix-data/'))) {
            const fixed = this.resolveMentixAssetUrl(val);
            if (fixed && fixed !== val) localStorage.setItem(k, fixed);
          }
        }
      }
    } catch (e) {}

    if (window.supabaseService) {
      window.supabaseService.updateStatusBadge();
      if (!sessionStorage.getItem('mentix_supa_boot_challenges_synced')) {
        sessionStorage.setItem('mentix_supa_boot_challenges_synced', '1');
        window.supabaseService.syncChallenges(window.appState.challenges);
      }
    }

    // Sincronizar únicamente el usuario actual una vez por sesión (evita decenas de upserts en cada recarga)
    if (window.supabaseService && typeof window.supabaseService.saveUser === 'function') {
      try {
        const curRaw = localStorage.getItem('te_reto_user');
        if (curRaw) {
          const curU = JSON.parse(curRaw);
          const uid = String(curU?.id || curU?.username || '').trim();
          if (uid && !curU.isGuest && !sessionStorage.getItem('mentix_supa_user_synced_' + uid)) {
            sessionStorage.setItem('mentix_supa_user_synced_' + uid, '1');
            window.supabaseService.saveUser(curU);
          }
        }
      } catch (e) { console.warn('Sync local user:', e); }
    }

    // Sincronizar token verificado, categorías, retos y accesos institucionales desde la nube
    if (localStorage.getItem('te_reto_session') === '1' && window.appState?.currentUser && !window.appState.currentUser.isGuest) {
      this.pushUserToRegistry(window.appState.currentUser).then(() => {
        this.syncAdminGroupsWithCloud();
        this.syncChallengesWithCloud(true);
        if (window.AdminView && typeof window.AdminView.syncUsersFromRegistry === 'function') {
          window.AdminView.syncUsersFromRegistry(true).catch(() => {});
        }
      }).catch(() => {
        this.syncChallengesWithCloud(true);
        this.syncGroupsWithCloud();
      });
    } else {
      this.syncChallengesWithCloud(true);
      this.syncGroupsWithCloud();
    }
    this.syncCategoriesWithCloud();

    // Verificar estado de cuenta actual (bloqueo, cambio de rol o eliminación) al iniciar y periódicamente
    if (window.appState && window.appState.currentUser && window.appState.currentUser.isBlocked && localStorage.getItem('te_reto_session') === '1') {
      this.applyBlockedOverlay(true);
    }
    this.syncCurrentUserStatusFromCloud();
    setInterval(() => {
      if (document.visibilityState === 'visible') this.syncCurrentUserStatusFromCloud();
    }, 300000);

    // Manejar atajos globales
    this.setupGlobalEvents();

    // Retorno de Google/Microsoft: el hash/URL trae el token, no debe usarse como ruta
    const oauthReturn = /access_token=|[?&#]code=/.test(window.location.href);

    // Restaurar vista actual si se presionó F5 o se accedió con enlace directo
    this.booting = true;
    const restored = oauthReturn ? false : this.restoreInitialRoute();
    if (!restored) {
      this.navigate('home', {}, false);
    }
    this.booting = false;

    // Si arrancó directamente en una sub-vista (ej. #projects), sembrar #home debajo en el historial de Chrome
    // para que el 1er "Atrás" lleve a la página principal de Mentix y el 2do "Atrás" vuelva a Google
    try {
      if (this.currentView && this.currentView !== 'home') {
        const currentHash = window.location.hash || ('#' + this.currentView);
        const curState = (history.state && history.state.mentix)
          ? history.state
          : { mentix: true, view: this.currentView, subMode: this.currentView === 'projects' ? (window.ProjectsView?.viewMode || 'list') : undefined };
        if (!curState._seededOverHome) {
          history.replaceState({ mentix: true, view: 'home' }, '', '#home');
          if (this.currentView === 'projects' && window.ProjectsView && window.ProjectsView.viewMode && window.ProjectsView.viewMode !== 'list') {
            history.pushState({ mentix: true, view: 'projects', subMode: 'list', _seededOverHome: true }, '', '#projects');
          }
          history.pushState({ ...curState, _seededOverHome: true }, '', currentHash);
        }
      }
    } catch (e) {}

    // Registro obligatorio antes de mostrar la página
    const h = window.location.hash || '';
    const isAnonSlideJoin = /^#slides-poll\?(.*&)?(join=1|vote=1|pin=)/i.test(h);
    if (isAnonSlideJoin) {
      // Participación anónima directa en diapositivas sin pedir cuenta
      this.closeModal('auth-modal');
    } else if (oauthReturn) {
      this.checkOAuthSession().then(ok => { if (!ok) this.requireAuth(); });
    } else {
      this.requireAuth();
    }
  }

  formatRouteUrl(hashStr) {
    const raw = String(hashStr || '#home');
    const isRootSite = !window.location.pathname.startsWith('/Mentix');
    if (/^#projects(?=$|\?)/i.test(raw) || /^#innovalab(?=$|\?)/i.test(raw)) {
      const qIdx = raw.indexOf('?');
      const query = qIdx >= 0 ? raw.slice(qIdx) : '';
      return isRootSite ? (`/InnovaLab${query}`) : (`#InnovaLab${query}`);
    }
    if (isRootSite && window.location.pathname.toLowerCase() === '/innovalab') {
      return '/' + raw;
    }
    return raw;
  }

  restoreInitialRoute(fromPopState = false) {
    const pathLower = (window.location.pathname || '').toLowerCase();
    if (pathLower === '/innovalab' && (!window.location.hash || window.location.hash === '#')) {
      this.navigate('projects', {}, false);
      if (window.ProjectsView) {
        window.ProjectsView.viewMode = 'list';
        const navEl = document.getElementById('main-navbar');
        if (navEl) navEl.style.display = 'flex';
        document.body.classList.add('projects-pure-white-theme');
        window.ProjectsView.render();
      }
      return true;
    }
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      const cleanHash = hash.replace(/^#/, '');
      const [viewPart, queryPart] = cleanHash.split('?');
      const params = {};
      if (queryPart) {
        const usp = new URLSearchParams(queryPart);
        for (const [k, v] of usp.entries()) {
          params[k] = v === 'true' ? true : (v === 'false' ? false : v);
        }
      }
      if (viewPart) {
        if (viewPart === 'join' || viewPart === 'lobby-join') {
          this.navigate('lobby-join', { pin: params.pin }, false);
          return true;
        }
        if (viewPart === 'experience' || viewPart === 'select-experience') {
          const id = params.id || params.challengeId || window.appState.challenges[0]?.id;
          const ch = (window.appState?.challenges || []).find(c => c && String(c.id) === String(id)) || window.appState?.challenges?.[0];
          if (ch) {
            this.navigate('select-experience', { challenge: ch, challengeId: ch.id, gameMode: params.gameMode || 'clasico', roomType: params.roomType || 'presented' }, false);
            return true;
          }
        }
        if (viewPart === 'admin') {
          this.navigate('admin', params, false);
          if (params.tab && window.AdminView && typeof window.AdminView.switchTab === 'function') {
            window.AdminView.switchTab(params.tab, false);
          }
          return true;
        }
        if (viewPart === 'projects' || viewPart.toLowerCase() === 'innovalab') {
          if (!fromPopState) {
            try { sessionStorage.removeItem('mentix_last_route'); } catch (e) {}
            document.body.classList.remove('projects-pure-white-theme');
            const navEl = document.getElementById('main-navbar');
            if (navEl) navEl.style.display = 'flex';
            try { history.replaceState({ mentix: true, view: 'home', params: {} }, '', '#home'); } catch (e) {}
            this.navigate('home', {}, false);
            return true;
          }
          this.navigate('projects', params, false);
          if (window.ProjectsView) {
            if (params.hub && window.ProjectHub) {
              window.ProjectHub.open(params.hub, params.tab || 'home', false);
            } else if (params.landing) {
              window.ProjectsView.openProjectLanding(params.landing, false);
            } else if (params.mode === 'join') {
              window.ProjectsView.openJoinProjectModal('', false);
            } else if (params.wizard && window.ProjectWizard) {
              window.ProjectWizard.openWizard(params.wizard, Number(params.step) || null, true, false);
            } else {
              window.ProjectsView.viewMode = 'list';
              const navEl = document.getElementById('main-navbar');
              if (navEl) navEl.style.display = 'flex';
              document.body.classList.add('projects-pure-white-theme');
              window.ProjectsView.render();
            }
          }
          return true;
        }
        if (viewPart === 'game' || viewPart === 'leaderboard' || viewPart === 'podium') {
          const hasActiveExam = !!(
            (window.GameView && window.GameView.challenge) ||
            (window.InstitutionalExamView && window.InstitutionalExamView.challenge) ||
            (window.AntiCheatEngine && window.AntiCheatEngine.isActive)
          );
          if (!hasActiveExam && this.booting) {
            this.showExamExitedScreen();
            return true;
          }
          if (!hasActiveExam) {
            return true;
          }
        }
        this.navigate(viewPart, params, false);
        return true;
      }
    }

    if (fromPopState) {
      this.navigate('home', {}, false);
      return true;
    }

    // Si no hay hash, restaurar la última vista desde sessionStorage
    try {
      const saved = sessionStorage.getItem('mentix_last_route');
      if (saved) {
        const route = JSON.parse(saved);
        if (route && route.view) {
          if (route.view === 'projects') {
            try { sessionStorage.removeItem('mentix_last_route'); } catch (e) {}
            this.navigate('home', {}, false);
            return true;
          }
          const hasActiveExamSaved = !!(
            (window.GameView && window.GameView.challenge) ||
            (window.InstitutionalExamView && window.InstitutionalExamView.challenge) ||
            (window.AntiCheatEngine && window.AntiCheatEngine.isActive)
          );
          if ((route.view === 'game' || route.view === 'leaderboard' || route.view === 'podium') && !hasActiveExamSaved) {
            this.showExamExitedScreen();
            return true;
          }
          this.navigate(route.view, route.params || {}, false);
          return true;
        }
      }
    } catch (e) {}

    return false;
  }

  pushSubState(stateObj, hash, replace = false) {
    if (this._isPopStateNav) return;
    try {
      const payload = { mentix: true, ...(stateObj || {}) };
      const rawTarget = hash || window.location.hash || ('#' + (payload.view || this.currentView || 'home'));
      const targetUrl = this.formatRouteUrl(rawTarget);
      const curUrl = window.location.pathname + window.location.search + window.location.hash;
      if (replace || curUrl === targetUrl || window.location.hash === targetUrl) {
        history.replaceState(payload, '', targetUrl);
      } else {
        history.pushState(payload, '', targetUrl);
      }
      sessionStorage.setItem('mentix_last_route', JSON.stringify({
        view: payload.view || this.currentView,
        params: payload.params || {},
        subState: payload
      }));
    } catch (e) {}
  }

  applyHistoryState(state) {
    this._isPopStateNav = true;
    try {
      // Cerrar cualquier modal/overlay flotante si el estado al que retrocedemos no es ese modal
      if (!state || state.subMode !== 'hub') {
        const hubEl = document.getElementById('phub-overlay');
        if (hubEl) {
          if (window.ProjectHub && typeof window.ProjectHub.close === 'function') window.ProjectHub.close(false);
          else hubEl.remove();
        }
      }
      if (!state || state.subMode !== 'join') {
        const joinModal = document.getElementById('project-join-modal');
        if (joinModal) joinModal.remove();
      }
      // Si salimos de un examen/juego en curso al retroceder, detener temporizadores activos
      if (this.currentView === 'game' && (!state || state.view !== 'game')) {
        try {
          if (window.GameView && typeof window.GameView.stopTimer === 'function') window.GameView.stopTimer();
          if (window.GameView && window.GameView.timerInterval) {
            clearInterval(window.GameView.timerInterval);
            window.GameView.timerInterval = null;
          }
        } catch (e) {}
      }

      if (state && state.mentix) {
        if (state.subMode === 'hub' && state.projectId && window.ProjectHub) {
          if (state.view && this.currentView !== state.view) {
            this.navigate(state.view, state.params || {}, false);
          }
          window.ProjectHub.open(state.projectId, state.tab || 'home', false);
          return;
        }
        if (state.view === 'admin') {
          if (this.currentView !== 'admin') {
            this.navigate('admin', state.params || {}, false);
          }
          if (state.tab && window.AdminView && typeof window.AdminView.switchTab === 'function') {
            window.AdminView.switchTab(state.tab, false);
          }
          return;
        }
        if (state.view === 'projects') {
          if (this.currentView !== 'projects') {
            this.navigate('projects', {}, false);
          }
          if (window.ProjectsView) {
            if (state.subMode === 'landing' && state.projectId) {
              window.ProjectsView.openProjectLanding(state.projectId, false);
            } else if (state.subMode === 'join') {
              window.ProjectsView.openJoinProjectModal('', false);
            } else if (state.subMode === 'wizard' && window.ProjectWizard) {
              const targetStep = Number(state.step) || 1;
              if (window.ProjectsView.viewMode === 'wizard' && window.ProjectWizard.draft && (!state.projectId || String(window.ProjectWizard.draft.id) === String(state.projectId))) {
                window.ProjectWizard.goToStep(targetStep, false);
              } else {
                window.ProjectWizard.openWizard(state.projectId || null, targetStep, true, false);
              }
            } else {
              window.ProjectsView.viewMode = 'list';
              document.body.classList.add('projects-pure-white-theme');
              window.ProjectsView.render();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }
          return;
        }
        if (state.view) {
          this.navigate(state.view, state.params || {}, false);
          return;
        }
      }
      // Si no hay state explícito, reconstruir exactamente desde el hash actual del navegador
      this.restoreInitialRoute(true);
    } finally {
      setTimeout(() => { this._isPopStateNav = false; }, 50);
    }
  }

  setupGlobalEvents() {
    window.addEventListener('popstate', (event) => {
      this._lastPopStateAt = Date.now();
      this.applyHistoryState(event.state);
    });

    window.addEventListener('hashchange', () => {
      // Evitar doble disparo cuando el cambio vino del botón atrás/adelante (popstate)
      if (this._isPopStateNav || (Date.now() - (this._lastPopStateAt || 0)) < 150) return;
      this.restoreInitialRoute(true);
    });

    // Sincronización global automática con cooldown de 5 minutos para no saturar Log Ingestion ni Egress en Supabase
    const runThrottledSync = (force = false) => {
      const now = Date.now();
      if (!force && (now - (this._lastFocusSyncAt || 0) < 300000)) return;
      this._lastFocusSyncAt = now;
      this.syncChallengesWithCloud();
      this.syncAdminGroupsWithCloud();
      this.syncCategoriesWithCloud();
      if (window.ProjectsView && typeof window.ProjectsView.syncHeroBannerFromCloud === 'function') {
        window.ProjectsView.syncHeroBannerFromCloud().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        runThrottledSync(false);
      }
    });

    window.addEventListener('focus', () => {
      runThrottledSync(false);
    });

    // Si el anfitrion cierra la pestana o recarga, cerrar la sala inmediatamente para todos los jugadores
    const handleHostTabExit = () => {
      try {
        const re = window.realtimeEngine;
        if (re && re.isHost && re.currentRoom && !re.roomClosed &&
            ['lobby-host', 'game', 'leaderboard', 'podium'].includes(this.currentView)) {
          re.closeRoomAsHost();
        }
      } catch (e) {}
    };
    window.addEventListener('pagehide', handleHostTabExit);
    window.addEventListener('beforeunload', handleHostTabExit);

    setInterval(() => {
      // Evitar consumo excesivo en Vercel: solo sincronizar en segundo plano cada 3 minutos si no hay Realtime directo
      if (document.visibilityState === 'visible' && !window.supabaseService?.isConnected && (this.currentView === 'home' || this.currentView === 'projects' || this.currentView === 'admin')) {
        this.syncChallengesWithCloud();
        this.syncAdminGroupsWithCloud();
      }
    }, 180000);
  }

  isGuest() {
    const u = window.appState && window.appState.currentUser;
    return !!(u && (u.isGuest || u.username === 'invitado'));
  }

  guestBlocked(msg) {
    alert(msg || '🔒 Los invitados tienen acceso limitado. Regístrate o inicia sesión para continuar.');
    this.openAuthModal('register');
  }

  navigate(viewName, params = {}, pushToHistory = true) {
    // 🛡️ Si salimos de la vista de examen ('game'), apagar inmediatamente el Antitrampa, barra de espectador y reloj global
    if (viewName !== 'game') {
      if (window.AntiCheatEngine && typeof window.AntiCheatEngine.stop === 'function') {
        window.AntiCheatEngine.stop();
      }
      if (window.GameView && typeof window.GameView.stopGlobalExamTimer === 'function') {
        window.GameView.stopGlobalExamTimer();
      }
    }
    // Invitados: pueden ver home, explore y projects (modo solo lectura y landing pages).
    // Solo bloqueados de crear cuestionarios ('creator') y hostear salas ('lobby-host')
    if (this.isGuest() && ['creator', 'lobby-host'].includes(viewName)) {
      if (this.booting) {
        viewName = 'home';
      } else {
        this.guestBlocked('🔒 Los invitados no pueden crear cuestionarios ni salas. Regístrate o inicia sesión.');
        return;
      }
    }
    // Si el anfitrion abandona la sala (lobby, juego o resultados), se cierra para todos los jugadores
    try {
      const hostViews = ['lobby-host', 'game', 'leaderboard', 'podium'];
      const re = window.realtimeEngine;
      if (re && re.isHost && re.currentRoom && !re.roomClosed &&
          hostViews.includes(this.currentView) && !hostViews.includes(viewName)) {
        re.closeRoomAsHost();
      }
    } catch (e) {}

    if (pushToHistory) {
      this.historyStack.push(viewName);
    }
    this.currentView = viewName;

    // Guardar para que al presionar F5 siempre se conserve la misma pestaña
    try {
      sessionStorage.setItem('mentix_last_route', JSON.stringify({ view: viewName, params: params || {} }));
    } catch (e) {}

    // Sincronizar historial real del navegador (pushState) para que la flecha atrás/adelante de Chrome
    // retroceda paso a paso dentro de todo Mentix (exámenes, juegos, creador, perfil, admin, proyectos, etc.)
    try {
      const safeParams = {};
      if (params && typeof params === 'object') {
        ['id', 'edit', 'pin', 'tab', 'mode', 'landing', 'wizard', 'step', 'editId', 'challengeId', 'gameMode', 'roomType'].forEach(k => {
          if (params[k] !== undefined && params[k] !== null && typeof params[k] !== 'object') {
            safeParams[k] = params[k];
          }
        });
        if (params.challenge && params.challenge.id && !safeParams.challengeId) {
          safeParams.challengeId = params.challenge.id;
        }
      }
      let hash = '#' + viewName;
      const hashId = safeParams.id || safeParams.challengeId || safeParams.editId;
      if (hashId) hash += '?id=' + encodeURIComponent(hashId);
      if (safeParams.edit) hash += (hash.includes('?') ? '&' : '?') + 'edit=true';
      if (safeParams.pin) hash += (hash.includes('?') ? '&' : '?') + 'pin=' + encodeURIComponent(safeParams.pin);
      if (safeParams.tab) hash += (hash.includes('?') ? '&' : '?') + 'tab=' + encodeURIComponent(safeParams.tab);
      const statePayload = {
        mentix: true,
        view: viewName,
        tab: viewName === 'admin' ? (safeParams.tab || window.AdminView?.activeTab || 'dashboard') : safeParams.tab,
        subMode: viewName === 'projects' ? (window.ProjectsView?.viewMode || 'list') : undefined,
        params: safeParams
      };
      const targetUrl = this.formatRouteUrl(hash);
      const curUrl = window.location.pathname + window.location.search + window.location.hash;
      if (pushToHistory && !this._isPopStateNav && curUrl !== targetUrl && window.location.hash !== targetUrl) {
        history.pushState(statePayload, '', targetUrl);
      } else {
        history.replaceState(statePayload, '', targetUrl);
      }
    } catch (e) {}

    // Ocultar todas las vistas
    document.querySelectorAll('.app-view').forEach(v => {
      v.classList.remove('active');
    });

    // Control de tema totalmente blanco exclusivo para la vista de proyectos
    if (viewName === 'projects') {
      const isProjectsView = (window.ProjectsView && (window.ProjectsView.viewMode === 'wizard' || window.ProjectsView.viewMode === 'join'));
      if (isProjectsView) {
        document.body.classList.remove('projects-pure-white-theme');
      } else {
        document.body.classList.add('projects-pure-white-theme');
      }
    } else {
      document.body.classList.remove('projects-pure-white-theme');
    }

    // Controlar visibilidad del navbar principal: visible en Inicio/paneles y oculto en examen, juego, creador y diapositivas
    const navEl = document.getElementById('main-navbar');
    if (navEl) {
      const hideNavViews = ['game', 'creator', 'slides-poll', 'presentation', 'group-register', 'lobby-join', 'lobby-host', 'leaderboard', 'podium'];
      if (hideNavViews.includes(viewName)) {
        navEl.style.setProperty('display', 'none', 'important');
      } else {
        navEl.style.setProperty('display', 'flex', 'important');
        navEl.style.setProperty('background', '#0b0f1e', 'important');
        navEl.style.setProperty('background-color', '#0b0f1e', 'important');
        navEl.style.visibility = 'visible';
        navEl.style.opacity = '1';
      }
      this.updateNavbar();
    }

    switch (viewName) {
      case 'home':
        document.getElementById('view-home')?.classList.add('active');
        window.HomeView.render();
        this.syncChallengesWithCloud();
        break;

      case 'creator':
        document.getElementById('view-creator')?.classList.add('active');
        if (params.editId || params.challenge) {
          // Editar un reto existente por id o por objeto pasado
          let challengeToEdit = params.challenge || null;
          if (!challengeToEdit && params.editId) {
            const idStr = String(params.editId).trim();
            challengeToEdit = (window.appState?.challenges || []).find(c => c && String(c.id).trim() === idStr)
              || (window.appState?.projects || []).find(c => c && String(c.id).trim() === idStr);
            if (!challengeToEdit && typeof DEFAULT_CHALLENGES !== 'undefined') {
              challengeToEdit = DEFAULT_CHALLENGES.find(c => c && String(c.id).trim() === idStr);
            }
          }

          const u = window.appState?.currentUser;
          const uRole = String(u?.role || '').toLowerCase().trim();
          const isAdmin = uRole === 'admin' || uRole === 'administrador' || u?.isAdmin === true || Boolean(window.AdminView && window.AdminView.isAdminAuditing);

          if (challengeToEdit && !isAdmin && !this.isChallengeOwner(challengeToEdit)) {
            alert('🚫 Solo el creador de este cuestionario o el administrador tienen permiso para editarlo.');
            this.navigate('home');
            return;
          }

          if (window.CreatorView) {
            window.CreatorView._fromTeacher = (params.fromTeacher === true || ['teacher', 'profesor', 'docente'].includes(uRole));
            window.CreatorView._fromAdmin = (params.fromAdmin === true || ['admin', 'administrador'].includes(uRole));
            window.CreatorView.render(challengeToEdit || null);
          }
        } else {
          // Crear un nuevo reto desde cero:
          // Si no hay reto actual o si el que está en el creador ya está publicado/guardado, reiniciar el formulario
          if (window.CreatorView) {
            const currentC = window.CreatorView.currentChallenge;
            const isAlreadyPublished = currentC && (window.appState.challenges || []).some(item => String(item.id).trim() === String(currentC.id).trim());
            if (!currentC || isAlreadyPublished) {
              window.CreatorView.resetForm(null);
            }
            window.CreatorView._fromTeacher = (params.fromTeacher === true);
            window.CreatorView._fromAdmin = (params.fromAdmin === true);
            window.CreatorView.render();
          }
        }
        break;

      case 'select-experience':
        document.getElementById('view-experience')?.classList.add('active');
        {
          const expId = params.challenge?.id || params.challengeId || params.id;
          const expChallenge = params.challenge
            || (expId ? (window.appState?.challenges || []).find(c => c && String(c.id) === String(expId)) : null)
            || window.ExperienceView?.currentChallenge
            || window.appState?.challenges?.[0];
          if (expChallenge) {
            window.ExperienceView.render(expChallenge, params.gameMode || 'clasico', params.roomType || 'presented');
          } else {
            this.navigate('home', {}, false);
          }
        }
        break;

      case 'lobby-host':
        document.getElementById('view-lobby')?.classList.add('active');
        {
          const hostId = params.challenge?.id || params.challengeId || params.id;
          const hostChallenge = params.challenge
            || (hostId ? (window.appState?.challenges || []).find(c => c && String(c.id) === String(hostId)) : null)
            || window.LobbyView?.pendingChallenge
            || window.ExperienceView?.currentChallenge
            || window.realtimeEngine?.currentRoom?.challenge
            || window.appState?.challenges?.[0];
          if (hostChallenge) {
            const cleanRoomType = (params.roomType === 'normal') ? 'normal' : 'presented';
            window.LobbyView.initHost(hostChallenge, params.gameMode || 'clasico', params.modeConfig || {}, params.rosterConfig || null, cleanRoomType);
          } else {
            this.navigate('home', {}, false);
          }
        }
        break;

      case 'lobby-join':
        document.getElementById('view-lobby')?.classList.add('active');
        window.LobbyView.initJoin(params.pin || '');
        break;

      case 'group-register':
        document.getElementById('view-group-register')?.classList.add('active');
        if (params && params.reset !== false && !this.groupWiz) this.resetGroupWizard();
        else if (params && params.code) {
          this.resetGroupWizard();
          this.groupWiz.code = String(params.code);
        }
        this.renderGroupWizard();
        break;

      case 'game':
        document.getElementById('view-game')?.classList.add('active');
        break;

      case 'leaderboard':
        document.getElementById('view-leaderboard')?.classList.add('active');
        break;

      case 'podium':
        document.getElementById('view-podium')?.classList.add('active');
        break;

      case 'profile':
        document.getElementById('view-profile')?.classList.add('active');
        window.ProfileView.render();
        break;

      case 'teacher':
        const rTeacher = (window.appState?.currentUser?.role || '').toLowerCase().trim();
        if (rTeacher === 'student' || rTeacher === 'estudiante') {
          alert('🚫 Acceso exclusivo para docentes y administradores.');
          this.navigate('home');
          return;
        }
        document.getElementById('view-teacher')?.classList.add('active');
        window.TeacherView.render();
        break;

      case 'admin':
        document.getElementById('view-admin')?.classList.add('active');
        window.AdminView.render();
        this.syncChallengesWithCloud();
        break;

      case 'ranking':
        document.getElementById('view-ranking')?.classList.add('active');
        window.RankingView.render();
        break;

      case 'projects':
        document.getElementById('view-projects')?.classList.add('active');
        if (window.ProjectsView) {
          if (params?.returnToStudentCreate || params?.viewMode === 'create') {
            window.ProjectsView.returnToStudentCreateStep2(params?.cleanUpProjectId);
            break;
          } else if (params?.viewMode) {
            window.ProjectsView.viewMode = params.viewMode;
          } else if (window.ProjectsView.viewMode !== 'create') {
            window.ProjectsView.viewMode = 'list';
          }
          window.ProjectsView.render();
        }
        this.syncChallengesWithCloud();
        break;

      case 'presentation':
        document.getElementById('view-presentation')?.classList.add('active');
        if (window.PresentationView) window.PresentationView.render(params);
        break;

      case 'slides-poll':
        document.getElementById('view-slides-poll')?.classList.add('active');
        if (window.SlidesPollView) window.SlidesPollView.render(params);
        break;

      case 'video':
        document.getElementById('view-video')?.classList.add('active');
        if (window.VideoProjectView) window.VideoProjectView.render(params);
        break;

      case 'document':
        document.getElementById('view-document')?.classList.add('active');
        if (window.DocumentProjectView) window.DocumentProjectView.render(params);
        break;

      case 'url':
        document.getElementById('view-url')?.classList.add('active');
        if (window.UrlProjectView) window.UrlProjectView.render(params);
        break;

      default:
        document.getElementById('view-home')?.classList.add('active');
        window.HomeView.render();
    }

    this.updateNavbar();
  }

  openPresentation(id) {
    this.navigate('presentation', { id: id, edit: false });
  }

  editPresentation(id) {
    const p = (window.appState.challenges || []).find(c => c.id === id);
    if (p && !this.isChallengeOwner(p)) {
      alert('🚫 Solo el creador de esta presentación puede editarla.');
      return;
    }
    this.navigate('presentation', { id: id, edit: true });
  }

  createPresentation() {
    this.navigate('presentation', { edit: true });
  }

  openVideo(id) {
    this.navigate('video', { id: id, edit: false });
  }

  editVideo(id) {
    const p = (window.appState.challenges || []).find(c => c.id === id);
    if (p && !this.isChallengeOwner(p)) {
      alert('🚫 Solo el creador de esta video clase puede editarla.');
      return;
    }
    this.navigate('video', { id: id, edit: true });
  }

  createVideo() {
    this.navigate('video', { edit: true });
  }

  openDocument(id) {
    this.navigate('document', { id: id, edit: false });
  }

  editDocument(id) {
    const p = (window.appState.challenges || []).find(c => c.id === id);
    if (p && !this.isChallengeOwner(p)) {
      alert('🚫 Solo el creador de este documento puede editarlo.');
      return;
    }
    this.navigate('document', { id: id, edit: true });
  }

  createDocument() {
    this.navigate('document', { edit: true });
  }

  openUrl(id) {
    this.navigate('url', { id: id, edit: false });
  }

  editUrl(id) {
    const p = (window.appState.challenges || []).find(c => c.id === id);
    if (p && !this.isChallengeOwner(p)) {
      alert('🚫 Solo el creador de este recurso web puede editarlo.');
      return;
    }
    this.navigate('url', { id: id, edit: true });
  }

  createUrl() {
    this.navigate('url', { edit: true });
  }

  updateNavbar() {
    const user = window.appState.currentUser;
    const userSlot = document.getElementById('nav-user-slot');
    const teacherLink = document.getElementById('nav-teacher-link');
    const adminLink = document.getElementById('nav-admin-link');
    const projectsLink = document.getElementById('nav-projects-link');

    const clean = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const isMelisa = user && (clean(user.name) === 'melisa' || clean(user.username) === 'melisa' || clean(user.email) === 'meli030814abc@gmail.com' || clean(user.email).startsWith('melisa'));
    const roleLower = clean(user?.role);

    // 1. ¿Es Administrador genuino?
    const isAdmin = isMelisa || (roleLower === 'admin' || roleLower === 'administrador');

    // 2. ¿Es Docente / Profesor genuino?
    const isTeacher = !isAdmin && (roleLower === 'teacher' || roleLower === 'profesor' || roleLower === 'docente');

    // 3. Todo usuario que no sea Admin ni Docente es ESTUDIANTE
    const isStudent = !isAdmin && !isTeacher;

    if (isStudent) {
      if (user) user.isAdmin = false;
      try { localStorage.removeItem('mentix_admin_override'); } catch (e) {}
    }

    // En la barra de navegación: "Inicio", "Unirse a un código" y "Proyectos" visibles para estudiantes y todos los usuarios
    if (projectsLink) {
      projectsLink.style.removeProperty('display');
      projectsLink.style.display = 'inline-flex';
    }

    if (teacherLink) {
      if (!isStudent && (isTeacher || isAdmin)) {
        teacherLink.style.removeProperty('display');
        teacherLink.style.display = 'inline-flex';
      } else {
        teacherLink.style.setProperty('display', 'none', 'important');
      }
    }

    if (adminLink) {
      if (!isStudent && isAdmin) {
        adminLink.style.removeProperty('display');
        adminLink.style.display = 'inline-flex';
      } else {
        adminLink.style.setProperty('display', 'none', 'important');
      }
    }

    if (userSlot) {
      if (user) {
        userSlot.innerHTML = `
          <button class="btn btn-outline" style="padding: 0.22rem 0.85rem 0.22rem 0.3rem; border-radius: 9999px; gap: 0.5rem;" onclick="window.appRouter.navigate('profile')">
            <span style="display:inline-flex; align-items:center;">${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon(user, 38) : user.avatar}</span>
            <span style="font-weight: 700; font-size: 0.9rem;">${user.isGuest ? 'Invitado' : user.name}</span>
            <span class="badge-tag" style="background: ${user.isGuest ? 'rgba(148,163,184,0.2)' : 'rgba(0,245,212,0.15)'}; color: ${user.isGuest ? '#94a3b8' : 'var(--neon-cyan)'}; font-size: 0.7rem; padding: 0.15rem 0.4rem;">
              ${user.isGuest ? 'Anónimo' : `Niv. ${user.level}`}
            </span>
          </button>
        `;
      } else {
        userSlot.innerHTML = `
          <button class="btn btn-primary" style="padding: 0.45rem 1rem;" onclick="window.appRouter.openAuthModal('login')">
            <span>👤</span> Entrar
          </button>
        `;
      }
    }
  }

  // Modos de Juego
  resolveChallenge(challengeOrId) {
    if (!challengeOrId) return null;
    if (typeof challengeOrId === 'object' && challengeOrId.title) return challengeOrId;
    const idStr = String(typeof challengeOrId === 'object' ? (challengeOrId.id || '') : challengeOrId).trim();
    if (!idStr) return null;
    let found = (window.appState?.challenges || []).find(item => item && String(item.id).trim() === idStr)
      || (window.appState?.projects || []).find(item => item && String(item.id).trim() === idStr);
    if (!found && typeof DEFAULT_CHALLENGES !== 'undefined') {
      found = DEFAULT_CHALLENGES.find(item => item && String(item.id).trim() === idStr);
    }
    return found || null;
  }

  async startSinglePlayer(challengeId, options = {}) {
    let c = this.resolveChallenge(challengeId);
    if (!c && window.ExperienceView?.currentChallenge) c = window.ExperienceView.currentChallenge;
    if (!c && window.LobbyView?.pendingChallenge) c = window.LobbyView.pendingChallenge;
    if (!c && Array.isArray(window.appState?.challenges) && window.appState.challenges.length > 0 && !challengeId) {
      c = window.appState.challenges[0];
    }
    if (!c) {
      alert('⚠️ No se encontró la información del cuestionario para iniciar la prueba.');
      return;
    }

    // Seguridad: Validar control de acceso institucional (cliente + backend)
    if (!this.canUserAccessChallenge(c, window.appState?.currentUser)) {
      alert('🚫 No tienes acceso autorizado a este cuestionario.');
      this.navigate('home');
      return;
    }
    const serverCheck = await this.verifyExamAccessOnServer(c.id);
    if (serverCheck && serverCheck.allowed === false) {
      alert('🚫 ' + (serverCheck.error || 'No tienes acceso autorizado a este cuestionario.'));
      this.navigate('home');
      return;
    }

    const isOwner = this.isChallengeOwner(c);
    const mode = c.accessMode || (c.isPublic === false ? 'private' : 'public');

    if (!isOwner) {
      // Validar fecha límite de la asignatura/grupo en universidades
      const insts = Array.isArray(window.appState?.institutions) ? window.appState.institutions : [];
      for (const inst of insts) {
        const subjs = Array.isArray(inst?.subjects) ? inst.subjects : [];
        const matchedSubj = subjs.find(s => s && (s.examId === c.id || (Array.isArray(s.examIds) && s.examIds.includes(c.id))));
        const endVal = matchedSubj?.closeDate || matchedSubj?.endDate || matchedSubj?.fechaFin || inst?.closeDate || c.examEndDate || c.closeDate;
        if (endVal && !Number.isNaN(new Date(endVal).getTime()) && Date.now() > new Date(endVal).getTime()) {
          const reason = `🔒 Examen bloqueado.\n\nRazón: La fecha límite programada para esta asignatura${matchedSubj?.name ? ' (' + matchedSubj.name + ')' : ''} venció el ${new Date(endVal).toLocaleString()}.`;
          alert(reason);
          return;
        }
      }
      if (c.examStartDate && Date.now() < new Date(c.examStartDate).getTime()) {
        alert(`📅 Este examen aún no está abierto.\n\nFecha de inicio: ${new Date(c.examStartDate).toLocaleString()}`);
        return;
      }
      if (c.examEndDate && Date.now() > new Date(c.examEndDate).getTime()) {
        alert(`⌛ El plazo de este examen ya finalizó.\n\nFecha de cierre: ${new Date(c.examEndDate).toLocaleString()}`);
        return;
      }
    }

    const isAssigned = this.isExamAssignedToUser(c, window.appState.currentUser);

    if (!isOwner && !options.fromGroup && !isAssigned) {
      if (mode === 'private') {
        alert('🔒 Este cuestionario es privado: solo el creador puede ver el cuestionario.');
        return;
      }
      if (mode === 'room_only') {
        alert('🔑 Acceso por código de sala: los usuarios que tengan el código pueden entrar a la sala, pero no pueden ver el cuestionario.');
        return;
      }
      if (mode === 'temporary' && c.expiresAt && Date.now() > new Date(c.expiresAt).getTime()) {
        alert('⌛ Este cuestionario era temporal y ya no se encuentra disponible.');
        return;
      }
      if (mode === 'private_code') {
        const entered = prompt('🛡️ Este cuestionario es Privado con código o enlace.\n\n⚠️ Importante: en el modo 5, sin el código o el enlace no se puede entrar ni ver el cuestionario.\n\nIngresa el código de acceso autorizado:');
        if (!entered || entered.trim() !== String(c.accessCode || '').trim()) {
          alert('❌ Código de acceso incorrecto. Sin el código o el enlace no se puede entrar ni ver el cuestionario. 🔐');
          return;
        }
      }
    }

    this.navigate('game');
    const isInstitutionalExam = !!(
      c.isInstitutionalExclusive ||
      c.accessMode === 'institutional_exclusive' ||
      c.examFormat === 'institutional_eval' ||
      (typeof this.isChallengeInstitutionalExclusive === 'function' && this.isChallengeInstitutionalExclusive(c))
    );
    if (isInstitutionalExam && window.InstitutionalExamView && typeof window.InstitutionalExamView.start === 'function') {
      window.InstitutionalExamView.start(c, options);
      return;
    }
    window.GameView.initSolo(c, options.gameMode || 'clasico', options);
  }

  showExamExitedScreen() {
    // Limpiar cualquier estado residual de antitrampa, pantalla completa o ruta rota
    try {
      if (window.AntiCheatEngine && typeof window.AntiCheatEngine.stop === 'function') {
        window.AntiCheatEngine.stop();
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      sessionStorage.removeItem('mentix_last_route');
    } catch (e) {}

    this.currentView = 'game';
    document.querySelectorAll('.app-view').forEach(v => v.classList.remove('active'));
    const nav = document.getElementById('main-navbar');
    if (nav) {
      nav.style.display = 'flex';
      nav.style.visibility = 'visible';
      nav.style.opacity = '1';
    }
    if (nav) nav.style.display = 'flex';
    document.body.classList.remove('projects-pure-white-theme');

    const curU = window.appState?.currentUser;
    const curRole = String(curU?.role || '').toLowerCase().trim();
    const isStu = !!curU && !['teacher', 'docente', 'profesor', 'admin', 'administrador'].includes(curRole) && curU.isAdmin !== true;
    const container = document.getElementById('view-game');
    if (!container || isStu) {
      this.navigate('home', {}, true);
      return;
    }
    container.classList.add('active');
    container.innerHTML = `
      <div style="min-height: calc(100vh - 90px); display: flex; align-items: center; justify-content: center; padding: 1.5rem;">
        <div style="width: 100%; max-width: 520px; background: #ffffff; border-radius: 28px; padding: 2.5rem 2rem; text-align: center; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16); border: 2px solid #e2e8f0; color: #0f172a;">
          <div style="width: 92px; height: 92px; margin: 0 auto 1.25rem; border-radius: 26px; background: linear-gradient(135deg, #fef3c7, #fce7f3); display: flex; align-items: center; justify-content: center; font-size: 3.1rem; box-shadow: 0 12px 26px rgba(245, 158, 11, 0.22);">
            😅
          </div>
          <h1 style="font-size: 1.85rem; font-weight: 950; margin: 0 0 0.65rem 0; color: #0f172a; line-height: 1.2;">
            ¡Ups! Saliste del examen
          </h1>
          <p style="font-size: 0.98rem; color: #475569; line-height: 1.55; margin: 0 0 1.85rem 0;">
            Al refrescar o recargar la página se cerró la sesión actual del examen para evitar bloqueos o errores. Puedes volver al inicio cuando quieras.
          </p>
          <button
            type="button"
            onclick="try { sessionStorage.removeItem('mentix_last_route'); } catch(e) {} window.appRouter.navigate('home');"
            style="display: inline-flex; align-items: center; justify-content: center; gap: 0.55rem; padding: 0.9rem 2rem; border-radius: 999px; border: none; background: linear-gradient(135deg, #0d9488, #2563eb); color: #ffffff; font-size: 1rem; font-weight: 900; cursor: pointer; box-shadow: 0 10px 24px rgba(37, 99, 235, 0.32); transition: transform 0.18s ease;"
            onmouseover="this.style.transform='translateY(-2px)'"
            onmouseout="this.style.transform='none'"
          >
            <span>🏠</span>
            <span>Volver a inicio</span>
          </button>
        </div>
      </div>
    `;
  }

  openPresentExamModal(challengeId) {
    if (this.isGuest()) { this.guestBlocked(); return; }
    let c = this.resolveChallenge(challengeId);
    if (!c && Array.isArray(window.appState?.challenges) && window.appState.challenges.length > 0) {
      c = window.appState.challenges[0];
    }
    if (!c) {
      alert('⚠️ No se encontró el examen seleccionado.');
      return;
    }

    const existing = document.getElementById('present-exam-mode-modal');
    if (existing) existing.remove();

    const safeTitle = String(window.fixMojibake ? window.fixMojibake(c.title || 'Examen') : (c.title || 'Examen'))
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeId = String(c.id).replace(/'/g, "\\'");

    const overlay = document.createElement('div');
    overlay.id = 'present-exam-mode-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:10050; background:rgba(15,23,42,0.72); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:1rem; animation:fadeIn 0.2s ease;';
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

    overlay.innerHTML = `
      <style>
        .pem-card {
          width: 100%;
          max-width: 780px;
          background: #ffffff;
          border-radius: 26px;
          overflow: hidden;
          box-shadow: 0 28px 70px rgba(15, 23, 42, 0.38);
          border: 2px solid #e2e8f0;
          color: #0f172a;
        }
        .pem-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1.15rem 1.5rem;
          background: linear-gradient(135deg, #f0fdfa, #eff6ff, #fdf2f8);
          border-bottom: 2px solid #e2e8f0;
        }
        .pem-split {
          display: grid;
          grid-template-columns: 1fr 1fr;
          position: relative;
        }
        .pem-panel {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 2.1rem 1.6rem 1.85rem;
          cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease;
          border: none;
          background: #ffffff;
          font-family: inherit;
          position: relative;
        }
        .pem-panel-left {
          border-right: 2px solid #e2e8f0;
        }
        .pem-panel-left:hover {
          background: linear-gradient(180deg, #fff1f2 0%, #ffffff 100%);
        }
        .pem-panel-right:hover {
          background: linear-gradient(180deg, #eff6ff 0%, #ffffff 100%);
        }
        .pem-icon-box {
          width: 106px;
          height: 106px;
          border-radius: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 3.4rem;
          margin-bottom: 1.25rem;
          transition: transform 0.22s ease;
        }
        .pem-panel:hover .pem-icon-box {
          transform: translateY(-4px) scale(1.05);
        }
        .pem-divider-bar {
          width: 100%;
          height: 2px;
          background: #e2e8f0;
          margin: 1.15rem 0 1rem;
        }
        .pem-title {
          font-size: 1.25rem;
          font-weight: 900;
          color: #0f172a;
          margin: 0 0 0.55rem 0;
          line-height: 1.25;
        }
        .pem-desc {
          font-size: 0.88rem;
          color: #475569;
          line-height: 1.5;
          margin: 0 0 1.25rem 0;
          max-width: 300px;
        }
        .pem-cta {
          padding: 0.65rem 1.3rem;
          border-radius: 999px;
          font-weight: 850;
          font-size: 0.88rem;
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
        }
        @media (max-width: 640px) {
          .pem-split { grid-template-columns: 1fr; }
          .pem-panel-left { border-right: none; border-bottom: 2px solid #e2e8f0; }
          .pem-panel { padding: 1.4rem 1.2rem; }
          .pem-icon-box { width: 80px; height: 80px; font-size: 2.5rem; margin-bottom: 0.85rem; }
        }
      </style>
      <div class="pem-card" role="dialog" aria-modal="true" aria-label="Elegir modo de presentación del examen">
        <div class="pem-header">
          <div style="min-width:0;">
            <div style="font-size:0.76rem; font-weight:800; text-transform:uppercase; letter-spacing:0.6px; color:#0f766e;">📝 Presentar examen en vivo</div>
            <div style="font-size:1.08rem; font-weight:900; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${safeTitle}</div>
          </div>
          <button type="button" onclick="document.getElementById('present-exam-mode-modal')?.remove()" style="width:36px; height:36px; border-radius:50%; border:1.5px solid #cbd5e1; background:#ffffff; color:#334155; font-size:1.05rem; font-weight:900; cursor:pointer; flex-shrink:0;">✕</button>
        </div>

        <div class="pem-split">
          <button type="button" class="pem-panel pem-panel-left" onclick="document.getElementById('present-exam-mode-modal')?.remove(); window.appRouter.hostRoom('${safeId}', 'presented')">
            <div class="pem-icon-box" style="background:linear-gradient(135deg, #fce7f3, #ede9fe); box-shadow:0 12px 26px rgba(236,72,153,0.22);">
              📺
            </div>
            <div class="pem-divider-bar"></div>
            <h3 class="pem-title">Presentar examen con preguntas</h3>
            <p class="pem-desc">
              Tú proyectas y presentas las preguntas en pantalla mientras actúas como <strong>vigía</strong> viendo respuestas y trampas en vivo.
            </p>
            <span class="pem-cta" style="background:linear-gradient(135deg, #ec4899, #8b5cf6); box-shadow:0 6px 16px rgba(236,72,153,0.32);">
              📺 Elegir con preguntas
            </span>
          </button>

          <button type="button" class="pem-panel pem-panel-right" onclick="document.getElementById('present-exam-mode-modal')?.remove(); window.appRouter.hostRoom('${safeId}', 'normal')">
            <div class="pem-icon-box" style="background:linear-gradient(135deg, #dbeafe, #ccfbf1); box-shadow:0 12px 26px rgba(37,99,235,0.22);">
              📝
            </div>
            <div class="pem-divider-bar"></div>
            <h3 class="pem-title">Presentar examen normal</h3>
            <p class="pem-desc">
              Cada estudiante hace el examen <strong>por su propia cuenta</strong> en su pantalla, y el profesor solo queda como <strong>vigía</strong> en vivo.
            </p>
            <span class="pem-cta" style="background:linear-gradient(135deg, #2563eb, #0d9488); box-shadow:0 6px 16px rgba(37,99,235,0.32);">
              📝 Elegir examen normal
            </span>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
  }

  hostRoom(challengeId, roomType = 'presented') {
    if (this.isGuest()) { this.guestBlocked(); return; }
    let c = this.resolveChallenge(challengeId);
    if (!c && Array.isArray(window.appState?.challenges) && window.appState.challenges.length > 0) {
      c = window.appState.challenges[0];
    }
    if (!c) {
      alert('⚠️ No se encontró el cuestionario seleccionado.');
      return;
    }
    const cleanRoomType = (roomType === 'normal') ? 'normal' : 'presented';
    this.selectExperience(c, 'clasico', cleanRoomType);
  }

  selectExperience(challengeId, defaultMode = 'clasico', roomType = 'presented') {
    let c = this.resolveChallenge(challengeId);
    if (!c) return;
    const cleanRoomType = (roomType === 'normal') ? 'normal' : 'presented';
    this.navigate('select-experience', { challenge: c, gameMode: defaultMode, roomType: cleanRoomType });
  }

  launchHostWithMode(challengeOrId, modeId = 'clasico', config = {}, rosterConfig = null, roomType = 'presented') {
    let c = this.resolveChallenge(challengeOrId);

    if (!c && window.LobbyView?.pendingChallenge) {
      c = window.LobbyView.pendingChallenge;
    }
    if (!c && window.ExperienceView?.currentChallenge) {
      c = window.ExperienceView.currentChallenge;
    }
    if (!c && Array.isArray(window.appState?.challenges) && window.appState.challenges.length > 0) {
      c = window.appState.challenges[0];
    }

    if (!c) {
      alert('⚠️ No se encontró la información del cuestionario para abrir la sala.');
      this.navigate('home');
      return;
    }

    const cleanRoomType = (roomType === 'normal') ? 'normal' : 'presented';
    this.navigate('lobby-host', { challenge: c, gameMode: modeId, modeConfig: config, rosterConfig: rosterConfig, roomType: cleanRoomType });
  }

  startLiveHostGame(room) {
    this.navigate('game');
    window.GameView.initHostGame(room);
  }

  startLivePlayerGame(room) {
    this.navigate('game');
    window.GameView.initPlayerGame(room);
  }

  showLeaderboard(room, isHost) {
    this.navigate('leaderboard');
    window.LeaderboardView.render(room, isHost);
  }

  saveTeacherRoomReport(room) {
    if (!room) return;
    try {
      const key = 'mentix_teacher_room_reports_v1';
      let reports = [];
      try { reports = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { reports = []; }
      if (!Array.isArray(reports)) reports = [];

      const totalQ = Number(room.totalQuestions || room.questions?.length || window.GameView?.challenge?.questions?.length || 0);
      const rawPlayers = Array.isArray(room.players) ? room.players : (room.players && typeof room.players === 'object' ? Object.values(room.players) : []);
      const sorted = [...rawPlayers].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));

      const players = sorted.map((p, idx) => {
        const correct = Number(p.correct || p.correctAnswers || 0);
        const answered = Number(p.answered || p.totalAnswered || totalQ || correct);
        const pct = totalQ > 0 ? Math.min(100, Math.round((correct / totalQ) * 100)) : (Number(p.score || 0) > 0 ? 100 : 0);
        const progress = totalQ > 0 ? Math.min(100, Math.round((answered / totalQ) * 100)) : 100;
        return {
          rank: idx + 1,
          name: p.name || 'Estudiante',
          avatar: p.avatar || '🎓',
          score: Number(p.score || 0),
          correct,
          total: totalQ,
          pct,
          grade10: (pct / 10).toFixed(1),
          progress
        };
      });

      const report = {
        id: `${room.pin || 'sala'}_${Date.now()}`,
        pin: String(room.pin || 'SALA'),
        examTitle: room.challengeTitle || room.title || window.GameView?.challenge?.title || 'Evaluación en Sala',
        hostName: room.hostName || window.appState?.currentUser?.name || 'Docente',
        hostEmail: (window.appState?.currentUser?.email || '').toLowerCase(),
        hostId: String(window.appState?.currentUser?.id || ''),
        finishedAt: new Date().toISOString(),
        totalQuestions: totalQ,
        players
      };

      const existingIdx = reports.findIndex(r => r.pin === report.pin && r.examTitle === report.examTitle);
      if (existingIdx >= 0) {
        reports[existingIdx] = report;
      } else {
        reports.unshift(report);
      }
      if (reports.length > 50) reports = reports.slice(0, 50);
      localStorage.setItem(key, JSON.stringify(reports));

      if (window.supabaseService && typeof window.supabaseService.saveRoomReport === 'function') {
        window.supabaseService.saveRoomReport(report);
      }
    } catch (e) {
      console.warn('No se pudo guardar el informe de sala:', e);
    }
  }

  showPodium(room) {
    this.saveTeacherRoomReport(room);
    this.navigate('podium');
    window.PodiumView.render(room);
  }

  restartSameChallenge() {
    if (window.GameView.challenge) {
      if (window.GameView.isSolo) {
        this.startSinglePlayer(window.GameView.challenge.id);
      } else {
        this.hostRoom(window.GameView.challenge.id);
      }
    } else {
      this.navigate('home');
    }
  }

  startChallengePreview(challengeId, options = {}) {
    const c = this.resolveChallenge(challengeId);
    if (!c) return;

    // Seguridad: Bloquear acceso directo a cuestionarios fuera del perfil autorizado
    if (!this.canUserAccessChallenge(c, window.appState?.currentUser)) {
      alert('🚫 No tienes acceso autorizado a este cuestionario.');
      this.navigate('home');
      return;
    }

    const modal = document.getElementById('preview-modal');
    const content = document.getElementById('preview-modal-body');
    if (!modal || !content) return;

    const isOwner = this.isChallengeOwner(c);
    const mode = c.accessMode || (c.isPublic === false ? 'private' : 'public');
    const scheduledMatch = this.getScheduledExamsForUser(window.appState?.currentUser)
      .find(item => item && item.exam && String(item.exam.id).trim() === String(c.id).trim());
    const isAssigned = !!scheduledMatch;

    if (!isOwner) {
      if (scheduledMatch && !scheduledMatch.isReady) {
        alert(`📅 Este examen está programado para tu grupo "${scheduledMatch.group?.name || ''}".\n\nDisponible a partir de: ${scheduledMatch.formattedDate}`);
        return;
      }
      if (c.examStartDate && Date.now() < new Date(c.examStartDate).getTime()) {
        alert(`📅 Este examen aún no está abierto.\n\nFecha de inicio: ${new Date(c.examStartDate).toLocaleString()}`);
        return;
      }
      if (c.examEndDate && Date.now() > new Date(c.examEndDate).getTime()) {
        alert(`⌛ El plazo de este examen ya finalizó.\n\nFecha de cierre: ${new Date(c.examEndDate).toLocaleString()}`);
        return;
      }
    }

    if (!isOwner && !options.fromGroup && !isAssigned) {
      if (mode === 'private') {
        alert('🔒 Este cuestionario es privado: solo el creador puede ver el cuestionario.');
        return;
      }
      if (mode === 'room_only') {
        alert('🔑 Acceso por código de sala: los usuarios que tengan el código pueden entrar a la sala, pero no pueden ver el cuestionario directamente.');
        return;
      }
      if (mode === 'temporary' && c.expiresAt && Date.now() > new Date(c.expiresAt).getTime()) {
        alert('⌛ Este cuestionario era temporal y su período de disponibilidad ha finalizado.');
        return;
      }
      if (mode === 'private_code') {
        const entered = prompt('🛡️ Este cuestionario es Privado con código o enlace.\n\n⚠️ Importante: en el modo 5, sin el código o el enlace no se puede entrar ni ver el cuestionario.\n\nIngresa el código de acceso autorizado:');
        if (!entered || entered.trim() !== String(c.accessCode || '').trim()) {
          alert('❌ Código de acceso incorrecto. Sin el código o el enlace no se puede entrar ni ver el cuestionario. 🔐');
          return;
        }
      }
    }

    const diffTag = c.difficulty === 'Fácil' ? 'tag-easy' : c.difficulty === 'Difícil' ? 'tag-hard' : 'tag-medium';
    const numQuestions = c.questions ? c.questions.length : 0;
    const estimatedXp = numQuestions * 50;

    content.innerHTML = `
      <!-- Barra superior fija de navegación -->
      <div class="preview-fullscreen-header">
        <button class="btn btn-outline" style="padding: 0.55rem 1.1rem; font-weight: 700; display: inline-flex; align-items: center; gap: 0.6rem; border-radius: var(--border-radius-md);" onclick="window.appRouter.closeModal('preview-modal')">
          <span style="font-size: 1.1rem;">←</span> <span>Volver a los Retos</span>
        </button>
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          ${isOwner ? `
            <button class="btn btn-primary" style="padding: 0.5rem 1rem; font-weight: 800; font-size: 0.88rem; display: inline-flex; align-items: center; gap: 0.4rem; border-radius: var(--border-radius-md);" onclick="window.appRouter.closeModal('preview-modal'); window.appRouter.navigate('creator', { editId: '${c.id}' })">
              <span>✏️</span> <span>Editar Reto</span>
            </button>
          ` : ''}
          <button class="btn btn-outline btn-icon" title="Cerrar" style="width: 38px; height: 38px; border-radius: 50%; font-size: 1.1rem;" onclick="window.appRouter.closeModal('preview-modal')">✕</button>
        </div>
      </div>

      <!-- Hero Banner Panorámico -->
      <div class="preview-fullscreen-hero" style="background-image: url('${c.banner || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200'}');">
        <div class="preview-hero-gradient"></div>
        <div style="position: relative; z-index: 2; max-width: 980px; width: 100%; margin: 0 auto;">
          <div style="display: flex; gap: 0.6rem; flex-wrap: wrap; margin-bottom: 1rem; align-items: center;">
            <span class="badge-tag ${diffTag}" style="font-size: 0.85rem; padding: 0.35rem 0.8rem;">${c.categoryName || 'General'}</span>
            <span class="badge-tag" style="background: rgba(0, 0, 0, 0.65); color: var(--neon-gold); border: 1px solid rgba(255, 215, 0, 0.35); font-size: 0.85rem; padding: 0.35rem 0.8rem;">
              🏆 +${estimatedXp} XP posibles
            </span>
            ${c.author ? `<span class="badge-tag" style="background: rgba(255, 255, 255, 0.12); color: var(--text-secondary); font-size: 0.85rem; padding: 0.35rem 0.8rem;">👤 Creador: ${c.author}</span>` : ''}
          </div>
          <h1 style="font-size: clamp(2rem, 4.5vw, 3.2rem); font-weight: 900; color: white; line-height: 1.15; margin: 0 0 0.5rem 0; text-shadow: 0 3px 20px rgba(0,0,0,0.85);">
            ${c.title}
          </h1>
        </div>
      </div>

      <!-- Contenedor Centralizado de Información y Acciones -->
      <div class="preview-fullscreen-container">
        <!-- Descripción -->
        <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--border-radius-lg); padding: 1.75rem 2rem; margin-bottom: 2rem; box-shadow: 0 4px 20px rgba(0,0,0,0.25);">
          <h3 style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 0.65rem; display: flex; align-items: center; gap: 0.5rem;">
            <span>📖</span> Acerca de este reto
          </h3>
          <p style="color: var(--text-secondary); font-size: 1.05rem; line-height: 1.65; margin: 0;">
            ${c.description || 'Sin descripción disponible.'}
          </p>
        </div>

        <!-- Estadísticas Clave del Reto -->
        <div class="preview-stats-grid">
          <div class="preview-stat-card">
            <div style="font-size: 0.8rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.4rem;">
              📝 Preguntas
            </div>
            <div style="font-size: 2.3rem; font-weight: 900; color: var(--neon-cyan);">
              ${numQuestions}
            </div>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">preguntas en el quiz</div>
          </div>

          <div class="preview-stat-card">
            <div style="font-size: 0.8rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.4rem;">
              ⏱️ Tiempo / Pregunta
            </div>
            <div style="font-size: 2.3rem; font-weight: 900; color: var(--neon-gold);">
              ${c.timePerQuestion === 0 ? 'Sin tiempo' : ((c.timePerQuestion || 20) + 's')}
            </div>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">segundos de límite</div>
          </div>

          <div class="preview-stat-card">
            <div style="font-size: 0.8rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.4rem;">
              ⚡ Nivel de Dificultad
            </div>
            <div style="font-size: 2.3rem; font-weight: 900; color: var(--neon-magenta);">
              ${c.difficulty || 'Medio'}
            </div>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">complejidad general</div>
          </div>

          <div class="preview-stat-card">
            <div style="font-size: 0.8rem; color: var(--text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.4rem;">
              🏆 Recompensa
            </div>
            <div style="font-size: 2.3rem; font-weight: 900; color: #10b981;">
              +${estimatedXp} XP
            </div>
            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">máxima experiencia</div>
          </div>
        </div>

        <!-- Botones de Acción para Jugar -->
        <div class="preview-actions-bar">
          ${isAssigned && !isOwner ? `
            <button class="btn btn-primary btn-lg" style="width: 100%; justify-content: center; box-shadow: 0 10px 28px rgba(16, 185, 129, 0.4); background: linear-gradient(135deg, #10b981, #059669); border: none;" onclick="window.appRouter.closeModal('preview-modal'); window.appRouter.startSinglePlayer('${c.id}', { fromGroup: true })">
              <span style="font-size: 1.6rem;">🚀</span>
              <div style="text-align: left;">
                <div style="font-size: 1.15rem; font-weight: 900;">Presentar Examen Ahora</div>
                <div style="font-size: 0.8rem; font-weight: 500; opacity: 0.92;">Tu calificación y progreso se guardarán automáticamente en tu grupo</div>
              </div>
            </button>
          ` : `
            <button class="btn btn-outline" style="border-width: 2px;" onclick="window.appRouter.closeModal('preview-modal'); window.appRouter.startSinglePlayer('${c.id}')">
              <span style="font-size: 1.6rem;">🎯</span>
              <div style="text-align: left;">
                <div style="font-size: 1.1rem; font-weight: 800;">Jugar solo</div>
                <div style="font-size: 0.78rem; font-weight: 400; opacity: 0.85;">Practica y supera tu puntuación personal</div>
              </div>
            </button>
            <button class="btn btn-primary btn-lg" style="box-shadow: 0 0 25px rgba(247, 37, 133, 0.45); background: linear-gradient(135deg, #7928ca, #f72585);" onclick="window.appRouter.closeModal('preview-modal'); window.appRouter.openPresentExamModal('${c.id}')">
              <span style="font-size: 1.6rem;">📝</span>
              <div style="text-align: left;">
                <div style="font-size: 1.1rem; font-weight: 900;">Presentar examen</div>
                <div style="font-size: 0.78rem; font-weight: 400; opacity: 0.9;">Elige entre preguntas presentadas o examen normal (modo vigía)</div>
              </div>
            </button>
          `}
        </div>

        <!-- Panel de Administración del Creador -->
        ${isOwner ? `
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 3rem; padding: 1.25rem 1.75rem; background: rgba(0, 245, 212, 0.08); border: 1px solid rgba(0, 245, 212, 0.35); border-radius: var(--border-radius-lg); flex-wrap: wrap; gap: 1rem;">
            <div style="display: flex; align-items: center; gap: 0.85rem;">
              <span style="font-size: 1.75rem;">👑</span>
              <div>
                <div style="font-size: 1rem; font-weight: 800; color: white;">Eres el autor de este cuestionario</div>
                <div style="font-size: 0.82rem; color: var(--text-muted);">Tienes permisos exclusivos para editar las preguntas, configuración o remover este reto.</div>
              </div>
            </div>
            <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
              <button class="btn btn-primary" style="padding: 0.65rem 1.3rem; font-size: 0.9rem; font-weight: 800; display: inline-flex; align-items: center; gap: 0.45rem; border-radius: var(--border-radius-md);" onclick="window.appRouter.closeModal('preview-modal'); window.appRouter.navigate('creator', { editId: '${c.id}' })">
                <span>✏️</span> <span>Editar Cuestionario</span>
              </button>
              <button class="btn btn-danger" style="padding: 0.65rem 1.3rem; font-size: 0.9rem; font-weight: 800; display: inline-flex; align-items: center; gap: 0.45rem; border-radius: var(--border-radius-md);" onclick="window.appRouter.deleteChallenge('${c.id}')">
                <span>🗑️</span> <span>Eliminar</span>
              </button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    modal.classList.add('active');
  }

  deleteChallenge(challengeId) {
    // Redirigir a la función maestra de purga total
    this.purgeProjectCompletely(challengeId);
  }

  /**
   * 🗑️ PURGA TOTAL DE PROYECTO — Elimina un proyecto completamente de toda la plataforma:
   * local, nube (GitHub/Vercel + Supabase), localStorage y tiempo real (MQTT + BroadcastChannel).
   * Solo el autor original o un Administrador pueden invocar esta función.
   * @param {string} projectId - ID del proyecto a eliminar
   * @param {boolean} skipConfirm - Si true, no muestra el diálogo de confirmación (usado desde AdminView)
   */
  async purgeProjectCompletely(projectId, skipConfirm = false) {
    if (!projectId) return;

    const pidStr = String(projectId);
    const allChallenges = window.appState.challenges || [];
    const c = allChallenges.find(item => item && String(item.id) === pidStr);
    // Si no existe en el estado, buscar en Supabase o simplemente proceder con limpieza
    const pTitle = c ? c.title : pidStr;

    // ── 1. Verificar permisos: solo autor o administrador pueden borrar ──────
    if (c && !this.isChallengeOwner(c)) {
      alert('🚫 Solo el creador original o un Administrador pueden eliminar este proyecto.');
      return;
    }

    // ── 2. Confirmación ──────────────────────────────────────────────────────
    if (!skipConfirm) {
      const ok = confirm(`⚠️ ¿Eliminar DEFINITIVAMENTE el proyecto "${pTitle}"?\n\nSe borrará de la plataforma para TODOS los usuarios en todos los dispositivos.`);
      if (!ok) return;
    }

    // ── 3. Eliminar del estado en memoria ────────────────────────────────────
    window.appState.challenges = (window.appState.challenges || []).filter(item => item && String(item.id) !== pidStr);
    if (window.appState.projects) {
      window.appState.projects = (window.appState.projects || []).filter(item => item && String(item.id) !== pidStr);
    }
    // Decrementar contador del usuario si era el autor
    const u = window.appState.currentUser;
    if (u && u.challengesCreated && u.challengesCreated > 0 && c && this.isChallengeOwner(c)) {
      u.challengesCreated--;
    }

    // ── 4. Registrar ID como eliminado en localStorage ───────────────────────
    try {
      const del = JSON.parse(localStorage.getItem('te_reto_deleted_ids') || '[]');
      if (!del.includes(pidStr)) del.push(pidStr);
      localStorage.setItem('te_reto_deleted_ids', JSON.stringify(del));
    } catch (e) {}

    // ── 5. Limpiar todos los almacenes de localStorage ───────────────────────
    try {
      // Mapa de proyectos aprobados
      const approvedMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}');
      if (approvedMap[pidStr]) { delete approvedMap[pidStr]; localStorage.setItem('mentix_approved_projects_map', JSON.stringify(approvedMap)); }
    } catch (e) {}
    try {
      // Borradores del asistente GovData
      const drafts = JSON.parse(localStorage.getItem('mentix_govdata_wizard_drafts') || '[]');
      const filteredDrafts = Array.isArray(drafts) ? drafts.filter(d => d && String(d.id) !== pidStr) : [];
      localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(filteredDrafts));
    } catch (e) {}
    try {
      // Landing activo
      const activeLanding = JSON.parse(localStorage.getItem('mentix_active_landing_project') || 'null');
      if (activeLanding && String(activeLanding.id) === pidStr) { localStorage.removeItem('mentix_active_landing_project'); }
    } catch (e) {}
    try {
      // Bóvedas personales de todos los usuarios
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('mentix_user_projects_')) {
          const raw = localStorage.getItem(k);
          if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list) && list.some(item => item && String(item.id) === pidStr)) {
              localStorage.setItem(k, JSON.stringify(list.filter(item => item && String(item.id) !== pidStr)));
            }
          }
        }
      }
    } catch (e) {}
    try {
      // Project Hub
      const allHub = JSON.parse(localStorage.getItem('mentix_project_hub_v1') || '{}');
      if (allHub[pidStr]) { delete allHub[pidStr]; localStorage.setItem('mentix_project_hub_v1', JSON.stringify(allHub)); }
    } catch (e) {}
    try {
      // Códigos personalizados de proyecto
      const codes = JSON.parse(localStorage.getItem('mentix_custom_project_codes') || '[]');
      const filteredCodes = Array.isArray(codes) ? codes.filter(item => item && String(item.projectId) !== pidStr) : [];
      localStorage.setItem('mentix_custom_project_codes', JSON.stringify(filteredCodes));
    } catch (e) {}
    try {
      // IDs de proyectos creados por este navegador
      const myIds = JSON.parse(localStorage.getItem('mentix_my_created_challenge_ids') || '[]');
      if (Array.isArray(myIds) && myIds.includes(pidStr)) {
        localStorage.setItem('mentix_my_created_challenge_ids', JSON.stringify(myIds.filter(id => id !== pidStr)));
      }
      localStorage.removeItem('mentix_creator_' + pidStr);
    } catch (e) {}

    // ── 6. Guardar estado global actualizado ─────────────────────────────────
    saveGlobalState(window.appState);

    // ── 7. Resetear CreatorView si estaba editando este proyecto ─────────────
    if (window.CreatorView && window.CreatorView.currentChallenge && String(window.CreatorView.currentChallenge.id) === pidStr) {
      window.CreatorView.resetForm();
    }

    // ── 8. Eliminar de la nube (Vercel/GitHub) ───────────────────────────────
    try {
      const apiBase = this.getApiBase ? this.getApiBase() : '';
      fetch(`${apiBase}/api/challenges?id=${encodeURIComponent(pidStr)}`, { method: 'DELETE' }).catch(() => {});
    } catch (e) {}

    // ── 9. Eliminar de Supabase ───────────────────────────────────────────────
    if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
      try {
        window.supabaseService.client.from('challenges').delete().eq('id', pidStr).then(() => {}).catch(() => {});
      } catch (e) {}
    }

    // ── 10. Broadcast en tiempo real a TODOS los demás clientes ──────────────
    const broadcastPayload = { type: 'PROJECT_DELETED', projectId: pidStr, timestamp: Date.now() };
    // Via MQTT global
    if (window.realtimeEngine) {
      try {
        const payloadStr = JSON.stringify(broadcastPayload);
        if (window.realtimeEngine.globalMqttClient && window.realtimeEngine.globalMqttClient.connected) {
          window.realtimeEngine.globalMqttClient.publish('mentix/global/project_deleted', payloadStr, { qos: 0 });
        }
        if (window.realtimeEngine.mqttClient && window.realtimeEngine.mqttClient.connected) {
          window.realtimeEngine.mqttClient.publish('mentix/global/project_deleted', payloadStr, { qos: 0 });
        }
        // Via BroadcastChannel (misma pestaña/mismo dispositivo)
        window.realtimeEngine.broadcast(broadcastPayload);
      } catch (e) {}
    }
    // Via localStorage (fallback cross-tab)
    try {
      localStorage.setItem('mentix_realtime_project_deleted', JSON.stringify({ id: pidStr, t: Date.now() }));
    } catch (e) {}

    // ── 11. Feedback sonoro y toast/alert ────────────────────────────────────
    if (window.soundEngine && window.soundEngine.playWrong) { try { window.soundEngine.playWrong(); } catch (e) {} }
    this.closeModal('preview-modal');
    alert(`🗑️ Proyecto "${pTitle}" eliminado definitivamente de toda la plataforma.`);

    // ── 12. Redirigir si el usuario estaba viendo el landing/hub de ese proyecto ─
    if (window.ProjectsView) {
      if (window.ProjectsView.selectedProjectId === pidStr || window.ProjectsView.viewMode === 'landing') {
        window.ProjectsView.selectedProjectId = null;
        window.ProjectsView.viewMode = 'grid';
      }
    }
    if (window.ProjectHub && document.getElementById('phub-overlay')) {
      window.ProjectHub.close();
    }

    // ── 13. Refrescar todas las vistas ────────────────────────────────────────
    if (this.currentView === 'home' && window.HomeView) window.HomeView.render();
    if (this.currentView === 'projects' && window.ProjectsView) window.ProjectsView.render();
    if (this.currentView === 'profile' && window.ProfileView) window.ProfileView.render();
    if (this.currentView === 'creator' && window.CreatorView) this.navigate('home');
    if (window.AdminView && typeof window.AdminView.renderActiveTab === 'function') {
      try { window.AdminView.renderActiveTab(); } catch (e) {}
    }
  }

  // Progreso de XP y subida de nivel
  addXP(amount) {
    const u = window.appState.currentUser;
    if (!u) return;

    u.xp = (u.xp || 0) + amount;
    const oldLevel = u.level || 1;

    // Calcular si sube de nivel
    for (let i = DEFAULT_LEVELS.length - 1; i >= 0; i--) {
      if (u.xp >= DEFAULT_LEVELS[i].minXp) {
        u.level = DEFAULT_LEVELS[i].level;
        u.levelName = DEFAULT_LEVELS[i].name;
        break;
      }
    }

    if (u.level > oldLevel) {
      window.soundEngine.playFanfare();
      alert(`🎉 ¡FELICITACIONES! Has subido al Nivel ${u.level} — ${u.levelName}!`);
    }

    saveGlobalState(window.appState);
    this.updateNavbar();
  }

  checkMedals(medalId) {
    const u = window.appState.currentUser;
    if (!u.medals) u.medals = [];
    if (!u.medals.includes(medalId)) {
      u.medals.push(medalId);
      saveGlobalState(window.appState);
      const medal = DEFAULT_MEDALS.find(m => m.id === medalId);
      if (medal) {
        alert(`🎖️ ¡Nueva medalla desbloqueada: "${medal.title}"! ${medal.icon}`);
      }
    }
  }

  // Modales
  openAuthModal(tab = 'login') {
    const modal = document.getElementById('auth-modal');
    if (!modal) return;
    this.switchAuthTab(tab);
    const closeBtn = document.getElementById('auth-close-btn');
    if (closeBtn) closeBtn.style.display = localStorage.getItem('te_reto_session') ? '' : 'none';
    modal.classList.add('active');
  }

  switchAuthTab(tab) {
    const loginForm = document.getElementById('auth-login-form');
    const registerForm = document.getElementById('auth-register-form');
    const groupPanel = document.getElementById('auth-group-panel');
    const tabLogin = document.getElementById('tab-btn-login');
    const tabReg = document.getElementById('tab-btn-reg');
    const tabGroup = document.getElementById('tab-btn-group');

    const setActiveBtn = (btn, active) => {
      if (!btn) return;
      btn.classList.toggle('btn-cyan', active);
      btn.classList.toggle('btn-outline', !active);
    };

    if (loginForm) loginForm.style.display = tab === 'login' ? 'block' : 'none';
    if (registerForm) registerForm.style.display = tab === 'register' ? 'block' : 'none';
    if (groupPanel) groupPanel.style.display = tab === 'group' ? 'block' : 'none';

    setActiveBtn(tabLogin, tab === 'login');
    setActiveBtn(tabReg, tab === 'register');
    setActiveBtn(tabGroup, tab === 'group');
  }

  switchGroupSubTab(subTab = 'login') {
    const fLogin = document.getElementById('auth-group-login-form');
    const fReg = document.getElementById('auth-group-register-form');
    const bLogin = document.getElementById('group-subtab-login');
    const bReg = document.getElementById('group-subtab-reg');
    const isLogin = subTab !== 'register';
    if (!isLogin) {
      this.resetGroupWizard();
      const modal = document.getElementById('auth-modal');
      if (modal) modal.classList.remove('active');
      this.navigate('group-register', { reset: false });
      return;
    }
    if (fLogin) fLogin.style.display = 'block';
    if (fReg) fReg.style.display = 'none';
    if (bLogin) {
      bLogin.classList.add('btn-cyan');
      bLogin.classList.remove('btn-outline');
    }
    if (bReg) {
      bReg.classList.remove('btn-cyan');
      bReg.classList.add('btn-outline');
    }
  }

  exitGroupRegisterView() {
    if (localStorage.getItem('te_reto_session')) {
      this.navigate('home');
    } else {
      this.navigate('home', {}, false);
      this.openAuthModal('group');
    }
  }

  async promptGroupOtpVerification(email) {
    if (!window.supabaseService || typeof window.supabaseService.sendEmailOtp !== 'function') return true;
    const sendRes = await window.supabaseService.sendEmailOtp(email);
    if (!sendRes.ok) {
      alert('⚠️ ' + (sendRes.error || 'No se pudo enviar el código de verificación.'));
      return false;
    }
    return new Promise((resolve) => {
      document.getElementById('mentix-otp-modal')?.remove();
      const overlay = document.createElement('div');
      overlay.id = 'mentix-otp-modal';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(5,10,25,0.82);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
      overlay.innerHTML = `
        <div style="width:100%;max-width:440px;background:linear-gradient(160deg,#0f172a,#1e1b4b);border:1.5px solid rgba(56,189,248,0.4);border-radius:20px;padding:1.75rem;color:#f8fafc;box-shadow:0 24px 60px rgba(0,0,0,0.55);text-align:center;">
          <div style="font-size:2.2rem;margin-bottom:0.4rem;">🔐</div>
          <h3 style="margin:0 0 0.45rem;font-size:1.3rem;font-weight:900;color:#ffffff;">Revisa tu correo institucional</h3>
          <p style="margin:0 0 1.25rem;font-size:0.88rem;color:#cbd5e1;line-height:1.5;">Hemos enviado un código de seguridad de seis dígitos a <strong>${email}</strong>. Ingrésalo para continuar.</p>
          <div id="otp-boxes" style="display:flex;justify-content:center;gap:0.5rem;margin-bottom:1rem;">
            ${[0,1,2,3,4,5].map(i => `<input type="text" inputmode="numeric" maxlength="1" data-idx="${i}" style="width:44px;height:52px;text-align:center;font-size:1.4rem;font-weight:900;border-radius:12px;border:1.5px solid rgba(139,92,246,0.6);background:#0b1120;color:#38bdf8;outline:none;" />`).join('')}
          </div>
          <div id="otp-err" style="min-height:1.2rem;font-size:0.82rem;color:#fca5a5;margin-bottom:0.75rem;"></div>
          <button type="button" id="otp-verify-btn" style="width:100%;padding:0.85rem;border-radius:12px;border:none;background:linear-gradient(135deg,#8b5cf6,#06b6d4);color:#ffffff;font-weight:900;font-size:0.95rem;cursor:pointer;">Verificar y continuar</button>
          <div style="margin-top:0.9rem;display:flex;justify-content:space-between;align-items:center;font-size:0.82rem;">
            <a href="javascript:void(0)" id="otp-resend-link" style="color:#38bdf8;text-decoration:none;font-weight:700;">¿No recibiste el código? Reenviar</a>
            <a href="javascript:void(0)" id="otp-cancel-link" style="color:#94a3b8;text-decoration:none;">Cancelar</a>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      const inputs = Array.from(overlay.querySelectorAll('#otp-boxes input'));
      const errBox = overlay.querySelector('#otp-err');
      inputs[0]?.focus();
      inputs.forEach((inp, idx) => {
        inp.addEventListener('input', () => {
          inp.value = inp.value.replace(/\D/g, '').slice(-1);
          if (inp.value && inputs[idx + 1]) inputs[idx + 1].focus();
        });
        inp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Backspace' && !inp.value && inputs[idx - 1]) inputs[idx - 1].focus();
        });
        inp.addEventListener('paste', (ev) => {
          const pasted = (ev.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
          if (pasted.length > 0) {
            ev.preventDefault();
            pasted.split('').forEach((ch, k) => { if (inputs[k]) inputs[k].value = ch; });
            (inputs[Math.min(pasted.length, 5)]).focus();
          }
        });
      });
      overlay.querySelector('#otp-cancel-link').onclick = () => { overlay.remove(); resolve(false); };
      overlay.querySelector('#otp-resend-link').onclick = async () => {
        const r = await window.supabaseService.sendEmailOtp(email);
        errBox.style.color = r.ok ? '#34d399' : '#fca5a5';
        errBox.textContent = r.ok ? '✅ Nuevo código enviado.' : ('⚠️ ' + r.error);
      };
      overlay.querySelector('#otp-verify-btn').onclick = async () => {
        const token = inputs.map(x => x.value).join('');
        const vBtn = overlay.querySelector('#otp-verify-btn');
        vBtn.disabled = true;
        vBtn.textContent = 'Verificando...';
        const res = await window.supabaseService.verifyEmailOtp(email, token);
        if (res.ok) {
          overlay.remove();
          resolve(true);
        } else {
          vBtn.disabled = false;
          vBtn.textContent = 'Verificar y continuar';
          errBox.style.color = '#fca5a5';
          errBox.textContent = '🚫 ' + (res.error || 'Código incorrecto.');
        }
      };
    });
  }

  async sendExternalAuthRequest(groupObj, email) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !window.supabaseService?.client) return false;
    try {
      const instUuid = typeof window.supabaseService.toUuid === 'function'
        ? window.supabaseService.toUuid(groupObj?.id || '')
        : String(groupObj?.id || '00000000-0000-0000-0000-000000000001');
      const mSubj = groupObj?.matchedSubject || {};
      const sName = mSubj.name || groupObj?.subjectName || groupObj?.name || 'Asignatura';
      const authName = `[AUTH] ${sName}`;
      const subjId = String(mSubj.id || groupObj?._subjectId || groupObj?.subjectId || groupObj?.id || 'subj_main');
      // Evitar duplicados si ya existe una solicitud pendiente para el mismo correo y asignatura
      const { data: existing } = await window.supabaseService.client
        .from('subject_invitations')
        .select('id')
        .ilike('student_email', cleanEmail)
        .eq('subject_name', authName)
        .eq('status', 'pending')
        .limit(1);
      if (Array.isArray(existing) && existing.length > 0) return true;
      const { error } = await window.supabaseService.client.from('subject_invitations').insert({
        institution_id: instUuid,
        group_id: String(groupObj?.id || ''),
        subject_id: subjId,
        subject_name: authName,
        student_email: cleanEmail,
        status: 'pending'
      });
      return !error;
    } catch (e) {
      return false;
    }
  }

  async handleGroupLogin(e) {
    e.preventDefault();
    const code = (document.getElementById('grp-login-code')?.value || '').trim();
    const email = (document.getElementById('grp-login-email')?.value || '').trim().toLowerCase();
    if (!code) {
      alert('⚠️ Ingresa el código de tu grupo o asignatura.');
      return;
    }
    if (!email || !email.includes('@')) {
      alert('⚠️ Ingresa un correo electrónico válido.');
      return;
    }

    const btn = document.getElementById('grp-login-submit-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Verificando...'; }

    try {
      // 0. Validar dominio institucional autorizado si la asignatura/institución lo exige
      let preGrp = await this.findGroupByCode(code);
      if (!preGrp && window.supabaseService && typeof window.supabaseService.findGroupOrSubjectByCode === 'function') {
        preGrp = await window.supabaseService.findGroupOrSubjectByCode(code);
      }
      if (preGrp && preGrp.institutionDomain && !this.matchInstitutionalDomain(email, preGrp.institutionDomain)) {
        await this.sendExternalAuthRequest(preGrp, email);
        const dom = String(preGrp.institutionDomain).trim();
        alert(`🔐 Tu correo no pertenece al dominio ${dom.startsWith('@') ? dom : '@' + dom}. Ya enviamos una solicitud de autorización al administrador para que apruebe tu acceso.`);
        return;
      }
      if (preGrp && preGrp.institutionDomain && preGrp.requireOtp) {
        const otpOk = await this.promptGroupOtpVerification(email);
        if (!otpOk) return;
      }

      // 1. Buscar correo en Supabase (profiles)
      let foundUser = null;
      if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
        try {
          const { data } = await window.supabaseService.client
            .from('profiles')
            .select('*')
            .ilike('email', email)
            .limit(1)
            .maybeSingle();
          if (data && data.email) {
            foundUser = {
              id: data.id,
              name: data.full_name || data.name || data.username || email.split('@')[0],
              username: data.username || email.split('@')[0],
              email: String(data.email).toLowerCase(),
              role: data.role || 'student',
              avatar: data.avatar || 'sofia',
              xp: Number(data.xp) || 0,
              level: Number(data.level) || 1,
              levelName: data.level_name || 'Novato',
              institution: data.institution || ''
            };
          }
        } catch (err) {}
      }

      // 2. Respaldo en usuarios locales si no apareció en Supabase
      if (!foundUser) {
        const localPools = [];
        try {
          ['te_reto_users', 'mentix_users_registry', 'mentix_admin_users'].forEach(k => {
            const raw = localStorage.getItem(k);
            if (!raw) return;
            const p = JSON.parse(raw);
            if (Array.isArray(p)) localPools.push(...p);
            else if (p && typeof p === 'object') localPools.push(...Object.values(p));
          });
        } catch (err) {}
        const hit = localPools.find(u => u && u.email && String(u.email).trim().toLowerCase() === email);
        if (hit) foundUser = { ...hit };
      }

      // 3A. Si el correo YA está registrado en la base de datos: entra automáticamente y ve los exámenes del código
      if (foundUser) {
        foundUser.groupCode = code;
        foundUser._enteredViaGroupPortal = true;
        foundUser.isGuest = false;
        window.appState.currentUser = foundUser;
        try {
          localStorage.setItem('te_reto_session', '1');
          localStorage.setItem('te_reto_user', JSON.stringify(foundUser));
        } catch (err) {}

        let grp = preGrp || (window.appState?.groups || []).find(g => g && String(g.accessCode || '').replace(/\D/g, '').trim() === code)
          || (window.appState?.adminGroups || []).find(g => g && String(g.accessCode || '').replace(/\D/g, '').trim() === code);
        if (!grp && window.supabaseService && typeof window.supabaseService.getAssignedExamsForStudentSubject === 'function') {
          try {
            const dbRes = await window.supabaseService.getAssignedExamsForStudentSubject(code, '', foundUser.email || '');
            if (dbRes && dbRes.subject) {
              foundUser.groupId = dbRes.subject.id;
              if (typeof window.supabaseService.enrollStudentInSubject === 'function') {
                await window.supabaseService.enrollStudentInSubject(dbRes.subject.id, foundUser);
              }
            }
          } catch (err) {}
        }
        if (grp) {
          if (!Array.isArray(grp.students)) grp.students = [];
          const existsInGrp = grp.students.some(s => s && ((s.email && foundUser.email && s.email.toLowerCase() === foundUser.email.toLowerCase()) || s.userId === foundUser.id));
          if (!existsInGrp) {
            grp.students.push({ id: 'stu_' + Date.now(), userId: foundUser.id, name: foundUser.name, email: foundUser.email, joinedAt: new Date().toISOString() });
          }
          foundUser.groupId = grp.id;
          if (window.supabaseService && typeof window.supabaseService.enrollStudentInSubject === 'function') {
            window.supabaseService.enrollStudentInSubject(grp._subjectId || grp.subjectId || grp.id, foundUser);
          }
        }
        if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
        this.closeModal('auth-modal');
        if (typeof this.updateHeaderAuth === 'function') this.updateHeaderAuth();
        if (window.HomeView && typeof window.HomeView.render === 'function') {
          window.HomeView.render();
        }
        return;
      }

      // 3B. Si el correo NO está en la base de datos: pedir los datos de registro con ese código y correo prellenados
      this.switchGroupSubTab('register');
      if (this.groupWiz) {
        this.groupWiz.code = code;
        this.groupWiz.email = email;
        const foundGrp = await this.findGroupByCode(code);
        if (foundGrp) {
          this.groupWiz.group = foundGrp;
          this.groupWiz.step = 2;
        }
        this.renderGroupWizard();
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Continuar al Grupo 🚀'; }
    }
  }

  /* ============ ASISTENTE DE REGISTRO POR GRUPO (paso a paso) ============ */
  GROUP_WIZ_AVATARS = ['uni_01','uni_02','uni_03','uni_04','uni_05','uni_06','uni_07','uni_08','uni_09','uni_10','uni_11','uni_12','uni_13','uni_14','uni_15','uni_16'];

  resetGroupWizard() {
    this.groupWiz = { step: 1, group: null, code: '', name: '', username: '', email: '', idType: '', idNumber: '', phone: '', password: '', password2: '', avatar: '', error: '' };
    this.renderGroupWizard();
  }

  async findGroupByCode(code) {
    const rawClean = String(code || '').trim();
    if (!rawClean) return null;

    // 1. Fuente primaria: Supabase (public.subjects y public.institutions)
    if (window.supabaseService && typeof window.supabaseService.findGroupOrSubjectByCode === 'function') {
      try {
        const dbMatch = await window.supabaseService.findGroupOrSubjectByCode(rawClean);
        if (dbMatch) return dbMatch;
      } catch (e) {}
    }

    // 2. Respaldo local (solo si Supabase no devolvió coincidencia o está sin conexión)
    const lowerClean = rawClean.toLowerCase();
    const adminGroups = Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [];
    let subjMap = {};
    try { subjMap = JSON.parse(localStorage.getItem('mentix_admin_subjects_v1') || '{}'); } catch (e) {}
    for (const g of adminGroups) {
      const subjs = (Array.isArray(g.subjects) && g.subjects.length) ? g.subjects : (subjMap[g.id] || []);
      const hit = subjs.find(s => String(s.code || s.access_code || '').trim().toLowerCase() === lowerClean);
      if (hit) {
        const eids = Array.isArray(hit.examIds) && hit.examIds.length ? hit.examIds : (hit.examId ? [hit.examId] : (g.assignedExamIds || []));
        return {
          ...g,
          id: hit.id,
          name: `${g.name} — ${hit.name}`,
          accessCode: hit.code || hit.access_code || rawClean,
          code: hit.code || hit.access_code || rawClean,
          activeExamId: eids[0] || g.activeExamId,
          assignedExamIds: eids,
          institutionDomain: hit.email || g.institutionDomain,
          studentThemeMode: hit.studentThemeMode || g.studentThemeMode || 'juvenil',
          antiCheatEnabled: hit.antiCheatEnabled !== false,
          _subjectId: hit.id,
          _subjectName: hit.name
        };
      }
    }
    const grp = (window.appState?.groups || []).find(g => g && String(g.accessCode || g.code || '').trim().toLowerCase() === lowerClean)
      || adminGroups.find(g => g && String(g.accessCode || g.code || '').trim().toLowerCase() === lowerClean);
    return grp || null;
  }

  groupWizSaveCurrentInputs() {
    const w = this.groupWiz;
    if (!w) return;
    const val = (id) => (document.getElementById(id)?.value ?? null);
    if (w.step === 1 && val('gw-code') !== null) w.code = val('gw-code');
    if (w.step === 2 && val('gw-email') !== null) w.email = val('gw-email').trim();
    if (w.step === 3) {
      if (val('gw-name') !== null) w.name = val('gw-name').trim();
      if (val('gw-username') !== null) w.username = val('gw-username').trim();
    }
    if (w.step === 4 && val('gw-idnumber') !== null) w.idNumber = val('gw-idnumber').trim();
    if (w.step === 5) {
      if (val('gw-pass') !== null) w.password = val('gw-pass');
      if (val('gw-phone') !== null) w.phone = val('gw-phone').trim();
      if (val('gw-pass2') !== null) w.password2 = val('gw-pass2');
    }
  }

  groupWizSetError(msg) {
    if (this.groupWiz) this.groupWiz.error = msg || '';
    const el = document.getElementById('gw-error');
    if (el) {
      el.textContent = msg || '';
      el.style.display = msg ? 'block' : 'none';
    }
  }

  groupWizSelectIdType(type) {
    this.groupWizSaveCurrentInputs();
    this.groupWiz.idType = type;
    this.groupWiz.idNumber = '';
    this.groupWiz.error = '';
    this.renderGroupWizard();
  }

  groupWizPickAvatar(key) {
    this.groupWiz.avatar = key;
    this.groupWiz.error = '';
    this.renderGroupWizard();
  }

  groupWizBack() {
    this.groupWizSaveCurrentInputs();
    if (this.groupWiz.step > 1) {
      this.groupWiz.step--;
      this.groupWiz.error = '';
      this.renderGroupWizard();
    }
  }

  async groupWizNext() {
    const w = this.groupWiz;
    if (!w) return;
    this.groupWizSaveCurrentInputs();

    if (w.step === 1) {
      const clean = String(w.code || '').trim();
      const digitsOnly = clean.replace(/\D/g, '');
      if (clean.length < 3) return this.groupWizSetError('⚠️ Escribe el código de grupo que te dio tu profesor.');
      const btn = document.getElementById('gw-next-btn');
      if (btn) { btn.disabled = true; btn.textContent = 'Buscando grupo...'; }
      let grp = await this.findGroupByCode(clean);
      if (!grp && digitsOnly && digitsOnly !== clean) grp = await this.findGroupByCode(digitsOnly);
      if (!grp) {
        try {
          const adm = Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [];
          const map = JSON.parse(localStorage.getItem('mentix_admin_subjects_v1') || '{}');
          for (const g of adm) {
            const subjs = (Array.isArray(g.subjects) && g.subjects.length) ? g.subjects : (Array.isArray(map[g.id]) ? map[g.id] : []);
            const hit = subjs.find(s => String(s.code || '').trim().toLowerCase() === clean.toLowerCase());
            if (hit) { grp = { ...g, matchedSubject: hit, institutionDomain: hit.email || g.institutionDomain }; break; }
          }
        } catch (e) {}
      }
      if (!grp && window.supabaseService && typeof window.supabaseService.findGroupOrSubjectByCode === 'function') {
        grp = await window.supabaseService.findGroupOrSubjectByCode(clean);
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Siguiente →'; }
      if (!grp) return this.groupWizSetError('⚠️ No encontramos ningún grupo con ese código. Verifica con tu profesor.');
      w.group = grp;
      w.code = clean;
    } else if (w.step === 2) {
      const dom = String(w.group?.institutionDomain || w.group?.domain || '').trim();
      const emailRe = (dom && !dom.includes('.')) ? /^[^\s@]+@[^\s@]+$/ : /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRe.test(w.email)) return this.groupWizSetError('⚠️ Escribe un correo electrónico válido.');
      if (dom && !this.matchInstitutionalDomain(w.email, dom)) {
        await this.sendExternalAuthRequest(w.group, w.email);
        return this.groupWizSetError(`🔐 Tu correo no pertenece al dominio ${dom.startsWith('@') ? dom : '@' + dom}. Ya enviamos una solicitud de autorización al administrador para que apruebe tu acceso.`);
      }
    } else if (w.step === 3) {
      if (w.name.length < 3) return this.groupWizSetError('⚠️ Escribe tu nombre completo.');
      if (w.username.length < 3) return this.groupWizSetError('⚠️ Escribe un usuario / nickname (mínimo 3 caracteres).');
    } else if (w.step === 4) {
      if (!w.idType) return this.groupWizSetError('⚠️ Elige tu tipo de identificación.');
      const digits = String(w.idNumber || '').replace(/\D/g, '');
      if (digits.length < 5) return this.groupWizSetError('⚠️ Escribe tu número de identificación (solo números, mínimo 5 dígitos).');
      w.idNumber = digits;
    } else if (w.step === 5) {
      if (w.password.length < 6) return this.groupWizSetError('⚠️ La contraseña debe tener al menos 6 caracteres.');
      const phoneDigits = String(w.phone || '').replace(/\D/g, '');
      if (phoneDigits.length < 7) return this.groupWizSetError('⚠️ Escribe tu número de celular (mínimo 7 dígitos).');
      w.phone = phoneDigits;
      if (w.password !== w.password2) return this.groupWizSetError('⚠️ Las contraseñas no coinciden.');
    } else if (w.step === 6) {
      if (!w.avatar) return this.groupWizSetError('⚠️ Elige tu avatar para finalizar.');
      return this.groupWizFinish();
    }

    w.step++;
    w.error = '';
    this.renderGroupWizard();
  }

  async groupWizFinish() {
    const w = this.groupWiz;
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    setVal('reg-name', w.name);
    setVal('reg-username', w.username);
    setVal('reg-email', w.email);
    setVal('reg-password', w.password);
    setVal('reg-password2', w.password2);
    setVal('reg-role', 'student');
    this._pendingGroupCode = w.code;
    this._pendingRegExtras = { avatar: w.avatar, idType: w.idType, idNumber: w.idNumber, phone: w.phone };
    const btn = document.getElementById('gw-next-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Creando cuenta...'; }
    try {
      await this.handleRegister({ preventDefault() {} });
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Finalizar ✨'; }
    }
  }

  renderGroupWizard() {
    const host = document.getElementById('view-group-register') || document.getElementById('grp-wiz-body');
    if (!host) return;
    const isFullScreen = host.id === 'view-group-register';
    if (!this.groupWiz) { this.resetGroupWizard(); return; }
    const w = this.groupWiz;
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const total = 6;
    const titles = ['Código de Grupo', 'Correo del Grupo', 'Nombre y Usuario', 'Identificación', 'Contraseña y Celular', 'Elige tu Avatar'];
    const inputStyle = 'width:100%; padding:0.9rem 1.05rem; border-radius:14px; background:rgba(10, 20, 45, 0.92); border:1.5px solid rgba(56, 189, 248, 0.45); color:#ffffff; font-size:1.02rem; box-sizing:border-box; outline:none;';
    const labelStyle = 'display:block; font-weight:800; margin-bottom:0.42rem; font-size:0.95rem; color:#e2e8f0; text-align:left;';
    const grpDom = String(w.group?.institutionDomain || w.group?.domain || '').trim();

    let body = '';
    if (w.step === 1) {
      body = `
        <div style="margin-bottom: 1.5rem; width: 100%;">
          <input
            type="text"
            id="gw-code"
            value="${esc(w.code)}"
            placeholder="123456"
            maxlength="12"
            inputmode="numeric"
            autocomplete="off"
            style="width:100%; box-sizing:border-box; text-align:center; font-size:clamp(1.85rem, 4.5vw, 2.5rem); font-weight:900; padding:1.15rem 1.5rem; border-radius:18px; background:rgba(10, 20, 45, 0.92) !important; border:2.5px solid #00f5d4 !important; color:#ffffff !important; outline:none; box-shadow:0 12px 35px rgba(0,0,0,0.55), 0 0 25px rgba(0, 245, 212, 0.35) !important; letter-spacing:4px; text-shadow:0 0 14px rgba(0, 245, 212, 0.65), 0 2px 8px rgba(0,0,0,0.9);"
            oninput="this.value=this.value.replace(/\\D/g,'')"
            onkeydown="if(event.key==='Enter'){event.preventDefault();window.appRouter.groupWizNext();}"
          />
        </div>
      `;
    } else if (w.step === 2) {
      body = `
        <label style="${labelStyle}">Correo Electrónico</label>
        <input type="email" id="gw-email" value="${esc(w.email)}" placeholder="${grpDom ? 'tunombre' + (grpDom.startsWith('@') ? grpDom : '@' + grpDom) : 'camilo@correo.com'}" style="${inputStyle}" onkeydown="if(event.key==='Enter'){event.preventDefault();window.appRouter.groupWizNext();}" />
        ${grpDom ? `<div style="margin-top:0.65rem; font-size:0.86rem; padding:0.65rem 0.85rem; border-radius:12px; background:rgba(99,102,241,0.18); border:1px solid rgba(129,140,248,0.4); color:#e0e7ff; text-align:left;">🔒 Este grupo solo acepta correos del dominio <strong>${esc(grpDom.startsWith('@') ? grpDom : '@' + grpDom)}</strong></div>` : ''}
      `;
    } else if (w.step === 3) {
      body = `
        <div style="margin-bottom:0.95rem;">
          <label style="${labelStyle}">Nombre Completo</label>
          <input type="text" id="gw-name" value="${esc(w.name)}" placeholder="Ej: Camilo Torres" style="${inputStyle}" />
        </div>
        <div>
          <label style="${labelStyle}">Usuario / Nickname</label>
          <input type="text" id="gw-username" value="${esc(w.username)}" placeholder="camilo_gamer" style="${inputStyle}" onkeydown="if(event.key==='Enter'){event.preventDefault();window.appRouter.groupWizNext();}" />
        </div>
      `;
    } else if (w.step === 4) {
      const types = [
        { id: 'TI', label: 'Tarjeta de Identidad', ico: '🪪' },
        { id: 'CC', label: 'Cédula de Ciudadanía', ico: '🆔' },
        { id: 'CE', label: 'Cédula de Extranjería', ico: '🌎' }
      ];
      const sel = types.find(t => t.id === w.idType);
      body = `
        <label style="${labelStyle}">Tipo de Identificación</label>
        <div style="display:flex; flex-direction:column; gap:0.55rem; margin-bottom:1.05rem;">
          ${types.map(t => `
            <button type="button" class="btn ${w.idType === t.id ? 'btn-cyan' : 'btn-outline'}" style="display:flex; align-items:center; gap:0.65rem; justify-content:flex-start; padding:0.85rem 1rem; text-align:left; font-size:0.98rem;" onclick="window.appRouter.groupWizSelectIdType('${t.id}')">
              <span style="font-size:1.3rem;">${t.ico}</span>
              <span><strong>${t.id}</strong> · ${t.label}</span>
            </button>
          `).join('')}
        </div>
        ${sel ? `
          <label style="${labelStyle}">Número de ${esc(sel.label)} (${sel.id})</label>
          <input type="text" id="gw-idnumber" value="${esc(w.idNumber)}" inputmode="numeric" maxlength="15" placeholder="Escribe tu número de ${sel.id}" style="${inputStyle} letter-spacing:1.5px;" oninput="this.value=this.value.replace(/\\D/g,'')" onkeydown="if(event.key==='Enter'){event.preventDefault();window.appRouter.groupWizNext();}" />
        ` : ''}
      `;
    } else if (w.step === 5) {
      body = `
        <div style="margin-bottom:0.95rem;">
          <label style="${labelStyle}">Contraseña</label>
          <input type="password" id="gw-pass" value="${esc(w.password)}" placeholder="Mínimo 6 caracteres" autocomplete="new-password" style="${inputStyle}" />
        </div>
        <div style="margin-bottom:0.95rem;">
          <label style="${labelStyle}">Número de Celular</label>
          <input type="tel" id="gw-phone" value="${esc(w.phone)}" inputmode="numeric" maxlength="15" placeholder="Ej: 3001234567" style="${inputStyle} letter-spacing:1.5px;" oninput="this.value=this.value.replace(/\\D/g,'')" />
        </div>
        <div>
          <label style="${labelStyle}">Confirmar Contraseña</label>
          <input type="password" id="gw-pass2" value="${esc(w.password2)}" placeholder="Repite tu contraseña" autocomplete="new-password" style="${inputStyle}" onkeydown="if(event.key==='Enter'){event.preventDefault();window.appRouter.groupWizNext();}" />
        </div>
      `;
    } else {
      body = `
        <label style="${labelStyle}">Elige tu avatar</label>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:0.65rem; max-height:360px; overflow-y:auto; padding:0.25rem;">
          ${this.GROUP_WIZ_AVATARS.map(k => `
            <button type="button" onclick="window.appRouter.groupWizPickAvatar('${k}')" style="padding:0; border:3px solid ${w.avatar === k ? '#00f5d4' : 'rgba(255,255,255,0.18)'}; border-radius:16px; background:transparent; cursor:pointer; overflow:hidden; aspect-ratio:1/1; box-shadow:${w.avatar === k ? '0 0 0 3px rgba(0,245,212,0.38)' : 'none'}; transition:transform .12s ease;">
              <img src="assets/avatars/${k}.png" alt="Avatar" style="width:100%; height:100%; object-fit:cover; display:block;" />
            </button>
          `).join('')}
        </div>
      `;
    }

    const stepCardHtml = w.step === 1 && isFullScreen ? `
      <h1 style="font-size:clamp(1.6rem, 5.5vw, 2.7rem); line-height:1.15; font-weight:900; margin:0 0 0.65rem; color:#ffffff !important; letter-spacing:-0.02em; text-shadow:0 4px 24px rgba(0,0,0,0.95), 0 0 30px rgba(0,245,212,0.45);">
        Ingresa el código de grupo para registrarte
      </h1>
      <p style="color:#e2e8f0 !important; font-size:clamp(1rem, 2.4vw, 1.22rem); font-weight:700; margin:0 0 2.1rem; text-shadow:0 2px 12px rgba(0,0,0,0.95);">
        Escribe el código que te dio tu profesor o institución
      </p>
      ${body}
      <div id="gw-error" style="display:${w.error ? 'block' : 'none'}; margin:-0.4rem 0 1.15rem; padding:0.7rem 1rem; border-radius:14px; background:rgba(127,29,29,0.85); border:1.5px solid #f87171; color:#fecaca; font-size:0.95rem; font-weight:800;">${esc(w.error)}</div>
      <button type="button" id="gw-next-btn" onclick="window.appRouter.groupWizNext()" style="padding:0.95rem 3.5rem; font-size:1.25rem; font-weight:900; border-radius:9999px; background:#00f5d4; color:#050510 !important; border:2px solid #00f5d4; cursor:pointer; box-shadow:0 8px 30px rgba(0,245,212,0.55), 0 0 20px rgba(0,245,212,0.4); min-width:240px; letter-spacing:0.4px;">
        Continuar →
      </button>
    ` : `
      <div style="background:rgba(10, 20, 45, 0.9); backdrop-filter:blur(18px); border:2px solid rgba(0, 245, 212, 0.45); border-radius:26px; padding:2rem 1.85rem; box-shadow:0 22px 55px rgba(0,0,0,0.68); color:#ffffff; text-align:left;">
        <div style="display:flex; align-items:center; gap:0.4rem; margin-bottom:0.8rem;">
          ${Array.from({ length: total }, (_, i) => `<div style="flex:1; height:7px; border-radius:999px; background:${i < w.step ? 'linear-gradient(90deg,#00f5d4,#6366f1)' : 'rgba(148,163,184,0.28)'};"></div>`).join('')}
        </div>
        <div style="font-size:0.82rem; font-weight:800; color:#94a3b8; margin-bottom:0.2rem;">PASO ${w.step} DE ${total} · REGISTRO DE GRUPO</div>
        <h3 style="margin:0 0 0.85rem; font-size:1.45rem; font-weight:900; color:#ffffff;">${titles[w.step - 1]}</h3>
        ${w.group && w.step > 1 ? `<div style="margin-bottom:1rem; font-size:0.86rem; font-weight:800; padding:0.42rem 0.85rem; border-radius:999px; display:inline-block; background:rgba(0,245,212,0.14); border:1.5px solid rgba(0,245,212,0.42); color:#67e8f9;">🎓 ${esc(w.group.name || 'Grupo')} · Código ${esc(w.code)}</div>` : ''}
        <div>${body}</div>
        <div id="gw-error" style="display:${w.error ? 'block' : 'none'}; margin-top:0.9rem; padding:0.7rem 0.95rem; border-radius:12px; background:rgba(127,29,29,0.75); border:1.5px solid #f87171; color:#fecaca; font-size:0.9rem; font-weight:750;">${esc(w.error)}</div>
        <div style="display:flex; gap:0.7rem; margin-top:1.35rem;">
          ${w.step > 1 ? `<button type="button" class="btn btn-outline" style="flex:0 0 auto; padding:0.85rem 1.25rem; font-size:1rem; color:#ffffff; border-color:rgba(255,255,255,0.3);" onclick="window.appRouter.groupWizBack()">← Atrás</button>` : ''}
          <button type="button" id="gw-next-btn" onclick="window.appRouter.groupWizNext()" style="flex:1; padding:0.9rem 1.5rem; font-size:1.08rem; font-weight:900; border-radius:9999px; background:#00f5d4; color:#050510 !important; border:2px solid #00f5d4; cursor:pointer; box-shadow:0 6px 24px rgba(0,245,212,0.45);">${w.step === total ? 'Finalizar Registro ✨' : 'Siguiente →'}</button>
        </div>
      </div>
    `;

    host.innerHTML = isFullScreen ? `
      <div style="min-height:100vh; min-height:100dvh; width:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:2rem 1.25rem; box-sizing:border-box; background:#0b1224 url('assets/group_register_bg.jpg') center center / cover no-repeat; position:relative; overflow-x:hidden;">
        <div style="position:fixed; inset:0; background:radial-gradient(circle at center, rgba(10, 20, 52, 0.42) 0%, rgba(4, 10, 30, 0.78) 100%); pointer-events:none; z-index:0;"></div>
        <div style="position:relative; z-index:2; width:100%; max-width:${w.step === 1 ? '680px' : '580px'}; text-align:center; margin:0 auto;">
          <a href="javascript:void(0)" onclick="window.appRouter.exitGroupRegisterView()" style="text-decoration:none; display:inline-flex; justify-content:center; align-items:center; gap:0.65rem; margin-bottom:1.35rem; cursor:pointer;">
            <span style="font-size:clamp(2rem, 8vw, 2.7rem); filter:drop-shadow(0 0 16px rgba(0,245,212,0.85));">🎓</span>
            <span style="font-size:clamp(1.9rem, 8vw, 2.55rem); font-weight:900; letter-spacing:-0.02em; color:#ffffff !important; text-shadow:0 4px 20px rgba(0,0,0,0.95);">
              MEN<span style="color:#00f5d4 !important; text-shadow:0 0 25px rgba(0,245,212,0.95), 0 2px 10px rgba(0,0,0,0.9);">TIX</span>
            </span>
          </a>
          ${stepCardHtml}
          <div style="margin-top:2rem;">
            <a href="javascript:void(0)" onclick="window.appRouter.exitGroupRegisterView()" style="font-size:1rem; font-weight:750; color:#ffffff !important; text-decoration:none; text-shadow:0 2px 10px rgba(0,0,0,0.95);">
              ← Volver al inicio
            </a>
          </div>
        </div>
      </div>
    ` : stepCardHtml;

    const firstInput = host.querySelector('input');
    if (firstInput && w.step !== 6 && !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) {
      setTimeout(() => { try { firstInput.focus({ preventScroll: true }); } catch (e) {} }, 40);
    }
  }

  // Registro global de cuentas: cada persona que crea cuenta / inicia sesión queda visible para el Admin con su animal
  getAuthToken() {
    try { return localStorage.getItem('mentix_auth_token') || ''; } catch (e) { return ''; }
  }

  setAuthToken(token) {
    try {
      if (token) localStorage.setItem('mentix_auth_token', String(token));
      else localStorage.removeItem('mentix_auth_token');
    } catch (e) {}
  }

  getAuthHeaders(extra = {}) {
    const h = { ...extra };
    const isLocal = typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname || '');
    if (isLocal) return h;
    const token = this.getAuthToken();
    if (token) h['X-Mentix-Token'] = token;
    return h;
  }

  async pushUserToRegistry(user, adminUpdate = false, isNewRegistration = false) {
    if (!user || user.isGuest || /^guest_/.test(String(user.id || ''))) return;
    if (!user.email && !user.id) return;
    const nowIso = new Date().toISOString();
    const safe = {
      id: user.id, name: user.name, username: user.username, email: user.email,
      avatar: user.avatar, role: user.role || 'student', xp: user.xp || 0, level: user.level || 1,
      levelName: user.levelName || 'Principiante', institution: user.institution || 'Comunidad MENTIX',
      provider: user.provider || 'local', isBlocked: !!user.isBlocked,
      lastLoginAt: nowIso, createdAt: user.createdAt || nowIso
    };
    // Publicar SIEMPRE en el directorio global en tiempo real (MQTT retenido) para que el Admin vea al instante a toda persona que entre a Mentix, incluso desde GitHub Pages
    try {
      if (window.realtimeEngine && typeof window.realtimeEngine.publishUserDirectoryEntry === 'function') {
        window.realtimeEngine.publishUserDirectoryEntry({ ...safe, isNewRegistration: !!isNewRegistration, adminUpdate: !!adminUpdate }, false);
      }
    } catch (e) {}
    try {
      if (window.supabaseService && typeof window.supabaseService.saveUser === 'function') {
        window.supabaseService.saveUser(safe);
      }
    } catch (e) {}
    try {
      const res = await fetch(`${this.getApiBase()}/api/challenges`, {
        method: 'POST',
        headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          type: 'USER_SYNC',
          user: safe,
          adminUpdate: !!adminUpdate,
          isNewRegistration: !!isNewRegistration,
          passwordHash: user.passwordHash || undefined
        })
      });
      if (res && res.ok) {
        const j = await res.json().catch(() => ({}));
        if (j && j.authToken && !adminUpdate) {
          this.setAuthToken(j.authToken);
        }
        if (j && j.deleted && !adminUpdate && !isNewRegistration) {
          this.handleAccountDeletedByAdmin(user.id, user.email);
        }
      }
    } catch (e) {}
  }

  async deleteUserFromRegistry(userId, email) {
    if (!userId && !email) return;
    try {
      if (window.realtimeEngine && typeof window.realtimeEngine.publishUserDirectoryEntry === 'function') {
        window.realtimeEngine.publishUserDirectoryEntry({ id: String(userId || ''), email: String(email || '').trim().toLowerCase() }, true);
      }
    } catch (e) {}
    try {
      await fetch(`${this.getApiBase()}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'USER_DELETE', userId: String(userId || ''), email: String(email || '').trim().toLowerCase() })
      });
    } catch (e) {}
  }

  applyBlockedOverlay(isBlocked) {
    const existing = document.getElementById('mentix-blocked-account-overlay');
    if (!isBlocked) {
      if (existing) existing.remove();
      if (this._blockedKeyHandler) {
        window.removeEventListener('keydown', this._blockedKeyHandler, true);
        this._blockedKeyHandler = null;
      }
      document.body.style.overflow = '';
      return;
    }
    if (existing) return;
    document.body.style.overflow = 'hidden';
    const overlay = document.createElement('div');
    overlay.id = 'mentix-blocked-account-overlay';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:99999999; background:rgba(15, 23, 42, 0.72); backdrop-filter:blur(5px); display:flex; align-items:center; justify-content:center; padding:1.5rem; pointer-events:all; user-select:none;';
    overlay.innerHTML = `
      <div style="background:#ffffff; color:#0f172a; border-radius:24px; max-width:460px; width:100%; padding:2.2rem 2rem; text-align:center; box-shadow:0 25px 70px rgba(0,0,0,0.45); border:2px solid #ef4444; font-family:'Outfit','Inter',sans-serif;">
        <div style="width:74px; height:74px; margin:0 auto 1rem; border-radius:50%; background:#fee2e2; display:flex; align-items:center; justify-content:center; font-size:2.2rem;">🔒</div>
        <h2 style="margin:0 0 0.65rem; font-size:1.55rem; font-weight:900; color:#b91c1c;">Cuenta Bloqueada</h2>
        <p style="margin:0 0 1.4rem; font-size:0.98rem; line-height:1.55; color:#334155; font-weight:600;">
          Tu cuenta ha sido bloqueada temporalmente por el Administrador de MENTIX.<br><br>
          Permaneces conectado en la plataforma, pero <strong>no puedes realizar ninguna acción</strong> hasta que el Administrador la desbloquee.
        </p>
        <div style="display:inline-flex; align-items:center; gap:0.5rem; background:#fef2f2; border:1px solid #fecaca; color:#991b1b; padding:0.45rem 1rem; border-radius:999px; font-size:0.82rem; font-weight:800; margin-bottom:1.25rem;">
          <span>⏳</span> Esperando desbloqueo en tiempo real...
        </div>
        <div>
          <button type="button" id="mentix-blocked-logout-btn" onclick="window.appRouter && window.appRouter.logout(true)" style="background:#f1f5f9; border:1.5px solid #cbd5e1; color:#475569; border-radius:999px; padding:0.55rem 1.25rem; font-size:0.85rem; font-weight:800; cursor:pointer;">
            🚪 Cerrar sesión
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    if (!this._blockedKeyHandler) {
      this._blockedKeyHandler = (ev) => {
        if (!document.getElementById('mentix-blocked-account-overlay')) return;
        ev.preventDefault();
        ev.stopPropagation();
      };
      window.addEventListener('keydown', this._blockedKeyHandler, true);
    }
  }

  showLiveAccountNotice(text, bg = '#0f172a') {
    try {
      const old = document.getElementById('mentix-live-account-toast');
      if (old) old.remove();
      const el = document.createElement('div');
      el.id = 'mentix-live-account-toast';
      el.style.cssText = `position:fixed; top:18px; left:50%; transform:translateX(-50%); z-index:99999998; background:${bg}; color:#ffffff; padding:0.85rem 1.4rem; border-radius:999px; font-weight:800; font-size:0.92rem; box-shadow:0 12px 35px rgba(0,0,0,0.35); border:1.5px solid rgba(255,255,255,0.22); max-width:92vw; text-align:center;`;
      el.textContent = text;
      document.body.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.remove(); }, 5000);
    } catch (e) {}
  }

  handleAccountDeletedByAdmin(targetId, targetEmail) {
    const idKey = String(targetId || '').trim();
    const emKey = String(targetEmail || '').trim().toLowerCase();
    const matchesUser = (u) => u && ((idKey && String(u.id || '') === idKey) || (emKey && String(u.email || '').toLowerCase() === emKey));

    if (window.appState && Array.isArray(window.appState.users)) {
      window.appState.users = window.appState.users.filter(u => !matchesUser(u));
      try { localStorage.setItem('mentix_users', JSON.stringify(window.appState.users)); } catch (e) {}
      try { localStorage.setItem('te_reto_users', JSON.stringify(window.appState.users)); } catch (e) {}
    }

    const cur = window.appState && window.appState.currentUser;
    if (matchesUser(cur) && localStorage.getItem('te_reto_session') === '1') {
      if (this._accountDeleteHandled) return;
      this._accountDeleteHandled = true;
      this.applyBlockedOverlay(false);
      try {
        if (window.supabaseService && window.supabaseService.client) {
          window.supabaseService.client.auth.signOut().catch(() => {});
        }
      } catch (e) {}
      localStorage.removeItem('te_reto_session');
      localStorage.removeItem('te_reto_current_user');
      alert('🗑️ Tu cuenta ha sido eliminada de MENTIX por el Administrador.\n\nYa no puedes entrar con esta cuenta; deberás crear una nueva si deseas volver a ingresar.');
      window.location.hash = '';
      window.location.reload();
    }
  }

  applyRemoteUserControl(data) {
    if (!data || !data.action) return;
    const idKey = String(data.userId || '').trim();
    const emKey = String(data.email || '').trim().toLowerCase();
    const matchesUser = (u) => u && ((idKey && String(u.id || '') === idKey) || (emKey && String(u.email || '').toLowerCase() === emKey));

    if (data.action === 'delete') {
      this.handleAccountDeletedByAdmin(idKey, emKey);
      if (this.currentView === 'admin' && window.AdminView && typeof window.AdminView.renderActiveTab === 'function') {
        window.AdminView.renderActiveTab();
      }
      return;
    }

    if (window.appState && Array.isArray(window.appState.users)) {
      const targetInList = window.appState.users.find(matchesUser);
      if (targetInList) {
        if (data.action === 'role' && data.role) {
          targetInList.role = data.role;
          targetInList.isAdmin = (data.role === 'admin');
        }
        if (data.action === 'block') {
          targetInList.isBlocked = !!data.isBlocked;
        }
      }
    }

    const cur = window.appState && window.appState.currentUser;
    const isMe = matchesUser(cur) && localStorage.getItem('te_reto_session') === '1';

    if (isMe) {
      if (data.action === 'role' && data.role && cur.role !== data.role) {
        cur.role = data.role;
        cur.isAdmin = (data.role === 'admin');
        try { saveGlobalState(window.appState); } catch (e) {}
        this.updateNavbar();
        const roleLabels = { admin: '🛡️ Administrador', teacher: '👨‍🏫 Docente', student: '🎓 Estudiante' };
        this.showLiveAccountNotice(`✨ Tu rol en MENTIX ahora es: ${roleLabels[data.role] || data.role}`, '#0284c7');

        if (this.currentView === 'admin' && data.role !== 'admin') {
          this.navigate('home');
        } else if (this.currentView === 'teacher' && data.role === 'student') {
          this.navigate('home');
        } else {
          if (this.currentView === 'projects' && window.ProjectsView && window.ProjectsView.viewMode !== 'wizard') window.ProjectsView.render();
          else if (this.currentView === 'home' && window.HomeView) window.HomeView.render();
          else if (this.currentView === 'profile' && window.ProfileView) window.ProfileView.render();
          else if (this.currentView === 'admin' && window.AdminView) window.AdminView.render();
        }
      } else if (data.action === 'block') {
        const nextBlocked = !!data.isBlocked;
        const prevBlocked = !!cur.isBlocked;
        cur.isBlocked = nextBlocked;
        try { saveGlobalState(window.appState); } catch (e) {}
        this.applyBlockedOverlay(nextBlocked);
        if (prevBlocked && !nextBlocked) {
          this.showLiveAccountNotice('🔓 ¡Tu cuenta ha sido desbloqueada por el Administrador! Ya puedes usar MENTIX.', '#059669');
        }
      }
    } else if (this.currentView === 'admin' && window.AdminView && typeof window.AdminView.renderActiveTab === 'function') {
      try { saveGlobalState(window.appState); } catch (e) {}
      window.AdminView.renderActiveTab();
    }
  }

  async syncCurrentUserStatusFromCloud() {
    const cur = window.appState && window.appState.currentUser;
    if (!cur || cur.isGuest || localStorage.getItem('te_reto_session') !== '1') return;
    if (this._syncingCurUserStatus) return;
    this._syncingCurUserStatus = true;
    try {
      const base = this.getApiBase();
      const [rUsers, rDel] = await Promise.all([
        fetch(`${base}/api/challenges?users=1&t=${Date.now()}`, { cache: 'no-store' }).catch(() => null),
        fetch(`${base}/api/challenges?deletedUsers=1&t=${Date.now()}`, { cache: 'no-store' }).catch(() => null)
      ]);
      const usersList = (rUsers && rUsers.ok) ? await rUsers.json().catch(() => null) : null;
      const delList = (rDel && rDel.ok) ? await rDel.json().catch(() => null) : null;
      const idKey = String(cur.id || '').trim();
      const emKey = String(cur.email || '').trim().toLowerCase();
      const matchFn = (x) => x && ((idKey && String(x.id || '') === idKey) || (emKey && String(x.email || '').toLowerCase() === emKey));

      const inActive = Array.isArray(usersList) ? usersList.find(matchFn) : null;
      const inDeleted = Array.isArray(delList) ? delList.find(matchFn) : null;

      if (inDeleted && !inActive) {
        this.handleAccountDeletedByAdmin(cur.id, cur.email);
        return;
      }
      if (inActive) {
        if (inActive.role && inActive.role !== cur.role) {
          this.applyRemoteUserControl({ action: 'role', userId: cur.id, email: cur.email, role: inActive.role });
        }
        if (!!inActive.isBlocked !== !!cur.isBlocked) {
          this.applyRemoteUserControl({ action: 'block', userId: cur.id, email: cur.email, isBlocked: !!inActive.isBlocked });
        } else if (inActive.isBlocked) {
          this.applyBlockedOverlay(true);
        }
      }
    } catch (e) {} finally {
      this._syncingCurUserStatus = false;
    }
  }

  queueUserRegistrySync() {
    const u = window.appState && window.appState.currentUser;
    if (!u || u.isGuest) return;
    const sig = [u.id, u.name, u.avatar, u.xp, u.level, u.role].join('|');
    if (sig === this._lastUserRegistrySig) return;
    this._lastUserRegistrySig = sig;
    clearTimeout(this._userRegistryTimer);
    this._userRegistryTimer = setTimeout(() => this.pushUserToRegistry(u), 1500);
  }

  async hashPassword(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const data = new TextEncoder().encode(cleanEmail + ':' + String(password || ''));
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async syncAdminGroupsWithCloud() {
    try {
      const base = this.getApiBase();
      let adminGroupsList = null;
      try {
        const hdrs = this.getAuthHeaders();
        const curEmail = window.appState?.currentUser?.email;
        if (curEmail) hdrs['X-Mentix-Email'] = curEmail;
        const res = await fetch(`${base}/api/challenges?adminGroups=1&t=${Date.now()}`, {
          cache: 'no-store',
          headers: hdrs
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.adminGroups)) adminGroupsList = data.adminGroups;
        }
      } catch (e) {}
      // Respaldo directo desde GitHub (mentix-data) si Vercel está pausado o sin respuesta
      if (!adminGroupsList) {
        try {
          const rGh = await fetch(`https://raw.githubusercontent.com/meli030814abc-sys/Mentix/mentix-data/data/admin_groups.json?t=${Date.now()}`, { cache: 'no-store' });
          if (rGh.ok) {
            const jGh = await rGh.json();
            if (Array.isArray(jGh)) adminGroupsList = jGh;
          }
        } catch (e) {}
      }
      const applySupaInstThemes = (groupsArr, supaInsts) => {
        if (!Array.isArray(groupsArr) || !Array.isArray(supaInsts)) return;
        let themeMap = {};
        try { themeMap = JSON.parse(localStorage.getItem('mentix_theme_modes_v1') || '{}'); } catch (e) {}
        groupsArr.forEach(g => {
          const gUuid = (window.supabaseService && typeof window.supabaseService.toUuid === 'function' && g.id) ? window.supabaseService.toUuid(g.id) : '';
          const match = supaInsts.find(si =>
            String(si.id) === String(g.id) ||
            (gUuid && String(si.id) === gUuid) ||
            (g.code && si.code && String(si.code) === String(g.code))
          );
          if (match) {
            if (match.logo_url) g.logoUrl = match.logo_url;
            if (match.icon_url) g.iconUrl = match.icon_url;
            const supaMode = match.settings?.student_theme_mode;
            if (supaMode) {
              g.studentThemeMode = supaMode;
              themeMap[`inst:${String(g.id)}`] = supaMode;
            }
            const subjModes = match.settings?.subject_theme_modes || {};
            if (Array.isArray(g.subjects)) {
              g.subjects.forEach(s => {
                if (!s) return;
                const sm = subjModes[String(s.id)] || (s.code && subjModes[String(s.code)]) || supaMode || s.studentThemeMode;
                if (sm) {
                  s.studentThemeMode = sm;
                  if (s.id) themeMap[`subj:${String(s.id)}`] = sm;
                  if (s.code) themeMap[`code:${String(s.code)}`] = sm;
                }
              });
            }
          }
        });
        try { localStorage.setItem('mentix_theme_modes_v1', JSON.stringify(themeMap)); } catch (e) {}
      };
      if (window.supabaseService && typeof window.supabaseService.getInstitutions === 'function') {
        try {
          const supaInsts = await window.supabaseService.getInstitutions();
          if (Array.isArray(supaInsts) && supaInsts.length > 0 && Array.isArray(window.appState?.adminGroups)) {
            applySupaInstThemes(window.appState.adminGroups, supaInsts);
          }
        } catch (e) {}
      }
      if (Array.isArray(adminGroupsList)) {
        const prevMap = {};
        const prevIconMap = {};
        const prevThemeMap = {};
        (Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : []).forEach(pg => {
          if (pg && pg.id && pg.logoUrl) prevMap[String(pg.id)] = pg.logoUrl;
          if (pg && pg.id && pg.iconUrl) prevIconMap[String(pg.id)] = pg.iconUrl;
          if (pg && pg.id && pg.studentThemeMode) prevThemeMap[String(pg.id)] = pg.studentThemeMode;
        });
        adminGroupsList.forEach(g => {
          if (g && g.id && !g.logoUrl && prevMap[String(g.id)]) g.logoUrl = prevMap[String(g.id)];
          if (g && g.id && !g.iconUrl && prevIconMap[String(g.id)]) g.iconUrl = prevIconMap[String(g.id)];
          if (g && g.id && !g.studentThemeMode && prevThemeMap[String(g.id)]) g.studentThemeMode = prevThemeMap[String(g.id)];
        });
        window.appState.adminGroups = adminGroupsList;
        if (window.supabaseService && typeof window.supabaseService.getInstitutions === 'function') {
          try {
            const supaInsts = await window.supabaseService.getInstitutions();
            if (Array.isArray(supaInsts)) {
              applySupaInstThemes(window.appState.adminGroups, supaInsts);
            }
          } catch (e) {}
        }
        if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
        if (this.currentView === 'home' && window.HomeView && typeof window.HomeView.render === 'function') {
          window.HomeView.render();
        }
      }
    } catch (e) {}
  }

  async syncGroupsWithCloud() {
    try {
      await this.syncAdminGroupsWithCloud();
      if (window.TeacherView && typeof window.TeacherView.syncGroupsFromCloud === 'function') {
        await window.TeacherView.syncGroupsFromCloud();
      } else {
        const base = this.getApiBase();
        let cloudGroups = null;
        try {
          const res = await fetch(`${base}/api/challenges?teacherGroups=1&t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.groups)) cloudGroups = data.groups;
          }
        } catch (e) {}
        if (!cloudGroups) {
          try {
            const rGh = await fetch(`https://raw.githubusercontent.com/meli030814abc-sys/Mentix/mentix-data/data/teacher_groups.json?t=${Date.now()}`, { cache: 'no-store' });
            if (rGh.ok) {
              const jGh = await rGh.json();
              if (Array.isArray(jGh)) cloudGroups = jGh;
            }
          } catch (e) {}
        }
        if (Array.isArray(cloudGroups)) {
          const localGroups = Array.isArray(window.appState?.groups) ? window.appState.groups : [];
          const map = new Map();
          localGroups.forEach(g => { if (g && g.id) map.set(g.id, g); });
          cloudGroups.forEach(cg => {
            if (!cg || !cg.id) return;
            const local = map.get(cg.id);
            if (!local || (cg.updatedAt || 0) >= (local.updatedAt || 0)) {
              map.set(cg.id, cg);
            }
          });
          window.appState.groups = Array.from(map.values());
          if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
        }
      }
    } catch(e) {}
  }

  matchInstitutionalDomain(email, domain) {
    const uEmail = String(email || '').toLowerCase().trim();
    const rawDomain = String(domain || '').toLowerCase().trim();
    if (!uEmail || !rawDomain) return false;
    const cleanDomain = rawDomain.replace(/^@/, '');
    if (!cleanDomain) return false;
    const atIdx = uEmail.lastIndexOf('@');
    if (atIdx < 0) return false;
    const userHost = uEmail.slice(atIdx + 1);
    return userHost === cleanDomain || userHost.startsWith(cleanDomain + '.') || uEmail.endsWith('@' + cleanDomain);
  }

  getAdminGroupsForUser(user) {
    const u = user || window.appState?.currentUser;
    if (!u || u.isGuest || !u.email) return [];
    const role = String(u.role || 'student').toLowerCase().trim();
    if (role === 'admin' || role === 'administrador' || u.isAdmin === true || role === 'teacher' || role === 'docente' || role === 'profesor') {
      return [];
    }
    const adminGroups = Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [];
    const uGroupId = String(u.groupId || '').trim();
    const uGroupCode = String(u.groupCode || '').toUpperCase().trim();
    const uId = String(u.id || '').trim();
    const uEmail = String(u.email || '').toLowerCase().trim();

    // Filtrar estrictamente por la asignatura/grupo del estudiante (no por toda la institución)
    if (uGroupId || uGroupCode) {
      return adminGroups.filter(grp => {
        if (!grp || grp.isActive === false) return false;
        const gId = String(grp.id || '').trim();
        const gCode = String(grp.accessCode || grp.code || '').toUpperCase().trim();
        return (uGroupId && gId === uGroupId) || (uGroupCode && gCode === uGroupCode);
      });
    }

    return adminGroups.filter(grp => {
      if (!grp || grp.isActive === false) return false;
      const students = Array.isArray(grp.students) ? grp.students : [];
      return students.some(s => s && ((uId && String(s.id || '').trim() === uId) || (uEmail && String(s.email || '').toLowerCase().trim() === uEmail)));
    });
  }

  isChallengeInstitutionalExclusive(c) {
    if (!c) return false;
    if (c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive') return true;
    const cid = String(c.id || '').trim();
    const rules = Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [];
    return rules.some(r => r && (String(r.activeExamId || '').trim() === cid || (Array.isArray(r.assignedExamIds) && r.assignedExamIds.map(String).includes(cid))));
  }

  canUserAccessChallenge(c, user) {
    if (!c) return false;
    const u = user || window.appState?.currentUser;
    const role = String(u?.role || 'student').toLowerCase().trim();
    if (role === 'admin' || role === 'administrador' || u?.isAdmin === true) return true;
    const isOwner = this.isChallengeOwner(c);
    if (isOwner) return true;

    const pType = String(c.projectType || c.project_type || '').toLowerCase().trim();
    const isQuiz = pType === 'quiz' || (!['presentation', 'video', 'document', 'url'].includes(pType) && Array.isArray(c.questions) && c.questions.length > 0);
    if (!isQuiz) return true;

    const cid = String(c.id || '').trim();
    const activeAdminGroups = this.getAdminGroupsForUser(u);
    if (activeAdminGroups.length > 0) {
      // Usuario institucional con regla activa: SOLO puede acceder a su único cuestionario asignado
      return activeAdminGroups.some(grp => String(grp.activeExamId || '').trim() === cid);
    }

    // Usuario general: no puede acceder a ningún cuestionario institucional exclusivo
    if (this.isChallengeInstitutionalExclusive(c)) return false;
    return true;
  }

  async verifyExamAccessOnServer(examId) {
    try {
      const res = await fetch(`${this.getApiBase()}/api/challenges?checkExamAccess=${encodeURIComponent(String(examId))}&t=${Date.now()}`, {
        cache: 'no-store',
        headers: this.getAuthHeaders()
      });
      if (res.status === 403) {
        const j = await res.json().catch(() => ({}));
        return { allowed: false, error: j.error || 'Acceso no autorizado a este cuestionario.' };
      }
      if (res.ok) {
        const j = await res.json().catch(() => ({}));
        return { allowed: j.allowed !== false, challenge: j.challenge || null, error: j.error || '' };
      }
    } catch (e) {}
    return { allowed: true };
  }

  syncStudentToAdminGroup(grp, user, progressObj = null) {
    if (!grp || grp.isActive === false || !user || !user.email) return;
    if (!Array.isArray(grp.students)) grp.students = [];
    const uEmail = String(user.email || '').toLowerCase().trim();
    const uId = String(user.id || '').trim();
    const idx = grp.students.findIndex(s => s && ((uEmail && String(s.email || '').toLowerCase().trim() === uEmail) || (uId && String(s.id || '').trim() === uId)));
    const prev = idx >= 0 ? grp.students[idx] : {};
    const studentEntry = {
      ...prev,
      id: prev.id || uId || ('st_' + Date.now()),
      name: user.name || user.username || prev.name || 'Estudiante',
      email: uEmail,
      avatar: user.avatar || prev.avatar || '🎓',
      completed: Boolean((progressObj && progressObj.isCompleted) || (progressObj && progressObj.completed) || prev.completed),
      score: Math.max(Number(prev.score || 0), Number(progressObj?.score || 0)),
      accuracy: Math.max(Number(prev.accuracy || 0), Number(progressObj?.accuracy || 0)),
      attemptsCount: Math.max(Number(prev.attemptsCount || 0), Number(progressObj?.attemptsCount || 0)),
      xpEarned: Math.max(Number(prev.xpEarned || 0), Number(progressObj?.xpEarned || 0)),
      completedAt: progressObj?.completedAt || prev.completedAt || '',
      lastSeenAt: Date.now()
    };
    if (idx >= 0) grp.students[idx] = studentEntry;
    else grp.students.push(studentEntry);
    grp.updatedAt = Date.now();
    try { if (typeof saveGlobalState === 'function') saveGlobalState(window.appState); } catch (e) {}

    // Sincronizar con la nube con token verificado para validar dominio en backend
    try {
      const base = this.getApiBase();
      fetch(`${base}/api/challenges`, {
        method: 'POST',
        headers: this.getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ type: 'SYNC_ADMIN_GROUP_STUDENT', groupId: grp.id, student: studentEntry })
      }).catch(() => {});
    } catch (e) {}
  }

  reportInstitutionalExamProgress(user, challenge, resObj) {
    const u = user || window.appState?.currentUser;
    if (!u || !u.email) return;
    const matchedGroups = this.getAdminGroupsForUser(u);
    matchedGroups.forEach(grp => {
      const targetId = String(challenge?.id || '').trim();
      const grpExamIds = [grp.activeExamId, ...(Array.isArray(grp.assignedExamIds) ? grp.assignedExamIds : [])].filter(Boolean).map(String);
      if (!targetId || grpExamIds.length === 0 || grpExamIds.includes(targetId)) {
        this.syncStudentToAdminGroup(grp, u, resObj);
      }
    });
  }

  isUserInGroup(user, grp) {
    if (!user || !grp) return false;
    const u = user;
    const uId = String(u.id || '').trim().toLowerCase();
    const uEmail = String(u.email || '').trim().toLowerCase();
    const uName = String(u.name || '').trim().toLowerCase();
    const uUser = String(u.username || '').trim().toLowerCase();
    const grpCode = String(grp.accessCode || '').replace(/\D/g, '').trim();

    // 1. Vinculación directa por código o ID de grupo (grupos de profesor)
    if (u.groupId && String(u.groupId) === String(grp.id)) return true;
    if (u.groupCode && grpCode && String(u.groupCode).replace(/\D/g, '').trim() === grpCode) return true;
    const localCode = String(localStorage.getItem('mentix_student_group_code') || '').replace(/\D/g, '').trim();
    if (localCode && grpCode && localCode === grpCode) return true;

    // 2. Miembros registrados en el grupo docente
    const members = Array.isArray(grp.students) ? grp.students : [];
    return members.some(m => {
      if (!m) return false;
      const mId = String(m.id || '').trim().toLowerCase();
      const mEmail = String(m.email || '').trim().toLowerCase();
      const mName = String(m.name || '').trim().toLowerCase();
      return (uId && mId && uId === mId) ||
        (uEmail && mEmail && uEmail === mEmail) ||
        (uName && mName && uName === mName) ||
        (uUser && mName && uUser === mName) ||
        (uUser && mId && uUser === mId);
    });
  }

  isExamAssignedToUser(challenge, user) {
    if (!challenge || !user) return false;
    const scheduled = this.getScheduledExamsForUser(user);
    const targetId = String(challenge.id || '').trim();
    return scheduled.some(item => item && item.exam && String(item.exam.id || '').trim() === targetId);
  }

  getScheduledExamsForUser(user) {
    const u = user || window.appState?.currentUser;
    if (!u || u.isGuest) return [];
    const now = Date.now();
    const result = [];
    const seenExamIds = new Set();

    const pushGroupExams = (grp, isInstitutionalAdmin = false) => {
      const examIds = [];
      if (grp.activeExamId) examIds.push(grp.activeExamId);
      if (Array.isArray(grp.assignedExamIds)) {
        grp.assignedExamIds.forEach(id => { if (id && !examIds.includes(id)) examIds.push(id); });
      }
      if (grp.examId && !examIds.includes(grp.examId)) examIds.push(grp.examId);
      if (Array.isArray(grp.examIds)) {
        grp.examIds.forEach(id => { if (id && !examIds.includes(id)) examIds.push(id); });
      }

      examIds.forEach(examId => {
        const idStr = String(examId);
        if (seenExamIds.has(idStr)) return;
        seenExamIds.add(idStr);

        let exam = this.resolveChallenge(examId);
        if (!exam) return;

        const schedMs = grp.scheduledAt ? new Date(grp.scheduledAt).getTime() : 0;
        const isFuture = !isNaN(schedMs) && schedMs > now;
        const formattedDate = grp.scheduledAt && !isNaN(schedMs)
          ? new Date(schedMs).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
          : 'Disponible ahora';

        const enriched = {
          ...exam,
          _groupName: grp.name || 'Tu Grupo',
          _groupId: grp.id,
          _groupCode: grp.accessCode || '',
          _institutionDomain: grp.institutionDomain || '',
          _isInstitutionalAdmin: isInstitutionalAdmin,
          _scheduledAt: grp.scheduledAt || '',
          _scheduledDate: formattedDate,
          _isGroupAssigned: true,
          _isReady: !isFuture
        };

        result.push({
          group: grp,
          exam: enriched,
          scheduledAt: grp.scheduledAt || '',
          isReady: !isFuture,
          formattedDate
        });
      });
    };

    // 1. Primero revisar asignaturas dentro de Instituciones (por código de grupo/asignatura o matrícula)
    const uCodeClean = String(u.groupCode || localStorage.getItem('mentix_student_group_code') || '').replace(/\D/g, '').trim();
    const uEmailLow = String(u.email || '').trim().toLowerCase();
    const adminGroupsAll = Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [];
    adminGroupsAll.forEach(g => {
      if (!g || !Array.isArray(g.subjects)) return;
      g.subjects.forEach(s => {
        if (!s) return;
        const sCode = String(s.code || '').replace(/\D/g, '').trim();
        const codeMatch = uCodeClean && sCode && uCodeClean === sCode;
        const idMatch = u.groupId && (String(u.groupId) === String(s.id));
        const supaEnrolled = Array.isArray(window._supaSubjectEnrollmentsMap?.[String(s.id)]) ? window._supaSubjectEnrollmentsMap[String(s.id)] : [];
        const stuMatch = (Array.isArray(s.students) && s.students.some(st => st && st.email && String(st.email).toLowerCase() === uEmailLow))
          || supaEnrolled.some(st => st && (st.email || st.student_email) && String(st.email || st.student_email).toLowerCase() === uEmailLow);
        if (uCodeClean ? (codeMatch) : (idMatch || stuMatch)) {
          pushGroupExams({
            ...g,
            id: s.id,
            name: `${g.name} — ${s.name}`,
            accessCode: s.code,
            activeExamId: s.examId,
            assignedExamIds: Array.isArray(s.examIds) && s.examIds.length ? s.examIds : (s.examId ? [s.examId] : []),
            scheduledAt: s.scheduledAt || g.scheduledAt
          }, true);
        }
      });
    });

    if (uCodeClean && result.length > 0) return result;

    // 2. Revisar Grupos Institucionales del Admin (por dominio de correo institucional)
    const adminMatched = this.getAdminGroupsForUser(u);
    if (adminMatched.length > 0) {
      adminMatched.forEach(grp => pushGroupExams(grp, true));
    }

    // 3. Revisar grupos docentes por código
    const teacherGroups = Array.isArray(window.appState?.groups) ? window.appState.groups : [];
    teacherGroups.forEach(grp => {
      if (!grp || !this.isUserInGroup(u, grp)) return;
      pushGroupExams(grp, false);
    });
    return result;
  }

  async checkAndShowScheduledExamsOnLogin(user) {
    try {
      await this.pushUserToRegistry(user);
      await Promise.all([
        this.syncAdminGroupsWithCloud(),
        this.syncChallengesWithCloud(true),
        (window.TeacherView && typeof window.TeacherView.syncGroupsFromCloud === 'function')
          ? window.TeacherView.syncGroupsFromCloud().catch(() => {})
          : Promise.resolve()
      ]);

      // Registrar acceso del usuario institucional (regla activa)
      const matchedAdminGroups = this.getAdminGroupsForUser(user);
      if (matchedAdminGroups.length > 0 && user) {
        user.adminGroupId = matchedAdminGroups[0].id;
        user.institutionDomain = matchedAdminGroups[0].institutionDomain || '';
        matchedAdminGroups.forEach(grp => this.syncStudentToAdminGroup(grp, user));
      }

      if (this.currentView === 'home' && window.HomeView && typeof window.HomeView.render === 'function') {
        window.HomeView.render();
      }
      // Si es usuario institucional, su pantalla principal ya está adaptada de forma limpia y directa sin modales invasivos
      if (matchedAdminGroups.length > 0) return;

      const scheduled = this.getScheduledExamsForUser(user);
      if (scheduled.length === 0) return;

      const existing = document.getElementById('scheduled-exam-login-modal');
      if (existing) existing.remove();

      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const overlay = document.createElement('div');
      overlay.id = 'scheduled-exam-login-modal';
      overlay.style.cssText = 'position:fixed; inset:0; z-index:10070; background:rgba(15,23,42,0.72); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:1rem;';
      overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

      overlay.innerHTML = `
        <div style="width:100%; max-width:560px; background:#ffffff; border-radius:26px; border:2px solid #dbeafe; box-shadow:0 28px 70px rgba(15,23,42,0.38); overflow:hidden; color:#0f172a;">
          <div style="padding:1.35rem 1.5rem; background:linear-gradient(135deg, #4f46e5, #0ea5e9); color:#ffffff; display:flex; align-items:center; justify-content:space-between; gap:1rem;">
            <div>
              <div style="font-size:0.78rem; font-weight:850; text-transform:uppercase; letter-spacing:0.7px; opacity:0.9;">📅 Examen programado de tu grupo</div>
              <h3 style="margin:0.2rem 0 0; font-size:1.3rem; font-weight:950; color:#ffffff;">¡Tienes ${scheduled.length === 1 ? 'un examen listo' : scheduled.length + ' exámenes programados'}!</h3>
            </div>
            <button type="button" onclick="document.getElementById('scheduled-exam-login-modal')?.remove()" style="width:34px; height:34px; border-radius:50%; border:1.5px solid rgba(255,255,255,0.4); background:rgba(255,255,255,0.16); color:#ffffff; font-weight:900; cursor:pointer;">✕</button>
          </div>

          <div style="padding:1.35rem 1.5rem; display:flex; flex-direction:column; gap:0.9rem; max-height:60vh; overflow-y:auto;">
            ${scheduled.map(item => `
              <div style="padding:1rem 1.15rem; border-radius:18px; background:#f8fafc; border:1.5px solid #e2e8f0; display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
                <div style="min-width:180px; flex:1;">
                  <div style="font-size:0.76rem; font-weight:850; color:#6366f1; margin-bottom:0.2rem;">👥 Grupo: ${esc(item.group.name)}</div>
                  <div style="font-size:1.05rem; font-weight:900; color:#0f172a; margin-bottom:0.25rem;">${esc(item.exam.title)}</div>
                  <div style="font-size:0.82rem; font-weight:650; color:#475569;">📅 ${esc(item.formattedDate)} · ${(item.exam.questions || []).length} preguntas</div>
                </div>
                ${item.isReady ? `
                  <button
                    type="button"
                    onclick="document.getElementById('scheduled-exam-login-modal')?.remove(); window.appRouter.startSinglePlayer('${esc(item.exam.id)}', { fromGroup: true })"
                    style="padding:0.7rem 1.25rem; border-radius:999px; border:none; background:linear-gradient(135deg, #10b981, #059669); color:#ffffff; font-weight:900; font-size:0.88rem; cursor:pointer; box-shadow:0 8px 20px rgba(16,185,129,0.32); white-space:nowrap;"
                  >
                    🚀 Presentar Ahora
                  </button>
                ` : `
                  <span style="padding:0.45rem 0.9rem; border-radius:999px; background:#fef3c7; color:#b45309; font-weight:850; font-size:0.8rem; border:1px solid #fde68a; white-space:nowrap;">
                    ⏳ Programado
                  </span>
                `}
              </div>
            `).join('')}
          </div>

          <div style="padding:0.9rem 1.5rem 1.25rem; display:flex; justify-content:flex-end;">
            <button type="button" onclick="document.getElementById('scheduled-exam-login-modal')?.remove()" style="padding:0.6rem 1.2rem; border-radius:999px; border:1.5px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:800; cursor:pointer;">Ver después</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
    } catch (e) {}
  }

  finishAuth(user, message, isNewRegistration = false) {
    // Auto-vincular al Grupo Institucional del Admin por correo institucional (independiente de grupos de profesor)
    if (user && user.email) {
      const matchedAdminGroups = this.getAdminGroupsForUser(user);
      if (matchedAdminGroups.length > 0) {
        user.adminGroupId = matchedAdminGroups[0].id;
        user.institutionDomain = matchedAdminGroups[0].institutionDomain || '';
        matchedAdminGroups.forEach(grp => this.syncStudentToAdminGroup(grp, user));
      }
    }

    window.appState.currentUser = user;
    saveGlobalState(window.appState);
    localStorage.setItem('te_reto_session', '1');
    this._accountDeleteHandled = false;
    this.pushUserToRegistry(user, false, !!isNewRegistration);
    this.closeModal('auth-modal');
    this.updateNavbar();
    this.applyBlockedOverlay(!!user.isBlocked);
    this.syncChallengesWithCloud(true);
    if (!user.isBlocked && message) alert(message);
    if (!user.isBlocked && !user.isGuest && this._pendingGuestPodiumRoom) {
      const pendingRoom = this._pendingGuestPodiumRoom;
      this._pendingGuestPodiumRoom = null;
      try {
        const localId = window.realtimeEngine?.localPlayer?.id || 'solo_player';
        if (pendingRoom && Array.isArray(pendingRoom.players)) {
          const gp = pendingRoom.players.find(p => p && (p.id === localId || p.id === 'solo_player' || p.nickname === 'Invitado'));
          if (gp) {
            gp.nickname = user.name || gp.nickname;
            gp.avatar = user.avatar || gp.avatar;
          }
        }
        if (window.realtimeEngine?.localPlayer) {
          window.realtimeEngine.localPlayer.nickname = user.name || window.realtimeEngine.localPlayer.nickname;
          window.realtimeEngine.localPlayer.avatar = user.avatar || window.realtimeEngine.localPlayer.avatar;
        }
      } catch (e) {}
      this.showPodium(pendingRoom);
      return true;
    }
    if (!user.isBlocked) {
      setTimeout(() => this.checkAndShowScheduledExamsOnLogin(user), 450);
    }
    return false;
  }

  // Inicio de sesión con una cuenta del registro global (creada en otro dispositivo)
  async remoteLogin(identifier, password) {
    try {
      const base = this.getApiBase();
      const id = String(identifier || '').trim().toLowerCase();
      let list = null;
      try {
        const rl = await fetch(`${base}/api/challenges?users=1&t=${Date.now()}`, { cache: 'no-store' });
        if (rl.ok) list = await rl.json();
      } catch (e) {}
      if (!Array.isArray(list)) {
        try {
          const rGh = await fetch(`https://raw.githubusercontent.com/meli030814abc-sys/Mentix/mentix-data/data/users_registry.json?t=${Date.now()}`, { cache: 'no-store' });
          if (rGh.ok) list = await rGh.json();
        } catch (e) {}
      }
      const entry = (Array.isArray(list) ? list : []).find(x => x && (
        (x.email && String(x.email).trim().toLowerCase() === id) ||
        (x.username && String(x.username).trim().toLowerCase() === id)
      ));
      const targetEmail = (entry && entry.email) ? String(entry.email).trim().toLowerCase() : (id.includes('@') ? id : '');
      if (!targetEmail) return { ok: false, reason: 'not_found' };
      const hash = await this.hashPassword(targetEmail, password);
      const r = await fetch(`${base}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'USER_LOGIN', email: targetEmail, identifier: id, hash })
      });
      if (r.status === 402 || r.status >= 500) {
        return { ok: false, reason: 'offline' };
      }
      const j = await r.json().catch(() => ({}));
      if (r.ok && j && j.success && j.user) {
        if (j.authToken) this.setAuthToken(j.authToken);
        return { ok: true, user: j.user, hash };
      }
      return { ok: false, reason: (j && j.error) || 'bad_password' };
    } catch (e) {
      return { ok: false, reason: 'offline' };
    }
  }

  async handleRecoverPassword() {
    const prefill = (document.getElementById('login-email')?.value || '').trim();
    const email = (prompt('📧 Ingresa tu correo registrado para enviarte el enlace de recuperación:', prefill) || '').trim().toLowerCase();
    if (!email) return;
    if (!window.supabaseService || typeof window.supabaseService.recoverPasswordByEmail !== 'function') {
      return alert('❌ Sin conexión con Supabase para recuperar contraseña.');
    }
    const res = await window.supabaseService.recoverPasswordByEmail(email);
    if (res && res.ok) {
      alert(`✅ Se envió un enlace de recuperación a ${email}. Revisa tu bandeja de entrada o spam.`);
    } else {
      alert(`⚠️ No se pudo enviar el correo: ${res?.message || 'verifica que el correo esté registrado.'}`);
    }
  }

  async handleLogin(e) {
    e.preventDefault();
    const id = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    let user = window.appState.users.find(u =>
      (u.email && u.email.toLowerCase() === id) || (u.username && u.username.toLowerCase() === id)
    );
    if (!user && window.supabaseService?.client) {
      try {
        const { data: prof } = await window.supabaseService.client
          .from('profiles')
          .select('*')
          .or(`email.ilike.${id},username.ilike.${id}`)
          .limit(1)
          .maybeSingle();
        if (prof) {
          user = {
            id: prof.id,
            name: prof.full_name || prof.name || prof.username || 'Usuario',
            username: prof.username || prof.email,
            email: prof.email,
            role: prof.role || 'student',
            avatar: prof.avatar || '🦊',
            passwordHash: prof.password_hash || prof.passwordHash || '',
            isBlocked: !!prof.is_blocked
          };
          if (!Array.isArray(window.appState.users)) window.appState.users = [];
          window.appState.users.push(user);
        }
      } catch (err) {}
    }
    // Verificar en la nube si esta cuenta fue eliminada definitivamente por el Administrador
    if (user) {
      try {
        const base = this.getApiBase();
        const [rU, rD] = await Promise.all([
          fetch(`${base}/api/challenges?users=1&t=${Date.now()}`, { cache: 'no-store' }).catch(() => null),
          fetch(`${base}/api/challenges?deletedUsers=1&t=${Date.now()}`, { cache: 'no-store' }).catch(() => null)
        ]);
        const uList = (rU && rU.ok) ? await rU.json().catch(() => null) : null;
        const dList = (rD && rD.ok) ? await rD.json().catch(() => null) : null;
        const em = String(user.email || '').toLowerCase();
        const inActive = Array.isArray(uList) ? uList.find(x => x && ((em && String(x.email || '').toLowerCase() === em) || x.id === user.id)) : null;
        const inDel = Array.isArray(dList) ? dList.find(x => x && ((em && String(x.email || '').toLowerCase() === em) || x.id === user.id)) : null;
        if (inDel && !inActive) {
          window.appState.users = window.appState.users.filter(x => x && x.id !== user.id && String(x.email || '').toLowerCase() !== em);
          saveGlobalState(window.appState);
          alert('🗑️ Esta cuenta fue eliminada de MENTIX por el Administrador.\n\nDebes crear una cuenta nueva para poder entrar.');
          this.switchAuthTab('register');
          return;
        }
        if (inActive) {
          if (inActive.role) user.role = inActive.role;
          user.isBlocked = !!inActive.isBlocked;
        }
      } catch (e) {}
    }
    // Si la cuenta no existe en este dispositivo (o no tiene contraseña local), intentar con el registro global de Mentix
    if (!user || !user.passwordHash) {
      const rr = await this.remoteLogin(id, password);
      if (rr.ok) {
        const ru = rr.user;
        let lu = window.appState.users.find(u => u.email && ru.email && u.email.toLowerCase() === ru.email.toLowerCase());
        if (!lu) {
          lu = {
            id: ru.id, name: ru.name, username: ru.username, email: ru.email, avatar: ru.avatar || '🦊',
            role: ru.role || 'student', xp: ru.xp || 0, level: ru.level || 1, levelName: ru.levelName || 'Principiante',
            challengesPlayed: 0, challengesCreated: 0, victories: 0, medals: [],
            institution: ru.institution || 'Comunidad MENTIX', status: 'active', isBlocked: !!ru.isBlocked
          };
          window.appState.users.push(lu);
        }
        lu.passwordHash = rr.hash;
        const redirectedToResults = this.finishAuth(lu, `¡Bienvenido de nuevo, ${lu.name}!`);
        if (!redirectedToResults) this.navigate('home');
        return;
      }
      if (rr.reason === 'blocked') { alert('🚫 Esta cuenta está bloqueada por el Administrador.'); return; }
      if (rr.reason === 'bad_password') { alert('❌ Contraseña incorrecta.'); return; }
    }
    if (!user) {
      alert('⚠️ No existe una cuenta con ese correo o usuario. Crea una cuenta nueva.');
      return;
    }
    if (!user.passwordHash) {
      alert('⚠️ Esta cuenta no tiene contraseña (se creó con Google/Microsoft o es antigua). Usa el botón de Google/Microsoft o crea una cuenta nueva.');
      return;
    }
    const hash = await this.hashPassword(user.email, password);
    if (hash !== user.passwordHash) {
      // Puede que la contraseña se haya cambiado en otro dispositivo: confirmar con el registro global
      const rr2 = await this.remoteLogin(id, password);
      if (rr2.ok) {
        user.passwordHash = rr2.hash;
        const redirectedToResults = this.finishAuth(user, `¡Bienvenido de nuevo, ${user.name}!`);
        if (!redirectedToResults) this.navigate('home');
        return;
      }
      alert('❌ Contraseña incorrecta.');
      return;
    }
    const redirectedToResults = this.finishAuth(user, `¡Bienvenido de nuevo, ${user.name}!`);
    if (!redirectedToResults) this.navigate('home');
  }

  async handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const password2 = document.getElementById('reg-password2').value;
    const role = document.getElementById('reg-role').value;
    const groupCode = (this._pendingGroupCode || document.getElementById('reg-group-code')?.value || '').trim();
    this._pendingGroupCode = '';

    if (password.length < 6) {
      alert('⚠️ La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== password2) {
      alert('⚠️ Las contraseñas no coinciden.');
      return;
    }

    // Validar formato de correo y dominio institucional si ingresa con código de grupo (y enviar autorización si es externo)
    if (groupCode) {
      let regGrp = await this.findGroupByCode(groupCode);
      if (!regGrp && window.supabaseService && typeof window.supabaseService.findGroupOrSubjectByCode === 'function') {
        regGrp = await window.supabaseService.findGroupOrSubjectByCode(groupCode);
      }
      const allowedDom = String(regGrp?.institutionDomain || regGrp?.domain || '').trim();
      if (allowedDom && !this.matchInstitutionalDomain(email, allowedDom)) {
        await this.sendExternalAuthRequest(regGrp, email);
        alert(`🔐 Tu correo no pertenece al dominio ${allowedDom.startsWith('@') ? allowedDom : '@' + allowedDom}. Ya enviamos una solicitud de autorización al administrador para que apruebe tu acceso.`);
        return;
      }
    } else if (window.supabaseService && typeof window.supabaseService.validateInstitutionalEmail === 'function') {
      const domCheck = window.supabaseService.validateInstitutionalEmail(email, '');
      if (!domCheck.valid) {
        alert('🚫 ' + domCheck.reason);
        return;
      }
    }

    // Verificar en Supabase (profiles) si el correo o usuario ya existen en la base de datos
    if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
      try {
        const cleanEmail = email.toLowerCase();
        const { data: existingProf } = await window.supabaseService.client
          .from('profiles')
          .select('id,email,username,full_name,role,avatar')
          .or(`email.ilike.${cleanEmail},username.ilike.${username}`)
          .limit(1)
          .maybeSingle();
        if (existingProf) {
          if (groupCode) {
            const grpUser = {
              id: existingProf.id,
              name: existingProf.full_name || existingProf.name || existingProf.username || cleanEmail.split('@')[0],
              username: existingProf.username || cleanEmail.split('@')[0],
              email: String(existingProf.email || cleanEmail).toLowerCase(),
              role: existingProf.role || 'student',
              avatar: existingProf.avatar || 'sofia',
              groupCode,
              _enteredViaGroupPortal: true,
              isGuest: false
            };
            window.appState.currentUser = grpUser;
            try {
              localStorage.setItem('te_reto_session', '1');
              localStorage.setItem('te_reto_user', JSON.stringify(grpUser));
            } catch (err) {}
            const regGrp = await this.findGroupByCode(groupCode);
            if (regGrp && window.supabaseService && typeof window.supabaseService.enrollStudentInSubject === 'function') {
              await window.supabaseService.enrollStudentInSubject(regGrp._subjectId || regGrp.id, grpUser);
            }
            this.closeModal('auth-modal');
            if (typeof this.updateHeaderAuth === 'function') this.updateHeaderAuth();
            if (window.HomeView && typeof window.HomeView.render === 'function') window.HomeView.render();
            return;
          }
          alert('⚠️ Ya existe una cuenta registrada con ese correo o usuario. Inicia sesión.');
          this.switchAuthTab('login');
          return;
        }
      } catch (e) {}
    }

    const exists = window.appState.users.find(u =>
      (u.email && u.email.toLowerCase() === email.toLowerCase()) ||
      (u.username && u.username.toLowerCase() === username.toLowerCase())
    );
    if (exists) {
      alert('⚠️ Ya existe una cuenta con ese correo o usuario. Inicia sesión.');
      this.switchAuthTab('login');
      return;
    }
    // Verificar también en el registro global (cuentas creadas en otros dispositivos)
    try {
      const rg = await fetch(`${this.getApiBase()}/api/challenges?users=1&t=${Date.now()}`, { cache: 'no-store' });
      if (rg.ok) {
        const gl = await rg.json();
        const dupe = (Array.isArray(gl) ? gl : []).find(x => x && ((x.email && x.email.toLowerCase() === email.toLowerCase()) || (x.username && x.username.toLowerCase() === username.toLowerCase())));
        if (dupe) {
          alert('⚠️ Ya existe una cuenta con ese correo o usuario. Inicia sesión.');
          this.switchAuthTab('login');
          return;
        }
      }
    } catch (errDup) {}

    const newUser = {
      id: 'user_' + Date.now(),
      name: name,
      username: username,
      email: email,
      passwordHash: await this.hashPassword(email, password),
      role: role,
      avatar: role === 'teacher' ? 'arjun' : 'sofia',
      xp: 100,
      level: 1,
      levelName: 'Principiante',
      challengesPlayed: 0,
      challengesCreated: 0,
      victories: 0,
      medals: [],
      institution: 'Comunidad MENTIX',
      status: 'active'
    };
    if (window.supabaseService && typeof window.supabaseService.saveUser === 'function') {
      window.supabaseService.saveUser(newUser).catch(() => {});
    }

    // Datos extra del asistente de registro por Grupo (avatar, tipo y número de identificación)
    const regExtras = this._pendingRegExtras || null;
    this._pendingRegExtras = null;
    if (regExtras) {
      if (regExtras.avatar) newUser.avatar = regExtras.avatar;
      if (regExtras.phone) newUser.phone = regExtras.phone;
      if (regExtras.idType) {
        newUser.idType = regExtras.idType;
        newUser.idNumber = regExtras.idNumber || '';
      }
    }

    // Vincular al grupo si se ingresó código o si el docente ya lo registró previamente
    let matchedGroup = null;
    if (groupCode) {
      matchedGroup = (window.appState?.groups || []).find(g =>
        g && String(g.accessCode || '').replace(/\D/g, '').trim() === groupCode
      ) || (window.appState?.adminGroups || []).find(g =>
        g && String(g.accessCode || '').replace(/\D/g, '').trim() === groupCode
      );
      if (!matchedGroup) {
        try {
          const base = this.getApiBase();
          const res = await fetch(`${base}/api/challenges?groupCode=${encodeURIComponent(groupCode)}&t=${Date.now()}`);
          if (res.ok) {
            const j = await res.json();
            if (j && j.group) {
              matchedGroup = j.group;
              if (!Array.isArray(window.appState.groups)) window.appState.groups = [];
              window.appState.groups.unshift(matchedGroup);
            }
          }
        } catch(e) {}
      }
      // El correo debe pertenecer al dominio del grupo cuando el grupo define uno; si es externo, enviar autorización al Admin
      const grpDomain = matchedGroup ? String(matchedGroup.institutionDomain || matchedGroup.domain || '').trim() : '';
      if (grpDomain && !this.matchInstitutionalDomain(email, grpDomain)) {
        await this.sendExternalAuthRequest(matchedGroup, email);
        alert(`🔐 Tu correo no pertenece al dominio del grupo (${grpDomain.startsWith('@') ? grpDomain : '@' + grpDomain}). Ya enviamos una solicitud de autorización al administrador.`);
        return;
      }
    }

    // Auto-vincular al Grupo Institucional del Admin si su correo coincide (ej. @outlook.com)
    await this.syncAdminGroupsWithCloud();
    const matchedAdminGroups = this.getAdminGroupsForUser(newUser);
    if (matchedAdminGroups.length > 0) {
      newUser.adminGroupId = matchedAdminGroups[0].id;
      newUser.institutionDomain = matchedAdminGroups[0].institutionDomain || '';
      matchedAdminGroups.forEach(grp => this.syncStudentToAdminGroup(grp, newUser));
    }

    if (!matchedGroup) {
      const emailLower = email.toLowerCase();
      const nameLower = name.toLowerCase();
      matchedGroup = (window.appState?.groups || []).find(g => {
        if (!g) return false;
        // Miembro pre-inscrito por el docente
        if (Array.isArray(g.students)) {
          return g.students.some(s => s && (
            (s.email && s.email.toLowerCase() === emailLower) ||
            (s.name && s.name.toLowerCase() === nameLower)
          ));
        }
        return false;
      });
    }

    if (matchedGroup) {
      if (!Array.isArray(matchedGroup.students)) matchedGroup.students = [];
      const alreadyIn = matchedGroup.students.some(s => s && ((s.id && s.id === newUser.id) || (s.email && s.email.toLowerCase() === email.toLowerCase())));
      if (!alreadyIn) {
        matchedGroup.students.push({
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          avatar: newUser.avatar,
          points: 100,
          played: 0,
          joinedAt: Date.now()
        });
        matchedGroup.studentsCount = Math.max(matchedGroup.students.length, parseInt(matchedGroup.studentsCount) || 0);
      }
      newUser.groupId = matchedGroup.id;
      newUser.groupCode = matchedGroup.accessCode;
      if (window.supabaseService && typeof window.supabaseService.enrollStudentInSubject === 'function') {
        window.supabaseService.enrollStudentInSubject(matchedGroup.subjectId || matchedGroup.id, newUser);
      }
      try {
        localStorage.setItem('mentix_student_group_code', matchedGroup.accessCode);
        if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
      } catch(e) {}

      try {
        fetch(`${this.getApiBase()}/api/challenges`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'JOIN_TEACHER_GROUP',
            accessCode: matchedGroup.accessCode,
            groupId: matchedGroup.id,
            student: {
              id: newUser.id,
              name: newUser.name,
              email: newUser.email,
              avatar: newUser.avatar
            }
          })
        }).catch(() => {});
      } catch(e) {}
    }

    if (groupCode && !newUser.groupCode) {
      newUser.groupCode = groupCode;
      if (window.supabaseService && typeof window.supabaseService.getAssignedExamsForStudentSubject === 'function') {
        try {
          const dbRes = await window.supabaseService.getAssignedExamsForStudentSubject(groupCode, '', newUser.email);
          if (dbRes && dbRes.subject) {
            newUser.groupId = dbRes.subject.id;
            if (typeof window.supabaseService.enrollStudentInSubject === 'function') {
              await window.supabaseService.enrollStudentInSubject(dbRes.subject.id, newUser);
            }
          }
        } catch (e) {}
      }
    }
    window.appState.users.push(newUser);
    // Esperar a que la cuenta y su contraseña cifrada se guarden en la nube para poder iniciar sesión en otros dispositivos
    await this.pushUserToRegistry(newUser, false, true);
    const redirectedToResults = this.finishAuth(newUser, null, true);
    window.soundEngine.playFanfare();
    if (matchedGroup) {
      alert(`🎉 ¡Cuenta creada con éxito! Te has vinculado al grupo "${matchedGroup.name}". Tu examen ya está listo.`);
    } else {
      alert(`🎉 ¡Cuenta creada con éxito! Bienvenido a MENTIX, ${name}.`);
    }
    if (!redirectedToResults) this.navigate('home');
  }

  guestLogin() {
    const guest = {
      id: 'guest_' + Date.now(),
      name: 'Invitado',
      username: 'invitado',
      email: '',
      role: 'student',
      avatar: 'guest',
      avatarConfig: { animal: 'guest' },
      xp: 0,
      level: 1,
      levelName: 'Invitado',
      challengesPlayed: 0,
      challengesCreated: 0,
      victories: 0,
      medals: [],
      institution: 'Invitado',
      status: 'active',
      isGuest: true
    };
    this.finishAuth(guest);
    this.navigate('home');
  }

  async logout(skipConfirm = false) {
    if (!skipConfirm && !confirm('¿Seguro que quieres cerrar sesión?')) return;
    try {
      if (window.supabaseService && window.supabaseService.client) {
        await window.supabaseService.client.auth.signOut();
      }
    } catch (e) {}
    localStorage.removeItem('te_reto_session');
    localStorage.removeItem('te_reto_current_user');
    localStorage.removeItem('mentix_auth_token');
    localStorage.removeItem('mentix_admin_groups');
    window.location.hash = '';
    window.location.reload();
  }

  // Inicio de sesión real con Google (Gmail) o Microsoft mediante Supabase Auth
  async oauthLogin(provider) {
    const client = window.supabaseService && window.supabaseService.client;
    if (!client) {
      alert('⚠️ No se pudo conectar con el servicio de autenticación. Revisa tu conexión a internet.');
      return;
    }
    try {
      const options = { redirectTo: window.location.origin + window.location.pathname };
      if (provider === 'azure') options.scopes = 'email';
      const { error } = await client.auth.signInWithOAuth({ provider, options });
      if (error) throw error;
    } catch (err) {
      alert(`⚠️ No se pudo iniciar con ${provider === 'google' ? 'Google' : 'Microsoft'}: ${err.message || err}\n\nVerifica que el proveedor esté activado en Supabase (Authentication → Providers).`);
    }
  }

  // Al volver de Google/Microsoft: crear o recuperar el usuario local con ese correo
  async checkOAuthSession() {
    const client = window.supabaseService && window.supabaseService.client;
    if (!client) return false;
    try {
      const { data } = await client.auth.getSession();
      const su = data && data.session && data.session.user;
      if (!su || !su.email) return false;

      const meta = su.user_metadata || {};
      let user = window.appState.users.find(u => u.email && u.email.toLowerCase() === su.email.toLowerCase());
      if (!user) {
        user = {
          id: 'user_' + Date.now(),
          name: meta.full_name || meta.name || su.email.split('@')[0],
          username: su.email.split('@')[0],
          email: su.email,
          role: 'student',
          avatar: '🦊',
          xp: 100,
          level: 1,
          levelName: 'Principiante',
          challengesPlayed: 0,
          challengesCreated: 0,
          victories: 0,
          medals: [],
          institution: 'Comunidad MENTIX',
          status: 'active',
          provider: (su.app_metadata && su.app_metadata.provider) || 'oauth'
        };
        window.appState.users.push(user);
      }
      this.finishAuth(user);
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  openCategoryModal() {
    const modal = document.getElementById('category-modal');
    if (modal) {
      this.renderCategoryModalList();
      modal.classList.add('active');
    }
  }

  renderCategoryModalList() {
    const listContainer = document.getElementById('cat-existing-list');
    if (!listContainer) return;
    const isBlocked = (c) => {
      if (!c || !c.id) return true;
      const cid = String(c.id).toLowerCase().trim();
      const cname = String(c.name || '').toLowerCase().trim();
      return ['fhjr', 'kj'].includes(cid) || ['fhjr', 'kj'].includes(cname);
    };
    const cats = (window.appState.categories || []).filter(c => !isBlocked(c));
    if (cats.length === 0) {
      listContainer.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem; margin: 0;">No hay categorías registradas.</p>';
      return;
    }
    listContainer.innerHTML = cats.map(c => `
      <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.45rem 0.75rem; background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); border-radius: 8px;">
        <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem;">
          <span>${c.icon || '📁'}</span>
          <span style="font-weight: 700; color: ${c.color || 'white'};">${c.name}</span>
        </div>
        ${this.isCategoryOwner(c) ? `<button type="button" class="btn btn-outline" style="padding: 0.2rem 0.5rem; font-size: 0.75rem; border-color: rgba(239, 68, 68, 0.5); color: #f87171;" onclick="window.appRouter.deleteCategory('${c.id}')" title="Eliminar categoría">
          🗑️
        </button>` : ''}
      </div>
    `).join('');
  }

  getDeletedCategoryIds() {
    try {
      const arr = JSON.parse(localStorage.getItem('mentix_deleted_categories_v1') || '[]');
      return Array.isArray(arr) ? arr.map(x => String(x || '').toLowerCase().trim()).filter(Boolean) : [];
    } catch (e) {
      return [];
    }
  }

  saveDeletedCategoryIds(ids) {
    try {
      const unique = Array.from(new Set((ids || []).map(x => String(x || '').toLowerCase().trim()).filter(Boolean)));
      localStorage.setItem('mentix_deleted_categories_v1', JSON.stringify(unique));
    } catch (e) {}
  }

  async saveGlobalCategoriesToSupabase(categoriesList, deletedIds) {
    try {
      const cleanDeleted = Array.from(new Set((deletedIds || []).map(x => String(x || '').toLowerCase().trim()).filter(Boolean)));
      const payload = { categories: categoriesList || [], deletedIds: cleanDeleted, updatedAt: Date.now() };
      if (window.supabaseEngine && typeof window.supabaseEngine.saveWizardDraft === 'function') {
        await window.supabaseEngine.saveWizardDraft(
          'mentix_global_exam_categories_v1',
          'mentix_global_exam_categories_v1',
          'system_admin',
          1,
          [],
          payload
        );
      } else if (window.supabaseService && window.supabaseService.client) {
        await window.supabaseService.client.from('govdata_wizard_drafts').upsert({
          id: 'mentix_global_exam_categories_v1',
          project_id: 'mentix_global_exam_categories_v1',
          author: 'system_admin',
          current_step: 1,
          completed_steps: [],
          draft_data: payload,
          updated_at: new Date().toISOString()
        });
      }
    } catch (e) {
      console.warn('No se pudo guardar categorías globales en Supabase:', e);
    }
  }

  async loadGlobalCategoriesFromSupabase() {
    try {
      if (window.supabaseEngine && typeof window.supabaseEngine.loadWizardDraft === 'function') {
        const res = await window.supabaseEngine.loadWizardDraft('mentix_global_exam_categories_v1');
        const payload = res && (res.draftData || res.draft_data || res.data || res);
        if (payload && (Array.isArray(payload.categories) || Array.isArray(payload.deletedIds))) {
          return payload;
        }
      }
      if (window.supabaseService && window.supabaseService.client) {
        const { data } = await window.supabaseService.client
          .from('govdata_wizard_drafts')
          .select('draft_data')
          .eq('id', 'mentix_global_exam_categories_v1')
          .maybeSingle();
        if (data && data.draft_data && (Array.isArray(data.draft_data.categories) || Array.isArray(data.draft_data.deletedIds))) {
          return data.draft_data;
        }
      }
    } catch (e) {
      console.warn('No se pudo leer categorías globales desde Supabase:', e);
    }
    return null;
  }

  isCategoryOwner(cat) {
    if (!cat) return false;
    // Verificar primero cualquier credencial de Administrador activa
    if (window.AdminView && typeof window.AdminView.isAdminUser === 'function' && window.AdminView.isAdminUser()) {
      return true;
    }
    try {
      if (localStorage.getItem('mentix_admin_override') === 'true') return true;
    } catch (e) {}

    const u = window.appState?.currentUser;
    if (!u) return false;
    const role = (u.role || '').trim().toLowerCase();
    const name = (u.name || '').trim().toLowerCase();
    const email = (u.email || '').trim().toLowerCase();
    // Administradores y Melisa pueden eliminar cualquier categoría globalmente
    if (u.isAdmin === true || role === 'admin' || role === 'administrador' || role === 'superadmin' || name === 'melisa' || email === 'meli030814abc@gmail.com') {
      return true;
    }
    if (u.isGuest) return false;
    // El autor puede eliminar las categorías que creó
    if (cat.authorId && u.id && String(cat.authorId) === String(u.id)) return true;
    if (cat.authorEmail && email && String(cat.authorEmail).trim().toLowerCase() === email) return true;
    if (cat.authorName && name && String(cat.authorName).trim().toLowerCase() === name) return true;
    return false;
  }

  async deleteCategory(categoryId) {
    if (!categoryId) return;
    const cat = (window.appState.categories || []).find(c => c.id === categoryId);
    if (cat && !this.isCategoryOwner(cat)) {
      alert('🚫 Solo el creador de esta categoría o un Administrador pueden eliminarla.');
      return;
    }
    const catName = cat ? cat.name : categoryId;
    if (!confirm(`🗑️ ¿Estás seguro de que deseas eliminar la categoría "${catName}" para TODOS los usuarios?`)) return;

    const targetId = String(categoryId).toLowerCase().trim();
    const targetName = String(catName || '').toLowerCase().trim();
    const deletedSet = new Set(this.getDeletedCategoryIds());
    deletedSet.add(targetId);
    if (targetName) deletedSet.add(targetName);
    const deletedIds = Array.from(deletedSet);
    this.saveDeletedCategoryIds(deletedIds);

    const isBlocked = (c) => {
      if (!c || !c.id) return true;
      const cid = String(c.id).toLowerCase().trim();
      const cname = String(c.name || '').toLowerCase().trim();
      return deletedSet.has(cid) || deletedSet.has(cname) || ['fhjr', 'kj'].includes(cid) || ['fhjr', 'kj'].includes(cname);
    };

    // 1. Eliminar localmente sin re-inyectar categorías por defecto
    window.appState.categories = (window.appState.categories || []).filter(c => !isBlocked(c));
    saveGlobalState(window.appState);

    // 2. Reasignar cualquier reto que tuviera esta categoría a otra disponible
    const fallbackCat = window.appState.categories[0] || { id: 'general', name: 'General' };
    if (Array.isArray(window.appState.challenges)) {
      window.appState.challenges.forEach(ch => {
        if (String(ch.category || '').toLowerCase().trim() === targetId || ['fhjr', 'kj'].includes(String(ch.category || '').toLowerCase().trim())) {
          ch.category = fallbackCat.id;
          ch.categoryName = fallbackCat.name;
        }
      });
      saveGlobalState(window.appState);
    }

    // 3. Guardar borrado inmediatamente en Supabase Cloud (propagación en vivo a TODOS los estudiantes)
    if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
      try {
        const idsToDelete = Array.from(new Set([categoryId, targetId].filter(Boolean)));
        const { error: delErr } = await window.supabaseService.client
          .from('question_categories')
          .delete()
          .in('id', idsToDelete);
        if (delErr) console.warn('Error eliminando categoría en Supabase:', delErr);
      } catch (err) {
        console.warn('Error eliminando categoría en Supabase:', err);
      }
    }
    await this.saveGlobalCategoriesToSupabase(window.appState.categories, deletedIds);

    // 4. Eliminar también en la nube pública (/api/categories -> GitHub)
    try {
      const apiBase = this.getApiBase();
      await fetch(`${apiBase}/api/categories?id=${encodeURIComponent(categoryId)}`, {
        method: 'DELETE'
      });
    } catch (e) {
      console.warn('Error eliminando categoría en /api/categories:', e);
    }

    // Si estaba filtrada la categoría eliminada, volver a 'all'
    if (window.HomeView && String(window.HomeView.activeCategory || '').toLowerCase().trim() === targetId) {
      window.HomeView.activeCategory = 'all';
    }

    this.renderCategoryModalList();
    if (window.HomeView && this.currentView === 'home') window.HomeView.render();
    if (window.ProjectsView && this.currentView === 'projects') window.ProjectsView.render();
    if (window.soundEngine) window.soundEngine.playTrash();
  }

  getApiBase() {
    const h = (window.location.hostname || '').toLowerCase();
    if (h.endsWith('vercel.app') || h.endsWith('netlify.app')) return '';
    return 'https://mentix-alpha.vercel.app';
  }

  resolveMentixAssetUrl(url) {
    if (typeof url !== 'string') return url;
    const ghPagesFolders = ['data/uploads/draft/', 'data/uploads/proj_video_1795486083167/', 'data/uploads/proj_presentation_1795566554804/', 'data/uploads/proj_video_1795575349043/', 'data/uploads/proj_presentation_1795607130865/'];
    const mapRelPath = (rel) => {
      const clean = String(rel || '').replace(/^\/+/, '');
      const enc = clean.split('/').map(seg => encodeURIComponent(seg)).join('/');
      if (ghPagesFolders.some(prefix => clean.startsWith(prefix))) {
        return `https://meli030814abc-sys.github.io/Mentix/${enc}`;
      }
      return `https://raw.githubusercontent.com/meli030814abc-sys/Mentix/mentix-data/${enc}`;
    };
    const mJs = url.match(/^https?:\/\/cdn\.jsdelivr\.net\/gh\/meli030814abc-sys\/Mentix@mentix-data\/(.+)$/i);
    if (mJs) {
      try { return mapRelPath(decodeURIComponent(mJs[1].split('?')[0])); } catch (e) { return url; }
    }
    if (!url.includes('/api/challenges?')) return url;
    const m = url.match(/https?:\/\/[^/\s"']+\/api\/challenges\?(?:img|file)=([^&#\s"']+)/i);
    if (!m) return url;
    try {
      const dec = decodeURIComponent(m[1]).replace(/^\/+/, '');
      if (/\.manifest\.json$/i.test(dec)) return url;
      return mapRelPath(dec);
    } catch (e) {
      return url;
    }
  }

  healAssetUrlsInObject(root) {
    if (!root || typeof root !== 'object') return false;
    let changed = false;
    const seen = new Set();
    const needsCheck = (v) => typeof v === 'string' && (v.includes('/api/challenges?') || v.includes('cdn.jsdelivr.net/gh/meli030814abc-sys/Mentix@mentix-data/'));
    const walk = (node) => {
      if (!node || typeof node !== 'object' || seen.has(node)) return;
      seen.add(node);
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const v = node[i];
          if (needsCheck(v)) {
            const fixed = this.resolveMentixAssetUrl(v);
            if (fixed !== v) { node[i] = fixed; changed = true; }
          } else if (v && typeof v === 'object') {
            walk(v);
          }
        }
        return;
      }
      for (const k of Object.keys(node)) {
        const v = node[k];
        if (needsCheck(v)) {
          const fixed = this.resolveMentixAssetUrl(v);
          if (fixed !== v) { node[k] = fixed; changed = true; }
        } else if (v && typeof v === 'object') {
          walk(v);
        }
      }
    };
    walk(root);
    return changed;
  }

  async handleCreateCategory(e) {
    e.preventDefault();
    const nameInput = document.getElementById('cat-name');
    const iconInput = document.getElementById('cat-icon');
    const colorInput = document.getElementById('cat-color');
    const name = nameInput ? nameInput.value.trim() : '';
    const icon = (iconInput && iconInput.value.trim()) ? iconInput.value.trim() : '💡';
    const color = (colorInput && colorInput.value) ? colorInput.value : '#00f5d4';

    if (!name) return;

    const cleanId = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, '_');
    const cu = window.appState.currentUser || {};
    const newCat = {
      id: cleanId,
      name: name,
      icon: icon,
      color: color,
      count: 0,
      authorId: cu.id || '',
      authorName: cu.name || '',
      authorEmail: cu.email || ''
    };

    const isBlocked = (c) => {
      if (!c || !c.id) return true;
      const cid = String(c.id).toLowerCase().trim();
      const cname = String(c.name || '').toLowerCase().trim();
      return ['fhjr', 'kj'].includes(cid) || ['fhjr', 'kj'].includes(cname);
    };

    // 1. Conservar las categorías vigentes sin resucitar categorías eliminadas por el administrador
    const catMap = new Map();
    const baseCats = (Array.isArray(window.appState.categories) && window.appState.categories.length > 0)
      ? window.appState.categories
      : (DEFAULT_CATEGORIES || []);
    baseCats.forEach(c => {
      if (!isBlocked(c)) catMap.set(c.id, c);
    });
    if (!isBlocked(newCat)) {
      catMap.set(newCat.id, newCat);
    }
    ['fhjr', 'kj'].forEach(b => catMap.delete(b));

    // Si se vuelve a crear una categoría antes borrada, quitarla de deletedIds
    const deletedAfterCreate = this.getDeletedCategoryIds().filter(id => id !== cleanId && id !== name.toLowerCase());
    this.saveDeletedCategoryIds(deletedAfterCreate);

    const mergedCategories = Array.from(catMap.values()).filter(c => !isBlocked(c));
    window.appState.categories = mergedCategories;
    saveGlobalState(window.appState);

    this.closeModal('category-modal');
    if (nameInput) nameInput.value = '';

    // Refrescar vistas locales activas inmediatamente
    if (window.HomeView && this.currentView === 'home') window.HomeView.render();
    if (window.ProjectsView && this.currentView === 'projects') window.ProjectsView.render();

    // 2. Guardar en Supabase Cloud en vivo para todos los usuarios
    await this.saveGlobalCategoriesToSupabase(mergedCategories, deletedAfterCreate);

    // 3. Guardar también en la nube pública (/api/categories)
    try {
      const apiBase = this.getApiBase();
      await fetch(`${apiBase}/api/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: newCat })
      });
    } catch (cloudErr) {
      console.warn('Categoría guardada localmente/Supabase, sincronización GitHub diferida:', cloudErr);
    }

    if (window.soundEngine) window.soundEngine.playCorrect();
    alert(`✅ Categoría "${name}" agregada con éxito.`);
  }

  async syncCategoriesWithCloud() {
    try {
      const sanitizeCat = (c) => (typeof window.sanitizeCategoryRecord === 'function' ? window.sanitizeCategoryRecord(c) : c);

      // 1. Leer primero desde Supabase Cloud (estado global autoritativo en tiempo real)
      const supaState = await this.loadGlobalCategoriesFromSupabase();
      const deletedSet = new Set(this.getDeletedCategoryIds());
      if (supaState && Array.isArray(supaState.deletedIds)) {
        supaState.deletedIds.forEach(id => {
          const norm = String(id || '').toLowerCase().trim();
          if (norm) deletedSet.add(norm);
        });
        this.saveDeletedCategoryIds(Array.from(deletedSet));
      }

      const isBlocked = (c) => {
        if (!c || !c.id) return true;
        const cid = String(c.id).toLowerCase().trim();
        const cname = String(c.name || '').toLowerCase().trim();
        return deletedSet.has(cid) || deletedSet.has(cname) || ['fhjr', 'kj'].includes(cid) || ['fhjr', 'kj'].includes(cname);
      };

      if (supaState && Array.isArray(supaState.categories)) {
        window.appState.categories = supaState.categories.map(sanitizeCat).filter(c => c && !isBlocked(c));
        saveGlobalState(window.appState);
      } else if (!Array.isArray(window.appState.categories) || window.appState.categories.length === 0) {
        // Respaldo solo si no hay categorías locales: leer de /api/categories o data/categories.json aplicando siempre deletedSet
        let cloudCategories = null;
        try {
          const apiBase = this.getApiBase();
          const res = await fetch(`${apiBase}/api/categories?t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json)) cloudCategories = json;
            else if (json.categories && Array.isArray(json.categories)) cloudCategories = json.categories;
          }
        } catch (errCloud) {
          try {
            const resStatic = await fetch(`data/categories.json?t=${Date.now()}`, { cache: 'no-store' });
            if (resStatic.ok) cloudCategories = await resStatic.json();
          } catch (e) {}
        }

        if (Array.isArray(cloudCategories)) {
          window.appState.categories = cloudCategories.map(sanitizeCat).filter(c => c && !isBlocked(c));
          saveGlobalState(window.appState);
        } else {
          window.appState.categories = (DEFAULT_CATEGORIES || []).map(sanitizeCat).filter(c => c && !isBlocked(c));
          saveGlobalState(window.appState);
        }
      } else {
        window.appState.categories = (window.appState.categories || []).map(sanitizeCat).filter(c => c && !isBlocked(c));
        saveGlobalState(window.appState);
      }

      if (this.currentView === 'home' && window.HomeView) {
        window.HomeView.render();
      } else if (this.currentView === 'projects' && window.ProjectsView && window.ProjectsView.viewMode !== 'wizard') {
        window.ProjectsView.render();
      }
    } catch (e) {
      console.warn('Error sincronizando categorías globales:', e);
    }
  }

  isChallengeOwner(challenge) {
    if (!challenge) return false;
    const u = window.appState?.currentUser;
    if (!u) return false;

    const clean = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cleanName = clean(u.name);
    const cleanUsername = clean(u.username);
    const cleanEmail = clean(u.email);
    const isMelisa = cleanName === 'melisa' || cleanUsername === 'melisa' || cleanEmail === 'meli030814abc@gmail.com' || cleanEmail.startsWith('melisa');

    // 1. Melisa tiene permisos globales absolutos para editar todos los exámenes, retos y proyectos
    if (isMelisa) return true;

    // 2. Administradores oficiales de la plataforma (tienen control total sobre todos los exámenes)
    const roleLower = String(u.role || '').toLowerCase().trim();
    const isAdmin = roleLower === 'admin' || roleLower === 'administrador' || u.isAdmin === true || Boolean(window.AdminView && window.AdminView.isAdminAuditing);
    if (isAdmin) return true;

    // NOTA: Los docentes y estudiantes creadores SOLO pueden editar y configurar los exámenes que ellos mismos crearon.

    // Si el reto de AGILE Y SCRUM es exclusivo de Melisa
    const cleanTitle = clean(challenge.title);
    const isAgileScrum = (cleanTitle.includes('agile') && cleanTitle.includes('scrum')) || challenge.id === 'reto_1792180343870';
    if (isAgileScrum) return false;

    // 3. Creador original del examen o proyecto (por id, correo, nombre o username)
    const currentId = String(u.id || '').trim();
    const authorId = String(challenge.authorId || challenge.creatorId || challenge.teacherId || '').trim();
    const authorEmail = clean(challenge.authorEmail || challenge.teacherEmail);
    const authorName = clean(challenge.author || challenge.creatorName || challenge.teacherName || challenge.teamLead);
    const authorsConfigList = clean(challenge.authorsConfig?.authorsList);
    const authorsConfigEmails = clean(challenge.authorsConfig?.authorsEmails);

    if (currentId && authorId && (authorId === currentId || authorId === 'usr_' + currentId || authorId === 'user_' + currentId)) return true;
    if (cleanEmail && (authorEmail === cleanEmail || (authorsConfigEmails && authorsConfigEmails.includes(cleanEmail)))) return true;
    if (cleanName && authorName && (authorName === cleanName || (authorsConfigList && authorsConfigList.includes(cleanName)))) return true;
    if (cleanUsername && authorName && (authorName === cleanUsername || (authorsConfigList && authorsConfigList.includes(cleanUsername)))) return true;

    // 4. Verificar si este navegador creó este reto/proyecto localmente (IDs guardados en localStorage)
    try {
      const myIds = JSON.parse(localStorage.getItem('mentix_my_created_challenge_ids') || '[]');
      if (Array.isArray(myIds) && myIds.includes(challenge.id)) {
        return true;
      }
      if (localStorage.getItem('mentix_creator_' + challenge.id) === 'true') {
        return true;
      }
    } catch(e) {}

    // 5. Verificar a través de TeacherView si fue creado por el docente actual
    if (window.TeacherView && typeof window.TeacherView.isOwnedByCurrentTeacher === 'function') {
      if (window.TeacherView.isOwnedByCurrentTeacher(challenge)) return true;
    }

    // 5. Verificar si el proyecto reside en la bóveda personal del usuario
    try {
      const userKey = u.id || u.username || u.email;
      if (userKey) {
        const vault = JSON.parse(localStorage.getItem('mentix_user_projects_' + userKey) || '[]');
        if (Array.isArray(vault) && vault.some(p => p && String(p.id) === String(challenge.id))) {
          return true;
        }
      }
    } catch(e) {}

    return false;
  }

  async pushChallengeToCloud(challenge) {
    if (!challenge || !challenge.id) return { ok: false, persisted: false };
    this.lastCloudPersisted = undefined;
    try {
      if (!challenge.title || !String(challenge.title).trim()) {
        challenge.title = challenge.landingConfig?.publicName || 'Proyecto Mentix';
      }
      if (!challenge.projectType) {
        challenge.projectType = (challenge.isGovDataProject || challenge.slides) ? 'presentation' : 'quiz';
      }
      // Los proyectos solo son públicos en la nube cuando un administrador los autoriza
      // (Las diapositivas interactivas 'slides_poll' marcadas como públicas se publican directamente para todos)
      if (challenge.projectType === 'slides_poll') {
        const wantsPublic = challenge.isPublic !== false;
        challenge.isPublic = wantsPublic;
        if (wantsPublic) {
          challenge.approvalStatus = 'approved';
          challenge.accessMode = 'public';
          challenge.visibility = 'public';
          challenge.publicationStatus = 'published';
        }
      } else if (challenge.projectType !== 'quiz') {
        const isApprovedNow = challenge.approvalStatus === 'approved' && !challenge.rejectionReason;
        challenge.isPublic = isApprovedNow;
        if (isApprovedNow) {
          challenge.accessMode = 'public';
          challenge.visibility = 'public';
          challenge.publicationStatus = 'published';
          challenge.status = 'completed';
          challenge.stage = 'completed';
        }
      } else {
        challenge.isPublic = true;
      }
      if (window.supabaseService && typeof window.supabaseService.saveChallengeToSupabase === 'function') {
        try { window.supabaseService.saveChallengeToSupabase(challenge); } catch(e) {}
      }
      challenge.updatedAt = new Date().toISOString();

      const buildCleanBody = (stripHeavy = false) => {
        let obj = typeof window.compactProjectForStorage === 'function'
          ? window.compactProjectForStorage(challenge, stripHeavy)
          : { ...challenge };
        if (stripHeavy) {
          const stripGiantData = (val) => {
            if (typeof val === 'string') {
              return (val.startsWith('data:image/') && val.length > 55000) ? '' : val;
            }
            if (Array.isArray(val)) return val.map(stripGiantData);
            if (val && typeof val === 'object') {
              const out = {};
              for (const k in val) out[k] = stripGiantData(val[k]);
              return out;
            }
            return val;
          };
          obj = stripGiantData(obj);
        }
        return JSON.stringify({ challenge: obj });
      };

      const apiBase = this.getApiBase();
      const sendPayload = async (bodyStr) => {
        const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        const timeoutId = controller ? setTimeout(() => controller.abort(), 22000) : null;
        const resp = await fetch(`${apiBase}/api/challenges`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyStr,
          signal: controller ? controller.signal : undefined
        }).catch(err => {
          console.warn('Aviso de red al sincronizar reto (/api/challenges):', err.message);
          return null;
        });
        if (timeoutId) clearTimeout(timeoutId);
        return resp;
      };

      let bodyStr = buildCleanBody(false);
      // Si el proyecto supera 3.2 MB (riesgo de 413 en Vercel), compactar automáticamente para no perder la autorización en la nube
      if (bodyStr.length > 3200000) {
        bodyStr = buildCleanBody(true);
      }

      let res = await sendPayload(bodyStr);
      if (!res || (!res.ok && (res.status === 413 || res.status >= 500))) {
        const lightBody = buildCleanBody(true);
        if (lightBody.length < bodyStr.length) {
          res = await sendPayload(lightBody);
        }
      }

      if (res && res.ok) {
        let persisted = false;
        try { const j = await res.json(); persisted = !!(j && j.persisted); } catch (e) {}
        this.lastCloudPersisted = persisted;
        console.log('☁️ Reto enviado a MENTIX Cloud (persistido: ' + persisted + '):', challenge.title);
        return { ok: true, persisted };
      } else {
        this.lastCloudPersisted = false;
        if (res) console.warn('Respuesta no-ok al guardar en /api/challenges:', res.status);
        return { ok: false, persisted: false };
      }
    } catch(e) {
      this.lastCloudPersisted = false;
      console.warn('Error al subir reto a la nube (/api/challenges):', e);
      return { ok: false, persisted: false };
    }
  }

  async deleteChallengeFromCloud(challengeId) {
    if (!challengeId) return;
    try {
      const apiBase = this.getApiBase();
      await fetch(`${apiBase}/api/challenges?id=${encodeURIComponent(challengeId)}`, {
        method: 'DELETE'
      });
      console.log('🗑️ Reto eliminado de MENTIX Cloud:', challengeId);
    } catch(e) {
      console.warn('Error eliminando reto de la nube:', e);
    }
  }

  async syncChallengesWithCloud(force = false) {
    const nowMs = Date.now();
    if (this._challengesSyncInFlight) {
      if (force) this._pendingForcedChallengesSync = true;
      return;
    }
    if (!force && (nowMs - (this._lastChallengesSyncAt || 0)) < 30000) {
      return;
    }
    this._challengesSyncInFlight = true;
    this._lastChallengesSyncAt = nowMs;

    try {
      let cloudChallenges = null;

      // Sincronizar códigos de proyectos en paralelo sin bloquear la descarga inmediata de exámenes
      try {
        if (window.ProjectsView && typeof window.ProjectsView.syncCustomProjectCodesFromCloud === 'function') {
          window.ProjectsView.syncCustomProjectCodesFromCloud().catch(() => {});
        }
      } catch (errCodes) {}

      let apiRespondedOk = false;
      // 1. Fuente oficial de verdad: consultar Supabase directamente primero
      if (window.supabaseService && typeof window.supabaseService.getChallenges === 'function') {
        try {
          const supaChallenges = await window.supabaseService.getChallenges();
          if (Array.isArray(supaChallenges) && supaChallenges.length > 0) {
            cloudChallenges = supaChallenges;
            apiRespondedOk = true;
          }
        } catch (e) {}
      }

      // 2. Consultar API global de retos en Vercel únicamente si Supabase no devolvió datos
      if (!cloudChallenges) {
        try {
          const apiBase = this.getApiBase();
          const res = await fetch(`${apiBase}/api/challenges?t=${Date.now()}&fresh=1`, {
            cache: 'no-store',
            headers: this.getAuthHeaders()
          });
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json)) {
              cloudChallenges = json;
              apiRespondedOk = true;
            }
          }
        } catch (errApi) {
          console.warn('No se pudo conectar a /api/challenges:', errApi);
        }
      }

      // 3. Fallback secundario únicamente si Supabase tampoco devolvió datos
      if (!apiRespondedOk && !cloudChallenges) {
        try {
          const resRawGh = await fetch(`https://raw.githubusercontent.com/meli030814abc-sys/Mentix/mentix-data/data/challenges.json?t=${Date.now()}`, { cache: 'no-store' });
          if (resRawGh.ok) {
            const jsonRawGh = await resRawGh.json();
            if (Array.isArray(jsonRawGh) && jsonRawGh.length > 0) {
              cloudChallenges = jsonRawGh;
            }
          }
        } catch(e) {}
      }
      if (!cloudChallenges) {
        try {
          const resStatic = await fetch(`data/challenges.json?t=${Date.now()}`, { cache: 'no-store' });
          if (resStatic.ok) {
            const jsonStatic = await resStatic.json();
            if (Array.isArray(jsonStatic) && jsonStatic.length > 0) {
              cloudChallenges = jsonStatic;
            }
          }
        } catch(e) {}
      }

      if (Array.isArray(cloudChallenges)) {
        try { this.healAssetUrlsInObject(cloudChallenges); } catch (e) {}
      }

      // Retos eliminados: quitarlos de la nube y de este dispositivo (sin ocultar nunca proyectos autorizados vigentes en la nube)
      const cloudApprovedIds = new Set(
        (Array.isArray(cloudChallenges) ? cloudChallenges : [])
          .filter(c => c && c.id && c.approvalStatus === 'approved' && !c.rejectionReason)
          .map(c => String(c.id))
      );
      let deletedIds = [];
      try {
        const resDel = await fetch(`${this.getApiBase()}/api/challenges?deleted=1&t=${Date.now()}`, { cache: 'no-store' });
        if (resDel.ok) {
          const jd = await resDel.json();
          if (Array.isArray(jd)) deletedIds = jd;
        }
      } catch (errDel) {}
      if (deletedIds.length === 0) {
        try {
          const resDelGh = await fetch(`https://raw.githubusercontent.com/meli030814abc-sys/Mentix/mentix-data/data/deleted_challenges.json?t=${Date.now()}`, { cache: 'no-store' });
          if (resDelGh.ok) {
            const jdGh = await resDelGh.json();
            if (Array.isArray(jdGh)) deletedIds = jdGh;
          }
        } catch (e) {}
      }
      try {
        const own = JSON.parse(localStorage.getItem('te_reto_deleted_ids') || '[]');
        if (Array.isArray(own)) {
          const cleanOwn = own.filter(id => !cloudApprovedIds.has(String(id)));
          deletedIds = Array.from(new Set([...deletedIds, ...cleanOwn]));
        }
      } catch (e) {}
      deletedIds = deletedIds.filter(id => !cloudApprovedIds.has(String(id)));
      if (deletedIds.length > 0) {
        const gone = new Set(deletedIds.map(id => String(id)));
        // Persistir globalmente la lista de eliminados en localStorage para que ninguna vista los resucite
        try { localStorage.setItem('te_reto_deleted_ids', JSON.stringify(Array.from(gone))); } catch (e) {}

        let purgedAny = false;
        if (Array.isArray(cloudChallenges)) {
          cloudChallenges = cloudChallenges.filter(c => c && !gone.has(String(c.id)));
        }
        const before = (window.appState.challenges || []).length;
        window.appState.challenges = (window.appState.challenges || []).filter(c => c && !gone.has(String(c.id)));
        if (window.appState.challenges.length !== before) purgedAny = true;

        // Purgar también todos los cachés/borradores locales del navegador (estudiantes, docentes, admins)
        ['mentix_govdata_wizard_drafts', 'mentix_projects_vault', 'te_reto_challenges', 'mentix_challenges', 'mentix_projects'].forEach(key => {
          try {
            const raw = localStorage.getItem(key);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              const filtered = parsed.filter(item => item && !gone.has(String(item.id)));
              if (filtered.length !== parsed.length) {
                localStorage.setItem(key, JSON.stringify(filtered));
                purgedAny = true;
              }
            }
          } catch (e) {}
        });

        try {
          const activeLanding = JSON.parse(localStorage.getItem('mentix_active_landing_project') || 'null');
          if (activeLanding && gone.has(String(activeLanding.id))) {
            localStorage.removeItem('mentix_active_landing_project');
            purgedAny = true;
          }
        } catch (e) {}

        try {
          const appMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}');
          let changedMap = false;
          gone.forEach(gid => { if (appMap[gid]) { delete appMap[gid]; changedMap = true; } });
          if (changedMap) localStorage.setItem('mentix_approved_projects_map', JSON.stringify(appMap));
        } catch (e) {}

        try {
          const codeMap = JSON.parse(localStorage.getItem('mentix_code_draft_map') || '{}');
          let changedCodeMap = false;
          Object.keys(codeMap).forEach(k => { if (gone.has(String(codeMap[k]))) { delete codeMap[k]; changedCodeMap = true; } });
          if (changedCodeMap) localStorage.setItem('mentix_code_draft_map', JSON.stringify(codeMap));
        } catch (e) {}

        if (purgedAny) {
          saveGlobalState(window.appState);
          if (this.currentView === 'home' && window.HomeView) window.HomeView.render();
          else if (this.currentView === 'projects' && window.ProjectsView && window.ProjectsView.viewMode !== 'wizard') window.ProjectsView.render();
          else if (this.currentView === 'admin' && window.AdminView) window.AdminView.render();
          else if (this.currentView === 'profile' && window.ProfileView) window.ProfileView.render();
        }
      }

      // Sincronizar Banner Principal Global del Admin para TODOS los usuarios siempre al iniciar
      if (window.ProjectsView && typeof window.ProjectsView.syncHeroBannerFromCloud === 'function') {
        window.ProjectsView.syncHeroBannerFromCloud().catch(() => {});
      }

      if (Array.isArray(cloudChallenges) && (cloudChallenges.length > 0 || apiRespondedOk)) {
        if (typeof window.deepCleanMojibake === 'function') {
          cloudChallenges = window.deepCleanMojibake(cloudChallenges);
        }

        const local = Array.isArray(window.appState.challenges) ? window.appState.challenges : [];
        const cloudIdsSet = new Set(cloudChallenges.filter(c => c && c.id).map(c => String(c.id)));
        const curRole = String(window.appState?.currentUser?.role || 'student').toLowerCase().trim();
        const isStaffViewer = curRole === 'admin' || curRole === 'administrador' || window.appState?.currentUser?.isAdmin === true || curRole === 'teacher' || curRole === 'docente' || curRole === 'profesor';
        const map = new Map();
        local.forEach(c => {
          if (!c || !c.id) return;
          const pType = String(c.projectType || c.project_type || '').toLowerCase().trim();
          const isQuizLocal = pType === 'quiz' || (!['presentation', 'video', 'document', 'url'].includes(pType) && Array.isArray(c.questions) && c.questions.length > 0);
          // Si el backend respondió autoritativamente y este quiz local fue filtrado/ocultado para este usuario, no conservarlo en caché local
          if (apiRespondedOk && !isStaffViewer && isQuizLocal && !cloudIdsSet.has(String(c.id))) {
            return;
          }
          map.set(c.id, c);
        });

        let appMap = {};
        let appMapDirty = false;
        try { appMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}') || {}; } catch(e) {}

        let unappMap = {};
        let unappMapDirty = false;
        try { unappMap = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}') || {}; } catch(e) {}

        let wizardDraftsCache = null;
        let wizardDraftsDirty = false;
        try {
          const rawWd = localStorage.getItem('mentix_govdata_wizard_drafts');
          if (rawWd) {
            const parsedWd = JSON.parse(rawWd);
            if (Array.isArray(parsedWd)) wizardDraftsCache = parsedWd;
          }
        } catch (e) {}

        const syncLocalDraftApproval = (projId, isApprovedNow, metaProj) => {
          if (!Array.isArray(wizardDraftsCache)) return;
          const dIdx = wizardDraftsCache.findIndex(d => d && String(d.id) === String(projId));
          if (dIdx < 0) return;
          const wd = wizardDraftsCache[dIdx];
          if (isApprovedNow) {
            if (wd.approvalStatus !== 'approved' || wd.isPublic !== true) {
              wd.approvalStatus = 'approved';
              wd.publicationStatus = 'published';
              wd.status = 'completed';
              wd.isPublic = true;
              wd.rejectionReason = '';
              wd.authorizedAt = metaProj.authorizedAt || wd.authorizedAt || new Date().toISOString();
              wd.authorizedBy = metaProj.authorizedBy || wd.authorizedBy || 'Administrador Mentix';
              wizardDraftsDirty = true;
            }
          } else if (wd.approvalStatus === 'approved') {
            wd.approvalStatus = metaProj.approvalStatus || 'pending';
            wd.publicationStatus = metaProj.publicationStatus || 'completed';
            wd.isPublic = false;
            wd.rejectionReason = metaProj.rejectionReason || '';
            wizardDraftsDirty = true;
          }
        };

        const isCurrentUserAdmin = Boolean(window.ProjectsView && typeof window.ProjectsView.isAdminUser === 'function' && window.ProjectsView.isAdminUser());
        const cloudLookupForSync = new Map((cloudChallenges || []).map(c => [String(c?.id || ''), c]));

        // Para usuarios NO administradores: la nube (lo que el Admin autorizó o borró) es la fuente de verdad absoluta.
        // Eliminar de su dispositivo cualquier proyecto antiguo que ya no exista en la nube (borrado por el Admin),
        // preservando únicamente sus propios borradores en proceso aún no enviados.
        if (!isCurrentUserAdmin) {
          const curUser = window.appState?.currentUser;
          const isCurGuest = !curUser || curUser.isGuest || curUser.username === 'invitado';
          Array.from(map.entries()).forEach(([idKey, localItem]) => {
            if (!localItem || localItem.projectType === 'quiz') return;
            const isProj = (localItem.projectType && localItem.projectType !== 'quiz') || localItem.isGovDataProject === true;
            if (!isProj) return;
            if (!cloudLookupForSync.has(String(idKey))) {
              const isOwnUnfinishedDraft = !isCurGuest &&
                (localItem.status === 'in_progress' || localItem.publicationStatus === 'draft') &&
                localItem.approvalStatus !== 'approved' &&
                ((window.appRouter && window.appRouter.isChallengeOwner(localItem)) || (localItem.authorId && localItem.authorId === curUser?.id));
              if (!isOwnUnfinishedDraft) {
                map.delete(idKey);
              }
            }
          });
        }

        cloudChallenges.forEach(c => {
          if (!c || !c.id) return;
          if (!c.projectType) c.projectType = (c.isGovDataProject || c.slides) ? 'presentation' : 'quiz';
          if (c.isPublic === undefined) c.isPublic = (c.projectType === 'quiz') ? true : (c.approvalStatus === 'approved');

          // Si el reto en la nube no tiene preguntas, restaurar preguntas por defecto si es muestra
          if (!Array.isArray(c.questions) || c.questions.length === 0) {
            if (c.id === 'reto_sample_cloud' && typeof DEFAULT_CHALLENGES !== 'undefined' && DEFAULT_CHALLENGES[0]) {
              c.questions = DEFAULT_CHALLENGES[0].questions;
            }
          }

          const isProjectItem = (c.projectType && c.projectType !== 'quiz') || c.isGovDataProject === true;

          // Para usuarios NO admin: obedecer 100% el estado de autorización exacto que tiene el Admin en la nube
          if (isProjectItem && !isCurrentUserAdmin) {
            const cloudIsApproved = c.approvalStatus === 'approved' && !c.rejectionReason;
            if (cloudIsApproved) {
              appMap[c.id] = { approvalStatus: 'approved', authorizedAt: c.authorizedAt || new Date().toISOString(), authorizedBy: c.authorizedBy || 'Administrador Mentix', updatedAt: c.updatedAt || new Date().toISOString() };
              appMapDirty = true;
              if (unappMap[c.id]) { delete unappMap[c.id]; unappMapDirty = true; }
            } else {
              if (appMap[c.id]) { delete appMap[c.id]; appMapDirty = true; }
              if (c.rejectedAt || c.rejectionReason) {
                unappMap[c.id] = { approvalStatus: c.approvalStatus || 'pending', rejectedAt: c.rejectedAt || new Date().toISOString(), rejectionReason: c.rejectionReason || 'Desautorizado por el Administrador.', updatedAt: c.updatedAt || new Date().toISOString() };
                unappMapDirty = true;
              }
            }
            const existingNonAdmin = map.get(c.id);
            const finalObj = existingNonAdmin
              ? ((typeof window.mergeProjectPreservingImages === 'function') ? window.mergeProjectPreservingImages(existingNonAdmin, c) : { ...existingNonAdmin, ...c })
              : { ...c };
            // Respetar estrictamente el estado de publicación/autorización de la nube
            finalObj.approvalStatus = cloudIsApproved ? 'approved' : (c.approvalStatus || 'pending');
            finalObj.publicationStatus = cloudIsApproved ? 'published' : (c.publicationStatus || 'pending_approval');
            finalObj.isPublic = cloudIsApproved;
            finalObj.visibility = cloudIsApproved ? 'public' : 'private';
            finalObj.accessMode = cloudIsApproved ? 'public' : 'private';
            finalObj.rejectionReason = cloudIsApproved ? '' : (c.rejectionReason || '');
            finalObj.rejectedAt = cloudIsApproved ? '' : (c.rejectedAt || '');
            finalObj.authorizedAt = cloudIsApproved ? (c.authorizedAt || new Date().toISOString()) : '';
            if (finalObj.govdata && typeof finalObj.govdata === 'object') {
              finalObj.govdata.approvalStatus = finalObj.approvalStatus;
              finalObj.govdata.publicationStatus = finalObj.publicationStatus;
              finalObj.govdata.isPublic = cloudIsApproved;
              finalObj.govdata.rejectionReason = finalObj.rejectionReason;
            }
            syncLocalDraftApproval(c.id, cloudIsApproved, finalObj);
            map.set(c.id, finalObj);
            return;
          }

          const unappEntry = unappMap[c.id];
          const appEntry = appMap[c.id];
          const unappTs = unappEntry ? (new Date(unappEntry.updatedAt || unappEntry.rejectedAt || 0).getTime() || 0) : 0;
          const appTs = appEntry ? (new Date(appEntry.updatedAt || appEntry.authorizedAt || 0).getTime() || 0) : 0;
          const cTs = new Date(c.updatedAt || c.rejectedAt || c.authorizedAt || 0).getTime() || 0;
          const cloudAuthTs = new Date(c.authorizedAt || 0).getTime() || 0;
          const cloudReauthorizedAfterLocalUnapp = Boolean(c.approvalStatus === 'approved' && !c.rejectionReason && cloudAuthTs > 0 && unappTs > 0 && cloudAuthTs > unappTs + 1000);

          if (!map.has(c.id)) {
            if ((Array.isArray(c.questions) && c.questions.length > 0) || isProjectItem) {
              if (isProjectItem && unappEntry && unappTs >= appTs && !cloudReauthorizedAfterLocalUnapp) {
                c.approvalStatus = unappEntry.approvalStatus || 'pending';
                c.publicationStatus = 'completed';
                c.isPublic = false;
                c.accessMode = 'private';
                c.visibility = 'private';
                c.rejectionReason = unappEntry.rejectionReason || 'Desautorizado por el Administrador.';
                c.rejectedAt = unappEntry.rejectedAt || new Date().toISOString();
                if (c.govdata && typeof c.govdata === 'object') {
                  c.govdata.approvalStatus = c.approvalStatus;
                  c.govdata.publicationStatus = 'completed';
                  c.govdata.isPublic = false;
                  c.govdata.rejectionReason = c.rejectionReason;
                }
                syncLocalDraftApproval(c.id, false, c);
              } else if (isProjectItem && ((c.approvalStatus === 'approved' && !c.rejectionReason) || (appEntry && appTs > cTs && appTs > unappTs))) {
                c.approvalStatus = 'approved';
                c.isPublic = true;
                c.accessMode = 'public';
                c.visibility = 'public';
                c.publicationStatus = 'published';
                c.status = 'completed';
                c.stage = 'completed';
                c.rejectionReason = '';
                c.authorizedAt = c.authorizedAt || appEntry?.authorizedAt || new Date().toISOString();
                c.authorizedBy = c.authorizedBy || appEntry?.authorizedBy || 'Administrador Mentix';
                if (c.govdata && typeof c.govdata === 'object') {
                  c.govdata.approvalStatus = 'approved';
                  c.govdata.publicationStatus = 'published';
                  c.govdata.status = 'completed';
                  c.govdata.isPublic = true;
                  c.govdata.rejectionReason = '';
                }
                syncLocalDraftApproval(c.id, true, c);
              }
              map.set(c.id, c);
            }
          } else {
            const existing = map.get(c.id);
            if ((Array.isArray(c.questions) && c.questions.length > 0) || isProjectItem) {
              const cloudTs = cTs;
              const localTs = new Date(existing.updatedAt || existing.rejectedAt || existing.authorizedAt || 0).getTime() || 0;
              const localExplicitlyUnapproved = isProjectItem && (
                (unappEntry && unappTs >= appTs && !cloudReauthorizedAfterLocalUnapp) ||
                (existing.approvalStatus !== 'approved' && (Boolean(existing.rejectedAt) || Boolean(existing.rejectionReason)) && (localTs >= cloudTs || localTs >= cloudAuthTs))
              );
              const cloudExplicitlyUnapproved = isProjectItem && c.approvalStatus !== 'approved' && (Boolean(c.rejectedAt) || Boolean(c.rejectionReason)) && cloudTs >= localTs && cloudTs >= appTs;
              const localApproved = !localExplicitlyUnapproved && (Boolean(appEntry && appTs >= unappTs) || (existing.approvalStatus === 'approved' && !existing.rejectionReason));
              const cloudApproved = !localExplicitlyUnapproved && c.approvalStatus === 'approved' && !c.rejectionReason;
              const mergedItem = (typeof window.mergeProjectPreservingImages === 'function')
                ? window.mergeProjectPreservingImages(existing, c)
                : { ...existing, ...c };

              // Preservar siempre la versión que tenga más diapositivas, presentaciones, recursos, enlaces, imágenes y pasos completados para no perder avances nunca
              if (Array.isArray(existing.slides) && (!Array.isArray(c.slides) || existing.slides.length > c.slides.length)) {
                mergedItem.slides = existing.slides;
              }
              if (Array.isArray(existing.presentations) && (!Array.isArray(c.presentations) || existing.presentations.length > c.presentations.length)) {
                mergedItem.presentations = existing.presentations;
              }
              if (Array.isArray(existing.completedSteps) && (!Array.isArray(c.completedSteps) || existing.completedSteps.length > c.completedSteps.length)) {
                mergedItem.completedSteps = existing.completedSteps;
              }
              if (Array.isArray(existing.resources) && (!Array.isArray(c.resources) || existing.resources.length > c.resources.length)) {
                mergedItem.resources = existing.resources;
              }
              // Restaurar cualquier PDF/documento/imagen desde la bóveda IndexedDB si la nube trajo url vacía
              if (window.MentixImageVault && typeof window.MentixImageVault.restoreProjectImages === 'function') {
                window.MentixImageVault.restoreProjectImages(mergedItem);
              }
              if (Array.isArray(existing.externalLinks) && (!Array.isArray(c.externalLinks) || existing.externalLinks.length > c.externalLinks.length)) {
                mergedItem.externalLinks = existing.externalLinks;
              }
              if (Array.isArray(existing.visualAssets) && (!Array.isArray(c.visualAssets) || existing.visualAssets.length > c.visualAssets.length)) {
                mergedItem.visualAssets = existing.visualAssets;
              }
              if (existing.videoConfig?.url && !c.videoConfig?.url) {
                mergedItem.videoConfig = existing.videoConfig;
                mergedItem.videoUrl = existing.videoUrl || existing.videoConfig.url;
              }

              if (cloudExplicitlyUnapproved || localExplicitlyUnapproved) {
                // El administrador revocó/desautorizó el proyecto (en tiempo real o en la nube)
                const unappSrc = cloudExplicitlyUnapproved ? c : (unappEntry || existing);
                mergedItem.approvalStatus = unappSrc.approvalStatus || 'pending';
                mergedItem.publicationStatus = 'completed';
                mergedItem.status = 'completed';
                mergedItem.stage = 'completed';
                mergedItem.isPublic = false;
                mergedItem.accessMode = 'private';
                mergedItem.visibility = 'private';
                mergedItem.rejectionReason = unappSrc.rejectionReason || 'Desautorizado por el Administrador.';
                mergedItem.rejectedAt = unappSrc.rejectedAt || new Date().toISOString();
                if (mergedItem.govdata && typeof mergedItem.govdata === 'object') {
                  mergedItem.govdata.approvalStatus = mergedItem.approvalStatus;
                  mergedItem.govdata.publicationStatus = mergedItem.publicationStatus;
                  mergedItem.govdata.status = mergedItem.status;
                  mergedItem.govdata.isPublic = false;
                  mergedItem.govdata.rejectionReason = mergedItem.rejectionReason;
                }
                if (appMap[c.id]) {
                  delete appMap[c.id];
                  appMapDirty = true;
                }
                syncLocalDraftApproval(c.id, false, mergedItem);
              } else if (cloudApproved || (localApproved && c.approvalStatus !== 'rejected')) {
                mergedItem.approvalStatus = 'approved';
                mergedItem.publicationStatus = 'published';
                mergedItem.status = 'completed';
                mergedItem.stage = 'completed';
                mergedItem.isPublic = true;
                mergedItem.accessMode = 'public';
                mergedItem.visibility = 'public';
                mergedItem.rejectionReason = '';
                mergedItem.rejectedAt = '';
                mergedItem.authorizedAt = c.authorizedAt || appMap[c.id]?.authorizedAt || existing.authorizedAt || new Date().toISOString();
                mergedItem.authorizedBy = c.authorizedBy || appMap[c.id]?.authorizedBy || existing.authorizedBy || 'Administrador Mentix';
                if (mergedItem.govdata && typeof mergedItem.govdata === 'object') {
                  mergedItem.govdata.approvalStatus = 'approved';
                  mergedItem.govdata.publicationStatus = 'published';
                  mergedItem.govdata.status = 'completed';
                  mergedItem.govdata.isPublic = true;
                  mergedItem.govdata.rejectionReason = '';
                  mergedItem.govdata.authorizedAt = mergedItem.authorizedAt;
                  mergedItem.govdata.authorizedBy = mergedItem.authorizedBy;
                }
                if (unappMap[c.id]) {
                  delete unappMap[c.id];
                  unappMapDirty = true;
                }
                syncLocalDraftApproval(c.id, true, mergedItem);
              }

              if (c.hub && typeof c.hub === 'object') {
                mergedItem.hub = { ...(existing.hub || {}), ...c.hub };
                if (Array.isArray(c.hub.members) && c.hub.members.length > 0) mergedItem.hub.members = c.hub.members;
                if (Array.isArray(c.hub.joinRequests)) mergedItem.hub.joinRequests = c.hub.joinRequests;
                mergedItem.members = mergedItem.hub.members || c.members || existing.members || [];
                mergedItem.joinRequests = mergedItem.hub.joinRequests || c.joinRequests || existing.joinRequests || [];
              }
              map.set(c.id, mergedItem);
            }
          }
        });

        if (appMapDirty) {
          try { localStorage.setItem('mentix_approved_projects_map', JSON.stringify(appMap)); } catch(e) {}
        }
        if (unappMapDirty) {
          try { localStorage.setItem('mentix_unapproved_projects_map', JSON.stringify(unappMap)); } catch(e) {}
        }
        if (wizardDraftsDirty && Array.isArray(wizardDraftsCache)) {
          try { localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(wizardDraftsCache)); } catch(e) {}
        }

        const merged = Array.from(map.values());
        const sigOf = (arr) => (arr || []).map(x => [
          x.id,
          x.updatedAt || '',
          x.approvalStatus || '',
          String(x.isPublic),
          x.accessMode || '',
          x.publicationStatus || '',
          x.status || '',
          x.rejectionReason || '',
          (x.title || '').slice(0, 40),
          (x.hub?.members?.length) || 0,
          (x.heroBanner || x.mainImage || x.banner || '').slice(-40),
          (Array.isArray(x.visualAssets) ? x.visualAssets.length : 0),
          (Array.isArray(x.slides) ? x.slides.length : 0),
          (Array.isArray(x.presentations) ? x.presentations.length : 0)
        ].join(':')).join('|');
        const beforeSig = sigOf(local);
        const afterSig = sigOf(merged);

        window.appState.challenges = merged;
        saveGlobalState(window.appState);

        // SOLO el Administrador puede subir cambios de autorización/desautorización pendientes a la nube.
        // Los usuarios normales NUNCA sobrescriben la autorización global desde su caché local.
        const cloudLookup = new Map((cloudChallenges || []).map(c => [String(c?.id || ''), c]));
        const unsyncedApproved = isCurrentUserAdmin ? merged.filter(p => {
          if (!p || !p.id || p.projectType === 'quiz' || p.approvalStatus !== 'approved' || p.rejectionReason || unappMap[p.id]) return false;
          const inCloud = cloudLookup.get(String(p.id));
          return !inCloud || inCloud.approvalStatus !== 'approved' || inCloud.isPublic !== true;
        }) : [];
        if (unsyncedApproved.length > 0 && !this._pushingUnsyncedApproved) {
          this._pushingUnsyncedApproved = true;
          (async () => {
            try {
              for (const ap of unsyncedApproved) {
                const resPush = await this.pushChallengeToCloud(ap);
                if (resPush && resPush.ok && window.realtimeEngine && typeof window.realtimeEngine.publishProjectAuthSync === 'function') {
                  window.realtimeEngine.publishProjectAuthSync(ap.id, 'approved', ap.title, {
                    isPublic: true,
                    authorizedAt: ap.authorizedAt,
                    authorizedBy: ap.authorizedBy,
                    updatedAt: ap.updatedAt
                  });
                }
              }
            } catch (e) {} finally {
              this._pushingUnsyncedApproved = false;
            }
          })();
        }

        const unsyncedUnapproved = isCurrentUserAdmin ? merged.filter(p => {
          if (!p || !p.id || p.projectType === 'quiz') return false;
          const isLocallyUnapproved = Boolean(unappMap[p.id]) || (p.approvalStatus !== 'approved' && (Boolean(p.rejectedAt) || Boolean(p.rejectionReason)));
          if (!isLocallyUnapproved) return false;
          const inCloud = cloudLookup.get(String(p.id));
          return Boolean(inCloud && (inCloud.approvalStatus === 'approved' || inCloud.isPublic === true));
        }) : [];
        if (unsyncedUnapproved.length > 0 && !this._pushingUnsyncedUnapproved) {
          this._pushingUnsyncedUnapproved = true;
          (async () => {
            try {
              for (const up of unsyncedUnapproved) {
                if (window.realtimeEngine && typeof window.realtimeEngine.publishProjectAuthSync === 'function') {
                  window.realtimeEngine.publishProjectAuthSync(up.id, up.approvalStatus || 'pending', up.title, {
                    isPublic: false,
                    rejectedAt: up.rejectedAt,
                    rejectionReason: up.rejectionReason,
                    updatedAt: up.updatedAt
                  });
                }
                await this.pushChallengeToCloud(up);
              }
            } catch (e) {} finally {
              this._pushingUnsyncedUnapproved = false;
            }
          })();
        }

        const shouldRenderNow = !this._initialCloudRenderDone || force === true || beforeSig !== afterSig;
        this._initialCloudRenderDone = true;

        if (shouldRenderNow) {
          if (this.currentView === 'home' && window.HomeView) {
            window.HomeView.render();
          } else if (this.currentView === 'projects' && window.ProjectsView && window.ProjectsView.viewMode !== 'wizard') {
            window.ProjectsView.render();
          } else if (this.currentView === 'admin' && window.AdminView && typeof window.AdminView.renderActiveTab === 'function') {
            window.AdminView.renderActiveTab();
          }
          if (document.getElementById('phub-overlay') && window.ProjectHub && typeof window.ProjectHub.render === 'function') {
            window.ProjectHub.render();
          }
        }
      }
    } catch (e) {
      console.warn('Error sincronizando retos con la nube:', e);
    } finally {
      this._challengesSyncInFlight = false;
      if (this._pendingForcedChallengesSync) {
        this._pendingForcedChallengesSync = false;
        setTimeout(() => this.syncChallengesWithCloud(true), 250);
      }
    }
  }

  async syncDesignWithCloud() {
    try {
      const res = await fetch(`data/design.json?t=${Date.now()}`);
      if (res.ok) {
        const fileDesign = await res.json();
        const local = localStorage.getItem('mentix_admin_design');
        if (!local || JSON.parse(local)?.timerColor === 'cyan') {
          const merged = local ? { ...JSON.parse(local), timerColor: fileDesign.timerColor || 'yellow' } : fileDesign;
          localStorage.setItem('mentix_admin_design', JSON.stringify(merged));
          if (window.AdminView) window.AdminView.applyDesign(merged);
        }
      }
    } catch(e) {}
  }

  closeModal(modalId) {
    // El acceso es obligatorio: no se puede cerrar sin registrarse o iniciar sesión (salvo si va a la pantalla de registro de grupo)
    if (modalId === 'auth-modal' && !localStorage.getItem('te_reto_session') && this.currentView !== 'group-register') return;
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
  }

  // Muestra el registro obligatorio antes de ver la página principal
  // Si entra directamente por enlace a #lobby-join, #join o #group-register, NO lo pide al inicio
  requireAuth() {
    if (localStorage.getItem('te_reto_session')) return;
    const hash = (window.location.hash || '').toLowerCase();
    if (hash.includes('lobby-join') || hash.includes('join') || hash.includes('group-register') || this.currentView === 'lobby-join' || this.currentView === 'group-register') {
      return; // Permitir entrar directo a la sala sin pedir registro
    }
    this.openAuthModal('register');
    const closeBtn = document.getElementById('auth-close-btn');
    if (closeBtn) closeBtn.style.display = 'none';
  }

  toggleTheme() {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    localStorage.setItem('te_reto_theme', isLight ? 'light' : 'dark');
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) btn.textContent = isLight ? '☀️' : '🌙';
  }

  toggleSound() {
    const muted = window.soundEngine.toggleMute();
    const btn = document.getElementById('sound-toggle-btn');
    if (btn) btn.textContent = muted ? '🔇' : '🔊';
  }

  openSupabaseModal() {
    const modal = document.getElementById('supabase-modal');
    const urlInput = document.getElementById('supabase-url-input');
    const keyInput = document.getElementById('supabase-key-input');
    const statusBox = document.getElementById('supabase-modal-status');
    if (window.supabaseService) {
      if (urlInput) urlInput.value = window.supabaseService.url || '';
      if (keyInput) keyInput.value = window.supabaseService.anonKey || '';
      if (statusBox) {
        if (window.supabaseService.isConnected) {
          statusBox.textContent = '⚡ Estado: Conectado con éxito a Supabase Cloud';
          statusBox.style.color = '#10b981';
          statusBox.style.background = 'rgba(16, 185, 129, 0.12)';
        } else {
          statusBox.textContent = '🟡 Estado: Clave configurada. Haz clic en "Guardar y Conectar"';
          statusBox.style.color = '#f59e0b';
          statusBox.style.background = 'rgba(245, 158, 11, 0.1)';
        }
      }
    }
    if (modal) modal.classList.add('active');
  }

  async saveSupabaseCredentials() {
    const urlInput = document.getElementById('supabase-url-input');
    const keyInput = document.getElementById('supabase-key-input');
    const url = urlInput ? urlInput.value.trim() : '';
    const key = keyInput ? keyInput.value.trim() : '';

    if (!key) {
      alert('⚠️ Por favor ingresa la clave pública (anon key) de tu proyecto de Supabase.');
      return;
    }

    if (window.supabaseService) {
      window.supabaseService.setCredentials(url, key);
      const ok = await window.supabaseService.testConnection();
      if (ok) {
        alert('🎉 ¡Conectado con éxito a la nube! Tus proyectos y avances del asistente se guardarán automáticamente.');
        this.closeModal('supabase-modal');
      } else {
        alert('🟡 Credenciales guardadas correctamente. Si estás usando una base de datos nueva, recuerda ejecutar el script "supabase_schema.sql" en el SQL Editor de Supabase para habilitar las tablas de proyectos.');
        this.closeModal('supabase-modal');
      }
    }
  }

  async saveSupabaseKey() {
    return this.saveSupabaseCredentials();
  }
}

// Inicializar la aplicación globalmente
window.appRouter = new AppRouter();

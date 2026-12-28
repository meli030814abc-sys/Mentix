/**
 * 🔥 TE RETO - Motor en Tiempo Real y Multijugador
 * Soporta sincronización por BroadcastChannel, LocalStorage y Bots Autónomos.
 */

class RealtimeEngine {
  constructor() {
    this.channelName = 'te_reto_realtime_bus';
    this.channel = null;
    this.listeners = new Map();
    this.currentRoom = null;
    this.isHost = false;
    this.localPlayer = null;
    this.botIntervals = [];

    // PeerJS para comunicación WebRTC entre múltiples dispositivos
    this.peer = null;
    this.peerConnections = []; // Para el host: lista de conexiones con clientes
    // MQTT Cloud Backbone para conexión multidispositivo global
    this.mqttClient = null;
    this.globalMqttClient = null;
    this.activePin = null;
    this._tabId = 'tab_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

    this.initBus();
    this.initGlobalMqtt();
  }

  initBus() {
    try {
      if (window.BroadcastChannel) {
        this.channel = new BroadcastChannel(this.channelName);
        this.channel.onmessage = (event) => this.handleMessage(event.data);
      }
    } catch (e) {
      console.warn('BroadcastChannel no soportado, usando fallback de Storage', e);
    }

    // Fallback con eventos de storage para navegadores/pestañas locales
    window.addEventListener('storage', (event) => {
      if (event.key === 'te_reto_storage_bus' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          this.handleMessage(data);
        } catch (err) {}
      } else if (event.key === 'mentix_realtime_join_request_event' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data && window.ProjectHub && typeof window.ProjectHub.handleIncomingJoinRequest === 'function') {
            window.ProjectHub.handleIncomingJoinRequest(data);
          }
        } catch (err) {}
      } else if (event.key === 'mentix_realtime_project_deleted' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data && data.id) {
            this._handleRemoteProjectDeleted(data.id);
          }
        } catch (err) {}
      } else if (event.key === 'mentix_projects_auth_sync_ping' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data) {
            this._handleRemoteProjectAuthSync(data);
          }
        } catch (err) {}
      } else if (event.key === 'mentix_user_control_ping' && event.newValue) {
        try {
          const data = JSON.parse(event.newValue);
          if (data) {
            this._handleRemoteUserControl(data);
          }
        } catch (err) {}
      }
    });
  }

  // ==========================================
  // 🌐 MQTT CLOUD BACKBONE: MULTIDISPOSITIVO GLOBAL EN TIEMPO REAL
  // ==========================================
  initMqtt(pin, isHost = false) {
    if (!pin) return;
    const cleanPin = pin.toString().replace(/\D/g, '').trim();
    this.activePin = cleanPin;
    this.isHost = isHost;

    if (!window.mqtt) {
      console.warn('MQTT.js no disponible en window, usando WebRTC/Storage fallback');
      return;
    }

    if (!this.mqttQueue) {
      this.mqttQueue = [];
    }

    // Si ya existe cliente MQTT conectado o en proceso para este PIN y rol, no reiniciar la conexión
    if (this.mqttClient && this.activeMqttPin === cleanPin && this.activeMqttIsHost === isHost) {
      console.log(`🌐 MQTT ya está enlazado a la sala ${cleanPin} (${isHost ? 'Host' : 'Jugador'})`);
      if (this.mqttClient.connected) {
        if (!isHost && this.localPlayer) {
          this.publishMqtt(`mentix/rooms/${cleanPin}/player_events`, {
            type: 'PLAYER_JOIN',
            pin: cleanPin,
            player: this.localPlayer,
            timestamp: Date.now()
          });
        } else if (isHost && this.currentRoom) {
          this.publishMqtt(`mentix/rooms/${cleanPin}/host_state`, {
            type: 'HOST_ROOM_STATE',
            pin: cleanPin,
            room: this.currentRoom,
            timestamp: Date.now()
          });
        }
      }
      return;
    }

    if (this.mqttClient) {
      try { this.mqttClient.end(true); } catch (e) {}
      this.mqttClient = null;
    }

    this.activeMqttPin = cleanPin;
    this.activeMqttIsHost = isHost;

    try {
      const clientId = (isHost ? 'mentix_host_' : 'mentix_ply_') + cleanPin + '_' + Math.random().toString(36).substr(2, 6);
      const brokerUrl = 'wss://broker.emqx.io:8084/mqtt';
      const client = window.mqtt.connect(brokerUrl, {
        clientId: clientId,
        clean: true,
        connectTimeout: 5000,
        reconnectPeriod: 2000,
        keepalive: 30,
        // Si el anfitrion se desconecta de golpe (cierra la pestana, pierde red), el broker avisa a todos y marca la sala como cerrada
        will: isHost ? {
          topic: 'mentix/rooms/' + cleanPin + '/host_state',
          payload: JSON.stringify({ type: 'ROOM_CLOSED', status: 'closed', pin: cleanPin, abrupt: true, reason: 'host_left', timestamp: Date.now(), _msgId: 'room_closed_will_' + cleanPin }),
          qos: 0,
          retain: true
        } : undefined
      });

      this.mqttClient = client;

      client.on('connect', () => {
        console.log(`🌐 MQTT Cloud conectado exitosamente para sala ${cleanPin} (${isHost ? 'Host' : 'Jugador'})`);
        const topicFilter = `mentix/rooms/${cleanPin}/#`;
        client.subscribe(topicFilter, { qos: 0 }, (err) => {
          if (!err) {
            console.log(`📡 Suscripción MQTT activa a: ${topicFilter}`);

            // 1. Vaciar cola de mensajes enviados mientras se establecía la conexión
            if (this.mqttQueue && this.mqttQueue.length > 0) {
              const pending = [...this.mqttQueue];
              this.mqttQueue = [];
              pending.forEach(item => {
                if (Date.now() - item.time < 20000) {
                  this.publishMqtt(item.topic, item.payload, item.options);
                }
              });
            }

            // 2. Si es host, anunciar estado con retained para entrega inmediata a cualquier cliente
            if (isHost && this.currentRoom) {
              this.publishMqtt(`mentix/rooms/${cleanPin}/host_state`, {
                type: 'HOST_ROOM_STATE',
                pin: cleanPin,
                room: this.currentRoom,
                timestamp: Date.now()
              }, { retain: true });
            }

            // 3. Si es jugador y ya tiene perfil, anunciar PLAYER_JOIN de inmediato
            if (!isHost && this.localPlayer) {
              this.publishMqtt(`mentix/rooms/${cleanPin}/player_events`, {
                type: 'PLAYER_JOIN',
                pin: cleanPin,
                player: this.localPlayer,
                timestamp: Date.now()
              });
            }
          }
        });
      });

      client.on('message', (topic, messageBuffer) => {
        try {
          const msgStr = messageBuffer.toString();
          if (!isHost && /\/host_(events|state)$/.test(topic) && msgStr) this.lastHostSignal = Date.now();
          if (!msgStr) return;
          const data = JSON.parse(msgStr);
          const dataPin = String(data?.pin || data?.room?.pin || '').replace(/\D/g, '');
          if (data && (!dataPin || dataPin === cleanPin)) {
            // Si el host recibe solicitud de información de sala, responde de inmediato con su estado completo retenido
            if (isHost && data.type === 'REQ_ROOM_INFO') {
              if (this.currentRoom) {
                this.publishMqtt(`mentix/rooms/${cleanPin}/host_state`, {
                  type: 'HOST_ROOM_STATE',
                  pin: cleanPin,
                  room: this.currentRoom,
                  timestamp: Date.now()
                }, { retain: true });
              }
              return;
            }
            this.handleMessage(data);
          }
        } catch (e) {
          console.warn('Error procesando mensaje MQTT:', e);
        }
      });

      client.on('error', (err) => {
        console.warn('Aviso MQTT client:', err);
      });
    } catch (e) {
      console.warn('Error inicializando MQTT:', e);
    }
  }

  publishMqtt(topic, payload, options = {}) {
    if (this.mqttClient && this.mqttClient.connected) {
      try {
        const payloadStr = typeof payload === 'string' ? payload : JSON.stringify(payload);
        this.mqttClient.publish(topic, payloadStr, { qos: 0, retain: !!options.retain });
      } catch (e) {
        console.warn('Error publicando MQTT:', e);
      }
    } else {
      if (!this.mqttQueue) this.mqttQueue = [];
      this.mqttQueue.push({ topic, payload, options, time: Date.now() });
      if (this.mqttQueue.length > 50) this.mqttQueue.shift();
    }
  }

  // Sincronización Global de Diseño vía MQTT Cloud (Retained Messages)
  initGlobalMqtt() {
    if (!window.mqtt) return;
    try {
      const clientId = 'mentix_glob_' + Math.random().toString(36).substr(2, 8);
      const brokerUrl = 'wss://broker.emqx.io:8084/mqtt';
      const client = window.mqtt.connect(brokerUrl, {
        clientId: clientId,
        clean: true,
        connectTimeout: 5000,
        reconnectPeriod: 4000,
        keepalive: 30
      });
      this.globalMqttClient = client;

      client.on('connect', () => {
        client.subscribe('mentix/global/design', { qos: 0 });
        client.subscribe('mentix/global/hero_banner_v3', { qos: 0 });
        client.subscribe('mentix/global/banners_v2', { qos: 0 });
        client.subscribe('mentix/global/join_requests', { qos: 0 });
        client.subscribe('mentix/global/project_deleted', { qos: 0 });
        client.subscribe('mentix/global/projects_sync', { qos: 0 });
        client.subscribe('mentix/global/project_auth/+', { qos: 0 });
        client.subscribe('mentix/global/user_control', { qos: 0 });
        client.subscribe('mentix/global/user_state/+', { qos: 0 });
        client.subscribe('mentix/global/user_directory/+', { qos: 0 });
        if (this._pendingHeroBannerPublish) {
          const pendingHero = this._pendingHeroBannerPublish;
          this._pendingHeroBannerPublish = null;
          try {
            client.publish('mentix/global/banners', '', { qos: 0, retain: true });
            client.publish('mentix/global/hero_banner_v3', pendingHero.payload, { qos: 0, retain: pendingHero.retain });
          } catch (e) {}
        }
        if (Array.isArray(this._pendingUserDirectoryQueue) && this._pendingUserDirectoryQueue.length > 0) {
          const toFlushDir = [...this._pendingUserDirectoryQueue];
          this._pendingUserDirectoryQueue = [];
          toFlushDir.forEach(item => {
            try {
              if (item && item.topicKey) {
                client.publish('mentix/global/user_directory/' + item.topicKey, item.payload, { qos: 0, retain: true });
              }
            } catch (e) {}
          });
        }
        if (Array.isArray(this._pendingGlobalAuthQueue) && this._pendingGlobalAuthQueue.length > 0) {
          const toFlush = [...this._pendingGlobalAuthQueue];
          this._pendingGlobalAuthQueue = [];
          toFlush.forEach(item => {
            try {
              client.publish('mentix/global/projects_sync', item.payload, { qos: 0, retain: false });
              client.publish('mentix/global/project_auth/' + item.cleanId, item.payload, { qos: 0, retain: true });
            } catch (e) {}
          });
        }
        if (Array.isArray(this._pendingUserControlQueue) && this._pendingUserControlQueue.length > 0) {
          const toFlushU = [...this._pendingUserControlQueue];
          this._pendingUserControlQueue = [];
          toFlushU.forEach(item => {
            try {
              client.publish('mentix/global/user_control', item.payload, { qos: 0, retain: false });
              if (item.topicKey) client.publish('mentix/global/user_state/' + item.topicKey, item.payload, { qos: 0, retain: true });
            } catch (e) {}
          });
        }
      });

      client.on('message', (topic, messageBuffer) => {
        if (topic === 'mentix/global/design') {
          try {
            const data = JSON.parse(messageBuffer.toString());
            if (data && data.design) {
              try { localStorage.setItem('mentix_admin_design', JSON.stringify(data.design)); } catch(e) {}
              if (window.AdminView) {
                window.AdminView.applyDesign(data.design);
                if (window.AdminView.selectedDesign) {
                  window.AdminView.selectedDesign = data.design;
                }
              }
            }
          } catch(e) {}
        } else if (topic === 'mentix/global/hero_banner_v3' || topic === 'mentix/global/banners_v2') {
          try {
            const rawStr = messageBuffer.toString();
            if (!rawStr) return;
            const data = JSON.parse(rawStr);
            if (data) {
              // En el tópico antiguo banners_v2, ignorar mensajes viejos de hero (como el antiguo banner Matrix retenido)
              if (topic === 'mentix/global/banners_v2') {
                const tgt = data.target || (data.projId ? 'project' : 'hero');
                if (tgt === 'hero') {
                  const ts = Number(data.timestamp || data.updatedAt || data.t || 0);
                  const urlTxt = String(data.bannerUrl || '');
                  if (urlTxt.includes('photo-1526374965328-7f61d4dc18c5') || ts < 1796227500000) return;
                }
              }
              if (window.ProjectsView && typeof window.ProjectsView.applyGlobalBannerUpdate === 'function') {
                window.ProjectsView.applyGlobalBannerUpdate(data);
              }
              if (window.AdminView && typeof window.AdminView.applyGlobalBannerUpdate === 'function') {
                window.AdminView.applyGlobalBannerUpdate(data);
              }
            }
          } catch(e) {}
        } else if (topic === 'mentix/global/join_requests') {
          try {
            const data = JSON.parse(messageBuffer.toString());
            if (data && window.ProjectHub && typeof window.ProjectHub.handleIncomingJoinRequest === 'function') {
              window.ProjectHub.handleIncomingJoinRequest(data);
            }
          } catch(e) {}
        } else if (topic === 'mentix/global/project_deleted') {
          try {
            const data = JSON.parse(messageBuffer.toString());
            if (data && data.projectId) {
              this._handleRemoteProjectDeleted(data.projectId);
            }
          } catch(e) {}
        } else if (topic === 'mentix/global/projects_sync' || topic.startsWith('mentix/global/project_auth/')) {
          try {
            const rawStr = messageBuffer.toString();
            if (!rawStr) return;
            const data = JSON.parse(rawStr);
            if (data) {
              this._handleRemoteProjectAuthSync(data);
            }
          } catch(e) {}
        } else if (topic === 'mentix/global/user_control' || topic.startsWith('mentix/global/user_state/')) {
          try {
            const rawStr = messageBuffer.toString();
            if (!rawStr) return;
            const data = JSON.parse(rawStr);
            if (data) {
              this._handleRemoteUserControl(data);
            }
          } catch(e) {}
        } else if (topic.startsWith('mentix/global/user_directory/')) {
          try {
            const rawStr = messageBuffer.toString();
            if (!rawStr) return;
            const data = JSON.parse(rawStr);
            if (data && (data.email || data.id)) {
              this._handleRemoteUserDirectory(data);
            }
          } catch(e) {}
        }
      });
    } catch(e) {
      console.warn('Aviso global MQTT:', e);
    }
  }

  _handleRemoteProjectAuthSync(data) {
    if (!data || typeof data !== 'object') return;
    if (data.senderId && data.senderId === this._tabId) return;

    const pid = data.projectId ? String(data.projectId) : '';
    const status = String(data.approvalStatus || '');
    const msgTs = Number(data.timestamp) || new Date(data.updatedAt || data.rejectedAt || data.authorizedAt || 0).getTime() || 0;

    // Verificar contra el estado local más reciente para que un mensaje MQTT retenido antiguo nunca revierta una desautorización o autorización más reciente
    if (pid) {
      try {
        const unappMapCheck = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}') || {};
        const appMapCheck = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}') || {};
        const localUnapp = unappMapCheck[pid];
        const localApp = appMapCheck[pid];
        const localUnappTs = localUnapp ? (new Date(localUnapp.updatedAt || localUnapp.rejectedAt || 0).getTime() || 0) : 0;
        const localAppTs = localApp ? (new Date(localApp.updatedAt || localApp.authorizedAt || 0).getTime() || 0) : 0;
        if (status === 'approved' && localUnapp && localUnappTs >= localAppTs && (msgTs === 0 || localUnappTs >= msgTs)) {
          // Este dispositivo tiene una desautorización más reciente que el mensaje retenido; republicar la desautorización
          this.publishProjectAuthSync(pid, localUnapp.approvalStatus || 'pending', data.title || '', {
            isPublic: false,
            rejectedAt: localUnapp.rejectedAt,
            rejectionReason: localUnapp.rejectionReason,
            updatedAt: localUnapp.updatedAt
          });
          return;
        }
        if ((status === 'pending' || status === 'rejected') && localApp && localAppTs > localUnappTs && (msgTs === 0 || localAppTs > msgTs)) {
          this.publishProjectAuthSync(pid, 'approved', data.title || '', {
            isPublic: true,
            authorizedAt: localApp.authorizedAt,
            authorizedBy: localApp.authorizedBy,
            updatedAt: localApp.updatedAt
          });
          return;
        }
      } catch (e) {}
    }

    const nowKey = pid + ':' + status + ':' + (data.timestamp || data.updatedAt || '');
    if (this._lastAuthSyncKey === nowKey && (Date.now() - (this._lastAuthSyncHandledAt || 0)) < 2500) {
      return;
    }
    this._lastAuthSyncKey = nowKey;
    this._lastAuthSyncHandledAt = Date.now();

    const syncLocalVaults = (projectIdStr, isApprovedNow, metaInfo) => {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('mentix_user_projects_') || k === 'mentix_govdata_wizard_drafts')) {
            const raw = localStorage.getItem(k);
            if (!raw) continue;
            const list = JSON.parse(raw);
            if (!Array.isArray(list)) continue;
            const idx = list.findIndex(item => item && String(item.id) === projectIdStr);
            if (idx >= 0) {
              list[idx].approvalStatus = isApprovedNow ? 'approved' : (metaInfo.approvalStatus || 'pending');
              list[idx].publicationStatus = isApprovedNow ? 'published' : 'completed';
              list[idx].isPublic = isApprovedNow;
              list[idx].accessMode = isApprovedNow ? 'public' : 'private';
              list[idx].visibility = isApprovedNow ? 'public' : 'private';
              list[idx].rejectionReason = isApprovedNow ? '' : (metaInfo.rejectionReason || 'Oculto por el Administrador.');
              if (metaInfo.rejectedAt) list[idx].rejectedAt = metaInfo.rejectedAt;
              if (metaInfo.authorizedAt) list[idx].authorizedAt = metaInfo.authorizedAt;
              if (metaInfo.updatedAt) list[idx].updatedAt = metaInfo.updatedAt;
              if (list[idx].govdata && typeof list[idx].govdata === 'object') {
                list[idx].govdata.approvalStatus = list[idx].approvalStatus;
                list[idx].govdata.publicationStatus = list[idx].publicationStatus;
                list[idx].govdata.isPublic = isApprovedNow;
                list[idx].govdata.rejectionReason = list[idx].rejectionReason;
              }
              localStorage.setItem(k, JSON.stringify(list));
            }
          }
        }
      } catch (e) {}
    };

    // Si el proyecto ya existe en memoria local, aplicar su estado de autorización de forma inmediata (<50ms)
    if (pid && window.appState && Array.isArray(window.appState.challenges)) {
      const target = window.appState.challenges.find(c => c && String(c.id) === pid);
      if (target) {
        if (status === 'approved') {
          target.approvalStatus = 'approved';
          target.publicationStatus = 'published';
          target.status = 'completed';
          target.stage = 'completed';
          target.isPublic = true;
          target.visibility = 'public';
          target.accessMode = 'public';
          target.rejectionReason = '';
          target.rejectedAt = '';
          if (data.authorizedAt) target.authorizedAt = data.authorizedAt;
          if (data.authorizedBy) target.authorizedBy = data.authorizedBy;
          if (data.updatedAt) target.updatedAt = data.updatedAt;
          if (target.govdata && typeof target.govdata === 'object') {
            target.govdata.approvalStatus = 'approved';
            target.govdata.publicationStatus = 'published';
            target.govdata.status = 'completed';
            target.govdata.isPublic = true;
            target.govdata.rejectionReason = '';
          }
          try {
            const appMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}') || {};
            appMap[pid] = {
              approvalStatus: 'approved',
              authorizedAt: target.authorizedAt || new Date().toISOString(),
              authorizedBy: target.authorizedBy || 'Administrador Mentix',
              updatedAt: target.updatedAt || new Date().toISOString()
            };
            localStorage.setItem('mentix_approved_projects_map', JSON.stringify(appMap));
          } catch (e) {}
          try {
            const unappMap = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}') || {};
            if (unappMap[pid]) {
              delete unappMap[pid];
              localStorage.setItem('mentix_unapproved_projects_map', JSON.stringify(unappMap));
            }
          } catch (e) {}
          syncLocalVaults(pid, true, data);
        } else if (status === 'pending' || status === 'rejected') {
          target.approvalStatus = status;
          target.publicationStatus = 'completed';
          target.isPublic = false;
          target.visibility = 'private';
          target.accessMode = 'private';
          target.rejectionReason = (data.rejectionReason !== undefined && data.rejectionReason !== '')
            ? data.rejectionReason
            : 'Desautorizado por el Administrador.';
          target.rejectedAt = data.rejectedAt || new Date().toISOString();
          if (data.updatedAt) target.updatedAt = data.updatedAt;
          if (target.govdata && typeof target.govdata === 'object') {
            target.govdata.approvalStatus = status;
            target.govdata.publicationStatus = 'completed';
            target.govdata.isPublic = false;
            target.govdata.rejectionReason = target.rejectionReason;
          }
          try {
            const appMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}') || {};
            if (appMap[pid]) {
              delete appMap[pid];
              localStorage.setItem('mentix_approved_projects_map', JSON.stringify(appMap));
            }
          } catch (e) {}
          try {
            const unappMap = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}') || {};
            unappMap[pid] = {
              approvalStatus: status,
              rejectedAt: target.rejectedAt,
              rejectionReason: target.rejectionReason,
              updatedAt: target.updatedAt || new Date().toISOString()
            };
            localStorage.setItem('mentix_unapproved_projects_map', JSON.stringify(unappMap));
          } catch (e) {}
          try {
            const rawAct = localStorage.getItem('mentix_active_landing_project');
            if (rawAct) {
              const act = JSON.parse(rawAct);
              if (act && String(act.id) === pid) {
                act.approvalStatus = status;
                act.isPublic = false;
                act.rejectionReason = target.rejectionReason;
                act.rejectedAt = target.rejectedAt;
                localStorage.setItem('mentix_active_landing_project', JSON.stringify(act));
              }
            }
          } catch (e) {}
          syncLocalVaults(pid, false, data);

          // Si un usuario que NO es Admin está viendo este proyecto en su Landing Page o Hub, sacarlo al listado de inmediato
          const isAdminNow = window.ProjectsView && typeof window.ProjectsView.isAdminUser === 'function' && window.ProjectsView.isAdminUser();
          if (!isAdminNow) {
            if (window.ProjectsView && String(window.ProjectsView.selectedProjectId) === pid && window.ProjectsView.viewMode === 'landing') {
              window.ProjectsView.closeLandingLightbox?.();
              window.ProjectsView.viewMode = 'list';
              if (typeof window.ProjectsView.showToast === 'function') {
                window.ProjectsView.showToast('🔒 Este proyecto ha sido desautorizado por el Administrador.');
              }
            }
            if (window.ProjectHub && String(window.ProjectHub.activeProjectId) === pid) {
              const hubModal = document.getElementById('project-hub-modal');
              if (hubModal) hubModal.remove();
            }
          }
        }
        try { if (typeof saveGlobalState === 'function') saveGlobalState(window.appState); } catch (e) {}
        if (window.appRouter) {
          const v = window.appRouter.currentView;
          if (v === 'projects' && window.ProjectsView && window.ProjectsView.viewMode !== 'wizard') {
            try { window.ProjectsView.render(); } catch (e) {}
          } else if (v === 'admin' && window.AdminView && typeof window.AdminView.renderActiveTab === 'function') {
            try { window.AdminView.renderActiveTab(); } catch (e) {}
          } else if (v === 'home' && window.HomeView && typeof window.HomeView.render === 'function') {
            try { window.HomeView.render(); } catch (e) {}
          }
        }
      }
    }

    // Descargar estado completo y actualizado desde el servidor global (para dispositivos que aún no tenían el proyecto)
    if (window.appRouter && typeof window.appRouter.syncChallengesWithCloud === 'function') {
      window.appRouter.syncChallengesWithCloud(true);
      setTimeout(() => {
        if (window.appRouter && typeof window.appRouter.syncChallengesWithCloud === 'function') {
          window.appRouter.syncChallengesWithCloud(true);
        }
      }, 1500);
    }
  }

  publishProjectAuthSync(projectId, approvalStatus = 'approved', title = '', meta = {}) {
    if (!projectId) return;
    const cleanId = String(projectId);
    const msg = {
      type: 'PROJECT_AUTH_CHANGED',
      senderId: this._tabId,
      projectId: cleanId,
      approvalStatus: String(approvalStatus || 'approved'),
      isPublic: String(approvalStatus || 'approved') === 'approved',
      title: String(title || '').slice(0, 80),
      authorizedAt: meta?.authorizedAt || '',
      authorizedBy: meta?.authorizedBy || '',
      rejectedAt: meta?.rejectedAt || '',
      rejectionReason: meta?.rejectionReason || '',
      updatedAt: meta?.updatedAt || new Date().toISOString(),
      timestamp: Date.now()
    };
    const payload = JSON.stringify(msg);
    let sentMqtt = false;
    [this.globalMqttClient, this.mqttClient].forEach(c => {
      if (c && c.connected) {
        try {
          c.publish('mentix/global/projects_sync', payload, { qos: 0, retain: false });
          c.publish('mentix/global/project_auth/' + cleanId, payload, { qos: 0, retain: true });
          sentMqtt = true;
        } catch(e) {}
      }
    });
    if (!sentMqtt) {
      if (!Array.isArray(this._pendingGlobalAuthQueue)) this._pendingGlobalAuthQueue = [];
      this._pendingGlobalAuthQueue.push({ cleanId, payload });
    }
    this.broadcast(msg);
    try {
      localStorage.setItem('mentix_projects_auth_sync_ping', JSON.stringify(msg));
    } catch(e) {}
  }

  publishUserControl(action, userObj = {}, extra = {}) {
    if (!action || (!userObj.id && !userObj.email)) return;
    const emailKey = String(userObj.email || '').trim().toLowerCase();
    const idKey = String(userObj.id || '').trim();
    const topicKey = (emailKey || idKey).replace(/[^a-zA-Z0-9._-]/g, '_');
    const msg = {
      type: 'USER_CONTROL',
      senderId: this._tabId,
      action: String(action), // 'role' | 'block' | 'delete'
      userId: idKey,
      email: emailKey,
      role: extra.role !== undefined ? extra.role : userObj.role,
      isBlocked: extra.isBlocked !== undefined ? !!extra.isBlocked : !!userObj.isBlocked,
      timestamp: Date.now()
    };
    const payload = JSON.stringify(msg);
    let sentMqtt = false;
    [this.globalMqttClient, this.mqttClient].forEach(c => {
      if (c && c.connected) {
        try {
          c.publish('mentix/global/user_control', payload, { qos: 0, retain: false });
          if (topicKey) c.publish('mentix/global/user_state/' + topicKey, payload, { qos: 0, retain: true });
          sentMqtt = true;
        } catch (e) {}
      }
    });
    if (!sentMqtt) {
      if (!Array.isArray(this._pendingUserControlQueue)) this._pendingUserControlQueue = [];
      this._pendingUserControlQueue.push({ topicKey, payload });
    }
    this.broadcast(msg);
    try {
      localStorage.setItem('mentix_user_control_ping', JSON.stringify(msg));
    } catch (e) {}
  }

  _handleRemoteUserControl(data) {
    if (!data || typeof data !== 'object' || !data.action) return;
    if (data.senderId && data.senderId === this._tabId) return;
    const dedupeKey = [data.action, data.userId || '', data.email || '', data.role || '', String(data.isBlocked), data.timestamp || ''].join(':');
    if (this._lastUserCtrlKey === dedupeKey && (Date.now() - (this._lastUserCtrlAt || 0)) < 2500) return;
    this._lastUserCtrlKey = dedupeKey;
    this._lastUserCtrlAt = Date.now();
    if (window.appRouter && typeof window.appRouter.applyRemoteUserControl === 'function') {
      window.appRouter.applyRemoteUserControl(data);
    }
  }

  publishUserDirectoryEntry(user, deleted = false) {
    if (!user || (!user.email && !user.id)) return;
    if (user.isGuest || /^guest_/.test(String(user.id || ''))) return;
    const rawKey = String(user.email || user.id).trim().toLowerCase();
    const topicKey = rawKey.replace(/[^a-z0-9._-]/g, '_').slice(0, 90);
    if (!topicKey) return;

    const nowIso = new Date().toISOString();
    const pubUser = deleted ? null : {
      id: String(user.id || ('usr_' + Date.now())),
      name: String(user.name || user.username || 'Usuario').trim(),
      username: String(user.username || '').trim(),
      email: String(user.email || '').trim(),
      avatar: user.avatar || 'sofia',
      role: user.role || 'student',
      xp: Number(user.xp || 0),
      level: Number(user.level || 1),
      levelName: user.levelName || 'Principiante',
      institution: user.institution || 'Comunidad MENTIX',
      provider: user.provider || 'local',
      isBlocked: !!user.isBlocked,
      isNewRegistration: !!user.isNewRegistration,
      adminUpdate: !!user.adminUpdate,
      lastLoginAt: user.lastLoginAt || nowIso,
      createdAt: user.createdAt || nowIso,
      updatedAt: Date.now(),
      senderId: this._tabId
    };
    const payload = deleted ? '' : JSON.stringify(pubUser);
    let sentMqtt = false;
    [this.globalMqttClient, this.mqttClient].forEach(c => {
      if (c && c.connected) {
        try {
          c.publish('mentix/global/user_directory/' + topicKey, payload, { qos: 0, retain: true });
          sentMqtt = true;
        } catch (e) {}
      }
    });
    if (!sentMqtt) {
      if (!Array.isArray(this._pendingUserDirectoryQueue)) this._pendingUserDirectoryQueue = [];
      this._pendingUserDirectoryQueue = this._pendingUserDirectoryQueue.filter(it => it && it.topicKey !== topicKey);
      this._pendingUserDirectoryQueue.push({ topicKey, payload });
    }
    if (pubUser) {
      this.broadcast({ type: 'USER_DIRECTORY_UPDATED', user: pubUser, timestamp: Date.now() });
    }
  }

  _handleRemoteUserDirectory(data) {
    if (!data || typeof data !== 'object' || (!data.email && !data.id)) return;
    if (window.AdminView && typeof window.AdminView.mergeRemoteUserIntoCommunity === 'function') {
      window.AdminView.mergeRemoteUserIntoCommunity(data);
    } else if (window.appState && Array.isArray(window.appState.users)) {
      const em = String(data.email || '').trim().toLowerCase();
      const idStr = String(data.id || '').trim();
      const exists = window.appState.users.find(x => x && ((em && String(x.email || '').trim().toLowerCase() === em) || (idStr && String(x.id || '') === idStr)));
      if (!exists) {
        window.appState.users.push({
          id: idStr || ('usr_' + Date.now()),
          name: data.name || data.username || 'Usuario',
          username: data.username || '',
          email: data.email || '',
          avatar: data.avatar || 'sofia',
          role: data.role || 'student',
          xp: Number(data.xp || 0),
          level: Number(data.level || 1),
          levelName: data.levelName || 'Principiante',
          institution: data.institution || 'Comunidad MENTIX',
          challengesPlayed: 0,
          challengesCreated: 0,
          victories: 0,
          medals: [],
          status: 'active',
          isBlocked: !!data.isBlocked,
          provider: data.provider || 'local',
          lastLoginAt: data.lastLoginAt || new Date().toISOString(),
          createdAt: data.createdAt || new Date().toISOString()
        });
        try { if (typeof saveGlobalState === 'function') saveGlobalState(window.appState); } catch (e) {}
      }
    }
  }

  publishGlobalBanner(bannerData) {
    if (!bannerData) return;
    const nowTs = Number(bannerData.timestamp || Date.now());
    const target = bannerData.target || (bannerData.projId ? 'project' : 'hero');
    const urlStr = String(bannerData.bannerUrl || '');
    // Canal dedicado para el banner principal de Proyectos (soporta hasta ~220 KB retenidos, incluyendo imágenes subidas)
    const maxRetainLen = target === 'hero' ? 220000 : 18000;
    const isLargePayload = urlStr.length > maxRetainLen;
    const mqttObj = isLargePayload
      ? {
          type: 'GLOBAL_BANNER_SYNC_PING',
          target,
          projId: bannerData.projId || undefined,
          style: bannerData.style || undefined,
          timestamp: nowTs
        }
      : {
          type: 'GLOBAL_BANNER_UPDATED',
          ...bannerData,
          target,
          timestamp: nowTs
        };
    const payload = JSON.stringify(mqttObj);
    const topic = target === 'hero' ? 'mentix/global/hero_banner_v3' : 'mentix/global/banners_v2';
    let sentAny = false;
    const sendOnClient = (c) => {
      if (!c || !c.connected) return;
      try {
        // Limpiar el tópico antiguo retenido (evita que vuelva a salir un banner viejo como Matrix)
        c.publish('mentix/global/banners', '', { qos: 0, retain: true });
        if (target === 'hero') {
          c.publish('mentix/global/banners_v2', '', { qos: 0, retain: true });
        }
        if (isLargePayload) c.publish(topic, '', { qos: 0, retain: true });
        c.publish(topic, payload, { qos: 0, retain: !isLargePayload });
        sentAny = true;
      } catch(e) {}
    };
    sendOnClient(this.globalMqttClient);
    sendOnClient(this.mqttClient);
    if (!sentAny && target === 'hero') {
      this._pendingHeroBannerPublish = { payload, retain: !isLargePayload };
    }
    this.broadcast({ type: 'GLOBAL_BANNER_UPDATED', ...bannerData, target, timestamp: nowTs });
    try {
      localStorage.setItem('mentix_project_banner_sync', JSON.stringify({ target, timestamp: nowTs, t: nowTs }));
    } catch(e) {}
  }

  publishGlobalDesign(design) {
    if (!design) return;
    const payload = JSON.stringify({ type: 'GLOBAL_DESIGN_UPDATED', design: design, timestamp: Date.now() });
    if (this.globalMqttClient && this.globalMqttClient.connected) {
      try {
        this.globalMqttClient.publish('mentix/global/design', payload, { qos: 0, retain: true });
      } catch(e) {}
    }
    if (this.mqttClient && this.mqttClient.connected) {
      try {
        this.mqttClient.publish('mentix/global/design', payload, { qos: 0, retain: true });
      } catch(e) {}
    }
    this.broadcast({ type: 'GLOBAL_DESIGN_UPDATED', design: design });
  }

  publishProjectJoinRequest(data) {
    if (!data) return;
    const payload = JSON.stringify({
      type: 'PROJECT_JOIN_REQUEST',
      ...data,
      timestamp: Date.now()
    });
    if (this.globalMqttClient && this.globalMqttClient.connected) {
      try {
        this.globalMqttClient.publish('mentix/global/join_requests', payload, { qos: 0 });
      } catch(e) {}
    }
    if (this.mqttClient && this.mqttClient.connected) {
      try {
        this.mqttClient.publish('mentix/global/join_requests', payload, { qos: 0 });
      } catch(e) {}
    }
    this.broadcast({ type: 'PROJECT_JOIN_REQUEST', ...data });
    try {
      localStorage.setItem('mentix_realtime_join_request_event', JSON.stringify({ ...data, t: Date.now() }));
    } catch(e) {}
  }

  // Descubrir y validar si existe una sala activa (Local o Cloud)
  async findRoom(pin) {
    if (!pin) return null;
    const clean = pin.toString().replace(/\D/g, '').trim();

    // 0. Si la sala fue marcada como cerrada en este cliente, rechazar de inmediato
    try {
      if (localStorage.getItem('te_reto_room_closed_' + clean) === 'true') {
        return null;
      }
    } catch(e) {}

    const hydrateChallenge = (roomObj) => {
      if (!roomObj || roomObj.status === 'closed') return null;
      if (!roomObj.challenge || !Array.isArray(roomObj.challenge.questions) || roomObj.challenge.questions.length === 0) {
        const chId = roomObj.challenge?.id || roomObj.challenge;
        const fullCh = (window.appState?.challenges || []).find(c => c && String(c.id).trim() === String(chId).trim())
          || (window.appState?.projects || []).find(c => c && String(c.id).trim() === String(chId).trim());
        if (fullCh) roomObj.challenge = fullCh;
      }
      return roomObj;
    };

    // 1. Probar en memoria activa local
    if (this.currentRoom && String(this.currentRoom.pin).replace(/\D/g, '') === clean) {
      if (this.currentRoom.status === 'closed' || this.roomClosed) {
        return null;
      }
      if (this.currentRoom.challenge) {
        return hydrateChallenge(this.currentRoom);
      }
    }

    // 2. Probar en almacenamiento local de este navegador
    try {
      const stored = localStorage.getItem('te_reto_room_' + clean) || localStorage.getItem('mentix_room_' + clean);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.status === 'closed') {
          return null;
        }
        if (parsed && parsed.challenge) {
          return hydrateChallenge(parsed);
        }
      }
    } catch(e) {}

    // 3. Probar por MQTT Cloud preguntando al anfitrión en vivo
    return new Promise((resolve) => {
      let resolved = false;
      let tempClient = null;

      const finish = (result) => {
        if (resolved) return;
        resolved = true;
        if (tempClient) {
          try { tempClient.end(true); } catch(e) {}
        }
        resolve(hydrateChallenge(result));
      };

      // Tiempo límite de respuesta: 3.5 segundos
      const timer = setTimeout(() => {
        finish(null);
      }, 3500);

      if (!window.mqtt) {
        clearTimeout(timer);
        return resolve(null);
      }

      try {
        const clientId = 'mentix_finder_' + clean + '_' + Math.random().toString(36).substr(2, 6);
        tempClient = window.mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
          clientId,
          clean: true,
          connectTimeout: 3000
        });

        tempClient.on('connect', () => {
          const stateTopic = 'mentix/rooms/' + clean + '/host_state';
          tempClient.subscribe(stateTopic, () => {
            const reqTopic = 'mentix/rooms/' + clean + '/player_events';
            tempClient.publish(reqTopic, JSON.stringify({
              type: 'REQ_ROOM_INFO',
              pin: clean,
              timestamp: Date.now()
            }));
          });
        });

        tempClient.on('message', (topic, payload) => {
          try {
            const data = JSON.parse(payload.toString());
            // Si la sala está marcada como cerrada o el host salió, rechazar de inmediato
            if (data && (data.type === 'ROOM_CLOSED' || data.status === 'closed' || data.room?.status === 'closed')) {
              clearTimeout(timer);
              finish(null);
              return;
            }
            if (data && (data.type === 'HOST_ROOM_STATE' || data.type === 'ROOM_CREATED') && data.room) {
              if (data.room.status === 'closed') {
                clearTimeout(timer);
                finish(null);
                return;
              }
              const resPin = String(data.pin || data.room.pin || '').replace(/\D/g, '');
              if (resPin === clean && (data.room.challenge || data.room.title)) {
                clearTimeout(timer);
                finish(data.room);
              }
            }
          } catch(e) {}
        });

        tempClient.on('error', () => {
          clearTimeout(timer);
          finish(null);
        });
      } catch(e) {
        clearTimeout(timer);
        finish(null);
      }
    });
  }

  // ==========================================
  // 🌐 WEBRTC P2P: CONECTIVIDAD MULTIDISPOSITIVO POR INTERNET
  // ==========================================
  initHostPeer(pin) {
    if (!window.Peer) return;
    try {
      if (this.peer) {
        try { this.peer.destroy(); } catch(e) {}
      }
      const hostPeerId = `mentix-room-${pin}`;
      this.peer = new window.Peer(hostPeerId, {
        debug: 1,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' }
          ]
        }
      });

      this.peer.on('open', (id) => {
        console.log('📡 Host P2P activo en la nube con ID:', id);
      });

      this.peer.on('connection', (conn) => {
        this.peerConnections.push(conn);
        console.log('📱 Nuevo jugador conectado por WebRTC:', conn.peer);

        const sendState = () => {
          if (this.currentRoom) {
            conn.send({
              type: 'HOST_ROOM_STATE',
              pin: this.currentRoom.pin,
              room: this.currentRoom,
              timestamp: Date.now()
            });
          }
        };

        if (conn.open) {
          sendState();
        } else {
          conn.on('open', sendState);
        }

        conn.on('data', (data) => {
          this.handleMessage(data);
        });

        conn.on('close', () => {
          this.peerConnections = this.peerConnections.filter(c => c !== conn);
        });
      });

      this.peer.on('error', (err) => {
        console.warn('PeerJS Host warning:', err.type || err);
      });
    } catch (e) {
      console.warn('Error inicializando Peer host:', e);
    }
  }

  initPlayerPeer(pin, onConnected) {
    if (!window.Peer) return;
    try {
      if (this.peer && this.hostConnection && this.hostConnection.open) {
        if (onConnected) onConnected(this.hostConnection);
        return;
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch(e) {}
      }
      this.peer = new window.Peer({
        debug: 1,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' }
          ]
        }
      });

      this.peer.on('open', () => {
        const hostPeerId = `mentix-room-${pin}`;
        console.log('🔗 Conectando jugador con el anfitrión:', hostPeerId);
        const conn = this.peer.connect(hostPeerId, { reliable: true });

        const onConnOpen = () => {
          console.log('✅ Conexión P2P establecida con la sala del anfitrión');
          this.hostConnection = conn;
          if (onConnected) onConnected(conn);

          if (this.localPlayer) {
            conn.send({
              type: 'PLAYER_JOIN',
              pin: pin,
              player: this.localPlayer,
              timestamp: Date.now()
            });
          }
        };

        if (conn.open) {
          onConnOpen();
        } else {
          conn.on('open', onConnOpen);
        }

        conn.on('data', (data) => {
          this.handleMessage(data);
        });

        conn.on('close', () => {
          console.warn('Conexión con el host cerrada');
          this.hostConnection = null;
        });

        conn.on('error', (e) => {
          console.warn('Error en conexión con host:', e);
        });
      });

      this.peer.on('error', (err) => {
        console.warn('PeerJS Player warning:', err.type || err);
      });
    } catch (e) {
      console.warn('Error inicializando Peer player:', e);
    }
  }

  broadcast(message) {
    message.timestamp = Date.now();
    message._msgId = message._msgId || (message.type + '_' + (message.player?.id || message.playerId || '') + '_' + message.timestamp + '_' + Math.random().toString(36).substr(2, 5));

    if (this.channel) {
      try {
        this.channel.postMessage(message);
      } catch (e) {}
    }
    // Storage fallback
    try {
      localStorage.setItem('te_reto_storage_bus', JSON.stringify(message));
    } catch (e) {}

    // Publicación por MQTT Cloud en tiempo real
    const pin = String(message.pin || this.currentRoom?.pin || this.activePin || '').replace(/\D/g, '');
    if (pin) {
      const topic = this.isHost ? `mentix/rooms/${pin}/host_events` : `mentix/rooms/${pin}/player_events`;
      this.publishMqtt(topic, message);
    }

    // Enviar a todos los clientes WebRTC si somos el host
    if (this.isHost && this.peerConnections && this.peerConnections.length > 0) {
      this.peerConnections.forEach(conn => {
        if (conn && conn.open) {
          try { conn.send(message); } catch (e) {}
        }
      });
    }

    // Enviar al host si somos jugador remoto
    if (!this.isHost && this.hostConnection && this.hostConnection.open) {
      try { this.hostConnection.send(message); } catch (e) {}
    }

    // Supabase Realtime Cloud Broadcast si está conectado
    if (window.supabaseService && window.supabaseService.isConnected) {
      if (pin) {
        window.supabaseService.sendBroadcast(pin, message);
      }
    }
  }

  on(eventType, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    this.listeners.get(eventType).push(callback);
  }

  off(eventType, callback) {
    if (!this.listeners.has(eventType)) return;
    if (!callback) {
      this.listeners.delete(eventType);
    } else {
      const list = this.listeners.get(eventType).filter(cb => cb !== callback);
      this.listeners.set(eventType, list);
    }
  }

  emit(eventType, payload) {
    if (this.listeners.has(eventType)) {
      this.listeners.get(eventType).forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {
          console.error('Error in listener', err);
        }
      });
    }
  }

  handleMessage(msg) {
    if (!msg || !msg.type) return;

    // Control de duplicados usando un set rotativo de identificadores únicos
    if (!this.processedMessageIds) {
      this.processedMessageIds = new Set();
    }
    const msgId = msg._msgId || (msg.type + '_' + (msg.player?.id || msg.playerId || '') + '_' + msg.timestamp);
    if (msgId && this.processedMessageIds.has(msgId)) {
      return;
    }
    if (msgId) {
      this.processedMessageIds.add(msgId);
      if (this.processedMessageIds.size > 150) {
        const first = this.processedMessageIds.values().next().value;
        this.processedMessageIds.delete(first);
      }
    }

    // Si el mensaje es de una sala diferente y ambos tienen PIN, ignorar
    const myPin = String(this.currentRoom?.pin || this.activePin || '').replace(/\D/g, '');
    const msgPin = String(msg.pin || msg.room?.pin || '').replace(/\D/g, '');
    if (myPin && msgPin && myPin !== msgPin) {
      return;
    }

    // Sincronizar automáticamente el diseño global o el de la sala en tiempo real
    if (msg.type === 'GLOBAL_DESIGN_UPDATED' && msg.design) {
      try { localStorage.setItem('mentix_admin_design', JSON.stringify(msg.design)); } catch(e) {}
      if (window.AdminView) window.AdminView.applyDesign(msg.design);
    }
    if (msg.room && msg.room.design && window.AdminView) {
      window.AdminView.applyDesign(msg.room.design);
      try { localStorage.setItem('mentix_admin_design', JSON.stringify(msg.room.design)); } catch(e) {}
    }

    // Sincronizar automáticamente banners de proyectos o banner principal global en tiempo real
    if (msg.type === 'GLOBAL_BANNER_UPDATED' || msg.type === 'MENTIX_BANNER_SYNC') {
      if (window.ProjectsView && typeof window.ProjectsView.applyGlobalBannerUpdate === 'function') {
        window.ProjectsView.applyGlobalBannerUpdate(msg);
      }
      if (window.AdminView && typeof window.AdminView.applyGlobalBannerUpdate === 'function') {
        window.AdminView.applyGlobalBannerUpdate(msg);
      }
    }

    // Notificación en tiempo real de solicitud de unión al creador del proyecto
    if (msg.type === 'PROJECT_JOIN_REQUEST') {
      if (window.ProjectHub && typeof window.ProjectHub.handleIncomingJoinRequest === 'function') {
        window.ProjectHub.handleIncomingJoinRequest(msg);
      }
    }

    // 🗑️ Borrado global en tiempo real: alguien (admin/autor) borró un proyecto
    if (msg.type === 'PROJECT_DELETED' && msg.projectId) {
      this._handleRemoteProjectDeleted(msg.projectId);
    }

    // 🔄 Sincronización global en tiempo real de autorización/desautorización de proyectos
    if (msg.type === 'PROJECT_AUTH_CHANGED' && msg.projectId) {
      this._handleRemoteProjectAuthSync(msg);
    }

    // 👥 Directorio en tiempo real de usuarios para el panel de Comunidad del Admin
    if (msg.type === 'USER_DIRECTORY_UPDATED' && msg.user) {
      this._handleRemoteUserDirectory(msg.user);
    }

    // 🛡️ Control en tiempo real de cuentas (cambio de rol, bloqueo, eliminación)
    if (msg.type === 'USER_CONTROL' && msg.action) {
      this._handleRemoteUserControl(msg);
    }

    if (msg.type === 'ROOM_CLOSED') {
      this.handleRoomClosed(msg);
    }

    this.emit(msg.type, msg);
  }

  // El anfitrion sale: cerrar la sala para todos
  closeRoomAsHost() {
    if (!this.isHost || !this.currentRoom || this.roomClosed) return;
    this.roomClosed = true;
    const pin = String(this.currentRoom.pin || this.activePin || '').replace(/\D/g, '');
    this.currentRoom.status = 'closed';

    // 1. Guardar como cerrada y borrar salas activas de este PIN en localStorage
    try {
      localStorage.setItem('te_reto_room_closed_' + pin, 'true');
      localStorage.removeItem('te_reto_room_' + pin);
      localStorage.removeItem('mentix_room_' + pin);
    } catch (e) {}

    // 2. Transmitir evento ROOM_CLOSED a todos los jugadores conectados
    try {
      this.broadcast({ type: 'ROOM_CLOSED', status: 'closed', pin: pin, abrupt: false, reason: 'host_left' });
    } catch (e) {} 

    // 3. Sobrescribir en MQTT con retain: true marcando estado cerrado para que nadie entre
    try {
      if (this.mqttClient && this.mqttClient.connected) {
        const payloadClosed = JSON.stringify({
          type: 'ROOM_CLOSED',
          status: 'closed',
          pin: pin,
          timestamp: Date.now(),
          reason: 'host_left'
        });
        this.mqttClient.publish('mentix/rooms/' + pin + '/host_state', payloadClosed, { qos: 0, retain: true });
        this.mqttClient.publish('mentix/rooms/' + pin + '/host_events', payloadClosed, { qos: 0, retain: false });
      }
    } catch (e) {}

    // 4. Limpiar anfitrión en memoria
    this.currentRoom = null;
    this.isHost = false;

    // 5. Desconectar MQTT
    setTimeout(() => {
      try {
        if (this.mqttClient && this.activeMqttPin === pin && this.activeMqttIsHost) {
          this.mqttClient.end(true);
        }
      } catch (e) {}
    }, 600);
  }

  // El jugador recibe que el anfitrion salio: salir del juego
  handleRoomClosed(msg) {
    if (this.isHost || this.roomClosedHandled || (!this.localPlayer && !this.currentRoom && !this.activePin)) return;
    const myPin = String(this.currentRoom?.pin || this.activePin || '').replace(/\D/g, '');
    if (!myPin || myPin !== String(msg.pin || '').replace(/\D/g, '')) return;
    const view = window.appRouter && window.appRouter.currentView;
    if (view === 'podium') return; // el juego ya termino
    const leave = () => {
      if (this.roomClosedHandled) return;
      this.roomClosedHandled = true;
      try { if (window.LobbyView && window.LobbyView.waitingPollInterval) clearInterval(window.LobbyView.waitingPollInterval); } catch (e) {}
      try { if (window.LeaderboardView && window.LeaderboardView.waitingPollInterval) {
        clearInterval(window.LeaderboardView.waitingPollInterval);
        window.LeaderboardView.waitingPollInterval = null;
      } } catch (e) {}
      try { if (window.GameView) {
        if (window.GameView.timerInterval) clearInterval(window.GameView.timerInterval);
        if (window.GameView.autoAdvanceInterval) clearInterval(window.GameView.autoAdvanceInterval);
        if (window.GameView.transitionTimeout) clearTimeout(window.GameView.transitionTimeout);
      } } catch (e) {}
      try { if (window.soundEngine) window.soundEngine.stopMusic(); } catch (e) {}
      try { if (this.mqttClient) this.mqttClient.end(true); } catch (e) {}
      try { if (this.peer) this.peer.destroy(); } catch (e) {}
      this.currentRoom = null;
      this.activePin = null;
      this.activeMqttPin = null;
      this.mqttClient = null;
      try { alert('🚪 El anfitrión salió de la sala. El juego ha terminado para todos.'); } catch (e) {}
      if (window.appRouter) window.appRouter.navigate('home');
    };
    if (msg.abrupt) {
      // Desconexion brusca: esperar brevemente (3 segundos) por si fue una reconexion instantanea
      const since = Date.now();
      setTimeout(() => { if ((this.lastHostSignal || 0) > since) return; leave(); }, 3000);
    } else {
      leave();
    }
  }
  // Generador de PIN único de 6 dígitos
  generatePin() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Crear sala como Anfitrión (Host)
  createRoom(challenge, gameMode = 'clasico', modeConfig = {}, rosterConfig = null, roomType = 'presented') {
    const pin = this.generatePin();
    try { localStorage.removeItem('te_reto_room_closed_' + pin); } catch(e) {}
    this.isHost = true;
    this.roomClosed = false;
    this.localPlayer = null; // El anfitrión es el profesor/presentador, no un jugador competidor

    let safeChallenge = challenge;
    if (!safeChallenge && window.appState?.challenges?.length > 0) {
      safeChallenge = window.appState.challenges[0];
    }
    if (!safeChallenge || !safeChallenge.title) {
      safeChallenge = { title: 'Reto MENTIX', questions: [], timePerQuestion: 20 };
    }

    const cleanRoomType = (roomType === 'normal') ? 'normal' : 'presented';
    const rosterMode = rosterConfig?.mode || 'open'; // 'open' | 'roster'
    const rosterList = (rosterConfig?.students || []).map((st, idx) => ({
      id: st.id || ('st_' + idx + '_' + Math.random().toString(36).substr(2, 6)),
      name: st.name || 'Estudiante',
      email: st.email || '',
      avatar: st.avatar || '🎓',
      joined: false
    }));

    this.currentRoom = {
      pin: pin,
      challenge: safeChallenge,
      hostName: window.appState?.currentUser?.name || 'Profesor',
      status: 'lobby',
      gameMode: gameMode || 'clasico',
      roomType: cleanRoomType,
      modeConfig: modeConfig || {},
      design: window.AdminView ? window.AdminView.getSavedDesign() : null,
      rosterMode: rosterMode,
      rosterGroupName: rosterConfig?.groupName || (rosterMode === 'roster' ? 'Lista Oficial de Estudiantes' : ''),
      roster: rosterList,
      players: [], // Solo contendrá los alumnos o bots que se unan (el profesor no se incluye)
      currentQuestionIndex: 0,
      questionStartTime: 0,
      randomizeQuestions: safeChallenge.randomizationConfig ? Boolean(safeChallenge.randomizationConfig.shuffleQuestions) : true,
      randomizeOptions: safeChallenge.randomizationConfig ? Boolean(safeChallenge.randomizationConfig.shuffleOptions) : true,
      randomizationConfig: safeChallenge.randomizationConfig || null,
      antiCheatConfig: safeChallenge.antiCheatConfig || null,
      responses: {}
    };

    // Registrar en storage para persistencia y reconexión local
    try {
      localStorage.setItem(`te_reto_room_${pin}`, JSON.stringify(this.currentRoom));
      localStorage.setItem(`mentix_room_${pin}`, JSON.stringify(this.currentRoom));
    } catch(e) {}

    // Registrar sala multijugador en Supabase (multiplayer_game_sessions)
    if (window.supabaseService && typeof window.supabaseService.createMultiplayerSession === 'function') {
      const hostU = window.appState?.currentUser || {};
      window.supabaseService.createMultiplayerSession({
        roomCode: pin,
        hostUserId: hostU.id || hostU.email || hostU.username || 'host',
        examId: safeChallenge.id || '',
        institutionId: safeChallenge.institutionId || null,
        metadata: { title: safeChallenge.title || '', gameMode, roomType: cleanRoomType }
      }).then(sid => {
        if (sid && this.currentRoom) this.currentRoom._mpSessionId = sid;
      });
    }
    
    // Broadcast de sala disponible con el modo de juego real seleccionado
    try {
      this.broadcast({
        type: 'ROOM_CREATED',
        pin: pin,
        title: safeChallenge.title,
        gameMode: gameMode,
        roomType: cleanRoomType,
        modeConfig: modeConfig,
        rosterMode: rosterMode,
        rosterCount: rosterList.length,
        challenge: safeChallenge,
        room: this.currentRoom
      });
    } catch(e) {}

    // Conectar MQTT Cloud y WebRTC P2P en la nube para conexión inmediata entre dispositivos
    try {
      this.initMqtt(pin, true);
      this.initHostPeer(pin);
    } catch(e) {}

    // Publicar de inmediato el estado retenido de la sala en MQTT para cualquier estudiante que busque por PIN
    try {
      this.publishMqtt(`mentix/rooms/${pin}/host_state`, {
        type: 'HOST_ROOM_STATE',
        pin: pin,
        room: this.currentRoom,
        timestamp: Date.now()
      }, { retain: true });
    } catch(e) {}

    return this.currentRoom;
  }

  // Unirse a una sala como Jugador
  joinRoom(pin, nickname, avatar = '😎', email = '', rosterStudentId = null, initialRoomData = null) {
    const cleanPin = pin.toString().replace(/\D/g, '').trim();
    this.isHost = false;
    this.roomClosedHandled = false;
    let tabPlayerId = null;
    try {
      tabPlayerId = sessionStorage.getItem('mentix_tab_player_id');
      if (!tabPlayerId) {
        tabPlayerId = 'p_' + Math.random().toString(36).substr(2, 9);
        sessionStorage.setItem('mentix_tab_player_id', tabPlayerId);
      }
    } catch (e) {
      tabPlayerId = this.localPlayer?.id || ('p_' + Math.random().toString(36).substr(2, 9));
    }

    const baseAv = window.AvatarEngine ? window.AvatarEngine.getSavedAvatar() : null;
    const mappedAnimal = (window.AvatarEngine && window.AvatarEngine.emojiToAnimalMap && window.AvatarEngine.emojiToAnimalMap[avatar]) || baseAv?.animal || 'fox';
    const savedAv = baseAv ? { ...baseAv, animal: mappedAnimal, alias: nickname.trim() } : null;

    const safeStudentId = (rosterStudentId === '__manual__' || !rosterStudentId) ? null : rosterStudentId;
    const safeEmail = (email && email.trim()) ? email.trim() : `${(nickname || 'alumno').toLowerCase().replace(/[^a-z0-9]/g, '') || 'alumno'}@mentix.player`;

    this.localPlayer = {
      id: safeStudentId || tabPlayerId,
      rosterStudentId: safeStudentId,
      nickname: nickname.trim(),
      email: safeEmail,
      avatar: avatar,
      avatarConfig: savedAv,
      isReady: false,
      status: 'customizing',
      xp: savedAv?.xp || 60,
      level: savedAv?.level || 1,
      title: savedAv?.title || 'Novato Curioso',
      score: 0,
      streak: 0,
      maxStreak: 0,
      answersCount: 0,
      correctCount: 0,
      answers: [],
      connected: true
    };
    if (savedAv) {
      try { sessionStorage.setItem('mentix_player_avatar_tab', JSON.stringify(savedAv)); } catch (e) {}
    }

    // Recuperar datos completos de la sala creada por el profesor (gameMode, challenge, etc.)
    let roomData = initialRoomData || null;
    if (!roomData) {
      try {
        const stored = localStorage.getItem(`te_reto_room_${cleanPin}`) || localStorage.getItem(`mentix_room_${cleanPin}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.status !== 'closed') { roomData = parsed; }
        }
      } catch (e) {
        console.warn('Error al leer sala de storage:', e);
      }
    }

    if (roomData) {
      const existingPlayers = Array.isArray(roomData.players) ? roomData.players : [];
      this.currentRoom = {
        ...roomData,
        pin: cleanPin,
        status: roomData.status || 'lobby',
        gameMode: roomData.gameMode || 'clasico',
        roomType: roomData.roomType || 'presented',
        challenge: roomData.challenge || null,
        modeConfig: roomData.modeConfig || {},
        rosterMode: roomData.rosterMode || 'open',
        rosterGroupName: roomData.rosterGroupName || '',
        players: [
          ...existingPlayers.filter(p => p.id !== this.localPlayer.id && p.nickname.toLowerCase() !== this.localPlayer.nickname.toLowerCase()),
          this.localPlayer
        ]
      };
      if (window.supabaseService && typeof window.supabaseService.joinMultiplayerParticipant === 'function') {
        const uid = this.localPlayer?.email || this.localPlayer?.id || this.localPlayer?.nickname;
        (async () => {
          let sid = this.currentRoom._mpSessionId;
          if (!sid && window.supabaseService.client) {
            const { data } = await window.supabaseService.client
              .from('multiplayer_game_sessions')
              .select('id')
              .eq('room_code', String(cleanPin))
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            sid = data?.id || null;
            if (sid) this.currentRoom._mpSessionId = sid;
          }
          if (sid) {
            await window.supabaseService.joinMultiplayerParticipant(sid, uid);
            await window.supabaseService.updateMultiplayerSession(sid, {
              current_players: this.currentRoom.players.length
            });
          }
        })();
      }
    } else {
      this.currentRoom = {
        pin: cleanPin,
        status: 'lobby',
        gameMode: 'clasico',
        roomType: 'presented',
        challenge: null,
        modeConfig: {},
        rosterMode: 'open',
        players: [this.localPlayer]
      };
    }

    // Conectar MQTT Cloud y WebRTC P2P del jugador a la sala del host
    try {
      this.initMqtt(cleanPin, false);
      this.initPlayerPeer(cleanPin);
    } catch(e) {}

    // Notificar al host y a la sala (se enviará inmediatamente o mediante la cola MQTT si está conectando)
    this.broadcast({
      type: 'PLAYER_JOIN',
      pin: cleanPin,
      player: this.localPlayer
    });

    return this.localPlayer;
  }

  // Agregar bots autónomos para simulación de sala
  addBotPlayers(count = 4) {
    if (!this.isHost || !this.currentRoom) return [];
    const botNames = [
      { name: 'Sofía 🚀', avatar: '👩‍🚀' },
      { name: 'Leo Gamer 🎮', avatar: '🕹️' },
      { name: 'Elena M. 🦄', avatar: '✨' },
      { name: 'Lucas Pro ⚡', avatar: '⚡' },
      { name: 'Camila 🌺', avatar: '🌸' },
      { name: 'David Byte 💻', avatar: '🤖' }
    ];

    const added = [];
    for (let i = 0; i < count; i++) {
      const botProfile = botNames[i % botNames.length];
      const botId = 'bot_' + Math.random().toString(36).substr(2, 7);
      
      // Evitar nombres repetidos
      const uniqueName = this.currentRoom.players.some(p => p.nickname === botProfile.name) 
        ? `${botProfile.name} ${i + 1}` 
        : botProfile.name;

      const presetKeys = ['gamer', 'cyberpunk', 'scientist', 'explorer', 'hacker', 'ai', 'athletic', 'creative'];
      const chosenPresetKey = presetKeys[i % presetKeys.length];
      const botAvatarConfig = window.AvatarEngine?.presets?.[chosenPresetKey]?.config 
        ? { ...window.AvatarEngine.presets[chosenPresetKey].config, alias: uniqueName }
        : null;

      const bot = {
        id: botId,
        nickname: uniqueName,
        avatar: botProfile.avatar,
        avatarConfig: botAvatarConfig,
        isReady: true,
        status: 'ready',
        xp: 120 + (i * 40),
        level: 2,
        title: botAvatarConfig?.title || 'Gamer Pro',
        score: 0,
        streak: 0,
        maxStreak: 0,
        answersCount: 0,
        correctCount: 0,
        answers: [],
        connected: true,
        isBot: true
      };

      this.currentRoom.players.push(bot);
      added.push(bot);
    }

    this.syncRoomState();
    return added;
  }

  // Sincronizar estado completo de la sala
  syncRoomState() {
    if (!this.isHost || !this.currentRoom) return;

    // Actualizar asistencias en el roster si existe
    if (this.currentRoom.roster && this.currentRoom.roster.length > 0) {
      this.currentRoom.roster.forEach(st => {
        const isPresent = this.currentRoom.players.some(p => 
          (p.rosterStudentId && p.rosterStudentId === st.id) ||
          (p.email && st.email && p.email.toLowerCase() === st.email.toLowerCase()) ||
          (p.nickname && st.name && p.nickname.toLowerCase() === st.name.toLowerCase())
        );
        st.joined = isPresent;
      });
    }

    localStorage.setItem(`te_reto_room_${this.currentRoom.pin}`, JSON.stringify(this.currentRoom));
    localStorage.setItem(`mentix_room_${this.currentRoom.pin}`, JSON.stringify(this.currentRoom));
    try {
      this.publishMqtt(`mentix/rooms/${this.currentRoom.pin}/host_state`, {
        type: 'HOST_ROOM_STATE',
        pin: this.currentRoom.pin,
        room: this.currentRoom,
        timestamp: Date.now()
      }, { retain: true });
    } catch(e) {}
    this.broadcast({
      type: 'HOST_ROOM_STATE',
      pin: this.currentRoom.pin,
      room: this.currentRoom
    });
  }

  // Simulación de bots avanzando a su propio ritmo en Sala Normal (examen individual)
  simulateSelfPacedBots(questions = []) {
    this.clearBotTimeouts();
    if (!this.isHost || !this.currentRoom || !Array.isArray(questions) || questions.length === 0) return;

    const bots = this.currentRoom.players.filter(p => p.isBot);
    bots.forEach((bot, botIdx) => {
      let cumulativeDelay = 1500 + (botIdx * 650);

      // Generar orden aleatorio de preguntas exclusivo para cada bot
      const botOrder = Array.from({ length: questions.length }, (_, i) => i);
      for (let i = botOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [botOrder[i], botOrder[j]] = [botOrder[j], botOrder[i]];
      }

      botOrder.forEach((qIdx, step) => {
        const question = questions[qIdx];
        const stepDelay = 2400 + Math.random() * 3800;
        cumulativeDelay += stepDelay;
        const timeout = setTimeout(() => {
          if (!this.currentRoom || this.currentRoom.status === 'podium') return;
          const isCorrect = Math.random() < 0.75;
          let answerIndex;
          if (question.type === 'poll') {
            answerIndex = Math.floor(Math.random() * (question.options?.length || 4));
          } else if (question.type === 'open') {
            const sampleThoughts = [
              'Es un concepto clave para la innovación y el trabajo en equipo',
              'Considero que la práctica constante es lo que marca la diferencia',
              'Totalmente de acuerdo con el enfoque presentado',
              'Me parece un gran punto para analizar a fondo'
            ];
            answerIndex = sampleThoughts[Math.floor(Math.random() * sampleThoughts.length)];
          } else if (question.type === 'text') {
            answerIndex = isCorrect
              ? (question.correctAnswer || (question.acceptedAnswers && question.acceptedAnswers[0]) || 'Respuesta')
              : 'Respuesta aproximada';
          } else if (Array.isArray(question.correctAnswer)) {
            if (isCorrect) {
              answerIndex = [...question.correctAnswer];
            } else {
              const wrongOptions = (question.options || []).map((_, i) => i).filter(i => !question.correctAnswer.includes(i));
              answerIndex = [question.correctAnswer[0], ...(wrongOptions.length ? [wrongOptions[Math.floor(Math.random() * wrongOptions.length)]] : [])];
            }
          } else {
            if (isCorrect) {
              answerIndex = question.correctAnswer;
            } else {
              const wrongOptions = (question.options || []).map((_, i) => i).filter(i => i !== question.correctAnswer);
              answerIndex = wrongOptions[Math.floor(Math.random() * wrongOptions.length)] || 0;
            }
          }
          const timeTaken = Number((stepDelay / 1000).toFixed(1));
          this.processAnswer(bot.id, answerIndex, timeTaken, question, qIdx);
          const isFinalStep = step >= botOrder.length - 1;
          if (isFinalStep) {
            bot.completedExam = true;
          }
          this.emit('PLAYER_ANSWER', {
            pin: this.currentRoom.pin,
            playerId: bot.id,
            questionIndex: qIdx,
            displayStep: step,
            answerIndex: answerIndex,
            timeTaken: timeTaken,
            completedExam: isFinalStep,
            isBot: true
          });
        }, cumulativeDelay);
        this.botIntervals.push(timeout);
      });
    });
  }

  // Simulación de respuestas de bots en cada pregunta
  simulateBotAnswers(question) {
    this.clearBotTimeouts();
    if (!this.isHost || !this.currentRoom) return;

    const bots = this.currentRoom.players.filter(p => p.isBot);
    const isUntimed = question.timeLimit === 0 || question.timeLimit === null || (question.timeLimit === undefined && this.currentRoom?.challenge?.timePerQuestion === 0);
    bots.forEach(bot => {
      // Simular delay humano entre 1.5s y el 70% del tiempo de la pregunta (o 6s si es sin límite)
      const maxDelay = isUntimed ? 6000 : Math.min((question.timeLimit || 20) * 800, 10000);
      const delay = 1200 + Math.random() * (Math.max(1500, maxDelay) - 1200);

      const timeout = setTimeout(() => {
        if (!this.currentRoom || this.currentRoom.status !== 'question') return;

        // Probabilidad de acierto entre 65% y 85%
        const isCorrect = Math.random() < 0.75;
        let answerIndex;
        if (question.type === 'poll') {
          answerIndex = Math.floor(Math.random() * (question.options?.length || 4));
        } else if (question.type === 'open') {
          const sampleThoughts = [
            'Es un concepto clave para la innovación y el trabajo en equipo',
            'Considero que la práctica constante es lo que marca la diferencia',
            'Totalmente de acuerdo con el enfoque presentado',
            'Me parece un gran punto para analizar a fondo',
            'Aporta una perspectiva muy enriquecedora para todos'
          ];
          answerIndex = sampleThoughts[Math.floor(Math.random() * sampleThoughts.length)];
        } else if (question.type === 'text') {
          answerIndex = isCorrect 
            ? (question.correctAnswer || (question.acceptedAnswers && question.acceptedAnswers[0]) || 'Respuesta') 
            : 'Respuesta aproximada';
        } else if (Array.isArray(question.correctAnswer)) {
          if (isCorrect) {
            answerIndex = [...question.correctAnswer];
          } else {
            const wrongOptions = (question.options || []).map((_, i) => i).filter(i => !question.correctAnswer.includes(i));
            answerIndex = [question.correctAnswer[0], ...(wrongOptions.length ? [wrongOptions[Math.floor(Math.random() * wrongOptions.length)]] : [])];
          }
        } else {
          if (isCorrect) {
            answerIndex = question.correctAnswer;
          } else {
            const wrongOptions = (question.options || []).map((_, i) => i).filter(i => i !== question.correctAnswer);
            answerIndex = wrongOptions[Math.floor(Math.random() * wrongOptions.length)] || 0;
          }
        }

        const timeTaken = (delay / 1000);
        this.processAnswer(bot.id, answerIndex, timeTaken, question);
        this.emit('PLAYER_ANSWER', {
          pin: this.currentRoom.pin,
          playerId: bot.id,
          answerIndex: answerIndex,
          timeTaken: timeTaken,
          isBot: true
        });
      }, delay);

      this.botIntervals.push(timeout);
    });
  }

  clearBotTimeouts() {
    this.botIntervals.forEach(t => clearTimeout(t));
    this.botIntervals = [];
  }

  // Procesar respuesta y calcular puntaje con combos
  processAnswer(playerId, answerIndex, timeTaken, question, explicitQIndex = null) {
    const room = this.currentRoom || window.GameView?.room;
    if (!room || !question) return null;
    const player = room.players?.find(p => p.id === playerId);
    if (!player) return null;

    const qIndex = explicitQIndex !== null && explicitQIndex !== undefined
      ? explicitQIndex
      : ((window.GameView && typeof window.GameView.currentQuestionIndex === 'number') ? window.GameView.currentQuestionIndex : (room.currentQuestionIndex || 0));

    const isSelfPacedRoom = room.roomType === 'normal' && playerId !== 'solo_player';

    // Evitar doble respuesta para la misma pregunta
    if (isSelfPacedRoom) {
      if (!room.questionResponses) room.questionResponses = {};
      if (!room.questionResponses[qIndex]) room.questionResponses[qIndex] = {};
      if (room.questionResponses[qIndex][playerId] !== undefined) {
        return null;
      }
    } else {
      if (room.responses && room.responses[playerId] !== undefined) {
        return null;
      }
    }

    let isCorrect = false;
    if (answerIndex === -1 || answerIndex === null || answerIndex === undefined) {
      isCorrect = false;
    } else if (question.type === 'poll' || question.type === 'open') {
      isCorrect = true;
    } else if (question.type === 'text') {
      const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
      const userText = norm(String(answerIndex));
      const accepted = (question.acceptedAnswers && question.acceptedAnswers.length > 0) 
        ? question.acceptedAnswers 
        : [question.correctAnswer];
      isCorrect = accepted.some(a => norm(String(a)) === userText);
    } else if (Array.isArray(question.correctAnswer)) {
      // ✅ Varias respuestas: hay que marcar TODAS las correctas y ninguna incorrecta
      const picked = Array.isArray(answerIndex) ? answerIndex : [answerIndex];
      const pickedSet = new Set(picked);
      isCorrect = pickedSet.size === question.correctAnswer.length &&
        question.correctAnswer.every(i => pickedSet.has(i));
    } else {
      isCorrect = answerIndex === question.correctAnswer;
    }
    const isUntimed = question.timeLimit === 0 || question.timeLimit === null || (question.timeLimit === undefined && room.challenge?.timePerQuestion === 0);
    const maxTime = isUntimed ? 0 : (question.timeLimit || room.challenge?.timePerQuestion || 20);
    const basePoints = (question.points !== undefined && question.points !== null) ? question.points : 1000;

    let pointsEarned = 0;
    let comboMultiplier = 1;

    if (isCorrect) {
      player.streak = (player.streak || 0) + 1;
      player.correctCount = (player.correctCount || 0) + 1;
      if (player.streak > (player.maxStreak || 0)) {
        player.maxStreak = player.streak;
      }

      // Sistema de combos especificado en requerimientos:
      // x2 (2-3 racha), x3 (4-5 racha), x5 (6-9 racha), x10 (10+ racha)
      if (player.streak >= 10) comboMultiplier = 10;
      else if (player.streak >= 6) comboMultiplier = 5;
      else if (player.streak >= 4) comboMultiplier = 3;
      else if (player.streak >= 2) comboMultiplier = 2;

      // Puntos proporcionales a la velocidad (o completos si es sin tiempo)
      if (isUntimed) {
        pointsEarned = Math.round(basePoints * comboMultiplier);
      } else {
        const timeRemaining = Math.max(0, maxTime - timeTaken);
        const speedBonus = 0.5 + 0.5 * (timeRemaining / maxTime);
        pointsEarned = Math.round(basePoints * speedBonus * comboMultiplier);
      }
      player.score = (player.score || 0) + pointsEarned;
    } else {
      player.streak = 0; // Se resetea el combo
    }

    player.answersCount = (player.answersCount || 0) + 1;
    player.currentQuestionIndex = qIndex + 1;
    const totalQuestions = room.challenge?.questions?.length || 0;
    if (totalQuestions > 0 && player.answersCount >= totalQuestions) {
      player.completedExam = true;
    }

    if (!player.answers) player.answers = [];
    player.answers.push({
      questionId: question.id,
      questionIndex: qIndex,
      answerIndex: answerIndex,
      isCorrect: isCorrect,
      pointsEarned: pointsEarned,
      timeTaken: timeTaken,
      comboMultiplier: comboMultiplier
    });

    const respRecord = {
      answerIndex,
      questionIndex: qIndex,
      isCorrect,
      pointsEarned,
      timeTaken,
      comboMultiplier
    };

    if (!room.responses) room.responses = {};
    room.responses[playerId] = respRecord;
    if (isSelfPacedRoom) {
      room.questionResponses[qIndex][playerId] = respRecord;
    }

    if (this.isHost && this.currentRoom) {
      this.syncRoomState();
    }

    return {
      playerId,
      questionIndex: qIndex,
      isCorrect,
      pointsEarned,
      newScore: player.score,
      streak: player.streak,
      comboMultiplier,
      timeTaken
    };
  }

  // Generador de código QR auténtico, 100% escaneable desde celulares (cámara iOS / Android)
  generateQRCodeHTML(url, size = 180) {
    const boxId = 'qr-box-' + Math.random().toString(36).substr(2, 9);
    const encoded = encodeURIComponent(url);
    // API de respaldo inmediata con código QR estándar y zona segura blanca
    const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}&margin=2&color=0b0f19&bgcolor=ffffff`;

    // Renderizado local instantáneo vía QRCode.js si está cargado
    setTimeout(() => {
      const container = document.getElementById(boxId);
      if (!container) return;
      if (typeof window.QRCode === 'function') {
        try {
          container.innerHTML = '';
          new window.QRCode(container, {
            text: url,
            width: size - 12,
            height: size - 12,
            colorDark: '#0b0f19',
            colorLight: '#ffffff',
            correctLevel: window.QRCode.CorrectLevel.M
          });
          const el = container.querySelector('canvas, img');
          if (el) {
            el.style.display = 'block';
            el.style.margin = '0 auto';
            el.style.borderRadius = '6px';
            el.style.maxWidth = '100%';
            el.style.height = 'auto';
          }
        } catch (e) {
          console.warn('Fallback a imagen QR de servidor:', e);
        }
      }
    }, 40);

    return `
      <div id="${boxId}" style="width: ${size}px; height: ${size}px; background: #ffffff; padding: 6px; border-radius: 14px; box-shadow: 0 4px 18px rgba(0,0,0,0.12), 0 0 10px rgba(0, 245, 212, 0.25); display: flex; align-items: center; justify-content: center; overflow: hidden; margin: 0 auto; border: 2px solid rgba(0, 245, 212, 0.4);">
        <img src="${qrImgUrl}" alt="Código QR de la sala" width="${size}" height="${size}" style="display: block; width: 100%; height: 100%; object-fit: contain; border-radius: 8px;" />
      </div>
    `;
  }

  generateQRCodeSVG(text) {
    return this.generateQRCodeHTML(text);
  }

  /**
   * 🗑️ Maneja la eliminación remota de un proyecto recibida por MQTT/Storage.
   * Purga el proyecto del estado local y redirecciona si el usuario lo tenía abierto.
   * @param {string} projectId
   */
  _handleRemoteProjectDeleted(projectId) {
    if (!projectId) return;
    const pidStr = String(projectId);

    // Registrar como eliminado localmente
    try {
      const del = JSON.parse(localStorage.getItem('te_reto_deleted_ids') || '[]');
      if (!del.includes(pidStr)) { del.push(pidStr); localStorage.setItem('te_reto_deleted_ids', JSON.stringify(del)); }
    } catch (e) {}

    // Eliminar del estado en memoria
    let changed = false;
    if (window.appState) {
      const before = (window.appState.challenges || []).length;
      window.appState.challenges = (window.appState.challenges || []).filter(c => c && String(c.id) !== pidStr);
      if (window.appState.projects) {
        window.appState.projects = (window.appState.projects || []).filter(c => c && String(c.id) !== pidStr);
      }
      if (window.appState.challenges.length !== before) {
        changed = true;
        try { if (typeof saveGlobalState === 'function') saveGlobalState(window.appState); } catch (e) {}
      }
    }

    // Limpiar localStorage local
    try {
      const activeLanding = JSON.parse(localStorage.getItem('mentix_active_landing_project') || 'null');
      if (activeLanding && String(activeLanding.id) === pidStr) { localStorage.removeItem('mentix_active_landing_project'); }
    } catch (e) {}

    // Si el usuario está viendo ese proyecto en landing o hub → redirigir
    let wasViewing = false;
    if (window.ProjectsView && window.ProjectsView.selectedProjectId === pidStr) {
      wasViewing = true;
      window.ProjectsView.selectedProjectId = null;
      window.ProjectsView.viewMode = 'grid';
    }
    if (window.ProjectHub && document.getElementById('phub-overlay')) {
      // Si el hub abierto es el proyecto eliminado, cerrarlo
      if (window.ProjectHub.currentProjectId === pidStr) {
        wasViewing = true;
        window.ProjectHub.close();
      }
    }

    if (wasViewing || changed) {
      if (wasViewing) {
        setTimeout(() => {
          alert('⚠️ Este proyecto ha sido eliminado por el administrador.');
          if (window.appRouter) window.appRouter.navigate('projects');
        }, 100);
      } else {
        // Solo refrescar la vista sin alertar
        if (window.appRouter) {
          const v = window.appRouter.currentView;
          if (v === 'home' && window.HomeView) window.HomeView.render();
          else if (v === 'projects' && window.ProjectsView) window.ProjectsView.render();
          else if (v === 'profile' && window.ProfileView) window.ProfileView.render();
        }
      }
    }
  }
}

window.realtimeEngine = new RealtimeEngine();

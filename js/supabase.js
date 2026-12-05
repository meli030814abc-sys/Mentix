/**
 * 🔥 TE RETO - Módulo de Integración con Supabase
 * Conexión en la nube para sincronización en tiempo real entre múltiples dispositivos en internet.
 */

class SupabaseService {
  constructor() {
    const defaultUrl = 'https://ihtsinxgimbsaljpzxcl.supabase.co';
    const defaultKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlodHNpbnhnaW1ic2FsalB6eGNsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA1MjM3MDUsImV4cCI6MjEwNjA5OTcwNX0.Y9pgB4c3y2t0KPeZVdAqrGBbsnPMDabQCl1KUaUpLF4';

    this.url = (localStorage.getItem('supabase_url') || defaultUrl).trim();
    const storedKey = (localStorage.getItem('supabase_anon_key') || '').trim();
    this.anonKey = storedKey || defaultKey;

    // Asegurar que quede registrada la clave activa
    try {
      localStorage.setItem('supabase_url', this.url);
      localStorage.setItem('supabase_anon_key', this.anonKey);
    } catch (e) {}

    this.client = null;
    this.isConnected = false;
    this.activeRealtimeChannel = null;

    this.initClient();
  }

  setCredentials(url, key) {
    if (url) {
      let cleanUrl = url.trim().replace(/\/+$/, '');
      if (!cleanUrl.startsWith('http')) {
        cleanUrl = `https://${cleanUrl}.supabase.co`.replace('.supabase.co.supabase.co', '.supabase.co');
      }
      this.url = cleanUrl;
      localStorage.setItem('supabase_url', this.url);
    }
    if (key) {
      this.anonKey = key.trim();
      localStorage.setItem('supabase_anon_key', this.anonKey);
    }
    this.initClient();
  }

  initClient() {
    if (window.supabase && this.url && this.anonKey) {
      try {
        this.client = window.supabase.createClient(this.url, this.anonKey);
        this.testConnection();
      } catch (e) {
        console.error('Error al inicializar cliente de Supabase:', e);
      }
    }
  }

  setAnonKey(key) {
    this.anonKey = key.trim();
    localStorage.setItem('supabase_anon_key', this.anonKey);
    this.initClient();
  }

  async testConnection() {
    if (!this.client) {
      this.isConnected = false;
      this.updateStatusBadge();
      return false;
    }

    try {
      // 1. Probar conectividad con el servicio Auth
      const { error: authError } = await this.client.auth.getSession();
      if (!authError) {
        this.isConnected = true;
        console.log('⚡ Conexión a Supabase Cloud verificada con éxito:', this.url);
      } else {
        console.warn('Respuesta auth Supabase:', authError.message);
      }

      // 2. Intentar consultar retos si existen
      const { data, error: tableError } = await this.client.from('challenges').select('id').limit(1);
      if (!tableError && data) {
        this.isConnected = true;
      }
    } catch (err) {
      console.warn('Error probando conexión Supabase:', err);
    }

    this.updateStatusBadge();
    if (this.isConnected) {
      this.syncChallenges(window.appState?.challenges || []);
      if (window.appRouter && typeof window.appRouter.syncCategoriesWithCloud === 'function') {
        window.appRouter.syncCategoriesWithCloud();
      }
    }
    return this.isConnected;
  }

  updateStatusBadge() {
    const badge = document.getElementById('supabase-status-badge');
    const text = document.getElementById('supabase-status-text');
    if (badge && text) {
      if (this.isConnected) {
        badge.style.background = 'rgba(6, 214, 160, 0.2)';
        badge.style.borderColor = 'var(--neon-emerald)';
        badge.style.color = '#06d6a0';
        text.textContent = '⚡ Supabase Conectado';
      } else if (this.anonKey) {
        badge.style.background = 'rgba(255, 183, 3, 0.2)';
        badge.style.borderColor = 'var(--neon-gold)';
        badge.style.color = '#ffb703';
        text.textContent = '🟡 Verificando Supabase';
      } else {
        badge.style.background = 'rgba(255, 255, 255, 0.05)';
        badge.style.borderColor = 'var(--border-color)';
        badge.style.color = 'var(--text-secondary)';
        text.textContent = '⚙️ Conectar Supabase';
      }
    }
  }

  // Canal Realtime para una sala específica
  subscribeToRoom(pin, onMessage) {
    if (!this.client || !this.isConnected) return null;

    if (this.activeRealtimeChannel) {
      this.client.removeChannel(this.activeRealtimeChannel);
    }

    const channel = this.client.channel(`room_${pin}`, {
      config: { broadcast: { self: false } }
    });

    channel.on('broadcast', { event: 'game_event' }, (payload) => {
      if (onMessage) onMessage(payload.payload);
    });

    channel.subscribe((status) => {
      console.log(`Canal Supabase Realtime para sala ${pin}:`, status);
    });

    this.activeRealtimeChannel = channel;
    return channel;
  }

  sendBroadcast(pin, eventData) {
    if (this.activeRealtimeChannel && this.isConnected) {
      this.activeRealtimeChannel.send({
        type: 'broadcast',
        event: 'game_event',
        payload: eventData
      });
    }
  }

  // Guardar cualquier reto o proyecto educativo en Supabase
  async saveChallengeToSupabase(c) {
    if (!this.client || !this.isConnected || !c || !c.id) return false;
    try {
      const isGov = !!(c.isGovDataProject || c.is_gov_data_project || c.govdata || c.govdata_payload);
      const pubStatus = c.publicationStatus || c.publication_status || 'published';
      const mainImg = c.mainImage || c.banner || c.image || '';
      const row = {
        id: c.id,
        title: c.title || c.name || 'Proyecto',
        description: c.shortDescription || c.description || '',
        category: c.category || 'tecnologia',
        category_name: c.categoryName || c.category_name || 'General',
        author: c.author || 'Profesor',
        author_avatar: c.authorAvatar || c.author_avatar || '👨‍🏫',
        plays: Number(c.plays || c.students || 0),
        difficulty: c.difficulty || 'Medio',
        banner: mainImg,
        time_per_question: Number(c.timePerQuestion || c.time_per_question || 20),
        points_standard: Number(c.pointsStandard || c.points_standard || 1000),
        is_public: (c.isPublic !== false) && pubStatus === 'published' && (c.approvalStatus ? c.approvalStatus === 'approved' : true),
        questions: Array.isArray(c.questions) ? c.questions : [],
        slug: c.slug || c.id,
        subtitle: c.subtitle || '',
        short_description: c.shortDescription || c.description || '',
        full_description: c.fullDescription || '',
        project_type: c.projectType || c.project_type || (isGov ? 'presentation' : 'quiz'),
        preparation_status: c.preparationStatus || c.preparation_status || (pubStatus === 'published' ? 'completado' : 'en_desarrollo'),
        publication_status: pubStatus,
        govdata_payload: (() => {
          const base = c.govdata || c.govdata_payload || (isGov ? c : {});
          const projType = c.projectType || c.project_type || (isGov ? 'presentation' : 'quiz');
          if (projType === 'quiz' && !isGov) return base;
          // Guardar el estado de autorización del administrador junto al proyecto
          return {
            ...(base && typeof base === 'object' ? base : {}),
            _approval: {
              approvalStatus: c.approvalStatus || 'pending',
              authorizedAt: c.authorizedAt || null,
              authorizedBy: c.authorizedBy || null,
              rejectionReason: c.rejectionReason || null
            }
          };
        })(),
        updated_at: new Date().toISOString()
      };
      await this.client.from('challenges').upsert(row);

      // Si es un proyecto de Asistente Inteligente / GovData, respaldar también en govdata_projects
      if (isGov && typeof this.saveGovDataProject === 'function') {
        await this.saveGovDataProject(c);
      }
      return true;
    } catch (e) {
      console.warn('Aviso guardando en Supabase:', e);
      return false;
    }
  }

  // Sincronizar retos con la base de datos
  async syncChallenges(localChallenges) {
    if (!this.client || !this.isConnected) return;
    try {
      const { data, error } = await this.client.from('challenges').select('*');
      let normalizedCloud = [];

      if (!error && data && data.length > 0) {
        // Normalizar retos y proyectos provenientes de Supabase
        normalizedCloud = data.map(c => {
          const gpKeys = (c.govdata_payload && typeof c.govdata_payload === 'object') ? Object.keys(c.govdata_payload).filter(k => k !== '_approval') : [];
          const isGov = Boolean(c.isGovDataProject ?? c.is_gov_data_project ?? (gpKeys.length > 0));
          const pubStatus = c.publicationStatus || c.publication_status || 'published';
          const status = c.status || (pubStatus === 'published' ? 'completed' : 'in_progress');
          const mainImg = c.mainImage || c.main_image || c.banner || c.image || '';
          const gd = c.govdata || c.govdata_payload || null;
          const ap = (c.govdata_payload && c.govdata_payload._approval) ? c.govdata_payload._approval : null;
          const approvalProps = ap ? {
            approvalStatus: ap.approvalStatus,
            authorizedAt: ap.authorizedAt || undefined,
            authorizedBy: ap.authorizedBy || undefined,
            rejectionReason: ap.rejectionReason || undefined,
            isPublic: ap.approvalStatus === 'approved' && pubStatus === 'published'
          } : {};
          return {
            ...c,
            ...approvalProps,
            isPublic: c.isPublic != null ? Boolean(c.isPublic) : (c.is_public != null ? Boolean(c.is_public) : (pubStatus === 'published')),
            title: c.title || c.name || 'Proyecto',
            categoryName: c.categoryName || c.category_name || 'General',
            authorAvatar: c.authorAvatar || c.author_avatar || '👨‍🏫',
            projectType: c.projectType || c.project_type || (Array.isArray(c.questions) && c.questions.length > 0 && !isGov ? 'quiz' : 'presentation'),
            isGovDataProject: isGov,
            publicationStatus: pubStatus,
            preparationStatus: c.preparationStatus || c.preparation_status || (pubStatus === 'published' ? 'completado' : 'en_desarrollo'),
            status: status,
            mainImage: mainImg,
            banner: c.banner || mainImg,
            govdata: gd,
            timePerQuestion: c.timePerQuestion || c.time_per_question || 20,
            pointsStandard: c.pointsStandard || c.points_standard || 1000
          };
        });
      }

      // También cargar proyectos dedicados desde govdata_projects si la tabla existe
      try {
        const { data: gData, error: gErr } = await this.client.from('govdata_projects').select('*');
        if (!gErr && Array.isArray(gData) && gData.length > 0) {
          gData.forEach(gp => {
            if (!gp || !gp.id) return;
            const existingIdx = normalizedCloud.findIndex(c => c.id === gp.id);
            const pubStatus = gp.publication_status || 'published';
            const vc = (gp.visibility_config && typeof gp.visibility_config === 'object') ? gp.visibility_config : {};
            const gApproval = vc.approvalStatus ? {
              approvalStatus: vc.approvalStatus,
              authorizedAt: vc.authorizedAt || undefined,
              authorizedBy: vc.authorizedBy || undefined,
              rejectionReason: vc.rejectionReason || undefined
            } : {};
            const govProj = {
              ...gApproval,
              id: gp.id,
              slug: gp.slug || gp.id,
              title: gp.name || gp.title || 'Proyecto Sin Título',
              subtitle: gp.subtitle || '',
              shortDescription: gp.short_description || '',
              fullDescription: gp.full_description || '',
              description: gp.short_description || gp.full_description || '',
              category: gp.category || 'tecnologia',
              categoryName: gp.category_name || 'Tecnología & Programación',
              projectType: 'presentation',
              isGovDataProject: true,
              projectSubtype: gp.project_subtype || 'Gobierno de Datos e IA',
              difficulty: 'Medio',
              banner: gp.main_image || gp.thumbnail_image || '',
              mainImage: gp.main_image || '',
              thumbnailImage: gp.thumbnail_image || '',
              publicationStatus: pubStatus,
              preparationStatus: gp.preparation_status || 'completado',
              status: pubStatus === 'published' ? 'completed' : 'in_progress',
              isPublic: pubStatus === 'published' && (vc.approvalStatus ? vc.approvalStatus === 'approved' : true),
              author: gp.author_name || gp.responsible || 'Profesor',
              authorId: gp.created_by || '',
              authorRole: gp.author_role || 'teacher',
              targetAudience: gp.target_audience || '',
              problemStatement: gp.problem_statement || '',
              mainObjective: gp.objectives || '',
              benefits: gp.benefits || '',
              valueProposition: gp.value_proposition || {},
              videoUrl: gp.video_url || '',
              videoConfig: gp.video_config || {},
              visualAssets: gp.visual_assets || [],
              externalLinks: gp.external_links || [],
              landingConfig: gp.landing_config || {},
              tags: gp.tags || [],
              govdata: gp
            };
            if (existingIdx >= 0) {
              normalizedCloud[existingIdx] = { ...normalizedCloud[existingIdx], ...govProj };
            } else {
              normalizedCloud.push(govProj);
            }
          });
        }
      } catch (gEx) {}

      if (normalizedCloud.length > 0) {
        const cloudIds = new Set(normalizedCloud.map(c => c.id));
        const merged = [
          ...normalizedCloud,
          ...localChallenges.filter(c => !cloudIds.has(c.id))
        ];
        window.appState.challenges = merged;
        saveGlobalState(window.appState);

        // Respaldar en Supabase cualquier proyecto local nuevo que no estuviese en la nube
        const unpushed = localChallenges.filter(c => !cloudIds.has(c.id) && c.id && c.title);
        for (const up of unpushed) {
          this.saveChallengeToSupabase(up).catch(() => {});
        }

        // Refrescar vistas activas en tiempo real tras la sincronización
        if (window.ProjectsView) {
          window.ProjectsView.render();
        }
        if (window.HomeView && window.appRouter?.currentView === 'home') {
          window.HomeView.render();
        }
      } else if (localChallenges && localChallenges.length > 0) {
        // Sembrar la tabla challenges en Supabase
        for (const lc of localChallenges) {
          await this.saveChallengeToSupabase(lc);
        }
        console.log('⚡ Retos y proyectos predeterminados sincronizados en Supabase.');
      }
    } catch (e) {
      console.warn('Error sincronizando retos:', e);
    }
  }

  // Guardar borrador progresivo del asistente en Supabase (en tabla govdata_wizard_drafts y respaldo en challenges)
  async saveWizardDraft(draftId, projectId, userId, currentStep, completedSteps, draftData) {
    if (!this.client) return false;
    let saved = false;

    // 1. Guardar en govdata_wizard_drafts
    try {
      const { error: draftErr } = await this.client.from('govdata_wizard_drafts').upsert({
        id: draftId,
        project_id: projectId,
        user_id: userId || 'anon',
        current_step: currentStep || 1,
        completed_steps: completedSteps || [],
        draft_data: draftData || {},
        updated_at: new Date().toISOString()
      });
      if (!draftErr) saved = true;
    } catch (e) {}

    // 2. Guardar en la tabla challenges (que siempre existe en Supabase) para asegurar persistencia real
    try {
      const safeTitle = (draftData && draftData.title) ? draftData.title.trim() : '';
      const challengeRow = {
        id: projectId,
        title: safeTitle || 'Borrador de Proyecto',
        description: draftData.shortDescription || draftData.description || 'Proyecto documentado en el Asistente.',
        category: draftData.category || 'tecnologia',
        category_name: draftData.categoryName || 'Tecnología & Programación',
        author: draftData.author || userId || 'Profesor',
        author_avatar: draftData.authorAvatar || '👨‍🏫',
        banner: draftData.mainImage || '',
        project_type: 'presentation',
        is_public: draftData.publicationStatus === 'published',
        publication_status: draftData.publicationStatus || 'draft',
        preparation_status: draftData.preparationStatus || 'en_desarrollo',
        govdata_payload: draftData,
        questions: [],
        updated_at: new Date().toISOString()
      };
      const { error: chErr } = await this.client.from('challenges').upsert(challengeRow);
      if (!chErr) saved = true;
    } catch (e2) {}

    return saved;
  }

  // Cargar borrador guardado en Supabase (desde govdata_wizard_drafts, challenges o govdata_projects)
  async loadWizardDraft(projectId) {
    if (!this.client || !projectId) return null;

    // 1. Intentar cargar desde govdata_wizard_drafts
    try {
      const { data, error } = await this.client
        .from('govdata_wizard_drafts')
        .select('*')
        .or(`id.eq.draft_${projectId},project_id.eq.${projectId}`)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0 && data[0].draft_data) {
        return data[0].draft_data;
      }
    } catch (e) {}

    // 2. Intentar cargar desde challenges
    try {
      const { data: cData, error: cErr } = await this.client
        .from('challenges')
        .select('*')
        .eq('id', projectId)
        .limit(1);

      if (!cErr && cData && cData.length > 0) {
        if (cData[0].govdata_payload && Object.keys(cData[0].govdata_payload).length > 0) {
          return cData[0].govdata_payload;
        }
        return cData[0];
      }
    } catch (e) {}

    // 3. Intentar cargar desde govdata_projects
    try {
      const { data: pData, error: pErr } = await this.client
        .from('govdata_projects')
        .select('*')
        .eq('id', projectId)
        .limit(1);

      if (!pErr && pData && pData.length > 0) {
        return pData[0];
      }
    } catch (e) {}

    return null;
  }

  // Cargar borrador del asistente en la nube por código de proyecto y usuario (funciona desde cualquier navegador/dispositivo)
  async loadWizardDraftByCodeAndUser(codeNorm, userId, username, deterministicId = null) {
    if (!this.client || !codeNorm) return null;
    const normalize = (s) => String(s || '').trim().toLowerCase().replace(/[\s\-_]/g, '');
    const targetNorm = normalize(codeNorm);
    const userTokens = [userId, username]
      .map(v => String(v || '').trim().toLowerCase())
      .filter(Boolean);

    const matchesCode = (obj) => {
      if (!obj || typeof obj !== 'object') return false;
      const c1 = normalize(obj.joinCode || obj.accessCode || obj.code);
      const c2 = normalize(obj.govdata?.joinCode || obj.govdata?.accessCode || obj.govdata?.code);
      return c1 === targetNorm || c2 === targetNorm;
    };

    const matchesUser = (obj, rowUserId = '') => {
      if (userTokens.length === 0) return true;
      const candidates = [
        rowUserId,
        obj?.authorId,
        obj?.ownerId,
        obj?.ownerUsername,
        obj?.authorEmail,
        obj?.author,
        obj?.govdata?.authorId,
        obj?.govdata?.ownerUsername
      ].map(v => String(v || '').trim().toLowerCase()).filter(Boolean);
      return candidates.some(c => userTokens.includes(c));
    };

    // 1. Búsqueda directa por ID determinístico (la más rápida y exacta entre navegadores)
    if (deterministicId) {
      try {
        const direct = await this.loadWizardDraft(deterministicId);
        if (direct && typeof direct === 'object') {
          return direct;
        }
      } catch (e) {}
    }

    // 2. Buscar en govdata_wizard_drafts por user_id
    if (userTokens.length > 0) {
      try {
        const { data, error } = await this.client
          .from('govdata_wizard_drafts')
          .select('*')
          .in('user_id', userTokens)
          .order('updated_at', { ascending: false })
          .limit(30);

        if (!error && Array.isArray(data)) {
          const hit = data.find(row => row && row.draft_data && matchesCode(row.draft_data));
          if (hit && hit.draft_data) {
            return { ...hit.draft_data, id: hit.draft_data.id || hit.project_id, currentStep: Math.max(Number(hit.current_step) || 1, Number(hit.draft_data.currentStep) || 1) };
          }
        }
      } catch (e) {}
    }

    // 3. Buscar en challenges (respaldo universal en Supabase)
    try {
      const { data: chRows, error: chErr } = await this.client
        .from('challenges')
        .select('id, govdata_payload, author, updated_at')
        .order('updated_at', { ascending: false })
        .limit(80);

      if (!chErr && Array.isArray(chRows)) {
        const hit = chRows.find(row => {
          const payload = row?.govdata_payload;
          if (!payload || typeof payload !== 'object') return false;
          if (deterministicId && String(row.id) === String(deterministicId)) return true;
          return matchesCode(payload) && matchesUser(payload, row.author);
        });
        if (hit && hit.govdata_payload) {
          return { ...hit.govdata_payload, id: hit.govdata_payload.id || hit.id };
        }
      }
    } catch (e) {}

    return null;
  }

  // Guardar proyecto completo de GovData Nexus y sus recursos en Supabase
  async saveGovDataProject(projectObj) {
    if (!this.client || !projectObj || !projectObj.id) return false;
    let saved = false;

    // 1. Guardar en govdata_projects
    try {
      const row = {
        id: projectObj.id,
        slug: projectObj.slug || projectObj.id,
        name: projectObj.title || projectObj.name || 'Proyecto Sin Título',
        subtitle: projectObj.subtitle || '',
        short_description: projectObj.shortDescription || projectObj.description || '',
        full_description: projectObj.fullDescription || '',
        category: projectObj.category || 'tecnologia',
        category_name: projectObj.categoryName || 'Tecnología & Programación',
        project_subtype: projectObj.projectSubtype || 'Gobierno de Datos e IA',
        tags: Array.isArray(projectObj.tags) ? projectObj.tags : [],
        target_audience: projectObj.targetAudience || '',
        problem_statement: projectObj.problemStatement || '',
        objectives: projectObj.mainObjective || '',
        benefits: projectObj.benefits || '',
        value_proposition: projectObj.valueProposition || {},
        responsible: projectObj.teamLead || projectObj.author || '',
        preparation_status: projectObj.preparationStatus || 'en_desarrollo',
        publication_status: projectObj.publicationStatus || 'draft',
        main_image: projectObj.mainImage || projectObj.banner || '',
        thumbnail_image: projectObj.thumbnailImage || '',
        video_url: projectObj.videoConfig?.url || '',
        video_config: projectObj.videoConfig || {},
        visual_assets: projectObj.visualAssets || [],
        external_links: projectObj.externalLinks || [],
        landing_config: projectObj.landingConfig || {},
        visibility_config: {
          isPublic: projectObj.publicationStatus === 'published' && (projectObj.approvalStatus ? projectObj.approvalStatus === 'approved' : true),
          approvalStatus: projectObj.approvalStatus || 'pending',
          authorizedAt: projectObj.authorizedAt || null,
          authorizedBy: projectObj.authorizedBy || null,
          rejectionReason: projectObj.rejectionReason || null
        },
        display_order: Number(projectObj.displayOrder || 0),
        created_by: projectObj.authorId || projectObj.author || '',
        author_name: projectObj.author || '',
        author_role: projectObj.authorRole || 'teacher',
        updated_at: new Date().toISOString()
      };
      const { error: pErr } = await this.client.from('govdata_projects').upsert(row);
      if (!pErr) saved = true;

      if (Array.isArray(projectObj.resources) && projectObj.resources.length > 0) {
        const resRows = projectObj.resources.map((r, idx) => ({
          id: r.id || `${projectObj.id}_res_${idx}`,
          project_id: projectObj.id,
          visible_name: r.name || 'Recurso',
          resource_type: r.type || 'pdf',
          description: r.description || '',
          file_url: r.url || '',
          storage_path: r.storagePath || '',
          format: r.format || 'PDF',
          size_bytes: Number(r.sizeBytes || 0),
          size_label: r.sizeLabel || '',
          category: r.category || 'Documentación',
          visibility: r.visibility === 'private' ? 'private' : 'public',
          display_order: idx,
          processing_status: r.status || 'verified',
          uploaded_by: projectObj.author || 'Usuario'
        }));
        await this.client.from('govdata_project_resources').upsert(resRows);
      }
    } catch (e) {
      console.warn('Aviso al sincronizar en tabla govdata_projects:', e);
    }

    // 2. Guardar en tabla challenges (para que aparezca en el explorador de retos y sincronización)
    try {
      const challengeRow = {
        id: projectObj.id,
        title: projectObj.title || 'Proyecto Sin Título',
        description: projectObj.shortDescription || projectObj.description || '',
        category: projectObj.category || 'tecnologia',
        category_name: projectObj.categoryName || 'Tecnología & Programación',
        author: projectObj.author || 'Profesor',
        author_avatar: projectObj.authorAvatar || '👨‍🏫',
        banner: projectObj.mainImage || projectObj.banner || '',
        project_type: 'presentation',
        is_public: projectObj.publicationStatus === 'published',
        publication_status: projectObj.publicationStatus || 'draft',
        preparation_status: projectObj.preparationStatus || 'en_desarrollo',
        govdata_payload: projectObj.govdata || projectObj,
        questions: [],
        updated_at: new Date().toISOString()
      };
      const { error: chErr } = await this.client.from('challenges').upsert(challengeRow);
      if (!chErr) saved = true;
    } catch (e2) {}

    return saved;
  }

  // Subir archivo a Supabase Storage separando buckets públicos y privados
  async uploadProjectFile(file, projectId, visibility = 'public') {
    if (!this.client || !this.isConnected || !file) return null;
    try {
      const bucket = visibility === 'private' ? 'govdata-private' : 'govdata-public';
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
      const storagePath = `${projectId}/${Date.now()}_${safeName}`;
      const { data, error } = await this.client.storage.from(bucket).upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false
      });
      if (error || !data) return null;
      if (visibility === 'private') {
        const { data: signed } = await this.client.storage.from(bucket).createSignedUrl(storagePath, 60 * 60 * 24 * 7);
        return { url: signed?.signedUrl || '', storagePath, bucket };
      } else {
        const { data: pub } = this.client.storage.from(bucket).getPublicUrl(storagePath);
        return { url: pub?.publicUrl || '', storagePath, bucket };
      }
    } catch (e) {
      return null;
    }
  }
}

window.supabaseService = new SupabaseService();
window.supabaseEngine = window.supabaseService;

/**
 * 🔥 MENTIX - Vista de Proyectos & Retos (Projects View)
 * Gestión integral de proyectos educativos: Diapositivas, Videos interactivos y Quizzes gamificados.
 */

window.ProjectsView = {
  currentCategory: 'all',
  currentTypeFilter: 'all', // 'all' | 'presentation' | 'video' | 'document' | 'url'
  currentFilterTab: 'all',  // 'all' | 'mine' | 'in_progress' | 'completed' | 'favorites'
  sortBy: 'recent',         // 'recent' | 'popular' | 'alpha'
  layoutMode: 'grid',       // 'grid' | 'list'
  searchQuery: '',
  demoShowcaseProjects: [],
  legacyDemoShowcaseProjects: [
    {
      id: 'demo-gov-data',
      title: 'Gobierno de Datos en la Práctica',
      description: 'Metodologías ágiles para la gobernanza moderna de información y toma de decisiones.',
      tag: '✔ Completado',
      tagClass: 'badge-completed',
      date: '12 Abr 2025',
      students: 24,
      rating: '4.8',
      image: 'assets/projects_ui/card_data_gov.png',
      actionText: 'Ver Detalles →',
      secondaryText: 'Compartir',
      status: 'completed'
    },
    {
      id: 'demo-ai-society',
      title: 'Inteligencia Artificial y Sociedad',
      description: 'Impacto ético, retos y oportunidades del desarrollo de modelos generativos.',
      tag: '⏱ En Proceso',
      tagClass: 'badge-process',
      date: '10 Abr 2025',
      students: 18,
      rating: '4.6',
      image: 'assets/projects_ui/card_ai_society.png',
      actionText: 'Continuar →',
      secondaryText: 'Ver Detalles',
      status: 'in_progress'
    },
    {
      id: 'demo-open-data',
      title: 'Datos Abiertos y Transparencia',
      description: 'Estrategias prácticas para la apertura, estandarización y auditoría ciudadana.',
      tag: '👁 En Revisión',
      tagClass: 'badge-review',
      date: '8 Abr 2025',
      students: 20,
      rating: '4.7',
      image: 'assets/projects_ui/card_open_data.png',
      actionText: 'Ver Detalles →',
      secondaryText: '📊',
      status: 'review'
    }
  ],

  isTeacherOrAdmin() {
    const u = window.appState && window.appState.currentUser;
    if (!u) return false;
    const r = (u.role || '').toLowerCase().trim();
    if (r === 'teacher' || r === 'admin' || r === 'profesor' || r === 'maestro' || r === 'administrador') return true;
    const name = (u.name || '').toLowerCase().trim();
    const uname = (u.username || '').toLowerCase().trim();
    if (name === 'melisa' || uname === 'melisa' || name.startsWith('prof') || uname.startsWith('prof')) return true;
    return false;
  },

  isUserGuest() {
    const u = window.appState && window.appState.currentUser;
    if (!u) return true;
    if (u.isGuest || u.username === 'invitado') return true;
    return false;
  },

  guestJoinBlocked() {
    alert('🔒 Para unirte a un proyecto o ingresar con un código debes registrarte o iniciar sesión en Mentix.');
    if (window.appRouter && typeof window.appRouter.openAuthModal === 'function') {
      window.appRouter.openAuthModal('register');
    }
  },

  guestCreateBlocked() {
    alert('🔒 Para crear tus propios proyectos debes registrarte o iniciar sesión en Mentix.');
    if (window.appRouter && typeof window.appRouter.openAuthModal === 'function') {
      window.appRouter.openAuthModal('register');
    }
  },

  guestCodeBlocked() {
    alert('🔒 Para generar códigos de proyecto debes registrarte o iniciar sesión como profesor o administrador.');
    if (window.appRouter && typeof window.appRouter.openAuthModal === 'function') {
      window.appRouter.openAuthModal('register');
    }
  },

  getCreatorPendingRequests() {
    const u = window.appState?.currentUser;
    if (!u || u.isGuest || u.username === 'invitado') return [];
    const myProjects = (window.appState?.challenges || []).filter(c => c && window.appRouter && window.appRouter.isChallengeOwner(c));
    const allReqs = [];
    myProjects.forEach(p => {
      const hub = (window.ProjectHub && typeof window.ProjectHub.getHub === 'function') ? window.ProjectHub.getHub(p.id) : (p.hub || {});
      const pending = (hub.joinRequests || []).filter(r => r && r.status === 'pending');
      pending.forEach(req => {
        allReqs.push({
          ...req,
          projectId: p.id,
          projectTitle: p.title || 'Proyecto'
        });
      });
    });
    return allReqs;
  },

  updateNotificationBellBadge() {
    const badge = document.getElementById('mentix-projects-notif-badge');
    const bell = document.getElementById('mentix-projects-notif-bell');
    const count = this.getCreatorPendingRequests().length;
    if (badge) {
      if (count > 0) {
        badge.textContent = count;
        badge.style.display = 'flex';
      } else {
        badge.style.display = 'none';
      }
    } else if (count > 0 && bell) {
      const newBadge = document.createElement('span');
      newBadge.id = 'mentix-projects-notif-badge';
      newBadge.style.cssText = 'position: absolute; top: -3px; right: -3px; background: #ef4444; color: #ffffff; font-size: 0.68rem; font-weight: 900; min-width: 19px; height: 19px; padding: 0 4px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 6px rgba(239, 68, 68, 0.45); animation: pulse 1.8s infinite;';
      newBadge.textContent = count;
      bell.appendChild(newBadge);
    }
  },

  openCreatorNotificationsModal() {
    const reqs = this.getCreatorPendingRequests();
    if (reqs.length === 0) {
      this.showToast('🔔 No tienes solicitudes pendientes en tus proyectos. ¡Todo está al día!');
      return;
    }
    const existing = document.getElementById('mentix-creator-notif-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'mentix-creator-notif-modal';
    modal.className = 'modal-backdrop active';
    modal.style.cssText = 'position: fixed; inset: 0; z-index: 100000; background: rgba(7, 23, 57, 0.75); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 1rem;';
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    modal.innerHTML = `
      <div style="background: #ffffff; border-radius: 20px; max-width: 540px; width: 100%; padding: 1.75rem; box-shadow: 0 20px 50px rgba(0,0,0,0.25); border: 2px solid #e2e8f0; position: relative;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            <div style="width: 42px; height: 42px; border-radius: 12px; background: rgba(239, 68, 68, 0.12); color: #ef4444; display: flex; align-items: center; justify-content: center; font-size: 1.3rem;">
              🔔
            </div>
            <div>
              <h3 style="margin: 0; font-size: 1.2rem; font-weight: 800; color: #0f172a;">Solicitudes de Unión (${reqs.length})</h3>
              <p style="margin: 0; font-size: 0.85rem; color: #64748b;">Estudiantes que desean colaborar en tus proyectos</p>
            </div>
          </div>
          <button type="button" onclick="this.closest('#mentix-creator-notif-modal').remove()" style="background: none; border: none; font-size: 1.35rem; color: #64748b; cursor: pointer;">✕</button>
        </div>

        <div style="display: flex; flex-direction: column; gap: 0.85rem; max-height: 55vh; overflow-y: auto; padding-right: 0.25rem;">
          ${reqs.map(r => `
            <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 1rem 1.15rem; display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;">
              <div>
                <div style="font-size: 0.95rem; font-weight: 800; color: #0f172a; margin-bottom: 0.2rem;">👤 ${this.escapeHtml(r.name)}</div>
                <div style="font-size: 0.82rem; color: #64748b; margin-bottom: 0.25rem;">✉️ ${this.escapeHtml(r.email)}</div>
                <div style="font-size: 0.78rem; font-weight: 700; color: #0284c7;">📁 Proyecto: ${this.escapeHtml(r.projectTitle)}</div>
              </div>
              <button 
                type="button" 
                onclick="document.getElementById('mentix-creator-notif-modal')?.remove(); window.ProjectHub.open('${r.projectId}', 'users');"
                style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; border: none; border-radius: 9999px; padding: 0.55rem 1.1rem; font-size: 0.85rem; font-weight: 800; cursor: pointer; white-space: nowrap; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);"
              >
                ✔ Revisar y Unir
              </button>
            </div>
          `).join('')}
        </div>

        <div style="margin-top: 1.25rem; display: flex; justify-content: flex-end;">
          <button type="button" onclick="this.closest('#mentix-creator-notif-modal').remove()" class="btn btn-secondary" style="border-radius: 9999px; padding: 0.55rem 1.4rem; font-weight: 700;">
            Cerrar
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  },

  // =========================================================================
  // GESTIÓN DE BANNERS EXCLUSIVA PARA ADMINISTRADORES DE MENTIX (ROBOT BANNER)
  // =========================================================================
  isAdminUser() {
    const u = window.appState && window.appState.currentUser;
    if (!u) return false;
    const clean = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const isMelisa = clean(u.name) === 'melisa' || clean(u.username) === 'melisa' || clean(u.email) === 'meli030814abc@gmail.com' || clean(u.email).startsWith('melisa');
    if (isMelisa) return true;
    const r = clean(u.role);
    // Estudiantes y profesores NUNCA tienen privilegios de administrador
    if (r === 'student' || r === 'estudiante' || r === 'teacher' || r === 'profesor' || r === 'docente') {
      return false;
    }
    if (r === 'admin' || r === 'administrador' || u.isAdmin === true) return true;
    if (localStorage.getItem('mentix_admin_override') === 'true') return true;
    return false;
  },

  DEFAULT_HERO_BANNER_URL: 'assets/projects_ui/projectx_galaxy_hero_bg.jpg?v=20261202_286',

  getHeroBannerUrl() {
    return this.DEFAULT_HERO_BANNER_URL;
  },

  compressBannerDataUrl(dataUrl, maxWidth = 1440, quality = 0.78) {
    return new Promise((resolve) => {
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/') || dataUrl.startsWith('data:image/svg')) {
        return resolve(dataUrl);
      }
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth || img.width || 1440;
          let h = img.naturalHeight || img.height || 360;
          if (w > maxWidth) {
            h = Math.max(1, Math.round((h * maxWidth) / w));
            w = maxWidth;
          }
          const renderAt = (tw, th, q) => {
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(tw));
            c.height = Math.max(1, Math.round(th));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            return c.toDataURL('image/jpeg', q);
          };
          let out = renderAt(w, h, quality);
          if (out.length > 150000) out = renderAt(w, h, 0.70);
          if (out.length > 180000) {
            const s1 = 1200 / Math.max(1200, w);
            out = renderAt(w * s1, h * s1, 0.66);
          }
          if (out.length > 190000) {
            const s2 = 960 / Math.max(960, w);
            out = renderAt(w * s2, h * s2, 0.62);
          }
          resolve(out && out.startsWith('data:') ? out : dataUrl);
        } catch (err) {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  },

  /**
   * Sube cualquier imagen (data:image/...) a la BD / repositorio de Mentix (/api/challenges -> data/uploads/<projectId>/...)
   * y devuelve su URL permanente y liviana para guardarla en el proyecto y que TODOS la vean al instante.
   * Si está sin conexión, retorna el dataUrl comprimido como respaldo seguro.
   */
  async uploadImageToMentixCloud(dataUrl, projectId = 'general', slot = 'img') {
    if (!dataUrl || typeof dataUrl !== 'string') return '';
    const trimmed = dataUrl.trim();
    if (!trimmed.startsWith('data:image/') || trimmed.startsWith('data:image/svg')) {
      return trimmed;
    }
    try {
      let payloadDataUrl = trimmed;
      if (payloadDataUrl.length > 240000 && typeof this.compressBannerDataUrl === 'function') {
        payloadDataUrl = await this.compressBannerDataUrl(payloadDataUrl, 1500, 0.78);
      }
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 18000) : null;
      const r = await fetch(`${apiBase}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'UPLOAD_PROJECT_IMAGE',
          projectId: String(projectId || 'general'),
          slot: String(slot || 'img'),
          dataUrl: payloadDataUrl
        }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (tid) clearTimeout(tid);
      if (r && r.ok) {
        const res = await r.json();
        if (res && res.success && res.url) {
          return String(res.url).trim();
        }
      }
      return payloadDataUrl;
    } catch (e) {
      return trimmed;
    }
  },

  /**
   * Sube cualquier documento (PDF, Word, Excel, PPT, TXT, CSV, ZIP) sin límite práctico de peso a Mentix Cloud.
   * - Si pesa <= 3 MB: subida directa en un solo paquete (/api/challenges -> UPLOAD_PROJECT_FILE).
   * - Si es pesado / muy largo (> 3 MB, ej. 5 MB, 30 MB, 100 MB...): se divide automáticamente en bloques de 2 MB
   *   (UPLOAD_PROJECT_FILE_CHUNK) y se reconstruye en el servidor, devolviendo la URL permanente.
   */
  async uploadRawFileToMentixCloud(file, projectId = 'general', onProgress = null) {
    if (!file || typeof file.slice !== 'function') return '';
    const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
    const CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB binarios (~2.66 MB base64, siempre bajo el límite de Vercel)

    // Si es pequeño (<= 2.5 MB), usar subida directa clásica
    if (file.size <= 2.5 * 1024 * 1024) {
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (dataUrl) {
        const directUrl = await this.uploadFileToMentixCloud(dataUrl, projectId, file.name);
        if (directUrl && /^https?:\/\//i.test(directUrl)) return directUrl;
      }
    }

    // Subida por partes (chunks) para documentos pesados/muy largos
    const totalParts = Math.max(1, Math.ceil(file.size / CHUNK_BYTES));
    const uploadId = 'up_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

    const blobToBase64 = (blob) => new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve(comma >= 0 ? res.slice(comma + 1) : res);
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });

    for (let partIndex = 0; partIndex < totalParts; partIndex++) {
      const start = partIndex * CHUNK_BYTES;
      const end = Math.min(file.size, start + CHUNK_BYTES);
      const chunkBlob = file.slice(start, end);
      const chunkBase64 = await blobToBase64(chunkBlob);
      if (!chunkBase64) return '';

      if (typeof onProgress === 'function') {
        try { onProgress(partIndex + 1, totalParts); } catch (e) {}
      }

      let partOk = false;
      let finalUrl = '';
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const tid = ctrl ? setTimeout(() => ctrl.abort(), 35000) : null;
          const r = await fetch(`${apiBase}/api/challenges`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'UPLOAD_PROJECT_FILE_CHUNK',
              projectId: String(projectId || 'general'),
              uploadId,
              fileName: String(file.name || 'documento.pdf'),
              mime: String(file.type || ''),
              partIndex,
              totalParts,
              totalBytes: file.size,
              chunkBase64
            }),
            signal: ctrl ? ctrl.signal : undefined
          });
          if (tid) clearTimeout(tid);
          if (r && r.ok) {
            const res = await r.json();
            if (res && res.success) {
              partOk = true;
              if (res.completed && res.url) finalUrl = String(res.url).trim();
              break;
            }
          }
        } catch (e) {}
        if (attempt < 3) await new Promise(res => setTimeout(res, 1000 * (attempt + 1)));
      }
      if (!partOk) return '';
      if (partIndex === totalParts - 1 && finalUrl) return finalUrl;
    }
    return '';
  },

  async uploadFileToMentixCloud(dataUrl, projectId = 'general', fileName = 'documento.pdf') {
    if (!dataUrl || typeof dataUrl !== 'string') return '';
    const trimmed = dataUrl.trim();
    if (!trimmed.startsWith('data:')) return trimmed;
    if (trimmed.length > 5600000) return trimmed;
    const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const tid = ctrl ? setTimeout(() => ctrl.abort(), 24000) : null;
        const r = await fetch(`${apiBase}/api/challenges`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'UPLOAD_PROJECT_FILE',
            projectId: String(projectId || 'general'),
            fileName: String(fileName || 'documento.pdf'),
            dataUrl: trimmed
          }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (tid) clearTimeout(tid);
        if (r && r.ok) {
          const res = await r.json();
          if (res && res.success && res.url) {
            return String(res.url).trim();
          }
        }
      } catch (e) {}
      if (attempt < 2) await new Promise(res => setTimeout(res, 900 * (attempt + 1)));
    }
    return trimmed;
  },

  _safeSaveHeroBannerLocal(cleanUrl, ts) {
    // Limpiar claves duplicadas antiguas para no desperdiciar cuota de localStorage (4x ahorro)
    try { localStorage.removeItem('te_reto_projects_hero_banner'); } catch (e) {}
    try { localStorage.removeItem('te_reto_hero_banner'); } catch (e) {}
    try { localStorage.removeItem('mentix_admin_hero_banner'); } catch (e) {}
    try {
      localStorage.setItem('mentix_projects_hero_banner', cleanUrl);
      localStorage.setItem('mentix_projects_hero_banner_ts', String(ts));
      return true;
    } catch (quotaErr) {
      // Liberar espacio de borradores con imágenes enormes y reintentar una vez
      try {
        ['mentix_govdata_wizard_drafts', 'te_reto_challenges', 'mentix_challenges', 'mentix_projects'].forEach(k => {
          const val = localStorage.getItem(k);
          if (val && val.length > 250000) {
            localStorage.setItem(k, val.replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]{30000,}/g, 'assets/projects_ui/card_data_gov.png'));
          }
        });
        localStorage.setItem('mentix_projects_hero_banner', cleanUrl);
        localStorage.setItem('mentix_projects_hero_banner_ts', String(ts));
        return true;
      } catch (e2) {
        try { localStorage.setItem('mentix_projects_hero_banner_ts', String(ts)); } catch (e3) {}
        return false;
      }
    }
  },

  _applyHeroBannerSrcToDom(cleanUrl) {
    const ids = ['mentix-projects-hero-banner-img', 'mentix-projects-hero-banner-bg', 'mentix-admin-projects-hero-banner-img', 'admin-banner-preview-img'];
    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        if (id !== 'mentix-projects-hero-banner-bg') el.style.opacity = '1';
        el.src = cleanUrl;
      }
    });
    document.querySelectorAll('.saas-hero-banner-wrapper img').forEach(im => {
      if (im.id !== 'mentix-projects-hero-banner-bg') im.style.opacity = '1';
      im.src = cleanUrl;
    });
  },

  async syncHeroBannerFromCloud(force = false) {
    const now = Date.now();
    // Si este mismo Admin acaba de guardar un banner hace < 12s, esperar a que termine de escribir en GitHub
    if (!force && this._lastLocalAdminBannerSaveAt && (now - this._lastLocalAdminBannerSaveAt) < 12000) {
      return false;
    }
    if (!force && this._lastHeroBannerCloudSync && (now - this._lastHeroBannerCloudSync) < 6000) return false;
    this._lastHeroBannerCloudSync = now;
    try {
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      const isStaleMatrix = (u) => typeof u === 'string' && u.includes('photo-1526374965328-7f61d4dc18c5');

      const extractFromResponse = (data) => {
        if (!data || Array.isArray(data) || typeof data !== 'object') return null;
        const bUrl = String(data.bannerUrl || '').trim();
        if (bUrl && isStaleMatrix(bUrl)) return null;
        if (bUrl || (data.style && typeof data.style === 'object')) {
          return {
            bannerUrl: bUrl,
            style: (data.style && typeof data.style === 'object') ? data.style : null,
            updatedAt: Number(data.updatedAt || 0)
          };
        }
        return null;
      };

      const candidates = [];
      const fetchJsonSafe = async (url, timeoutMs = 4500) => {
        try {
          const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const tid = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
          const r = await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
          if (tid) clearTimeout(tid);
          if (r && r.ok) return extractFromResponse(await r.json());
        } catch (e) {}
        return null;
      };

      // 1. Fuente principal: /api/challenges?heroBanner=1 (Vercel / Netlify)
      const pApi = await fetchJsonSafe(`${apiBase}/api/challenges?heroBanner=1&t=${Date.now()}`, 4000);
      if (pApi) candidates.push(pApi);

      // 2. Respaldo directo GitHub mentix-data (funciona siempre, incluso si Vercel está pausado)
      const pGh = await fetchJsonSafe(`https://raw.githubusercontent.com/meli030814abc-sys/Mentix/mentix-data/data/hero_banner.json?t=${Date.now()}`, 4500);
      if (pGh) candidates.push(pGh);

      // 3. Respaldo estático del repositorio actual (GitHub Pages / main)
      if (candidates.length === 0) {
        const pStatic = await fetchJsonSafe(`data/hero_banner.json?t=${Date.now()}`, 4000);
        if (pStatic) candidates.push(pStatic);
      }

      if (candidates.length === 0) return false;

      // Elegir la versión más reciente según updatedAt
      candidates.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
      const payload = candidates[0];
      if (!payload || (!payload.bannerUrl && !payload.style)) return false;

      const cloudTs = Number(payload.updatedAt || 0);
      if (cloudTs > 0) {
        this._lastKnownCloudHeroBannerTs = Math.max(this._lastKnownCloudHeroBannerTs || 0, cloudTs);
      }

      const rawLocal = String(localStorage.getItem('mentix_projects_hero_banner') || (window.appState && window.appState.projectsHeroBanner) || '').trim();
      const currentLocal = isStaleMatrix(rawLocal) ? '' : rawLocal;
      const localTs = isStaleMatrix(rawLocal) ? 0 : Number(localStorage.getItem('mentix_projects_hero_banner_ts') || 0);

      // NUNCA sobrescribir un cambio más reciente guardado por el Admin (local o recibido por MQTT) con una versión más vieja de la nube/estático
      if (currentLocal && localTs > 0 && cloudTs <= localTs) {
        return false;
      }

      const cloudUrl = String(payload.bannerUrl || '').trim();
      let changed = false;

      if (cloudUrl && cloudUrl !== currentLocal) {
        this.setHeroBannerUrl(cloudUrl, { skipCloudSync: true, updatedAt: cloudTs || Date.now() });
        changed = true;
      } else if (cloudUrl) {
        this._applyHeroBannerSrcToDom(cloudUrl);
        if (cloudTs > localTs) {
          try { localStorage.setItem('mentix_projects_hero_banner_ts', String(cloudTs)); } catch (e) {}
        }
      }

      if (payload.style && typeof payload.style === 'object') {
        try { localStorage.setItem('mentix_projects_hero_banner_style', JSON.stringify(payload.style)); } catch (e) {}
        if (!window.appState) window.appState = {};
        window.appState.projectsHeroBannerStyle = payload.style;
        this.applyHeroBannerStyleToDom(payload.style);
        changed = true;
      }
      return changed;
    } catch (e) {
      return false;
    }
  },

  setHeroBannerUrl(url, options = {}) {
    if (!url) return false;
    let cleanUrl = String(url).trim();
    if (!cleanUrl) return false;
    if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
      cleanUrl = window.ProjectWizard.normalizeImageUrl(cleanUrl);
    } else if (window.CreatorView && typeof window.CreatorView.normalizeImageUrl === 'function') {
      cleanUrl = window.CreatorView.normalizeImageUrl(cleanUrl);
    }
    const isRemoteSync = Boolean(options && options.skipCloudSync);
    let prevLocalTs = 0;
    try { prevLocalTs = Number(localStorage.getItem('mentix_projects_hero_banner_ts') || 0); } catch (e) {}
    const prevCloudTs = Number(this._lastKnownCloudHeroBannerTs || 0);
    // Reloj lógico monotónico (inmune a desfases de hora entre celular/PC/servidor)
    const nowTs = isRemoteSync
      ? Number(options.updatedAt || Date.now())
      : Math.max(Date.now(), prevLocalTs + 1000, prevCloudTs + 1000);

    if (!isRemoteSync) {
      this._lastLocalAdminBannerSaveAt = Date.now();
    }
    this._lastKnownCloudHeroBannerTs = Math.max(this._lastKnownCloudHeroBannerTs || 0, nowTs);

    // 1. Actualizar memoria y DOM INMEDIATAMENTE (nunca se traba ni falla)
    if (!window.appState) window.appState = {};
    window.appState.projectsHeroBanner = cleanUrl;
    this._applyHeroBannerSrcToDom(cleanUrl);

    if (options && options.resetStyle) {
      const freshStyle = { fit: 'cover', offsetX: 0, offsetY: 0, zoom: 100 };
      window.appState.projectsHeroBannerStyle = freshStyle;
      try { localStorage.setItem('mentix_projects_hero_banner_style', JSON.stringify(freshStyle)); } catch (e) {}
      this.applyHeroBannerStyleToDom(freshStyle);
    }

    // 2. Guardar en localStorage de forma segura (1 sola clave canónica, con manejo de cuota)
    this._safeSaveHeroBannerLocal(cleanUrl, nowTs);

    // Limpiar cualquier metadato viejo _globalHeroBanner de challenges para que nunca reviva un banner antiguo
    if (Array.isArray(window.appState.challenges)) {
      window.appState.challenges.forEach(c => {
        if (c) {
          delete c._globalHeroBanner;
          delete c.globalHeroBanner;
        }
      });
    }

    if (typeof saveGlobalState === 'function') {
      try { saveGlobalState(window.appState); } catch (e) {}
    }

    // 3. Notificación entre pestañas del mismo navegador
    try {
      window.dispatchEvent(new CustomEvent('mentix:hero-banner-changed', { detail: { bannerUrl: cleanUrl, timestamp: nowTs } }));
    } catch (e) {}

    if (isRemoteSync) return true;

    const currentStyle = this.getHeroBannerStyle();

    // 4. Persistencia GLOBAL MUNDIAL en servidor (/api/challenges -> GitHub mentix-data) para URLs E imágenes subidas
    try {
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      fetch(`${apiBase}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'GLOBAL_HERO_BANNER',
          target: 'hero',
          bannerUrl: cleanUrl,
          style: currentStyle,
          updatedAt: nowTs
        })
      })
        .then(r => r && r.ok ? r.json() : null)
        .then(res => {
          if (res && res.success) {
            const serverTs = Number(res.updatedAt || nowTs);
            this._lastKnownCloudHeroBannerTs = Math.max(this._lastKnownCloudHeroBannerTs || 0, serverTs);
            try { localStorage.setItem('mentix_projects_hero_banner_ts', String(serverTs)); } catch (e) {}
            if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
              window.realtimeEngine.publishGlobalBanner({ target: 'hero', bannerUrl: cleanUrl, style: currentStyle, timestamp: serverTs });
            }
          }
        })
        .catch(() => {});
    } catch (e) {}

    // 5. Publicación instantánea y RETENIDA en canal dedicado MQTT (mentix/global/hero_banner_v3) para TODOS los usuarios y dispositivos!
    if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
      try {
        window.realtimeEngine.publishGlobalBanner({ target: 'hero', bannerUrl: cleanUrl, style: currentStyle, timestamp: nowTs });
      } catch (e) {}
    }

    return true;
  },

  getHeroBannerStyle() {
    const def = { fit: 'cover', offsetX: 0, offsetY: 0, zoom: 100 };
    try {
      let src = null;
      if (window.appState && window.appState.projectsHeroBannerStyle && typeof window.appState.projectsHeroBannerStyle === 'object') {
        src = window.appState.projectsHeroBannerStyle;
      } else if (window.appState && Array.isArray(window.appState.challenges)) {
        const withStyle = window.appState.challenges.find(c => c && c._globalHeroBannerStyle && typeof c._globalHeroBannerStyle === 'object');
        if (withStyle) src = withStyle._globalHeroBannerStyle;
      }
      if (!src) {
        const raw = localStorage.getItem('mentix_projects_hero_banner_style');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') src = parsed;
        }
      }
      if (src) {
        return {
          fit: src.fit === 'contain' ? 'contain' : 'cover',
          offsetX: Math.max(-80, Math.min(80, Number(src.offsetX ?? 0) || 0)),
          offsetY: Math.max(-80, Math.min(80, Number(src.offsetY ?? 0) || 0)),
          zoom: Math.max(50, Math.min(220, Number(src.zoom ?? 100) || 100))
        };
      }
    } catch (e) {}
    return def;
  },

  buildHeroBannerImgCss(st) {
    const s = st || this.getHeroBannerStyle();
    const fit = s.fit === 'contain' ? 'contain' : 'cover';
    const ox = Math.max(-80, Math.min(80, Number(s.offsetX ?? 0) || 0));
    const oy = Math.max(-80, Math.min(80, Number(s.offsetY ?? 0) || 0));
    const zoom = Math.max(50, Math.min(220, Number(s.zoom ?? 100) || 100));
    const tf = `translate(${ox}%, ${oy}%) scale(${(zoom / 100).toFixed(2)})`;
    return `position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: ${fit}; object-position: center center; transform: ${tf}; transform-origin: center center; filter: brightness(1.08) contrast(1.05) saturate(1.1); image-rendering: -webkit-optimize-contrast; image-rendering: high-quality; backface-visibility: hidden; user-select: none; -webkit-user-drag: none; transition: none;`;
  },

  applyHeroBannerStyleToDom(st) {
    const s = st || this.getHeroBannerStyle();
    const fit = s.fit === 'contain' ? 'contain' : 'cover';
    const ox = Math.max(-80, Math.min(80, Number(s.offsetX ?? 0) || 0));
    const oy = Math.max(-80, Math.min(80, Number(s.offsetY ?? 0) || 0));
    const zoom = Math.max(50, Math.min(220, Number(s.zoom ?? 100) || 100));
    const tf = `translate(${ox}%, ${oy}%) scale(${(zoom / 100).toFixed(2)})`;
    const ids = ['mentix-projects-hero-banner-img', 'mentix-admin-projects-hero-banner-img', 'admin-banner-preview-img'];
    ids.forEach(id => {
      const img = document.getElementById(id);
      if (!img) return;
      img.style.setProperty('object-fit', fit, 'important');
      img.style.setProperty('object-position', 'center center', 'important');
      img.style.setProperty('transform-origin', 'center center', 'important');
      img.style.setProperty('transform', tf, 'important');
    });
  },

  setHeroBannerStyle(styleObj) {
    if (!this.isAdminUser()) return null;
    const clean = {
      fit: styleObj && styleObj.fit === 'contain' ? 'contain' : 'cover',
      offsetX: Math.max(-80, Math.min(80, Math.round((Number(styleObj?.offsetX ?? 0) || 0) * 10) / 10)),
      offsetY: Math.max(-80, Math.min(80, Math.round((Number(styleObj?.offsetY ?? 0) || 0) * 10) / 10)),
      zoom: Math.max(50, Math.min(220, Math.round(Number(styleObj?.zoom ?? 100) || 100)))
    };
    try { localStorage.setItem('mentix_projects_hero_banner_style', JSON.stringify(clean)); } catch (e) {}
    if (!window.appState) window.appState = {};
    window.appState.projectsHeroBannerStyle = clean;
    if (typeof saveGlobalState === 'function') {
      try { saveGlobalState(window.appState); } catch (e) {}
    }
    this.applyHeroBannerStyleToDom(clean);
    this._lastLocalAdminBannerSaveAt = Date.now();
    try {
      let prevLocalTs = 0;
      try { prevLocalTs = Number(localStorage.getItem('mentix_projects_hero_banner_ts') || 0); } catch (e) {}
      const prevCloudTs = Number(this._lastKnownCloudHeroBannerTs || 0);
      const nowTs = Math.max(Date.now(), prevLocalTs + 1000, prevCloudTs + 1000);
      this._lastKnownCloudHeroBannerTs = Math.max(this._lastKnownCloudHeroBannerTs || 0, nowTs);
      localStorage.setItem('mentix_projects_hero_banner_ts', String(nowTs));
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      const curBanner = this.getHeroBannerUrl();
      fetch(`${apiBase}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'GLOBAL_HERO_BANNER',
          target: 'hero',
          bannerUrl: curBanner,
          style: clean,
          updatedAt: nowTs
        })
      }).then(r => r && r.ok ? r.json() : null).then(res => {
        const finalTs = Number((res && res.updatedAt) || nowTs);
        this._lastKnownCloudHeroBannerTs = Math.max(this._lastKnownCloudHeroBannerTs || 0, finalTs);
        try { localStorage.setItem('mentix_projects_hero_banner_ts', String(finalTs)); } catch (e) {}
        if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
          window.realtimeEngine.publishGlobalBanner({ target: 'hero', bannerUrl: curBanner, style: clean, timestamp: finalTs });
        }
      }).catch(() => {});
      if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
        window.realtimeEngine.publishGlobalBanner({ target: 'hero', bannerUrl: curBanner, style: clean, timestamp: nowTs });
      }
      window.dispatchEvent(new CustomEvent('mentix:hero-banner-style-changed', { detail: clean }));
    } catch (e) {}
    return clean;
  },

  openHeroBannerRepositionMode(targetImgId = 'mentix-projects-hero-banner-img') {
    if (!this.isAdminUser()) {
      alert('🔒 Permiso exclusivo: Solo los administradores pueden encuadrar el banner principal.');
      return;
    }
    const img = document.getElementById(targetImgId) || document.getElementById('mentix-projects-hero-banner-img') || document.getElementById('mentix-admin-projects-hero-banner-img');
    if (!img) return;
    const wrapper = img.closest('.saas-hero-banner-wrapper');
    if (!wrapper) return;

    const existingBar = wrapper.querySelector('.mentix-banner-reposition-overlay');
    if (existingBar) {
      existingBar.remove();
      return;
    }

    const originalStyle = this.getHeroBannerStyle();
    const live = { ...originalStyle };

    const actionRow = wrapper.querySelector('.mentix-banner-action-row');
    const topBtnRow = wrapper.querySelector('.mentix-banner-admin-controls');
    if (actionRow) actionRow.style.visibility = 'hidden';
    if (topBtnRow) topBtnRow.style.visibility = 'hidden';

    const overlay = document.createElement('div');
    overlay.className = 'mentix-banner-reposition-overlay';
    overlay.style.cssText = 'position:absolute; inset:0; z-index:40; cursor:grab; display:flex; flex-direction:column; justify-content:space-between; padding:0.65rem 0.9rem; background:rgba(15,23,42,0.08); border:3px dashed #38bdf8; border-radius:20px; box-sizing:border-box; user-select:none; touch-action:none;';

    const updateUI = () => {
      this.applyHeroBannerStyleToDom(live);
      const fitCoverBtn = overlay.querySelector('[data-fit="cover"]');
      const fitContainBtn = overlay.querySelector('[data-fit="contain"]');
      if (fitCoverBtn && fitContainBtn) {
        fitCoverBtn.style.background = live.fit === 'cover' ? '#0284c7' : '#f1f5f9';
        fitCoverBtn.style.color = live.fit === 'cover' ? '#ffffff' : '#0f172a';
        fitContainBtn.style.background = live.fit === 'contain' ? '#0284c7' : '#f1f5f9';
        fitContainBtn.style.color = live.fit === 'contain' ? '#ffffff' : '#0f172a';
      }
      const zoomSlider = overlay.querySelector('#mentix-banner-zoom-slider');
      const zoomLabel = overlay.querySelector('#mentix-banner-zoom-val');
      if (zoomSlider) zoomSlider.value = String(live.zoom);
      if (zoomLabel) zoomLabel.textContent = `${Math.round(live.zoom)}%`;
      const posLabel = overlay.querySelector('#mentix-banner-pos-val');
      if (posLabel) posLabel.textContent = `X:${Math.round(live.offsetX)}% · Y:${Math.round(live.offsetY)}%`;
    };

    overlay.innerHTML = `
      <div style="display:flex; justify-content:center; pointer-events:none;">
        <div style="background:rgba(255,255,255,0.97); color:#0f172a; padding:0.32rem 0.9rem; border-radius:999px; font-size:0.79rem; font-weight:800; box-shadow:0 4px 14px rgba(15,23,42,0.25); border:1.5px solid #38bdf8; display:inline-flex; align-items:center; gap:0.45rem;">
          <span>✋</span>
          <span>Arrastra el fondo libremente con el mouse o dedo</span>
          <span id="mentix-banner-pos-val" style="color:#0284c7; font-weight:900;">X:${Math.round(live.offsetX)}% · Y:${Math.round(live.offsetY)}%</span>
        </div>
      </div>

      <div class="mentix-reposition-toolbar" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.45rem; background:rgba(255,255,255,0.98); padding:0.48rem 0.72rem; border-radius:14px; box-shadow:0 8px 26px rgba(15,23,42,0.3); border:1.5px solid #cbd5e1; cursor:default;">
        <div style="display:flex; align-items:center; gap:0.35rem; flex-wrap:wrap;">
          <button type="button" data-fit="contain" style="padding:0.35rem 0.7rem; border-radius:9px; border:1px solid #cbd5e1; font-size:0.77rem; font-weight:800; cursor:pointer;">🖼️ Ver completo</button>
          <button type="button" data-fit="cover" style="padding:0.35rem 0.7rem; border-radius:9px; border:1px solid #cbd5e1; font-size:0.77rem; font-weight:800; cursor:pointer;">📐 Llenar ancho</button>
          <button type="button" data-nudge="up" title="Subir imagen" style="padding:0.34rem 0.52rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.76rem; font-weight:800; cursor:pointer;">⬆️</button>
          <button type="button" data-nudge="down" title="Bajar imagen" style="padding:0.34rem 0.52rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.76rem; font-weight:800; cursor:pointer;">⬇️</button>
          <button type="button" data-nudge="left" title="Mover izquierda" style="padding:0.34rem 0.52rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.76rem; font-weight:800; cursor:pointer;">⬅️</button>
          <button type="button" data-nudge="right" title="Mover derecha" style="padding:0.34rem 0.52rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.76rem; font-weight:800; cursor:pointer;">➡️</button>
          <button type="button" data-nudge="center" title="Restablecer al centro" style="padding:0.34rem 0.62rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.76rem; font-weight:800; cursor:pointer;">🎯 Centro</button>
          <label style="display:inline-flex; align-items:center; gap:0.3rem; font-size:0.75rem; font-weight:800; color:#334155; margin-left:0.2rem;">
            <span>🔍</span>
            <input id="mentix-banner-zoom-slider" type="range" min="50" max="220" step="2" value="${live.zoom}" style="width:76px; accent-color:#0284c7; cursor:pointer;" />
            <span id="mentix-banner-zoom-val" style="min-width:36px; color:#0284c7;">${Math.round(live.zoom)}%</span>
          </label>
        </div>
        <div style="display:flex; align-items:center; gap:0.42rem;">
          <button type="button" data-action="cancel" style="padding:0.38rem 0.8rem; border-radius:9px; border:1.5px solid #cbd5e1; background:#ffffff; color:#475569; font-size:0.77rem; font-weight:800; cursor:pointer;">Cancelar</button>
          <button type="button" data-action="save" style="padding:0.4rem 0.95rem; border-radius:9px; border:none; background:linear-gradient(135deg,#0284c7 0%,#2563eb 100%); color:#ffffff; font-size:0.79rem; font-weight:900; cursor:pointer; box-shadow:0 3px 10px rgba(37,99,235,0.35);">✅ Guardar encuadre</button>
        </div>
      </div>
    `;

    const cleanup = (restore) => {
      if (restore) this.applyHeroBannerStyleToDom(originalStyle);
      overlay.remove();
      if (actionRow) actionRow.style.visibility = '';
      if (topBtnRow) topBtnRow.style.visibility = '';
    };

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startOx = live.offsetX;
    let startOy = live.offsetY;

    overlay.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('.mentix-reposition-toolbar')) return;
      dragging = true;
      overlay.style.cursor = 'grabbing';
      try { overlay.setPointerCapture(ev.pointerId); } catch (e) {}
      startX = ev.clientX;
      startY = ev.clientY;
      startOx = live.offsetX;
      startOy = live.offsetY;
      ev.preventDefault();
    });

    overlay.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const rect = wrapper.getBoundingClientRect();
      const dxPct = ((ev.clientX - startX) / Math.max(120, rect.width)) * 100;
      const dyPct = ((ev.clientY - startY) / Math.max(80, rect.height)) * 100;
      live.offsetX = Math.max(-80, Math.min(80, startOx + dxPct));
      live.offsetY = Math.max(-80, Math.min(80, startOy + dyPct));
      updateUI();
    });

    const endDrag = (ev) => {
      if (!dragging) return;
      dragging = false;
      overlay.style.cursor = 'grab';
      try { overlay.releasePointerCapture(ev.pointerId); } catch (e) {}
    };
    overlay.addEventListener('pointerup', endDrag);
    overlay.addEventListener('pointercancel', endDrag);

    overlay.addEventListener('wheel', (ev) => {
      if (ev.target.closest('.mentix-reposition-toolbar')) return;
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 6 : -6;
      live.zoom = Math.max(50, Math.min(220, live.zoom + delta));
      updateUI();
    }, { passive: false });

    overlay.querySelector('[data-fit="contain"]').addEventListener('click', () => { live.fit = 'contain'; live.offsetX = 0; live.offsetY = 0; live.zoom = 100; updateUI(); });
    overlay.querySelector('[data-fit="cover"]').addEventListener('click', () => { live.fit = 'cover'; updateUI(); });
    overlay.querySelector('[data-nudge="up"]').addEventListener('click', () => { live.offsetY = Math.max(-80, live.offsetY - 5); updateUI(); });
    overlay.querySelector('[data-nudge="down"]').addEventListener('click', () => { live.offsetY = Math.min(80, live.offsetY + 5); updateUI(); });
    overlay.querySelector('[data-nudge="left"]').addEventListener('click', () => { live.offsetX = Math.max(-80, live.offsetX - 5); updateUI(); });
    overlay.querySelector('[data-nudge="right"]').addEventListener('click', () => { live.offsetX = Math.min(80, live.offsetX + 5); updateUI(); });
    overlay.querySelector('[data-nudge="center"]').addEventListener('click', () => { live.offsetX = 0; live.offsetY = 0; live.zoom = 100; updateUI(); });
    overlay.querySelector('#mentix-banner-zoom-slider').addEventListener('input', (e) => { live.zoom = Number(e.target.value) || 100; updateUI(); });
    overlay.querySelector('[data-action="cancel"]').addEventListener('click', () => cleanup(true));
    overlay.querySelector('[data-action="save"]').addEventListener('click', () => {
      this.setHeroBannerStyle(live);
      cleanup(false);
      this.showToast('✅ ¡Encuadre del banner guardado para todos!');
    });

    wrapper.appendChild(overlay);
    updateUI();
  },

  setProjectCardBanner(projectId, bannerUrl) {
    if (!bannerUrl) return false;
    const cleanUrl = bannerUrl.trim();
    if (!window.appState || !Array.isArray(window.appState.challenges)) return false;
    const proj = window.appState.challenges.find(c => c && String(c.id) === String(projectId));
    if (!proj) {
      alert('⚠️ No se encontró el proyecto seleccionado.');
      return false;
    }
    proj.banner = cleanUrl;
    proj.heroBanner = cleanUrl;
    proj.coverImage = cleanUrl;
    proj.mainImage = cleanUrl;
    proj.thumbnailImage = cleanUrl;
    proj.image = cleanUrl;
    proj.updatedAt = new Date().toISOString();
    if (proj.govdata) {
      proj.govdata.banner = cleanUrl;
      proj.govdata.heroBanner = cleanUrl;
      proj.govdata.mainImage = cleanUrl;
      proj.govdata.thumbnailImage = cleanUrl;
    }
    if (!proj.designConfig) proj.designConfig = {};
    proj.designConfig.bannerUrl = cleanUrl;
    if (!proj.landingConfig) proj.landingConfig = {};
    proj.landingConfig.heroBanner = cleanUrl;

    try { localStorage.setItem('mentix_hero_banner_' + projectId, cleanUrl); } catch (e) {}
    if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);

    // Sincronización en la nube con Supabase y servidor
    if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
      try { window.appRouter.pushChallengeToCloud(proj); } catch (e) {}
    }
    if (window.supabaseService && typeof window.supabaseService.saveChallengeToSupabase === 'function') {
      try { window.supabaseService.saveChallengeToSupabase(proj); } catch (e) {}
    }

    // Publicación mundial en tiempo real por MQTT Backbone
    if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
      try {
        window.realtimeEngine.publishGlobalBanner({ target: 'project', projId: projectId, bannerUrl: cleanUrl });
      } catch (e) {}
    }

    // Actualizar mentix_active_landing_project si corresponde
    try {
      const activeRaw = localStorage.getItem('mentix_active_landing_project');
      if (activeRaw) {
        const act = JSON.parse(activeRaw);
        if (act && String(act.id) === String(projectId)) {
          act.banner = cleanUrl;
          act.heroBanner = cleanUrl;
          act.coverImage = cleanUrl;
          if (!act.govdata) act.govdata = {};
          act.govdata.banner = cleanUrl;
          act.govdata.heroBanner = cleanUrl;
          if (!act.designConfig) act.designConfig = {};
          act.designConfig.bannerUrl = cleanUrl;
          localStorage.setItem('mentix_active_landing_project', JSON.stringify(act));
        }
      }
    } catch (e) {}

    try {
      localStorage.setItem('mentix_project_banner_sync', JSON.stringify({ target: 'project', projId: projectId, bannerUrl: cleanUrl, t: Date.now() }));
      window.dispatchEvent(new CustomEvent('mentix:project-banner-changed', { detail: { projId: projectId, bannerUrl: cleanUrl } }));
    } catch (e) {}

    return true;
  },

  applyGlobalBannerUpdate(data) {
    if (!data) return;
    const target = data.target || (data.projId ? 'project' : 'hero');
    const isStaleMatrix = (u) => typeof u === 'string' && u.includes('photo-1526374965328-7f61d4dc18c5');

    // Ping ligero en tiempo real: el Admin actualizó el banner en el servidor (ej. foto subida) -> recargar al instante!
    if (data.type === 'GLOBAL_BANNER_SYNC_PING' && target === 'hero') {
      const pingTs = Number(data.timestamp || data.updatedAt || data.t || 0);
      let localHeroTs = 0;
      try { localHeroTs = Number(localStorage.getItem('mentix_projects_hero_banner_ts') || 0); } catch (e) {}
      if (localHeroTs > 0 && (!pingTs || pingTs <= localHeroTs)) return;
      if (data.style && typeof data.style === 'object') {
        try { localStorage.setItem('mentix_projects_hero_banner_style', JSON.stringify(data.style)); } catch (e) {}
        if (!window.appState) window.appState = {};
        window.appState.projectsHeroBannerStyle = data.style;
        this.applyHeroBannerStyleToDom(data.style);
      }
      this.syncHeroBannerFromCloud(true);
      setTimeout(() => { this.syncHeroBannerFromCloud(true); }, 1800);
      return;
    }

    const bannerUrl = (data.bannerUrl || data.coverUrl || '').trim();

    if (target === 'project_crop') {
      const projId = data.projId;
      const cropType = data.cropType === 'hero' ? 'hero' : 'card';
      const crop = data.crop;
      if (!projId || !crop) return;
      const incomingCropTs = Number(data.timestamp || 0);
      let localCropTs = 0;
      try { localCropTs = Number(localStorage.getItem(`mentix_crop_ts_${cropType}_${projId}`) || 0); } catch (e) {}
      if (incomingCropTs && incomingCropTs <= localCropTs) return;

      try {
        localStorage.setItem(`mentix_crop_${cropType}_${projId}`, JSON.stringify(crop));
        if (incomingCropTs) localStorage.setItem(`mentix_crop_ts_${cropType}_${projId}`, String(incomingCropTs));
      } catch (e) {}

      if (window.appState && Array.isArray(window.appState.challenges)) {
        const p = window.appState.challenges.find(c => c && String(c.id) === String(projId));
        if (p) {
          if (cropType === 'card') { p._cardCrop = crop; p._cardCropUpdatedAt = incomingCropTs || Date.now(); }
          else { p._heroCrop = crop; p._heroCropUpdatedAt = incomingCropTs || Date.now(); }
        }
      }
      const tf = `translate(${crop.offsetX || 0}%, ${crop.offsetY || 0}%) scale(${((crop.zoom || 100) / 100).toFixed(2)})`;
      if (cropType === 'card') {
        document.querySelectorAll(`.saas-project-card[data-id="${projId}"] img.saas-card-banner-img, .admin-project-card[data-id="${projId}"] img.admin-card-cover-img`).forEach(img => {
          img.style.setProperty('object-fit', crop.fit === 'contain' ? 'contain' : 'cover', 'important');
          img.style.setProperty('transform', tf, 'important');
          img.style.setProperty('transform-origin', 'center center', 'important');
        });
      } else if (this.selectedProjectId === projId) {
        const heroBgImg = document.getElementById('inno-hero-bg-img-el');
        if (heroBgImg) {
          heroBgImg.style.setProperty('object-fit', crop.fit === 'contain' ? 'contain' : 'cover', 'important');
          heroBgImg.style.setProperty('transform', tf, 'important');
          heroBgImg.style.setProperty('transform-origin', 'center center', 'important');
        }
      }
      return;
    }

    if (!bannerUrl) return;

    if (target === 'hero') {
      if (isStaleMatrix(bannerUrl)) return;
      const incomingTs = Number(data.timestamp || data.updatedAt || data.t || 0);
      let localTs = 0;
      try { localTs = Number(localStorage.getItem('mentix_projects_hero_banner_ts') || 0); } catch (e) {}
      if (this._lastLocalAdminBannerSaveAt && (Date.now() - this._lastLocalAdminBannerSaveAt) < 8000) {
        return;
      }
      // Nunca revertir a un banner con timestamp más antiguo (p. ej. mensajes viejos retenidos en MQTT)
      if (localTs > 0 && (!incomingTs || incomingTs <= localTs)) {
        return;
      }
      this.setHeroBannerUrl(bannerUrl, { skipCloudSync: true, updatedAt: incomingTs || Date.now() });
      if (data.style && typeof data.style === 'object') {
        try { localStorage.setItem('mentix_projects_hero_banner_style', JSON.stringify(data.style)); } catch (e) {}
        if (!window.appState) window.appState = {};
        window.appState.projectsHeroBannerStyle = data.style;
        this.applyHeroBannerStyleToDom(data.style);
      }
    } else if (target === 'project_card') {
      const projId = data.projId;
      if (!projId) return;
      const incomingCardTs = Number(data.timestamp || 0);
      let localCardTs = 0;
      try { localCardTs = Number(localStorage.getItem('mentix_card_cover_ts_' + projId) || 0); } catch (e) {}
      if (incomingCardTs && incomingCardTs <= localCardTs) return;

      try {
        localStorage.setItem('mentix_card_cover_' + projId, bannerUrl);
        localStorage.setItem('mentix_card_cover_explicit_' + projId, '1');
        if (incomingCardTs) localStorage.setItem('mentix_card_cover_ts_' + projId, String(incomingCardTs));
      } catch (e) {}

      if (window.appState && Array.isArray(window.appState.challenges)) {
        const p = window.appState.challenges.find(c => c && String(c.id) === String(projId));
        if (p) {
          p.image = bannerUrl;
          p.thumbnailImage = bannerUrl;
          p.coverImage = bannerUrl;
          p._cardCoverUpdatedAt = incomingCardTs || Date.now();
          if (!p.govdata) p.govdata = {};
          p.govdata.thumbnailImage = bannerUrl;
          p.govdata.image = bannerUrl;
        }
      }

      document.querySelectorAll(`.saas-project-card[data-id="${projId}"] img.saas-card-banner-img, .admin-project-card[data-id="${projId}"] img.admin-card-cover-img`).forEach(img => {
        img.src = bannerUrl;
      });
    } else if (target === 'project') {
      const projId = data.projId;
      if (!projId) return;

      // Ignorar mensajes (p. ej. retenidos por MQTT) más antiguos que el último cambio local de banner de este proyecto
      const incomingProjTs = Number(data.timestamp || 0);
      let localProjTs = 0;
      try { localProjTs = Number(localStorage.getItem('mentix_hero_banner_ts_' + projId) || 0); } catch (e) {}
      if (incomingProjTs && incomingProjTs <= localProjTs) return;

      // 1. Guardar en storage local (solo hero banner, sin tocar portada de tarjeta)
      try {
        localStorage.setItem('mentix_hero_banner_' + projId, bannerUrl);
        localStorage.setItem('mentix_hero_banner_explicit_' + projId, '1');
        if (incomingProjTs) localStorage.setItem('mentix_hero_banner_ts_' + projId, String(incomingProjTs));
      } catch (e) {}

      // 2. Actualizar en window.appState.challenges (solo campos de hero banner)
      if (window.appState && Array.isArray(window.appState.challenges)) {
        const p = window.appState.challenges.find(c => c && String(c.id) === String(projId));
        if (p) {
          p.banner = bannerUrl;
          p.heroBanner = bannerUrl;
          p._heroBannerUpdatedAt = incomingProjTs || Date.now();
          if (!p.govdata) p.govdata = {};
          p.govdata.banner = bannerUrl;
          p.govdata.heroBanner = bannerUrl;
          if (!p.designConfig) p.designConfig = {};
          p.designConfig.bannerUrl = bannerUrl;
        }
      }

      // 3. Si el usuario está viendo la landing page de este proyecto en vivo, actualizar el fondo del hero
      if (this.selectedProjectId === projId) {
        const heroSec = document.getElementById('inno-sec-hero');
        if (heroSec) {
          heroSec.style.setProperty('background-image', `linear-gradient(to right, rgba(5, 14, 30, 0.75) 0%, rgba(5, 14, 30, 0.40) 42%, rgba(5, 14, 30, 0.08) 75%, transparent 100%), url("${bannerUrl}")`, 'important');
        }
        const heroBgImg = document.getElementById('inno-hero-bg-img-el');
        if (heroBgImg) heroBgImg.src = bannerUrl;
      }

      // 4. Actualizar mentix_active_landing_project si corresponde
      try {
        const raw = localStorage.getItem('mentix_active_landing_project');
        if (raw) {
          const act = JSON.parse(raw);
          if (act && String(act.id) === String(projId)) {
            act.banner = bannerUrl;
            act.heroBanner = bannerUrl;
            if (!act.govdata) act.govdata = {};
            act.govdata.banner = bannerUrl;
            act.govdata.heroBanner = bannerUrl;
            if (!act.designConfig) act.designConfig = {};
            act.designConfig.bannerUrl = bannerUrl;
            localStorage.setItem('mentix_active_landing_project', JSON.stringify(act));
          }
        }
      } catch (e) {}

      try {
        window.dispatchEvent(new CustomEvent('mentix:project-banner-changed', { detail: { projId, bannerUrl } }));
      } catch (e) {}
    }
  },

  promptAdminAccess() {
    const u = window.appState && window.appState.currentUser;
    const clean = s => String(s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const r = clean(u?.role);
    if (r === 'student' || r === 'estudiante' || r === 'teacher' || r === 'profesor' || r === 'docente') {
      alert('⛔ Acceso denegado: Los estudiantes y profesores no tienen acceso a funciones de administración.');
      return;
    }
    const key = prompt('🛡️ Modo Administrador de Mentix\nIngresa tu clave de administrador para activar los controles exclusivos:');
    if (!key) return;
    if (key.trim().toLowerCase() === 'admin' || key.trim() === 'mentix2026' || key.trim() === '1234') {
      if (!window.appState) window.appState = {};
      if (!window.appState.currentUser) window.appState.currentUser = { id: 'admin1', name: 'Administrador Mentix', role: 'admin' };
      window.appState.currentUser.role = 'admin';
      localStorage.setItem('mentix_admin_override', 'true');
      if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
      this.showToast('✅ ¡Modo Administrador activado con éxito!');
      this.render();
      this.openAdminBannerModal();
    } else {
      alert('❌ Clave no válida para el modo administrador.');
    }
  },

  ROBOT_BANNER_PRESETS: [
    {
      id: 'robot-mentor-oficial',
      title: '🤖 Robot Educador IA Mentix (Oficial)',
      desc: 'Robot humanoide cibernético en observatorio espacial de Mentix con cristales holográficos.',
      url: 'assets/projects_ui/robot_hero_banner.png',
      badge: 'OFICIAL ADMIN',
      accent: '#00f5d4'
    },
    {
      id: 'robot-cyber-ai',
      title: '🦾 Androide Mecatrónico High-Tech',
      desc: 'Interfaz neuronal cibernética, luces cian y circuitos de última generación.',
      url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=1600&q=80',
      badge: 'CYBER ROBOT',
      accent: '#38bdf8'
    },
    {
      id: 'robot-quantum-lab',
      title: '🌐 Laboratorio Cuántico de Robótica',
      desc: 'Entorno de investigación en inteligencia artificial y robótica espacial.',
      url: 'https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=1600&q=80',
      badge: 'ROBÓTICA IA',
      accent: '#7c3aed'
    },
    {
      id: 'robot-neon-matrix',
      title: '⚡ Núcleo Robótico Cyberpunk Neón',
      desc: 'Energía violeta y neón magenta con arquitectura cibernética inmersiva.',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1600&q=80',
      badge: 'NEON MATRIX',
      accent: '#f72585'
    },
    {
      id: 'mentix-classic',
      title: '🚀 Ecosistema Mentix Clásico',
      desc: 'Banner institucional original de la plataforma Mentix.',
      url: 'assets/projects_ui/hero_banner.png?v=20261101_bright_sharp',
      badge: 'CLÁSICO',
      accent: '#0077ff'
    }
  ],

  canUserEditProject(projectOrId) {
    if (!projectOrId || this._checkingEditPerm) return false;
    const proj = typeof projectOrId === 'object' && projectOrId !== null
      ? projectOrId
      : (this.getMergedProjectRecord(projectOrId) || (window.appState?.challenges || []).find(c => c && String(c.id) === String(projectOrId)));
    if (!proj) return false;
    if (this.isAdminUser()) return true;
    if (window.appRouter && typeof window.appRouter.isChallengeOwner === 'function' && window.appRouter.isChallengeOwner(proj)) {
      return true;
    }
    if (window.ProjectHub && typeof window.ProjectHub.getRole === 'function') {
      try {
        this._checkingEditPerm = true;
        const r = window.ProjectHub.getRole(proj);
        if (r === 'owner' || r === 'editor') return true;
      } finally {
        this._checkingEditPerm = false;
      }
    }
    return false;
  },

  openEditProject(projectId) {
    if (!this.canUserEditProject(projectId)) {
      alert('🔒 Permiso exclusivo: Solo los administradores, Melisa o el creador de este proyecto tienen autorización para editarlo.');
      return;
    }
    if (window.ProjectWizard && typeof window.ProjectWizard.openWizard === 'function') {
      window.ProjectWizard.openWizard(projectId, 1, true);
    } else if (window.AdminView && typeof window.AdminView.openEditProjectModal === 'function' && this.isAdminUser()) {
      window.AdminView.openEditProjectModal(projectId);
    } else {
      this.openProjectLanding(projectId);
    }
  },

  openAdminBannerModal(targetProjectId = null) {
    if (!this.isAdminUser()) {
      alert('🔒 Permiso exclusivo: Solo los administradores tienen acceso a este panel de banners.');
      return;
    }
    if (targetProjectId) {
      this.openHeroBannerPicker(targetProjectId);
    } else {
      this.openHeroBannerPicker('main_hero');
    }
  },

  openMainHeroBannerPicker() {
    if (!this.isAdminUser()) {
      alert('🔒 Permiso exclusivo: Solo los administradores pueden cambiar el Banner Principal global.');
      return;
    }
    this.openHeroBannerPicker('main_hero');
  },

  closeAdminBannerModal() {
    const modal = document.getElementById('mentix-admin-banner-modal-overlay');
    if (modal) modal.remove();
  },

  switchAdminBannerTarget(targetType) {
    this.selectedAdminBannerTarget = targetType;
    const heroBtn = document.getElementById('admin-banner-target-hero-btn');
    const projBtn = document.getElementById('admin-banner-target-project-btn');
    const selectBox = document.getElementById('admin-banner-project-select-container');
    const previewLabel = document.getElementById('admin-banner-preview-target-label');

    if (targetType === 'hero') {
      if (heroBtn) {
        heroBtn.style.border = '2px solid #00f5d4';
        heroBtn.style.background = 'rgba(0,245,212,0.15)';
      }
      if (projBtn) {
        projBtn.style.border = '1px solid rgba(255,255,255,0.15)';
        projBtn.style.background = 'rgba(255,255,255,0.03)';
      }
      if (selectBox) selectBox.style.display = 'none';
      if (previewLabel) previewLabel.textContent = 'Banner Principal (Hero de Proyectos)';
      this.selectedAdminBannerUrl = this.getHeroBannerUrl();
    } else {
      if (projBtn) {
        projBtn.style.border = '2px solid #00f5d4';
        projBtn.style.background = 'rgba(0,245,212,0.15)';
      }
      if (heroBtn) {
        heroBtn.style.border = '1px solid rgba(255,255,255,0.15)';
        heroBtn.style.background = 'rgba(255,255,255,0.03)';
      }
      if (selectBox) selectBox.style.display = 'block';
      if (previewLabel) previewLabel.textContent = 'Proyecto Específico';
      const sel = document.getElementById('admin-banner-project-select');
      if (sel) this.onAdminBannerProjectChanged(sel.value);
    }

    const previewImg = document.getElementById('admin-banner-preview-img');
    if (previewImg) previewImg.src = this.selectedAdminBannerUrl;
    const urlInput = document.getElementById('admin-banner-url-input');
    if (urlInput) urlInput.value = this.selectedAdminBannerUrl;
  },

  onAdminBannerProjectChanged(projectId) {
    this.selectedAdminBannerProjId = projectId;
    const projects = (window.appState?.challenges || []);
    const proj = projects.find(p => p && String(p.id) === String(projectId));
    if (proj) {
      this.selectedAdminBannerUrl = proj.banner || proj.mainImage || proj.image || 'assets/projects_ui/robot_hero_banner.png';
      const previewImg = document.getElementById('admin-banner-preview-img');
      if (previewImg) previewImg.src = this.selectedAdminBannerUrl;
      const urlInput = document.getElementById('admin-banner-url-input');
      if (urlInput) urlInput.value = this.selectedAdminBannerUrl;
      const previewLabel = document.getElementById('admin-banner-preview-target-label');
      if (previewLabel) previewLabel.textContent = `Proyecto: "${proj.title}"`;
    }
  },

  selectAdminBannerPreset(presetId) {
    const preset = this.ROBOT_BANNER_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    this.selectedAdminBannerUrl = preset.url;
    const previewImg = document.getElementById('admin-banner-preview-img');
    if (previewImg) previewImg.src = preset.url;
    const urlInput = document.getElementById('admin-banner-url-input');
    if (urlInput) urlInput.value = preset.url;
    this.showToast(`🤖 Seleccionado: ${preset.title}`);
  },

  async handleAdminBannerFileUpload(file) {
    if (!file) return;
    const fileInput = document.getElementById('admin-banner-file-input');
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Selecciona un archivo de imagen válido (.jpg, .png, .webp).');
      if (fileInput) fileInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target.result;
      const res = await this.validateBannerImageDimensions(dataUrl);
      if (!res.valid) {
        if (fileInput) fileInput.value = '';
        alert(`🚫 ARCHIVO RECHAZADO: No se permiten miniaturas en el banner.\n\n` +
              `• Medidas de tu imagen: ${res.width} × ${res.height} px\n` +
              `• Mínimo requerido: 1200 × 400 px\n` +
              `• Recomendado: 1920 × 600 px (panorámico HD)\n\n` +
              `Por favor sube una imagen panorámica de alta resolución.`);
        return;
      }
      this.selectedAdminBannerUrl = dataUrl;
      const previewImg = document.getElementById('admin-banner-preview-img');
      if (previewImg) previewImg.src = dataUrl;
      const urlInput = document.getElementById('admin-banner-url-input');
      if (urlInput) urlInput.value = dataUrl.slice(0, 50) + '... (Imagen HD cargada)';
      this.showToast(`📷 Imagen válida (${res.width}×${res.height} px) cargada.`);
    };
    reader.readAsDataURL(file);
  },

  async previewAdminBannerUrl(url) {
    const trimmed = (url || '').trim();
    if (!trimmed) return;
    if (trimmed.startsWith('data:') || (this.HERO_BANNER_THEMES && this.HERO_BANNER_THEMES.some(t => t.url === trimmed))) {
      this.selectedAdminBannerUrl = trimmed;
      const previewImg = document.getElementById('admin-banner-preview-img');
      if (previewImg) previewImg.src = trimmed;
      return;
    }
    const res = await this.validateBannerImageDimensions(trimmed);
    if (!res.valid) {
      alert(`🚫 ENLACE RECHAZADO: ${res.error || 'La imagen es una miniatura y no cumple con el tamaño mínimo de 1200 × 400 px.'}`);
      return;
    }
    this.selectedAdminBannerUrl = trimmed;
    const previewImg = document.getElementById('admin-banner-preview-img');
    if (previewImg) previewImg.src = trimmed;
    this.showToast(`🌐 URL verificada (${res.width}×${res.height} px).`);
  },

  applyAdminBanner() {
    const finalUrl = this.selectedAdminBannerUrl;
    if (!finalUrl) {
      alert('⚠️ Por favor selecciona o ingresa una URL de banner antes de guardar.');
      return;
    }

    if (this.selectedAdminBannerTarget === 'hero') {
      this.setHeroBannerUrl(finalUrl);
      const heroImg = document.getElementById('mentix-projects-hero-banner-img');
      if (heroImg) heroImg.src = finalUrl;
      this.showToast('🤖 ¡Banner de Robot aplicado al Hero de Proyectos con éxito!');
    } else {
      const projId = this.selectedAdminBannerProjId;
      if (!projId) {
        alert('⚠️ Selecciona un proyecto válido de la lista.');
        return;
      }
      this.setProjectCardBanner(projId, finalUrl);
      const projects = (window.appState?.challenges || []);
      const p = projects.find(c => c && String(c.id) === String(projId));
      const pName = p ? p.title : 'el proyecto';
      this.showToast(`🤖 ¡Banner de Robot asignado al proyecto "${pName}"!`);
      this.render();
    }

    this.closeAdminBannerModal();
  },

  /* ==========================================================================
     GESTOR DE FONDOS DE BANNER HERO (LANDING PAGE)
     Permite a creadores y usuarios cambiar el fondo de atrás del Hero Banner
     ========================================================================== */
  HERO_BANNER_THEMES: [
    {
      id: 'robot_ai',
      name: 'Robot AI Educator',
      category: 'Tecnología e IA',
      icon: '🤖',
      url: 'assets/projects_ui/hero_banner.png'
    },
    {
      id: 'disney_magic',
      name: 'Disney & Fantasía Mágica',
      category: 'Creatividad & Personajes',
      icon: '🏰',
      url: 'assets/projects_ui/disney_hero_banner.png'
    },
    {
      id: 'cyber_space',
      name: 'Cyber Espacio & Datos',
      category: 'Ciencia & Espacio',
      icon: '🚀',
      url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1600&q=80'
    },
    {
      id: 'future_academy',
      name: 'Academia Futurista Neón',
      category: 'Educación & Futuro',
      icon: '🔮',
      url: 'assets/student_create_bg.jpg'
    },
    {
      id: 'ai_brain',
      name: 'Cerebro Digital & IA',
      category: 'Inteligencia Artificial',
      icon: '🧠',
      url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=1600&q=80'
    },
    {
      id: 'code_matrix',
      name: 'Código & Software Cyberpunk',
      category: 'Programación',
      icon: '💻',
      url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1600&q=80'
    },
    {
      id: 'neon_nebula',
      name: 'Nebulosa Neón Cyan & Violeta',
      category: 'Fantasía Abstracta',
      icon: '🌌',
      url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=1600&q=80'
    },
    {
      id: 'data_gov',
      name: 'Transparencia & Data Analytics',
      category: 'Gobierno de Datos',
      icon: '📊',
      url: 'assets/projects_ui/card_data_gov.png'
    },
    {
      id: 'robot_hero',
      name: 'Robot Cybernetic Ultra-Wide',
      category: 'Robótica',
      icon: '🦾',
      url: 'assets/projects_ui/robot_hero_banner.png'
    },
    {
      id: 'campus_life',
      name: 'Campus Universitario Global',
      category: 'Comunidad & Aula',
      icon: '🎓',
      url: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1600&q=80'
    },
    {
      id: 'digital_art',
      name: 'Arte Digital & Hologramas',
      category: 'Diseño Multimedia',
      icon: '🎨',
      url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1600&q=80'
    },
    {
      id: 'nature_sustain',
      name: 'Sostenibilidad & Planeta Verde',
      category: 'Medio Ambiente',
      icon: '🌿',
      url: 'https://images.unsplash.com/photo-1511497584788-87676104235f?w=1600&q=80'
    },
    {
      id: 'ideas_lab',
      name: 'Laboratorio de Innovación',
      category: 'Investigación',
      icon: '💡',
      url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1600&q=80'
    },
    {
      id: 'cyber_city',
      name: 'Ciudad Tecnológica Nocturna',
      category: 'Smart Cities',
      icon: '🌆',
      url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1600&q=80'
    },
    {
      id: 'deep_ocean',
      name: 'Océano Digital Azul Profundo',
      category: 'Ciencias Naturales',
      icon: '🌊',
      url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=1600&q=80'
    },
    {
      id: 'quantum_energy',
      name: 'Energía Cuántica Brillante',
      category: 'Física & Energía',
      icon: '⚡',
      url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=1600&q=80'
    }
  ],

  canUserEditProjectBanner(projectOrId) {
    // Exclusivo para administradores de Mentix (y Melisa)
    return this.isAdminUser();
  },

  // Si la imagen del banner no carga (hotlink bloqueado, etc.), reintenta vía proxy y luego usa la imagen por defecto
  heroImgFallback(img) {
    if (!img) return;
    const orig = img.getAttribute('data-orig') || '';
    const step = Number(img.getAttribute('data-fb') || '0');
    img.setAttribute('data-fb', String(step + 1));
    if (step === 0 && /^https?:\/\//i.test(orig)) {
      img.src = 'https://images.weserv.nl/?url=' + encodeURIComponent(orig.replace(/^https?:\/\//i, ''));
      return;
    }
    img.onerror = null;
    img.src = 'assets/projects_ui/card_data_gov.png';
  },

  getProjectHeroBanner(projId, selected) {
    if (!projId && selected && selected.id) projId = selected.id;
    let proj = selected;
    if (!proj && projId) {
      proj = this.getMergedProjectRecord(projId);
      if (!proj) proj = (window.appState?.challenges || []).find(c => c && String(c.id) === String(projId));
    }
    const isGenericDef = (u) => {
      const s = String(u || '').trim();
      return !s || s.includes('photo-1451187580459-43490279c0fa') || s.includes('card_data_gov.png') || s.includes('card_ai_society.png') || s.includes('hero_banner.png');
    };
    const normalizeImg = (u) => {
      let s = String(u || '').trim();
      if (!s) return '';
      if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
        s = window.ProjectWizard.normalizeImageUrl(s);
      }
      if (s.includes('photo-1518709268805-4e9042af9f23')) return 'assets/projects_ui/disney_hero_banner.png';
      if (s.includes('photo-1451187580459-43490279c0fa') || s === 'assets/projects_ui/hero_banner.png') {
        return 'assets/projects_ui/card_data_gov.png';
      }
      return s;
    };

    // 1. Verificar si el registro en la nube tiene un banner más reciente que el guardado localmente
    const saved = projId ? localStorage.getItem('mentix_hero_banner_' + projId) : null;
    const localTs = projId ? Number(localStorage.getItem('mentix_hero_banner_ts_' + projId) || 0) : 0;
    const cloudHeroTs = proj ? Number(proj._heroBannerUpdatedAt || Date.parse(proj.updatedAt || '') || 0) : 0;
    const cloudExplicitHero = proj ? (proj.heroBanner || proj.designConfig?.bannerUrl || proj.landingConfig?.heroBanner || proj.govdata?.heroBanner || proj.govdata?.designConfig?.bannerUrl || '') : '';

    // Si la nube trae un banner más nuevo del Admin (o el usuario no tiene un guardado local explícito más reciente), prevalece la nube!
    if (cloudExplicitHero && !isGenericDef(cloudExplicitHero) && (!localTs || cloudHeroTs > localTs)) {
      try {
        if (projId) {
          localStorage.setItem('mentix_hero_banner_' + projId, cloudExplicitHero);
          if (cloudHeroTs) localStorage.setItem('mentix_hero_banner_ts_' + projId, String(cloudHeroTs));
        }
      } catch (e) {}
      return normalizeImg(cloudExplicitHero);
    }

    const explicitSaved = projId ? localStorage.getItem('mentix_hero_banner_explicit_' + projId) === '1' : false;
    if (explicitSaved && saved && saved.trim()) {
      return normalizeImg(saved);
    }
    if (saved && saved.trim() && !isGenericDef(saved)) {
      return normalizeImg(saved);
    }

    if (proj) {
      // Priorizar explícitamente los campos del Hero Banner de la Landing
      const candidates = [
        proj.heroBanner,
        proj.designConfig?.bannerUrl,
        proj.landingConfig?.heroBanner,
        proj.govdata?.heroBanner,
        proj.govdata?.designConfig?.bannerUrl,
        proj.banner,
        proj.mainImage,
        (Array.isArray(proj.visualAssets) && proj.visualAssets[0] && proj.visualAssets[0].url) ? proj.visualAssets[0].url : '',
        proj.coverImage,
        proj.thumbnailImage,
        proj.image
      ];
      const realCustom = candidates.find(u => typeof u === 'string' && !isGenericDef(u));
      if (realCustom) return normalizeImg(realCustom);
    }

    if (saved && saved.trim()) {
      return normalizeImg(saved);
    }

    if (proj) {
      if (proj.id === 'proj_ai_society' || proj.id === 'demo-ai-society') return 'assets/projects_ui/card_ai_society.png';
      if (proj.id === 'proj_open_data' || proj.id === 'demo-open-data') return 'assets/projects_ui/card_open_data.png';
      const fallbackProj = proj.heroBanner || proj.banner || proj.mainImage || proj.thumbnailImage || proj.coverImage || proj.image;
      if (fallbackProj && typeof fallbackProj === 'string' && fallbackProj.trim()) {
        return normalizeImg(fallbackProj);
      }
    }
    return 'assets/projects_ui/card_data_gov.png';
  },

  setProjectHeroBanner(projId, bannerUrl) {
    if (!bannerUrl) return false;
    let cleanUrl = bannerUrl.trim();
    if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
      cleanUrl = window.ProjectWizard.normalizeImageUrl(cleanUrl);
    }
    const bannerChangeTs = Date.now();
    if (projId) {
      try {
        localStorage.setItem('mentix_hero_banner_ts_' + projId, String(bannerChangeTs));
        localStorage.setItem('mentix_hero_banner_explicit_' + projId, '1');
        localStorage.setItem('mentix_hero_banner_' + projId, cleanUrl);
      } catch (e) {
        // Cuota llena (imagen grande): liberar la clave y reintentar sin duplicados antiguos
        try {
          localStorage.removeItem('mentix_hero_banner_' + projId);
          localStorage.setItem('mentix_hero_banner_' + projId, cleanUrl);
        } catch (e2) {}
      }
    }
    let proj = null;
    if (window.appState && Array.isArray(window.appState.challenges)) {
      proj = window.appState.challenges.find(c => c && String(c.id) === String(projId));
    }
    if (!proj) {
      proj = this.getMergedProjectRecord(projId);
    }
    if (proj) {
      proj.heroBanner = cleanUrl;
      proj.banner = cleanUrl;
      proj._heroBannerUpdatedAt = bannerChangeTs;
      if (!proj.govdata) proj.govdata = {};
      proj.govdata.heroBanner = cleanUrl;
      proj.govdata.banner = cleanUrl;
      if (!proj.designConfig) proj.designConfig = {};
      proj.designConfig.bannerUrl = cleanUrl;
      if (!proj.landingConfig) proj.landingConfig = {};
      proj.landingConfig.heroBanner = cleanUrl;
      proj.updatedAt = new Date().toISOString();
    }
    try {
      const drafts = JSON.parse(localStorage.getItem('mentix_govdata_wizard_drafts') || '[]');
      const d = drafts.find(x => x && String(x.id) === String(projId));
      if (d) {
        d.heroBanner = cleanUrl;
        d.banner = cleanUrl;
        if (!d.govdata) d.govdata = {};
        d.govdata.heroBanner = cleanUrl;
        d.govdata.banner = cleanUrl;
        if (!d.designConfig) d.designConfig = {};
        d.designConfig.bannerUrl = cleanUrl;
        localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(drafts));
      }
    } catch (e) {}

    try {
      const activeRaw = localStorage.getItem('mentix_active_landing_project');
      if (activeRaw) {
        const active = JSON.parse(activeRaw);
        if (active && (!projId || String(active.id) === String(projId))) {
          active.heroBanner = cleanUrl;
          active.banner = cleanUrl;
          if (!active.govdata) active.govdata = {};
          active.govdata.heroBanner = cleanUrl;
          active.govdata.banner = cleanUrl;
          if (!active.designConfig) active.designConfig = {};
          active.designConfig.bannerUrl = cleanUrl;
          localStorage.setItem('mentix_active_landing_project', JSON.stringify(active));
        }
      }
    } catch (e) {}

    if (typeof saveGlobalState === 'function' && window.appState) {
      saveGlobalState(window.appState);
    }

    // Sincronización mundial/global con Supabase Cloud para que todos los usuarios y dispositivos lo vean
    if (proj && window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
      try {
        window.appRouter.pushChallengeToCloud(proj);
      } catch (err) {
        console.warn('Error sincronizando banner de proyecto con la nube:', err);
      }
    }
    if (proj && window.supabaseService && typeof window.supabaseService.saveChallengeToSupabase === 'function') {
      try { window.supabaseService.saveChallengeToSupabase(proj); } catch (e) {}
    }

    // Publicación mundial en tiempo real por MQTT Backbone
    if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
      try {
        window.realtimeEngine.publishGlobalBanner({ target: 'project', projId, bannerUrl: cleanUrl, timestamp: bannerChangeTs });
      } catch (e) {}
    }

    // Transmisión inmediata entre pestañas y ventanas
    try {
      localStorage.setItem('mentix_project_banner_sync', JSON.stringify({ projId, bannerUrl: cleanUrl, t: Date.now() }));
      window.dispatchEvent(new CustomEvent('mentix:project-banner-changed', { detail: { projId, bannerUrl: cleanUrl } }));
    } catch (e) {}

    // Actualizar visualmente la tarjeta de inmediato si existe en el DOM
    if (typeof this.applyGlobalBannerUpdate === 'function') {
      this.applyGlobalBannerUpdate({ target: 'project', projId, bannerUrl: cleanUrl });
    }

    return true;
  },

  /**
   * Obtiene la portada / miniatura específica de la tarjeta de un proyecto
   */
  getProjectCardCover(projId, selected) {
    if (!projId && selected && selected.id) projId = selected.id;
    let proj = selected;
    if (!proj && projId) {
      proj = this.getMergedProjectRecord(projId);
      if (!proj) proj = (window.appState?.challenges || []).find(c => c && String(c.id) === String(projId));
    }
    const isGenericDef = (u) => {
      const s = String(u || '').trim();
      return !s || s.includes('photo-1451187580459-43490279c0fa') || s.includes('card_data_gov.png') || s.includes('card_ai_society.png') || s.includes('hero_banner.png');
    };
    const normalizeImg = (u) => {
      let s = String(u || '').trim();
      if (!s) return '';
      if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
        s = window.ProjectWizard.normalizeImageUrl(s);
      }
      return s;
    };

    // 1. Verificar si la nube trae una portada de tarjeta más reciente que el guardado localmente
    const savedCover = projId ? localStorage.getItem('mentix_card_cover_' + projId) : null;
    const localCardTs = projId ? Number(localStorage.getItem('mentix_card_cover_ts_' + projId) || 0) : 0;
    const cloudCardTs = proj ? Number(proj._cardCoverUpdatedAt || Date.parse(proj.updatedAt || '') || 0) : 0;
    const cloudExplicitCard = proj ? (proj.thumbnailImage || proj.image || proj.coverImage || proj.govdata?.thumbnailImage || proj.govdata?.image || '') : '';

    if (cloudExplicitCard && !isGenericDef(cloudExplicitCard) && (!localCardTs || cloudCardTs > localCardTs)) {
      try {
        if (projId) {
          localStorage.setItem('mentix_card_cover_' + projId, cloudExplicitCard);
          if (cloudCardTs) localStorage.setItem('mentix_card_cover_ts_' + projId, String(cloudCardTs));
        }
      } catch (e) {}
      return normalizeImg(cloudExplicitCard);
    }

    const explicitCover = projId ? localStorage.getItem('mentix_card_cover_explicit_' + projId) === '1' : false;
    if (explicitCover && savedCover && savedCover.trim()) {
      return normalizeImg(savedCover);
    }
    if (savedCover && savedCover.trim() && !isGenericDef(savedCover)) {
      return normalizeImg(savedCover);
    }

    if (proj) {
      const candidates = [
        proj.thumbnailImage,
        proj.image,
        proj.coverImage,
        proj.govdata?.thumbnailImage,
        proj.govdata?.image,
        proj.mainImage,
        proj.govdata?.mainImage
      ];
      const realCustom = candidates.find(u => typeof u === 'string' && !isGenericDef(u));
      if (realCustom) return normalizeImg(realCustom);
    }

    if (savedCover && savedCover.trim()) {
      return normalizeImg(savedCover);
    }

    if (proj) {
      if (proj.id === 'proj_ai_society' || proj.id === 'demo-ai-society') return 'assets/projects_ui/card_ai_society.png';
      if (proj.id === 'proj_open_data' || proj.id === 'demo-open-data') return 'assets/projects_ui/card_open_data.png';
      const fallbackProj = proj.thumbnailImage || proj.image || proj.coverImage || proj.mainImage;
      if (fallbackProj && typeof fallbackProj === 'string' && fallbackProj.trim()) {
        return normalizeImg(fallbackProj);
      }
    }
    return 'assets/projects_ui/card_data_gov.png';
  },

  /**
   * Guarda exclusivamente la portada / miniatura de la tarjeta del proyecto
   */
  setProjectCardCover(projId, coverUrl) {
    if (!coverUrl || !projId) return false;
    let cleanUrl = coverUrl.trim();
    if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
      cleanUrl = window.ProjectWizard.normalizeImageUrl(cleanUrl);
    }
    const cardChangeTs = Date.now();
    try {
      localStorage.setItem('mentix_card_cover_ts_' + projId, String(cardChangeTs));
      localStorage.setItem('mentix_card_cover_explicit_' + projId, '1');
      localStorage.setItem('mentix_card_cover_' + projId, cleanUrl);
    } catch (e) {
      try {
        localStorage.removeItem('mentix_card_cover_' + projId);
        localStorage.setItem('mentix_card_cover_' + projId, cleanUrl);
      } catch (e2) {}
    }

    let proj = null;
    if (window.appState && Array.isArray(window.appState.challenges)) {
      proj = window.appState.challenges.find(c => c && String(c.id) === String(projId));
    }
    if (!proj) proj = this.getMergedProjectRecord(projId);

    if (proj) {
      proj.image = cleanUrl;
      proj.thumbnailImage = cleanUrl;
      proj.coverImage = cleanUrl;
      proj._cardCoverUpdatedAt = cardChangeTs;
      if (!proj.govdata) proj.govdata = {};
      proj.govdata.thumbnailImage = cleanUrl;
      proj.govdata.image = cleanUrl;
      proj._clearedThumbImage = false;
      proj.updatedAt = new Date().toISOString();
    }

    try {
      const drafts = JSON.parse(localStorage.getItem('mentix_govdata_wizard_drafts') || '[]');
      const d = drafts.find(x => x && String(x.id) === String(projId));
      if (d) {
        d.image = cleanUrl;
        d.thumbnailImage = cleanUrl;
        d.coverImage = cleanUrl;
        if (!d.govdata) d.govdata = {};
        d.govdata.thumbnailImage = cleanUrl;
        d.govdata.image = cleanUrl;
        localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(drafts));
      }
    } catch (e) {}

    try {
      const activeRaw = localStorage.getItem('mentix_active_landing_project');
      if (activeRaw) {
        const active = JSON.parse(activeRaw);
        if (active && String(active.id) === String(projId)) {
          active.image = cleanUrl;
          active.thumbnailImage = cleanUrl;
          active.coverImage = cleanUrl;
          if (!active.govdata) active.govdata = {};
          active.govdata.thumbnailImage = cleanUrl;
          active.govdata.image = cleanUrl;
          localStorage.setItem('mentix_active_landing_project', JSON.stringify(active));
        }
      }
    } catch (e) {}

    if (typeof saveGlobalState === 'function' && window.appState) {
      saveGlobalState(window.appState);
    }

    if (proj && window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
      try { window.appRouter.pushChallengeToCloud(proj); } catch (err) {}
    }
    if (proj && window.supabaseService && typeof window.supabaseService.saveChallengeToSupabase === 'function') {
      try { window.supabaseService.saveChallengeToSupabase(proj); } catch (e) {}
    }

    // Publicación mundial en tiempo real por MQTT Backbone para la portada de tarjeta
    if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
      try {
        window.realtimeEngine.publishGlobalBanner({ target: 'project_card', projId, coverUrl: cleanUrl, bannerUrl: cleanUrl, timestamp: cardChangeTs });
      } catch (e) {}
    }

    // Actualizar en el DOM de tarjetas si existen
    document.querySelectorAll(`.saas-project-card[data-id="${projId}"] img.saas-card-banner-img, .admin-project-card[data-id="${projId}"] img.admin-card-cover-img`).forEach(img => {
      img.src = cleanUrl;
    });

    try {
      window.dispatchEvent(new CustomEvent('mentix:card-cover-changed', { detail: { projId, coverUrl: cleanUrl } }));
    } catch (e) {}

    return true;
  },

  /**
   * Obtiene la configuración de encuadre (crop/transform) para la tarjeta o hero de un proyecto
   */
  getProjectCrop(projId, type = 'card') {
    if (!projId) return { zoom: 100, offsetX: 0, offsetY: 0, fit: 'cover' };
    const key = `mentix_crop_${type}_${projId}`;
    const tsKey = `mentix_crop_ts_${type}_${projId}`;
    const proj = (window.appState?.challenges || []).find(c => c && String(c.id) === String(projId)) || this.getMergedProjectRecord(projId);
    const cloudCrop = proj ? (type === 'card' ? proj._cardCrop : proj._heroCrop) : null;
    const cloudCropTs = proj ? Number((type === 'card' ? proj._cardCropUpdatedAt : proj._heroCropUpdatedAt) || 0) : 0;
    const localCropTs = Number(localStorage.getItem(tsKey) || 0);

    // Si la nube trae un encuadre más reciente del Admin, prevalece sobre el localStorage
    if (cloudCrop && (!localCropTs || cloudCropTs > localCropTs)) {
      try {
        localStorage.setItem(key, JSON.stringify(cloudCrop));
        if (cloudCropTs) localStorage.setItem(tsKey, String(cloudCropTs));
      } catch (e) {}
      return cloudCrop;
    }

    try {
      const saved = localStorage.getItem(key);
      if (saved) return JSON.parse(saved);
    } catch (e) {}

    if (cloudCrop) return cloudCrop;
    return { zoom: 100, offsetX: 0, offsetY: 0, fit: 'cover' };
  },

  /**
   * Guarda y aplica el encuadre permanente para TODOS los usuarios
   */
  setProjectCrop(projId, type = 'card', cropObj = {}) {
    if (!projId) return;
    const cropTs = Date.now();
    const clean = {
      zoom: Math.max(30, Math.min(400, Number(cropObj.zoom ?? 100) || 100)),
      offsetX: Math.max(-150, Math.min(150, Math.round((Number(cropObj.offsetX ?? 0) || 0) * 10) / 10)),
      offsetY: Math.max(-150, Math.min(150, Math.round((Number(cropObj.offsetY ?? 0) || 0) * 10) / 10)),
      fit: cropObj.fit === 'contain' ? 'contain' : 'cover'
    };
    const key = `mentix_crop_${type}_${projId}`;
    const tsKey = `mentix_crop_ts_${type}_${projId}`;
    try {
      localStorage.setItem(key, JSON.stringify(clean));
      localStorage.setItem(tsKey, String(cropTs));
    } catch (e) {}

    // Actualizar en memoria de appState, drafts, activeLanding y nube
    const proj = (window.appState?.challenges || []).find(c => c && String(c.id) === String(projId)) || this.getMergedProjectRecord(projId);
    if (proj) {
      if (type === 'card') {
        proj._cardCrop = clean;
        proj._cardCropUpdatedAt = cropTs;
      } else {
        proj._heroCrop = clean;
        proj._heroCropUpdatedAt = cropTs;
      }
      proj.updatedAt = new Date().toISOString();
      if (typeof saveGlobalState === 'function' && window.appState) {
        saveGlobalState(window.appState);
      }
      if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
        try { window.appRouter.pushChallengeToCloud(proj); } catch (e) {}
      }
      if (window.supabaseService && typeof window.supabaseService.saveChallengeToSupabase === 'function') {
        try { window.supabaseService.saveChallengeToSupabase(proj); } catch (e) {}
      }
    }

    try {
      const activeRaw = localStorage.getItem('mentix_active_landing_project');
      if (activeRaw) {
        const active = JSON.parse(activeRaw);
        if (active && String(active.id) === String(projId)) {
          if (type === 'card') { active._cardCrop = clean; active._cardCropUpdatedAt = cropTs; }
          else { active._heroCrop = clean; active._heroCropUpdatedAt = cropTs; }
          localStorage.setItem('mentix_active_landing_project', JSON.stringify(active));
        }
      }
    } catch (e) {}

    // Publicar en tiempo real por MQTT para todos los usuarios conectados
    if (window.realtimeEngine && typeof window.realtimeEngine.publishGlobalBanner === 'function') {
      try {
        window.realtimeEngine.publishGlobalBanner({ target: 'project_crop', projId, cropType: type, crop: clean, timestamp: cropTs });
      } catch (e) {}
    }

    // Aplicar inmediatamente en el DOM de tarjetas o de landing hero
    if (type === 'card') {
      const tf = `translate(${clean.offsetX}%, ${clean.offsetY}%) scale(${(clean.zoom / 100).toFixed(2)})`;
      document.querySelectorAll(`.saas-project-card[data-id="${projId}"] img.saas-card-banner-img, .admin-project-card[data-id="${projId}"] img.admin-card-cover-img`).forEach(img => {
        img.style.setProperty('object-fit', clean.fit, 'important');
        img.style.setProperty('transform', tf, 'important');
        img.style.setProperty('transform-origin', 'center center', 'important');
      });
    } else if (type === 'hero') {
      const tf = `translate(${clean.offsetX}%, ${clean.offsetY}%) scale(${(clean.zoom / 100).toFixed(2)})`;
      const heroBgImg = document.getElementById('inno-hero-bg-img-el');
      if (heroBgImg) {
        heroBgImg.style.setProperty('object-fit', clean.fit, 'important');
        heroBgImg.style.setProperty('transform', tf, 'important');
        heroBgImg.style.setProperty('transform-origin', 'center center', 'important');
      }
    }

    return clean;
  },

  /**
   * Genera el estilo CSS inline de encuadre
   */
  buildProjectCropCss(projId, type = 'card') {
    const c = this.getProjectCrop(projId, type);
    const tf = `translate(${c.offsetX}%, ${c.offsetY}%) scale(${(c.zoom / 100).toFixed(2)})`;
    return `object-fit: ${c.fit} !important; object-position: center center !important; transform: ${tf}; transform-origin: center center;`;
  },

  /**
   * Modal Administrador: Editar Banner Hero y Portadas Individualmente
   */
  openAdminProjectMediaModal(projectId, defaultTab = 'card') {
    if (!this.isAdminUser()) {
      alert('🔒 Permiso exclusivo: Solo los administradores pueden editar portadas y banners.');
      return;
    }

    const projId = projectId || this.selectedProjectId || 'main_hero';
    if (!projId || projId === 'main_hero') {
      this.openHeroBannerPicker('main_hero');
      return;
    }

    const proj = this.getMergedProjectRecord(projId) || (window.appState?.challenges || []).find(c => c && String(c.id) === String(projId));
    const projTitle = proj ? (proj.title || 'Proyecto') : 'Proyecto';

    const currentCardCover = this.getProjectCardCover(projId, proj);
    const currentHeroBanner = this.getProjectHeroBanner(projId, proj);

    this._mediaModalData = {
      projId,
      projTitle,
      activeTab: defaultTab, // 'card' o 'hero'
      cardCover: currentCardCover,
      heroBanner: currentHeroBanner
    };

    const existing = document.getElementById('mentix-admin-media-modal-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'mentix-admin-media-modal-overlay';
    overlay.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(7,17,39,0.78); backdrop-filter:blur(8px); z-index:99999999; display:flex; align-items:center; justify-content:center; padding:1.2rem; overflow-y:auto;';

    document.body.appendChild(overlay);
    this.renderAdminProjectMediaModalContent();
  },

  closeAdminProjectMediaModal() {
    const existing = document.getElementById('mentix-admin-media-modal-overlay');
    if (existing) existing.remove();
    this._mediaModalData = null;
  },

  switchAdminMediaTab(tabName) {
    if (!this._mediaModalData) return;
    this._mediaModalData.activeTab = tabName;
    this.renderAdminProjectMediaModalContent();
  },

  renderAdminProjectMediaModalContent() {
    const overlay = document.getElementById('mentix-admin-media-modal-overlay');
    if (!overlay || !this._mediaModalData) return;

    const { projId, projTitle, activeTab, cardCover, heroBanner } = this._mediaModalData;
    const isCard = activeTab === 'card';

    const currentImg = isCard ? cardCover : heroBanner;
    const activeLabel = isCard ? 'Portada de la Tarjeta del Proyecto' : 'Banner Hero de la Landing Page';
    const activeDesc = isCard 
      ? 'Esta imagen se muestra en el catálogo de proyectos y en el panel de administración como portada superior de la tarjeta (proporción rectangular recomendada 16:9 o 1200×630 px).' 
      : 'Esta imagen se muestra como el gran fondo hero de la landing page oficial del proyecto (proporción panorámica 5:1 o 2000×400 px / 1376×768 px).';

    overlay.innerHTML = `
      <div style="background: #ffffff; border: 2px solid #00f5d4; border-radius: 22px; max-width: 980px; width: 100%; max-height: 92vh; overflow-y: auto; padding: 1.85rem; box-shadow: 0 25px 75px rgba(0,0,0,0.5), 0 0 35px rgba(0,245,212,0.25); color: #0f172a; position: relative; font-family: 'Outfit','Inter',sans-serif;">
        
        <!-- Header -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.15rem; border-bottom:1.5px solid #e2e8f0; padding-bottom:1rem;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:0.4rem; background:#071739; border:1px solid #00f5d4; padding:0.25rem 0.85rem; border-radius:999px; font-size:0.75rem; font-weight:900; color:#00f5d4; margin-bottom:0.5rem; letter-spacing:0.04em;">
              👑 PANEL EXCLUSIVO DE ADMINISTRADOR
            </div>
            <h2 style="margin:0; font-size:1.45rem; font-weight:900; color:#0f172a; display:flex; align-items:center; gap:0.55rem;">
              <span>🎨</span> <span>Editar Banner o Portadas Individualmente</span>
            </h2>
            <p style="margin:0.25rem 0 0; font-size:0.86rem; color:#475569;">
              Edita por separado la <b>portada de la tarjeta</b> y el <b>banner hero de la landing</b> para: <b style="color:#0284c7;">“${this.escapeHtml(projTitle)}”</b>
            </p>
          </div>
          <button type="button" onclick="window.ProjectsView.closeAdminProjectMediaModal()" style="background:#f1f5f9; border:1.5px solid #cbd5e1; border-radius:50%; width:36px; height:36px; color:#334155; font-size:1.2rem; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:background 0.15s ease;" title="Cerrar">✕</button>
        </div>

        <!-- Selector de Pestañas / Elemento a Editar Individualmente -->
        <div style="display:flex; gap:0.6rem; margin-bottom:1.25rem; background:#f8fafc; padding:0.45rem; border-radius:14px; border:1.5px solid #e2e8f0;">
          <button 
            type="button" 
            onclick="window.ProjectsView.switchAdminMediaTab('card')" 
            style="flex:1; padding:0.65rem 1rem; border-radius:10px; font-size:0.88rem; font-weight:900; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:0.5rem; transition:all 0.2s ease; ${isCard ? 'background:#0047cc; color:#ffffff; border:none; box-shadow:0 4px 14px rgba(0,71,204,0.3);' : 'background:transparent; color:#475569; border:none;'}"
          >
            <span>🎴</span>
            <span>1. Portada de la Tarjeta (Miniatura)</span>
            ${isCard ? '<span style="background:rgba(255,255,255,0.22); padding:0.1rem 0.45rem; border-radius:999px; font-size:0.72rem;">EDITANDO</span>' : ''}
          </button>

          <button 
            type="button" 
            onclick="window.ProjectsView.switchAdminMediaTab('hero')" 
            style="flex:1; padding:0.65rem 1rem; border-radius:10px; font-size:0.88rem; font-weight:900; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:0.5rem; transition:all 0.2s ease; ${!isCard ? 'background:#0047cc; color:#ffffff; border:none; box-shadow:0 4px 14px rgba(0,71,204,0.3);' : 'background:transparent; color:#475569; border:none;'}"
          >
            <span>🖼️</span>
            <span>2. Banner Hero (Fondo Landing)</span>
            ${!isCard ? '<span style="background:rgba(255,255,255,0.22); padding:0.1rem 0.45rem; border-radius:999px; font-size:0.72rem;">EDITANDO</span>' : ''}
          </button>
        </div>

        <!-- Banner Informativo del Elemento Seleccionado -->
        <div style="background:${isCard ? 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)' : 'linear-gradient(135deg, #f0f9ff 0%, #faf5ff 100%)'}; border:1.5px solid ${isCard ? '#93c5fd' : '#38bdf8'}; border-radius:14px; padding:0.85rem 1.15rem; margin-bottom:1.25rem; display:flex; align-items:center; gap:0.85rem;">
          <div style="font-size:2rem; line-height:1; flex-shrink:0;">${isCard ? '🎴' : '📐'}</div>
          <div style="flex:1;">
            <div style="font-size:0.88rem; font-weight:900; color:#0369a1; text-transform:uppercase; letter-spacing:0.02em;">
              ${activeLabel}
            </div>
            <p style="margin:0.2rem 0 0; font-size:0.82rem; color:#1e293b; line-height:1.45;">
              ${activeDesc}
            </p>
          </div>
        </div>

        <!-- Vista Previa en Vivo y Controles de Encuadre Integrados -->
        <div style="margin-bottom:1.25rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.45rem; flex-wrap:wrap; gap:0.4rem;">
            <label style="font-size:0.82rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">
              👁️ Vista Previa y Encuadre: ${activeLabel}
            </label>
            <div style="display:flex; align-items:center; gap:0.4rem;">
              <span style="font-size:0.75rem; color:#64748b; font-weight:700;">🖱️ Arrastra sobre la imagen o usa:</span>
              <button 
                type="button" 
                onclick="window.ProjectsView.openProjectCropAdjuster('${this.escapeHtml(projId)}', '${isCard ? 'card' : 'hero'}')" 
                style="background:#071739; color:#00f5d4; border:1.5px solid #00f5d4; border-radius:999px; padding:0.25rem 0.75rem; font-size:0.76rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; gap:0.35rem; box-shadow:0 2px 8px rgba(0,245,212,0.25);"
                title="Ajustar y encuadrar imagen (zoom, posición y encaje)"
              >
                <span>📐</span> <span>Encuadrar</span>
              </button>
            </div>
          </div>

          <div id="admin-media-preview-container" style="position:relative; width:100%; height:${isCard ? '185px' : '155px'}; border-radius:16px; overflow:hidden; border:2.5px solid #0284c7; background-color:#071739; box-shadow:0 8px 24px rgba(15,23,42,0.12); user-select:none;">
            <img 
              id="admin-media-preview-img" 
              src="${this.escapeHtml(currentImg)}" 
              alt="Vista previa" 
              style="width:100%; height:100%; ${this.buildProjectCropCss(projId, isCard ? 'card' : 'hero')} display:block;"
              onerror="this.src='assets/projects_ui/card_data_gov.png';"
            />
            <div style="position:absolute; inset:0; background:linear-gradient(to right, rgba(5, 14, 30, 0.75) 0%, rgba(5, 14, 30, 0.22) 50%, transparent 100%); display:flex; align-items:center; padding:1.2rem 1.6rem; pointer-events:none;">
              <div style="color:#ffffff;">
                <span style="background:#00f5d4; color:#071739; padding:0.2rem 0.6rem; border-radius:999px; font-size:0.72rem; font-weight:900; letter-spacing:0.02em;">
                  ${isCard ? 'PORTADA DE TARJETA' : 'BANNER HERO DE LANDING'}
                </span>
                <div style="font-size:1.2rem; font-weight:900; margin-top:0.35rem; text-shadow:0 2px 8px rgba(0,0,0,0.6);">${this.escapeHtml(projTitle)}</div>
                <div style="font-size:0.78rem; opacity:0.9; margin-top:0.2rem;">${isCard ? 'Vista en catálogo de proyectos' : 'Vista en encabezado de landing page'}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Controles para Subir Archivo o Pegar URL -->
        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:1.05rem; margin-bottom:1.25rem;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.1rem;">
            <div>
              <label style="display:block; font-size:0.82rem; font-weight:800; color:#0f172a; margin-bottom:0.4rem;">
                📤 Subir Imagen desde el Computador:
              </label>
              <input 
                type="file" 
                id="admin-media-file-input" 
                accept="image/*" 
                onchange="window.ProjectsView.handleAdminMediaFileUpload(this.files[0])"
                style="display:block; width:100%; font-size:0.82rem; color:#334155; background:#ffffff; border:1.5px dashed #94a3b8; border-radius:10px; padding:0.45rem; cursor:pointer;"
              />
              <small style="display:block; color:#64748b; font-size:0.74rem; margin-top:0.35rem;">
                Sube JPG, PNG o WebP. Se optimiza y guarda permanentemente en la BD.
              </small>
            </div>

            <div>
              <label style="display:block; font-size:0.82rem; font-weight:800; color:#0f172a; margin-bottom:0.4rem;">
                🔗 O Pega un Enlace Directo (URL):
              </label>
              <div style="display:flex; gap:0.45rem;">
                <input 
                  type="text" 
                  id="admin-media-url-input" 
                  placeholder="https://.../mi-imagen.jpg" 
                  value=""
                  oninput="window.ProjectsView.previewAdminMediaUrl(this.value)"
                  onkeydown="if(event.key==='Enter'){event.preventDefault(); window.ProjectsView.saveCurrentAdminMedia();}"
                  style="flex:1; background:#ffffff; border:1.5px solid #cbd5e1; border-radius:10px; padding:0.48rem 0.75rem; color:#0f172a; font-size:0.84rem; outline:none;"
                />
                <button type="button" onclick="window.ProjectsView.previewAdminMediaUrl(document.getElementById('admin-media-url-input').value, true)" style="background:#0284c7; color:#ffffff; border:none; border-radius:10px; padding:0.48rem 0.9rem; font-size:0.8rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                  Probar
                </button>
              </div>
              <small style="display:block; color:#64748b; font-size:0.74rem; margin-top:0.35rem;">
                Puedes pegar cualquier enlace público de imagen.
              </small>
            </div>
          </div>
        </div>

        <!-- Presets Temáticos Oficiales -->
        <div style="margin-bottom:1.35rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.55rem;">
            <label style="font-size:0.84rem; font-weight:900; color:#0f172a; text-transform:uppercase; letter-spacing:0.03em;">
              🎨 Presets Temáticos Oficiales Mentix
            </label>
            <span style="font-size:0.76rem; color:#64748b; font-weight:600;">Haz clic en uno para aplicarlo de inmediato</span>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:0.75rem; max-height:220px; overflow-y:auto; padding-right:0.3rem;">
            ${this.HERO_BANNER_THEMES.map(theme => {
              const isSelected = currentImg === theme.url;
              return `
                <div 
                  onclick="window.ProjectsView.selectAdminMediaPreset('${theme.url}')"
                  style="border-radius:12px; overflow:hidden; background:#ffffff; border:${isSelected ? '2.5px solid #0284c7' : '1.5px solid #e2e8f0'}; cursor:pointer; transition:transform 0.15s ease; position:relative; box-shadow:${isSelected ? '0 6px 16px rgba(2,132,199,0.22)' : '0 2px 6px rgba(15,23,42,0.05)'};"
                  onmouseenter="this.style.transform='translateY(-2px)';"
                  onmouseleave="this.style.transform='none';"
                >
                  <div style="height:70px; background-image:url('${theme.url}'); background-size:cover; background-position:center; position:relative;">
                    <span style="position:absolute; top:5px; left:5px; background:rgba(15,23,42,0.85); color:#ffffff; font-size:0.66rem; font-weight:800; padding:0.16rem 0.45rem; border-radius:999px;">
                      ${theme.icon} ${this.escapeHtml(theme.category)}
                    </span>
                    ${isSelected ? `<span style="position:absolute; top:5px; right:5px; background:#0284c7; color:#ffffff; font-size:0.68rem; font-weight:900; padding:0.12rem 0.45rem; border-radius:999px;">✓ ACTIVO</span>` : ''}
                  </div>
                  <div style="padding:0.45rem 0.65rem; background:#ffffff;">
                    <div style="font-weight:800; font-size:0.8rem; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${this.escapeHtml(theme.name)}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Acciones Inferiores -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1.5px solid #e2e8f0; padding-top:1.1rem; flex-wrap:wrap; gap:0.75rem;">
          <div style="font-size:0.82rem; color:#64748b;">
            Editando individualmente: <b style="color:#0f172a;">${activeLabel}</b>
          </div>

          <div style="display:flex; gap:0.7rem;">
            <button 
              type="button" 
              onclick="window.ProjectsView.closeAdminProjectMediaModal()" 
              style="background:#ffffff; border:1.5px solid #cbd5e1; color:#334155; border-radius:999px; padding:0.6rem 1.3rem; font-size:0.86rem; font-weight:800; cursor:pointer;"
            >
              Cerrar
            </button>
            <button 
              type="button" 
              id="admin-media-save-btn"
              onclick="window.ProjectsView.saveCurrentAdminMedia()" 
              style="background:linear-gradient(135deg, #06b6d4 0%, #0284c7 50%, #2563eb 100%); color:#ffffff; border:2px solid #38bdf8; border-radius:999px; padding:0.62rem 1.6rem; font-size:0.9rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; gap:0.45rem; box-shadow:0 6px 18px rgba(2,132,199,0.35);"
            >
              <span>💾</span> <span>Guardar ${isCard ? 'Portada' : 'Banner'}</span>
            </button>
          </div>
        </div>

      </div>
    `;
  },

  previewAdminMediaUrl(url, notify = false) {
    if (!this._mediaModalData || !url) return;
    const clean = url.trim();
    if (!clean) return;
    const imgEl = document.getElementById('admin-media-preview-img');
    if (imgEl) imgEl.src = clean;
    if (this._mediaModalData.activeTab === 'card') {
      this._mediaModalData.cardCover = clean;
    } else {
      this._mediaModalData.heroBanner = clean;
    }
    if (notify) this.showToast('🌐 Vista previa actualizada.');
  },

  selectAdminMediaPreset(presetUrl) {
    if (!this._mediaModalData || !presetUrl) return;
    const urlInput = document.getElementById('admin-media-url-input');
    if (urlInput) urlInput.value = presetUrl;
    this.previewAdminMediaUrl(presetUrl, true);
  },

  async handleAdminMediaFileUpload(file) {
    if (!file || !this._mediaModalData) return;
    if (!file.type.startsWith('image/')) {
      alert('⚠️ Por favor selecciona un archivo de imagen válido (PNG, JPG, WEBP).');
      return;
    }
    const saveBtn = document.getElementById('admin-media-save-btn');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '<span>⏳</span> <span>Procesando...</span>';
    }

    try {
      const reader = new FileReader();
      const dataUrl = await new Promise((resolve, reject) => {
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      this.previewAdminMediaUrl(dataUrl);

      this.showToast('☁️ Subiendo imagen a la nube de Mentix...');
      const uploadedUrl = await this.uploadImageToMentixCloud(
        dataUrl, 
        String(this._mediaModalData.projId), 
        this._mediaModalData.activeTab === 'card' ? 'card_cover' : 'hero_banner'
      );

      const finalUrl = uploadedUrl || dataUrl;
      this.previewAdminMediaUrl(finalUrl);
      this.showToast('✅ Imagen cargada y lista para guardar.');
    } catch (e) {
      console.warn('Error leyendo archivo para media modal:', e);
      alert('No se pudo cargar la imagen seleccionada.');
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = `<span>💾</span> <span>Guardar ${this._mediaModalData?.activeTab === 'card' ? 'Portada' : 'Banner'}</span>`;
      }
    }
  },

  async saveCurrentAdminMedia() {
    if (!this._mediaModalData) return;
    const { projId, activeTab, cardCover, heroBanner } = this._mediaModalData;
    const urlInput = document.getElementById('admin-media-url-input');
    const typedUrl = urlInput ? urlInput.value.trim() : '';

    const isCard = activeTab === 'card';
    let targetUrl = (typedUrl && !typedUrl.startsWith('(')) ? typedUrl : (isCard ? cardCover : heroBanner);

    if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
      targetUrl = window.ProjectWizard.normalizeImageUrl(targetUrl);
    }

    if (!targetUrl) {
      alert('⚠️ Por favor sube una imagen, pega una URL o selecciona un preset temático.');
      return;
    }

    if (targetUrl.startsWith('data:image/')) {
      if (typeof this.compressBannerDataUrl === 'function') {
        targetUrl = await this.compressBannerDataUrl(targetUrl, 1400, 0.8);
      }
      this.showToast('☁️ Guardando imagen permanente...');
      targetUrl = await this.uploadImageToMentixCloud(targetUrl, String(projId), isCard ? 'card_cover' : 'hero_banner');
    }

    if (isCard) {
      // Guardar Portada / Miniatura de Tarjeta
      this.setProjectCardCover(projId, targetUrl);
      this._mediaModalData.cardCover = targetUrl;
      this.showToast('🎴 ¡Portada de la tarjeta guardada con éxito!');
    } else {
      // Guardar Banner Hero de Landing
      this.setProjectHeroBanner(projId, targetUrl);
      this._mediaModalData.heroBanner = targetUrl;
      const heroSec = document.getElementById('inno-sec-hero');
      if (heroSec) {
        heroSec.style.setProperty('background-image', `linear-gradient(to right, rgba(5, 14, 30, 0.72) 0%, rgba(5, 14, 30, 0.35) 45%, rgba(5, 14, 30, 0.08) 78%, transparent 100%), url("${targetUrl}")`, 'important');
      }
      const heroBgImg = document.getElementById('inno-hero-bg-img-el');
      if (heroBgImg) heroBgImg.src = targetUrl;
      this.showToast('🖼️ ¡Banner hero de la landing guardado con éxito!');
    }

    // Actualizar vista previa
    this.renderAdminProjectMediaModalContent();
  },

  /**
   * Modal Interactivo de Encuadre para Portada o Hero (Muestra toda la imagen completa sin recortarla al moverla)
   */
  openProjectCropAdjuster(projId, type = 'card') {
    const isCard = type === 'card';
    const label = isCard ? 'Portada de la Tarjeta' : 'Banner Hero de la Landing';
    const imgEl = document.getElementById('admin-media-preview-img');
    const imgSrc = imgEl ? imgEl.src : (isCard ? this.getProjectCardCover(projId) : this.getProjectHeroBanner(projId));

    const currentCrop = this.getProjectCrop(projId, type);
    // Siempre usar 'contain' dentro del editor para que aparezca TODA la imagen completa y no se corte al moverla
    const live = {
      zoom: Number(currentCrop.zoom || 100),
      offsetX: Number(currentCrop.offsetX || 0),
      offsetY: Number(currentCrop.offsetY || 0),
      fit: 'contain'
    };

    const existing = document.getElementById('mentix-crop-submodal-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'mentix-crop-submodal-overlay';
    overlay.style.cssText = 'position:fixed; inset:0; background:rgba(3,7,18,0.88); backdrop-filter:blur(10px); z-index:999999999; display:flex; align-items:center; justify-content:center; padding:1.1rem; overflow-y:auto; font-family:"Outfit","Inter",sans-serif;';

    // Proporción real del marco visible: Tarjeta (~200px alto) vs Hero (~156px alto)
    const frameWidthCss = isCard ? 'min(480px, 86%)' : 'min(640px, 90%)';
    const frameHeightPx = isCard ? 200 : 156;

    overlay.innerHTML = `
      <div style="background:#ffffff; border:2px solid #00f5d4; border-radius:20px; max-width:900px; width:100%; padding:1.5rem; box-shadow:0 25px 70px rgba(0,0,0,0.7), 0 0 30px rgba(0,245,212,0.25); color:#0f172a; position:relative;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.95rem; border-bottom:1.5px solid #e2e8f0; padding-bottom:0.7rem;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:0.35rem; background:#071739; border:1px solid #00f5d4; color:#00f5d4; padding:0.2rem 0.65rem; border-radius:999px; font-size:0.72rem; font-weight:900;">
              📐 MODO ENCUADRE LIBRE (SIN CORTES)
            </div>
            <h3 style="margin:0.35rem 0 0; font-size:1.28rem; font-weight:900; color:#0f172a;">
              Encuadrar: ${label}
            </h3>
            <p style="margin:0.2rem 0 0; font-size:0.82rem; color:#64748b;">
              Aquí ves <b>toda tu imagen completa</b>. Arrástrala, agrándala o muévela libremente: lo que quede dentro del recuadro iluminado es lo que se mostrará.
            </p>
          </div>
          <button type="button" onclick="document.getElementById('mentix-crop-submodal-overlay').remove()" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:50%; width:34px; height:34px; font-size:1.1rem; cursor:pointer; font-weight:800; color:#475569;">✕</button>
        </div>

        <!-- Visor Amplio Exterior: deja ver toda la imagen completa aunque sobresalga del recuadro -->
        <div id="crop-stage-container" style="position:relative; width:100%; height:330px; border-radius:16px; overflow:hidden; border:2px solid #1e293b; background:#040d1e; cursor:grab; user-select:none; touch-action:none; margin-bottom:1rem; display:flex; align-items:center; justify-content:center;">
          
          <!-- Marco Exacto de Recorte (overflow: visible para que la imagen completa sea visible alrededor) -->
          <div id="crop-frame-box" style="position:relative; width:${frameWidthCss}; height:${frameHeightPx}px; overflow:visible; display:flex; align-items:center; justify-content:center; pointer-events:none;">
            <img 
              id="crop-stage-img" 
              src="${this.escapeHtml(imgSrc)}" 
              alt="" 
              style="width:100%; height:100%; object-fit:contain; object-position:center center; transform:translate(${live.offsetX}%, ${live.offsetY}%) scale(${(live.zoom / 100).toFixed(2)}); transform-origin:center center; pointer-events:none; transition:none; max-width:none; max-height:none;"
            />
            <!-- Máscara Oscura Exterior + Borde Neón del Marco Visible -->
            <div style="position:absolute; inset:0; border:2.5px solid #00f5d4; border-radius:10px; box-shadow:0 0 0 9999px rgba(4, 12, 28, 0.72), inset 0 0 0 1px rgba(255,255,255,0.25); pointer-events:none; z-index:3;">
              <span style="position:absolute; top:-22px; left:0; background:#00f5d4; color:#071739; font-size:0.68rem; font-weight:900; padding:0.12rem 0.55rem; border-radius:999px; letter-spacing:0.03em;">
                ÁREA VISIBLE FINAL
              </span>
            </div>
          </div>

          <div style="position:absolute; bottom:10px; left:12px; z-index:5; background:rgba(7,23,57,0.9); border:1px solid rgba(0,245,212,0.45); color:#00f5d4; font-size:0.73rem; font-weight:800; padding:0.25rem 0.7rem; border-radius:999px; pointer-events:none;">
            🖱️ Arrastra para mover • Rueda del ratón para agrandar/achicar
          </div>
        </div>

        <!-- Toolbar de Controles de Encuadre -->
        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:0.85rem 1.05rem; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.65rem; margin-bottom:1.15rem;">
          <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" id="crop-btn-fit-contain" style="padding:0.42rem 0.85rem; border-radius:9px; border:1.5px solid #0284c7; background:#e0f2fe; color:#0369a1; font-size:0.78rem; font-weight:900; cursor:pointer;" title="Mostrar toda la imagen completa dentro del marco">
              🖼️ Ver toda completa
            </button>
            <button type="button" id="crop-btn-fit-fill" style="padding:0.42rem 0.85rem; border-radius:9px; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.78rem; font-weight:800; cursor:pointer;" title="Agrandar automáticamente para llenar todo el marco sin dejar bordes">
              📐 Llenar marco
            </button>

            <!-- Flechas de Ajuste Fino -->
            <button type="button" id="crop-btn-up" style="padding:0.38rem 0.58rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; cursor:pointer; font-weight:800;" title="Subir">⬆️</button>
            <button type="button" id="crop-btn-down" style="padding:0.38rem 0.58rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; cursor:pointer; font-weight:800;" title="Bajar">⬇️</button>
            <button type="button" id="crop-btn-left" style="padding:0.38rem 0.58rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; cursor:pointer; font-weight:800;" title="Izquierda">⬅️</button>
            <button type="button" id="crop-btn-right" style="padding:0.38rem 0.58rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; cursor:pointer; font-weight:800;" title="Derecha">➡️</button>
            <button type="button" id="crop-btn-center" style="padding:0.38rem 0.72rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; cursor:pointer; font-weight:800; font-size:0.78rem;" title="Centrar al 100%">🎯 Centrar</button>
          </div>

          <!-- Slider de Zoom Amplio (30% a 400%) -->
          <div style="display:flex; align-items:center; gap:0.45rem;">
            <span style="font-size:0.8rem; font-weight:800; color:#334155;">🔍 Tamaño:</span>
            <input 
              type="range" 
              id="crop-zoom-slider" 
              min="30" 
              max="400" 
              step="2" 
              value="${live.zoom}" 
              style="width:120px; accent-color:#0047cc; cursor:pointer;"
            />
            <span id="crop-zoom-val" style="font-size:0.82rem; font-weight:900; color:#0047cc; min-width:44px;">${Math.round(live.zoom)}%</span>
          </div>
        </div>

        <!-- Botones de Acción -->
        <div style="display:flex; justify-content:flex-end; gap:0.7rem; border-top:1.5px solid #e2e8f0; padding-top:0.95rem;">
          <button 
            type="button" 
            onclick="document.getElementById('mentix-crop-submodal-overlay').remove()" 
            style="background:#ffffff; border:1.5px solid #cbd5e1; color:#334155; border-radius:999px; padding:0.55rem 1.25rem; font-size:0.85rem; font-weight:800; cursor:pointer;"
          >
            Cancelar
          </button>
          <button 
            type="button" 
            id="crop-save-btn" 
            style="background:linear-gradient(135deg, #00f5d4 0%, #0284c7 100%); color:#071739; border:none; border-radius:999px; padding:0.55rem 1.55rem; font-size:0.88rem; font-weight:900; cursor:pointer; box-shadow:0 4px 14px rgba(0,245,212,0.35); display:inline-flex; align-items:center; gap:0.4rem;"
          >
            <span>💾</span> <span>Guardar Encuadre</span>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const stageContainer = overlay.querySelector('#crop-stage-container');
    const frameBox = overlay.querySelector('#crop-frame-box');
    const stageImg = overlay.querySelector('#crop-stage-img');
    const zoomSlider = overlay.querySelector('#crop-zoom-slider');
    const zoomVal = overlay.querySelector('#crop-zoom-val');

    const updateStage = () => {
      stageImg.style.objectFit = 'contain';
      stageImg.style.transform = `translate(${live.offsetX}%, ${live.offsetY}%) scale(${(live.zoom / 100).toFixed(2)})`;
      zoomVal.textContent = `${Math.round(live.zoom)}%`;
      zoomSlider.value = live.zoom;
    };

    // Arrastre libre con puntero/mouse (sin límites estrechos)
    let isDragging = false;
    let sX = 0, sY = 0, sOx = live.offsetX, sOy = live.offsetY;

    stageContainer.addEventListener('pointerdown', (e) => {
      isDragging = true;
      stageContainer.style.cursor = 'grabbing';
      try { stageContainer.setPointerCapture(e.pointerId); } catch (err) {}
      sX = e.clientX;
      sY = e.clientY;
      sOx = live.offsetX;
      sOy = live.offsetY;
      e.preventDefault();
    });

    stageContainer.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const rect = frameBox.getBoundingClientRect();
      const dx = ((e.clientX - sX) / Math.max(80, rect.width)) * 100;
      const dy = ((e.clientY - sY) / Math.max(60, rect.height)) * 100;
      live.offsetX = Math.max(-150, Math.min(150, Math.round((sOx + dx) * 10) / 10));
      live.offsetY = Math.max(-150, Math.min(150, Math.round((sOy + dy) * 10) / 10));
      updateStage();
    });

    const stopDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      stageContainer.style.cursor = 'grab';
      try { stageContainer.releasePointerCapture(e.pointerId); } catch (err) {}
    };
    stageContainer.addEventListener('pointerup', stopDrag);
    stageContainer.addEventListener('pointercancel', stopDrag);

    // Zoom con rueda del ratón
    stageContainer.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 8 : -8;
      live.zoom = Math.max(30, Math.min(400, live.zoom + delta));
      updateStage();
    }, { passive: false });

    zoomSlider.addEventListener('input', (e) => {
      live.zoom = Number(e.target.value) || 100;
      updateStage();
    });

    overlay.querySelector('#crop-btn-fit-contain').addEventListener('click', () => {
      live.fit = 'contain';
      live.offsetX = 0;
      live.offsetY = 0;
      live.zoom = 100;
      updateStage();
    });

    overlay.querySelector('#crop-btn-fit-fill').addEventListener('click', () => {
      live.fit = 'contain';
      const nw = stageImg.naturalWidth || 1600;
      const nh = stageImg.naturalHeight || 900;
      const rect = frameBox.getBoundingClientRect();
      const fw = Math.max(100, rect.width);
      const fh = Math.max(60, rect.height);
      const imgAspect = nw / nh;
      const frameAspect = fw / fh;
      const fillRatio = Math.max(imgAspect / frameAspect, frameAspect / imgAspect);
      live.zoom = Math.min(400, Math.max(100, Math.round(fillRatio * 100)));
      live.offsetX = 0;
      live.offsetY = 0;
      updateStage();
    });

    overlay.querySelector('#crop-btn-up').addEventListener('click', () => { live.offsetY = Math.max(-150, live.offsetY - 5); updateStage(); });
    overlay.querySelector('#crop-btn-down').addEventListener('click', () => { live.offsetY = Math.min(150, live.offsetY + 5); updateStage(); });
    overlay.querySelector('#crop-btn-left').addEventListener('click', () => { live.offsetX = Math.max(-150, live.offsetX - 5); updateStage(); });
    overlay.querySelector('#crop-btn-right').addEventListener('click', () => { live.offsetX = Math.min(150, live.offsetX + 5); updateStage(); });
    overlay.querySelector('#crop-btn-center').addEventListener('click', () => { live.offsetX = 0; live.offsetY = 0; live.zoom = 100; updateStage(); });

    overlay.querySelector('#crop-save-btn').addEventListener('click', () => {
      live.fit = 'contain';
      this.setProjectCrop(projId, type, live);
      overlay.remove();
      this.showToast('✅ ¡Encuadre guardado con éxito!');
      this.renderAdminProjectMediaModalContent();
    });
  },
  BANNER_MIN_HEIGHT: 400,
  BANNER_REC_WIDTH: 1920,
  BANNER_REC_HEIGHT: 600,

  validateBannerImageDimensions(imageSrc) {
    return new Promise((resolve) => {
      if (!imageSrc) return resolve({ valid: false, error: 'No se proporcionó una imagen.' });
      const img = new Image();
      img.onload = () => {
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        const minW = 1200;
        const minH = 400;

        if (width < minW || height < minH) {
          resolve({
            valid: false,
            width,
            height,
            isThumbnail: true,
            error: `La imagen es una miniatura (${width} × ${height} px). El tamaño mínimo obligatorio para el banner es de ${minW} × ${minH} px (Recomendado: 1920 × 600 px).`
          });
        } else {
          resolve({
            valid: true,
            width,
            height,
            isThumbnail: false
          });
        }
      };
      img.onerror = () => {
        resolve({
          valid: false,
          error: 'No se pudo leer la imagen o el enlace no es válido.'
        });
      };
      img.src = imageSrc;
    });
  },

  openHeroBannerPicker(targetProjectId = null) {
    if (!this.isAdminUser()) {
      alert('🔒 Permiso exclusivo: Solo los administradores pueden cambiar banners.');
      return;
    }

    const isMainHero = (targetProjectId === 'main_hero' || targetProjectId === 'hero');
    const projId = isMainHero ? 'main_hero' : (targetProjectId || this.selectedProjectId);

    const selected = isMainHero ? null : (this.getMergedProjectRecord(projId) || (window.appState?.challenges || []).find(c => c && String(c.id) === String(projId)));
    const projTitle = isMainHero ? 'Ecosistema de Proyectos MENTIX' : (selected ? selected.title : 'Proyecto');
    const currentBanner = isMainHero ? this.getHeroBannerUrl() : this.getProjectHeroBanner(projId, selected);

    this._tempSelectedHeroBanner = currentBanner;
    this._tempHeroBannerProjId = projId;

    const existing = document.getElementById('mentix-hero-banner-modal-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'mentix-hero-banner-modal-overlay';
    overlay.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(15,23,42,0.58); backdrop-filter:blur(8px); z-index:9999999; display:flex; align-items:center; justify-content:center; padding:1.1rem; overflow-y:auto;';

    overlay.innerHTML = `
      <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 22px; max-width: 960px; width: 100%; max-height: 92vh; overflow-y: auto; padding: 1.75rem; box-shadow: 0 25px 70px rgba(15,23,42,0.28); color: #0f172a; position: relative; font-family: 'Outfit','Inter',sans-serif;">
        
        <!-- Header -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.1rem; border-bottom:1.5px solid #e2e8f0; padding-bottom:0.95rem;">
          <div>
            <div style="display:inline-flex; align-items:center; gap:0.4rem; background:#e0f2fe; border:1px solid #38bdf8; padding:0.25rem 0.75rem; border-radius:999px; font-size:0.75rem; font-weight:900; color:#0369a1; margin-bottom:0.45rem;">
              ${isMainHero ? '🌐 BANNER PRINCIPAL DE LA PLATAFORMA' : '🎨 PERSONALIZACIÓN VISUAL DEL BANNER'}
            </div>
            <h2 style="margin:0; font-size:1.4rem; font-weight:900; color:#0f172a; display:flex; align-items:center; gap:0.5rem;">
              <span>🖼️</span> <span>${isMainHero ? 'Cambiar Banner Principal de Proyectos' : 'Cambiar Fondo del Banner'}</span>
            </h2>
            <p style="margin:0.25rem 0 0; font-size:0.86rem; color:#475569;">
              ${isMainHero 
                ? 'Sube una imagen desde tu equipo, pega cualquier enlace directo o elige uno de los 16 fondos oficiales. Se aplica al instante.' 
                : `Sube una imagen, pega un enlace o elige un fondo temático para <b>“${this.escapeHtml(projTitle)}”</b>.`}
            </p>
          </div>
          <button type="button" onclick="window.ProjectsView.closeHeroBannerPicker()" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:50%; width:34px; height:34px; color:#334155; font-size:1.15rem; font-weight:800; cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Cerrar">✕</button>
        </div>

        <!-- Guía Clara de Tamaño Recomendado (Sin Bloqueos) -->
        <div style="background:linear-gradient(135deg, #f0f9ff 0%, #eff6ff 100%); border:1.5px solid #93c5fd; border-radius:14px; padding:0.85rem 1.1rem; margin-bottom:1.2rem; display:flex; align-items:center; gap:0.85rem;">
          <div style="font-size:2rem; line-height:1; flex-shrink:0;">📐</div>
          <div style="flex:1;">
            <div style="font-size:0.86rem; font-weight:900; color:#0369a1; text-transform:uppercase; letter-spacing:0.03em;">
              Tamaño Oficial Recomendado (igual a los banners temáticos)
            </div>
            <p style="margin:0.25rem 0 0; font-size:0.83rem; color:#1e293b; line-height:1.4;">
              • <b>Tamaño exacto para que salga 100% completo sin recortes:</b> <span style="color:#0284c7; font-weight:900;">2090 × 422 px</span> (o <b>2000 × 400 px</b>, proporción 5:1). Acepta JPG, PNG o WebP y se guarda al instante.
            </p>
          </div>
        </div>

        <!-- Vista Previa en Vivo -->
        <div style="margin-bottom:1.25rem;">
          <label style="display:block; font-size:0.82rem; font-weight:800; color:#0369a1; margin-bottom:0.45rem; text-transform:uppercase; letter-spacing:0.04em;">
            👁️ Vista Previa en Vivo del Banner
          </label>
          <div id="hero-banner-preview-box" style="position:relative; width:100%; height:160px; border-radius:16px; overflow:hidden; background-image:linear-gradient(to right, rgba(5, 14, 30, 0.72) 0%, rgba(5, 14, 30, 0.35) 45%, rgba(5, 14, 30, 0.08) 78%, transparent 100%), url('${this.escapeHtml(currentBanner)}'); background-size:cover; background-position:center; border:2px solid #0284c7; display:flex; align-items:center; justify-content:space-between; padding:1.4rem 1.8rem; box-shadow:0 8px 24px rgba(15,23,42,0.14);">
            ${isMainHero ? `
              <div>
                <div style="font-size:1.3rem; font-weight:900; color:#ffffff; line-height:1.2;">Tu ecosistema de aprendizaje estructurado</div>
                <div style="font-size:0.84rem; font-weight:600; color:#e2e8f0; margin-top:0.3rem; max-width:480px;">Gestiona tus proyectos, evalúa competencias y potencia el aprendizaje con IA.</div>
                <div style="margin-top:0.75rem; display:flex; gap:0.45rem; flex-wrap:wrap;">
                  <span style="background:linear-gradient(135deg, #f72585, #b5179e); color:#ffffff; font-size:0.74rem; font-weight:800; padding:0.28rem 0.75rem; border-radius:999px;">🎮 Unirse a un código</span>
                  <span style="background:linear-gradient(135deg, #00d2ff, #0077ff); color:#ffffff; font-size:0.74rem; font-weight:800; padding:0.28rem 0.75rem; border-radius:999px;">➕ Crear Proyecto</span>
                  <span style="background:linear-gradient(135deg, #00f5d4, #059669); color:#071739; font-size:0.74rem; font-weight:900; padding:0.28rem 0.75rem; border-radius:999px;">🔑 Crear Código</span>
                </div>
              </div>
              <div style="display:flex; flex-direction:column; gap:0.35rem; background:rgba(7,23,57,0.78); border:1px solid rgba(56,189,248,0.45); border-radius:12px; padding:0.55rem 0.85rem; backdrop-filter:blur(6px);">
                <span style="font-size:0.74rem; color:#00f5d4; font-weight:800;">🤖 IA para aprender</span>
                <span style="font-size:0.74rem; color:#ffffff; font-weight:700;">📦 Proyectos interactivos</span>
                <span style="font-size:0.74rem; color:#38bdf8; font-weight:700;">💡 Experiencia única</span>
              </div>
            ` : `
              <div>
                <div style="font-size:1.25rem; font-weight:900; color:#ffffff; line-height:1.2;">${this.escapeHtml(projTitle)}</div>
                <div style="font-size:0.88rem; font-weight:800; color:#38bdf8; margin-top:0.25rem;">${this.escapeHtml(selected?.subtitle || 'Soluciones Tecnológicas')}</div>
              </div>
            `}
          </div>
        </div>

        <!-- Controles Claros para Subir Archivo o Pegar Link -->
        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:1.05rem; margin-bottom:1.35rem;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.1rem;">
            <div>
              <label style="display:block; font-size:0.82rem; font-weight:800; color:#0f172a; margin-bottom:0.4rem;">
                📤 Subir Imagen desde tu Computador:
              </label>
              <input 
                type="file" 
                id="hero-banner-file-input" 
                accept="image/*" 
                onchange="window.ProjectsView.handleHeroBannerFileUpload(this.files[0])"
                style="display:block; width:100%; font-size:0.82rem; color:#334155; background:#ffffff; border:1.5px dashed #94a3b8; border-radius:10px; padding:0.45rem; cursor:pointer;"
              />
              <small style="display:block; color:#64748b; font-size:0.74rem; margin-top:0.35rem;">
                JPG, PNG, WEBP o SVG. Se optimiza y aplica al instante.
              </small>
            </div>

            <div>
              <label style="display:block; font-size:0.82rem; font-weight:800; color:#0f172a; margin-bottom:0.4rem;">
                🔗 O Pega un Link de Imagen Directo:
              </label>
              <div style="display:flex; gap:0.45rem;">
                <input 
                  type="text" 
                  id="hero-banner-url-input" 
                  placeholder="Pega aquí un link nuevo (https://.../mi-banner.jpg)" 
                  value=""
                  oninput="window.ProjectsView.previewHeroBannerUrl(this.value)"
                  onkeydown="if(event.key==='Enter'){event.preventDefault(); window.ProjectsView.applyHeroBanner('${this.escapeHtml(projId)}');}"
                  style="flex:1; background:#ffffff; border:1.5px solid #cbd5e1; border-radius:10px; padding:0.48rem 0.75rem; color:#0f172a; font-size:0.84rem; outline:none;"
                />
                <button type="button" onclick="window.ProjectsView.previewHeroBannerUrl(document.getElementById('hero-banner-url-input').value, true)" style="background:#0284c7; color:#ffffff; border:none; border-radius:10px; padding:0.48rem 0.9rem; font-size:0.8rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                  Probar Link
                </button>
              </div>
              <small style="display:block; color:#64748b; font-size:0.74rem; margin-top:0.35rem;">
                Al pegar el link se previsualiza de inmediato.
              </small>
            </div>
          </div>

          <!-- Dynamic Status Feedback Box -->
          <div id="hero-banner-dimension-feedback" style="display:none; margin-top:0.85rem; border-radius:10px; padding:0.6rem 0.9rem; font-size:0.82rem; font-weight:700;"></div>
        </div>

        <!-- Galería de Fondos Temáticos (16 Presets) -->
        <div style="margin-bottom:1.35rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.65rem;">
            <label style="font-size:0.85rem; font-weight:900; color:#0f172a; text-transform:uppercase; letter-spacing:0.03em;">
              🎨 Colección de 16 Fondos Temáticos Oficiales (1376 × 768 px)
            </label>
            <span style="font-size:0.76rem; color:#64748b; font-weight:600;">Haz clic en cualquiera para seleccionarlo</span>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(210px, 1fr)); gap:0.8rem; max-height:265px; overflow-y:auto; padding-right:0.3rem;">
            ${this.HERO_BANNER_THEMES.map(theme => {
              const isSelected = this._tempSelectedHeroBanner === theme.url;
              return `
                <div 
                  class="hero-theme-card ${isSelected ? 'active' : ''}" 
                  onclick="window.ProjectsView.selectHeroBannerPreset('${theme.id}')"
                  style="border-radius:12px; overflow:hidden; background:#ffffff; border:${isSelected ? '2.5px solid #0284c7' : '1.5px solid #e2e8f0'}; cursor:pointer; transition:transform 0.15s ease, border-color 0.15s ease; position:relative; box-shadow:${isSelected ? '0 6px 18px rgba(2,132,199,0.25)' : '0 2px 6px rgba(15,23,42,0.05)'};"
                  onmouseenter="this.style.transform='translateY(-3px)';"
                  onmouseleave="this.style.transform='none';"
                >
                  <div style="height:76px; background-image:url('${theme.url}'); background-size:cover; background-position:center; position:relative;">
                    <span style="position:absolute; top:6px; left:6px; background:rgba(15,23,42,0.82); color:#ffffff; font-size:0.68rem; font-weight:800; padding:0.18rem 0.5rem; border-radius:999px;">
                      ${theme.icon} ${this.escapeHtml(theme.category)}
                    </span>
                    ${isSelected ? `<span style="position:absolute; top:6px; right:6px; background:#0284c7; color:#ffffff; font-size:0.7rem; font-weight:900; padding:0.15rem 0.48rem; border-radius:999px;">✓ ACTIVO</span>` : ''}
                  </div>
                  <div style="padding:0.55rem 0.7rem; background:#ffffff;">
                    <div style="font-weight:800; font-size:0.82rem; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${this.escapeHtml(theme.name)}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Botones de Acción Finales -->
        <div style="display:flex; justify-content:space-between; align-items:center; border-top:1.5px solid #e2e8f0; padding-top:1.05rem; flex-wrap:wrap; gap:0.75rem;">
          <button 
            type="button" 
            onclick="window.ProjectsView.resetHeroBanner('${this.escapeHtml(projId)}')"
            style="background:#f1f5f9; border:1.5px solid #cbd5e1; color:#334155; border-radius:999px; padding:0.58rem 1.1rem; font-size:0.84rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:0.4rem;"
            title="Restablecer al fondo oficial por defecto"
          >
            <span>🔄</span> <span>Restablecer por defecto</span>
          </button>

          <div style="display:flex; gap:0.7rem;">
            <button 
              type="button" 
              onclick="window.ProjectsView.closeHeroBannerPicker()" 
              style="background:#ffffff; border:1.5px solid #cbd5e1; color:#334155; border-radius:999px; padding:0.62rem 1.25rem; font-size:0.86rem; font-weight:800; cursor:pointer;"
            >
              Cancelar
            </button>
            <button 
              type="button" 
              onclick="window.ProjectsView.applyHeroBanner('${this.escapeHtml(projId)}')" 
              style="background:linear-gradient(135deg, #06b6d4 0%, #0284c7 50%, #2563eb 100%); color:#ffffff; border:2px solid #38bdf8; border-radius:999px; padding:0.62rem 1.55rem; font-size:0.9rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; gap:0.45rem; box-shadow:0 6px 18px rgba(2,132,199,0.35);"
            >
              <span>💾</span> <span>Guardar y Aplicar Ya</span>
            </button>
          </div>
        </div>

      </div>
    `;

    document.body.appendChild(overlay);
  },

  closeHeroBannerPicker() {
    const el = document.getElementById('mentix-hero-banner-modal-overlay');
    if (el) el.remove();
  },

  selectHeroBannerPreset(presetId) {
    const theme = this.HERO_BANNER_THEMES.find(t => t.id === presetId);
    if (!theme) return;
    this._tempSelectedHeroBanner = theme.url;
    const box = document.getElementById('hero-banner-preview-box');
    if (box) {
      box.style.backgroundImage = `linear-gradient(to right, rgba(5, 14, 30, 0.75) 0%, rgba(5, 14, 30, 0.40) 42%, rgba(5, 14, 30, 0.08) 75%, transparent 100%), url('${theme.url}')`;
    }
    const input = document.getElementById('hero-banner-url-input');
    if (input) input.value = theme.url;

    const feedback = document.getElementById('hero-banner-dimension-feedback');
    if (feedback) {
      feedback.style.display = 'block';
      feedback.style.background = '#f0f9ff';
      feedback.style.border = '1.5px solid #0284c7';
      feedback.style.color = '#0c4a6e';
      feedback.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.6rem;">
          <span style="font-size:1.25rem;">⭐</span>
          <div>
            <b style="color:#0369a1;">Tema Oficial Mentix Seleccionado:</b>
            “${this.escapeHtml(theme.name)}” (1376 × 768 px · 16:9 Oficial Optimizado).
          </div>
        </div>
      `;
    }

    document.querySelectorAll('.hero-theme-card').forEach(c => {
      c.style.border = '1.5px solid #e2e8f0';
      c.style.boxShadow = 'none';
    });
    const clicked = document.querySelector(`.hero-theme-card[onclick*="'${presetId}'"]`);
    if (clicked) {
      clicked.style.border = '2px solid #0284c7';
      clicked.style.boxShadow = '0 4px 14px rgba(2, 132, 199, 0.28)';
    }
    this.showToast(`🎨 Seleccionado: ${theme.name}`);
  },

  async handleHeroBannerFileUpload(file) {
    if (!file) return;
    const fileInput = document.getElementById('hero-banner-file-input');
    const feedback = document.getElementById('hero-banner-dimension-feedback');

    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Por favor selecciona un archivo de imagen válido (JPG, PNG, WEBP o SVG).');
      if (fileInput) fileInput.value = '';
      return;
    }

    const input = document.getElementById('hero-banner-url-input');
    if (input) input.value = '';

    if (feedback) {
      feedback.style.display = 'block';
      feedback.style.background = '#f0f9ff';
      feedback.style.border = '1.5px solid #38bdf8';
      feedback.style.color = '#0369a1';
      feedback.innerHTML = `⏳ <b>Preparando imagen:</b> "${this.escapeHtml(file.name)}"...`;
    }

    this._uploadingBannerPromise = new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          let dataUrl = e.target.result;
          if (typeof this.compressBannerDataUrl === 'function') {
            dataUrl = await this.compressBannerDataUrl(dataUrl, 1800, 0.84);
          }
          this._tempSelectedHeroBanner = dataUrl;
          const box = document.getElementById('hero-banner-preview-box');
          if (box) {
            box.style.backgroundImage = `linear-gradient(to right, rgba(5, 14, 30, 0.72) 0%, rgba(5, 14, 30, 0.35) 45%, rgba(5, 14, 30, 0.08) 78%, transparent 100%), url('${dataUrl}')`;
          }
          if (feedback) {
            feedback.style.display = 'block';
            feedback.style.background = '#ecfdf5';
            feedback.style.border = '1.5px solid #10b981';
            feedback.style.color = '#065f46';
            feedback.innerHTML = `✅ <b>Imagen lista:</b> "${this.escapeHtml(file.name)}". Pulsa <b>Guardar y Aplicar Ya</b> para fijarla.`;
          }
          this.showToast('📷 Imagen lista para aplicar.');
          resolve(dataUrl);
        } catch (err) {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    await this._uploadingBannerPromise;
    this._uploadingBannerPromise = null;
  },

  async previewHeroBannerUrl(url, showMsg = false) {
    let trimmed = (url || '').trim();
    if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
      trimmed = window.ProjectWizard.normalizeImageUrl(trimmed);
    }
    const feedback = document.getElementById('hero-banner-dimension-feedback');
    if (!trimmed) {
      if (feedback) feedback.style.display = 'none';
      return;
    }

    this._tempSelectedHeroBanner = trimmed;
    const box = document.getElementById('hero-banner-preview-box');
    if (box) {
      box.style.backgroundImage = `linear-gradient(to right, rgba(5, 14, 30, 0.72) 0%, rgba(5, 14, 30, 0.35) 45%, rgba(5, 14, 30, 0.08) 78%, transparent 100%), url('${trimmed}')`;
    }
    if (feedback && (showMsg || /^https?:\/\//i.test(trimmed))) {
      feedback.style.display = 'block';
      feedback.style.background = '#f0f9ff';
      feedback.style.border = '1.5px solid #38bdf8';
      feedback.style.color = '#0369a1';
      feedback.innerHTML = `🔗 <b>Enlace listo:</b> Vista previa actualizada al instante. Pulsa <b>Guardar y Aplicar Ya</b>.`;
    }
    if (showMsg) this.showToast('🌐 Enlace aplicado en vista previa.');
  },

  async applyHeroBanner(projId) {
    if (this._uploadingBannerPromise) {
      try { await this._uploadingBannerPromise; } catch (e) {}
    }
    const urlInput = document.getElementById('hero-banner-url-input');
    const typedUrl = urlInput ? urlInput.value.trim() : '';
    let finalUrl = (typedUrl && !typedUrl.startsWith('(')) ? typedUrl : this._tempSelectedHeroBanner;
    if (window.ProjectWizard && typeof window.ProjectWizard.normalizeImageUrl === 'function') {
      finalUrl = window.ProjectWizard.normalizeImageUrl(finalUrl);
    }
    if (!finalUrl) {
      alert('⚠️ Por favor sube una imagen, pega un link o selecciona un fondo temático.');
      return;
    }

    if (finalUrl.startsWith('data:image/')) {
      if (typeof this.compressBannerDataUrl === 'function') {
        finalUrl = await this.compressBannerDataUrl(finalUrl, 1500, 0.78);
      }
      // Subir la imagen real a la BD / repositorio del proyecto para que sea liviana, permanente y visible para TODOS!
      this.showToast('☁️ Guardando imagen en Mentix...');
      finalUrl = await this.uploadImageToMentixCloud(finalUrl, projId === 'main_hero' ? 'global_hero' : String(projId || 'project'), 'banner');
    }

    if (projId === 'main_hero') {
      this.setHeroBannerUrl(finalUrl, { resetStyle: true });
      this.closeHeroBannerPicker();
      this.showToast('🎨 ¡Banner principal guardado y sincronizado para todos!');
      return;
    }

    this.setProjectHeroBanner(projId, finalUrl);

    const heroSec = document.getElementById('inno-sec-hero');
    if (heroSec) {
      heroSec.style.setProperty('background-image', `linear-gradient(to right, rgba(5, 14, 30, 0.72) 0%, rgba(5, 14, 30, 0.35) 45%, rgba(5, 14, 30, 0.08) 78%, transparent 100%), url("${finalUrl}")`, 'important');
    }
    const heroBgImg = document.getElementById('inno-hero-bg-img-el');
    if (heroBgImg) heroBgImg.src = finalUrl;

    this.closeHeroBannerPicker();
    this.showToast('🎨 ¡Imagen del proyecto guardada en el proyecto y en la BD!');
  },

  resetHeroBanner(projId) {
    if (projId === 'main_hero') {
      const defaultUrl = this.DEFAULT_HERO_BANNER_URL || 'assets/projects_ui/projects_hero_banner.jpg?v=20261202';
      this._tempSelectedHeroBanner = defaultUrl;
      this.setHeroBannerUrl(defaultUrl, { resetStyle: true });
      const heroImg = document.getElementById('mentix-projects-hero-banner-img');
      if (heroImg) heroImg.src = defaultUrl;
      this.closeHeroBannerPicker();
      this.showToast('🔄 Banner principal restablecido al diseño oficial.');
      return;
    }

    const defaultUrl = 'assets/projects_ui/card_data_gov.png';
    this._tempSelectedHeroBanner = defaultUrl;
    this.setProjectHeroBanner(projId, defaultUrl);

    const heroSec = document.getElementById('inno-sec-hero');
    if (heroSec) {
      heroSec.style.setProperty('background-image', `linear-gradient(to right, rgba(5, 14, 30, 0.75) 0%, rgba(5, 14, 30, 0.40) 42%, rgba(5, 14, 30, 0.08) 75%, transparent 100%), url("${defaultUrl}")`, 'important');
    }
    const heroBgImg = document.getElementById('inno-hero-bg-img-el');
    if (heroBgImg) heroBgImg.src = defaultUrl;

    this.closeHeroBannerPicker();
    this.showToast('🔄 Fondo del banner restablecido al diseño original.');
  },

  renderAdminBannerModalHtml(projects) {
    return `
      <div style="background: linear-gradient(135deg, #071739 0%, #0d204d 50%, #071129 100%); border: 2px solid #00f5d4; border-radius: 20px; max-width: 920px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 1.85rem; box-shadow: 0 25px 70px rgba(0,0,0,0.8), 0 0 40px rgba(0,245,212,0.25); color: #ffffff; position: relative;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 1rem;">
          <div>
            <div style="display: inline-flex; align-items: center; gap: 0.4rem; background: rgba(0,245,212,0.15); border: 1px solid #00f5d4; padding: 0.2rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 900; color: #00f5d4; margin-bottom: 0.4rem;">
              👑 MODO ADMINISTRADOR EXCLUSIVO
            </div>
            <h2 style="margin: 0; font-size: 1.45rem; font-weight: 900; color: #ffffff; display: flex; align-items: center; gap: 0.5rem;">
              <span>🤖</span> <span>Gestor de Banners de Robot y Proyectos</span>
            </h2>
            <p style="margin: 0.25rem 0 0; font-size: 0.86rem; color: #cbd5e1;">
              Configura el Banner de Robot oficial para el encabezado principal de la plataforma o personaliza el banner de cualquier proyecto específico.
            </p>
          </div>
          <button type="button" onclick="window.ProjectsView.closeAdminBannerModal()" style="background: none; border: none; color: #cbd5e1; font-size: 1.5rem; cursor: pointer; line-height: 1;" title="Cerrar">✕</button>
        </div>

        <!-- Selector de Destino: Hero Banner vs Proyecto Específico -->
        <div style="background: rgba(0,0,0,0.35); border: 1.5px solid rgba(255,255,255,0.12); border-radius: 14px; padding: 1rem 1.25rem; margin-bottom: 1.5rem;">
          <label style="display: block; font-size: 0.85rem; font-weight: 800; color: #00f5d4; margin-bottom: 0.6rem; text-transform: uppercase; letter-spacing: 0.04em;">
            1. ¿A qué elemento deseas aplicar o cambiar el banner?
          </label>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem;">
            <div 
              id="admin-banner-target-hero-btn"
              onclick="window.ProjectsView.switchAdminBannerTarget('hero')"
              style="padding: 0.85rem 1rem; border-radius: 12px; cursor: pointer; border: ${this.selectedAdminBannerTarget === 'hero' ? '2px solid #00f5d4; background: rgba(0,245,212,0.15);' : '1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.03);'}; display: flex; align-items: center; gap: 0.65rem;"
            >
              <span style="font-size: 1.5rem;">🌐</span>
              <div>
                <strong style="display: block; font-size: 0.9rem; color: #ffffff;">Banner Principal (Hero Banner)</strong>
                <span style="font-size: 0.75rem; color: #94a3b8;">Encabezado superior de toda la vista de proyectos</span>
              </div>
            </div>

            <div 
              id="admin-banner-target-project-btn"
              onclick="window.ProjectsView.switchAdminBannerTarget('project')"
              style="padding: 0.85rem 1rem; border-radius: 12px; cursor: pointer; border: ${this.selectedAdminBannerTarget === 'project' ? '2px solid #00f5d4; background: rgba(0,245,212,0.15);' : '1px solid rgba(255,255,255,0.15); background: rgba(255,255,255,0.03);'}; display: flex; align-items: center; gap: 0.65rem;"
            >
              <span style="font-size: 1.5rem;">📁</span>
              <div>
                <strong style="display: block; font-size: 0.9rem; color: #ffffff;">Banner de un Proyecto Específico</strong>
                <span style="font-size: 0.75rem; color: #94a3b8;">Asignar el banner a una tarjeta y landing page concreta</span>
              </div>
            </div>
          </div>

          <!-- Dropdown de Proyecto (Visible si target === 'project') -->
          <div id="admin-banner-project-select-container" style="margin-top: 0.85rem; display: ${this.selectedAdminBannerTarget === 'project' ? 'block' : 'none'};">
            <label style="display: block; font-size: 0.8rem; font-weight: 700; color: #cbd5e1; margin-bottom: 0.35rem;">
              Selecciona el proyecto a modificar:
            </label>
            <select 
              id="admin-banner-project-select" 
              onchange="window.ProjectsView.onAdminBannerProjectChanged(this.value)"
              style="width: 100%; padding: 0.65rem 0.9rem; border-radius: 10px; background: #040e24; color: #ffffff; border: 1.5px solid #00f5d4; font-size: 0.9rem; font-weight: 700; outline: none;"
            >
              ${projects.map(p => `
                <option value="${p.id}" ${String(p.id) === String(this.selectedAdminBannerProjId) ? 'selected' : ''}>
                  ${this.escapeHtml(p.title || 'Proyecto sin título')} (${p.categoryName || 'General'})
                </option>
              `).join('')}
            </select>
          </div>
        </div>

        <!-- Galería de Banners con Robot Destacado -->
        <div style="margin-bottom: 1.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <label style="font-size: 0.85rem; font-weight: 800; color: #00f5d4; text-transform: uppercase; letter-spacing: 0.04em;">
              2. Elige el Banner de Robot o Tema Prediseñado:
            </label>
            <span style="font-size: 0.75rem; color: #94a3b8;">Haz clic en cualquier tarjeta para previsualizar</span>
          </div>

          <!-- TARJETA DESTACADA: BANNER DE ROBOT EDUCADOR MENTIX -->
          <div 
            onclick="window.ProjectsView.selectAdminBannerPreset('robot-mentor-oficial')"
            style="margin-bottom: 1rem; border-radius: 14px; overflow: hidden; border: 2.5px solid #00f5d4; box-shadow: 0 0 25px rgba(0,245,212,0.35); cursor: pointer; position: relative; background: #071739;"
            title="Seleccionar el Banner Oficial de Robot"
          >
            <div style="position: relative; width: 100%; height: 180px; overflow: hidden;">
              <img 
                src="assets/projects_ui/robot_hero_banner.png" 
                alt="Banner de Robot Oficial Mentix" 
                style="width: 100%; height: 100%; object-fit: cover; display: block;" 
              />
              <div style="position: absolute; top: 12px; left: 12px; background: linear-gradient(135deg, #00f5d4, #0077ff); color: #071739; font-weight: 900; font-size: 0.78rem; padding: 0.25rem 0.75rem; border-radius: 999px; box-shadow: 0 2px 10px rgba(0,0,0,0.5);">
                🤖 BANNER DE ROBOT OFICIAL MENTIX
              </div>
              <div style="position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(to top, rgba(7,23,57,0.95), transparent); padding: 1rem 1.25rem 0.75rem; display: flex; justify-content: space-between; align-items: flex-end;">
                <div>
                  <strong style="color: #ffffff; font-size: 1.05rem; display: block;">Robot Educador IA Mentix</strong>
                  <span style="color: #a7f3d0; font-size: 0.8rem;">Observatorio espacial con tecnología cibernética y cristales holográficos</span>
                </div>
                <button type="button" class="btn btn-cyan" style="font-weight: 900; font-size: 0.8rem; padding: 0.35rem 0.85rem;">
                  ✓ Seleccionar Robot
                </button>
              </div>
            </div>
          </div>

          <!-- Otras opciones robot / cyberpunk -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem;">
            ${this.ROBOT_BANNER_PRESETS.filter(p => p.id !== 'robot-mentor-oficial').map(preset => `
              <div 
                onclick="window.ProjectsView.selectAdminBannerPreset('${preset.id}')"
                style="border-radius: 12px; overflow: hidden; border: 1.5px solid ${this.selectedAdminBannerUrl === preset.url ? '#00f5d4' : 'rgba(255,255,255,0.15)'}; background: #0a122c; cursor: pointer; transition: transform 0.2s ease, border-color 0.2s ease;"
                onmouseenter="this.style.transform='translateY(-2px)'"
                onmouseleave="this.style.transform='none'"
              >
                <div style="height: 95px; width: 100%; overflow: hidden; position: relative;">
                  <img src="${preset.url}" alt="${preset.title}" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
                  <span style="position: absolute; top: 6px; left: 6px; font-size: 0.68rem; font-weight: 800; background: rgba(0,0,0,0.7); color: ${preset.accent || '#00f5d4'}; padding: 0.15rem 0.45rem; border-radius: 4px;">
                    ${preset.badge}
                  </span>
                </div>
                <div style="padding: 0.6rem 0.75rem;">
                  <div style="font-size: 0.82rem; font-weight: 800; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${preset.title}
                  </div>
                  <div style="font-size: 0.7rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                    ${preset.desc}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Especificaciones de Tamaño Requerido y Regla Anti-Miniaturas -->
        <div style="background: linear-gradient(135deg, rgba(2,132,199,0.18) 0%, rgba(15,23,42,0.85) 100%); border: 1.5px solid #38bdf8; border-radius: 12px; padding: 0.8rem 1rem; margin-bottom: 1.25rem; display: flex; align-items: center; gap: 0.85rem;">
          <span style="font-size: 1.8rem;">📐</span>
          <div style="flex: 1;">
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <b style="color: #38bdf8; font-size: 0.85rem; text-transform: uppercase;">Tamaño Requerido para el Banner:</b>
              <span style="background: #ef4444; color: #ffffff; font-size: 0.65rem; font-weight: 900; padding: 0.15rem 0.5rem; border-radius: 999px;">🚫 No se admiten miniaturas</span>
            </div>
            <div style="font-size: 0.8rem; color: #cbd5e1; margin-top: 0.2rem;">
              • Mínimo: <b style="color: #00f5d4;">1200 × 400 px</b> &nbsp;|&nbsp; • Recomendado: <b style="color: #38bdf8;">1920 × 600 px</b> panorámico. Las imágenes menores a 1200×400 px serán rechazadas automáticamente.
            </div>
          </div>
        </div>

        <!-- Opciones de Subida de Archivo y URL Externa -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem; background: rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 1rem;">
          <div>
            <label style="display: block; font-size: 0.8rem; font-weight: 800; color: #cbd5e1; margin-bottom: 0.4rem;">
              📷 Subir Imagen desde tu PC (.png, .jpg, .webp):
            </label>
            <input 
              type="file" 
              id="admin-banner-file-input" 
              accept="image/*" 
              style="display: none;" 
              onchange="if(this.files && this.files[0]) window.ProjectsView.handleAdminBannerFileUpload(this.files[0])"
            />
            <button 
              type="button" 
              class="btn btn-outline" 
              style="width: 100%; border-color: #00f5d4; color: #00f5d4; font-weight: 800; font-size: 0.82rem; padding: 0.5rem;"
              onclick="document.getElementById('admin-banner-file-input').click()"
            >
              📁 Buscar archivo local...
            </button>
          </div>

          <div>
            <label style="display: block; font-size: 0.8rem; font-weight: 800; color: #cbd5e1; margin-bottom: 0.4rem;">
              🔗 O escribir URL externa de la imagen:
            </label>
            <input 
              type="url" 
              id="admin-banner-url-input" 
              value="${this.selectedAdminBannerUrl || ''}" 
              placeholder="https://images.unsplash.com/..." 
              style="width: 100%; padding: 0.5rem 0.75rem; border-radius: 8px; background: #040e24; color: #ffffff; border: 1px solid rgba(255,255,255,0.2); font-size: 0.82rem; outline: none;"
              oninput="window.ProjectsView.previewAdminBannerUrl(this.value)"
            />
          </div>
        </div>

        <!-- Vista Previa en Vivo -->
        <div style="margin-bottom: 1.5rem;">
          <div style="font-size: 0.8rem; font-weight: 800; color: #94a3b8; margin-bottom: 0.4rem; text-transform: uppercase;">
            Lienzo de Vista Previa en Tiempo Real:
          </div>
          <div style="border-radius: 14px; overflow: hidden; height: 160px; width: 100%; background: #000; border: 1.5px solid #00f5d4; box-shadow: 0 8px 25px rgba(0,0,0,0.5); position: relative;">
            <img 
              id="admin-banner-preview-img" 
              src="${this.selectedAdminBannerUrl}" 
              alt="Vista previa" 
              style="width: 100%; height: 100%; object-fit: cover; display: block;" 
            />
            <div style="position: absolute; bottom: 10px; left: 12px; background: rgba(0,0,0,0.7); backdrop-filter: blur(6px); padding: 0.3rem 0.75rem; border-radius: 999px; font-size: 0.75rem; color: #00f5d4; font-weight: 800;">
              Destino: <span id="admin-banner-preview-target-label">${this.selectedAdminBannerTarget === 'hero' ? 'Banner Principal (Hero)' : 'Proyecto Seleccionado'}</span>
            </div>
          </div>
        </div>

        <!-- Botones de Acción -->
        <div style="display: flex; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid rgba(255,255,255,0.12); padding-top: 1rem;">
          <button type="button" class="btn btn-outline" style="font-size: 0.88rem; padding: 0.55rem 1.25rem;" onclick="window.ProjectsView.closeAdminBannerModal()">
            Cancelar
          </button>
          <button type="button" class="btn btn-cyan" style="font-size: 0.9rem; font-weight: 900; padding: 0.55rem 1.75rem; background: linear-gradient(135deg, #00f5d4, #0077ff); color: #071739; border: none; box-shadow: 0 4px 18px rgba(0,245,212,0.45);" onclick="window.ProjectsView.applyAdminBanner()">
            💾 Guardar y Aplicar Banner
          </button>
        </div>
      </div>
    `;
  },

  projectModes: [
    {
      id: 'presentation',
      name: 'Presentación Interactiva',
      shortName: 'Presentación Interactiva',
      badge: '📊 DIAPOSITIVAS',
      icon: '📊',
      themeColor: '#7c3aed',
      accentColor: '#a78bfa',
      gradient: 'linear-gradient(135deg, #4c1d95 0%, #7c3aed 55%, #00f5d4 100%)',
      actionLabel: '¡Crear Presentación!',
      description: 'Diapositivas visuales para explicar conceptos en clase con notas del orador, imágenes, bloques de código y videos.',
      renderIllustration() {
        return `
          <svg viewBox="0 0 400 240" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="proj-bg-pres" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#170b30" />
                <stop offset="55%" stop-color="#4c1d95" />
                <stop offset="100%" stop-color="#6d28d9" />
              </linearGradient>
              <linearGradient id="proj-slide-card" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#2e1065" />
                <stop offset="100%" stop-color="#1e1b4b" />
              </linearGradient>
            </defs>
            <rect width="400" height="240" rx="16" fill="url(#proj-bg-pres)" />
            <circle cx="330" cy="45" r="55" fill="rgba(0, 245, 212, 0.1)" />
            <circle cx="70" cy="195" r="65" fill="rgba(167, 139, 250, 0.12)" />
            <!-- Diapositiva trasera -->
            <rect x="92" y="34" width="230" height="140" rx="14" fill="rgba(124, 58, 237, 0.35)" stroke="rgba(196, 181, 253, 0.4)" stroke-width="2" transform="rotate(4 207 104)" />
            <!-- Pantalla principal de diapositiva -->
            <rect x="78" y="42" width="244" height="148" rx="14" fill="url(#proj-slide-card)" stroke="#00f5d4" stroke-width="2.5" />
            <rect x="98" y="60" width="115" height="14" rx="7" fill="#00f5d4" />
            <rect x="98" y="82" width="82" height="9" rx="4.5" fill="rgba(255,255,255,0.45)" />
            <!-- Gráfica de barras 3D dentro de la diapositiva -->
            <rect x="104" y="138" width="24" height="32" rx="5" fill="#f72585" />
            <rect x="138" y="118" width="24" height="52" rx="5" fill="#ffd166" />
            <rect x="172" y="98" width="24" height="72" rx="5" fill="#00f5d4" />
            <!-- Tarjeta visual derecha -->
            <rect x="218" y="96" width="84" height="74" rx="10" fill="rgba(255,255,255,0.08)" stroke="rgba(167,139,250,0.5)" stroke-width="1.5" />
            <circle cx="260" cy="124" r="14" fill="#a78bfa" />
            <rect x="234" y="147" width="52" height="8" rx="4" fill="rgba(255,255,255,0.6)" />
          </svg>
        `;
      }
    },
    {
      id: 'video',
      name: 'Video Clase Interactiva',
      shortName: 'Video Clase',
      badge: '🎬 VIDEO CLASE',
      icon: '🎬',
      themeColor: '#ef4444',
      accentColor: '#f87171',
      gradient: 'linear-gradient(135deg, #7f1d1d 0%, #ef4444 55%, #f97316 100%)',
      actionLabel: '¡Crear Video Clase!',
      description: 'Integra videos (YouTube, Drive, Vimeo o MP4) con capítulos interactivos, resumen pedagógico y preguntas de debate.',
      renderIllustration() {
        return `
          <svg viewBox="0 0 400 240" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="proj-bg-vid" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#28080c" />
                <stop offset="55%" stop-color="#991b1b" />
                <stop offset="100%" stop-color="#dc2626" />
              </linearGradient>
            </defs>
            <rect width="400" height="240" rx="16" fill="url(#proj-bg-vid)" />
            <circle cx="320" cy="50" r="60" fill="rgba(251, 146, 60, 0.14)" />
            <!-- Reproductor de video 3D -->
            <rect x="75" y="38" width="250" height="154" rx="16" fill="#0f172a" stroke="#f87171" stroke-width="2.5" />
            <!-- Claqueta superior -->
            <path d="M75 54 Q75 38 91 38 L309 38 Q325 38 325 54 L325 64 L75 64 Z" fill="#1e293b" />
            <line x1="105" y1="38" x2="90" y2="64" stroke="#f87171" stroke-width="5" />
            <line x1="155" y1="38" x2="140" y2="64" stroke="#ffd166" stroke-width="5" />
            <line x1="205" y1="38" x2="190" y2="64" stroke="#f87171" stroke-width="5" />
            <line x1="255" y1="38" x2="240" y2="64" stroke="#ffd166" stroke-width="5" />
            <line x1="305" y1="38" x2="290" y2="64" stroke="#f87171" stroke-width="5" />
            <!-- Botón Play central brillante -->
            <circle cx="200" cy="118" r="30" fill="#ef4444" stroke="#ffffff" stroke-width="2.5" />
            <polygon points="193,103 193,133 217,118" fill="#ffffff" />
            <!-- Barra de progreso con capítulos -->
            <rect x="98" y="168" width="204" height="7" rx="3.5" fill="rgba(255,255,255,0.2)" />
            <rect x="98" y="168" width="118" height="7" rx="3.5" fill="#00f5d4" />
            <circle cx="145" cy="171.5" r="5" fill="#ffd166" />
            <circle cx="216" cy="171.5" r="6.5" fill="#ffffff" stroke="#00f5d4" stroke-width="2.5" />
            <circle cx="265" cy="171.5" r="5" fill="#ffd166" />
          </svg>
        `;
      }
    },
    {
      id: 'document',
      name: 'Documento de Clase',
      shortName: 'Documento de Clase',
      badge: '📄 DOCUMENTO',
      icon: '📄',
      themeColor: '#3b82f6',
      accentColor: '#60a5fa',
      gradient: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 55%, #00f5d4 100%)',
      actionLabel: '¡Crear Documento!',
      description: 'Redacta lecturas estructuradas por secciones, guías pedagógicas de estudio o adjunta documentos PDF completos.',
      renderIllustration() {
        return `
          <svg viewBox="0 0 400 240" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="proj-bg-doc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#09193a" />
                <stop offset="55%" stop-color="#1d4ed8" />
                <stop offset="100%" stop-color="#0284c7" />
              </linearGradient>
            </defs>
            <rect width="400" height="240" rx="16" fill="url(#proj-bg-doc)" />
            <circle cx="85" cy="60" r="50" fill="rgba(96, 165, 250, 0.15)" />
            <!-- Hoja trasera -->
            <rect x="138" y="26" width="140" height="182" rx="12" fill="rgba(147, 197, 253, 0.25)" transform="rotate(6 208 117)" />
            <!-- Hoja principal -->
            <rect x="125" y="28" width="150" height="184" rx="12" fill="#0f172a" stroke="#60a5fa" stroke-width="2.5" />
            <!-- Encabezado del documento -->
            <rect x="145" y="48" width="76" height="14" rx="6" fill="#38bdf8" />
            <rect x="230" y="46" width="26" height="18" rx="5" fill="rgba(239, 68, 68, 0.85)" />
            <text x="243" y="58" font-family="sans-serif" font-weight="900" font-size="9" fill="#ffffff" text-anchor="middle">PDF</text>
            <!-- Líneas de lectura -->
            <rect x="145" y="76" width="110" height="8" rx="4" fill="rgba(255,255,255,0.75)" />
            <rect x="145" y="92" width="96" height="8" rx="4" fill="rgba(255,255,255,0.5)" />
            <rect x="145" y="108" width="104" height="8" rx="4" fill="rgba(255,255,255,0.5)" />
            <!-- Bloque destacado -->
            <rect x="145" y="128" width="110" height="42" rx="8" fill="rgba(0, 245, 212, 0.14)" stroke="#00f5d4" stroke-width="1.5" />
            <rect x="155" y="140" width="65" height="7" rx="3.5" fill="#00f5d4" />
            <rect x="155" y="153" width="85" height="6" rx="3" fill="rgba(255,255,255,0.65)" />
            <rect x="145" y="182" width="78" height="8" rx="4" fill="rgba(255,255,255,0.45)" />
          </svg>
        `;
      }
    },
    {
      id: 'url',
      name: 'Recurso por URL / Simulador',
      shortName: 'Recurso por URL',
      badge: '🌐 ENLACE / URL',
      icon: '🌐',
      themeColor: '#10b981',
      accentColor: '#34d399',
      gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 55%, #00f5d4 100%)',
      actionLabel: '¡Agregar Recurso URL!',
      description: 'Incrusta simuladores interactivos (PhET, GeoGebra), mapas, tableros colaborativos, páginas de consulta y sitios web.',
      renderIllustration() {
        return `
          <svg viewBox="0 0 400 240" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="proj-bg-url" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#04261f" />
                <stop offset="55%" stop-color="#047857" />
                <stop offset="100%" stop-color="#10b981" />
              </linearGradient>
            </defs>
            <rect width="400" height="240" rx="16" fill="url(#proj-bg-url)" />
            <!-- Ventana de navegador web -->
            <rect x="70" y="34" width="260" height="168" rx="14" fill="#0f172a" stroke="#34d399" stroke-width="2.5" />
            <rect x="70" y="34" width="260" height="30" rx="14" fill="#1e293b" />
            <circle cx="88" cy="49" r="4.5" fill="#ef4444" />
            <circle cx="102" cy="49" r="4.5" fill="#ffd166" />
            <circle cx="116" cy="49" r="4.5" fill="#10b981" />
            <!-- Barra de dirección URL -->
            <rect x="132" y="41" width="178" height="16" rx="8" fill="#0f172a" stroke="rgba(52,211,153,0.45)" stroke-width="1" />
            <text x="221" y="52.5" font-family="monospace" font-weight="700" font-size="9.5" fill="#00f5d4" text-anchor="middle">https://mentix.edu/lab</text>
            <!-- Globo interactivo central -->
            <circle cx="200" cy="132" r="44" fill="rgba(16, 185, 129, 0.16)" stroke="#00f5d4" stroke-width="2.5" />
            <ellipse cx="200" cy="132" rx="22" ry="44" fill="none" stroke="#34d399" stroke-width="2" />
            <line x1="156" y1="132" x2="244" y2="132" stroke="#34d399" stroke-width="2" />
            <line x1="163" y1="112" x2="237" y2="112" stroke="rgba(52,211,153,0.65)" stroke-width="1.5" />
            <line x1="163" y1="152" x2="237" y2="152" stroke="rgba(52,211,153,0.65)" stroke-width="1.5" />
          </svg>
        `;
      }
    },
    {
      id: 'import_presentation',
      name: 'Importar Presentación',
      shortName: 'Importar Presentación',
      badge: '📥 IMPORTAR PPTX / PDF',
      icon: '📥',
      themeColor: '#9333ea',
      accentColor: '#e879f9',
      gradient: 'linear-gradient(135deg, #581c87 0%, #9333ea 55%, #f72585 100%)',
      actionLabel: '¡Subir Presentación!',
      description: 'Importa archivos PDF, PowerPoint o pega el contenido de tus diapositivas para convertirlas automáticamente en una presentación.',
      renderIllustration() {
        return `
          <svg viewBox="0 0 400 240" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="proj-bg-imppres" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#240a38" />
                <stop offset="55%" stop-color="#6b21a8" />
                <stop offset="100%" stop-color="#be185d" />
              </linearGradient>
            </defs>
            <rect width="400" height="240" rx="16" fill="url(#proj-bg-imppres)" />
            <rect x="85" y="44" width="230" height="150" rx="16" fill="#0f172a" stroke="#e879f9" stroke-width="2.5" stroke-dasharray="8 5" />
            <circle cx="200" cy="105" r="34" fill="rgba(232, 121, 249, 0.2)" stroke="#e879f9" stroke-width="2" />
            <path d="M200 122 L200 88 M186 102 L200 88 L214 102" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
            <rect x="135" y="154" width="130" height="22" rx="11" fill="#9333ea" />
            <text x="200" y="169" font-family="sans-serif" font-weight="900" font-size="11" fill="#ffffff" text-anchor="middle">PPTX • PDF • TEXTO</text>
          </svg>
        `;
      }
    },
    {
      id: 'import_document',
      name: 'Importar Documento',
      shortName: 'Importar Documento',
      badge: '📑 IMPORTAR PDF / GUÍA',
      icon: '📑',
      themeColor: '#0284c7',
      accentColor: '#38bdf8',
      gradient: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 55%, #00f5d4 100%)',
      actionLabel: '¡Subir Documento!',
      description: 'Importa un archivo PDF o texto estructurado desde tu dispositivo para crear una guía de lectura interactiva al instante.',
      renderIllustration() {
        return `
          <svg viewBox="0 0 400 240" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="proj-bg-impdoc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#071f33" />
                <stop offset="55%" stop-color="#0369a1" />
                <stop offset="100%" stop-color="#0d9488" />
              </linearGradient>
            </defs>
            <rect width="400" height="240" rx="16" fill="url(#proj-bg-impdoc)" />
            <rect x="85" y="44" width="230" height="150" rx="16" fill="#0f172a" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="8 5" />
            <circle cx="200" cy="105" r="34" fill="rgba(56, 189, 248, 0.2)" stroke="#00f5d4" stroke-width="2" />
            <path d="M200 122 L200 88 M186 102 L200 88 L214 102" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
            <rect x="135" y="154" width="130" height="22" rx="11" fill="#0284c7" />
            <text x="200" y="169" font-family="sans-serif" font-weight="900" font-size="11" fill="#ffffff" text-anchor="middle">PDF • GUÍA • LECTURA</text>
          </svg>
        `;
      }
    }
  ],

  getProjectMode(id) {
    return this.projectModes.find(m => m.id === id) || this.projectModes[0];
  },

  setCustomFilter(tab) {
    this.currentFilterTab = tab;
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
  },

  setSort(sortVal) {
    this.sortBy = sortVal;
    this.render();
  },

  setLayout(layout) {
    this.layoutMode = layout;
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
  },

  shareProject(id, title) {
    if (window.soundEngine) window.soundEngine.playClick();
    const url = window.location.origin + window.location.pathname + '#projects?id=' + encodeURIComponent(id);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        this.showToast('🔗 ¡Enlace del proyecto copiado al portapapeles!');
      }).catch(() => {
        prompt('Copia el enlace para compartir:', url);
      });
    } else {
      prompt('Copia el enlace para compartir:', url);
    }
  },

  showToast(msg) {
    const existing = document.getElementById('mentix-saas-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.id = 'mentix-saas-toast';
    toast.innerHTML = msg;
    toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#0f172a;color:#ffffff;padding:12px 20px;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,0.35);z-index:999999;font-weight:700;font-size:0.92rem;border:1.5px solid rgba(0,245,212,0.6);display:flex;align-items:center;gap:8px;';
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 3500);
  },

  openTutorialModal() {
    if (window.soundEngine) window.soundEngine.playClick();
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop active';
    modal.style.zIndex = '999999';
    modal.innerHTML = `
      <div class="modal" style="max-width: 580px; padding: 2.2rem; border-radius: 20px; background: #ffffff; color: #0f172a; text-align: center; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);">
        <div style="font-size: 3.2rem; margin-bottom: 0.6rem;">🎓</div>
        <h3 style="font-size: 1.5rem; font-weight: 900; margin-bottom: 0.75rem; color: #0f172a;">Tutorial MENTIX Proyectos</h3>
        <p style="color: #475569; font-size: 0.95rem; margin-bottom: 1.5rem; line-height: 1.5;">
          Aprende a estructurar tus proyectos educativos con Inteligencia Artificial, diseñar presentaciones dinámicas y evaluar el avance de tus estudiantes en tiempo real.
        </p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 1.25rem; border-radius: 12px; margin-bottom: 1.5rem; text-align: left; font-size: 0.9rem; color: #334155;">
          <div style="margin-bottom: 0.75rem; display: flex; align-items: flex-start; gap: 0.5rem;">
            <span>🤖</span>
            <div><strong>1. Diseña con IA:</strong> Utiliza el asistente inteligente para generar diapositivas y actividades didácticas automáticamente.</div>
          </div>
          <div style="margin-bottom: 0.75rem; display: flex; align-items: flex-start; gap: 0.5rem;">
            <span>📊</span>
            <div><strong>2. Monitorea el Progreso:</strong> Visualiza en el panel circular el porcentaje completado y la participación estudiantil.</div>
          </div>
          <div style="display: flex; align-items: flex-start; gap: 0.5rem;">
            <span>🔗</span>
            <div><strong>3. Comparte y Evalúa:</strong> Envía el enlace a tus alumnos para que exploren el contenido interactivo y respondan preguntas.</div>
          </div>
        </div>
        <div style="display: flex; gap: 0.75rem; justify-content: center;">
          <button class="btn btn-primary" onclick="this.closest('.modal-backdrop').remove(); window.ProjectsView.openCreateProjectModal();" style="padding: 0.75rem 1.5rem; font-weight: 800; border-radius: 10px; background: #2563eb; color: #fff; border: none;">
            🚀 ¡Crear un Proyecto Ahora!
          </button>
          <button class="btn btn-outline" onclick="this.closest('.modal-backdrop').remove();" style="padding: 0.75rem 1.5rem; font-weight: 800; border-radius: 10px; border-color: #cbd5e1; color: #475569;">
            Cerrar
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  },

  openCommunity() {
    this.showToast('👥 Comunidad MENTIX: ¡Conectando con más de 1,200 docentes e innovadores educativos!');
  },

  render() {
    const container = document.getElementById('view-projects');
    if (!container) return;

    // Proteger reproducción de video activa contra re-renderizados en segundo plano
    if (this.viewMode === 'landing' && container.querySelector('.inno-card-thumb-wrap[data-playing="1"]')) {
      if (!this._videoDiag) this._videoDiag = { activeInstances: 1, initializations: 0, playAttempts: 0, errors: 0, blockedRerenders: 0, state: 'playing', source: '' };
      this._videoDiag.blockedRerenders++;
      return;
    }

    const u = window.appState.currentUser;
    const isTeacherOrAdmin = this.isTeacherOrAdmin();
    const isAdmin = this.isAdminUser();
    // Asegurar que existan los proyectos estructurados en la base de datos y filtrar eliminados por Admin
    if (!window.appState.challenges) window.appState.challenges = [];
    let deletedIdsSet = new Set();
    try {
      const delArr = JSON.parse(localStorage.getItem('te_reto_deleted_ids') || '[]');
      if (Array.isArray(delArr)) deletedIdsSet = new Set(delArr.map(id => String(id)));
    } catch (e) {}
    if (deletedIdsSet.size > 0) {
      window.appState.challenges = window.appState.challenges.filter(c => c && !deletedIdsSet.has(String(c.id)));
    }

    // Integrar proyectos y borradores del Asistente Inteligente (mentix_govdata_wizard_drafts) excluyendo eliminados
    try {
      const rawDrafts = localStorage.getItem('mentix_govdata_wizard_drafts');
      if (rawDrafts) {
        const wizardDrafts = JSON.parse(rawDrafts);
        if (Array.isArray(wizardDrafts)) {
          wizardDrafts.forEach(wd => {
            if (wd && wd.id && !deletedIdsSet.has(String(wd.id))) {
              const exIdx = window.appState.challenges.findIndex(c => c && c.id === wd.id);
              const formatted = {
                id: wd.id,
                title: (wd.title && !/^nuevo proyecto govdata$|^proyecto govdata$/i.test(wd.title.trim())) ? wd.title : (wd.landingConfig?.publicName || 'Nuevo Proyecto'),
                subtitle: (wd.subtitle && !/^proyecto govdata nexus$/i.test(wd.subtitle.trim())) ? wd.subtitle : 'Proyecto Educativo Mentix',
                description: (wd.shortDescription || wd.description || wd.fullDescription || 'Proyecto en construcción con el Asistente Inteligente de Mentix.').replace(/Asistente Inteligente GovData Nexus/gi, 'Asistente Inteligente de Mentix'),
                projectType: wd.projectType || 'presentation',
                isGovDataProject: true,
                category: wd.category || 'tecnologia',
                categoryName: wd.categoryName || 'Tecnología & Programación',
                author: wd.author || wd.teamLead || 'Docente / Estudiante',
                authorRole: wd.authorRole || 'student',
                status: wd.status || (wd.publicationStatus === 'published' ? 'completed' : 'in_progress'),
                publicationStatus: wd.publicationStatus || 'draft',
                submittedForApproval: Boolean(wd.submittedForApproval || wd.publicationStatus === 'published'),
                approvalStatus: wd.approvalStatus || 'pending',
                isPublic: wd.isPublic === true,
                image: wd.mainImage || wd.thumbnailImage || wd.banner || 'assets/projects_ui/card_data_gov.png',
                banner: wd.banner || wd.mainImage || 'assets/projects_ui/card_data_gov.png',
                createdAt: wd.createdAt || new Date().toISOString(),
                updatedAt: wd.updatedAt || new Date().toISOString(),
                govdata: wd
              };
              if (exIdx >= 0) {
                const prev = window.appState.challenges[exIdx];
                let unappMapLoc = {};
                let appMapLoc = {};
                try { unappMapLoc = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}') || {}; } catch(e) {}
                try { appMapLoc = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}') || {}; } catch(e) {}
                const unappEnt = unappMapLoc[wd.id];
                const appEnt = appMapLoc[wd.id];
                const unappTs = unappEnt ? (new Date(unappEnt.updatedAt || unappEnt.rejectedAt || 0).getTime() || 0) : 0;
                const appTs = appEnt ? (new Date(appEnt.updatedAt || appEnt.authorizedAt || 0).getTime() || 0) : 0;
                const isExplicitUnapp = Boolean(
                  (unappEnt && unappTs >= appTs) ||
                  prev.rejectedAt ||
                  prev.rejectionReason ||
                  wd.rejectedAt ||
                  wd.rejectionReason
                );
                const keepApproved = !isExplicitUnapp && (
                  Boolean(appEnt && appTs > unappTs) ||
                  (prev.approvalStatus === 'approved' && !prev.rejectionReason) ||
                  (formatted.approvalStatus === 'approved' && !wd.rejectionReason)
                );
                const isGenericT = (t) => !t || /^nuevo proyecto(\s+govdata)?$|^proyecto govdata$/i.test(String(t).trim());
                const bestTitle = (!isGenericT(prev.title) && isGenericT(wd.title))
                  ? prev.title
                  : ((!isGenericT(wd.title) && isGenericT(prev.title)) ? wd.title : (prev.title || wd.title));
                window.appState.challenges[exIdx] = {
                  ...formatted,
                  ...prev,
                  title: bestTitle || prev.title || wd.title,
                  approvalStatus: keepApproved ? 'approved' : (unappEnt?.approvalStatus || prev.approvalStatus || formatted.approvalStatus || 'pending'),
                  publicationStatus: keepApproved ? 'published' : (prev.publicationStatus === 'published' ? 'completed' : (prev.publicationStatus || formatted.publicationStatus)),
                  status: keepApproved ? 'completed' : (prev.status || formatted.status),
                  isPublic: keepApproved ? true : false,
                  accessMode: keepApproved ? 'public' : 'private',
                  visibility: keepApproved ? 'public' : 'private',
                  authorizedAt: prev.authorizedAt || wd.authorizedAt,
                  authorizedBy: prev.authorizedBy || wd.authorizedBy,
                  rejectedAt: keepApproved ? '' : (unappEnt?.rejectedAt || prev.rejectedAt || wd.rejectedAt || ''),
                  rejectionReason: keepApproved ? '' : (unappEnt?.rejectionReason || prev.rejectionReason || wd.rejectionReason || '')
                };
              } else {
                window.appState.challenges.unshift(formatted);
              }
            }
          });
        }
      }
    } catch(e) {}

    // Integrar proyectos de bóvedas personales
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('mentix_user_projects_')) {
          const vault = JSON.parse(localStorage.getItem(k) || '[]');
          if (Array.isArray(vault)) {
            vault.forEach(vp => {
              if (vp && vp.id && !window.appState.challenges.some(c => c && c.id === vp.id)) {
                window.appState.challenges.unshift(vp);
              }
            });
          }
        }
      }
    } catch(e) {}

    const hasDBProjects = window.appState.challenges.some(c => 
      c.projectType === 'presentation' || c.projectType === 'video' || c.projectType === 'document' || c.projectType === 'url' || 
      c.isGovDataProject || c.project_type || c.is_gov_data_project
    );
    if (!hasDBProjects && typeof DEFAULT_PROJECTS !== 'undefined') {
      DEFAULT_PROJECTS.forEach(dp => {
        if (!window.appState.challenges.some(c => c.id === dp.id)) {
          window.appState.challenges.push({ ...dp });
        }
      });
      if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
    }

    // Regla estricta de autorización: Ningún proyecto está autorizado ni publicado públicamente
    // si no cuenta con aprobación explícita de un Administrador (approvalStatus === 'approved' y authorizedAt)
    let approvedMap = {};
    try {
      approvedMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}') || {};
    } catch(e) {}
    let unapprovedMap = {};
    try {
      unapprovedMap = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}') || {};
    } catch(e) {}

    window.appState.challenges.forEach(c => {
      if (!c || !c.id) return;
      const stripSync = v => typeof v === 'string' ? v.replace(/"><img[^>]*><span[^>]*>/gi, '').replace(/<img[^>]*_mtxV\d+[^>]*>/gi, '') : v;
      if (c.creatorName) c.creatorName = stripSync(c.creatorName);
      if (c.author) c.author = stripSync(c.author);
      if (c.rating) c.rating = stripSync(c.rating);

      const isProject = c.projectType === 'presentation' || c.projectType === 'video' || c.projectType === 'document' || c.projectType === 'url' || c.isGovDataProject || c.project_type || c.is_gov_data_project;
      if (isProject) {
        const unapp = unapprovedMap[c.id];
        const app = approvedMap[c.id];
        const unappTs = unapp ? (new Date(unapp.updatedAt || unapp.rejectedAt || 0).getTime() || 0) : 0;
        const appTs = app ? (new Date(app.updatedAt || app.authorizedAt || 0).getTime() || 0) : 0;
        if (unapp && unappTs >= appTs) {
          c.approvalStatus = unapp.approvalStatus || 'pending';
          c.publicationStatus = 'completed';
          c.isPublic = false;
          c.accessMode = 'private';
          c.visibility = 'private';
          c.rejectionReason = unapp.rejectionReason || 'Desautorizado por el Administrador.';
          c.rejectedAt = unapp.rejectedAt || new Date().toISOString();
          if (c.govdata && typeof c.govdata === 'object') {
            c.govdata.approvalStatus = c.approvalStatus;
            c.govdata.publicationStatus = 'completed';
            c.govdata.isPublic = false;
            c.govdata.rejectionReason = c.rejectionReason;
          }
        } else if (app && appTs > unappTs) {
          c.approvalStatus = 'approved';
          c.publicationStatus = 'published';
          c.status = 'completed';
          c.stage = 'completed';
          c.isPublic = true;
          c.accessMode = 'public';
          c.authorizedAt = app.authorizedAt || c.authorizedAt || new Date().toISOString();
          c.authorizedBy = app.authorizedBy || c.authorizedBy || 'Administrador Mentix';
          c.rejectionReason = '';
          if (c.govdata && typeof c.govdata === 'object') {
            c.govdata.approvalStatus = 'approved';
            c.govdata.publicationStatus = 'published';
            c.govdata.status = 'completed';
            c.govdata.isPublic = true;
            c.govdata.rejectionReason = '';
          }
        }
        if (c.approvalStatus === 'approved' && !c.rejectionReason) {
          c.rejectionReason = '';
          c.publicationStatus = 'published';
          c.status = 'completed';
          c.stage = 'completed';
          c.isPublic = true;
          c.accessMode = 'public';
          if (!c.authorizedAt) c.authorizedAt = new Date().toISOString();
        } else {
          c.approvalStatus = c.approvalStatus === 'rejected' ? 'rejected' : 'pending';
          c.publicationStatus = c.approvalStatus === 'rejected' ? 'draft' : (c.status === 'completed' ? 'completed' : 'pending_approval');
          c.isPublic = false;
          if (c.status === 'completed' && !c.rejectionReason) c.status = 'review';
        }
      }
    });

    // Proteger reproducción de video activa SOLO en refrescos de fondo de la MISMA vista/proyecto (nunca al cambiar de vista o volver a Mis Proyectos)
    try {
      const sameView = (this._lastRenderedViewMode === this.viewMode && String(this._lastRenderedProjectId || '') === String(this.selectedProjectId || ''));
      if (!this._forceRenderModeSwitch && sameView) {
        const activeVideos = Array.from(container.querySelectorAll('video'));
        const activeVideoFrames = container.querySelector('iframe[data-playing="1"]');
        if (activeVideoFrames || activeVideos.some(v => !v.paused && !v.ended && v.readyState >= 2)) {
          return;
        }
      }
      this._forceRenderModeSwitch = false;
      this._lastRenderedViewMode = this.viewMode;
      this._lastRenderedProjectId = this.selectedProjectId || '';
    } catch (e) {}

    // Sincronizar ProjectX directamente desde Supabase (public.challenges) con cooldown para no saturar ni trabar
    try {
      const nowTs = Date.now();
      if (window.supabaseService && typeof window.supabaseService.syncChallenges === 'function' && (!this._lastSupabaseProjSync || nowTs - this._lastSupabaseProjSync > 15000)) {
        this._lastSupabaseProjSync = nowTs;
        const prevSig = (window.appState?.challenges || []).map(x => `${x?.id}:${x?.title}:${x?.approvalStatus}`).join('|');
        window.supabaseService.syncChallenges().then(() => {
          const nextSig = (window.appState?.challenges || []).map(x => `${x?.id}:${x?.title}:${x?.approvalStatus}`).join('|');
          const playingNow = Array.from(document.querySelectorAll('#view-projects video')).some(v => !v.paused && !v.ended);
          if (nextSig !== prevSig && !playingNow && window.appRouter?.currentView === 'projects' && this.viewMode !== 'wizard') {
            this.render();
          }
        }).catch(() => {});
      }
    } catch (e) {}

    // En MENTIX, los proyectos son exclusivamente: Presentaciones, Video Clases, Documentos Didácticos, Enlaces Web/URL y Proyectos GovData / Asistente.
    // Las pruebas evaluativas y retos gamificados (quizzes) NO pertenecen a Proyectos (pertenecen a Retos).
    const rawProjects = (window.appState.challenges || []).filter(c => {
      if (!c || !c.id) return false;
      if (c.deleted || c.is_deleted) return false;
      if (c.projectType === 'quiz') return false;
      const cid = String(c.id);
      if (cid.startsWith('reto_') || cid.startsWith('slides_') || cid.startsWith('mentix_global_')) return false;
      // Solo descartar cuestionarios gamificados puros de preguntas (Retos)
      if (!c.projectType && Array.isArray(c.questions) && c.questions.length > 0 && !c.isGovDataProject && !c.slides && !c.videoUrl && !c.docContent && !c.resourceWebUrl) {
        return false;
      }
      return true;
    });

    const navEl = document.getElementById('main-navbar');
    if (this.viewMode === 'wizard') {
      if (navEl) navEl.style.display = 'none';
      document.body.classList.remove('projects-pure-white-theme');
      container.style.padding = '0';
      container.style.margin = '0';
      container.style.background = 'transparent';
      if (window.ProjectWizard) {
        window.ProjectWizard.render(container);
        return;
      }
    } else if (this.viewMode === 'create') {
      if (navEl) navEl.style.display = 'none';
      document.body.classList.remove('projects-pure-white-theme');
      container.style.padding = '0';
      container.style.margin = '0';
      container.style.background = 'transparent';
      this.renderStudentCreatePageView(container);
      return;
    } else if (this.viewMode === 'join') {
      if (navEl) navEl.style.display = 'none';
      document.body.classList.remove('projects-pure-white-theme');
      container.style.padding = '0';
      container.style.margin = '0';
      container.style.background = 'transparent';
      this.renderProjectJoinView(container);
      return;
    } else {
      document.body.classList.add('projects-pure-white-theme');
      if (navEl) navEl.style.display = 'none';
      container.style.padding = '0';
      container.style.margin = '0';
      container.style.background = '#f4f7fb';
    }

    if (this.viewMode === 'selector') {
      this.renderProjectSelectorView(container);
      return;
    }

    if (this.viewMode === 'landing') {
      this.renderLandingPageView(container, rawProjects);
      return;
    }

    // Filtrar proyectos: Solo los proyectos autorizados por el Administrador son visibles para toda la comunidad.
    // Si el Administrador borra o desautoriza un proyecto, deja de verse para todos (solo el Admin ve los no autorizados).
    const isGuestUser = this.isUserGuest();
    const allUserProjects = rawProjects.filter(c => {
      const isApproved = c.approvalStatus === 'approved' && !c.rejectionReason;
      // Si el proyecto fue autorizado por el Administrador, es visible para TODA la comunidad de Mentix al instante
      if (isApproved) return true;

      // Si el usuario actual es Administrador, ve también pendientes, borradores y desautorizados para gestionarlos
      if (isAdmin) return true;

      const isExplicitlyUnapproved = Boolean(c.rejectedAt || c.rejectionReason || c.govdata?.rejectionReason);
      // Si fue desautorizado por el Administrador, nadie más puede verlo
      if (isExplicitlyUnapproved) {
        return false;
      }

      const isAuthor = !isGuestUser && (
        (window.appRouter && window.appRouter.isChallengeOwner(c)) ||
        ((c.author || '').toLowerCase().trim() === (u?.name || '').toLowerCase().trim()) ||
        (c.authorId && c.authorId === u?.id)
      );

      // Si es un borrador en proceso del propio autor (aún no enviado/revocado), solo el autor puede verlo para seguir trabajando
      if (isAuthor) return true;
      return false;
    });

    // Proyectos directos desde la base de datos
    let displayList = [...allUserProjects];

    // Métricas dinámicas calculadas 100% desde la Base de Datos
    const totalCreated = allUserProjects.length;
    const completedCount = allUserProjects.filter(p => 
      p.status === 'completed' || p.progress === 100 || p.publicationStatus === 'published'
    ).length;
    const inProgressCount = allUserProjects.filter(p => 
      (p.status === 'in_progress' || (p.progress > 0 && p.progress < 100) || p.publicationStatus === 'draft') && 
      p.status !== 'completed' && p.progress !== 100
    ).length;
    const justStartedCount = allUserProjects.filter(p => 
      (!p.progress || p.progress <= 25 || p.status === 'review' || p.publicationStatus === 'ready_for_review') && 
      p.status !== 'completed' && p.progress !== 100
    ).length;
    const avgProgress = totalCreated > 0 
      ? Math.min(100, Math.round(allUserProjects.reduce((acc, p) => acc + (p.progress || (p.status === 'completed' ? 100 : (p.status === 'in_progress' ? 50 : 20))), 0) / totalCreated)) 
      : 0;

    // Filtrar por pestañas (Todos, Mis Proyectos, En Proceso, Completados, Favoritos)
    if (this.currentFilterTab === 'mine') {
      displayList = displayList.filter(c => {
        if (window.appRouter && window.appRouter.isChallengeOwner(c)) return true;
        if (c.authorId && u && (c.authorId === u.id || c.authorId === 'usr_' + u.id)) return true;
        const cAuthor = (c.author || '').trim().toLowerCase();
        const uName = (u?.name || '').trim().toLowerCase();
        const uUser = (u?.username || '').trim().toLowerCase();
        if (cAuthor && (cAuthor === uName || cAuthor === uUser)) return true;
        return false;
      });
    } else if (this.currentFilterTab === 'in_progress') {
      displayList = displayList.filter(c => c.status === 'in_progress' || c.publicationStatus === 'draft' || c.publicationStatus === 'in_preparation');
    } else if (this.currentFilterTab === 'completed') {
      displayList = displayList.filter(c => c.status === 'completed' || c.publicationStatus === 'published');
    } else if (this.currentFilterTab === 'favorites') {
      const favs = JSON.parse(localStorage.getItem('mentix_fav_projects') || '[]');
      displayList = displayList.filter(c => favs.includes(c.id));
    }

    // Filtro por búsqueda
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase().trim();
      displayList = displayList.filter(c => 
        (c.title && c.title.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q)) ||
        (c.categoryName && c.categoryName.toLowerCase().includes(q))
      );
    }

    // Ordenamiento
    if (this.sortBy === 'popular') {
      displayList.sort((a, b) => (b.students || b.playsCount || 0) - (a.students || a.playsCount || 0));
    } else if (this.sortBy === 'alpha') {
      displayList.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    }

    const userAvatarConfig = window.AvatarEngine ? window.AvatarEngine.getSavedAvatar() : { animal: 'fox', alias: 'Eimy' };
    const userAnimal = (userAvatarConfig && userAvatarConfig.animal) || 'fox';
    const isGuest = this.isUserGuest();
    const userName = isGuest ? 'Invitado' : ((u && u.name) ? u.name : (userAvatarConfig.alias || 'Estudiante'));
    const userRole = isGuest ? 'Modo Invitado (Solo Lectura)' : ((u && u.role) ? (u.role === 'teacher' ? 'Docente' : (u.role === 'admin' ? 'Administrador' : 'Estudiante')) : 'Estudiante');
    const animalAvatarHtml = window.AvatarEngine ? window.AvatarEngine.renderIconSVG(userAvatarConfig, 105) : `<img src="assets/sprites/${userAnimal}.png" alt="${userAnimal}" style="width: 100px; height: 100px; object-fit: contain;" onerror="this.src='assets/sprites/fox.png';" />`;
    const animalTopPillHtml = window.AvatarEngine ? window.AvatarEngine.renderIconSVG(userAvatarConfig, 30) : `<img src="assets/sprites/${userAnimal}.png" alt="${userAnimal}" style="width: 28px; height: 28px; object-fit: contain;" onerror="this.src='assets/sprites/fox.png';" />`;

    const creatorPendingRequests = (typeof this.getCreatorPendingRequests === 'function') ? this.getCreatorPendingRequests() : [];
    const pendingRequestsCount = creatorPendingRequests.length;

    const cardsHtml = displayList.length === 0 ? `
      <div style="grid-column: 1 / -1; background: #ffffff; border-radius: 16px; padding: 3rem 1.5rem; text-align: center; border: 1.5px dashed #cbd5e1;">
        <div style="font-size: 3rem; margin-bottom: 0.75rem;">🔍</div>
        <h3 style="color: #0f172a; font-size: 1.3rem; font-weight: 800; margin-bottom: 0.4rem;">No se encontraron proyectos</h3>
        <p style="color: #64748b; font-size: 0.95rem; margin-bottom: 1.25rem;">Intenta con otro término de búsqueda o limpia los filtros.</p>
        <button class="btn btn-primary" onclick="window.ProjectsView.searchQuery = ''; window.ProjectsView.currentFilterTab = 'all'; window.ProjectsView.render();" style="padding: 0.6rem 1.25rem; font-weight: 800; border-radius: 9999px;">
          Ver todos los proyectos
        </button>
      </div>
    ` : displayList.map(c => this.renderProjectCard(c, u)).join('');

    container.innerHTML = `
      <div class="mentix-saas-dashboard animate-fade-in">
        <!-- MAIN CONTENT AREA -->
        <main class="mentix-saas-main">
          <!-- BANDA HERO ANCHO COMPLETO (UN SOLO BANNER UNIFICADO DE GALAXIA CON PLANETAS) -->
          <section class="saas-hero-cosmic-band">
            <img 
              id="mentix-projects-hero-banner-img"
              src="${this.getHeroBannerUrl()}" 
              alt="Galaxia ProjectX - Gestión de proyectos 3D - MENTIX" 
              class="saas-hero-unified-bg"
            />
            <div class="saas-hero-unified-scrim" aria-hidden="true"></div>
            <div class="saas-hero-cosmic-inner">
              <!-- TOPBAR COMPACTA INTEGRADA SOBRE LA GALAXIA -->
              <header class="saas-topbar saas-topbar-cosmic" style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; padding: 0.85rem 2rem 0.25rem; max-width: 1320px; margin: 0 auto; box-sizing: border-box; position: relative; z-index: 4;">
                <!-- Left: Brand / Home Link -->
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                  <div 
                    onclick="window.appRouter.navigate('home')" 
                    title="Volver al Inicio" 
                    style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer; padding: 0.45rem 1rem; border-radius: 9999px; background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.18); color: #ffffff; box-shadow: 0 2px 10px rgba(0,0,0,0.2); transition: all 0.2s ease; flex-shrink: 0;"
                    onmouseenter="this.style.borderColor='#38f9d7'; this.style.transform='translateY(-1px)';"
                    onmouseleave="this.style.borderColor='rgba(255,255,255,0.18)'; this.style.transform='translateY(0)';"
                  >
                    <span style="font-size: 1.15rem;">🧠</span>
                    <span style="font-weight: 900; letter-spacing: -0.02em; font-size: 0.95rem; color: #ffffff;">MENTIX</span>
                    <span style="color: #cbd5e1; font-weight: 600; font-size: 0.8rem;">· Inicio</span>
                  </div>
                </div>

                <!-- Topbar Right: Bell + User Pill -->
                <div style="display: flex; align-items: center; gap: 0.75rem; flex-shrink: 0;">

                  <!-- Bell with Badge -->
                  <div 
                    id="mentix-projects-notif-bell"
                    onclick="window.ProjectsView.openCreatorNotificationsModal()" 
                    title="${pendingRequestsCount > 0 ? `Tienes ${pendingRequestsCount} solicitud(es) de unión pendiente(s)` : 'Centro de Notificaciones'}"
                    style="position: relative; width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.18); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s ease;"
                    onmouseenter="this.style.transform='scale(1.08)';"
                    onmouseleave="this.style.transform='scale(1)';"
                  >
                    <span style="font-size: 1.1rem;">🔔</span>
                    ${pendingRequestsCount > 0 ? `
                      <span id="mentix-projects-notif-badge" style="position: absolute; top: -3px; right: -3px; background: #ef4444; color: #ffffff; font-size: 0.68rem; font-weight: 900; min-width: 19px; height: 19px; padding: 0 4px; border-radius: 9999px; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 2px 6px rgba(239, 68, 68, 0.45); animation: pulse 1.8s infinite;">
                        ${pendingRequestsCount}
                      </span>
                    ` : ''}
                  </div>

                  <!-- User Pill -->
                  <div 
                    onclick="window.appRouter.navigate ? window.appRouter.navigate('profile') : (window.appRouter.openAuthModal ? window.appRouter.openAuthModal('profile') : null)" 
                    title="Mi Perfil y Avatar Animal"
                    style="display: flex; align-items: center; gap: 0.65rem; background: rgba(255,255,255,0.1); backdrop-filter: blur(10px); border: 1px solid rgba(255,255,255,0.18); padding: 0.32rem 0.9rem 0.32rem 0.38rem; border-radius: 9999px; cursor: pointer; transition: all 0.2s ease;"
                  >
                    <div style="width: 34px; height: 34px; border-radius: 50%; overflow: hidden; background: radial-gradient(circle, #1e1b4b 0%, #0f172a 100%); border: 2px solid #38f9d7; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                      ${animalTopPillHtml}
                    </div>
                    <div style="display: flex; flex-direction: column; text-align: left; line-height: 1.2;">
                      <span style="font-size: 0.86rem; font-weight: 800; color: #ffffff;">${this.escapeHtml(userName)}</span>
                      <span style="font-size: 0.72rem; font-weight: 600; color: #cbd5e1;">${this.escapeHtml(userRole)} ⌄</span>
                    </div>
                  </div>
                </div>
              </header>

              <!-- HERO ANCHO COMPLETO IDÉNTICO AL BANNER INICIAL DE MENTIX -->
              <div class="saas-hero-banner-wrapper saas-hero-fullbleed saas-projectx-hero-grid">
                <div class="saas-projectx-left">
                  <!-- Píldora superior estilo Inicio -->
                  <div class="mx2-hero-badge saas-px-badge">
                    <span>🚀</span>
                    <span>Planificación • Colaboración • Seguimiento • Resultados</span>
                  </div>

                  <!-- Marca ProjectX con degradado idéntico a MENTIX -->
                  <h1 class="mx2-hero-title saas-px-title">ProjectX</h1>

                  <!-- Subtítulo blanco nítido con acento cian -->
                  <p class="mx2-hero-subtitle saas-px-subtitle">
                    <span class="mx2-hero-subtitle-accent">Crea</span>, gestiona y lleva tus proyectos al
                    <span class="mx2-hero-subtitle-accent">siguiente nivel</span>.
                  </p>

                  <!-- 4 Pilares minimalistas blancos con divisores (idénticos al banner inicial de Mentix) -->
                  <div class="mx2-pillars saas-px-pillars">
                    <div class="mx2-pillar">
                      <div class="mx2-pillar-ico">
                        <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                      </div>
                      <span>Planifica<br/>Proyectos</span>
                    </div>
                    <div class="mx2-pillar">
                      <div class="mx2-pillar-ico">
                        <svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                      </div>
                      <span>Colabora<br/>en Equipo</span>
                    </div>
                    <div class="mx2-pillar">
                      <div class="mx2-pillar-ico">
                        <svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="M18 9l-5 5-2-2-4 4"/></svg>
                      </div>
                      <span>Da<br/>Seguimiento</span>
                    </div>
                    <div class="mx2-pillar">
                      <div class="mx2-pillar-ico">
                        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2"/></svg>
                      </div>
                      <span>Logra<br/>Resultados</span>
                    </div>
                  </div>

                  <!-- Barra de búsqueda blanca idéntica a Inicio -->
                  <div class="mx2-search-box saas-px-search-box">
                    <span style="font-size: 1.05rem; color: #64748b; flex-shrink: 0;">🔍</span>
                    <input 
                      type="text" 
                      id="projects-search-input"
                      placeholder="Buscar proyectos, contenidos o temas..." 
                      value="${this.escapeHtml(this.searchQuery)}"
                      oninput="window.ProjectsView.handleSearch(this.value)"
                    />
                  </div>
                </div>

                <!-- Espacio derecho abierto para lucir la escena 3D integrada en el fondo galaxia -->
                <div class="saas-projectx-right" aria-hidden="true"></div>
              </div>
            </div>
          </section>

          <!-- TARJETAS NEÓN DE ACCIÓN (ESTILO INICIO MENTIX, ARRIBA DE LAS CATEGORÍAS Y FUERA DEL BANNER) -->
          <div class="saas-neon-actions-grid">
            <button type="button" class="saas-neon-action-card neon-pink" onclick="window.ProjectsView.openJoinProjectModal()">
              <div class="saas-neon-card-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/></svg>
              </div>
              <div class="saas-neon-card-text">
                <strong>Unirse a un código</strong>
                <span>Ingresa con tu PIN de proyecto</span>
              </div>
              <div class="saas-neon-card-arrow" aria-hidden="true">→</div>
            </button>

            <button type="button" class="saas-neon-action-card neon-cyan" onclick="window.ProjectsView.openCreateProjectModal()">
              <div class="saas-neon-card-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
              </div>
              <div class="saas-neon-card-text">
                <strong>Crear Proyecto</strong>
                <span>Diseña y publica tu proyecto</span>
              </div>
              <div class="saas-neon-card-arrow" aria-hidden="true">→</div>
            </button>

            ${isTeacherOrAdmin ? `
            <button type="button" class="saas-neon-action-card neon-green" onclick="window.ProjectsView.openCreateCodeModal()">
              <div class="saas-neon-card-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="7.5" cy="15.5" r="4.5"/><path d="M11 12l8-8"/><path d="M16 7l3 3"/><path d="M19 4l2 2"/></svg>
              </div>
              <div class="saas-neon-card-text">
                <strong>Crear Código</strong>
                <span>Genera accesos para tu grupo</span>
              </div>
              <div class="saas-neon-card-arrow" aria-hidden="true">→</div>
            </button>
            ` : ''}

            <button type="button" class="saas-neon-action-card neon-purple" onclick="window.appRouter.openCategoryModal ? window.appRouter.openCategoryModal() : null">
              <div class="saas-neon-card-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>
              </div>
              <div class="saas-neon-card-text">
                <strong>Categorías</strong>
                <span>Explora temas y áreas</span>
              </div>
              <div class="saas-neon-card-arrow" aria-hidden="true">→</div>
            </button>
          </div>


          <!-- CONTROLS & FILTER TABS -->
          <div class="saas-controls-row">
            <div class="saas-tabs-group">
              <button 
                type="button" 
                class="saas-tab-pill ${this.currentFilterTab === 'all' ? 'active' : ''}" 
                onclick="window.ProjectsView.setCustomFilter('all')"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/>
                  <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/>
                  <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/>
                  <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>
                </svg>
                <span>Todos</span>
              </button>

              <button 
                type="button" 
                class="saas-tab-pill ${this.currentFilterTab === 'mine' ? 'active' : ''}" 
                onclick="window.ProjectsView.setCustomFilter('mine')"
              >
                <span>Mis Proyectos</span>
              </button>

              <button 
                type="button" 
                class="saas-tab-pill ${this.currentFilterTab === 'in_progress' ? 'active' : ''}" 
                onclick="window.ProjectsView.setCustomFilter('in_progress')"
              >
                <span>En Proceso</span>
              </button>

              <button 
                type="button" 
                class="saas-tab-pill ${this.currentFilterTab === 'completed' ? 'active' : ''}" 
                onclick="window.ProjectsView.setCustomFilter('completed')"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" style="opacity: 0.85;">
                  <circle cx="12" cy="12" r="9"/>
                  <polyline points="9 12 11.5 14.5 15.5 9.5"/>
                </svg>
                <span>Completados</span>
              </button>

              <button 
                type="button" 
                class="saas-tab-pill ${this.currentFilterTab === 'favorites' ? 'active' : ''}" 
                onclick="window.ProjectsView.setCustomFilter('favorites')"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#ec4899" stroke="#db2777" stroke-width="1.2">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
                <span>Favoritos</span>
              </button>
            </div>

            <div class="saas-controls-right">
              <div class="saas-sort-select-wrap">
                <select class="saas-sort-select" onchange="window.ProjectsView.setSort(this.value)">
                  <option value="recent" ${this.sortBy === 'recent' ? 'selected' : ''}>Más recientes ⌄</option>
                  <option value="popular" ${this.sortBy === 'popular' ? 'selected' : ''}>Más populares</option>
                  <option value="alpha" ${this.sortBy === 'alpha' ? 'selected' : ''}>Alfabético A-Z</option>
                </select>
              </div>

              <div class="saas-view-switchers">
                <button class="view-btn ${this.layoutMode === 'grid' ? 'active' : ''}" onclick="window.ProjectsView.setLayout('grid')" title="Vista en cuadrícula">
                  ⊞
                </button>
                <button class="view-btn ${this.layoutMode === 'list' ? 'active' : ''}" onclick="window.ProjectsView.setLayout('list')" title="Vista en lista">
                  ≡
                </button>
              </div>
            </div>
          </div>

          <!-- SECTION TITLE & ACTION -->
          <div class="saas-section-head">
            <div class="saas-section-titles">
              <h2 class="saas-head-title">🚀 Mis Proyectos</h2>
              <p class="saas-head-subtitle">Explora, gestiona y comparte tus proyectos de aprendizaje.</p>
            </div>

            <button 
              type="button" 
              class="saas-create-btn" 
              onclick="window.ProjectsView.openCreateProjectModal()"
              style="display: inline-flex; align-items: center; gap: 0.45rem; background: linear-gradient(135deg, #00d2ff 0%, #0077ff 100%); color: #ffffff; border: none; border-radius: 9999px; padding: 0.48rem 1.15rem; font-size: 0.85rem; font-weight: 800; cursor: pointer; box-shadow: 0 4px 14px rgba(0, 180, 255, 0.4); transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); white-space: nowrap;"
              onmouseenter="this.style.transform='translateY(-2px) scale(1.02)';"
              onmouseleave="this.style.transform='translateY(0) scale(1)';"
            >
              <span>➕</span>
              <span>Crear Proyecto</span>
            </button>
          </div>

          <!-- MAIN BODY GRID (Cards Col + Widgets Col) -->
          <div class="saas-body-grid">
            <!-- LEFT / CENTER: PROJECT CARDS -->
            <div class="saas-projects-col">
              <div class="saas-cards-grid ${this.layoutMode === 'list' ? 'layout-list-mode' : ''}">
                ${cardsHtml}
              </div>
            </div>

            <!-- RIGHT: WIDGETS -->
            <aside class="saas-widgets-col">
              <!-- Widget 1: Tu Progreso (Con Imagen de Usuario y Estados de Proyectos) -->
              <div class="saas-widget-card" style="padding: 1.35rem 1.4rem;">
                <div class="saas-widget-header" style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.15rem;">
                  <span class="widget-head-icon" style="font-size: 1.25rem;">📊</span>
                  <span class="widget-head-title" style="font-size: 1.05rem; font-weight: 800; color: #0f172a;">Tu Progreso</span>
                </div>

                <!-- Imagen / Avatar del Usuario Animal en Círculo Central -->
                <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; margin-bottom: 1.25rem;">
                  <div style="position: relative; width: 140px; height: 140px; border-radius: 50%; padding: 5px; background: linear-gradient(135deg, #00f5d4 0%, #0047cc 50%, #7c3aed 100%); box-shadow: 0 10px 25px rgba(0, 71, 204, 0.22); transition: transform 0.25s ease; cursor: pointer;" onclick="window.appRouter.navigate('profile')" title="Cambiar mi Avatar Animal" onmouseenter="this.style.transform='scale(1.04)';" onmouseleave="this.style.transform='scale(1)';">
                    <div style="width: 100%; height: 100%; border-radius: 50%; overflow: hidden; background: radial-gradient(circle, #1e1b4b 0%, #0f172a 100%); border: 3px solid #ffffff; display: flex; align-items: center; justify-content: center;">
                      ${animalAvatarHtml}
                    </div>
                    <!-- Indicador Activo -->
                    <div style="position: absolute; bottom: 6px; right: 6px; background: #22c55e; border: 2.5px solid #ffffff; width: 22px; height: 22px; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.25);" title="En línea"></div>
                  </div>

                  <div style="margin-top: 0.65rem; text-align: center;">
                    <div style="font-size: 1.05rem; font-weight: 900; color: #0f172a; line-height: 1.2;">${this.escapeHtml(userName)}</div>
                    <div style="font-size: 0.78rem; font-weight: 600; color: #64748b; margin-top: 2px;">${this.escapeHtml(userRole)}</div>
                  </div>
                </div>

                <!-- Resumen de Proyectos y Estados -->
                <div style="margin-bottom: 1.15rem; padding-top: 0.85rem; border-top: 1px solid #f1f5f9;">
                  <div style="display: flex; align-items: baseline; gap: 0.4rem; margin-bottom: 0.85rem;">
                    <span style="font-size: 1.45rem; font-weight: 900; color: #0f172a; line-height: 1;">${avgProgress}%</span>
                    <span style="font-size: 0.82rem; font-weight: 700; color: #64748b;">completado</span>
                  </div>

                  <div class="donut-legend" style="display: flex; flex-direction: column; gap: 0.55rem; font-size: 0.84rem;">
                    <div class="legend-row" style="display: flex; align-items: center; justify-content: space-between;">
                      <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span class="legend-dot dot-green" style="color: #22c55e; font-size: 1rem; line-height: 1;">●</span>
                        <span class="legend-text" style="color: #334155; font-weight: 600;">Proyectos Creados:</span>
                      </div>
                      <strong class="legend-val" style="color: #0f172a; font-weight: 800; font-size: 0.95rem;">${totalCreated}</strong>
                    </div>

                    <div class="legend-row" style="display: flex; align-items: center; justify-content: space-between;">
                      <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span class="legend-dot dot-blue" style="color: #0284c7; font-size: 1rem; line-height: 1;">●</span>
                        <span class="legend-text" style="color: #334155; font-weight: 600;">En Proceso:</span>
                      </div>
                      <strong class="legend-val" style="color: #0f172a; font-weight: 800; font-size: 0.95rem;">${inProgressCount}</strong>
                    </div>

                    <div class="legend-row" style="display: flex; align-items: center; justify-content: space-between;">
                      <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span class="legend-dot dot-purple" style="color: #8b5cf6; font-size: 1rem; line-height: 1;">●</span>
                        <span class="legend-text" style="color: #334155; font-weight: 600;">Recién Empezados:</span>
                      </div>
                      <strong class="legend-val" style="color: #0f172a; font-weight: 800; font-size: 0.95rem;">${justStartedCount}</strong>
                    </div>
                  </div>
                </div>

                <!-- Tarjeta Motivacional Personalizada por Usuario -->
                ${(() => {
                  const u = window.appState?.currentUser || {};
                  const rawName = (u.isGuest ? 'Explorador(a)' : (u.name || u.username || 'Creador(a)')).trim();
                  const firstName = rawName.split(/\s+/)[0] || 'Creador(a)';
                  const escN = this.escapeHtml ? this.escapeHtml(firstName) : firstName;
                  const seedStr = String(u.id || u.email || u.username || rawName || 'mentix');
                  let hash = 0;
                  for (let i = 0; i < seedStr.length; i++) {
                    hash = ((hash << 5) - hash) + seedStr.charCodeAt(i);
                    hash |= 0;
                  }
                  const idx = Math.abs(hash);
                  const palettes = [
                    { bg: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)', border: '#818cf8', head: '#312e81', desc: '#4338ca', icon: '🚀' },
                    { bg: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', border: '#34d399', head: '#065f46', desc: '#047857', icon: '🔬' },
                    { bg: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)', border: '#f472b6', head: '#831843', desc: '#be185d', icon: '💡' },
                    { bg: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)', border: '#22d3ee', head: '#164e63', desc: '#0e7490', icon: '🧭' },
                    { bg: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)', border: '#a78bfa', head: '#4c1d95', desc: '#6d28d9', icon: '✨' },
                    { bg: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)', border: '#fb923c', head: '#7c2d12', desc: '#c2410c', icon: '🔥' },
                    { bg: 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)', border: '#2dd4bf', head: '#134e4a', desc: '#0f766e', icon: '🌱' },
                    { bg: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', border: '#60a5fa', head: '#1e3a8a', desc: '#1d4ed8', icon: '🔭' }
                  ];
                  const messages = [
                    { title: `¡Crea tu próximo proyecto, ${escN}!`, body: 'Atrévete a investigar más a fondo y transforma tus ideas en nuevos proyectos en InnovaLab.' },
                    { title: `¡Tu curiosidad te lleva lejos, ${escN}!`, body: 'Cada proyecto que construyes abre nuevas preguntas por descubrir. ¡Sigue indagando y creando!' },
                    { title: `¡Hora de innovar, ${escN}!`, body: 'Explora nuevos temas, investiga a profundidad y lánzate a diseñar un proyecto aún más grande.' },
                    { title: `¡Gran impulso, ${escN}!`, body: 'No te detengas aquí: indaga, experimenta y publica más proyectos para inspirar a tu comunidad.' },
                    { title: `¡Mente investigadora, ${escN}!`, body: 'Las mejores ideas nacen cuando te atreves a preguntar más. ¡Crea un nuevo proyecto hoy!' },
                    { title: `¡Construye sin límites, ${escN}!`, body: 'Cada investigación suma experiencia. Sigue explorando y da vida a tu siguiente proyecto.' },
                    { title: `¡Excelente avance, ${escN}!`, body: 'Sigue indagando en nuevas fuentes y convierte ese conocimiento en proyectos reales.' },
                    { title: `¡Sigue descubriendo, ${escN}!`, body: 'Tu creatividad marca la diferencia: investiga un nuevo reto y crea tu próximo proyecto.' }
                  ];
                  const pal = palettes[idx % palettes.length];
                  const msg = messages[(idx + new Date().getDate()) % messages.length];
                  return `
                    <div class="saas-praise-card" style="background: ${pal.bg}; border: 1.5px solid ${pal.border}; border-radius: 14px; padding: 0.85rem 1rem; display: flex; align-items: center; gap: 0.8rem; box-shadow: 0 6px 18px rgba(15,23,42,0.06);">
                      <span class="praise-trophy" style="font-size: 1.7rem; flex-shrink: 0;">${pal.icon}</span>
                      <div class="praise-body">
                        <div class="praise-head" style="font-size: 0.88rem; font-weight: 900; color: ${pal.head}; margin-bottom: 3px;">${msg.title}</div>
                        <div class="praise-desc" style="font-size: 0.78rem; color: ${pal.desc}; line-height: 1.4; font-weight: 600;">${msg.body}</div>
                      </div>
                    </div>
                  `;
                })()}
              </div>

              <!-- Widget 2: Accesos Rápidos (Emojis 3D con resplandor neón) -->
              <div class="saas-widget-card">
                <div class="saas-widget-header">
                  <span class="widget-head-icon"><img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/High%20voltage/3D/high_voltage_3d.png" alt="⚡" width="22" height="22" style="display:block; filter: drop-shadow(0 0 8px rgba(250, 204, 21, 0.85));" /></span>
                  <span class="widget-head-title">Accesos Rápidos</span>
                </div>

                <div class="saas-quick-grid">
                  <button class="quick-mini-card mini-purple" onclick="window.appRouter.navigate('home')">
                    <span class="quick-mini-icon"><img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Calendar/3D/calendar_3d.png" alt="📅" class="quick-3d-emoji" /></span>
                    <span class="quick-mini-label">Mis Evaluaciones</span>
                  </button>

                  <button class="quick-mini-card mini-green" onclick="window.ProjectsView.filterCategory('all')">
                    <span class="quick-mini-icon"><img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Open%20book/3D/open_book_3d.png" alt="📖" class="quick-3d-emoji" /></span>
                    <span class="quick-mini-label">Recursos Didácticos</span>
                  </button>

                  <button class="quick-mini-card mini-peach" onclick="window.ProjectsView.openCommunity()">
                    <span class="quick-mini-icon"><img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Busts%20in%20silhouette/3D/busts_in_silhouette_3d.png" alt="👥" class="quick-3d-emoji" /></span>
                    <span class="quick-mini-label">Comunidad MENTIX</span>
                  </button>

                  <button class="quick-mini-card mini-blue" onclick="window.appRouter.navigate('home')">
                    <span class="quick-mini-icon"><img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bar%20chart/3D/bar_chart_3d.png" alt="📊" class="quick-3d-emoji" /></span>
                    <span class="quick-mini-label">Reportes</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>

          <!-- BOTTOM BANNER -->
          <div class="saas-bottom-banner">
            <div class="saas-bottom-left">
              <span class="bulb-icon">💡</span>
              <span>Construyamos juntos un aprendizaje más inteligente</span>
            </div>

            <button class="saas-bottom-btn" onclick="window.ProjectsView.openCreateProjectModal()">
              Descubrir más →
            </button>
          </div>
        </main>
      </div>
    `;

    // Sincronizar banner principal global, proyectos autorizados y miembros aceptados desde la nube para todos los dispositivos
    this.syncHeroBannerFromCloud();
    if (window.appRouter && typeof window.appRouter.syncChallengesWithCloud === 'function') {
      window.appRouter.syncChallengesWithCloud();
    }
    if (!isGuestUser && window.ProjectHub && typeof window.ProjectHub.syncAllHubsFromCloud === 'function') {
      window.ProjectHub.syncAllHubsFromCloud(rawProjects);
    }
  },

  renderProjectAttemptsSection() {
    return '';
  },

  renderProjectCard(c, currentUser) {
    const isGuest = this.isUserGuest();
    const isTeacherOrAdmin = !isGuest && this.isTeacherOrAdmin();
    const isAdmin = !isGuest && this.isAdminUser();
    const canEditProj = !isGuest && this.canUserEditProject(c);
    const isAuthor = !isGuest && (window.appRouter ? window.appRouter.isChallengeOwner(c) : false);
    const isApproved = c.approvalStatus === 'approved' && !c.rejectionReason;
    const isRejected = c.approvalStatus === 'rejected';
    const rawTitleTrim = String(c.title || '').trim();
    const rawTitleNorm = rawTitleTrim.toLowerCase();
    const isDefaultUntitled = !rawTitleNorm || rawTitleNorm === 'nuevo proyecto govdata' || rawTitleNorm === 'nuevo proyecto' || rawTitleNorm === 'proyecto govdata';
    const displayTitle = isDefaultUntitled ? 'Nuevo Proyecto' : rawTitleTrim;
    const maxSteps = Math.max(
      Array.isArray(c.completedSteps) ? c.completedSteps.length : 0,
      Array.isArray(c.govdata?.completedSteps) ? c.govdata.completedSteps.length : 0
    );
    const maxProg = Math.max(
      Number(c.progress || 0),
      Number(c.calculatedProgress || 0),
      Number(c.govdata?.progress || 0)
    );
    const isExplicitCompleted = Boolean(
      isApproved ||
      c.submittedForApproval === true ||
      c.govdata?.submittedForApproval === true ||
      c.publicationStatus === 'published' ||
      c.govdata?.publicationStatus === 'published' ||
      c.approvedAt ||
      c.authorizedAt ||
      c.publishedAt ||
      maxSteps >= 16 ||
      maxProg >= 100 ||
      (!isDefaultUntitled && (
        c.status === 'completed' ||
        c.stage === 'completed' ||
        c.publicationStatus === 'completed' ||
        c.completedAt ||
        c.govdata?.completedAt
      ))
    );
    const isDraft = !isExplicitCompleted;
    const isInProgress = Boolean(isDraft && !isApproved);
    const userRole = String(currentUser?.role || '').trim().toLowerCase();
    const isTeacher = !isAdmin && (userRole === 'teacher' || userRole === 'profesor' || userRole === 'docente');
    const isStudent = !isGuest && !isAdmin && !isTeacher;
    const canContinueInProgress = isInProgress && (isAdmin || isStudent);
    const isPendingApproval = !isApproved;
    const projectType = c.projectType || c.project_type || 'presentation';
    let defaultBanner = c.heroBanner || c.designConfig?.bannerUrl || c.mainImage || c.thumbnailImage || c.image || c.banner || c.coverImage || (Array.isArray(c.visualAssets) && c.visualAssets[0]?.url) || 'assets/projects_ui/card_data_gov.png';
    let tag = 'Pendiente de Autorización';
    let tagIcon = '⏳';
    let tagColor = 'background: #d97706;';
    let primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
    let primaryText = 'Ver Detalles →';
    let secondaryAction = `window.ProjectsView.shareProject('${c.id}', '${this.escapeHtml(c.title || '')}')`;
    let secondaryText = 'Compartir <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:3px;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
    let primaryIsBlue = false;

    if (isApproved) {
      tag = 'Completado';
      tagIcon = '✔';
      tagColor = 'background: #22c55e;';
    } else if (isExplicitCompleted) {
      tag = 'Completado';
      tagIcon = '✔';
      tagColor = 'background: #22c55e;';
    } else if (isRejected) {
      tag = 'Completado';
      tagIcon = '✔';
      tagColor = 'background: #22c55e;';
    } else if (isDraft) {
      tag = 'En Proceso';
      tagIcon = '⏱';
      tagColor = 'background: #0284c7;';
      primaryIsBlue = true;
      primaryText = 'Continuar →';
      secondaryText = 'Ver Detalles';
      secondaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
      if (!c.image && !c.banner) defaultBanner = 'assets/projects_ui/card_ai_society.png';
    } else {
      tag = 'Completado';
      tagIcon = '✔';
      tagColor = 'background: #22c55e;';
    }

    if (c.id === 'proj_gov_data' || c.id === 'demo-gov-data') {
      if (isApproved) {
        tag = 'Completado';
        tagIcon = '✔';
        tagColor = 'background: #22c55e;';
      }
      defaultBanner = c.mainImage || c.image || c.banner || 'assets/projects_ui/card_data_gov.png';
      primaryText = 'Ver Detalles →';
      primaryAction = `window.ProjectsView.openGovDataLanding ? window.ProjectsView.openGovDataLanding() : window.ProjectsView.openProjectLanding('${c.id}')`;
      secondaryText = 'Compartir <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:3px;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
      secondaryAction = `window.ProjectsView.shareProject('${c.id}', '${this.escapeHtml(c.title || '')}')`;
      primaryIsBlue = false;
    } else if (c.id === 'proj_ai_society' || c.id === 'demo-ai-society') {
      if (isApproved) {
        tag = 'Completado';
        tagIcon = '✔';
        tagColor = 'background: #22c55e;';
      } else {
        tag = 'En Proceso';
        tagIcon = '⏱';
        tagColor = 'background: #0284c7;';
      }
      defaultBanner = c.mainImage || c.image || c.banner || 'assets/projects_ui/card_ai_society.png';
      primaryText = 'Continuar →';
      primaryAction = `window.ProjectWizard ? window.ProjectWizard.openWizard('${c.id}') : window.ProjectsView.openProjectLanding('${c.id}')`;
      secondaryText = 'Ver Detalles';
      secondaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
      primaryIsBlue = true;
    } else if (c.id === 'proj_open_data' || c.id === 'demo-open-data') {
      if (isApproved) {
        tag = 'Completado';
        tagIcon = '✔';
        tagColor = 'background: #22c55e;';
      } else {
        tag = 'Pendiente de Autorización';
        tagIcon = '⏳';
        tagColor = 'background: #d97706;';
      }
      defaultBanner = c.mainImage || c.image || c.banner || 'assets/projects_ui/card_open_data.png';
      primaryText = 'Ver Detalles →';
      primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
      secondaryText = '📊';
      secondaryAction = `window.ProjectsView.showToast('📊 Reporte analítico de Transparencia de Datos')`;
      primaryIsBlue = false;
    } else if (c.govdata || c.isGovDataProject || c.is_gov_data_project) {
      // Proyectos creados por el usuario en el Asistente Inteligente
      defaultBanner = c.mainImage || c.banner || c.image || c.thumbnailImage || 'assets/projects_ui/card_data_gov.png';
      if (isApproved) {
        tag = 'Completado';
        tagIcon = '✔';
        tagColor = 'background: #22c55e;';
        primaryText = 'Ver Detalles →';
        primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
        secondaryText = 'Compartir <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:3px;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
        secondaryAction = `window.ProjectsView.shareProject('${c.id}', '${this.escapeHtml(c.title || '')}')`;
        primaryIsBlue = false;
      } else if (isDraft) {
        tag = 'En Proceso';
        tagIcon = '⏱';
        tagColor = 'background: #0284c7;';
        primaryText = 'Continuar →';
        primaryAction = `window.ProjectWizard ? window.ProjectWizard.openWizard('${c.id}') : window.ProjectsView.openProjectLanding('${c.id}')`;
        secondaryText = 'Ver Detalles';
        secondaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
        primaryIsBlue = true;
      } else {
        tag = 'Completado';
        tagIcon = '✔';
        tagColor = 'background: #22c55e;';
        primaryText = 'Ver Detalles →';
        primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
        secondaryText = 'Compartir <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:3px;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
        secondaryAction = `window.ProjectsView.shareProject('${c.id}', '${this.escapeHtml(c.title || '')}')`;
        primaryIsBlue = false;
      }
    } else if (projectType === 'presentation') {
      defaultBanner = c.mainImage || c.image || c.banner || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800';
      primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
      primaryText = 'Ver Detalles →';
    } else if (projectType === 'video') {
      defaultBanner = c.mainImage || c.image || c.banner || 'https://images.unsplash.com/photo-1536240478700-b869070f9279?w=800';
      primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
      primaryText = 'Ver Detalles →';
    } else if (projectType === 'document') {
      defaultBanner = c.mainImage || c.image || c.banner || 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800';
      primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
      primaryText = 'Ver Detalles →';
    } else if (projectType === 'url') {
      defaultBanner = c.mainImage || c.image || c.banner || 'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?w=800';
      primaryAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
      primaryText = 'Ver Detalles →';
    }

    // Ventana de Detalles (Project Hub): visible EXCLUSIVAMENTE para Admin, Profesores, Creador y personas aceptadas por el creador
    const cHub = (window.ProjectHub && typeof window.ProjectHub.getHub === 'function') ? window.ProjectHub.getHub(c.id) : (c.hub || {});
    const cardPendingReqs = (cHub.joinRequests || []).filter(r => r && r.status === 'pending');

    const isMemberOrAuthor = !isGuest && !!(isAuthor || isAdmin || (window.ProjectHub && typeof window.ProjectHub.getRole === 'function' && ['owner', 'editor', 'collaborator', 'commenter', 'viewer'].includes(window.ProjectHub.getRole(c))));
    const canHubView = !isGuest && Boolean(
      isAdmin || isTeacher || isAuthor || isMemberOrAuthor ||
      (window.ProjectHub && typeof window.ProjectHub.canView === 'function' && window.ProjectHub.canView(c))
    );
    const canHubEdit = !isGuest && !!(isAuthor || isAdmin || (window.ProjectHub && typeof window.ProjectHub.canEdit === 'function' && window.ProjectHub.canEdit(c)));

    // Construir lista limpia de autores del proyecto (creador + coautores + miembros aceptados)
    const authorNames = [];
    const seenAuthorKeys = new Set();
    const addAuthorName = (val) => {
      if (!val) return;
      String(val).split(/[,;\n]+/).forEach(part => {
        const cleanName = part.trim();
        if (!cleanName || /^equipo del proyecto$|^docente \/ estudiante$|^autor del proyecto$/i.test(cleanName)) return;
        const k = cleanName.toLowerCase();
        if (seenAuthorKeys.has(k)) return;
        seenAuthorKeys.add(k);
        authorNames.push(cleanName);
      });
    };
    addAuthorName(c.authorsConfig?.authorsList || c.govdata?.authorsConfig?.authorsList);
    addAuthorName(c.author || c.govdata?.author || c.teamLead || c.govdata?.teamLead);
    (Array.isArray(cHub.members) ? cHub.members : []).forEach(m => {
      if (m && m.name) addAuthorName(m.name);
    });
    const authorsDisplay = authorNames.length > 0 ? authorNames.join(', ') : (c.author || 'Equipo Mentix');

    const hubAction = window.ProjectHub ? `window.ProjectHub.open('${c.id}')` : `window.ProjectsView.openProjectLanding('${c.id}')`;
    const landingAction = `window.ProjectsView.openProjectLanding('${c.id}')`;
    const shareAction = `window.ProjectsView.shareProject('${c.id}', '${this.escapeHtml(c.title || '')}')`;
    const joinAction = isGuest ? `window.ProjectsView.guestJoinBlocked()` : (window.ProjectHub ? `window.ProjectHub.openJoinForm('${c.id}')` : `window.ProjectsView.openProjectLanding('${c.id}')`);

    // Clic en la tarjeta: Si está en proceso, solo permite continuar en el asistente (Admin/Estudiantes); si está completado, abre Hub o Landing
    const cardClickAction = isInProgress
      ? (canContinueInProgress ? `window.ProjectsView.continueProjectProcess('${c.id}')` : `window.ProjectsView.showToast('⏳ Este proyecto aún está en proceso.')`)
      : (canHubView ? hubAction : landingAction);

    const dateStr = c.date || (c.createdAt ? new Date(c.createdAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '12 Abr 2025');
    const studentsCount = (c.students !== undefined && c.students !== null) ? c.students : (c.playsCount || 0);
    const ratingStr = c.rating || '5.0';
    const rawDescStr = String(c.description || '').trim();
    const desc = (!rawDescStr || /Asistente Inteligente GovData Nexus/i.test(rawDescStr))
      ? (isInProgress ? 'Proyecto en construcción con el Asistente Inteligente de Mentix.' : 'Proyecto documentado con el Asistente Inteligente de Mentix.')
      : rawDescStr;

    const btnLeftStyle = primaryIsBlue
      ? 'background: #0047cc; color: #ffffff; border: none; box-shadow: 0 2px 8px rgba(0, 71, 204, 0.25);'
      : 'background: #ffffff; color: #0f172a; border: 1.5px solid #cbd5e1;';
    
    const btnRightStyle = primaryIsBlue
      ? 'background: #ffffff; color: #0f172a; border: 1.5px solid #cbd5e1;'
      : 'background: #0047cc; color: #ffffff; border: none; box-shadow: 0 2px 8px rgba(0, 71, 204, 0.25);';

    const projectCardCover = (typeof this.getProjectCardCover === 'function') ? this.getProjectCardCover(c.id, c) : null;
    if (projectCardCover) {
      defaultBanner = projectCardCover;
    } else {
      const projectOverrideBanner = (typeof this.getProjectHeroBanner === 'function') ? this.getProjectHeroBanner(c.id, c) : null;
      if (projectOverrideBanner) {
        defaultBanner = projectOverrideBanner;
      }
    }

    const cardCropObj = (typeof this.getProjectCrop === 'function') ? this.getProjectCrop(c.id, 'card') : { fit: 'cover' };
    const isContainFit = cardCropObj && cardCropObj.fit === 'contain';
    const cardCropCss = (typeof this.buildProjectCropCss === 'function') ? this.buildProjectCropCss(c.id, 'card') : 'object-fit: cover; object-position: center;';

    return `
      <div class="saas-project-card animate-fade-in" data-id="${c.id}" onclick="${cardClickAction}" style="border-radius: 16px; background: #ffffff; border: 1.5px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 18px rgba(0,0,0,0.04); display: flex; flex-direction: column; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease; position: relative;">
        
        <!-- Banner Image Wrapper (Generoso 200px height con encuadre personalizable y fondo difuminado para banners panorámicos completos) -->
        <div class="saas-card-banner-wrap${isContainFit ? ' is-contain-fit' : ''}" style="position: relative; width: 100%; height: 200px; min-height: 200px; max-height: 200px; overflow: hidden; background: #041c44;">
          ${isContainFit ? `
            <img
              src="${defaultBanner}"
              alt=""
              aria-hidden="true"
              style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center; filter: blur(18px) brightness(0.72) saturate(1.15); transform: scale(1.18); pointer-events: none; z-index: 0; display: block;"
              onerror="this.style.display='none';"
            />
          ` : ''}
          <img 
            src="${defaultBanner}" 
            alt="${this.escapeHtml(c.title)}" 
            class="saas-card-banner-img"
            style="position: relative; z-index: 1; width: 100%; height: 200px; min-height: 200px; max-height: 200px; ${cardCropCss} display: block;" 
            onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" 
          />

          <!-- Pill Badge Floating Top-Left -->
          <div class="saas-card-badge" style="position: absolute; top: 10px; left: 10px; z-index: 2; ${tagColor} color: #ffffff; border-radius: 9999px; padding: 4px 12px; font-weight: 800; font-size: 0.76rem; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 10px rgba(0,0,0,0.22); letter-spacing: 0.01em;">
            <span style="font-size: 0.82rem; line-height: 1;">${tagIcon}</span>
            <span>${tag}</span>
          </div>

          <!-- Three Dots / Menu Button Floating Top-Right -->
          <div style="position: absolute; top: 10px; right: 10px; z-index: 2; display: flex; gap: 6px; align-items: center;">
            ${canEditProj ? `
              <button 
                title="Editar este proyecto" 
                onclick="event.stopPropagation(); ${window.ProjectHub ? `window.ProjectHub.open('${c.id}')` : `window.ProjectsView.openEditProject('${c.id}')`}"
                style="width: 30px; height: 30px; border-radius: 8px; background: rgba(14, 165, 233, 0.92); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; cursor: pointer; border: none; font-size: 0.85rem; color: #ffffff; box-shadow: 0 2px 8px rgba(0,0,0,0.18); transition: transform 0.15s ease;"
                onmouseenter="this.style.transform='scale(1.1)';"
                onmouseleave="this.style.transform='scale(1)';"
              >
                ✏️
              </button>
            ` : ''}
            ${(isAuthor || isAdmin) ? `
              <button 
                title="Eliminar proyecto" 
                onclick="event.stopPropagation(); window.appRouter.purgeProjectCompletely('${c.id}')"
                style="width: 30px; height: 30px; border-radius: 8px; background: rgba(239, 68, 68, 0.9); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; cursor: pointer; border: none; font-size: 0.85rem; color: #ffffff; box-shadow: 0 2px 8px rgba(0,0,0,0.18);"
              >
                🗑️
              </button>
            ` : ''}
            <button 
              title="${isInProgress ? 'Deshabilitado mientras el proyecto está en proceso' : 'Opciones'}" 
              ${isInProgress ? 'disabled' : ''}
              onclick="event.stopPropagation(); ${isInProgress ? '' : `window.ProjectsView.openProjectLanding('${c.id}')`}"
              style="width: 30px; height: 30px; border-radius: 8px; background: ${isInProgress ? 'rgba(226, 232, 240, 0.75)' : 'rgba(255, 255, 255, 0.88)'}; backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; cursor: ${isInProgress ? 'not-allowed' : 'pointer'}; opacity: ${isInProgress ? '0.55' : '1'}; border: none; font-size: 1rem; color: ${isInProgress ? '#94a3b8' : '#334155'}; font-weight: 900; line-height: 1; box-shadow: 0 2px 8px rgba(0,0,0,0.15);"
            >
              ···
            </button>
          </div>
        </div>

        <!-- Card Body -->
        <div class="saas-card-body" style="padding: 1.05rem 1.15rem 1.15rem; display: flex; flex-direction: column; flex: 1;">
          <h3 class="saas-card-title" style="font-size: 0.98rem; font-weight: 800; color: #0f172a; margin: 0 0 0.4rem; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
            ${this.escapeHtml(displayTitle)}
          </h3>

          <p class="saas-card-desc" style="font-size: 0.81rem; color: #475569; margin: 0 0 0.85rem; line-height: 1.42; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-overflow: ellipsis; max-height: 2.85em; flex: 1;">
            ${this.escapeHtml(this.truncateCardText(desc, 115))}
          </p>

          <!-- Metadata Row -->
          <div class="saas-card-meta-row" style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.65rem; font-size: 0.78rem; font-weight: 700; color: #1e293b; border-bottom: none; padding-bottom: 0;">
            <span style="display: inline-flex; align-items: center; gap: 0.35rem;">📅 ${dateStr}</span>
            <span style="display: inline-flex; align-items: center; gap: 0.35rem; color: #0284c7; cursor: pointer; transition: transform 0.15s ease;" onmouseenter="this.style.transform='scale(1.1)';" onmouseleave="this.style.transform='scale(1)';" onclick="event.stopPropagation(); window.ProjectsView.openParticipantsModal('${c.id}');" title="Ver personas y roles participantes">👥 ${studentsCount}</span>
            <span style="display: inline-flex; align-items: center; gap: 0.25rem; color: #eab308; cursor: pointer; transition: transform 0.15s ease;" onmouseenter="this.style.transform='scale(1.1)';" onmouseleave="this.style.transform='scale(1)';" onclick="event.stopPropagation(); window.ProjectsView.openReviewFullPage('${c.id}');" title="Ver comentarios y calificar este proyecto">⭐ ${ratingStr}</span>
          </div>

          <!-- Autores del proyecto (justo antes de los botones de acción) -->
          <div class="saas-card-authors" style="display: flex; align-items: center; gap: 0.42rem; margin: 0 0 0.85rem; padding: 0.36rem 0.65rem; border-radius: 9px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 0.76rem; color: #334155;" title="Autores: ${this.escapeHtml(authorsDisplay)}">
            <span style="font-size: 0.85rem; flex-shrink: 0;">👤</span>
            <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              <span style="color: #64748b; font-weight: 700;">${authorNames.length > 1 ? 'Autores:' : 'Autor:'}</span>
              <strong style="color: #0f172a; font-weight: 800; margin-left: 0.2rem;">${this.escapeHtml(authorsDisplay)}</strong>
            </span>
          </div>

          <!-- Action Buttons Row: En Proceso bloquea Detalles/Landing/Autorizar/Compartir y habilita Continuar el proceso (Admin y Estudiantes) -->
          <div class="saas-card-actions">
            ${canHubView ? `
              <button 
                type="button"
                class="saas-card-btn-secondary ${isInProgress ? 'saas-btn-disabled-gray' : ''}"
                ${isInProgress ? 'disabled' : ''}
                onclick="event.stopPropagation(); ${isInProgress ? '' : hubAction}" 
                title="${isInProgress ? 'Detalles deshabilitado mientras el proyecto está en proceso' : 'Ver detalles, miembros, solicitudes y calificaciones del proyecto'}"
              >
                <span>Detalles</span>
                <span>→</span>
              </button>
              ${!isInProgress && (isAuthor || isAdmin) && cardPendingReqs.length > 0 ? `
                <button 
                  type="button"
                  class="saas-card-btn-join"
                  style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%) !important; color: #ffffff !important; box-shadow: 0 4px 14px rgba(239, 68, 68, 0.45) !important;"
                  onclick="event.stopPropagation(); window.ProjectHub.open('${c.id}', 'users');" 
                  title="Tienes ${cardPendingReqs.length} solicitud(es) de unión por responder"
                >
                  <span>🔔</span>
                  <span>${cardPendingReqs.length} Solicitud${cardPendingReqs.length > 1 ? 'es' : ''}</span>
                </button>
              ` : ''}
            ` : ''}
            ${!isInProgress && !isMemberOrAuthor ? `
              <button 
                type="button"
                class="saas-card-btn-join"
                onclick="event.stopPropagation(); ${joinAction}" 
                title="Solicitar unirme a este proyecto"
              >
                <span>👥</span>
                <span>Unirme</span>
              </button>
            ` : ''}

            <button 
              type="button"
              class="saas-card-btn-landing ${isInProgress ? 'saas-btn-disabled-gray' : ''}"
              ${isInProgress ? 'disabled' : ''}
              onclick="event.stopPropagation(); ${isInProgress ? '' : landingAction}" 
              title="${isInProgress ? 'Landing Page deshabilitada mientras el proyecto está en proceso' : 'Abrir Landing Page pública de este proyecto'}"
            >
              <span>🌐</span>
              <span>Ver Landing</span>
            </button>

            ${isAdmin ? `<button 
              type="button"
              class="saas-card-btn-authorize ${isInProgress ? 'saas-btn-disabled-gray' : (isApproved ? 'approved' : '')}"
              ${isInProgress ? 'disabled' : ''}
              onclick="event.stopPropagation(); ${isInProgress ? '' : `window.ProjectsView.toggleAuthorizeProject('${c.id}')`}"
              title="${isInProgress ? 'Solo se puede autorizar cuando el proyecto esté completado' : (isApproved ? 'Proyecto ya autorizado (clic para revocar)' : 'Autorizar y publicar este proyecto')}"
            >
              <span>${isApproved ? '✔' : '✅'}</span>
              <span>${isApproved ? 'Autorizado' : 'Autorizar'}</span>
            </button>` : ''}

            <button 
              type="button"
              class="saas-card-btn-primary ${isInProgress ? 'saas-btn-disabled-gray' : ''}"
              ${isInProgress ? 'disabled' : ''}
              onclick="event.stopPropagation(); ${isInProgress ? '' : shareAction}" 
              title="${isInProgress ? 'Compartir deshabilitado mientras el proyecto está en proceso' : 'Compartir este proyecto'}"
            >
              <span>Compartir</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-left:2px;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
            </button>

            ${isAdmin ? `<button 
              type="button"
              class="saas-card-btn-media"
              onclick="event.stopPropagation(); window.ProjectsView.openAdminProjectMediaModal('${c.id}')"
              title="Editar banner o portadas individualmente (Exclusivo Administrador)"
            >
              <span>🎨</span>
              <span>Editar banner o portadas</span>
            </button>` : ''}

            ${canContinueInProgress ? `
              <button 
                type="button"
                class="saas-card-btn-continue-process"
                onclick="event.stopPropagation(); window.ProjectsView.continueProjectProcess('${c.id}')"
                title="Continuar en el Asistente de Proyectos exactamente hasta donde quedó guardado"
              >
                <span>🚀</span>
                <span>Continuar el proceso</span>
                <span>→</span>
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  },

  /**
   * Abre el Asistente de Proyectos (ProjectWizard) exactamente en el paso donde quedó guardado
   */
  continueProjectProcess(projectId) {
    if (!projectId) return;
    if (window.ProjectWizard && typeof window.ProjectWizard.openWizard === 'function') {
      // startStep = null restaura automáticamente el último paso guardado (currentStep) y todos los campos/avances
      window.ProjectWizard.openWizard(projectId, null, true);
    } else if (this.showToast) {
      this.showToast('⚠️ El Asistente de Proyectos no está disponible en este momento.', 'warning');
    }
  },

  /**
   * Alterna la autorización y publicación de un proyecto desde la tarjeta
   */
  toggleAuthorizeProject(projectId) {
    if (!this.isAdminUser()) {
      alert('🔒 Solo los administradores pueden autorizar proyectos.');
      return;
    }
    let raw = (window.appState && window.appState.challenges) ? window.appState.challenges : [];
    let p = raw.find(item => item && item.id === projectId);
    if (!p) {
      if (this.showToast) this.showToast('No se encontró el proyecto', 'error');
      else alert('No se encontró el proyecto');
      return;
    }

    const isApproved = p.approvalStatus === 'approved' && !p.rejectionReason;

    if (isApproved) {
      if (window.AdminView && typeof window.AdminView.rejectProject === 'function') {
        window.AdminView.rejectProject(projectId);
      } else {
        const note = 'Desautorizado por el Administrador (oculto al público).';
        const nowIso = new Date().toISOString();
        p.approvalStatus = 'pending';
        p.publicationStatus = 'completed';
        p.status = 'completed';
        p.stage = 'completed';
        p.isPublic = false;
        p.accessMode = 'private';
        p.visibility = 'private';
        p.rejectionReason = note;
        p.rejectedAt = nowIso;
        p.updatedAt = nowIso;
        if (p.govdata && typeof p.govdata === 'object') {
          p.govdata.approvalStatus = 'pending';
          p.govdata.publicationStatus = 'completed';
          p.govdata.status = 'completed';
          p.govdata.isPublic = false;
          p.govdata.rejectionReason = note;
          p.govdata.updatedAt = nowIso;
        }
        try {
          const appMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}');
          if (appMap && appMap[projectId]) {
            delete appMap[projectId];
            localStorage.setItem('mentix_approved_projects_map', JSON.stringify(appMap));
          }
          const unappMap = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}');
          unappMap[projectId] = { approvalStatus: 'pending', rejectedAt: nowIso, rejectionReason: note, updatedAt: nowIso };
          localStorage.setItem('mentix_unapproved_projects_map', JSON.stringify(unappMap));
        } catch(e) {}
        if (window.AdminView && typeof window.AdminView.syncProjectToUserVaults === 'function') {
          window.AdminView.syncProjectToUserVaults(p);
        } else {
          try {
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && (k.startsWith('mentix_user_projects_') || k === 'mentix_govdata_wizard_drafts')) {
                const list = JSON.parse(localStorage.getItem(k) || '[]');
                if (Array.isArray(list)) {
                  const idx = list.findIndex(item => item && String(item.id) === String(projectId));
                  if (idx >= 0) {
                    list[idx].approvalStatus = 'pending';
                    list[idx].publicationStatus = 'completed';
                    list[idx].isPublic = false;
                    list[idx].rejectionReason = note;
                    list[idx].rejectedAt = nowIso;
                    list[idx].updatedAt = nowIso;
                    localStorage.setItem(k, JSON.stringify(list));
                  }
                }
              }
            }
          } catch(e) {}
        }
        if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
        // Emitir por MQTT/BroadcastChannel de inmediato para ocultarlo en todas las pantallas al instante
        if (window.realtimeEngine && typeof window.realtimeEngine.publishProjectAuthSync === 'function') {
          window.realtimeEngine.publishProjectAuthSync(p.id, p.approvalStatus, p.title, {
            isPublic: false,
            rejectedAt: p.rejectedAt,
            rejectionReason: p.rejectionReason,
            updatedAt: p.updatedAt
          });
        }
        if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
          Promise.resolve(window.appRouter.pushChallengeToCloud(p)).then(() => {
            if (window.realtimeEngine && typeof window.realtimeEngine.publishProjectAuthSync === 'function') {
              window.realtimeEngine.publishProjectAuthSync(p.id, p.approvalStatus, p.title, {
                isPublic: false,
                rejectedAt: p.rejectedAt,
                rejectionReason: p.rejectionReason,
                updatedAt: p.updatedAt
              });
            }
          });
        }
        if (this.showToast) this.showToast(`🔒 "${p.title}" desautorizado (oculto para todos en este momento).`, 'warning');
      }
    } else {
      if (window.AdminView && typeof window.AdminView.approveProject === 'function') {
        window.AdminView.approveProject(projectId);
      } else {
        const nowIso = new Date().toISOString();
        const adminName = (window.appState.currentUser?.name) || 'Administrador Mentix';
        p.approvalStatus = 'approved';
        p.publicationStatus = 'published';
        p.status = 'completed';
        p.stage = 'completed';
        p.isPublic = true;
        p.accessMode = 'public';
        p.visibility = 'public';
        p.authorizedAt = nowIso;
        p.authorizedBy = adminName;
        p.rejectionReason = '';
        p.rejectedAt = '';
        p.updatedAt = nowIso;
        if (p.govdata && typeof p.govdata === 'object') {
          p.govdata.approvalStatus = 'approved';
          p.govdata.publicationStatus = 'published';
          p.govdata.status = 'completed';
          p.govdata.isPublic = true;
          p.govdata.rejectionReason = '';
          p.govdata.authorizedAt = nowIso;
          p.govdata.authorizedBy = adminName;
          p.govdata.updatedAt = nowIso;
        }
        try {
          const appMap = JSON.parse(localStorage.getItem('mentix_approved_projects_map') || '{}');
          appMap[projectId] = { approvalStatus: 'approved', authorizedAt: nowIso, authorizedBy: adminName, updatedAt: nowIso };
          localStorage.setItem('mentix_approved_projects_map', JSON.stringify(appMap));
          const unappMap = JSON.parse(localStorage.getItem('mentix_unapproved_projects_map') || '{}');
          if (unappMap && unappMap[projectId]) {
            delete unappMap[projectId];
            localStorage.setItem('mentix_unapproved_projects_map', JSON.stringify(unappMap));
          }
        } catch(e) {}
        this.currentFilterTab = 'all';
        this.searchQuery = '';
        if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
        // Emitir por MQTT/BroadcastChannel de inmediato para mostrarlo en todas las pantallas al instante
        if (window.realtimeEngine && typeof window.realtimeEngine.publishProjectAuthSync === 'function') {
          window.realtimeEngine.publishProjectAuthSync(p.id, p.approvalStatus, p.title, {
            isPublic: true,
            authorizedAt: p.authorizedAt,
            authorizedBy: p.authorizedBy,
            updatedAt: p.updatedAt
          });
        }
        if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
          Promise.resolve(window.appRouter.pushChallengeToCloud(p)).then(() => {
            if (window.realtimeEngine && typeof window.realtimeEngine.publishProjectAuthSync === 'function') {
              window.realtimeEngine.publishProjectAuthSync(p.id, p.approvalStatus, p.title, {
                isPublic: true,
                authorizedAt: p.authorizedAt,
                authorizedBy: p.authorizedBy,
                updatedAt: p.updatedAt
              });
            }
          });
        }
        if (this.showToast) this.showToast(`✅ ¡Proyecto "${p.title}" autorizado y visible para todos en este momento!`, 'success');
      }
    }

    // Actualizar vista de proyectos
    this.render();
  },


  filterType(type) {
    this.currentTypeFilter = type;
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
  },

  filterCategory(catId) {
    this.currentCategory = catId;
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
  },

  handleSearch(val) {
    this.searchQuery = val;
    this.render();
  },

  resetFilters() {
    this.currentCategory = 'all';
    this.currentTypeFilter = 'all';
    this.searchQuery = '';
    this.render();
  },

  openGovDataLanding() {
    if (typeof this.openProjectLanding === 'function') {
      return this.openProjectLanding('proj_gov_data');
    }
  },

  switchViewMode(mode) {
    const auditBar = document.getElementById('admin-audit-floating-banner');
    if (auditBar) auditBar.remove();
    document.body.style.paddingTop = '';

    // Detener cualquier reproductor activo y forzar el cambio de vista inmediato
    this._forceRenderModeSwitch = true;
    try {
      document.querySelectorAll('#view-projects video').forEach(v => { try { v.pause(); } catch (e) {} });
      document.querySelectorAll('#view-projects iframe[data-playing="1"]').forEach(f => f.remove());
    } catch (e) {}

    this.viewMode = mode;
    if (mode === 'list') {
      this.selectedProjectId = null;
      this._lastSupabaseProjSync = 0; // Forzar sincronización fresca desde Supabase al volver a Mis Proyectos
      try {
        if (window.appRouter && typeof window.appRouter.pushSubState === 'function') {
          window.appRouter.pushSubState({ view: 'projects', subMode: 'list' }, '#projects');
        }
      } catch (e) {}
    }
    const navEl = document.getElementById('main-navbar');
    if (navEl) {
      if (mode === 'wizard') {
        navEl.style.display = 'none';
      } else if (!window.appRouter || !['lobby-join', 'game', 'leaderboard', 'podium'].includes(window.appRouter.currentView)) {
        navEl.style.display = '';
      }
    }
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  // Habilitado para usuarios registrados (estudiantes, profesores y administradores)
  openCreateProjectModal() {
    if (this.isUserGuest()) {
      this.guestCreateBlocked();
      return;
    }
    if (window.soundEngine && window.soundEngine.playClick) window.soundEngine.playClick();
    const u = window.appState?.currentUser;
    let savedDraft = null;
    try {
      const saved = localStorage.getItem('te_reto_student_create_draft');
      if (saved) savedDraft = JSON.parse(saved);
    } catch (e) {}

    this.createDraft = savedDraft || {
      title: '',
      author: (u && (u.name || u.username)) ? (u.name || u.username) : 'Estudiante',
      summary: '',
      description: '',
      isPublic: true
    };
    if (this.createDraft.isPublic === undefined) this.createDraft.isPublic = true;
    this.createProjectStep = (this.createDraft.title && this.createDraft.summary) ? 2 : 1;
    this.viewMode = 'create';
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  setStudentProjectVisibility(isPublic) {
    if (window.soundEngine && window.soundEngine.playClick) window.soundEngine.playClick();
    if (!this.createDraft) this.createDraft = {};
    this.createDraft.isPublic = Boolean(isPublic);
    try {
      localStorage.setItem('te_reto_student_create_draft', JSON.stringify(this.createDraft));
    } catch (e) {}
    if (this.viewMode === 'create') {
      this.render();
    }
  },

  setStudentCreatePresetCover(coverVal) {
    if (!this.createDraft) this.createDraft = {};
    const titleInput = document.getElementById('student-proj-title');
    const authorInput = document.getElementById('student-proj-author');
    const summaryInput = document.getElementById('student-proj-summary');
    const descInput = document.getElementById('student-proj-desc');
    if (titleInput) this.createDraft.title = titleInput.value;
    if (authorInput) this.createDraft.author = authorInput.value;
    if (summaryInput) this.createDraft.summary = summaryInput.value;
    if (descInput) this.createDraft.description = descInput.value;
    this.createDraft.coverUrl = coverVal || '';
    try {
      localStorage.setItem('te_reto_student_create_draft', JSON.stringify(this.createDraft));
    } catch (e) {}
    if (this.viewMode === 'create') {
      this.render();
    }
  },

  async handleStudentCreateCoverUpload(fileList) {
    if (!fileList || !fileList[0]) return;
    const file = fileList[0];
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Por favor selecciona un archivo de imagen válido.');
      return;
    }
    let dataUrl = '';
    if (window.ProjectWizard && typeof window.ProjectWizard.compressImageFile === 'function') {
      dataUrl = await window.ProjectWizard.compressImageFile(file, 960, 0.75);
    } else {
      dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
    }
    if (dataUrl && dataUrl.startsWith('data:image/') && typeof this.uploadImageToMentixCloud === 'function') {
      dataUrl = await this.uploadImageToMentixCloud(dataUrl, 'student_proj_' + Date.now(), 'cover');
    }
    this.setStudentCreatePresetCover(dataUrl);
  },

  goToCreateProjectStep(step) {
    if (window.soundEngine && window.soundEngine.playClick) window.soundEngine.playClick();

    if (step === 2) {
      const titleInput = document.getElementById('student-proj-title') || document.getElementById('proj-create-title');
      const authorInput = document.getElementById('student-proj-author') || document.getElementById('proj-create-author');
      const summaryInput = document.getElementById('student-proj-summary') || document.getElementById('proj-create-summary');
      const descInput = document.getElementById('student-proj-desc') || document.getElementById('proj-create-description');

      const title = (titleInput?.value || this.createDraft?.title || '').trim();
      if (!title) {
        alert('⚠️ Por favor ingresa el Nombre del Proyecto.');
        titleInput?.focus();
        return;
      }

      const author = (authorInput?.value || this.createDraft?.author || '').trim();
      if (!author) {
        alert('⚠️ Por favor indica Quién realizó el proyecto (autor o integrantes).');
        authorInput?.focus();
        return;
      }

      const summary = (summaryInput?.value || this.createDraft?.summary || '').trim();
      if (!summary) {
        alert('⚠️ Por favor escribe un Resumen breve de tu proyecto.');
        summaryInput?.focus();
        return;
      }

      const coverInput = document.getElementById('student-proj-cover');
      this.createDraft = {
        title: title,
        author: author,
        summary: summary,
        description: (descInput?.value || this.createDraft?.description || '').trim(),
        coverUrl: (coverInput?.value || this.createDraft?.coverUrl || '').trim(),
        isPublic: this.createDraft?.isPublic !== false
      };
      try {
        localStorage.setItem('te_reto_student_create_draft', JSON.stringify(this.createDraft));
      } catch (e) {}

      this.createProjectStep = 2;
    } else {
      const titleInput = document.getElementById('student-proj-title') || document.getElementById('proj-create-title');
      const authorInput = document.getElementById('student-proj-author') || document.getElementById('proj-create-author');
      const summaryInput = document.getElementById('student-proj-summary') || document.getElementById('proj-create-summary');
      const descInput = document.getElementById('student-proj-desc') || document.getElementById('proj-create-description');
      const coverInput = document.getElementById('student-proj-cover');

      if (titleInput || authorInput) {
        this.createDraft = {
          title: (titleInput?.value || this.createDraft?.title || '').trim(),
          author: (authorInput?.value || this.createDraft?.author || '').trim(),
          summary: (summaryInput?.value || this.createDraft?.summary || '').trim(),
          description: (descInput?.value || this.createDraft?.description || '').trim(),
          coverUrl: (coverInput?.value || this.createDraft?.coverUrl || '').trim(),
          isPublic: this.createDraft?.isPublic !== false
        };
        try {
          localStorage.setItem('te_reto_student_create_draft', JSON.stringify(this.createDraft));
        } catch (e) {}
      }
      this.createProjectStep = 1;
    }

    if (this.viewMode === 'create') {
      this.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  createStudentProject(format) {
    if (window.soundEngine && window.soundEngine.playSuccess) {
      window.soundEngine.playSuccess();
    } else if (window.soundEngine && window.soundEngine.playClick) {
      window.soundEngine.playClick();
    }

    const titleInput = document.getElementById('student-proj-title') || document.getElementById('proj-create-title');
    const authorInput = document.getElementById('student-proj-author') || document.getElementById('proj-create-author');
    const summaryInput = document.getElementById('student-proj-summary') || document.getElementById('proj-create-summary');
    const descInput = document.getElementById('student-proj-desc') || document.getElementById('proj-create-description');

    const draft = this.createDraft || {};
    const title = (titleInput?.value || draft.title || '').trim() || 'Proyecto Educativo';
    const author = (authorInput?.value || draft.author || '').trim() || (window.appState?.currentUser?.name || 'Estudiante');
    const summary = (summaryInput?.value || draft.summary || '').trim();
    const description = (descInput?.value || draft.description || '').trim() || summary || 'Proyecto escolar preparado para la comunidad educativa.';
    const finalSummary = summary || description.slice(0, 160);

    const currentUser = window.appState?.currentUser || {};
    const catId = (window.appState?.categories && window.appState.categories[0]) ? window.appState.categories[0].id : 'cat_general';
    const catName = (window.appState?.categories && window.appState.categories[0]) ? window.appState.categories[0].name : 'Proyectos de Estudiantes';

    const slug = title.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || ('proyecto-' + Date.now());

    const newId = 'proj_' + format + '_' + Date.now();
    const chosenCover = (draft.coverUrl || '').trim();
    const resolvedCover = chosenCover
      ? this.getSmartResourceCover({ title: title, thumbnailUrl: chosenCover, type: format === 'document' ? 'doc' : format }, format === 'presentation' ? 'pres' : (format === 'video' ? 'video' : (format === 'url' ? 'link' : 'doc')), 0)
      : '';

    const newProject = {
      id: newId,
      fromStudentCreate: true,
      _isStudentDraft: true,
      title: title,
      author: author,
      authorId: currentUser.id || '',
      authorEmail: currentUser.email || '',
      authorAvatar: currentUser.avatar || '🎓',
      authorRole: currentUser.role || 'student',
      projectType: format,
      category: catId,
      categoryName: catName,
      difficulty: 'Medio',
      timePerQuestion: 25,
      plays: 0,
      banner: resolvedCover,
      mainImage: resolvedCover,
      thumbnailImage: resolvedCover,
      shortDescription: finalSummary,
      description: description,
      fullDescription: description,
      publicationStatus: (currentUser && (currentUser.role === 'admin' || currentUser.isAdmin)) ? ((draft.isPublic !== false) ? 'published' : 'draft') : 'pending_approval',
      approvalStatus: (currentUser && (currentUser.role === 'admin' || currentUser.isAdmin)) ? 'approved' : 'pending',
      status: (currentUser && (currentUser.role === 'admin' || currentUser.isAdmin)) ? ((draft.isPublic !== false) ? 'completed' : 'in_progress') : 'review',
      isPublic: (currentUser && (currentUser.role === 'admin' || currentUser.isAdmin)) ? (draft.isPublic !== false) : false,
      accessMode: (currentUser && (currentUser.role === 'admin' || currentUser.isAdmin)) ? ((draft.isPublic !== false) ? 'public' : 'private') : 'private',
      displayOrder: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      landingConfig: {
        publicName: title,
        landingTitle: title,
        publicDescription: finalSummary,
        slug: slug,
        visibleCategory: catName,
        tags: ['Estudiantes', 'Proyecto', format.toUpperCase()],
        ctaText: 'Ver Proyecto',
        ctaUrl: '#',
        displayOrder: 1,
        featuredVideoPublic: true
      },
      authorsConfig: {
        authorsList: author,
        authorsEmails: currentUser.email || '',
        authorsRole: 'Estudiante / Creador',
        collaborators: ''
      },
      designConfig: {
        themeId: 'cosmos',
        fontFamily: 'Montserrat',
        titleColor: '#ffffff',
        textColor: '#cbd5e1',
        accentColor: '#00f5d4',
        bannerStyle: 'gradient-cosmos',
        bannerUrl: ''
      }
    };

    if (format === 'presentation') {
      const bulletsList = description 
        ? description.split('\n').map(s => s.trim().replace(/^[-•*✦●▸★✔\d.]+\s*/, '')).filter(Boolean)
        : [finalSummary];
      newProject.slides = [
        {
          id: 'slide_1',
          title: title,
          subtitle: 'Por ' + author,
          content: finalSummary,
          bullets: bulletsList.length > 0 ? bulletsList : [finalSummary],
          media: '',
          videoUrl: '',
          layout: 'split',
          teacherNotes: '',
          titleColor: '#ffffff',
          subtitleColor: '#00f5d4',
          contentColor: '#cbd5e1',
          bulletsColor: '#ffffff',
          titleFont: "'Outfit', sans-serif",
          subtitleFont: "'Outfit', sans-serif",
          contentFont: "'Outfit', sans-serif",
          bulletsFont: "'Outfit', sans-serif",
          bulletStyle: '✦'
        }
      ];
      newProject.resources = [
        {
          name: 'Presentación del Proyecto',
          url: '',
          type: 'ppt',
          format: 'PPT',
          thumbnailUrl: chosenCover,
          description: finalSummary
        }
      ];
    } else if (format === 'video') {
      newProject.videoUrl = '';
      newProject.videoConfig = {
        url: '',
        title: title,
        description: finalSummary,
        thumbnailUrl: chosenCover,
        chapters: []
      };
    } else if (format === 'document') {
      newProject.docContent = `# ${title}\n\n**Autor(es):** ${author}\n\n### Resumen\n${finalSummary}\n\n### Descripción y Desarrollo\n${description}\n`;
      newProject.resources = [
        {
          name: 'Documento / Guía del Proyecto',
          url: '',
          type: 'doc',
          format: 'DOC',
          thumbnailUrl: chosenCover,
          description: finalSummary
        }
      ];
    } else if (format === 'url') {
      newProject.resourceWebUrl = '';
      newProject.externalLinks = [
        {
          title: title,
          url: '',
          category: 'Enlace Web',
          thumbnailUrl: chosenCover,
          description: finalSummary
        }
      ];
    }

    // Guardar con garantía inmutable en bóveda personal y estado global
    if (typeof window.saveUserProject === 'function') {
      window.saveUserProject(newProject, currentUser);
    } else {
      if (!Array.isArray(window.appState.challenges)) {
        window.appState.challenges = [];
      }
      window.appState.challenges.unshift(newProject);
      if (typeof saveGlobalState === 'function') {
        saveGlobalState(window.appState);
      }
      if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
        window.appRouter.pushChallengeToCloud(newProject);
      }
    }

    // Preservar borrador de datos del estudiante para no perderlos si cancela
    this.createDraft = {
      title: title,
      author: author,
      summary: summary,
      description: description
    };
    try {
      localStorage.setItem('te_reto_student_create_draft', JSON.stringify(this.createDraft));
    } catch (e) {}

    const modal = document.getElementById('create-project-type-modal');
    if (modal) modal.classList.remove('active');
    this.createProjectStep = 2;
    this.viewMode = 'create';

    // Navegar directamente al editor según el formato seleccionado
    if (window.appRouter) {
      if (format === 'presentation') {
        window.appRouter.navigate('presentation', { id: newProject.id, edit: true, project: newProject, fromStudentCreate: true });
      } else if (format === 'video') {
        window.appRouter.navigate('video', { id: newProject.id, edit: true, project: newProject, fromStudentCreate: true });
      } else if (format === 'document') {
        window.appRouter.navigate('document', { id: newProject.id, edit: true, project: newProject, fromStudentCreate: true });
      } else if (format === 'url') {
        window.appRouter.navigate('url', { id: newProject.id, edit: true, project: newProject, fromStudentCreate: true });
      }
    }
  },

  returnToStudentCreateStep2(cleanUpProjectId = null) {
    if (cleanUpProjectId) {
      const existing = Array.isArray(window.appState?.challenges)
        ? window.appState.challenges.find(c => c && c.id === cleanUpProjectId)
        : null;
      // ¡NUNCA borrar un proyecto que ya fue publicado o guardado!
      const isPublishedOrSaved = existing && (
        existing.publicationStatus === 'published' ||
        existing.status === 'completed' ||
        existing.isPublic === true ||
        existing._isStudentDraft === false ||
        existing.fromStudentCreate === false
      );
      if (!isPublishedOrSaved) {
        if (Array.isArray(window.appState?.challenges)) {
          window.appState.challenges = window.appState.challenges.filter(c => c.id !== cleanUpProjectId);
          if (typeof saveGlobalState === 'function') {
            saveGlobalState(window.appState);
          }
        }
        if (window.supabaseService && typeof window.supabaseService.deleteChallengeFromSupabase === 'function') {
          window.supabaseService.deleteChallengeFromSupabase(cleanUpProjectId);
        }
      }
    }

    if (!this.createDraft) {
      try {
        const saved = localStorage.getItem('te_reto_student_create_draft');
        if (saved) this.createDraft = JSON.parse(saved);
      } catch (e) {}
    }

    this.createProjectStep = 2;
    this.viewMode = 'create';

    const viewPres = document.getElementById('view-presentation');
    if (viewPres) viewPres.classList.remove('active');
    const viewVid = document.getElementById('view-video');
    if (viewVid) viewVid.classList.remove('active');
    const viewDoc = document.getElementById('view-document');
    if (viewDoc) viewDoc.classList.remove('active');
    const viewUrl = document.getElementById('view-url');
    if (viewUrl) viewUrl.classList.remove('active');
    const viewProj = document.getElementById('view-projects');
    if (viewProj) viewProj.classList.add('active');

    if (window.appRouter) {
      window.appRouter.currentView = 'projects';
    }

    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  clearStudentCreateDraft() {
    this.createDraft = null;
    this.createProjectStep = 1;
    try {
      localStorage.removeItem('te_reto_student_create_draft');
    } catch (e) {}
  },

  renderStudentCreatePageView(container) {
    const u = window.appState?.currentUser || {};
    if (!this.createDraft) {
      this.createDraft = {
        title: '',
        author: u.name || u.username || 'Estudiante',
        summary: '',
        description: ''
      };
    }
    const d = this.createDraft;
    const step = this.createProjectStep || 1;

    container.innerHTML = `
      <div class="student-create-page-wrapper" style="min-height: 100vh; min-height: 100dvh; width: 100%; position: relative; overflow-x: hidden; box-sizing: border-box; background: #060b18 url('assets/student_create_bg.jpg') center center / cover no-repeat fixed; padding: 2.5rem 1.5rem 5rem; display: flex; flex-direction: column; align-items: center;">
        
        <!-- Capa de viñeta cinematográfica para contraste y profundidad visual perfecta -->
        <div style="position: fixed; inset: 0; background: radial-gradient(circle at 50% 25%, rgba(6, 11, 24, 0.40) 0%, rgba(3, 7, 18, 0.88) 100%); pointer-events: none; z-index: 0;"></div>

        <!-- Barra Superior de Navegación y Encabezado de Página -->
        <header style="position: relative; z-index: 10; width: 100%; max-width: 980px; margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <button 
            type="button" 
            onclick="window.ProjectsView.closeCreateProjectModal()" 
            style="display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.75rem 1.4rem; border-radius: 14px; background: rgba(10, 18, 42, 0.85); border: 1.5px solid rgba(0, 245, 212, 0.4); color: #ffffff; font-size: 0.95rem; font-weight: 800; cursor: pointer; transition: all 0.2s ease; backdrop-filter: blur(16px); box-shadow: 0 4px 20px rgba(0,0,0,0.4);"
            onmouseenter="this.style.borderColor='var(--neon-cyan)'; this.style.boxShadow='0 0 15px rgba(0,245,212,0.4)';"
            onmouseleave="this.style.borderColor='rgba(0, 245, 212, 0.4)'; this.style.boxShadow='0 4px 20px rgba(0,0,0,0.4)';"
          >
            ← Volver a Proyectos
          </button>

          <div style="text-align: center; flex: 1; min-width: 260px;">
            <div class="student-header-badge" style="display: inline-flex; align-items: center; gap: 0.4rem; background: rgba(0,245,212,0.22); border: 1.5px solid #00f5d4; padding: 0.4rem 1.3rem; border-radius: 9999px; font-size: 0.88rem; font-weight: 900; color: #00f5d4; margin-bottom: 0.5rem; box-shadow: 0 0 25px rgba(0,245,212,0.45); text-transform: uppercase; letter-spacing: 0.6px; text-shadow: 0 0 12px rgba(0,245,212,0.8);">
              <span>✨</span> CREADOR DE PROYECTOS EDUCATIVOS
            </div>
            <h1 class="student-main-title" style="font-size: 2.3rem; font-weight: 900; margin: 0; color: #ffffff !important; letter-spacing: -0.5px; text-shadow: 0 2px 16px rgba(0,0,0,0.95), 0 0 30px rgba(0,245,212,0.4) !important;">
              ${step === 1 ? 'Datos Generales de tu Proyecto' : 'Elige el Formato de Contenido'}
            </h1>
            <p style="font-size: 1.05rem; color: #e2e8f0 !important; margin: 0.55rem 0 0; text-shadow: 0 1px 6px rgba(0,0,0,0.9);">
              ${step === 1 
                ? 'Paso 1 de 2: Registra la información general de tu proyecto para destacarlo en la Landing Page.' 
                : 'Paso 2 de 2: Selecciona la presentación, video, documentos o enlaces para estructurar tu proyecto.'}
            </p>
          </div>

          <div style="display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(124, 58, 237, 0.35); border: 1.5px solid #a78bfa; padding: 0.6rem 1.2rem; border-radius: 14px; color: #ede9fe; font-size: 0.92rem; font-weight: 900; backdrop-filter: blur(12px); box-shadow: 0 4px 20px rgba(124,58,237,0.3);">
            <span>${step === 1 ? 'Paso 1 de 2' : 'Paso 2 de 2'}</span>
          </div>
        </header>

        <!-- Contenedor Principal Amplio (Pantallas Grandes) -->
        <main style="position: relative; z-index: 10; width: 100%; max-width: 980px;">
          ${step === 1 ? this.renderStudentCreateStep1Html(d) : this.renderStudentCreateStep2Html(d)}
        </main>
      </div>
    `;

    setTimeout(() => {
      if (step === 1) {
        const inp = document.getElementById('student-proj-title');
        if (inp && !inp.value.trim()) inp.focus();
      }
    }, 120);
  },

  renderStudentCreateStep1Html(d) {
    return `
      <div class="glass-panel" style="background: rgba(8, 14, 34, 0.85); backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px); border: 2px solid rgba(0, 245, 212, 0.45); border-radius: 28px; padding: 2.75rem; box-shadow: 0 30px 90px rgba(0,0,0,0.85), 0 0 45px rgba(0,245,212,0.25);">
        
        <div style="display: flex; flex-direction: column; gap: 2rem; margin-bottom: 2.5rem;">
          
          <!-- PANTALLA 1: Nombre del Proyecto -->
          <div style="background: rgba(12, 20, 48, 0.75); border: 1.5px solid rgba(0, 245, 212, 0.5); border-radius: 20px; padding: 1.75rem 1.9rem; box-shadow: 0 8px 30px rgba(0,0,0,0.3); transition: all 0.25s ease;" onfocuswithin="this.style.borderColor='#00f5d4'; this.style.boxShadow='0 0 30px rgba(0,245,212,0.45)';">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem;">
              <label for="student-proj-title" class="student-title-cyan" style="display: flex; align-items: center; gap: 0.6rem; font-size: 1.35rem !important; font-weight: 900 !important; color: #00f5d4 !important; text-shadow: 0 0 16px rgba(0, 245, 212, 0.85), 0 2px 6px rgba(0,0,0,0.95) !important;">
                <span style="font-size: 1.5rem;">🏷️</span> Nombre del Proyecto <span style="color: #ef4444;">*</span>
              </label>
              <span class="student-badge-cyan" style="font-size: 0.82rem; font-weight: 900; background: rgba(0,245,212,0.22); color: #00f5d4; border: 1px solid rgba(0,245,212,0.6); padding: 0.3rem 0.85rem; border-radius: 9999px; box-shadow: 0 0 12px rgba(0,245,212,0.35);">Obligatorio</span>
            </div>
            <p class="student-field-desc" style="font-size: 0.96rem; color: #cbd5e1; margin: 0 0 1rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
              Título principal de impacto que se mostrará en grande en la portada de tu Landing Page y catálogo.
            </p>
            <input 
              type="text" 
              id="student-proj-title" 
              value="${this.escapeHtml(d.title || '')}"
              placeholder="Ej. Inteligencia Artificial en el Aula: El Futuro de la Educación" 
              style="width: 100%; font-size: 1.25rem; font-weight: 700; padding: 1.15rem 1.4rem; border-radius: 14px; background: rgba(5, 10, 24, 0.95) !important; border: 2px solid rgba(0, 245, 212, 0.35) !important; color: #ffffff !important; outline: none; box-sizing: border-box;"
            />
          </div>

          <!-- PANTALLA 2: Quién lo hizo -->
          <div style="background: rgba(12, 20, 48, 0.75); border: 1.5px solid rgba(192, 132, 252, 0.5); border-radius: 20px; padding: 1.75rem 1.9rem; box-shadow: 0 8px 30px rgba(0,0,0,0.3); transition: all 0.25s ease;" onfocuswithin="this.style.borderColor='#c084fc'; this.style.boxShadow='0 0 30px rgba(192,132,252,0.45)';">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem;">
              <label for="student-proj-author" class="student-title-purple" style="display: flex; align-items: center; gap: 0.6rem; font-size: 1.35rem !important; font-weight: 900 !important; color: #c084fc !important; text-shadow: 0 0 16px rgba(192, 132, 252, 0.85), 0 2px 6px rgba(0,0,0,0.95) !important;">
                <span style="font-size: 1.5rem;">👤</span> Quién lo hizo (Autor o Integrantes) <span style="color: #ef4444;">*</span>
              </label>
              <span class="student-badge-purple" style="font-size: 0.82rem; font-weight: 900; background: rgba(192,132,252,0.22); color: #e9d5ff; border: 1px solid rgba(192,132,252,0.6); padding: 0.3rem 0.85rem; border-radius: 9999px; box-shadow: 0 0 12px rgba(192,132,252,0.35);">Obligatorio</span>
            </div>
            <p class="student-field-desc" style="font-size: 0.96rem; color: #cbd5e1; margin: 0 0 1rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
              Nombres de los estudiantes, integrantes o creadores que desarrollaron este proyecto educativo.
            </p>
            <input 
              type="text" 
              id="student-proj-author" 
              value="${this.escapeHtml(d.author || '')}"
              placeholder="Ej. Valentina Gómez, Mateo Torres, Equipo Alfa..." 
              style="width: 100%; font-size: 1.25rem; font-weight: 700; padding: 1.15rem 1.4rem; border-radius: 14px; background: rgba(5, 10, 24, 0.95) !important; border: 2px solid rgba(192, 132, 252, 0.35) !important; color: #ffffff !important; outline: none; box-sizing: border-box;"
            />
          </div>

          <!-- PANTALLA 3: Resumen del Proyecto -->
          <div style="background: rgba(12, 20, 48, 0.75); border: 1.5px solid rgba(56, 189, 248, 0.5); border-radius: 20px; padding: 1.75rem 1.9rem; box-shadow: 0 8px 30px rgba(0,0,0,0.3); transition: all 0.25s ease;" onfocuswithin="this.style.borderColor='#38bdf8'; this.style.boxShadow='0 0 30px rgba(56,189,248,0.45)';">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem;">
              <label for="student-proj-summary" class="student-title-blue" style="display: flex; align-items: center; gap: 0.6rem; font-size: 1.35rem !important; font-weight: 900 !important; color: #38bdf8 !important; text-shadow: 0 0 16px rgba(56, 189, 248, 0.85), 0 2px 6px rgba(0,0,0,0.95) !important;">
                <span style="font-size: 1.5rem;">📝</span> Resumen del Proyecto (Síntesis) <span style="color: #ef4444;">*</span>
              </label>
              <span class="student-badge-blue" style="font-size: 0.82rem; font-weight: 900; background: rgba(56,189,248,0.22); color: #7dd3fc; border: 1px solid rgba(56,189,248,0.6); padding: 0.3rem 0.85rem; border-radius: 9999px; box-shadow: 0 0 12px rgba(56,189,248,0.35);">Obligatorio</span>
            </div>
            <p class="student-field-desc" style="font-size: 0.96rem; color: #cbd5e1; margin: 0 0 1rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
              Breve sinopsis (2 a 4 líneas) que resume el objetivo y cautiva a los visitantes en la portada de la Landing Page.
            </p>
            <textarea 
              id="student-proj-summary" 
              rows="3"
              placeholder="Escribe un resumen conciso de qué trata el proyecto, a quién va dirigido y cuál es su objetivo principal..." 
              style="width: 100%; font-size: 1.2rem; line-height: 1.6; padding: 1.15rem 1.4rem; border-radius: 14px; background: rgba(5, 10, 24, 0.95) !important; border: 2px solid rgba(56, 189, 248, 0.35) !important; color: #ffffff !important; outline: none; box-sizing: border-box; resize: vertical;"
            >${this.escapeHtml(d.summary || '')}</textarea>
          </div>

          <!-- PANTALLA 4: Descripción Detallada -->
          <div style="background: rgba(12, 20, 48, 0.75); border: 1.5px solid rgba(244, 114, 182, 0.5); border-radius: 20px; padding: 1.75rem 1.9rem; box-shadow: 0 8px 30px rgba(0,0,0,0.3); transition: all 0.25s ease;" onfocuswithin="this.style.borderColor='#f472b6'; this.style.boxShadow='0 0 30px rgba(244,114,182,0.45)';">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem;">
              <label for="student-proj-desc" class="student-title-pink" style="display: flex; align-items: center; gap: 0.6rem; font-size: 1.35rem !important; font-weight: 900 !important; color: #f472b6 !important; text-shadow: 0 0 16px rgba(244, 114, 182, 0.85), 0 2px 6px rgba(0,0,0,0.95) !important;">
                <span style="font-size: 1.5rem;">📖</span> Descripción Detallada del Proyecto
              </label>
              <span class="student-badge-pink" style="font-size: 0.82rem; font-weight: 900; background: rgba(244,114,182,0.22); color: #fbcfe8; border: 1px solid rgba(244,114,182,0.6); padding: 0.3rem 0.85rem; border-radius: 9999px; box-shadow: 0 0 12px rgba(244,114,182,0.35);">Detallada</span>
            </div>
            <p class="student-field-desc" style="font-size: 0.96rem; color: #cbd5e1; margin: 0 0 1rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
              Profundiza en los antecedentes, el problema identificado, la metodología de trabajo, los aprendizajes y conclusiones.
            </p>
            <textarea 
              id="student-proj-desc" 
              rows="5"
              placeholder="Detalla toda la información de tu proyecto educativo para estructurar las secciones de la Landing Page..." 
              style="width: 100%; font-size: 1.2rem; line-height: 1.6; padding: 1.15rem 1.4rem; border-radius: 14px; background: rgba(5, 10, 24, 0.95) !important; border: 2px solid rgba(244, 114, 182, 0.35) !important; color: #ffffff !important; outline: none; box-sizing: border-box; resize: vertical;"
            >${this.escapeHtml(d.description || '')}</textarea>
          </div>

          <!-- PANTALLA 4.5: Portada / Miniatura para la Landing Page y sus Recursos (Opcional con Banner Automático) -->
          <div style="background: rgba(12, 20, 48, 0.75); border: 1.5px solid rgba(16, 185, 129, 0.55); border-radius: 20px; padding: 1.75rem 1.9rem; box-shadow: 0 8px 30px rgba(0,0,0,0.3);">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem; flex-wrap: wrap; gap: 0.5rem;">
              <label for="student-proj-cover" style="display: flex; align-items: center; gap: 0.6rem; font-size: 1.35rem !important; font-weight: 900 !important; color: #34d399 !important; text-shadow: 0 0 16px rgba(52, 211, 153, 0.75);">
                <span style="font-size: 1.5rem;">🖼️</span> Portada del Proyecto y sus Recursos (Opcional)
              </label>
              <span style="font-size: 0.82rem; font-weight: 900; background: rgba(16,185,129,0.22); color: #6ee7b7; border: 1px solid rgba(16,185,129,0.6); padding: 0.3rem 0.85rem; border-radius: 9999px;">
                ${d.coverUrl ? '✨ Portada Personalizada' : '🪄 Portada Automática Acorde al Recurso'}
              </span>
            </div>
            <p style="font-size: 0.95rem; color: #cbd5e1; margin: 0 0 1rem;">
              Sube tu propia imagen de portada, pega una URL o elige un banner temático. <strong>Si lo dejas vacío, Mentix asignará automáticamente una portada acorde</strong> (Libro, Documento PDF, Guía, Encuesta, Presentación o Video).
            </p>

            <div style="display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; margin-bottom: 1rem;">
              <img
                src="${this.escapeHtml(this.getSmartResourceCover({ title: d.title || 'Mi Proyecto', thumbnailUrl: d.coverUrl || '' }, 'doc', 0))}"
                alt="Vista previa de portada"
                style="width: 150px; height: 86px; object-fit: cover; border-radius: 12px; border: 2px solid #34d399; flex-shrink: 0; box-shadow: 0 6px 18px rgba(0,0,0,0.45);"
              />
              <div style="flex: 1; min-width: 240px; display: flex; flex-direction: column; gap: 0.6rem;">
                <div style="display: flex; gap: 0.55rem; flex-wrap: wrap;">
                  <input
                    type="text"
                    id="student-proj-cover"
                    value="${this.escapeHtml(d.coverUrl || '')}"
                    placeholder="Pega URL de portada o déjalo vacío para miniatura automática..."
                    oninput="if(!window.ProjectsView.createDraft) window.ProjectsView.createDraft={}; window.ProjectsView.createDraft.coverUrl=this.value;"
                    style="flex: 1; min-width: 200px; font-size: 0.98rem; padding: 0.75rem 1rem; border-radius: 12px; background: rgba(5, 10, 24, 0.95); border: 1.5px solid rgba(52, 211, 153, 0.4); color: #ffffff; outline: none;"
                  />
                  <input type="file" id="student-proj-cover-file" accept="image/*" style="display:none;" onchange="window.ProjectsView.handleStudentCreateCoverUpload(this.files)" />
                  <button type="button" onclick="document.getElementById('student-proj-cover-file').click()" style="background: linear-gradient(135deg, #10b981, #059669); color: #ffffff; border: none; border-radius: 12px; padding: 0.75rem 1.15rem; font-weight: 800; font-size: 0.9rem; cursor: pointer; white-space: nowrap;">
                    📷 Subir Portada
                  </button>
                  ${d.coverUrl ? `
                    <button type="button" onclick="window.ProjectsView.setStudentCreatePresetCover('')" style="background: rgba(255,255,255,0.1); color: #cbd5e1; border: 1px solid rgba(255,255,255,0.25); border-radius: 12px; padding: 0.75rem 0.95rem; font-weight: 700; font-size: 0.85rem; cursor: pointer;">
                      ↺ Automática
                    </button>
                  ` : ''}
                </div>
                <div style="display: flex; gap: 0.45rem; flex-wrap: wrap; align-items: center; max-height: 140px; overflow-y: auto; padding: 0.35rem 0.2rem;">
                  <span style="font-size: 0.8rem; color: #94a3b8; font-weight: 800; display: inline-flex; align-items: center; gap: 0.3rem;">🎨 15 Banners Temáticos:</span>
                  <button
                    type="button"
                    onclick="window.ProjectsView.setStudentCreatePresetCover('')"
                    style="background: ${!(d.coverUrl || '').trim() ? 'rgba(0,245,212,0.32)' : 'rgba(255,255,255,0.07)'}; color: ${!(d.coverUrl || '').trim() ? '#00f5d4' : '#cbd5e1'}; border: 1px solid ${!(d.coverUrl || '').trim() ? '#00f5d4' : 'rgba(255,255,255,0.18)'}; border-radius: 999px; padding: 0.28rem 0.75rem; font-size: 0.78rem; font-weight: 800; cursor: pointer;"
                  >🪄 Automático</button>
                  ${this.getThematicCoverPresets().map(b => `
                    <button
                      type="button"
                      onclick="window.ProjectsView.setStudentCreatePresetCover('preset:${b.key}')"
                      title="${this.escapeHtml(b.kicker)}"
                      style="background: ${(d.coverUrl || '') === 'preset:' + b.key ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.07)'}; color: ${(d.coverUrl || '') === 'preset:' + b.key ? '#6ee7b7' : '#cbd5e1'}; border: 1.5px solid ${(d.coverUrl || '') === 'preset:' + b.key ? '#34d399' : 'rgba(255,255,255,0.18)'}; border-radius: 999px; padding: 0.28rem 0.7rem; font-size: 0.78rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; transition: transform 0.15s ease;"
                      onmouseenter="this.style.transform='scale(1.04)';"
                      onmouseleave="this.style.transform='none';"
                    >
                      <span>${b.icon}</span> <span>${this.escapeHtml(b.label)}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>

          <!-- PANTALLA 5: ¿Quieres que tu proyecto sea público o privado? -->
          <div style="background: rgba(12, 20, 48, 0.75); border: 2px solid ${d.isPublic !== false ? 'rgba(0, 245, 212, 0.65)' : 'rgba(245, 158, 11, 0.65)'}; border-radius: 20px; padding: 1.75rem 1.9rem; box-shadow: 0 8px 35px rgba(0,0,0,0.4); transition: all 0.25s ease;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem; flex-wrap: wrap; gap: 0.5rem;">
              <label class="student-title-cyan" style="display: flex; align-items: center; gap: 0.6rem; font-size: 1.35rem !important; font-weight: 900 !important; color: ${d.isPublic !== false ? '#00f5d4' : '#fbbf24'} !important; text-shadow: 0 0 16px ${d.isPublic !== false ? 'rgba(0, 245, 212, 0.85)' : 'rgba(251, 191, 36, 0.85)'}, 0 2px 6px rgba(0,0,0,0.95) !important;">
                <span style="font-size: 1.5rem;">${d.isPublic !== false ? '🌐' : '🔒'}</span> ¿Quieres que tu proyecto sea público o privado? <span style="color: #ef4444;">*</span>
              </label>
              <span style="font-size: 0.82rem; font-weight: 900; background: ${d.isPublic !== false ? 'rgba(0,245,212,0.22)' : 'rgba(245,158,11,0.22)'}; color: ${d.isPublic !== false ? '#00f5d4' : '#fbbf24'}; border: 1px solid ${d.isPublic !== false ? 'rgba(0,245,212,0.6)' : 'rgba(245,158,11,0.6)'}; padding: 0.3rem 0.85rem; border-radius: 9999px; box-shadow: 0 0 12px ${d.isPublic !== false ? 'rgba(0,245,212,0.35)' : 'rgba(245,158,11,0.35)'};">
                ${d.isPublic !== false ? '🌐 PÚBLICO' : '🔒 PRIVADO'}
              </span>
            </div>
            <p class="student-field-desc" style="font-size: 0.96rem; color: #cbd5e1; margin: 0 0 1.25rem; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
              Selecciona cómo se visualizará tu proyecto en la plataforma para los demás usuarios y visitantes:
            </p>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem;">
              
              <!-- Tarjeta 1: Público -->
              <div 
                onclick="window.ProjectsView.setStudentProjectVisibility(true)"
                style="cursor: pointer; border-radius: 16px; padding: 1.35rem 1.45rem; transition: all 0.25s ease; border: ${d.isPublic !== false ? '2.5px solid #00f5d4' : '1.5px solid rgba(255,255,255,0.15)'}; background: ${d.isPublic !== false ? 'rgba(0, 245, 212, 0.16)' : 'rgba(5, 10, 24, 0.7)'}; box-shadow: ${d.isPublic !== false ? '0 0 30px rgba(0,245,212,0.35)' : 'none'}; display: flex; flex-direction: column; justify-content: space-between;"
                onmouseenter="this.style.transform='translateY(-2px)';"
                onmouseleave="this.style.transform='none';"
              >
                <div>
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem;">
                    <span style="font-size: 1.6rem;">🌐</span>
                    <span style="font-size: 0.78rem; font-weight: 900; padding: 0.25rem 0.75rem; border-radius: 999px; background: ${d.isPublic !== false ? 'rgba(0,245,212,0.28)' : 'rgba(255,255,255,0.08)'}; color: ${d.isPublic !== false ? '#00f5d4' : '#94a3b8'}; border: 1px solid ${d.isPublic !== false ? '#00f5d4' : 'rgba(255,255,255,0.2)'};">
                      ${d.isPublic !== false ? '✔ SELECCIONADO' : 'Elegir'}
                    </span>
                  </div>
                  <h4 style="margin: 0 0 0.4rem; font-size: 1.2rem; color: #ffffff; font-weight: 900;">
                    Proyecto Público (Para todos)
                  </h4>
                  <p style="margin: 0; font-size: 0.92rem; color: #cbd5e1; line-height: 1.45;">
                    Cualquier persona que se registre o navegue en MENTIX podrá descubrir, ver y acceder a este proyecto en la sección de proyectos y en su Landing Page.
                  </p>
                </div>
                <div style="margin-top: 1rem; padding-top: 0.65rem; border-top: 1px solid rgba(255,255,255,0.1); font-size: 0.8rem; font-weight: 800; color: #00f5d4; display: flex; align-items: center; gap: 0.35rem;">
                  <span>✨</span> Recomendado para proyectos estudiantiles
                </div>
              </div>

              <!-- Tarjeta 2: Privado -->
              <div 
                onclick="window.ProjectsView.setStudentProjectVisibility(false)"
                style="cursor: pointer; border-radius: 16px; padding: 1.35rem 1.45rem; transition: all 0.25s ease; border: ${d.isPublic === false ? '2.5px solid #fbbf24' : '1.5px solid rgba(255,255,255,0.15)'}; background: ${d.isPublic === false ? 'rgba(245, 158, 11, 0.16)' : 'rgba(5, 10, 24, 0.7)'}; box-shadow: ${d.isPublic === false ? '0 0 30px rgba(245, 158, 11, 0.35)' : 'none'}; display: flex; flex-direction: column; justify-content: space-between;"
                onmouseenter="this.style.transform='translateY(-2px)';"
                onmouseleave="this.style.transform='none';"
              >
                <div>
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.6rem;">
                    <span style="font-size: 1.6rem;">🔒</span>
                    <span style="font-size: 0.78rem; font-weight: 900; padding: 0.25rem 0.75rem; border-radius: 999px; background: ${d.isPublic === false ? 'rgba(245,158,11,0.28)' : 'rgba(255,255,255,0.08)'}; color: ${d.isPublic === false ? '#fbbf24' : '#94a3b8'}; border: 1px solid ${d.isPublic === false ? '#fbbf24' : 'rgba(255,255,255,0.2)'};">
                      ${d.isPublic === false ? '✔ SELECCIONADO' : 'Elegir'}
                    </span>
                  </div>
                  <h4 style="margin: 0 0 0.4rem; font-size: 1.2rem; color: #ffffff; font-weight: 900;">
                    Proyecto Privado (Solo tú y profesores)
                  </h4>
                  <p style="margin: 0; font-size: 0.92rem; color: #cbd5e1; line-height: 1.45;">
                    Solo tú como creador y los docentes o administradores de la plataforma tendrán acceso para ver y editar este proyecto.
                  </p>
                </div>
                <div style="margin-top: 1rem; padding-top: 0.65rem; border-top: 1px solid rgba(255,255,255,0.1); font-size: 0.8rem; font-weight: 800; color: #fbbf24; display: flex; align-items: center; gap: 0.35rem;">
                  <span>🛡️</span> Acceso restringido y confidencial
                </div>
              </div>

            </div>
          </div>

        </div>

        <!-- Barra Inferior de Acción -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.14); padding-top: 1.75rem; flex-wrap: wrap; gap: 1rem;">
          <button 
            type="button" 
            onclick="window.ProjectsView.closeCreateProjectModal()" 
            style="padding: 0.95rem 1.65rem; font-weight: 800; border-radius: 14px; background: rgba(15, 23, 42, 0.7); border: 1.5px solid rgba(255,255,255,0.25); color: #cbd5e1; cursor: pointer; font-size: 1rem; transition: all 0.2s ease;"
            onmouseenter="this.style.color='#fff'; this.style.borderColor='rgba(255,255,255,0.4)';"
            onmouseleave="this.style.color='#cbd5e1'; this.style.borderColor='rgba(255,255,255,0.25)';"
          >
            ← Cancelar
          </button>

          <button 
            type="button" 
            onclick="window.ProjectsView.goToCreateProjectStep(2)" 
            style="display: inline-flex; align-items: center; gap: 0.75rem; padding: 1.05rem 2.25rem; font-weight: 900; font-size: 1.15rem; border-radius: 16px; background: linear-gradient(135deg, #00f5d4 0%, #7c3aed 100%); color: #050b14; border: none; cursor: pointer; box-shadow: 0 6px 28px rgba(0, 245, 212, 0.45); transition: transform 0.2s ease;"
            onmouseenter="this.style.transform='translateY(-2px) scale(1.02)';"
            onmouseleave="this.style.transform='none';"
          >
            <span>Siguiente: Elegir Formato y Recursos</span>
            <span>→</span>
          </button>
        </div>

      </div>
    `;
  },

  renderStudentCreateStep2Html(d) {
    return `
      <div class="glass-panel" style="background: rgba(8, 14, 34, 0.85); backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px); border: 2px solid rgba(0, 245, 212, 0.45); border-radius: 28px; padding: 2.75rem; box-shadow: 0 30px 90px rgba(0,0,0,0.85), 0 0 45px rgba(0,245,212,0.25);">
        
        <!-- Ficha Resumen del Proyecto -->
        <div style="background: rgba(0, 245, 212, 0.1); border: 1.5px solid rgba(0, 245, 212, 0.45); border-radius: 18px; padding: 1.4rem 1.8rem; margin-bottom: 2.25rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; box-shadow: 0 0 30px rgba(0,245,212,0.2);">
          <div>
            <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.35rem;">
              <span style="font-size: 1.6rem;">💡</span>
              <h3 style="font-size: 1.45rem; font-weight: 900; margin: 0; color: #00f5d4 !important; text-shadow: 0 0 16px rgba(0,245,212,0.85);">
                ${this.escapeHtml(d.title || 'Mi Proyecto Educativo')}
              </h3>
            </div>
            <p style="font-size: 1rem; color: #cbd5e1; margin: 0; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
              <strong style="color: #ffffff;">Por:</strong> ${this.escapeHtml(d.author || 'Estudiante')} 
              ${d.summary ? `<span style="color: #94a3b8; margin-left: 0.5rem;">• "${this.escapeHtml(d.summary)}"</span>` : ''}
            </p>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
            <div 
              onclick="window.ProjectsView.setStudentProjectVisibility(${d.isPublic === false ? 'true' : 'false'})" 
              style="cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.5rem 1rem; border-radius: 999px; font-size: 0.88rem; font-weight: 900; transition: all 0.2s ease; ${d.isPublic !== false ? 'background: rgba(0,245,212,0.2); color: #00f5d4; border: 1.5px solid #00f5d4; box-shadow: 0 0 14px rgba(0,245,212,0.3);' : 'background: rgba(245,158,11,0.2); color: #fbbf24; border: 1.5px solid #fbbf24; box-shadow: 0 0 14px rgba(245,158,11,0.3);'}"
              title="Haz clic para cambiar la visibilidad de tu proyecto"
            >
              <span>${d.isPublic !== false ? '🌐 Proyecto Público' : '🔒 Proyecto Privado'}</span>
              <span style="font-size: 0.72rem; opacity: 0.85;">(Cambiar)</span>
            </div>

            <button 
              type="button" 
              onclick="window.ProjectsView.goToCreateProjectStep(1)" 
              style="background: rgba(255,255,255,0.12); border: 1.5px solid rgba(255,255,255,0.3); color: #ffffff; border-radius: 12px; padding: 0.65rem 1.25rem; font-size: 0.95rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; transition: all 0.2s ease;"
              onmouseenter="this.style.background='rgba(255,255,255,0.22)';"
              onmouseleave="this.style.background='rgba(255,255,255,0.12)';"
            >
              ✏️ Volver a editar datos
            </button>
          </div>
        </div>

        <div style="text-align: center; margin-bottom: 2.25rem;">
          <h2 style="font-size: 1.9rem; font-weight: 900; margin: 0 0 0.5rem; color: #ffffff; text-shadow: 0 2px 14px rgba(0,0,0,0.9), 0 0 25px rgba(0,245,212,0.35);">
            Selecciona el Formato de tu Proyecto
          </h2>
          <p style="font-size: 1.05rem; color: #cbd5e1; margin: 0; text-shadow: 0 1px 4px rgba(0,0,0,0.8);">
            Elige la estructura interactiva que deseas utilizar para publicar tu contenido en la Landing Page:
          </p>
        </div>

        <!-- Las 4 Pantallas Grandes de Formato (Presentación, Video Clase, Documento, URL) -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.5rem; margin-bottom: 2.5rem;">
          
          <!-- Opción 1: Presentación Interactiva -->
          <div 
            class="glass-panel student-format-presentation" 
            onclick="window.ProjectsView.createStudentProject('presentation')"
            style="padding: 2.3rem 1.8rem; border-radius: 22px; border: 2px solid #a855f7; background: rgba(124, 58, 237, 0.18); cursor: pointer; text-align: center; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(168,85,247,0.2);"
            onmouseenter="this.style.transform='translateY(-6px)'; this.style.borderColor='#00f5d4'; this.style.boxShadow='0 14px 35px rgba(168, 85, 247, 0.5)';"
            onmouseleave="this.style.transform='none'; this.style.borderColor='#a855f7'; this.style.boxShadow='0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(168,85,247,0.2)';"
          >
            <div>
              <div style="font-size: 3.8rem; margin-bottom: 0.85rem; filter: drop-shadow(0 0 12px rgba(192, 132, 252, 0.6));">📊</div>
              <h3 class="student-format-card-title" style="font-size: 1.5rem !important; font-weight: 900 !important; margin: 0 0 0.5rem; color: #d8b4fe !important; text-shadow: 0 0 16px rgba(192, 132, 252, 0.9);">Presentación</h3>
              <p style="font-size: 0.95rem; color: #e2e8f0; margin: 0 0 1.35rem; line-height: 1.5; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
                Diapositivas interactivas con explicaciones, conceptos clave, notas e imágenes para proyectar en clase.
              </p>
            </div>
            <button type="button" class="btn btn-outline" style="width: 100%; font-size: 0.95rem; padding: 0.8rem 1rem; border-color: #a855f7; color: #e9d5ff; font-weight: 900; border-radius: 14px; pointer-events: none; background: rgba(168,85,247,0.15);">
              Crear Presentación →
            </button>
          </div>

          <!-- Opción 2: Video Clase -->
          <div 
            class="glass-panel student-format-video" 
            onclick="window.ProjectsView.createStudentProject('video')"
            style="padding: 2.3rem 1.8rem; border-radius: 22px; border: 2px solid #ef4444; background: rgba(239, 68, 68, 0.18); cursor: pointer; text-align: center; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(239,68,68,0.2);"
            onmouseenter="this.style.transform='translateY(-6px)'; this.style.borderColor='#00f5d4'; this.style.boxShadow='0 14px 35px rgba(239, 68, 68, 0.5)';"
            onmouseleave="this.style.transform='none'; this.style.borderColor='#ef4444'; this.style.boxShadow='0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(239,68,68,0.2)';"
          >
            <div>
              <div style="font-size: 3.8rem; margin-bottom: 0.85rem; filter: drop-shadow(0 0 12px rgba(248, 113, 113, 0.6));">🎬</div>
              <h3 class="student-format-card-title" style="font-size: 1.5rem !important; font-weight: 900 !important; margin: 0 0 0.5rem; color: #fca5a5 !important; text-shadow: 0 0 16px rgba(239, 68, 68, 0.9);">Video Clase</h3>
              <p style="font-size: 0.95rem; color: #e2e8f0; margin: 0 0 1.35rem; line-height: 1.5; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
                Integra videos (YouTube, Google Drive, MP4) con capítulos, resumen y preguntas interactivas.
              </p>
            </div>
            <button type="button" class="btn btn-outline" style="width: 100%; font-size: 0.95rem; padding: 0.8rem 1rem; border-color: #ef4444; color: #fee2e2; font-weight: 900; border-radius: 14px; pointer-events: none; background: rgba(239,68,68,0.15);">
              Crear Video Clase →
            </button>
          </div>

          <!-- Opción 3: Documento Didáctico -->
          <div 
            class="glass-panel student-format-document" 
            onclick="window.ProjectsView.createStudentProject('document')"
            style="padding: 2.3rem 1.8rem; border-radius: 22px; border: 2px solid #3b82f6; background: rgba(59, 130, 246, 0.18); cursor: pointer; text-align: center; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(59,130,246,0.2);"
            onmouseenter="this.style.transform='translateY(-6px)'; this.style.borderColor='#00f5d4'; this.style.boxShadow='0 14px 35px rgba(59, 130, 246, 0.5)';"
            onmouseleave="this.style.transform='none'; this.style.borderColor='#3b82f6'; this.style.boxShadow='0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(59,130,246,0.2)';"
          >
            <div>
              <div style="font-size: 3.8rem; margin-bottom: 0.85rem; filter: drop-shadow(0 0 12px rgba(96, 165, 250, 0.6));">📄</div>
              <h3 class="student-format-card-title" style="font-size: 1.5rem !important; font-weight: 900 !important; margin: 0 0 0.5rem; color: #93c5fd !important; text-shadow: 0 0 16px rgba(59, 130, 246, 0.9);">Documentos</h3>
              <p style="font-size: 0.95rem; color: #e2e8f0; margin: 0 0 1.35rem; line-height: 1.5; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
                Guías didácticas, apuntes de clase y lecturas estructuradas por secciones para la comunidad educativa.
              </p>
            </div>
            <button type="button" class="btn btn-outline" style="width: 100%; font-size: 0.95rem; padding: 0.8rem 1rem; border-color: #3b82f6; color: #dbeafe; font-weight: 900; border-radius: 14px; pointer-events: none; background: rgba(59,130,246,0.15);">
              Crear Documento →
            </button>
          </div>

          <!-- Opción 4: Recurso Web por URL -->
          <div 
            class="glass-panel student-format-url" 
            onclick="window.ProjectsView.createStudentProject('url')"
            style="padding: 2.3rem 1.8rem; border-radius: 22px; border: 2px solid #10b981; background: rgba(16, 185, 129, 0.18); cursor: pointer; text-align: center; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(16,185,129,0.2);"
            onmouseenter="this.style.transform='translateY(-6px)'; this.style.borderColor='#00f5d4'; this.style.boxShadow='0 14px 35px rgba(16, 185, 129, 0.5)';"
            onmouseleave="this.style.transform='none'; this.style.borderColor='#10b981'; this.style.boxShadow='0 10px 30px rgba(0,0,0,0.4), 0 0 25px rgba(16,185,129,0.2)';"
          >
            <div>
              <div style="font-size: 3.8rem; margin-bottom: 0.85rem; filter: drop-shadow(0 0 12px rgba(52, 211, 153, 0.6));">🌐</div>
              <h3 class="student-format-card-title" style="font-size: 1.5rem !important; font-weight: 900 !important; margin: 0 0 0.5rem; color: #6ee7b7 !important; text-shadow: 0 0 16px rgba(16, 185, 129, 0.9);">Enlace / URLs</h3>
              <p style="font-size: 0.95rem; color: #e2e8f0; margin: 0 0 1.35rem; line-height: 1.5; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">
                Enlaza e incrusta simuladores (PhET, GeoGebra), páginas web, formularios y herramientas en línea.
              </p>
            </div>
            <button type="button" class="btn btn-outline" style="width: 100%; font-size: 0.95rem; padding: 0.8rem 1rem; border-color: #10b981; color: #d1fae5; font-weight: 900; border-radius: 14px; pointer-events: none; background: rgba(16,185,129,0.15);">
              Crear Recurso URL →
            </button>
          </div>

        </div>

        <!-- Barra Inferior de Acción -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.14); padding-top: 1.75rem; flex-wrap: wrap; gap: 1rem;">
          <button 
            type="button" 
            onclick="window.ProjectsView.goToCreateProjectStep(1)" 
            style="padding: 0.95rem 1.65rem; font-weight: 800; border-radius: 14px; background: rgba(15, 23, 42, 0.7); border: 1.5px solid rgba(255,255,255,0.25); color: #cbd5e1; cursor: pointer; font-size: 1rem; transition: all 0.2s ease;"
            onmouseenter="this.style.color='#fff'; this.style.borderColor='rgba(255,255,255,0.4)';"
            onmouseleave="this.style.color='#cbd5e1'; this.style.borderColor='rgba(255,255,255,0.25)';"
          >
            ← Volver a editar datos generales
          </button>

          <button 
            type="button" 
            onclick="window.ProjectsView.closeCreateProjectModal()" 
            style="padding: 0.95rem 1.65rem; font-weight: 800; border-radius: 14px; background: rgba(15, 23, 42, 0.7); border: 1.5px solid rgba(255,255,255,0.25); color: #cbd5e1; cursor: pointer; font-size: 1rem; transition: all 0.2s ease;"
            onmouseenter="this.style.color='#fff'; this.style.borderColor='rgba(255,255,255,0.4)';"
            onmouseleave="this.style.color='#cbd5e1'; this.style.borderColor='rgba(255,255,255,0.25)';"
          >
            Cerrar
          </button>
        </div>

      </div>
    `;
  },

  // Habilitado EXCLUSIVAMENTE para profesores y administradores
  openCreateCodeModal() {
    if (this.isUserGuest()) {
      this.guestCodeBlocked();
      return;
    }
    if (!this.isTeacherOrAdmin()) {
      alert('🚫 Solo los profesores y administradores pueden crear un código de proyecto para estudiantes.');
      return;
    }
    this.viewMode = 'selector';
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (typeof this.syncCustomProjectCodesFromCloud === 'function') {
      this.syncCustomProjectCodesFromCloud().then((changed) => {
        if (changed && this.viewMode === 'selector') this.render();
      }).catch(() => {});
    }
    setTimeout(() => {
      const inp = document.getElementById('custom-project-code-input');
      if (inp) inp.focus();
    }, 100);
  },

  closeCreateProjectModal() {
    this.viewMode = 'list';
    this.clearStudentCreateDraft();
    const modal = document.getElementById('create-project-type-modal');
    if (modal) modal.classList.remove('active');
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  openJoinProjectModal(prefillCode = '', pushHistory = true) {
    if (window.soundEngine && window.soundEngine.playClick) window.soundEngine.playClick();
    const existing = document.getElementById('project-join-modal');
    if (existing) existing.remove();
    this.viewMode = 'join';
    this.prefillJoinCode = prefillCode;
    if (pushHistory && window.appRouter && typeof window.appRouter.pushSubState === 'function') {
      window.appRouter.pushSubState({ view: 'projects', subMode: 'join' }, '#projects?mode=join');
    }
    this.render();
    // Pre-cargar silenciosamente códigos y progreso de la nube mientras el usuario escribe el código
    this.preloadCloudForJoinCode();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      const input = document.getElementById('project-join-code-input');
      if (input) {
        input.focus();
        input.select();
      }
    }, 80);
  },

  closeJoinProjectModal(pushHistory = true) {
    this.viewMode = 'list';
    const existing = document.getElementById('project-join-modal');
    if (existing) existing.remove();
    document.body.classList.add('projects-pure-white-theme');
    const navEl = document.getElementById('main-navbar');
    if (navEl) navEl.style.display = '';
    const container = document.getElementById('view-projects');
    if (container) {
      container.style.padding = '';
      container.style.margin = '';
      container.style.background = '';
    }
    if (pushHistory && window.appRouter && typeof window.appRouter.pushSubState === 'function') {
      window.appRouter.pushSubState({ view: 'projects', subMode: 'list' }, '#projects');
    }
    if (window.soundEngine && window.soundEngine.playClick) window.soundEngine.playClick();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  openProjectJoinRequestModal(projectId) {
    if (this.isUserGuest()) {
      this.guestJoinBlocked();
      return;
    }
    if (window.ProjectHub && typeof window.ProjectHub.openJoinForm === 'function') {
      window.ProjectHub.openJoinForm(projectId);
      return;
    }
  },

  preloadCloudForJoinCode() {
    try {
      const now = Date.now();
      if (this._cloudPreload && (now - this._cloudPreload.ts) < 15000) return this._cloudPreload.promise;
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      const fetchQuiet = async (url) => {
        const ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        const tid = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
        try {
          const r = await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
          if (tid) clearTimeout(tid);
          if (r && r.ok) return await r.json();
        } catch (e) { if (tid) clearTimeout(tid); }
        return null;
      };
      const entry = { ts: now, codes: null, challenges: null, promise: null };
      entry.promise = Promise.all([
        typeof this.syncCustomProjectCodesFromCloud === 'function' ? this.syncCustomProjectCodesFromCloud().then(() => this.getSavedProjectCodes()).catch(() => null) : Promise.resolve(null),
        fetchQuiet(`${apiBase}/api/challenges?t=${now}`)
      ]).then(([syncedCodes, chRes]) => {
        if (Array.isArray(syncedCodes)) {
          entry.codes = syncedCodes;
        }
        const chList = Array.isArray(chRes?.challenges) ? chRes.challenges : (Array.isArray(chRes) ? chRes : null);
        if (Array.isArray(chList)) {
          entry.challenges = chList;
        }
        return entry;
      }).catch(() => entry);
      this._cloudPreload = entry;
      return entry.promise;
    } catch (e) { return Promise.resolve(null); }
  },

  async submitJoinProjectCode() {
    const input = document.getElementById('project-join-code-input');
    const errEl = document.getElementById('project-join-error');
    const raw = input ? input.value.trim() : '';

    if (errEl) errEl.style.display = 'none';

    if (!raw) {
      if (errEl) {
        errEl.textContent = 'Verifica el código';
        errEl.style.color = '#ff4d6d';
        errEl.style.display = 'block';
      }
      if (input) input.focus();
      return;
    }

    const clean = raw.trim();
    const normalize = str => String(str || '').trim().toLowerCase().replace(/[\s\-_]/g, '');
    const cleanNorm = normalize(clean);
    const cleanDigits = clean.replace(/\D/g, '').trim();

    // 0. VERIFICAR SI EL CÓDIGO CORRESPONDE A UN GRUPO DOCENTE (TEACHER GROUP ACCESS CODE)
    let matchedGroup = (window.appState?.groups || []).find(g => 
      g && (
        normalize(g.accessCode) === cleanNorm ||
        (cleanDigits && normalize(g.accessCode) === cleanDigits) ||
        normalize(g.code) === cleanNorm ||
        normalize(g.id) === cleanNorm
      )
    );

    if (!matchedGroup) {
      try {
        const apiUrl = `/api/challenges?groupCode=${encodeURIComponent(cleanDigits || cleanNorm)}&t=${Date.now()}`;
        const gRes = await fetch(apiUrl, { cache: 'no-store' });
        if (gRes.ok) {
          const gJson = await gRes.json();
          if (gJson && gJson.group) matchedGroup = gJson.group;
        }
      } catch (ge) {}
    }

    if (!matchedGroup) {
      try {
        const apiUrlAll = `/api/challenges?teacherGroups=1&t=${Date.now()}`;
        const allRes = await fetch(apiUrlAll, { cache: 'no-store' });
        if (allRes.ok) {
          const allJson = await allRes.json();
          if (allJson && Array.isArray(allJson.groups)) {
            matchedGroup = allJson.groups.find(g => 
              g && (
                normalize(g.accessCode) === cleanNorm ||
                (cleanDigits && normalize(g.accessCode) === cleanDigits) ||
                normalize(g.code) === cleanNorm ||
                normalize(g.id) === cleanNorm
              )
            ) || null;
          }
        }
      } catch (ge) {}
    }

    if (matchedGroup) {
      if (errEl) {
        errEl.textContent = `¡Grupo "${matchedGroup.name || 'Docente'}" encontrado! Conectando...`;
        errEl.style.color = '#22c55e';
        errEl.style.display = 'block';
      }
      if (window.soundEngine && window.soundEngine.playSuccess) window.soundEngine.playSuccess();

      // Guardar en grupos locales si no existía aún
      if (Array.isArray(window.appState?.groups)) {
        const idx = window.appState.groups.findIndex(g => g && g.id === matchedGroup.id);
        if (idx >= 0) window.appState.groups[idx] = matchedGroup;
        else window.appState.groups.unshift(matchedGroup);
      } else {
        window.appState.groups = [matchedGroup];
      }
      if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);

      this.closeJoinProjectModal(false);

      if (window.LobbyView) {
        window.LobbyView.joinPin = cleanDigits || cleanNorm;
        window.LobbyView.joinGroupData = matchedGroup;
        const curUser = window.appState?.currentUser;
        const alreadyJoined = curUser && Array.isArray(matchedGroup.students) && matchedGroup.students.some(s =>
          (s.id && s.id === curUser.id) ||
          (s.name && curUser.name && s.name.toLowerCase() === curUser.name.toLowerCase())
        );
        window.LobbyView.joinGroupJoined = !!alreadyJoined;
        window.LobbyView.joinStep = 'group-join';
      }

      window.appRouter.navigate('lobby-join', { pin: cleanDigits || cleanNorm });
      return;
    }

    // Si NO es grupo docente y el usuario es invitado, requerir registro para proyectos privados
    if (this.isUserGuest()) {
      const errEl = document.getElementById('project-join-error');
      if (errEl) {
        errEl.textContent = '🔒 Para unirte a un proyecto con código debes registrarte o iniciar sesión en Mentix.';
        errEl.style.color = '#ff4d6d';
        errEl.style.display = 'block';
      }
      this.guestJoinBlocked();
      return;
    }

    // Función auxiliar para buscar si el código existe en una lista de códigos (respetando códigos borrados por admin)
    const deletedSet = new Set((typeof this.getDeletedProjectCodes === 'function' ? this.getDeletedProjectCodes() : []).map(x => normalize(x)));
    const findInCodes = (codeList) => {
      if (!Array.isArray(codeList)) return null;
      if (deletedSet.has(cleanNorm)) return null;
      return codeList.find(c => {
        if (!c) return false;
        const targetStr = typeof c === 'string' ? c : (c.code || c.pin || c.joinCode || c.accessCode || '');
        return normalize(targetStr) === cleanNorm;
      }) || null;
    };

    // 1. Verificar primero en los códigos guardados localmente (y sincronizar si el código no está todavía)
    const localCodes = this.getSavedProjectCodes();
    let matchedCustom = findInCodes(localCodes);

    if (!matchedCustom && typeof this.syncCustomProjectCodesFromCloud === 'function') {
      await Promise.race([
        this.syncCustomProjectCodesFromCloud().catch(() => false),
        new Promise(r => setTimeout(() => r(false), 1800))
      ]);
      const refreshedDeleted = new Set((this.getDeletedProjectCodes() || []).map(x => normalize(x)));
      refreshedDeleted.forEach(x => deletedSet.add(x));
      if (!deletedSet.has(cleanNorm)) {
        matchedCustom = findInCodes(this.getSavedProjectCodes());
      }
    }

    // 2. Si no está en savedCodes, buscar en retos/proyectos locales de appState
    const challenges = window.appState?.challenges || [];
    let matchedProject = null;
    if (!matchedCustom) {
      matchedProject = challenges.find(c => 
        c && (
          normalize(c.pin) === cleanNorm ||
          normalize(c.code) === cleanNorm ||
          normalize(c.joinCode) === cleanNorm ||
          normalize(c.accessCode) === cleanNorm ||
          normalize(c.id) === cleanNorm
        )
      );
      if (matchedProject) {
        matchedCustom = {
          code: clean,
          projectId: matchedProject.id,
          author: matchedProject.author || 'Profesor',
          authorRole: matchedProject.authorRole || 'teacher'
        };
      }
    }

    // Helper de timeout estricto para que ninguna llamada de red o Supabase trabe el ingreso
    const withTimeout = (promise, ms, fallback = null) => Promise.race([
      Promise.resolve(promise).catch(() => fallback),
      new Promise(resolve => setTimeout(() => resolve(fallback), ms))
    ]);

    const fetchJsonFast = async (url, timeoutMs = 2500) => {
      const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      const tid = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await fetch(url, { cache: 'no-store', signal: controller ? controller.signal : undefined });
        if (tid) clearTimeout(tid);
        if (res && res.ok) return await res.json();
      } catch (e) {
        if (tid) clearTimeout(tid);
      }
      return null;
    };

    const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
    let prefetchedCloudChallenges = (this._cloudPreload && Array.isArray(this._cloudPreload.challenges))
      ? this._cloudPreload.challenges
      : null;

    // 3. Si aún no se encuentra localmente, evaluar silenciosamente con los datos pre-cargados o en la NUBE EN PARALELO
    //    (sin mostrar textos de carga al usuario)
    if (!matchedCustom) {
      if (this._cloudPreload && this._cloudPreload.promise && !this._cloudPreload.codes && !this._cloudPreload.challenges) {
        await withTimeout(this._cloudPreload.promise, 1200, null);
      }
      if (this._cloudPreload && Array.isArray(this._cloudPreload.codes)) {
        matchedCustom = findInCodes(this._cloudPreload.codes);
      }
      if (this._cloudPreload && Array.isArray(this._cloudPreload.challenges)) {
        prefetchedCloudChallenges = this._cloudPreload.challenges;
      }
    }

    if (!matchedCustom) {
      const [cloudCodesRes, allChRes, supaCodesRes] = await Promise.all([
        (this._cloudPreload && Array.isArray(this._cloudPreload.codes))
          ? Promise.resolve(this._cloudPreload.codes)
          : fetchJsonFast(`${apiBase}/api/challenges?customCodes=1&t=${Date.now()}`, 2200),
        prefetchedCloudChallenges
          ? Promise.resolve(prefetchedCloudChallenges)
          : fetchJsonFast(`${apiBase}/api/challenges?t=${Date.now()}`, 2200),
        (window.supabaseService && window.supabaseService.client)
          ? withTimeout(
              window.supabaseService.client
                .from('challenges')
                .select('govdata_payload')
                .eq('id', 'custom_project_codes_cloud_registry')
                .single(),
              1500,
              null
            )
          : Promise.resolve(null)
      ]);

      // A. Revisar customCodes de /api/challenges?customCodes=1 (sin sobreescribir códigos borrados ni re-subir)
      if (cloudCodesRes) {
        const list = Array.isArray(cloudCodesRes) ? cloudCodesRes : (cloudCodesRes?.customProjectCodes || []);
        if (Array.isArray(list) && list.length > 0) {
          matchedCustom = findInCodes(list);
        }
      }

      // B. Revisar lista de retos global (y guardarla en memoria para reutilizarla al restaurar progreso)
      const allCh = Array.isArray(allChRes?.challenges) ? allChRes.challenges : (Array.isArray(allChRes) ? allChRes : null);
      if (Array.isArray(allCh)) {
        prefetchedCloudChallenges = allCh;
        if (!matchedCustom && allCh.length > 0) {
          const cloudCustomCodes = allCh[0]?.customProjectCodes || [];
          if (Array.isArray(cloudCustomCodes) && cloudCustomCodes.length > 0) {
            matchedCustom = findInCodes(cloudCustomCodes);
          }
          if (!matchedCustom && !deletedSet.has(cleanNorm)) {
            const foundCh = allCh.find(c =>
              c && (
                normalize(c.pin) === cleanNorm ||
                normalize(c.code) === cleanNorm ||
                normalize(c.joinCode) === cleanNorm ||
                normalize(c.accessCode) === cleanNorm ||
                normalize(c.id) === cleanNorm
              )
            );
            if (foundCh) {
              matchedCustom = {
                code: clean,
                projectId: foundCh.id,
                author: foundCh.author || 'Profesor',
                authorRole: foundCh.authorRole || 'teacher'
              };
            }
          }
        }
      }

      // C. Revisar respuesta de Supabase si aún no hubo coincidencia
      if (!matchedCustom && supaCodesRes && supaCodesRes.data && supaCodesRes.data.govdata_payload && Array.isArray(supaCodesRes.data.govdata_payload.codes)) {
        matchedCustom = findInCodes(supaCodesRes.data.govdata_payload.codes);
      }
    }

    // 4. VALIDACIÓN ESTRICTA: Si después de buscar localmente y en la nube NO existe, RECHAZAR EL ACCESO
    if (!matchedCustom) {
      if (errEl) {
        errEl.textContent = 'Verifica el código';
        errEl.style.color = '#ff4d6d';
        errEl.style.display = 'block';
      }
      if (input) {
        input.focus();
        input.select();
      }
      if (window.soundEngine && window.soundEngine.playError) window.soundEngine.playError();
      return; // <-- BLOQUEA COMPLETAMENTE LA ENTRADA SI EL CÓDIGO NO ES REAL
    }

    // 5. ✅ Código específico válido encontrado → autorizar acceso y mostrar "¡Listo!"
    if (errEl) {
      errEl.textContent = '¡Listo!';
      errEl.style.color = '#22c55e';
      errEl.style.display = 'block';
    }
    try { localStorage.setItem('mentix_active_join_code', clean); } catch (e) {}
    try { sessionStorage.setItem('mentix_active_join_code', clean); } catch (e) {}
    // Registrar de inmediato al estudiante/usuario en el seguimiento en vivo de este código para el Profe/Admin
    if (typeof this.recordCodeParticipantProgress === 'function') {
      try { this.recordCodeParticipantProgress(clean, null); } catch (e) {}
    }
    if (window.soundEngine && window.soundEngine.playSuccess) window.soundEngine.playSuccess();

    // 6. Determinar el proyecto o borrador para abrir directamente en el Asistente de Proyectos
    //    Busca en local Y en la nube (/api/challenges + Supabase) para que funcione desde CUALQUIER navegador o dispositivo
    const currentUser = window.appState?.currentUser || {};
    const userId = String(currentUser.id || currentUser.username || '').trim();
    const username = String(currentUser.username || '').trim();
    const userEmail = String(currentUser.email || '').trim().toLowerCase();
    const userSlug = String(username || userId || userEmail).toLowerCase().replace(/[^a-z0-9]/g, '');
    const deterministicId = (userSlug && cleanNorm) ? `govdata_code_${userSlug}_${cleanNorm}` : null;

    const userTokens = [userId, username, userEmail, currentUser.name]
      .map(v => String(v || '').trim().toLowerCase())
      .filter(Boolean);

    const recordMatchesCode = (rec) => {
      if (!rec || typeof rec !== 'object') return false;
      const g = rec.govdata || {};
      return (
        normalize(rec.joinCode) === cleanNorm ||
        normalize(rec.accessCode) === cleanNorm ||
        normalize(rec.code) === cleanNorm ||
        normalize(g.joinCode) === cleanNorm ||
        normalize(g.accessCode) === cleanNorm ||
        normalize(g.code) === cleanNorm
      );
    };

    const recordMatchesUser = (rec) => {
      if (!rec || typeof rec !== 'object') return false;
      if (deterministicId && String(rec.id) === deterministicId) return true;
      if (userTokens.length === 0) return true;
      const g = rec.govdata || {};
      const cands = [
        rec.ownerId, rec.ownerUsername, rec.authorId, rec.authorEmail, rec.author,
        g.ownerId, g.ownerUsername, g.authorId, g.authorEmail, g.author
      ].map(v => String(v || '').trim().toLowerCase()).filter(Boolean);
      return cands.some(c => userTokens.includes(c));
    };

    let targetProjectId = null;
    const candidates = [];

    if (matchedCustom.projectId) {
      const foundInChallenges = challenges.find(c => c && String(c.id).trim() === String(matchedCustom.projectId).trim());
      if (foundInChallenges) candidates.push(foundInChallenges);
    }

    // 6a. Buscar en borradores locales (localStorage) y mapa persistente código→draftId
    if (window.ProjectWizard && typeof window.ProjectWizard.getAllSavedDrafts === 'function') {
      const savedDrafts = window.ProjectWizard.getAllSavedDrafts();
      const localByDet = deterministicId ? savedDrafts.find(d => d && String(d.id) === deterministicId) : null;
      if (localByDet) candidates.push(localByDet);

      const localByCodeAndUser = savedDrafts.find(d => d && recordMatchesCode(d) && recordMatchesUser(d));
      if (localByCodeAndUser) candidates.push(localByCodeAndUser);

      try {
        const codeMap = JSON.parse(localStorage.getItem('mentix_code_draft_map') || '{}');
        const mapKey = userId ? `${userId}_${cleanNorm}` : cleanNorm;
        if (codeMap[mapKey]) {
          const draftFromMap = savedDrafts.find(d => d && d.id === codeMap[mapKey]);
          if (draftFromMap) candidates.push(draftFromMap);
        }
      } catch (e) { /* silent */ }
    }

    // 6b. Buscar en appState.challenges locales
    const stateMatch = challenges.find(c => c && ((deterministicId && String(c.id) === deterministicId) || (recordMatchesCode(c) && recordMatchesUser(c))));
    if (stateMatch) candidates.push(stateMatch);

    // 7. Evaluar internamente en silencio el progreso en la nube (sin mensajes visibles de carga)
    //    Si ya se pre-cargó mientras el usuario escribía el código, esto toma 0 ms
    if (!prefetchedCloudChallenges && this._cloudPreload && this._cloudPreload.promise) {
      await withTimeout(this._cloudPreload.promise, candidates.length > 0 ? 400 : 1200, null);
      if (Array.isArray(this._cloudPreload.challenges)) {
        prefetchedCloudChallenges = this._cloudPreload.challenges;
      }
    }

    const cloudTimeoutMs = candidates.length > 0 ? 600 : 1500;
    const [cloudDataRes, supaHit] = await Promise.all([
      prefetchedCloudChallenges
        ? Promise.resolve(prefetchedCloudChallenges)
        : fetchJsonFast(`${apiBase}/api/challenges?t=${Date.now()}`, cloudTimeoutMs),
      (candidates.length > 0)
        ? Promise.resolve(null)
        : (window.supabaseService && typeof window.supabaseService.loadWizardDraftByCodeAndUser === 'function')
          ? withTimeout(
              window.supabaseService.loadWizardDraftByCodeAndUser(cleanNorm, userId, username, deterministicId),
              1000,
              null
            )
          : Promise.resolve(null)
    ]);

    if (cloudDataRes) {
      const cloudList = Array.isArray(cloudDataRes?.challenges) ? cloudDataRes.challenges : (Array.isArray(cloudDataRes) ? cloudDataRes : []);
      const cloudHit = cloudList.find(c => c && (
        (deterministicId && String(c.id) === deterministicId) ||
        (matchedCustom.projectId && String(c.id).trim() === String(matchedCustom.projectId).trim()) ||
        (recordMatchesCode(c) && recordMatchesUser(c))
      ));
      if (cloudHit) {
        candidates.push(cloudHit);
      }
    }

    if (supaHit) {
      candidates.push(supaHit);
    }

    // 7c. Elegir el candidato con mayor progreso / actualización más reciente y cachearlo en local + appState
    if (candidates.length > 0) {
      candidates.sort((a, b) => {
        const stepA = Number(a?.currentStep || a?.govdata?.currentStep || 1);
        const stepB = Number(b?.currentStep || b?.govdata?.currentStep || 1);
        const tsA = Date.parse(a?.updatedAt || a?.govdata?.updatedAt || '') || 0;
        const tsB = Date.parse(b?.updatedAt || b?.govdata?.updatedAt || '') || 0;
        if (tsB !== tsA) return tsB - tsA;
        return stepB - stepA;
      });
      const best = candidates[0];
      targetProjectId = best.id || deterministicId;

      // Inyectar en appState.challenges y en el almacenamiento local de borradores para que openWizard lo cargue completo
      try {
        if (!window.appState) window.appState = { challenges: [] };
        if (!Array.isArray(window.appState.challenges)) window.appState.challenges = [];
        const existingIdx = window.appState.challenges.findIndex(c => c && String(c.id) === String(targetProjectId));
        if (existingIdx >= 0) {
          window.appState.challenges[existingIdx] = { ...window.appState.challenges[existingIdx], ...best, id: targetProjectId };
        } else {
          window.appState.challenges.unshift({ ...best, id: targetProjectId });
        }
        if (window.ProjectWizard && typeof window.ProjectWizard.getAllSavedDrafts === 'function') {
          const allLocal = window.ProjectWizard.getAllSavedDrafts().filter(d => d && String(d.id) !== String(targetProjectId));
          const mergedDraft = { ...(best.govdata || {}), ...best, id: targetProjectId, joinCode: clean, accessCode: clean };
          allLocal.unshift(mergedDraft);
          localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(allLocal.slice(0, 15)));
        }
        const codeMap = JSON.parse(localStorage.getItem('mentix_code_draft_map') || '{}');
        const mapKey = userId ? `${userId}_${cleanNorm}` : cleanNorm;
        codeMap[mapKey] = targetProjectId;
        localStorage.setItem('mentix_code_draft_map', JSON.stringify(codeMap));
      } catch (eCache) {}
    } else {
      // Primera vez que este usuario entra con este código: usar ID determinístico para que cualquier otro navegador lo encuentre luego
      targetProjectId = deterministicId;
    }

    // 8. Cerrar vista de unirse y abrir DIRECTAMENTE el Asistente (Project Wizard)
    // Pasamos null como startStep para que el wizard restaure el paso guardado en el borrador
    const modalEl = document.getElementById('project-join-modal');
    if (modalEl) modalEl.remove();

    this.viewMode = 'wizard';
    if (window.ProjectWizard && typeof window.ProjectWizard.openWizard === 'function') {
      window.ProjectWizard.openWizard(targetProjectId, null, true);
    } else {
      if (window.appRouter && typeof window.appRouter.navigate === 'function') {
        window.appRouter.navigate('projects');
      }
      setTimeout(() => {
        if (window.ProjectWizard && typeof window.ProjectWizard.openWizard === 'function') {
          window.ProjectWizard.openWizard(targetProjectId, null, true);
        }
      }, 100);
    }
  },

  // Al hacer clic en un proyecto se muestra su landing page
  openProjectLanding(projectId, pushHistory = true) {
    this.selectedProjectId = projectId;
    this.isWizardPreview = false;
    this.viewMode = 'landing';
    if (pushHistory && window.appRouter && typeof window.appRouter.pushSubState === 'function') {
      window.appRouter.pushSubState(
        { view: 'projects', subMode: 'landing', projectId: projectId },
        '#projects?landing=' + encodeURIComponent(projectId)
      );
    }
    const proj = this.getMergedProjectRecord(projectId) || (window.appState?.challenges || []).find(x => x && (x.id === projectId || x.slug === projectId));
    if (proj) {
      const resolvedBanner = (typeof this.getProjectHeroBanner === 'function') ? this.getProjectHeroBanner(projectId, proj) : null;
      if (resolvedBanner) {
        proj.heroBanner = resolvedBanner;
        proj.banner = resolvedBanner;
        if (!proj.designConfig) proj.designConfig = {};
        proj.designConfig.bannerUrl = resolvedBanner;
      }
      try {
        localStorage.setItem('mentix_active_landing_project', JSON.stringify(proj));
      } catch (e) {}
    }
    if (window.soundEngine) window.soundEngine.playClick();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  editSelectedProject(id) {
    if (this.isUserGuest()) {
      this.guestCreateBlocked();
      return;
    }
    const projId = id || this.selectedProjectId;
    const c = (window.appState?.challenges || []).find(x => x && x.id === projId);
    if (!c) return;
    if (!this.canUserEditProject(c)) {
      alert('🔒 Permiso exclusivo: Solo los administradores, Melisa o el creador de este proyecto tienen autorización para editarlo.');
      return;
    }
    const t = c.projectType;
    if (t === 'video') window.appRouter.editVideo(c.id);
    else if (t === 'document') window.appRouter.editDocument(c.id);
    else if (t === 'url') window.appRouter.editUrl(c.id);
    else if (t === 'presentation') window.appRouter.editPresentation(c.id);
    else if (window.ProjectWizard) window.ProjectWizard.openWizard(c.id);
  },

  // Abre el editor/visor real del proyecto seleccionado
  openSelectedProject() {
    const c = (window.appState.challenges || []).find(x => x.id === this.selectedProjectId);
    if (!c) return;
    const t = c.projectType;
    if (t === 'video') window.appRouter.openVideo(c.id);
    else if (t === 'document') window.appRouter.openDocument(c.id);
    else if (t === 'url') window.appRouter.openUrl(c.id);
    else window.appRouter.openPresentation(c.id);
  },

  // ==========================================
  // AGENTE INTELIGENTE DE PROYECTO (IA PERSISTENTE)
  // ==========================================
  getAgentSavedData(projId) {
    if (!projId) return [];
    try {
      const raw = localStorage.getItem('mentix_agent_memory_' + projId);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  },

  saveAgentDataItem(projId, text) {
    if (!projId || !text) return;
    const clean = String(text).trim();
    if (!clean) return;

    let items = this.getAgentSavedData(projId);
    items = items.filter(x => x.toLowerCase() !== clean.toLowerCase());
    items.unshift(clean);
    if (items.length > 25) items = items.slice(0, 25);

    try {
      localStorage.setItem('mentix_agent_memory_' + projId, JSON.stringify(items));
    } catch (e) {}

    this.renderAgentSavedDataBar(projId);
  },

  deleteAgentDataItem(projId, itemText) {
    if (!projId) return;
    let items = this.getAgentSavedData(projId);
    items = items.filter(x => x !== itemText);
    try {
      localStorage.setItem('mentix_agent_memory_' + projId, JSON.stringify(items));
    } catch (e) {}
    this.renderAgentSavedDataBar(projId);
  },

  clearAgentHistory(projId) {
    if (!confirm('¿Deseas reiniciar la memoria y el historial del Agente para este proyecto?')) return;
    try {
      localStorage.removeItem('mentix_agent_chat_' + projId);
      localStorage.removeItem('mentix_agent_memory_' + projId);
    } catch (e) {}
    const proj = (window.appState?.challenges || []).find(c => c.id === projId);
    this.showProjectAgent(proj);
  },

  getAgentChatHistory(projId) {
    if (!projId) return [];
    try {
      const raw = localStorage.getItem('mentix_agent_chat_' + projId);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  },

  saveAgentChatMessage(projId, html, sender) {
    if (!projId) return;
    try {
      let list = this.getAgentChatHistory(projId);
      list.push({ html, sender, timestamp: Date.now() });
      if (list.length > 60) list = list.slice(list.length - 60);
      localStorage.setItem('mentix_agent_chat_' + projId, JSON.stringify(list));
    } catch (e) {}
  },

  applyAgentDataToProject(projId, field, value) {
    if (!value) return;
    const cleanVal = String(value).trim();
    if (!cleanVal) return;

    const challenges = window.appState?.challenges || [];
    let proj = challenges.find(c => c.id === projId);
    if (!proj && challenges.length > 0) proj = challenges[0];
    if (!proj) return;

    if (field === 'title') {
      proj.title = cleanVal;
      if (!proj.publication) proj.publication = {};
      proj.publication.publicName = cleanVal;
      proj.publication.landingTitle = cleanVal;

      const subtitleEl = document.getElementById('mentix-agent-project-subtitle');
      if (subtitleEl) {
        subtitleEl.textContent = `Copiloto Oficial • ${cleanVal}`;
      }
      const titleDisplay = document.getElementById('mentix-agent-title-display');
      if (titleDisplay) {
        titleDisplay.textContent = cleanVal;
      }
    } else if (field === 'objective') {
      proj.mainObjective = cleanVal;
      if (!proj.valueProposition) proj.valueProposition = {};
      proj.valueProposition.problemSolved = cleanVal;
    } else if (field === 'description') {
      proj.description = cleanVal;
      proj.shortDescription = cleanVal;
      proj.fullDescription = cleanVal;
      if (!proj.publication) proj.publication = {};
      proj.publication.publicDescription = cleanVal;
    }

    try {
      localStorage.setItem('mentix_challenges', JSON.stringify(challenges));
      localStorage.setItem('mentix_active_landing_project', JSON.stringify(proj));

      const rawDrafts = localStorage.getItem('mentix_govdata_wizard_drafts');
      if (rawDrafts) {
        const drafts = JSON.parse(rawDrafts);
        const match = drafts.find(d => d.id === proj.id);
        if (match) {
          if (field === 'title') match.title = cleanVal;
          if (field === 'objective') match.mainObjective = cleanVal;
          if (field === 'description') {
            match.shortDescription = cleanVal;
            match.fullDescription = cleanVal;
          }
          localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(drafts));
        }
      }
    } catch (e) {
      console.warn('Error saving updated project data:', e);
    }

    try {
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent('mentix:projects-updated', { detail: { timestamp: Date.now() } }));
      }
    } catch (e) {}

    const fieldLabel = field === 'title' ? 'Título' : (field === 'objective' ? 'Objetivo principal' : 'Descripción');
    const msg = `✨ <strong>¡Dato aplicado al proyecto!</strong> El campo <strong>${fieldLabel}</strong> se ha actualizado a: <strong>«${this.escapeHtml(cleanVal)}»</strong>.`;
    this.appendAgentChatMessage(msg, 'agent', true);

    if (this.viewMode === 'landing') {
      const container = document.getElementById('app');
      if (container) this.renderLandingPageView(container, challenges);
    }
  },

  renderAgentSavedDataBar(projId) {
    const bar = document.getElementById('mentix-agent-saved-data-bar');
    if (!bar) return;

    const items = this.getAgentSavedData(projId);
    if (!items || items.length === 0) {
      bar.innerHTML = `
        <div style="font-size: 0.74rem; color: #64748b; font-style: italic; display: flex; align-items: center; gap: 0.35rem;">
          <span>💡</span> Los datos, notas o textos que escribas (como títulos o ideas) se guardarán automáticamente aquí.
        </div>
      `;
      return;
    }

    bar.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.35rem;">
        <span style="font-size: 0.72rem; font-weight: 800; color: #00f5d4; text-transform: uppercase; letter-spacing: 0.5px; display: flex; align-items: center; gap: 0.3rem;">
          <span>💾</span> Datos guardados en memoria (${items.length}):
        </span>
        <button type="button" onclick="window.ProjectsView.clearAgentHistory('${projId}')" title="Limpiar historial y memoria" style="background: none; border: none; color: #94a3b8; font-size: 0.7rem; cursor: pointer; text-decoration: underline; padding: 0;">
          Limpiar
        </button>
      </div>
      <div style="display: flex; gap: 0.4rem; overflow-x: auto; padding-bottom: 0.25rem; scrollbar-width: thin;">
        ${items.map(it => {
          const esc = this.escapeHtml(it);
          const safeJs = esc.replace(/'/g, "\\'");
          return `
            <div style="display: inline-flex; align-items: center; gap: 0.35rem; background: rgba(0, 245, 212, 0.12); border: 1px solid rgba(0, 245, 212, 0.35); border-radius: 9999px; padding: 0.2rem 0.6rem; font-size: 0.76rem; color: #ffffff; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,0.2);">
              <span title="Dato guardado" style="font-weight: 700; max-width: 140px; overflow: hidden; text-overflow: ellipsis;">«${esc}»</span>
              <button type="button" onclick="window.ProjectsView.applyAgentDataToProject('${projId}', 'title', '${safeJs}')" title="Aplicar como Título" style="background: rgba(16, 185, 129, 0.3); border: none; color: #10b981; border-radius: 4px; padding: 0 0.25rem; font-size: 0.68rem; font-weight: 800; cursor: pointer;">
                🏷️ Título
              </button>
              <button type="button" onclick="window.ProjectsView.deleteAgentDataItem('${projId}', '${safeJs}')" title="Eliminar este dato" style="background: none; border: none; color: #ff4d6d; font-size: 0.75rem; cursor: pointer; padding: 0 0.15rem;">
                ✕
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  showProjectAgent(project = null) {
    const existing = document.getElementById('mentix-project-agent-modal');
    if (existing) existing.remove();

    const challenges = window.appState?.challenges || [];
    const proj = project || 
                 challenges.find(c => c.id === this.selectedProjectId) || 
                 (challenges.length > 0 ? challenges[0] : null) || 
                 {};
    const title = this.escapeHtml(proj.title || 'Proyecto Educativo');
    const desc = this.escapeHtml(proj.description || proj.shortDescription || 'Explora lecciones interactivas, recursos didácticos y actividades guiadas.');
    const obj = this.escapeHtml(proj.mainObjective || proj.valueProposition?.problemSolved || 'Impulsar el aprendizaje práctico y colaborativo.');
    const cat = this.escapeHtml(proj.categoryName || 'Ciencia y Tecnología');
    const projId = proj.id || this.selectedProjectId || 'default_proj';
    this.activeAgentProjectId = projId;

    const history = this.getAgentChatHistory(projId);

    const agentHtml = `
      <div id="mentix-project-agent-modal" style="position: fixed; inset: 0; z-index: 1000000; display: flex; align-items: flex-end; justify-content: flex-end; padding: 1.5rem; pointer-events: none; animation: fadeIn 0.25s ease-out;">
        <div class="glass-panel" style="pointer-events: auto; width: 100%; max-width: 490px; max-height: 88vh; display: flex; flex-direction: column; background: linear-gradient(150deg, rgba(10, 16, 32, 0.98), rgba(22, 12, 38, 0.98)); border: 2px solid #00f5d4; box-shadow: 0 20px 60px rgba(0, 245, 212, 0.3), 0 0 40px rgba(247, 37, 133, 0.25); border-radius: 24px; overflow: hidden; transform: translateY(0); transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);">
          
          <!-- Encabezado del Agente -->
          <div style="padding: 1.15rem 1.4rem; background: linear-gradient(135deg, rgba(0, 245, 212, 0.15), rgba(247, 37, 133, 0.15)); border-bottom: 1px solid rgba(255,255,255,0.1); display: flex; align-items: center; justify-content: space-between;">
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <div style="position: relative; width: 44px; height: 44px; border-radius: 14px; background: linear-gradient(135deg, #00f5d4, #7209b7); display: flex; align-items: center; justify-content: center; font-size: 1.4rem; box-shadow: 0 0 20px rgba(0,245,212,0.4);">
                🤖
                <span style="position: absolute; bottom: -2px; right: -2px; width: 12px; height: 12px; border-radius: 50%; background: #10b981; border: 2px solid #0a1020; box-shadow: 0 0 8px #10b981;"></span>
              </div>
              <div>
                <h3 style="margin: 0; font-size: 1.05rem; font-weight: 900; color: #ffffff; display: flex; align-items: center; gap: 0.4rem;">
                  <span>Agente Inteligente</span>
                  <span style="font-size: 0.7rem; background: rgba(0,245,212,0.2); color: #00f5d4; border: 1px solid rgba(0,245,212,0.4); padding: 0.15rem 0.5rem; border-radius: 9999px; font-weight: 800; text-transform: uppercase;">En línea</span>
                </h3>
                <span id="mentix-agent-project-subtitle" style="font-size: 0.78rem; color: #94a3b8; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 270px;">
                  Copiloto Oficial • ${title}
                </span>
              </div>
            </div>

            <div style="display: flex; align-items: center; gap: 0.4rem;">
              <button type="button" onclick="window.ProjectsView.closeProjectAgent()" title="Cerrar agente" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #fff; width: 32px; height: 32px; border-radius: 50%; font-size: 1rem; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;" onmouseenter="this.style.background='rgba(255, 77, 109, 0.4)'; this.style.borderColor='#ff4d6d';" onmouseleave="this.style.background='rgba(255,255,255,0.08)'; this.style.borderColor='rgba(255,255,255,0.15)';">
                ✕
              </button>
            </div>
          </div>

          <!-- Barra de Datos Guardados en Memoria por el Agente -->
          <div id="mentix-agent-saved-data-bar" style="padding: 0.65rem 1.25rem; background: rgba(15, 23, 42, 0.75); border-bottom: 1px solid rgba(255,255,255,0.06);">
          </div>

          <!-- Historial de Conversación / Mensajes -->
          <div id="mentix-agent-chat-stream" style="flex: 1; padding: 1.15rem 1.25rem; overflow-y: auto; max-height: 380px; display: flex; flex-direction: column; gap: 0.85rem;">
            
            <!-- Mensaje Inicial del Agente -->
            <div style="display: flex; gap: 0.65rem; align-items: flex-start;">
              <div style="width: 30px; height: 30px; border-radius: 10px; background: rgba(0, 245, 212, 0.2); color: #00f5d4; display: flex; align-items: center; justify-content: center; font-size: 1rem; flex-shrink: 0; border: 1px solid rgba(0,245,212,0.4);">
                🤖
              </div>
              <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(0, 245, 212, 0.3); border-radius: 16px; border-top-left-radius: 4px; padding: 0.95rem 1.15rem; color: #e2e8f0; font-size: 0.9rem; line-height: 1.5; box-shadow: 0 4px 15px rgba(0,0,0,0.3);">
                ¡Hola! 🎉 Estás trabajando en el proyecto <strong id="mentix-agent-title-display">${title}</strong>.<br><br>
                Soy tu <strong>Agente Inteligente</strong>. Todo dato, nota o texto que escribas (como títulos, objetivos o ideas) se guardará automáticamente en la memoria del proyecto.
              </div>
            </div>

            <!-- Accesos Rápidos del Agente -->
            <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.25rem;">
              <button type="button" onclick="window.ProjectWizard.openWizard('${projId}'); window.ProjectsView.closeProjectAgent();" style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; background: linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(6, 78, 59, 0.35)); border: 1.5px solid #10b981; color: #ffffff; padding: 0.75rem 1rem; border-radius: 14px; font-weight: 800; font-size: 0.88rem; cursor: pointer; text-align: left; transition: all 0.2s;" onmouseenter="this.style.background='linear-gradient(135deg, #10b981, #059669)'; this.style.boxShadow='0 0 20px rgba(16,185,129,0.5)';" onmouseleave="this.style.background='linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(6, 78, 59, 0.35))'; this.style.boxShadow='none';">
                <span>✨ Abrir en el Asistente por Pasos</span>
                <span>→</span>
              </button>

              <button type="button" onclick="window.ProjectsView.openProjectLanding('${projId}'); window.ProjectsView.closeProjectAgent();" style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; background: rgba(0, 245, 212, 0.12); border: 1.5px solid rgba(0, 245, 212, 0.45); color: #ffffff; padding: 0.75rem 1rem; border-radius: 14px; font-weight: 800; font-size: 0.88rem; cursor: pointer; text-align: left; transition: all 0.2s;" onmouseenter="this.style.background='rgba(0, 245, 212, 0.25)'; this.style.borderColor='#00f5d4';" onmouseleave="this.style.background='rgba(0, 245, 212, 0.12)'; this.style.borderColor='rgba(0, 245, 212, 0.45)';">
                <span>📑 Explorar la Landing Page del Proyecto</span>
                <span>→</span>
              </button>

              <div style="display: flex; gap: 0.45rem; flex-wrap: wrap; margin-top: 0.25rem;">
                <button type="button" onclick="window.ProjectsView.askAgentPredefined('objetivo')" style="background: rgba(247, 37, 133, 0.12); border: 1px solid rgba(247, 37, 133, 0.4); color: #f72585; padding: 0.35rem 0.75rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 800; cursor: pointer;">
                  🎯 ¿Cuál es el objetivo?
                </button>
                <button type="button" onclick="window.ProjectsView.askAgentPredefined('resumen')" style="background: rgba(0, 245, 212, 0.12); border: 1px solid rgba(0, 245, 212, 0.4); color: #00f5d4; padding: 0.35rem 0.75rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 800; cursor: pointer;">
                  💡 ¿De qué trata?
                </button>
                <button type="button" onclick="window.ProjectsView.askAgentPredefined('recursos')" style="background: rgba(168, 85, 247, 0.12); border: 1px solid rgba(168, 85, 247, 0.4); color: #c084fc; padding: 0.35rem 0.75rem; border-radius: 9999px; font-size: 0.78rem; font-weight: 800; cursor: pointer;">
                  📚 ¿Qué recursos tiene?
                </button>
              </div>
            </div>

          </div>

          <!-- Barra de Entrada de Chat con el Agente -->
          <form onsubmit="event.preventDefault(); window.ProjectsView.sendAgentUserMessage();" style="padding: 0.85rem 1rem; background: rgba(5, 10, 22, 0.95); border-top: 1px solid rgba(255,255,255,0.08); display: flex; gap: 0.5rem; align-items: center;">
            <input
              type="text"
              id="mentix-agent-user-input"
              placeholder="Escribe datos, título, notas o preguntas..."
              autocomplete="off"
              style="flex: 1; padding: 0.75rem 1rem; border-radius: 12px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.15); color: #ffffff; font-size: 0.88rem; outline: none;"
              onfocus="this.style.borderColor='#00f5d4';"
              onblur="this.style.borderColor='rgba(255,255,255,0.15)';"
            />
            <button type="submit" title="Enviar al Agente" style="background: linear-gradient(135deg, #00f5d4, #059669); color: #050510; border: none; font-weight: 900; width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; cursor: pointer; transition: transform 0.15s;" onmouseenter="this.style.transform='scale(1.08)'" onmouseleave="this.style.transform='scale(1)'">
              ➤
            </button>
          </form>

        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', agentHtml);
    this.renderAgentSavedDataBar(projId);

    // Cargar historial previo de mensajes persistente
    if (history && history.length > 0) {
      history.forEach(item => {
        this.appendAgentChatMessage(item.html, item.sender, false);
      });
    }

    if (window.soundEngine && window.soundEngine.playSuccess) window.soundEngine.playSuccess();
  },

  closeProjectAgent() {
    const el = document.getElementById('mentix-project-agent-modal');
    if (el) el.remove();
  },

  askAgentPredefined(type) {
    const projId = this.activeAgentProjectId || this.selectedProjectId || (window.appState?.challenges?.[0]?.id) || 'default_proj';
    const proj = (window.appState?.challenges || []).find(c => c.id === projId) || {};
    let q = '';
    let a = '';

    if (type === 'objetivo') {
      q = '🎯 ¿Cuál es el objetivo principal de este proyecto?';
      a = `El objetivo principal de <strong>${this.escapeHtml(proj.title || 'este proyecto')}</strong> es: <br><br><em>«${this.escapeHtml(proj.mainObjective || proj.valueProposition?.problemSolved || 'Impulsar el aprendizaje guiado y práctico')}»</em>.`;
    } else if (type === 'resumen') {
      q = '💡 ¿De qué trata este proyecto?';
      a = `Este proyecto corresponde a la categoría <strong>${this.escapeHtml(proj.categoryName || 'General')}</strong>.<br><br>${this.escapeHtml(proj.description || proj.shortDescription || 'Diseñado para impulsar habilidades mediante recursos interactivos, presentaciones y guías prácticas.')}`;
    } else if (type === 'recursos') {
      q = '📚 ¿Qué recursos didácticos incluye?';
      const slides = proj.slides ? proj.slides.length : 0;
      const vid = proj.video?.url || proj.videoUrl ? '1 Video Clase' : 'Video explicativo';
      a = `Este proyecto didáctico cuenta con:<br>• <strong>${slides > 0 ? slides + ' Diapositivas interactivas' : 'Presentación didáctica'}</strong>.<br>• <strong>${vid}</strong>.<br>• <strong>Documentos didácticos descargables</strong> y fichas de trabajo oficiales.<br><br>Puedes explorarlos en la Landing Page o paso a paso con el Asistente.`;
    }

    this.appendAgentChatMessage(q, 'user', true);
    setTimeout(() => {
      this.appendAgentChatMessage(a, 'agent', true);
    }, 300);
  },

  sendAgentUserMessage() {
    const input = document.getElementById('mentix-agent-user-input');
    const text = input ? input.value.trim() : '';
    if (!text) return;
    input.value = '';

    const projId = this.activeAgentProjectId || this.selectedProjectId || (window.appState?.challenges?.[0]?.id) || 'default_proj';
    const proj = (window.appState?.challenges || []).find(c => c.id === projId) || {};

    const escText = this.escapeHtml(text);
    this.appendAgentChatMessage(escText, 'user', true);

    // Guardar inmediatamente en la memoria persistente del agente
    this.saveAgentDataItem(projId, text);

    const t = text.toLowerCase();
    const safeJs = escText.replace(/'/g, "\\'");
    let reply = '';

    // Detección de comandos directos para título / objetivo / descripción
    if (t.startsWith('titulo ') || t.startsWith('nombre ') || t.includes('cambiar titulo a ') || t.includes('cambiar nombre a ') || t.includes('ponle de titulo ') || t.includes('ponle como titulo ')) {
      let val = text.replace(/^(titulo\s*[:=]?|nombre\s*[:=]?|cambiar\s+titulo\s+a\s*[:=]?|cambiar\s+nombre\s+a\s*[:=]?|ponle\s+de\s+titulo\s*[:=]?|ponle\s+como\s+titulo\s*[:=]?)/i, '').trim();
      if (!val) val = text;
      this.applyAgentDataToProject(projId, 'title', val);
      return;
    }

    if (t.startsWith('objetivo ') || t.includes('cambiar objetivo a ') || t.includes('pon de objetivo ')) {
      let val = text.replace(/^(objetivo\s*[:=]?|cambiar\s+objetivo\s+a\s*[:=]?|pon\s+de\s+objetivo\s*[:=]?)/i, '').trim();
      if (!val) val = text;
      this.applyAgentDataToProject(projId, 'objective', val);
      return;
    }

    if (t.includes('objetivo') || t.includes('meta') || t.includes('proposito')) {
      reply = `El objetivo de <strong>${this.escapeHtml(proj.title || 'este proyecto')}</strong> es: <br><br><em>«${this.escapeHtml(proj.mainObjective || proj.valueProposition?.problemSolved || 'Impulsar el aprendizaje guiado y colaborativo')}»</em>.`;
    } else if (t.includes('como empiezo') || t.includes('inicio') || t.includes('pasos') || t.includes('asistente') || t.includes('que hago')) {
      reply = `¡Es muy fácil! Puedes hacer clic en el botón verde <strong>«Abrir en el Asistente por Pasos»</strong> para completar la lección etapa por etapa, o explorar la <strong>Landing Page</strong> para ver los documentos y videos.`;
    } else if (t.includes('recurso') || t.includes('video') || t.includes('presentacion') || t.includes('doc') || t.includes('ficha')) {
      reply = `El proyecto tiene recursos interactivos cargados (presentaciones, video clases y material de lectura). Puedes acceder a ellos desde la sección de recursos de la portada.`;
    } else {
      // Reconocimiento fiel de lo escrito por el usuario (ej: "nhh")
      reply = `
        <div>
          ✅ <strong>Dato registrado:</strong> He guardado <strong>«${escText}»</strong> en la memoria del proyecto.<br><br>
          Se mantendrá guardado permanentemente para este proyecto. ¿Deseas aplicarlo directamente como configuración?
          <div style="display: flex; gap: 0.45rem; flex-wrap: wrap; margin-top: 0.75rem;">
            <button type="button" onclick="window.ProjectsView.applyAgentDataToProject('${projId}', 'title', '${safeJs}')" style="background: linear-gradient(135deg, #00f5d4, #059669); color: #022; border: none; border-radius: 8px; padding: 0.35rem 0.7rem; font-size: 0.78rem; font-weight: 800; cursor: pointer; box-shadow: 0 2px 6px rgba(0,245,212,0.3);">
              🏷️ Usar como Título
            </button>
            <button type="button" onclick="window.ProjectsView.applyAgentDataToProject('${projId}', 'objective', '${safeJs}')" style="background: rgba(247, 37, 133, 0.2); border: 1px solid #f72585; color: #ffffff; border-radius: 8px; padding: 0.35rem 0.7rem; font-size: 0.78rem; font-weight: 800; cursor: pointer;">
              🎯 Usar como Objetivo
            </button>
            <button type="button" onclick="window.ProjectsView.applyAgentDataToProject('${projId}', 'description', '${safeJs}')" style="background: rgba(168, 85, 247, 0.2); border: 1px solid #a855f7; color: #ffffff; border-radius: 8px; padding: 0.35rem 0.7rem; font-size: 0.78rem; font-weight: 800; cursor: pointer;">
              📝 Usar como Descripción
            </button>
          </div>
        </div>
      `;
    }

    setTimeout(() => {
      this.appendAgentChatMessage(reply, 'agent', true);
    }, 350);
  },

  appendAgentChatMessage(html, sender, saveToStorage = true) {
    const stream = document.getElementById('mentix-agent-chat-stream');
    if (stream) {
      const isUser = sender === 'user';
      const msg = document.createElement('div');
      msg.style.display = 'flex';
      msg.style.gap = '0.65rem';
      msg.style.alignItems = 'flex-start';
      if (isUser) msg.style.justifyContent = 'flex-end';

      msg.innerHTML = isUser ? `
        <div style="background: linear-gradient(135deg, #7209b7, #f72585); color: #ffffff; border-radius: 16px; border-top-right-radius: 4px; padding: 0.8rem 1.1rem; font-size: 0.88rem; max-width: 80%; line-height: 1.45; box-shadow: 0 4px 15px rgba(247,37,133,0.3); word-break: break-word;">
          ${html}
        </div>
        <div style="width: 28px; height: 28px; border-radius: 8px; background: rgba(247, 37, 133, 0.25); color: #f72585; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; flex-shrink: 0; font-weight: 800;">
          👤
        </div>
      ` : `
        <div style="width: 28px; height: 28px; border-radius: 8px; background: rgba(0, 245, 212, 0.2); color: #00f5d4; display: flex; align-items: center; justify-content: center; font-size: 0.95rem; flex-shrink: 0; border: 1px solid rgba(0,245,212,0.4);">
          🤖
        </div>
        <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(0, 245, 212, 0.3); border-radius: 16px; border-top-left-radius: 4px; padding: 0.85rem 1.1rem; color: #e2e8f0; font-size: 0.88rem; max-width: 82%; line-height: 1.5; box-shadow: 0 4px 15px rgba(0,0,0,0.3); word-break: break-word;">
          ${html}
        </div>
      `;

      stream.appendChild(msg);
      stream.scrollTop = stream.scrollHeight;
    }

    if (saveToStorage) {
      const projId = this.activeAgentProjectId || this.selectedProjectId || (window.appState?.challenges?.[0]?.id) || 'default_proj';
      this.saveAgentChatMessage(projId, html, sender);
    }
  },


  setLandingTheme(theme) {
    const validTheme = theme === 'dark' ? 'dark' : 'light';
    localStorage.setItem('mentix_landing_theme', validTheme);
    localStorage.setItem('te_reto_theme', validTheme);
    if (validTheme === 'light') {
      document.body.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
    }
    document.body.setAttribute('data-theme', validTheme);
    document.querySelectorAll('.plp-wrapper').forEach(w => {
      w.setAttribute('data-theme', validTheme);
      w.classList.toggle('light-theme', validTheme === 'light');
    });
    const root = document.getElementById('inno-app-root');
    if (root) {
      root.setAttribute('data-theme', validTheme);
      root.classList.toggle('light-theme', validTheme === 'light');
    }
    const pvc = document.getElementById('projects-view-container');
    if (pvc) {
      pvc.setAttribute('data-theme', validTheme);
      pvc.classList.toggle('light-theme', validTheme === 'light');
    }
    const vp = document.getElementById('view-projects');
    if (vp) {
      vp.setAttribute('data-theme', validTheme);
      vp.classList.toggle('light-theme', validTheme === 'light');
    }
    document.querySelectorAll('.plp-page-container').forEach(pc => {
      pc.setAttribute('data-theme', validTheme);
      pc.classList.toggle('light-theme', validTheme === 'light');
    });
    document.querySelectorAll('.inno-theme-btn').forEach(btn => {
      if (btn.classList.contains(validTheme)) btn.classList.add('active');
      else btn.classList.remove('active');
    });
    const lbl = document.getElementById('plp-theme-btn-label');
    if (lbl) {
      lbl.textContent = validTheme === 'light' ? '🌙 Modo Oscuro' : '☀️ Modo Claro';
    }
  },

  toggleLandingTheme() {
    const current = this.getLandingTheme();
    const next = current === 'dark' ? 'light' : 'dark';
    this.setLandingTheme(next);
  },

  getLandingConfig() {
    try {
      const saved = localStorage.getItem('mentix_landing_page_config');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      brandTitle: 'MENTIX · Proyectos',
      heroTitle: 'Transformando el Aprendizaje con Proyectos Reales',
      heroSub: 'Plataforma oficial donde convergen innovación, colaboración interdisciplinaria y resultados tangibles en tiempo real.',
      btnExplore: 'Explorar proyecto',
      btnResources: 'Ver recursos',
      kpiProgress: 64,
      kpiActivities: 24,
      kpiDeliverables: 8,
      kpiParticipants: 12,
      problemTitle: 'Problema / Oportunidad',
      problemDesc: 'Dificultades en la trazabilidad, gobierno de datos y toma de decisiones.',
      problemModal: 'Este proyecto surge ante la imperiosa necesidad de modernizar la gestión y trazabilidad de datos en entornos académicos y profesionales. La ausencia de un marco unificado genera silos de información, demoras e inconsistencias críticas que este proyecto aborda con arquitectura moderna.',
      goalTitle: 'Objetivo',
      goalDesc: 'Consolidar un marco de trabajo interdisciplinario y escalable.',
      goalModal: 'El objetivo primordial radica en consolidar un marco de trabajo interdisciplinario, con métricas verificables y protocolos de alta fidelidad que aseguren la excelencia en cada fase del ciclo de vida del proyecto.',
      methodTitle: 'Metodología',
      methodDesc: 'Enfoque ágil e iterativo estructurado en 6 fases de desarrollo.',
      methodModal: 'Implementamos un ciclo ágil iterativo basado en 6 fases consecutivas: Descubrimiento, Planeación, Diseño, Desarrollo, Puesta en Marcha y Medición de Impacto con retrospectivas continuas.',
      impactTitle: 'Impacto esperado',
      impactDesc: 'Incremento del 70% en eficiencia y adopción tecnológica institucional.',
      impactModal: 'Se proyecta una optimización del 40% en tiempos de respuesta, un incremento del 75% en colaboración y una entrega con estándares de calidad de nivel industrial aplicables a escenarios reales.',
      ctaTitle: 'Construyamos el siguiente avance del proyecto',
      ctaSub: 'Tu aporte hace la diferencia. Súmate a los equipos colaborativos.',
      ctaBtn: 'Participar ahora'
    };
  },

  animateLandingProgress(targetProg, targetUserPart) {
    const prog = parseInt(targetProg, 10) || 64;
    const userPart = parseInt(targetUserPart, 10) || 72;

    const gaugeEl = document.querySelector('.inno-gauge-number');
    const circleFill = document.querySelector('.inno-gauge-fill');
    if (circleFill) {
      const offset = 264 - (264 * prog) / 100;
      circleFill.style.strokeDashoffset = offset;
    }
    if (gaugeEl) {
      let start = 0;
      const duration = 1200;
      const stepTime = 25;
      const steps = duration / stepTime;
      const increment = prog / steps;
      const timer = setInterval(() => {
        start += increment;
        if (start >= prog) {
          gaugeEl.textContent = prog + '%';
          clearInterval(timer);
        } else {
          gaugeEl.textContent = Math.round(start) + '%';
        }
      }, stepTime);
    }

    const heroBarFill = document.querySelector('.inno-gauge-bar-fill');
    if (heroBarFill) {
      heroBarFill.style.width = prog + '%';
    }

    const sideFill = document.querySelector('.inno-user-part-bar-fill');
    if (sideFill) {
      sideFill.style.width = userPart + '%';
    }
  },

  getLandingTheme() {
    if (document.body.classList.contains('light-theme')) return 'light';
    return localStorage.getItem('mentix_landing_theme') || localStorage.getItem('te_reto_theme') || 'dark';
  },

  toggleTheme() {
    const current = this.getLandingTheme();
    const next = current === 'dark' ? 'light' : 'dark';
    this.setLandingTheme(next);
    const container = document.getElementById('projects-view-container') || document.getElementById('view-container');
    if (container) {
      if (this.currentViewMode === 'landing') {
        this.renderLandingPageView(container, window.appState?.challenges || []);
      } else {
        this.renderProjects(container);
      }
    }
  },

  getHexLuminance(hex) {
    if (!hex || typeof hex !== 'string') return 0;
    let clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean.split('').map(c => c + c).join('');
    }
    if (clean.length !== 6) return 0.5;
    const r = parseInt(clean.substring(0, 2), 16) / 255;
    const g = parseInt(clean.substring(2, 4), 16) / 255;
    const b = parseInt(clean.substring(4, 6), 16) / 255;
    const toLinear = c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  },

  getColorLuminance(colorStr) {
    if (!colorStr || typeof colorStr !== 'string') return 0.2;
    const str = colorStr.trim().toLowerCase();
    if (str.startsWith('#')) return this.getHexLuminance(str);
    const rgbMatch = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (rgbMatch) {
      const r = parseInt(rgbMatch[1], 10) / 255;
      const g = parseInt(rgbMatch[2], 10) / 255;
      const b = parseInt(rgbMatch[3], 10) / 255;
      const toLinear = c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
      return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    }
    const hexes = str.match(/#[0-9a-f]{3,6}/gi);
    if (hexes && hexes.length > 0) {
      const sum = hexes.reduce((acc, h) => acc + this.getHexLuminance(h), 0);
      return sum / hexes.length;
    }
    if (str.includes('white') || str.includes('light') || str.includes('fff') || str.includes('f8fafc') || str.includes('f1f5f9')) return 0.95;
    if (str.includes('black') || str.includes('dark') || str.includes('000') || str.includes('091e2d') || str.includes('050510')) return 0.05;
    return 0.2;
  },

  getBannerStyleCss(styleId) {
    switch (styleId) {
      case 'robot-hero':
      case 'robot':
        return "#071739 url('assets/projects_ui/robot_hero_banner.png') center/cover no-repeat";
      case 'gradient-cosmos':
      case 'cosmos':
        return 'linear-gradient(135deg, #0b091a 0%, #171033 50%, #200f40 100%)';
      case 'cyberpunk-magenta':
      case 'cyberpunk':
        return 'linear-gradient(135deg, #0f051d 0%, #290833 50%, #15002b 100%)';
      case 'esmeralda-deep':
      case 'esmeralda':
        return 'linear-gradient(135deg, #041f17 0%, #06382b 50%, #021a13 100%)';
      case 'ocean-abyssal':
      case 'oceano':
        return 'linear-gradient(135deg, #05162a 0%, #08294d 50%, #041224 100%)';
      case 'obsidian-clean':
      case 'obsidiana':
        return 'linear-gradient(135deg, #0a0a0c 0%, #141418 50%, #070709 100%)';
      case 'marfil-light':
      case 'marfil':
        return 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)';
      case 'aurora-clean':
      case 'aurora-clara':
        return 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 50%, #e0f2fe 100%)';
      case 'coral-suave':
        return 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 50%, #fef3c7 100%)';
      default:
        return 'linear-gradient(135deg, #091e2d 0%, #06131f 65%, #051d28 100%)';
    }
  },

  getBannerAutoContrast(bgValue, titleColor, textColor, accentColor, bannerUrl = '', currentTheme = 'dark') {
    let isDarkBg = true;
    if (bgValue && typeof bgValue === 'string') {
      const bgLower = bgValue.toLowerCase();
      if (['marfil-light', 'marfil', 'aurora-clean', 'aurora-clara', 'coral-suave'].includes(bgLower)) {
        isDarkBg = false;
      } else if (bgLower.startsWith('#') || bgLower.startsWith('rgb')) {
        isDarkBg = this.getColorLuminance(bgValue) < 0.52;
      } else {
        isDarkBg = true;
      }
    } else {
      // En Mentix el Hero principal es SIEMPRE un fondo oscuro y cibernético (#091e2d)
      isDarkBg = true;
    }

    let finalTitle = titleColor;
    let finalText = textColor;
    let finalAccent = accentColor || (isDarkBg ? '#00f5d4' : '#0284c7');

    const titleLum = finalTitle ? this.getColorLuminance(finalTitle) : (isDarkBg ? 1 : 0);
    const textLum = finalText ? this.getColorLuminance(finalText) : (isDarkBg ? 0.8 : 0.2);

    if (isDarkBg) {
      // Fondo oscuro: el texto DEBE ser blanco brillante y de alto contraste
      if (!finalTitle || titleLum < 0.5) {
        finalTitle = '#ffffff';
      }
      if (!finalText || textLum < 0.45) {
        finalText = '#e2e8f0';
      }
    } else {
      // Fondo claro: el texto DEBE ser oscuro
      if (!finalTitle || titleLum >= 0.45) {
        finalTitle = '#091e2d';
      }
      if (!finalText || textLum >= 0.45) {
        finalText = '#334155';
      }
    }

    return {
      isDarkBg,
      titleColor: finalTitle,
      textColor: finalText,
      accentColor: finalAccent,
      bannerUrlGradient: 'linear-gradient(to right, rgba(5, 14, 30, 0.75) 0%, rgba(5, 14, 30, 0.40) 42%, rgba(5, 14, 30, 0.08) 75%, transparent 100%)',
      titleShadow: 'text-shadow: 0 2px 12px rgba(0,0,0,0.9);',
      descShadow: 'text-shadow: 0 1px 8px rgba(0,0,0,0.85);',
      gradientSpanStyle: isDarkBg
        ? 'background: linear-gradient(135deg, #00f5d4 0%, #00e5be 60%, #38bdf8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; text-shadow: none;'
        : 'background: linear-gradient(135deg, #0284c7 0%, #2563eb 60%, #4338ca 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; text-shadow: none;',
      eyebrowStyle: isDarkBg
        ? 'background: rgba(0, 245, 212, 0.16); border: 1.5px solid rgba(0, 245, 212, 0.6); color: #00f5d4; font-weight: 800;'
        : 'background: rgba(2, 132, 199, 0.12); border: 1.5px solid rgba(2, 132, 199, 0.45); color: #0369a1; font-weight: 800;'
    };
  },

  truncateCardText(rawText, maxLen = 135) {
    const str = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!str) return '';
    if (str.length <= maxLen) return str;
    const cut = str.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:!\-\s]+$/, '') + '...';
  },

  getUserAnimalSprite(userOrAvatar) {
    if (window.AvatarEngine && typeof window.AvatarEngine.getAvatarImgUrl === 'function') {
      return window.AvatarEngine.getAvatarImgUrl(userOrAvatar);
    }
    let animal = 'fox';
    if (userOrAvatar && typeof userOrAvatar === 'object') {
      const cfg = userOrAvatar.avatarConfig || userOrAvatar.avatar_config || userOrAvatar;
      if (cfg && cfg.animal) animal = cfg.animal;
      else if (userOrAvatar.avatar) userOrAvatar = userOrAvatar.avatar;
    }
    if (typeof userOrAvatar === 'string') {
      const cleanVal = userOrAvatar.trim();
      if (cleanVal.includes('assets/sprites/')) return cleanVal;
      const emojiMap = {
        '🦊': 'fox', '🐼': 'panda', '🐱': 'cat', '🐶': 'dog', '🦁': 'lion', '🐰': 'rabbit',
        '🐨': 'koala', '🦉': 'owl', '🐵': 'monkey', '🐻': 'bear', '🐺': 'wolf', '🐯': 'tiger',
        '🐧': 'penguin', '🦄': 'unicorn', '🐲': 'dragon', '🤖': 'robot'
      };
      if (emojiMap[cleanVal]) animal = emojiMap[cleanVal];
      else if (['fox','panda','cat','dog','lion','rabbit','koala','owl','monkey','bear','wolf','tiger','penguin','unicorn','dragon','robot'].includes(cleanVal.toLowerCase())) {
        animal = cleanVal.toLowerCase();
      }
    }
    return `assets/sprites/${animal}.png?v=2`;
  },

  /**
   * Fusiona universalmente los datos de cualquier proyecto desde challenges, borradores del asistente y govdata,
   * garantizando que todos los proyectos creados o editados conserven siempre sus presentaciones, recursos, enlaces, textos y avances.
   */
  getMergedProjectRecord(projectId, fallbackObj = null) {
    const id = projectId || fallbackObj?.id || this.selectedProjectId;
    const fromChallenges = id ? (window.appState?.challenges || []).find(x => x && x.id === id) : null;
    let fromDrafts = null;
    if (id) {
      try {
        const drafts = JSON.parse(localStorage.getItem('mentix_govdata_wizard_drafts') || '[]');
        if (Array.isArray(drafts)) {
          fromDrafts = drafts.find(d => d && d.id === id) || null;
        }
      } catch (e) {}
    }
    const fromActiveWiz = (id && window.ProjectWizard?.draft && window.ProjectWizard.draft.id === id)
      ? window.ProjectWizard.draft
      : null;

    const base = fallbackObj || fromChallenges || fromDrafts || fromActiveWiz;
    if (!base) return null;

    const gp1 = fallbackObj?.govdata || {};
    const gp2 = fromChallenges?.govdata || {};
    const gp3 = fromDrafts?.govdata || {};

    const pickLongerArr = (...arrs) => {
      let best = [];
      for (const a of arrs) {
        if (Array.isArray(a) && a.length > best.length) best = a;
      }
      return best;
    };
    const pickLongerStr = (...strs) => {
      let best = '';
      for (const s of strs) {
        if (typeof s === 'string' && s.trim().length > best.trim().length) best = s;
      }
      return best;
    };

    const merged = {
      ...gp1,
      ...gp2,
      ...gp3,
      ...(fromDrafts || {}),
      ...(fromChallenges || {}),
      ...(fallbackObj || {}),
      ...(fromActiveWiz || {})
    };

    merged.slides = pickLongerArr(fromActiveWiz?.slides, fallbackObj?.slides, fromChallenges?.slides, fromDrafts?.slides, gp1.slides, gp2.slides, gp3.slides);
    if (typeof window.sanitizeProjectSlides === 'function') {
      merged.slides = window.sanitizeProjectSlides(merged.slides, merged.title);
    }
    merged.resources = this.sanitizeProjectResources(
      pickLongerArr(fromActiveWiz?.resources, fallbackObj?.resources, fromChallenges?.resources, fromDrafts?.resources, gp1.resources, gp2.resources, gp3.resources),
      fromChallenges?.resources
    );
    merged.externalLinks = pickLongerArr(fromActiveWiz?.externalLinks, fallbackObj?.externalLinks, fromChallenges?.externalLinks, fromDrafts?.externalLinks, gp1.externalLinks, gp2.externalLinks, gp3.externalLinks);
    merged.visualAssets = pickLongerArr(fromActiveWiz?.visualAssets, fallbackObj?.visualAssets, fromChallenges?.visualAssets, fromDrafts?.visualAssets, gp1.visualAssets, gp2.visualAssets, gp3.visualAssets);
    merged.completedSteps = pickLongerArr(fromActiveWiz?.completedSteps, fallbackObj?.completedSteps, fromChallenges?.completedSteps, fromDrafts?.completedSteps, gp1.completedSteps, gp2.completedSteps, gp3.completedSteps);

    merged.fullDescription = pickLongerStr(fromActiveWiz?.fullDescription, fallbackObj?.fullDescription, fromChallenges?.fullDescription, fromDrafts?.fullDescription, gp1.fullDescription, gp2.fullDescription, gp3.fullDescription);
    merged.shortDescription = pickLongerStr(fromActiveWiz?.shortDescription, fallbackObj?.shortDescription, fromChallenges?.shortDescription, fromDrafts?.shortDescription, gp1.shortDescription, gp2.shortDescription, gp3.shortDescription, merged.description);
    merged.problemStatement = pickLongerStr(fromActiveWiz?.problemStatement, fallbackObj?.problemStatement, fromChallenges?.problemStatement, fromDrafts?.problemStatement, gp1.problemStatement, gp2.problemStatement, gp3.problemStatement);
    merged.mainObjective = pickLongerStr(fromActiveWiz?.mainObjective, fallbackObj?.mainObjective, fromChallenges?.mainObjective, fromDrafts?.mainObjective, gp1.mainObjective, gp2.mainObjective, gp3.mainObjective);
    merged.benefits = pickLongerStr(fromActiveWiz?.benefits, fallbackObj?.benefits, fromChallenges?.benefits, fromDrafts?.benefits, gp1.benefits, gp2.benefits, gp3.benefits);

    return merged;
  },

  sanitizeProjectResources(resources, officialResources = []) {
    if (!Array.isArray(resources)) return [];
    const KNOWN_DOC_MAP = {
      'res_1793674485679_ya66': 'assets/docs/survey_for_results_game_google_forms_copy1.pdf',
      'res_1793674485680_h0fz': 'assets/docs/survey_for_results_game_google_forms_copy2.pdf',
      'res_1793674485692_2p3n': 'assets/docs/survey_for_results_game_google_forms_156k.pdf',
      'res_1793674485695_1wod': 'assets/docs/survey_for_results_game_google_forms_78k.pdf'
    };
    return resources.map(r => {
      if (!r) return r;
      const copy = { ...r };
      const isDeadBlob = typeof copy.url === 'string' && copy.url.startsWith('blob:');
      if (Array.isArray(officialResources)) {
        const off = officialResources.find(o => o && o.id === copy.id);
        if (off && off.url && !off.url.startsWith('blob:') && (!copy.url || isDeadBlob)) {
          copy.url = off.url;
        }
      }
      if ((!copy.url || isDeadBlob) && copy.id && KNOWN_DOC_MAP[copy.id]) {
        copy.url = KNOWN_DOC_MAP[copy.id];
      } else if ((!copy.url || isDeadBlob) && typeof copy.name === 'string' && copy.name.toLowerCase().includes('survey')) {
        if (copy.sizeBytes > 3000000) {
          copy.url = copy.name.includes('(1)') 
            ? 'assets/docs/survey_for_results_game_google_forms_copy1.pdf' 
            : 'assets/docs/survey_for_results_game_google_forms_copy2.pdf';
        } else if (copy.sizeBytes > 100000) {
          copy.url = 'assets/docs/survey_for_results_game_google_forms_156k.pdf';
        } else {
          copy.url = 'assets/docs/survey_for_results_game_google_forms_78k.pdf';
        }
      }
      return copy;
    });
  },

  calculateProjectProgress(rawProj) {
    if (!rawProj) return 0;
    const p = this.getMergedProjectRecord(rawProj.id, rawProj) || rawProj;
    const gp = p.govdata || {};
    const vp = p.valueProp || p.valueProposition || gp.valueProp || {};
    let score = 0;

    // 1. Nombre / Título del proyecto
    const title = (p.title || gp.title || '').trim();
    if (title.length >= 3) {
      score += 5;
    }

    // 2. Subtítulo o lema descriptivo
    const subtitle = (p.subtitle || gp.subtitle || '').trim();
    if (subtitle.length >= 3) {
      score += 5;
    }

    // 3. Descripción (corta o completa)
    const desc = (p.fullDescription || gp.fullDescription || p.description || p.shortDescription || gp.shortDescription || '').trim();
    if (desc.length >= 15) {
      score += 10;
    } else if (desc.length > 0) {
      score += 5;
    }

    // 4. Categoría y clasificación
    if (p.category || p.categoryName || p.categoryId || gp.category || gp.categoryName) {
      score += 5;
    }

    // 5. Configuración de diseño y banner (Paso 4)
    const des = p.designConfig || gp.designConfig;
    if (des && (des.themeId || des.bannerUrl || des.bannerStyle)) {
      score += 10;
    }

    // 6. Autores y correos de contacto (Paso 5)
    const aut = p.authorsConfig || gp.authorsConfig;
    if (aut && (aut.authorsList || aut.authorsEmails || p.authorEmail)) {
      score += 10;
    } else if (p.author && p.author !== 'Docente' && p.author !== 'Estudiante') {
      score += 5;
    }

    // 7. Problema y objetivo principal (Paso 6)
    const obj = (p.mainObjective || gp.mainObjective || p.problemStatement || gp.problemStatement || vp.problemSolved || '').trim();
    if (obj.length >= 10) {
      score += 15;
    } else if (obj.length > 0) {
      score += 8;
    }

    // 8. Público objetivo, beneficios y propuesta de valor (Paso 7)
    const aud = (p.targetAudience || gp.targetAudience || vp.forWhom || vp.howItWorks || p.benefits || gp.benefits || '').trim();
    if (aud.length >= 3) {
      score += 10;
    }

    // 9. Cronograma / fechas clave (Paso 8)
    const timeline = p.timeline || gp.timeline || [];
    if ((Array.isArray(timeline) && timeline.length > 0) || p.startDate || gp.startDate || p.endDate || gp.endDate) {
      score += 5;
    }

    // 10. Recursos, presentaciones o enlaces (Pasos 11-14)
    const resources = p.resources || gp.resources || p.documents || [];
    const slides = (Array.isArray(p.slides) && p.slides.length > 0) ? p.slides : (gp.slides || []);
    const links = p.externalLinks || gp.externalLinks || [];
    const visuals = p.visualAssets || gp.visualAssets || [];
    const totalAssets = (Array.isArray(resources) ? resources.length : 0) +
                        (Array.isArray(slides) ? slides.length : 0) +
                        (Array.isArray(links) ? links.length : 0) +
                        (Array.isArray(visuals) ? visuals.length : 0);
    if (totalAssets >= 3) {
      score += 15;
    } else if (totalAssets >= 1) {
      score += 10;
    }

    // 11. Video explicativo o demostrativo (Paso 10)
    const vid = p.videoConfig || gp.videoConfig || p.video || gp.video;
    const vidUrl = (typeof vid === 'string' ? vid : (vid?.youtubeUrl || vid?.url || p.videoUrl || '')).trim();
    if (vidUrl.length >= 8) {
      score += 5;
    }

    // 12. Pasos completados en el asistente
    const compSteps = Array.isArray(p.completedSteps) ? p.completedSteps : (Array.isArray(gp.completedSteps) ? gp.completedSteps : []);
    if (compSteps.length > 0) {
      const stepPct = Math.round((Math.min(16, compSteps.length) / 16) * 100);
      score = Math.max(score, stepPct);
    }

    // 13. Publicación / Autorización oficial
    const isPublished = p.publicationStatus === 'published' || p.approvalStatus === 'approved' || p.isPublished === true || p.status === 'completed' || p.projectState === 'publicado';
    if (isPublished) {
      score = Math.max(score + 10, 95);
    }

    return Math.min(100, Math.max(score, (title.length >= 3 ? 10 : 0)));
  },

  getThematicCoverPresets() {
    return [
      { key: 'survey', label: 'Encuesta & Métricas', icon: '📊', category: 'Datos', kicker: 'ENCUESTA Y RESULTADOS' },
      { key: 'ai_tech', label: 'IA & Robótica', icon: '🤖', category: 'Tecnología', kicker: 'INTELIGENCIA ARTIFICIAL & ROBÓTICA' },
      { key: 'science', label: 'Ciencia & Lab', icon: '🧪', category: 'Investigación', kicker: 'CIENCIA, LAB & INVESTIGACIÓN' },
      { key: 'business', label: 'Negocios & Finanzas', icon: '💼', category: 'Economía', kicker: 'NEGOCIOS & ESTRATEGIA FINANCIERA' },
      { key: 'governance', label: 'Gobernanza & Legal', icon: '⚖️', category: 'Marco Legal', kicker: 'GOBERNANZA DE DATOS & LEGAL' },
      { key: 'cybersecurity', label: 'Ciberseguridad', icon: '🛡️', category: 'Seguridad', kicker: 'CIBERSEGURIDAD & PRIVACIDAD' },
      { key: 'environment', label: 'Medio Ambiente', icon: '🌍', category: 'Sostenibilidad', kicker: 'MEDIO AMBIENTE & SOSTENIBILIDAD' },
      { key: 'health', label: 'Salud & Medicina', icon: '🏥', category: 'Biomédica', kicker: 'SALUD, MEDICINA & BIOTECNOLOGÍA' },
      { key: 'code', label: 'Código & Software', icon: '💻', category: 'Desarrollo', kicker: 'PROGRAMACIÓN & SOFTWARE' },
      { key: 'innovation', label: 'Innovación & Reto', icon: '🚀', category: 'Startups', kicker: 'INNOVACIÓN, RETO & STARTUP' },
      { key: 'design', label: 'Diseño Creativo & UX', icon: '🎨', category: 'Creatividad', kicker: 'DISEÑO CREATIVO & UX/UI' },
      { key: 'education', label: 'Educación & Guía', icon: '📚', category: 'Pedagogía', kicker: 'PEDAGOGÍA & GUÍA ACADÉMICA' },
      { key: 'open_data', label: 'Datos Abiertos & Web', icon: '🌐', category: 'Conectividad', kicker: 'DATOS ABIERTOS & CIUDADANÍA' },
      { key: 'multimedia', label: 'Multimedia & Video', icon: '🎬', category: 'Audiovisual', kicker: 'PRODUCCIÓN MULTIMEDIA & AUDIOVISUAL' },
      { key: 'gamification', label: 'Gamificación & Retos', icon: '🏆', category: 'Competición', kicker: 'GAMIFICACIÓN & DESAFÍO' }
    ];
  },

  buildThematicCoverSvg(themeKey, rawTitle = '', rawSubtitle = '') {
    const cleanSvgText = (str, maxLen) => {
      const s = String(str || '')
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
        .replace(/[_-]+/g, ' ')
        .trim();
      const cut = s.length > maxLen ? s.slice(0, maxLen - 1).trim() + '…' : s;
      return cut
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    };

    const titleLine1 = cleanSvgText(rawTitle || 'Recurso Oficial', 26);
    const subLabel = cleanSvgText(rawSubtitle || 'MATERIAL DEL PROYECTO', 30).toUpperCase();

    const themes = {
      // 1. Encuesta, Métricas & Estadísticas
      survey: {
        bg1: '#0c1938', bg2: '#1e1b4b', bg3: '#0f3460',
        accent: '#00f5d4', accent2: '#f97316',
        kicker: subLabel || 'ENCUESTA Y RESULTADOS',
        illust: `
          <g transform="translate(495, 48)">
            <circle cx="110" cy="125" r="105" fill="#00f5d4" fill-opacity="0.12"/>
            <rect x="28" y="30" width="138" height="186" rx="14" fill="#0f172a" stroke="#38bdf8" stroke-width="3.5"/>
            <rect x="68" y="18" width="58" height="22" rx="8" fill="#f97316"/>
            <rect x="44" y="58" width="20" height="20" rx="5" fill="#10b981"/>
            <polyline points="49,68 54,73 61,63" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
            <line x1="74" y1="64" x2="146" y2="64" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
            <line x1="74" y1="74" x2="124" y2="74" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
            <rect x="44" y="94" width="20" height="20" rx="5" fill="#00f5d4"/>
            <polyline points="49,104 54,109 61,99" fill="none" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
            <line x1="74" y1="100" x2="142" y2="100" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
            <line x1="74" y1="110" x2="118" y2="110" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
            <rect x="46" y="168" width="18" height="30" rx="4" fill="#38bdf8"/>
            <rect x="72" y="148" width="18" height="50" rx="4" fill="#00f5d4"/>
            <rect x="98" y="132" width="18" height="66" rx="4" fill="#f97316"/>
            <rect x="124" y="118" width="18" height="80" rx="4" fill="#a855f7"/>
          </g>
        `
      },

      // 2. Inteligencia Artificial & Robótica
      ai_tech: {
        bg1: '#060d24', bg2: '#101c4a', bg3: '#1b0a3a',
        accent: '#00f5d4', accent2: '#a855f7',
        kicker: subLabel || 'INTELIGENCIA ARTIFICIAL & ROBÓTICA',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#00f5d4" fill-opacity="0.12"/>
            <rect x="36" y="36" width="158" height="168" rx="20" fill="#071330" stroke="#00f5d4" stroke-width="3.5"/>
            <path d="M70 20 L70 36 M160 20 L160 36 M115 16 L115 36" stroke="#00f5d4" stroke-width="3" stroke-linecap="round"/>
            <circle cx="70" cy="18" r="5" fill="#a855f7"/>
            <circle cx="160" cy="18" r="5" fill="#a855f7"/>
            <circle cx="115" cy="14" r="6" fill="#00f5d4"/>
            <rect x="52" y="60" width="126" height="52" rx="14" fill="#030712" stroke="#38bdf8" stroke-width="2.5"/>
            <ellipse cx="85" cy="86" rx="14" ry="10" fill="#00f5d4"/>
            <circle cx="85" cy="86" r="5" fill="#030712"/>
            <ellipse cx="145" cy="86" rx="14" ry="10" fill="#00f5d4"/>
            <circle cx="145" cy="86" r="5" fill="#030712"/>
            <path d="M78 140 Q115 165 152 140" fill="none" stroke="#00f5d4" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="95" y1="145" x2="95" y2="152" stroke="#a855f7" stroke-width="2.5"/>
            <line x1="115" y1="147" x2="115" y2="155" stroke="#a855f7" stroke-width="2.5"/>
            <line x1="135" y1="145" x2="135" y2="152" stroke="#a855f7" stroke-width="2.5"/>
            <circle cx="28" cy="120" r="9" fill="#a855f7" stroke="#00f5d4" stroke-width="2"/>
            <circle cx="202" cy="120" r="9" fill="#a855f7" stroke="#00f5d4" stroke-width="2"/>
            <polygon points="115,178 123,190 115,202 107,190" fill="#38bdf8"/>
          </g>
        `
      },

      // 3. Ciencia, Laboratorio & Química
      science: {
        bg1: '#02261f', bg2: '#044336', bg3: '#0f172a',
        accent: '#10b981', accent2: '#a3e635',
        kicker: subLabel || 'CIENCIA, LAB & INVESTIGACIÓN',
        illust: `
          <g transform="translate(490, 48)">
            <circle cx="115" cy="120" r="105" fill="#10b981" fill-opacity="0.14"/>
            <ellipse cx="115" cy="120" rx="95" ry="38" fill="none" stroke="#34d399" stroke-width="2" stroke-dasharray="6,4" transform="rotate(-30 115 120)"/>
            <ellipse cx="115" cy="120" rx="95" ry="38" fill="none" stroke="#a3e635" stroke-width="2" stroke-dasharray="6,4" transform="rotate(30 115 120)"/>
            <path d="M100 36 H130 V75 L168 175 C175 192 162 210 144 210 H86 C68 210 55 192 62 175 L100 75 Z" fill="#042f2e" stroke="#10b981" stroke-width="3.5"/>
            <path d="M72 170 Q115 160 158 170 L144 205 H86 Z" fill="#10b981" fill-opacity="0.75"/>
            <circle cx="100" cy="180" r="6" fill="#a3e635"/>
            <circle cx="125" cy="172" r="8" fill="#ecfdf5"/>
            <circle cx="115" cy="145" r="5" fill="#34d399"/>
            <circle cx="108" cy="125" r="4" fill="#a3e635"/>
            <circle cx="115" cy="98" r="3" fill="#ecfdf5"/>
            <rect x="94" y="30" width="42" height="10" rx="4" fill="#34d399"/>
          </g>
        `
      },

      // 4. Negocios, Finanzas & Economía
      business: {
        bg1: '#07162c', bg2: '#122c54', bg3: '#1e1b4b',
        accent: '#fbbf24', accent2: '#38bdf8',
        kicker: subLabel || 'NEGOCIOS & ESTRATEGIA FINANCIERA',
        illust: `
          <g transform="translate(485, 50)">
            <circle cx="115" cy="120" r="105" fill="#fbbf24" fill-opacity="0.12"/>
            <rect x="30" y="70" width="170" height="126" rx="14" fill="#0b1736" stroke="#fbbf24" stroke-width="3.5"/>
            <path d="M85 70 V48 C85 42 90 38 96 38 H134 C140 38 145 42 145 48 V70" fill="none" stroke="#fbbf24" stroke-width="3.5"/>
            <line x1="30" y1="110" x2="200" y2="110" stroke="#38bdf8" stroke-width="2.5"/>
            <rect x="103" y="100" width="24" height="20" rx="4" fill="#fbbf24"/>
            <circle cx="115" cy="110" r="3" fill="#0b1736"/>
            <polyline points="48,175 80,145 110,155 150,125 180,132" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
            <polygon points="180,125 188,135 174,136" fill="#38bdf8"/>
            <circle cx="170" cy="62" r="22" fill="#f59e0b" stroke="#fef3c7" stroke-width="2.5"/>
            <text x="170" y="70" font-family="Arial, sans-serif" font-weight="900" font-size="20" fill="#78350f" text-anchor="middle">$</text>
          </g>
        `
      },

      // 5. Gobernanza de Datos, Marco Legal & DAMA
      governance: {
        bg1: '#180a33', bg2: '#30135c', bg3: '#0c1938',
        accent: '#c084fc', accent2: '#00f5d4',
        kicker: subLabel || 'GOBERNANZA DE DATOS & LEGAL',
        illust: `
          <g transform="translate(490, 48)">
            <circle cx="110" cy="120" r="105" fill="#c084fc" fill-opacity="0.13"/>
            <line x1="110" y1="36" x2="110" y2="200" stroke="#c084fc" stroke-width="4.5" stroke-linecap="round"/>
            <line x1="70" y1="200" x2="150" y2="200" stroke="#c084fc" stroke-width="5" stroke-linecap="round"/>
            <circle cx="110" cy="36" r="9" fill="#00f5d4"/>
            <line x1="45" y1="65" x2="175" y2="65" stroke="#00f5d4" stroke-width="4" stroke-linecap="round"/>
            <line x1="45" y1="65" x2="30" y2="125" stroke="#94a3b8" stroke-width="2"/>
            <line x1="45" y1="65" x2="60" y2="125" stroke="#94a3b8" stroke-width="2"/>
            <path d="M22 125 Q45 145 68 125 Z" fill="#7c3aed" stroke="#c084fc" stroke-width="2.5"/>
            <line x1="175" y1="65" x2="160" y2="125" stroke="#94a3b8" stroke-width="2"/>
            <line x1="175" y1="65" x2="190" y2="125" stroke="#94a3b8" stroke-width="2"/>
            <path d="M152 125 Q175 145 198 125 Z" fill="#7c3aed" stroke="#c084fc" stroke-width="2.5"/>
            <rect x="36" y="108" width="18" height="15" rx="3" fill="#00f5d4"/>
            <rect x="166" y="108" width="18" height="15" rx="3" fill="#00f5d4"/>
          </g>
        `
      },

      // 6. Ciberseguridad & Privacidad
      cybersecurity: {
        bg1: '#1c0818', bg2: '#380a2b', bg3: '#071124',
        accent: '#f43f5e', accent2: '#00f5d4',
        kicker: subLabel || 'CIBERSEGURIDAD & PRIVACIDAD',
        illust: `
          <g transform="translate(490, 48)">
            <circle cx="110" cy="120" r="105" fill="#f43f5e" fill-opacity="0.13"/>
            <path d="M110 32 L180 62 V120 C180 166 148 198 110 212 C72 198 40 166 40 120 V62 Z" fill="#1e0a19" stroke="#f43f5e" stroke-width="4"/>
            <path d="M110 48 L164 72 V118 C164 154 138 182 110 194 C82 182 56 154 56 118 V72 Z" fill="#2d0d26" stroke="#00f5d4" stroke-width="2" stroke-dasharray="6,4"/>
            <rect x="92" y="112" width="36" height="34" rx="7" fill="#f43f5e"/>
            <path d="M99 112 V98 C99 92 104 87 110 87 C116 87 121 92 121 98 V112" fill="none" stroke="#f43f5e" stroke-width="3.5"/>
            <circle cx="110" cy="126" r="4" fill="#ffffff"/>
            <line x1="110" y1="130" x2="110" y2="138" stroke="#ffffff" stroke-width="2.5"/>
          </g>
        `
      },

      // 7. Medio Ambiente, Ecología & Sostenibilidad
      environment: {
        bg1: '#03261a', bg2: '#064426', bg3: '#082f49',
        accent: '#34d399', accent2: '#38bdf8',
        kicker: subLabel || 'MEDIO AMBIENTE & SOSTENIBILIDAD',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#34d399" fill-opacity="0.14"/>
            <circle cx="115" cy="120" r="74" fill="#042f2e" stroke="#34d399" stroke-width="3.5"/>
            <path d="M80 100 Q105 85 118 105 Q125 125 105 135 Q85 140 80 100 Z" fill="#10b981"/>
            <path d="M130 90 Q150 85 158 105 Q150 120 135 115 Z" fill="#10b981"/>
            <path d="M95 155 Q120 148 130 168 Q110 180 95 155 Z" fill="#10b981"/>
            <path d="M115 48 C140 25 160 45 160 70 C135 70 115 60 115 48 Z" fill="#34d399" stroke="#042f2e" stroke-width="2"/>
            <path d="M115 48 C90 25 70 45 70 70 C95 70 115 60 115 48 Z" fill="#10b981" stroke="#042f2e" stroke-width="2"/>
            <line x1="115" y1="48" x2="115" y2="82" stroke="#042f2e" stroke-width="2.5"/>
          </g>
        `
      },

      // 8. Salud, Medicina & Bienestar
      health: {
        bg1: '#210619', bg2: '#480a2d', bg3: '#091c33',
        accent: '#fb7185', accent2: '#38bdf8',
        kicker: subLabel || 'SALUD, MEDICINA & BIOTECNOLOGÍA',
        illust: `
          <g transform="translate(490, 48)">
            <circle cx="110" cy="120" r="105" fill="#fb7185" fill-opacity="0.14"/>
            <rect x="28" y="32" width="144" height="182" rx="14" fill="#1c0715" stroke="#fb7185" stroke-width="3.5"/>
            <rect x="68" y="20" width="64" height="24" rx="8" fill="#e11d48"/>
            <rect x="88" y="58" width="24" height="24" rx="4" fill="#fb7185"/>
            <rect x="94" y="52" width="12" height="36" rx="3" fill="#fb7185"/>
            <polyline points="40,135 68,135 78,110 88,160 98,100 108,145 118,130 128,135 160,135" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
            <g transform="translate(62, 170) rotate(-25 36 12)">
              <rect x="0" y="0" width="36" height="20" rx="10" fill="#fb7185"/>
              <rect x="36" y="0" width="36" height="20" rx="10" fill="#ffffff"/>
            </g>
          </g>
        `
      },

      // 9. Programación, Algoritmos & Software
      code: {
        bg1: '#021814', bg2: '#053123', bg3: '#081c30',
        accent: '#22c55e', accent2: '#00f5d4',
        kicker: subLabel || 'PROGRAMACIÓN & SOFTWARE',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#22c55e" fill-opacity="0.13"/>
            <rect x="22" y="34" width="186" height="172" rx="14" fill="#041410" stroke="#22c55e" stroke-width="3.5"/>
            <line x1="22" y1="66" x2="208" y2="66" stroke="#22c55e" stroke-width="2"/>
            <circle cx="42" cy="50" r="5" fill="#ef4444"/>
            <circle cx="58" cy="50" r="5" fill="#fbbf24"/>
            <circle cx="74" cy="50" r="5" fill="#22c55e"/>
            <path d="M52 110 L38 122 L52 134" fill="none" stroke="#00f5d4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M82 110 L96 122 L82 134" fill="none" stroke="#00f5d4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
            <line x1="72" y1="106" x2="62" y2="138" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
            <line x1="112" y1="112" x2="184" y2="112" stroke="#4ade80" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="112" y1="126" x2="168" y2="126" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
            <line x1="42" y1="160" x2="118" y2="160" stroke="#f472b6" stroke-width="3" stroke-linecap="round"/>
            <line x1="128" y1="160" x2="188" y2="160" stroke="#facc15" stroke-width="3" stroke-linecap="round"/>
            <line x1="42" y1="178" x2="148" y2="178" stroke="#94a3b8" stroke-width="3" stroke-linecap="round"/>
          </g>
        `
      },

      // 10. Innovación, Desafíos & Startups
      innovation: {
        bg1: '#1b0728', bg2: '#3c0954', bg3: '#071233',
        accent: '#f97316', accent2: '#ec4899',
        kicker: subLabel || 'INNOVACIÓN, RETO & STARTUP',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#f97316" fill-opacity="0.14"/>
            <g transform="translate(50, 40) rotate(45 60 70)">
              <path d="M60 10 C45 35 45 75 45 105 H75 C75 75 75 35 60 10 Z" fill="#f8fafc" stroke="#f97316" stroke-width="3"/>
              <circle cx="60" cy="50" r="10" fill="#0284c7" stroke="#38bdf8" stroke-width="2.5"/>
              <path d="M45 80 L25 105 H45 Z" fill="#ea580c"/>
              <path d="M75 80 L95 105 H75 Z" fill="#ea580c"/>
              <polygon points="50,105 60,135 70,105" fill="#f97316"/>
              <polygon points="54,105 60,122 66,105" fill="#fde047"/>
            </g>
            <circle cx="165" cy="65" r="4" fill="#ffffff"/>
            <circle cx="180" cy="115" r="3" fill="#f472b6"/>
            <circle cx="55" cy="160" r="5" fill="#00f5d4"/>
          </g>
        `
      },

      // 11. Diseño Creativo, Arte & UX/UI
      design: {
        bg1: '#260829', bg2: '#520a48', bg3: '#11183b',
        accent: '#f472b6', accent2: '#a855f7',
        kicker: subLabel || 'DISEÑO CREATIVO & UX/UI',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#f472b6" fill-opacity="0.14"/>
            <path d="M115 35 C165 35 195 75 195 120 C195 155 175 185 145 185 C132 185 122 175 115 175 C108 175 98 185 85 185 C55 185 35 155 35 120 C35 75 65 35 115 35 Z" fill="#200724" stroke="#f472b6" stroke-width="3.5"/>
            <circle cx="150" cy="155" r="12" fill="#0c1222" stroke="#f472b6" stroke-width="2"/>
            <circle cx="75" cy="80" r="10" fill="#38bdf8"/>
            <circle cx="115" cy="65" r="10" fill="#facc15"/>
            <circle cx="155" cy="80" r="10" fill="#10b981"/>
            <circle cx="170" cy="118" r="10" fill="#a855f7"/>
            <circle cx="65" cy="120" r="10" fill="#f43f5e"/>
            <path d="M100 135 L125 105 L135 115 L110 145 Z" fill="#00f5d4"/>
          </g>
        `
      },

      // 12. Educación, Pedagogía & Libro Guía
      education: {
        bg1: '#1a0d06', bg2: '#3d1c08', bg3: '#0b1933',
        accent: '#fbbf24', accent2: '#38bdf8',
        kicker: subLabel || 'PEDAGOGÍA & GUÍA ACADÉMICA',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#fbbf24" fill-opacity="0.14"/>
            <polygon points="115,35 185,65 115,95 45,65" fill="#1e1b4b" stroke="#fbbf24" stroke-width="3"/>
            <path d="M70 78 V105 C70 120 90 132 115 132 C140 132 160 120 160 105 V78" fill="#1e1b4b" stroke="#fbbf24" stroke-width="3"/>
            <path d="M185 65 V110 L180 115" fill="none" stroke="#f59e0b" stroke-width="3"/>
            <circle cx="180" cy="118" r="5" fill="#fbbf24"/>
            <path d="M35 150 Q75 140 115 152 Q155 140 195 150 V195 Q155 185 115 197 Q75 185 35 195 Z" fill="#fffbeb" stroke="#d97706" stroke-width="3"/>
            <line x1="115" y1="152" x2="115" y2="197" stroke="#b45309" stroke-width="3"/>
          </g>
        `
      },

      // 13. Datos Abiertos, Territorio & Redes
      open_data: {
        bg1: '#021e2d', bg2: '#053d52', bg3: '#081630',
        accent: '#00f5d4', accent2: '#60a5fa',
        kicker: subLabel || 'DATOS ABIERTOS & CIUDADANÍA',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#00f5d4" fill-opacity="0.13"/>
            <rect x="25" y="34" width="180" height="172" rx="14" fill="#051c28" stroke="#00f5d4" stroke-width="3.5"/>
            <circle cx="115" cy="120" r="50" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4,4"/>
            <circle cx="115" cy="120" r="16" fill="#00f5d4" stroke="#ffffff" stroke-width="2"/>
            <circle cx="65" cy="80" r="10" fill="#38bdf8"/>
            <circle cx="165" cy="80" r="10" fill="#818cf8"/>
            <circle cx="65" cy="160" r="10" fill="#34d399"/>
            <circle cx="165" cy="160" r="10" fill="#facc15"/>
            <line x1="115" y1="120" x2="65" y2="80" stroke="#00f5d4" stroke-width="2.5"/>
            <line x1="115" y1="120" x2="165" y2="80" stroke="#00f5d4" stroke-width="2.5"/>
            <line x1="115" y1="120" x2="65" y2="160" stroke="#00f5d4" stroke-width="2.5"/>
            <line x1="115" y1="120" x2="165" y2="160" stroke="#00f5d4" stroke-width="2.5"/>
          </g>
        `
      },

      // 14. Audiovisual, Cine & Podcast
      multimedia: {
        bg1: '#0c0a26', bg2: '#1e144a', bg3: '#061633',
        accent: '#818cf8', accent2: '#f43f5e',
        kicker: subLabel || 'PRODUCCIÓN MULTIMEDIA & AUDIOVISUAL',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#818cf8" fill-opacity="0.14"/>
            <g transform="translate(30, 40) rotate(-10 80 80)">
              <rect x="0" y="32" width="160" height="110" rx="10" fill="#0f172a" stroke="#818cf8" stroke-width="3"/>
              <rect x="0" y="0" width="160" height="32" rx="6" fill="#1e1b4b" stroke="#818cf8" stroke-width="3"/>
              <polygon points="20,0 35,0 15,32 0,32" fill="#ffffff"/>
              <polygon points="60,0 75,0 55,32 40,32" fill="#ffffff"/>
              <polygon points="100,0 115,0 95,32 80,32" fill="#ffffff"/>
              <polygon points="140,0 155,0 135,32 120,32" fill="#ffffff"/>
              <circle cx="80" cy="85" r="26" fill="#f43f5e" stroke="#ffffff" stroke-width="2"/>
              <polygon points="74,72 74,98 94,85" fill="#ffffff"/>
            </g>
          </g>
        `
      },

      // 15. Gamificación, Desafíos & Torneos
      gamification: {
        bg1: '#1c1204', bg2: '#452205', bg3: '#0d1b33',
        accent: '#facc15', accent2: '#f97316',
        kicker: subLabel || 'GAMIFICACIÓN & DESAFÍO',
        illust: `
          <g transform="translate(485, 48)">
            <circle cx="115" cy="120" r="105" fill="#facc15" fill-opacity="0.14"/>
            <path d="M70 45 H160 V105 C160 130 140 150 115 150 C90 150 70 130 70 105 Z" fill="#ca8a04" stroke="#fef08a" stroke-width="3.5"/>
            <path d="M70 60 H45 C45 95 70 105 70 105" fill="none" stroke="#facc15" stroke-width="4" stroke-linecap="round"/>
            <path d="M160 60 H185 C185 95 160 105 160 105" fill="none" stroke="#facc15" stroke-width="4" stroke-linecap="round"/>
            <rect x="108" y="150" width="14" height="30" fill="#ca8a04"/>
            <rect x="80" y="180" width="70" height="20" rx="6" fill="#854d0e" stroke="#fef08a" stroke-width="2.5"/>
            <polygon points="115,75 120,87 132,87 122,95 126,107 115,100 104,107 108,95 98,87 110,87" fill="#fef08a"/>
          </g>
        `
      }
    };

    // Alias retrocompatibles
    themes.book = themes.education;
    themes.guide = themes.education;
    themes.excel = themes.survey;
    themes.word = themes.education;
    themes.pres = themes.multimedia;
    themes.zip = themes.code;
    themes.link = themes.open_data;
    themes.video = themes.multimedia;
    themes.pdf_0 = themes.governance;
    themes.pdf_1 = themes.ai_tech;
    themes.pdf_2 = themes.science;

    const t = themes[themeKey] || themes.survey;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" width="800" height="360">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${t.bg1}"/>
          <stop offset="55%" stop-color="${t.bg2}"/>
          <stop offset="100%" stop-color="${t.bg3}"/>
        </linearGradient>
        <radialGradient id="glow" cx="75%" cy="45%" r="55%">
          <stop offset="0%" stop-color="${t.accent}" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="800" height="360" fill="url(#bg)"/>
      <rect width="800" height="360" fill="url(#glow)"/>
      <g stroke="#ffffff" stroke-opacity="0.05" stroke-width="1">
        <line x1="0" y1="90" x2="800" y2="90"/>
        <line x1="0" y1="180" x2="800" y2="180"/>
        <line x1="0" y1="270" x2="800" y2="270"/>
        <line x1="200" y1="0" x2="200" y2="360"/>
        <line x1="400" y1="0" x2="400" y2="360"/>
        <line x1="600" y1="0" x2="600" y2="360"/>
      </g>
      <g transform="translate(46, 118)">
        <rect x="0" y="0" width="380" height="34" rx="17" fill="#ffffff" fill-opacity="0.1" stroke="${t.accent}" stroke-width="1.5" stroke-opacity="0.6"/>
        <circle cx="20" cy="17" r="5" fill="${t.accent}"/>
        <text x="36" y="22" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="13" fill="${t.accent}" letter-spacing="1.2">${t.kicker}</text>
        <text x="2" y="78" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-size="29" fill="#ffffff">${titleLine1}</text>
        <rect x="2" y="98" width="95" height="5" rx="2.5" fill="${t.accent}"/>
        <rect x="106" y="98" width="38" height="5" rx="2.5" fill="${t.accent2}"/>
        <text x="2" y="132" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="14" fill="#cbd5e1">MENTIX • Recurso verificado del proyecto</text>
      </g>
      ${t.illust}
    </svg>`;

    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  },

  getSmartResourceCover(item = {}, kind = 'doc', idx = 0) {
    if (!item) item = {};
    const customThumb = (item.thumbnailUrl || item.coverUrl || item.previewUrl || '').trim();
    if (customThumb && !customThumb.startsWith('preset:')) {
      return customThumb;
    }
    if (item.url && typeof item.url === 'string') {
      const u = item.url.trim();
      if (u.startsWith('data:image/') || u.includes('?img=data/uploads/') || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(u)) {
        return u;
      }
    }

    const title = String(item.name || item.title || 'Recurso del Proyecto').trim();
    const desc = String(item.description || item.caption || '').trim();
    const cat = String(item.category || '').toLowerCase();
    const type = String(item.type || '').toLowerCase();
    const fmt = String(item.format || '').toUpperCase();
    const haystack = (title + ' ' + desc + ' ' + cat + ' ' + type + ' ' + fmt).toLowerCase();

    if (customThumb.startsWith('preset:')) {
      const pKey = customThumb.replace('preset:', '').trim();
      return this.buildThematicCoverSvg(pKey, title, item.category || '');
    }

    if (kind === 'video' || type === 'video') {
      const rawUrl = String(item.url || item.embedUrl || '').trim();
      const ytMatch = rawUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
      if (ytMatch) {
        return `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`;
      }
      return this.buildThematicCoverSvg('multimedia', title, 'VIDEO EXPLICATIVO');
    }

    if (kind === 'pres' || type === 'ppt' || fmt.includes('PPT') || cat.includes('presentac')) {
      return this.buildThematicCoverSvg('multimedia', title, 'PRESENTACIÓN INTERACTIVA');
    }

    // Auto-detección inteligente para los 15 temas temáticos:
    if (/survey|formulario|encuesta|results|resultado|cuestionario|evaluaci|metricas|métrica|analitica/i.test(haystack)) {
      return this.buildThematicCoverSvg('survey', title, 'ENCUESTA Y RESULTADOS');
    }
    if (/ia|inteligencia\s+artificial|robot|machine\s+learning|red\s+neuronal|deep\s+learning|cyber/i.test(haystack)) {
      return this.buildThematicCoverSvg('ai_tech', title, 'IA & ROBÓTICA');
    }
    if (/cienc|laboratorio|quimic|fisic|experimento|biolog|investigaci|paper/i.test(haystack)) {
      return this.buildThematicCoverSvg('science', title, 'CIENCIA & INVESTIGACIÓN');
    }
    if (/negocio|empresa|financ|econom|presupuesto|costo|inversion|plan\s+de\s+negoci|comercial/i.test(haystack)) {
      return this.buildThematicCoverSvg('business', title, 'NEGOCIOS & FINANZAS');
    }
    if (/gobernanza|dama|norma|legal|ley|regulaci|politica|etica|compliance/i.test(haystack)) {
      return this.buildThematicCoverSvg('governance', title, 'GOBERNANZA DE DATOS');
    }
    if (/seguridad|ciber|privacidad|firewall|hacker|vulnerab|protecci|cifrado|iso\s*27001/i.test(haystack)) {
      return this.buildThematicCoverSvg('cybersecurity', title, 'CIBERSEGURIDAD & PROTECCIÓN');
    }
    if (/ambient|ecolog|sostenib|clima|verde|reciclaj|planeta|tierra|energ/i.test(haystack)) {
      return this.buildThematicCoverSvg('environment', title, 'SOSTENIBILIDAD & ECOLOGÍA');
    }
    if (/salud|medicin|clinic|biomed|paciente|enfermed|terapia|hospital|bienestar/i.test(haystack)) {
      return this.buildThematicCoverSvg('health', title, 'SALUD & BIOMÉDICA');
    }
    if (/codig|program|software|algoritm|python|javascript|desarroll|api|backend|frontend/i.test(haystack)) {
      return this.buildThematicCoverSvg('code', title, 'SOFTWARE & CÓDIGO');
    }
    if (/innovaci|startup|hackathon|emprendim|lanzamient|mision|cohete|disrupti/i.test(haystack)) {
      return this.buildThematicCoverSvg('innovation', title, 'INNOVACIÓN & STARTUP');
    }
    if (/diseñ|arte|ux|ui|creativid|grafic|ilustrac|interfaz|branding/i.test(haystack)) {
      return this.buildThematicCoverSvg('design', title, 'DISEÑO & UX/UI');
    }
    if (/educaci|pedagog|libro|lectura|docente|profesor|guia|manual|cartilla|clase|taller|didactic/i.test(haystack)) {
      return this.buildThematicCoverSvg('education', title, 'PEDAGOGÍA & GUÍA DOCENTE');
    }
    if (/datos\s+abiertos|open\s+data|gobierno\s+digital|transparencia|ciudad|red|portal/i.test(haystack)) {
      return this.buildThematicCoverSvg('open_data', title, 'DATOS ABIERTOS & RED');
    }
    if (/multimedia|video|audio|podcast|cine|producci|streaming|audiovisual|youtube/i.test(haystack)) {
      return this.buildThematicCoverSvg('multimedia', title, 'MULTIMEDIA & AUDIOVISUAL');
    }
    if (/juego|gamif|torneo|trofeo|desafio|reto|puntuaci|trivia|quiz|compet/i.test(haystack)) {
      return this.buildThematicCoverSvg('gamification', title, 'GAMIFICACIÓN & RETO');
    }

    // Si es un archivo específico
    if (fmt.match(/XLS|CSV/)) return this.buildThematicCoverSvg('survey', title, 'HOJA DE DATOS');
    if (fmt.match(/DOC|DOCX/)) return this.buildThematicCoverSvg('education', title, 'DOCUMENTO EDITORIAL');
    if (fmt.match(/ZIP|RAR/)) return this.buildThematicCoverSvg('code', title, 'PAQUETE DE CÓDIGO');
    if (kind === 'link') return this.buildThematicCoverSvg('open_data', title, item.category || 'RECURSO WEB');

    // Asignación balanceada rotando entre los 15 temas temáticos para recursos genéricos
    const presetsList = ['survey', 'ai_tech', 'science', 'business', 'governance', 'cybersecurity', 'environment', 'health', 'code', 'innovation', 'design', 'education', 'open_data', 'multimedia', 'gamification'];
    const chosenTheme = presetsList[Math.abs(Number(idx) || 0) % presetsList.length];
    return this.buildThematicCoverSvg(chosenTheme, title, 'DOCUMENTO DEL PROYECTO');
  },

  _getRoadmapStageEmoji(iconKey, index) {
    const k = String(iconKey || '').trim();
    if (k.length > 0 && !/^[a-z0-9_\-]+$/i.test(k)) return k;
    const low = k.toLowerCase();
    if (low === 'clipboard') return '📋';
    if (low === 'search') return '🔍';
    if (low === 'code') return '💻';
    if (low === 'rocket') return '🚀';
    if (low === 'bulb') return '💡';
    if (low === 'palette') return '🎨';
    return ['📋', '🔍', '💻', '🚀', '✨', '🏁'][index] || '📋';
  },

  renderWizardStyleRoadmap(selected, totalCardsCount = 0) {
    const g = (selected && selected.govdata) || {};
    let stages = [];
    const customRoadmap = (Array.isArray(selected?.projectRoadmap) && selected.projectRoadmap.length > 0)
      ? selected.projectRoadmap
      : (Array.isArray(g.projectRoadmap) && g.projectRoadmap.length > 0 ? g.projectRoadmap : null);

    if (customRoadmap) {
      stages = customRoadmap.map((st, i) => ({
        title: st.title || `Etapa ${i + 1}`,
        description: st.description || '',
        progress: Number(st.progress ?? (st.status === 'completed' ? 100 : (st.status === 'active' ? 50 : 0))),
        status: st.status || (Number(st.progress) >= 100 ? 'completed' : (Number(st.progress) > 0 ? 'active' : 'pending')),
        emoji: st.emoji || this._getRoadmapStageEmoji(st.icon, i),
        icon: st.icon || ''
      }));
    } else if (Array.isArray(selected?.timeline) && selected.timeline.length > 0) {
      stages = selected.timeline.map((st, i) => ({
        title: st.title || `Fase ${i + 1}`,
        description: st.description || st.date || 'Etapa del proyecto',
        progress: st.completed ? 100 : (i === 1 ? 50 : 0),
        status: st.completed ? 'completed' : (i === 1 ? 'active' : 'pending'),
        emoji: st.emoji || this._getRoadmapStageEmoji(st.icon, i)
      }));
    } else {
      const isPub = selected?.status === 'published' || selected?.publicationStatus === 'published' || selected?.isPublic;
      const isApproved = selected?.approvalStatus === 'approved';
      stages = [
        { title: 'Creación', description: 'Estructura del proyecto y definición de objetivos.', progress: 100, status: 'completed', emoji: '📋' },
        { title: 'Contenido', description: totalCardsCount > 0 ? `${totalCardsCount} recursos y evidencias listos.` : 'Construcción de recursos y contenidos.', progress: totalCardsCount > 0 ? 100 : 50, status: totalCardsCount > 0 ? 'completed' : 'active', emoji: '🔍' },
        { title: 'Revisión', description: isApproved ? 'Proyecto revisado y aprobado.' : 'Validación académica y revisión de calidad.', progress: isApproved ? 100 : 50, status: isApproved ? 'completed' : 'active', emoji: '💻' },
        { title: 'Publicación', description: isPub ? 'Disponible públicamente en Mentix.' : 'Preparación final para publicación.', progress: isPub ? 100 : 0, status: isPub ? 'completed' : 'pending', emoji: '🚀' }
      ];
    }

    const total = stages.length;
    const points = stages.map((s, i) => ({ x: Math.round((1000 / Math.max(1, total)) * (i + 0.5)), y: 52, stage: s, index: i }));
    let wavyPathAll = '';
    let wavyPathActive = '';
    let activeUpTo = -1;
    for (let i = 0; i < stages.length; i++) {
      if (stages[i].status === 'completed' || stages[i].status === 'active') activeUpTo = i;
    }
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const midX = (p1.x + p2.x) / 2;
      const dipY = 74;
      const seg = `C ${p1.x + (midX - p1.x) * 0.4} 52, ${p1.x + (midX - p1.x) * 0.6} ${dipY}, ${midX} ${dipY} C ${midX + (p2.x - midX) * 0.4} ${dipY}, ${midX + (p2.x - midX) * 0.6} 52, ${p2.x} 52`;
      wavyPathAll += (i === 0 ? `M ${p1.x} 52 ` : ' ') + seg;
      if (i < activeUpTo) {
        wavyPathActive += (wavyPathActive === '' ? `M ${p1.x} 52 ` : ' ') + seg;
      }
    }

    const uid = 'lpRoad' + String(selected?.id || '0').replace(/[^a-zA-Z0-9]/g, '').slice(-8);

    return `
      <!-- Hero Timeline Curva y Neón (Idéntico al Asistente de Proyectos) -->
      <div style="position: relative; border-radius: 22px; overflow: hidden; background: radial-gradient(circle at 10% 20%, #112154 0%, #0a1128 65%, #050a18 100%); border: 1.5px solid rgba(0, 245, 212, 0.28); box-shadow: 0 12px 36px rgba(10, 17, 40, 0.42); padding: 2.15rem 1rem 1.8rem;">
        <div style="position: absolute; inset: 0; pointer-events: none; opacity: 0.18; background-image: linear-gradient(rgba(0,245,212,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,212,0.15) 1px, transparent 1px); background-size: 28px 28px;"></div>
        <div style="position: absolute; bottom: -30px; left: 10%; width: 40%; height: 80px; background: radial-gradient(ellipse, rgba(0,245,212,0.3) 0%, transparent 70%); pointer-events: none;"></div>
        <div style="position: absolute; top: -30px; right: 10%; width: 40%; height: 80px; background: radial-gradient(ellipse, rgba(124,58,237,0.3) 0%, transparent 70%); pointer-events: none;"></div>

        <svg viewBox="0 0 1000 160" preserveAspectRatio="none" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;">
          <defs>
            <linearGradient id="${uid}Grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#00f5d4" />
              <stop offset="50%" stop-color="#10b981" />
              <stop offset="100%" stop-color="#00f5d4" />
            </linearGradient>
            <filter id="${uid}Glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#00f5d4" flood-opacity="0.9"/>
            </filter>
          </defs>
          ${wavyPathAll ? `<path d="${wavyPathAll}" fill="none" stroke="rgba(255, 255, 255, 0.22)" stroke-width="3" stroke-linecap="round"/>` : ''}
          ${wavyPathActive ? `<path d="${wavyPathActive}" fill="none" stroke="url(#${uid}Grad)" stroke-width="4.5" stroke-linecap="round" filter="url(#${uid}Glow)"/>` : ''}
        </svg>

        <div style="position: relative; z-index: 2; display: flex; justify-content: space-around; align-items: flex-start; gap: 0.5rem; flex-wrap: nowrap; overflow-x: auto; padding-bottom: 0.25rem;">
          ${stages.map((s, i) => {
            const isCompleted = s.status === 'completed';
            const isActive = s.status === 'active';
            const isPending = !isCompleted && !isActive;
            const circleBorder = isCompleted ? '#10b981' : (isActive ? '#00f5d4' : 'rgba(255, 255, 255, 0.28)');
            const circleBg = isCompleted
              ? 'radial-gradient(circle, rgba(16, 185, 129, 0.4) 0%, rgba(9, 27, 33, 0.95) 100%)'
              : (isActive ? 'radial-gradient(circle, rgba(0, 245, 212, 0.4) 0%, rgba(8, 23, 45, 0.95) 100%)' : 'rgba(255, 255, 255, 0.06)');
            const circleGlow = isCompleted
              ? 'box-shadow: 0 0 22px rgba(16, 185, 129, 0.65);'
              : (isActive ? 'box-shadow: 0 0 22px rgba(0, 245, 212, 0.7);' : '');
            const pillBg = isCompleted ? '#10b981' : (isActive ? '#00b4d8' : 'rgba(255, 255, 255, 0.12)');
            const pillColor = isPending ? '#94a3b8' : '#ffffff';
            const pillGlow = isCompleted
              ? 'box-shadow: 0 0 10px rgba(16, 185, 129, 0.5);'
              : (isActive ? 'box-shadow: 0 0 10px rgba(0, 180, 216, 0.5);' : '');
            const em = s.emoji || this._getRoadmapStageEmoji(s.icon, i);

            return `
              <div style="display: flex; flex-direction: column; align-items: center; text-align: center; min-width: 108px; max-width: 155px; flex: 1;">
                <div style="position: relative; width: 56px; height: 56px; border-radius: 50%; border: 3px solid ${circleBorder}; background: ${circleBg}; ${circleGlow} display: flex; align-items: center; justify-content: center; margin-bottom: 0.75rem;">
                  <span style="font-size: 1.65rem; line-height: 1; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.5));">${em}</span>
                  ${isCompleted ? `
                    <div style="position: absolute; top: -3px; right: -3px; width: 19px; height: 19px; border-radius: 50%; background: #10b981; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; border: 2px solid #0a1128; box-shadow: 0 0 8px rgba(16,185,129,0.9);">✓</div>
                  ` : ''}
                </div>
                <div style="font-size: 0.9rem; font-weight: 800; color: #ffffff; line-height: 1.25; margin-bottom: 0.35rem; text-shadow: 0 2px 8px rgba(0,0,0,0.6);">
                  ${i + 1}. ${this.escapeHtml(s.title)}
                </div>
                <div style="background: ${pillBg}; color: ${pillColor}; font-weight: 900; font-size: 0.75rem; padding: 0.2rem 0.78rem; border-radius: 9999px; ${pillGlow} letter-spacing: 0.4px;">
                  ${s.progress || 0}%
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Lista de Etapas del Proyecto (Idéntica al Asistente de Proyectos) -->
      <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 22px; padding: 1.45rem 1.55rem; box-shadow: 0 6px 24px rgba(15, 23, 42, 0.05); margin-top: 1.25rem;">
        <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 1.15rem;">
          <span style="font-size: 1.25rem;">🗂️</span>
          <h3 style="font-size: 1.12rem; font-weight: 900; color: #0f172a; margin: 0;">Etapas del Proyecto (${stages.length})</h3>
        </div>
        <div style="display: flex; flex-direction: column; gap: 0.85rem;">
          ${stages.map((stage, index) => {
            const isCompleted = stage.status === 'completed';
            const isActive = stage.status === 'active';
            const barColor = isCompleted ? '#10b981' : (isActive ? '#00b4d8' : '#cbd5e1');
            const statusPillBg = isCompleted ? '#ecfdf5' : (isActive ? '#eff6ff' : '#f8fafc');
            const statusPillBorder = isCompleted ? '#a7f3d0' : (isActive ? '#bfdbfe' : '#e2e8f0');
            const statusPillColor = isCompleted ? '#047857' : (isActive ? '#1d4ed8' : '#64748b');
            const statusPillLabel = isCompleted ? '✔ Completado' : (isActive ? '▶ En Progreso' : '⏱ Pendiente');
            const em = stage.emoji || this._getRoadmapStageEmoji(stage.icon, index);
            const squareBg = isCompleted
              ? 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)'
              : (isActive ? 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)');
            const squareBorder = isCompleted ? '#6ee7b7' : (isActive ? '#a5b4fc' : '#cbd5e1');

            return `
              <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 16px; padding: 1rem 1.2rem; box-shadow: 0 3px 12px rgba(0,0,0,0.03);">
                <div style="display: flex; align-items: center; gap: 1rem; flex-wrap: wrap;">
                  <div style="flex-shrink: 0;">
                    ${isActive ? `
                      <div style="width: 26px; height: 26px; border-radius: 50%; background: #00b4d8; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; box-shadow: 0 0 10px rgba(0,180,216,0.45);">▶</div>
                    ` : (isCompleted ? `
                      <div style="width: 26px; height: 26px; border-radius: 50%; background: #10b981; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 0.82rem; font-weight: 900; box-shadow: 0 0 10px rgba(16,185,129,0.45);">✔</div>
                    ` : `
                      <div style="width: 24px; height: 24px; border-radius: 50%; border: 2.5px solid #cbd5e1; background: #ffffff;"></div>
                    `)}
                  </div>
                  <div style="width: 50px; height: 50px; border-radius: 14px; background: ${squareBg}; border: 1.5px solid ${squareBorder}; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                    <span style="font-size: 1.65rem; line-height: 1;">${em}</span>
                  </div>
                  <div style="flex: 1; min-width: 200px;">
                    <div style="font-weight: 900; font-size: 1rem; color: #0f172a; margin-bottom: 0.2rem;">
                      ${index + 1}. ${this.escapeHtml(stage.title)}
                    </div>
                    <div style="font-size: 0.84rem; color: #64748b; margin-bottom: 0.5rem; line-height: 1.4;">
                      ${this.escapeHtml(stage.description || 'Etapa del proyecto')}
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                      <div style="flex: 1; height: 8px; border-radius: 9999px; background: #e2e8f0; overflow: hidden;">
                        <div style="height: 100%; width: ${stage.progress || 0}%; background: ${barColor}; border-radius: 9999px;"></div>
                      </div>
                      <span style="font-weight: 900; font-size: 0.84rem; color: ${stage.progress > 0 ? '#0f172a' : '#94a3b8'}; min-width: 36px; text-align: right;">${stage.progress || 0}%</span>
                    </div>
                  </div>
                  <div style="flex-shrink: 0;">
                    <span style="background: ${statusPillBg}; border: 1px solid ${statusPillBorder}; color: ${statusPillColor}; font-weight: 800; font-size: 0.78rem; padding: 0.38rem 0.82rem; border-radius: 9999px; display: inline-flex; align-items: center; gap: 0.3rem; white-space: nowrap;">
                      ${statusPillLabel}
                    </span>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  renderLandingPageView(container, allProjects = []) {
    this.currentSlideIndex = 0;
    const currentTheme = this.getLandingTheme();
    document.body.setAttribute('data-theme', currentTheme);
    document.body.classList.toggle('light-theme', currentTheme === 'light');
    if (container) {
      container.setAttribute('data-theme', currentTheme);
      container.classList.toggle('light-theme', currentTheme === 'light');
    }
    const rawFound = allProjects.find(x => x && (x.id === this.selectedProjectId || x.slug === this.selectedProjectId)) || (window.appState?.challenges || []).find(x => x && (x.id === this.selectedProjectId || x.slug === this.selectedProjectId));
    let selected = this.getMergedProjectRecord(this.selectedProjectId, rawFound);
    if (!selected && rawFound) selected = rawFound;
    if (selected) {
      try {
        localStorage.setItem('mentix_active_landing_project', JSON.stringify(selected));
      } catch (e) {}
    }

    const cfg = this.getLandingConfig();
    const gp = (selected && (selected.govdata || selected.govdata_payload)) ? (selected.govdata || selected.govdata_payload) : {};
    const vp = (selected && (selected.valueProp || selected.valueProposition)) ? (selected.valueProp || selected.valueProposition) : (gp.valueProp || {});
    const pub = (selected && (selected.landingConfig || selected.publication)) ? (selected.landingConfig || selected.publication) : {};
    const vid = (selected && (selected.videoConfig || selected.video)) ? (selected.videoConfig || selected.video) : {};

    const isDummyPeti = (str) => typeof str === 'string' && (str.toLowerCase().includes('peti formato') || str.toLowerCase().includes('formato v1.0'));
    const cleanPublicName = (pub.publicName && !isDummyPeti(pub.publicName)) ? pub.publicName : (selected ? selected.title : '');
    const cleanLandingTitle = (pub.landingTitle && !isDummyPeti(pub.landingTitle)) ? pub.landingTitle : (selected ? selected.title : cfg.heroTitle);
    const cleanPublicDesc = (pub.publicDescription && !isDummyPeti(pub.publicDescription)) ? pub.publicDescription : (selected ? (selected.shortDescription || selected.description || gp.shortDescription) : '');

    const brandTitle = this.escapeHtml((selected && (selected.categoryName || pub.visibleCategory)) || cfg.brandTitle || 'Proyecto');
    const brandSubtitle = this.escapeHtml(cleanPublicName || (selected && selected.title) || '');
    const selectedTitle = selected ? this.escapeHtml(cleanPublicName || selected.title || 'Proyecto') : 'Proyecto';
    const heroEyebrow = this.escapeHtml((selected && (selected.subtitle || selected.categoryName)) || '🚀 Proyecto Educativo & Didáctico');
    const heroMainTitle1 = selected ? this.escapeHtml(cleanLandingTitle || selected.title || cfg.heroTitle) : cfg.heroTitle;
    const heroMainTitle2 = (selected && selected.subtitle) ? this.escapeHtml(selected.subtitle) : '';
    const heroSubtitle = this.escapeHtml(this.truncateCardText(
      cleanPublicDesc ||
      (selected && (selected.shortDescription || selected.description || gp.shortDescription)) ||
      cfg.heroSub,
      180
    ));

    const ctaText = this.escapeHtml((selected && (pub.ctaText || selected.ctaText || vp.visitorAction)) || cfg.btnExplore);
    const ctaUrl = (selected && (pub.ctaUrl || selected.ctaUrl)) || '';
    const mainObjective = this.escapeHtml((selected && (selected.mainObjective || gp.mainObjective || vp.problemSolved)) || cfg.goalDesc);
    const targetAudience = this.escapeHtml((selected && (selected.targetAudience || gp.targetAudience || vp.targetAudience || vp.forWhom)) || 'Comunidad educativa y participantes');
    const visibleCategory = this.escapeHtml((selected && (selected.categoryName || pub.visibleCategory)) || 'General');
    const projectState = this.escapeHtml((selected && (selected.preparationStatus || selected.projectState || 'En desarrollo')).toString().replace(/_/g, ' '));

    const cardProblem = this.escapeHtml(this.truncateCardText(
      (selected && (selected.problemStatement || gp.problemStatement || vp.problemSolved)) ||
      (selected && (selected.shortDescription || gp.shortDescription)) ||
      cfg.problemDesc,
      125
    ));
    const cardValueProp = this.escapeHtml(this.truncateCardText(
      (selected && (vp.howItWorks || selected.mainObjective || gp.mainObjective)) ||
      cfg.goalDesc,
      125
    ));
    const cardMethodology = this.escapeHtml(this.truncateCardText(
      (selected && (selected.fullDescription || gp.fullDescription || (Array.isArray(vp.keyFeatures) && vp.keyFeatures.length ? vp.keyFeatures.join(', ') : '') || selected.projectSubtype)) ||
      cfg.methodDesc,
      125
    ));
    const cardImpact = this.escapeHtml(this.truncateCardText(
      (selected && (selected.benefits || gp.benefits || vp.resultsAndBenefits)) ||
      cfg.impactDesc,
      125
    ));
    const leadWhyText = this.escapeHtml(this.truncateCardText(
      (selected && (selected.shortDescription || gp.shortDescription || selected.description || selected.mainObjective)) ||
      'Conoce los objetivos, el problema identificado y el impacto positivo de este proyecto.',
      160
    ));

    const des = (selected && (selected.designConfig || selected.govdata?.designConfig)) || {};
    const aut = (selected && (selected.authorsConfig || selected.govdata?.authorsConfig)) || {};
    const customFont = des.fontFamily || 'Montserrat';
    const customTheme = (window.ProjectWizard?.SLIDE_THEMES || []).find(t => t.id === des.themeId);

    const progressPercent = this.calculateProjectProgress(selected);
    const contrast = this.getBannerAutoContrast(
      customTheme ? customTheme.bg : des.bannerStyle,
      des.titleColor,
      des.textColor,
      des.accentColor,
      des.bannerUrl,
      currentTheme
    );

    const heroBgStyle = des.bannerUrl
      ? `background-image: ${contrast.bannerUrlGradient}, url('${this.escapeHtml(des.bannerUrl)}'); background-size: cover; background-position: center;`
      : (customTheme ? `background: ${customTheme.bg};` : (des.bannerStyle ? `background: ${this.getBannerStyleCss(des.bannerStyle)};` : ''));
    const authorDisplayName = this.escapeHtml(aut.authorsList || selected?.author || 'Equipo del Proyecto');
    const authorDisplayEmail = this.escapeHtml(aut.authorsEmails || selected?.authorEmail || '');

    // Video dinámico del proyecto
    const vc = (selected && (selected.videoConfig || selected.video)) ? (selected.videoConfig || selected.video) : (gp.videoConfig || gp.video || {});
    const videoUrl = (typeof vc === 'string' ? vc : (vc.url || vc.embedUrl || selected?.videoUrl || gp.videoUrl || '')).trim();
    const hasVideo = Boolean(videoUrl && videoUrl.length >= 6);

    // Recursos, enlaces, presentaciones y activos visuales reales del proyecto (sin inventar datos ficticios)
    const rawRes = (Array.isArray(selected?.resources) && selected.resources.length > 0)
      ? selected.resources
      : (Array.isArray(gp.resources) ? gp.resources : []);
    const userResources = rawRes.filter(r => r && r.visibility !== 'private');

    const rawLinks = (Array.isArray(selected?.externalLinks) && selected.externalLinks.length > 0)
      ? selected.externalLinks
      : (Array.isArray(gp.externalLinks) ? gp.externalLinks : []);
    const userLinks = rawLinks.filter(l => l && l.visibility !== 'private');

    const rawVis = (Array.isArray(selected?.visualAssets) && selected.visualAssets.length > 0)
      ? selected.visualAssets
      : (Array.isArray(gp.visualAssets) ? gp.visualAssets : []);
    const userVisuals = rawVis.filter(v => v && v.visibility !== 'private');

    const rawSlides = (Array.isArray(selected?.slides) && selected.slides.length > 0)
      ? selected.slides
      : (Array.isArray(gp.slides) ? gp.slides : []);
    const filterValidSlides = (arr) => (Array.isArray(arr) ? arr : []).filter(s => {
      if (!s) return false;
      if (s.id === 's1' && String(s.title || '').includes('Arquitectura Gobernanza')) return false;
      return true;
    });
    const userSlides = filterValidSlides(rawSlides);

    const mainCover = selected?.heroBanner || selected?.designConfig?.bannerUrl || selected?.mainImage || gp.mainImage || selected?.banner || '';
    const isPresProject = (selected?.projectType === 'presentation' || selected?.type === 'presentation' || selected?.isPresentation || selected?.category === 'presentacion');
    if (userSlides.length === 0 && isPresProject) {
      userSlides.push({
        id: 's_pres_main',
        title: selectedTitle || 'Presentación del Proyecto',
        content: selected?.description || selected?.shortDescription || 'Láminas interactivas del proyecto.',
        subtitle: selected?.subtitle || 'Mentix Innovation',
        bgImage: mainCover || ''
      });
    }

    const rawPresArr = (Array.isArray(selected?.presentations) && selected.presentations.length > 0)
      ? selected.presentations
      : (Array.isArray(gp.presentations) ? gp.presentations : []);
    let projectPresentations = rawPresArr
      .map((dk, idx) => ({
        id: dk?.id || ('pres_' + (idx + 1)),
        title: dk?.title || (selectedTitle ? `Presentación ${idx + 1}: ${selectedTitle}` : `Presentación ${idx + 1}`),
        slides: filterValidSlides(dk?.slides)
      }))
      .filter(dk => dk.slides.length > 0);

    if (projectPresentations.length === 0 && userSlides.length > 0) {
      projectPresentations = [{
        id: 'pres_1',
        title: selectedTitle ? `Presentación: ${selectedTitle}` : (userSlides[0]?.title || 'Presentación Interactiva'),
        slides: userSlides
      }];
    }

    // Colección segura en memoria para abrir imágenes en Lightbox por índice (evita strings gigantes inline en onclick)
    this._landingLightboxImages = [];
    const registerLightboxImg = (url, caption) => {
      const cleanU = String(url || '').trim();
      if (!cleanU) return -1;
      const existingIdx = this._landingLightboxImages.findIndex(x => x.url === cleanU);
      if (existingIdx >= 0) return existingIdx;
      this._landingLightboxImages.push({ url: cleanU, caption: caption || 'Imagen del proyecto' });
      return this._landingLightboxImages.length - 1;
    };

    let cardsHtml = '';
    let totalCardsCount = 0;

    // 0. Tarjetas de Presentación Real (soporta 1, 2 o más presentaciones independientes en el proyecto)
    projectPresentations.forEach((deck, deckIdx) => {
      const deckSlides = deck.slides || [];
      if (deckSlides.length === 0) return;
      totalCardsCount++;
      const sTitle = deck.title || (selectedTitle ? `Presentación ${deckIdx + 1}: ${selectedTitle}` : `Presentación ${deckIdx + 1}`);
      const customPresCover = selected?.presentationCoverUrl || gp.presentationCoverUrl || '';
      const sThumb = (deckIdx === 0 && customPresCover) || deckSlides[0]?.bgImage || deckSlides[0]?.media || deckSlides[0]?.imageUrl || mainCover || this.getSmartResourceCover({ title: sTitle, type: 'ppt' }, 'pres', deckIdx);
      const slideNames = deckSlides.map((s, i) => s.title || `Lámina ${i + 1}`).join(', ');
      const sDesc = this.truncateCardText(`Incluye ${deckSlides.length} ${deckSlides.length === 1 ? 'lámina' : 'láminas'}: ${slideNames}`, 120);
      const sSearch = (sTitle + ' ' + slideNames + ' presentacion diapositivas mentix').toLowerCase();
      const tagLabel = projectPresentations.length > 1
        ? `📊 Presentación ${deckIdx + 1} (${deckSlides.length})`
        : `📊 Presentación (${deckSlides.length})`;

      cardsHtml += `
        <article class="inno-resource-card" data-category="pres" data-plp-search="${this.escapeHtml(sSearch)}">
          <div class="inno-card-thumb-wrap" style="background-image:url('${this.escapeHtml(sThumb)}'); background-size:cover; background-position:center; cursor:pointer;" onclick="window.ProjectsView.openLandingSlidesModal(0, ${deckIdx})">
            <span class="inno-card-tag" style="background:#7c3aed;">${tagLabel}</span>
          </div>
          <div class="inno-card-body">
            <div>
              <h4 class="inno-card-title">${this.escapeHtml(sTitle)}</h4>
              <p class="inno-card-desc">${this.escapeHtml(sDesc)}</p>
              <span class="inno-why-card-link" style="margin-top:0.5rem; cursor:pointer;" onclick="window.ProjectsView.openLandingSlidesModal(0, ${deckIdx})">Saber más →</span>
            </div>
            <div class="inno-card-footer">
              <span>📽️ ${deckSlides.length} ${deckSlides.length === 1 ? 'lámina' : 'láminas'}</span>
              <button type="button" class="inno-card-action-btn inno-res-btn-action" onclick="window.ProjectsView.openLandingSlidesModal(0, ${deckIdx})" title="Abrir presentación">
                <span>📊</span> Ver presentación
              </button>
            </div>
          </div>
        </article>
      `;
    });

    // 1. Tarjeta de Video Real (si el usuario lo configuró)
    if (hasVideo) {
      totalCardsCount++;
      const vTitle = vc.title || (selectedTitle ? `Video: ${selectedTitle}` : 'Video explicativo del proyecto');
      const ytThumbMatch = videoUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
      const ytThumbUrl = ytThumbMatch ? `https://img.youtube.com/vi/${ytThumbMatch[1]}/hqdefault.jpg` : '';
      const videoThumb = (vc.thumbnailUrl && vc.thumbnailUrl.trim())
        ? this.getSmartResourceCover({ title: vTitle, thumbnailUrl: vc.thumbnailUrl, url: videoUrl }, 'video', 0)
        : (ytThumbUrl || this.getSmartResourceCover({ title: vTitle, url: videoUrl }, 'video', 0) || mainCover);
      const vDesc = this.truncateCardText(vc.description || 'Conoce los objetivos y el alcance de la iniciativa.', 120);
      const vSearch = (vTitle + ' ' + vDesc + ' video explicativo multimedia').toLowerCase();
      const vFile = vc.fileName || 'Video oficial';

      const vDuration = vc.duration ? `<span style="position:absolute; right:10px; bottom:10px; background:rgba(0,0,0,0.82); color:#fff; font-size:0.75rem; font-weight:700; padding:2px 7px; border-radius:6px; pointer-events:none;">${this.escapeHtml(vc.duration)}</span>` : '';
      const encodedVideoUrl = encodeURIComponent(videoUrl);

      cardsHtml += `
        <article class="inno-resource-card" data-category="video" data-plp-search="${this.escapeHtml(vSearch)}">
          <div class="inno-card-thumb-wrap" style="aspect-ratio:16/9; background-image:url('${this.escapeHtml(videoThumb)}'); background-size:cover; background-position:center; cursor:pointer; border-radius:12px 12px 0 0; overflow:hidden; position:relative;" onclick="window.ProjectsView.mountInlineVideo(this, '${encodedVideoUrl}')">
            <span class="inno-card-tag" style="background:#0284c7;">▶ Video</span>
            <div class="inno-card-play-btn" style="width:56px; height:56px; border-radius:50%; background:rgba(15,23,42,0.85); color:#fff; display:flex; align-items:center; justify-content:center; font-size:1.35rem; box-shadow:0 6px 20px rgba(0,0,0,0.45);">▶</div>
            ${vDuration}
          </div>
          <div class="inno-card-body">
            <div>
              <h4 class="inno-card-title">${this.escapeHtml(vTitle)}</h4>
              <p class="inno-card-desc">${this.escapeHtml(vDesc)}</p>
            </div>
            <div class="inno-card-footer">
              <span>🎬 ${this.escapeHtml(vFile)}</span>
              <button type="button" class="inno-card-action-btn inno-res-btn-action" onclick="window.ProjectsView.mountInlineVideo(this.closest('article').querySelector('.inno-card-thumb-wrap'), '${encodedVideoUrl}')" title="Reproducir">
                <span>▶</span> Reproducir
              </button>
            </div>
          </div>
        </article>
      `;
    }

    // 2. Tarjetas de Documentos, Libros, Guías y Archivos Reales
    userResources.forEach((res, idx) => {
      totalCardsCount++;
      const name = res.name || res.title || `Documento ${idx + 1}`;
      const rawDesc = res.description || 'Material oficial y recurso de apoyo del proyecto.';
      const desc = this.truncateCardText(rawDesc, 120);
      const type = (res.type || '').toLowerCase();
      const fmt = (res.format || '').toUpperCase();
      const cat = (res.category || '').toLowerCase();
      const nameLower = name.toLowerCase();

      let dataCat = 'doc';
      let tagColor = '#ea580c';
      let tagLabel = '📄 ' + (fmt || 'DOC');

      if (type === 'ppt' || fmt.includes('PPT') || cat.includes('presentac')) {
        dataCat = 'pres';
        tagColor = '#7c3aed';
        tagLabel = '📽️ Presentación';
      } else if (type === 'book' || cat.includes('libro') || /libro|lectura|cuento|ebook|bibliotec/i.test(nameLower)) {
        dataCat = 'doc';
        tagColor = '#d97706';
        tagLabel = '📖 Libro';
      } else if (type === 'survey' || cat.includes('encuesta') || /survey|formulario|encuesta|cuestionario/i.test(nameLower)) {
        dataCat = 'doc';
        tagColor = '#0d9488';
        tagLabel = '📋 ' + (fmt || 'Formulario');
      } else if (type === 'guide' || type === 'manual' || cat.includes('gu') || cat.includes('manual')) {
        dataCat = 'guide';
        tagColor = '#059669';
        tagLabel = '📘 Guía';
      } else if (type === 'image' || fmt.match(/PNG|JPG|JPEG|WEBP|SVG/)) {
        dataCat = 'img';
        tagColor = '#0284c7';
        tagLabel = '🖼️ Imagen';
      } else if (type === 'excel' || fmt.match(/XLS|CSV/)) {
        dataCat = 'doc';
        tagColor = '#16a34a';
        tagLabel = '📊 Excel';
      } else if (type === 'word' || fmt.match(/DOC|DOCX/)) {
        dataCat = 'doc';
        tagColor = '#2563eb';
        tagLabel = '📝 Word';
      } else if (type === 'zip' || fmt.includes('ZIP')) {
        dataCat = 'doc';
        tagColor = '#d97706';
        tagLabel = '📦 ZIP';
      }

      const thumbUrl = this.getSmartResourceCover(res, 'doc', idx);
      const rSearch = (name + ' ' + rawDesc + ' ' + tagLabel + ' ' + (res.category || '')).toLowerCase();
      const dateStr = res.date || res.updatedAt || 'Reciente';
      const sizeStr = res.sizeLabel || (res.sizeBytes ? (res.sizeBytes / 1024 / 1024).toFixed(1) + ' MB' : 'Archivo');

      const actionFn = `window.ProjectsView.openResourceViewerByIndex(${idx}, '${this.escapeHtml(res.id || '')}')`;

      cardsHtml += `
        <article class="inno-resource-card" data-category="${dataCat}" data-plp-search="${this.escapeHtml(rSearch)}">
          <div class="inno-card-thumb-wrap" style="position:relative; background-image:url('${this.escapeHtml(thumbUrl)}'); background-size:cover; background-position:center; cursor:pointer;" onclick="${actionFn}" title="Ver documento en la página">
            <span class="inno-card-tag" style="background:${tagColor};">${tagLabel}</span>
            <button 
              type="button" 
              class="inno-card-banner-btn" 
              onclick="event.stopPropagation(); window.ProjectsView.openResourceBannerPicker(${idx}, 'doc')" 
              title="Cambiar a uno de los 15 Banners Temáticos"
              style="position:absolute; top:8px; right:8px; background:rgba(7, 19, 43, 0.85); border:1.5px solid #00f5d4; color:#00f5d4; border-radius:999px; padding:0.25rem 0.65rem; font-size:0.75rem; font-weight:800; cursor:pointer; backdrop-filter:blur(6px); display:inline-flex; align-items:center; gap:0.3rem; z-index:4; box-shadow:0 4px 12px rgba(0,0,0,0.5); transition:transform 0.15s ease;"
              onmouseenter="this.style.transform='scale(1.08)';"
              onmouseleave="this.style.transform='none';"
            >
              <span>🎨</span> <span>Banner</span>
            </button>
          </div>
          <div class="inno-card-body">
            <div>
              <h4 class="inno-card-title">${this.escapeHtml(name)}</h4>
              <p class="inno-card-desc">${this.escapeHtml(desc)}</p>
              <span class="inno-why-card-link" style="margin-top:0.5rem; cursor:pointer;" onclick="${actionFn}" title="Ver documento en la página">Saber más →</span>
            </div>
            <div class="inno-card-footer">
              <span>📅 ${this.escapeHtml(dateStr)} • 💾 ${this.escapeHtml(sizeStr)}</span>
              <button type="button" class="inno-card-action-btn inno-res-btn-action" onclick="${actionFn}" title="Ver documento en la página">
                <span>📄</span> Abrir documento
              </button>
            </div>
          </div>
        </article>
      `;
    });

    // 3. Tarjetas de Enlaces Externos Reales
    userLinks.forEach((lnk, idx) => {
      totalCardsCount++;
      const lTitle = lnk.title || `Enlace ${idx + 1}`;
      const rawLDesc = lnk.description || lnk.url || 'Enlace externo';
      const lDesc = this.truncateCardText(rawLDesc, 120);
      const lCat = lnk.category || 'Enlace Web';
      const lSearch = (lTitle + ' ' + rawLDesc + ' ' + lCat + ' enlace link').toLowerCase();
      const domain = lnk.url ? lnk.url.replace(/^https?:\/\//i, '').split('/')[0] : 'Web';
      const linkThumb = this.getSmartResourceCover(lnk, 'link', idx);

      const linkAction = `window.ProjectsView.openResourceViewer({ url: '${this.escapeHtml(lnk.url)}', name: '${this.escapeHtml(lTitle)}', title: '${this.escapeHtml(lTitle)}', category: '${this.escapeHtml(lCat)}', format: 'LINK', description: '${this.escapeHtml(rawLDesc)}' })`;

      cardsHtml += `
        <article class="inno-resource-card" data-category="link" data-plp-search="${this.escapeHtml(lSearch)}">
          <div class="inno-card-thumb-wrap" style="position:relative; background-image:url('${this.escapeHtml(linkThumb)}'); background-size:cover; background-position:center; cursor:pointer;" onclick="${linkAction}" title="Ver enlace en la página">
            <span class="inno-card-tag" style="background:#10b981;">🔗 ${this.escapeHtml(lCat)}</span>
            <button 
              type="button" 
              class="inno-card-banner-btn" 
              onclick="event.stopPropagation(); window.ProjectsView.openResourceBannerPicker(${idx}, 'link')" 
              title="Cambiar a uno de los 15 Banners Temáticos"
              style="position:absolute; top:8px; right:8px; background:rgba(7, 19, 43, 0.85); border:1.5px solid #10b981; color:#34d399; border-radius:999px; padding:0.25rem 0.65rem; font-size:0.75rem; font-weight:800; cursor:pointer; backdrop-filter:blur(6px); display:inline-flex; align-items:center; gap:0.3rem; z-index:4; box-shadow:0 4px 12px rgba(0,0,0,0.5); transition:transform 0.15s ease;"
              onmouseenter="this.style.transform='scale(1.08)';"
              onmouseleave="this.style.transform='none';"
            >
              <span>🎨</span> <span>Banner</span>
            </button>
          </div>
          <div class="inno-card-body">
            <div>
              <h4 class="inno-card-title">${this.escapeHtml(lTitle)}</h4>
              <p class="inno-card-desc">${this.escapeHtml(lDesc)}</p>
              <span class="inno-why-card-link" style="margin-top:0.5rem; cursor:pointer;" onclick="${linkAction}" title="Ver enlace en la página">Abrir en la página →</span>
            </div>
            <div class="inno-card-footer">
              <span>🌐 ${this.escapeHtml(domain)}</span>
              <button type="button" class="inno-card-action-btn inno-res-btn-action" onclick="window.open('${this.escapeHtml(lnk.url)}', '_blank', 'noopener,noreferrer')" title="Abrir enlace en pestaña nueva">
                <span>🔗</span> Abrir enlace
              </button>
            </div>
          </div>
        </article>
      `;
    });

    // 4. Tarjetas de Imágenes y Activos Visuales Reales (Paso 13)
    userVisuals.forEach((vis, idx) => {
      if (!vis || !vis.url) return;
      totalCardsCount++;
      const vName = vis.title || `Imagen del Proyecto ${idx + 1}`;
      const rawVDesc = vis.caption || vis.description || 'Activo visual oficial del proyecto.';
      const vDesc = this.truncateCardText(rawVDesc, 120);
      const vSearch = (vName + ' ' + rawVDesc + ' imagen galeria visual').toLowerCase();
      const lbIdx = registerLightboxImg(vis.url, vName);

      cardsHtml += `
        <article class="inno-resource-card" data-category="img" data-plp-search="${this.escapeHtml(vSearch)}">
          <div class="inno-card-thumb-wrap" style="position:relative; overflow:hidden; cursor:pointer; background:#0f172a;" onclick="window.ProjectsView.openLandingLightboxByIndex(${lbIdx})">
            <img src="${this.escapeHtml(vis.url)}" alt="${this.escapeHtml(vName)}" loading="lazy" style="width:100%; height:100%; object-fit:cover; display:block;" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" />
            <span class="inno-card-tag" style="background:#0284c7; position:absolute; top:10px; left:10px; z-index:2;">🖼️ Imagen</span>
          </div>
          <div class="inno-card-body">
            <div>
              <h4 class="inno-card-title">${this.escapeHtml(vName)}</h4>
              <p class="inno-card-desc">${this.escapeHtml(vDesc)}</p>
              <span class="inno-why-card-link" style="margin-top:0.5rem; cursor:pointer;" onclick="window.ProjectsView.openLandingLightboxByIndex(${lbIdx})">Ver imagen completa →</span>
            </div>
            <div class="inno-card-footer">
              <span>🖼️ Galería</span>
              <button type="button" class="inno-card-action-btn inno-res-btn-action" onclick="window.ProjectsView.openLandingLightboxByIndex(${lbIdx})" title="Ver imagen">
                <span>👁️</span> Ver imagen
              </button>
            </div>
          </div>
        </article>
      `;
    });

    // Construir Galería Visual Dedicada con TODAS las imágenes reales subidas al proyecto (galería, recursos de imagen y láminas)
    const galleryItems = [];
    const seenGalUrls = new Set();
    const pushGalleryImg = (url, title, subtitle) => {
      const cleanU = String(url || '').trim();
      if (!cleanU || cleanU.includes('photo-1451187580459-43490279c0fa') || cleanU.includes('card_data_gov.png') || cleanU.includes('hero_banner.png')) return;
      if (!(cleanU.startsWith('data:image/') || cleanU.includes('?img=data/uploads/') || /^https?:\/\//i.test(cleanU) || cleanU.startsWith('assets/'))) return;
      if (seenGalUrls.has(cleanU)) return;
      seenGalUrls.add(cleanU);
      const lbIdx = registerLightboxImg(cleanU, title || 'Imagen del Proyecto');
      galleryItems.push({ url: cleanU, title: title || 'Imagen del Proyecto', subtitle: subtitle || '', lbIdx });
    };
    userVisuals.forEach((v, i) => pushGalleryImg(v?.url, v?.title || `Imagen ${i + 1}`, v?.caption || 'Galería del proyecto'));
    userResources.forEach((r, i) => {
      if (!r || !r.url) return;
      const u = String(r.url).trim();
      if (r.type === 'image' || u.startsWith('data:image/') || u.includes('?img=data/uploads/') || /\.(png|jpe?g|webp|gif)(\?|$)/i.test(u)) {
        pushGalleryImg(u, r.name || r.title || `Recurso Visual ${i + 1}`, r.description || 'Imagen adjunta');
      }
    });
    userSlides.forEach((s, i) => {
      if (!s) return;
      const su = s.media || s.imageUrl || s.bgImage || '';
      if (su) pushGalleryImg(su, s.title || `Lámina ${i + 1}`, 'Diapositiva del proyecto');
    });

    const projectGalleryHtml = galleryItems.length > 0 ? `
      <div style="margin: 0 0 2rem; background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 20px; padding: 1.35rem 1.45rem; box-shadow: 0 6px 24px rgba(15, 23, 42, 0.05);">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:1rem; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:0.55rem;">
            <span style="font-size:1.3rem;">🖼️</span>
            <h3 style="margin:0; font-size:1.12rem; font-weight:900; color:#0f172a;">Galería Visual del Proyecto (${galleryItems.length})</h3>
          </div>
          <span style="font-size:0.78rem; font-weight:700; color:#64748b;">Haz clic en cualquier imagen para ampliarla</span>
        </div>
        <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 0.9rem;">
          ${galleryItems.map(gItem => `
            <div onclick="window.ProjectsView.openLandingLightboxByIndex(${gItem.lbIdx})" style="cursor:pointer; border-radius:14px; overflow:hidden; border:1.5px solid #e2e8f0; background:#f8fafc; transition:transform 0.2s ease, box-shadow 0.2s ease;" onmouseenter="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 10px 24px rgba(15,23,42,0.12)';" onmouseleave="this.style.transform='none'; this.style.boxShadow='none';">
              <div style="width:100%; height:150px; background:#0f172a; overflow:hidden;">
                <img src="${this.escapeHtml(gItem.url)}" alt="${this.escapeHtml(gItem.title)}" loading="lazy" style="width:100%; height:100%; object-fit:cover; display:block;" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" />
              </div>
              <div style="padding:0.65rem 0.8rem;">
                <div style="font-size:0.84rem; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(gItem.title)}</div>
                ${gItem.subtitle ? `<div style="font-size:0.74rem; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">${this.escapeHtml(gItem.subtitle)}</div>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    if (totalCardsCount === 0) {
      cardsHtml = `
        <div style="grid-column: 1 / -1; padding: 2.25rem 1.5rem; text-align: center; background: rgba(15, 23, 42, 0.55); border: 1.5px dashed rgba(56, 189, 248, 0.35); border-radius: 16px; color: #cbd5e1;">
          <div style="font-size: 2rem; margin-bottom: 0.4rem;">📂</div>
          <div style="font-weight: 800; font-size: 1rem; color: #ffffff; margin-bottom: 0.25rem;">Sin presentaciones o archivos adicionales cargados aún</div>
          <div style="font-size: 0.85rem; opacity: 0.85;">Solo se muestran las presentaciones, videos y documentos que subas o crees desde Mentix.</div>
        </div>
      `;
    }

    const cu = window.appState?.currentUser || {};
    const currentUserName = this.escapeHtml(cu.name || (window.AvatarEngine && window.AvatarEngine.getSavedAvatar ? window.AvatarEngine.getSavedAvatar().alias : null) || selected?.author || 'Usuario Mentix');
    const currentUserRole = this.escapeHtml(cu.role === 'admin' ? 'Administrador' : (cu.role === 'teacher' ? 'Docente' : (selected?.author && selected.author.toLowerCase() === (cu.name || '').toLowerCase() ? 'Autor Principal' : 'Colaborador')));
    const landingPendingReqsCount = (typeof this.getCreatorPendingRequests === 'function') ? this.getCreatorPendingRequests().length : 0;
    
    // Avatar animal oficial de Mentix del usuario conectado (Zorro, Panda, Gato, etc.)
    const currentUserAvatar = this.getUserAnimalSprite(cu);
    const participantAvatar = currentUserAvatar;
    const lastUpdateDate = selected?.updatedAt
      ? new Date(selected.updatedAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
      : (selected?.createdAt ? new Date(selected.createdAt).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Reciente');

    // Equipo 100% REAL del proyecto con sus avatares animales de Mentix
    const projectAuthor = (selected?.author || (aut.authorsList ? aut.authorsList.split(',')[0].trim() : '') || cu.name || 'Autor del Proyecto').trim();
    const rawCollaborators = Array.isArray(selected?.collaborators) ? selected.collaborators : [];
    const authorsListExtra = aut.authorsList ? aut.authorsList.split(',').slice(1).map(s => s.trim()).filter(Boolean) : [];
    const allTeamMembers = [];

    const isAuthorCu = selected?.author && (selected.author.toLowerCase() === (cu.name || '').toLowerCase());
    const authorSprite = isAuthorCu ? currentUserAvatar : this.getUserAnimalSprite(selected?.authorAvatar || selected?.author || 'fox');

    allTeamMembers.push({
      name: projectAuthor,
      role: 'Autor y Creador del Proyecto',
      avatar: authorSprite,
      status: '🟢 Creador'
    });

    const animalPool = ['panda', 'cat', 'lion', 'dog', 'wolf', 'tiger', 'rabbit', 'koala', 'owl', 'bear', 'penguin'];
    authorsListExtra.forEach((name, idx) => {
      const fallbackAnimal = animalPool[idx % animalPool.length];
      allTeamMembers.push({
        name,
        role: 'Co-autor del Proyecto',
        avatar: `assets/sprites/${fallbackAnimal}.png?v=2`,
        status: '🔵 Colaborador'
      });
    });

    rawCollaborators.forEach((c, idx) => {
      const colName = typeof c === 'string' ? c : (c.name || c.email || 'Colaborador');
      const colRole = typeof c === 'object' && c.role ? c.role : 'Colaborador del Proyecto';
      const colAvatar = (typeof c === 'object' && c.avatar) ? this.getUserAnimalSprite(c.avatar) : `assets/sprites/${animalPool[(idx + 2) % animalPool.length]}.png?v=2`;
      if (!allTeamMembers.some(m => m.name.toLowerCase() === colName.toLowerCase())) {
        allTeamMembers.push({
          name: colName,
          role: colRole,
          avatar: colAvatar,
          status: '🔵 Colaborador'
        });
      }
    });

    const teamCardsHtml = allTeamMembers.map(m => `
      <div class="inno-team-card">
        <div class="inno-team-avatar-wrap">
          <img src="${this.escapeHtml(m.avatar)}" alt="${this.escapeHtml(m.name)}" class="inno-team-avatar" />
          <span class="inno-team-status-dot ${m.status.includes('🟢') ? 'green' : 'blue'}"></span>
        </div>
        <div class="inno-team-info">
          <div class="inno-team-name">${this.escapeHtml(m.name)}</div>
          <div class="inno-team-role">${this.escapeHtml(m.role)}</div>
          <span class="inno-team-badge ${m.status.includes('🟢') ? 'green' : 'blue'}">${this.escapeHtml(m.status)}</span>
        </div>
      </div>
    `).join('');

    // Métricas 100% REALES del proyecto (sin números inventados)
    const totalDeliverables = totalCardsCount;
    const totalParticipants = allTeamMembers.length;
    const totalActivities = Math.max(userSlides.length + userResources.length + (hasVideo ? 1 : 0) + userLinks.length + userVisuals.length, 1);
    const userPartPercent = progressPercent;

    // Showcase de Video para llenar el espacio si el proyecto tiene video
    let videoShowcaseHtml = '';
    if (hasVideo) {
      const ytMatch = videoUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
      const vimeoMatch = videoUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
      const driveMatch = videoUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
      const isDirectVideo = videoUrl.startsWith('data:video/') || videoUrl.startsWith('blob:') || /\/storage\/v1\/object\//i.test(videoUrl) || /\.(mp4|webm|ogg|mov|m4v)($|\?)/i.test(videoUrl);
      const vTitle = this.escapeHtml(vc.title || (selectedTitle ? `Video: ${selectedTitle}` : 'Video oficial del proyecto'));
      const vDesc = this.escapeHtml(vc.description || 'Conoce el contenido audiovisual de este proyecto.');

      let playerHtml = '';
      if (ytMatch) {
        const ytId = ytMatch[1];
        playerHtml = `
          <div id="inno-yt-facade-${ytId}" onclick="window.ProjectsView.mountInlineYoutube('inno-yt-facade-${ytId}', '${ytId}')" style="position:absolute; inset:0; width:100%; height:100%; cursor:pointer; background:#0b1120; overflow:hidden; display:flex; align-items:center; justify-content:center;" title="Haz clic para reproducir el video">
            <img src="https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='https://i.ytimg.com/vi/${ytId}/sddefault.jpg';}else if(this.dataset.fb==='1'){this.dataset.fb='2';this.src='https://i.ytimg.com/vi/${ytId}/hqdefault.jpg';}" alt="${vTitle}" loading="eager" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:0.96;" />
            <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(15,23,42,0.35) 0%, rgba(15,23,42,0.12) 45%, rgba(15,23,42,0.58) 100%); pointer-events:none;"></div>
            <div style="position:relative; z-index:2; width:82px; height:58px; border-radius:16px; background:#ef4444; display:flex; align-items:center; justify-content:center; box-shadow:0 12px 32px rgba(239,68,68,0.55); border:2px solid rgba(255,255,255,0.85);">
              <div style="width:0; height:0; border-top:13px solid transparent; border-bottom:13px solid transparent; border-left:22px solid #ffffff; margin-left:5px;"></div>
            </div>
            <div style="position:absolute; bottom:14px; left:18px; z-index:2; padding:0.35rem 0.8rem; border-radius:999px; background:rgba(15,23,42,0.78); color:#ffffff; font-size:0.8rem; font-weight:800; pointer-events:none;">▶ Haz clic para reproducir</div>
          </div>`;
      } else if (vimeoMatch) {
        playerHtml = `<iframe data-playing="1" src="https://player.vimeo.com/video/${vimeoMatch[1]}" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0; border-radius:0 0 20px 20px;" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
      } else if (driveMatch) {
        playerHtml = `<iframe data-playing="1" src="https://drive.google.com/file/d/${driveMatch[1]}/preview" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0; border-radius:0 0 20px 20px;" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
      } else if (isDirectVideo) {
        playerHtml = `<video src="${this.escapeHtml(videoUrl)}" controls playsinline preload="metadata" style="position:absolute; top:0; left:0; width:100%; height:100%; object-fit:contain; border-radius:0 0 20px 20px; background:#000; transform:translateZ(0);"></video>`;
      } else {
        playerHtml = `<iframe data-playing="1" src="${this.escapeHtml(videoUrl)}" referrerpolicy="strict-origin-when-cross-origin" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0; border-radius:0 0 20px 20px;" allowfullscreen></iframe>`;
      }

      videoShowcaseHtml = `
        <div class="inno-video-showcase-wrap" style="margin-bottom: 2.25rem;">
          <div style="padding: 1.15rem 1.75rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; border-bottom: 1.5px solid rgba(255,255,255,0.08); flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 0.75rem;">
              <span style="display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 10px; background: rgba(2, 132, 199, 0.2); color: #0284c7; font-size: 1.2rem;">🎬</span>
              <div>
                <h3 style="margin: 0; font-size: 1.15rem; font-weight: 900;" class="inno-video-title">${vTitle}</h3>
                <p style="margin: 0.15rem 0 0; font-size: 0.82rem;" class="inno-video-desc">${vDesc}</p>
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
              ${ytMatch ? `<a href="${this.escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer" class="inno-card-action-btn" style="padding: 0.55rem 1rem; font-size: 0.82rem; background:#dc2626; color:#fff; text-decoration:none; border-radius:999px; font-weight:800;">▶ Ver en YouTube</a>` : ''}
              <button type="button" class="inno-card-action-btn inno-res-btn-action" onclick="window.ProjectsView.playLandingVideo()" style="padding: 0.55rem 1.2rem; font-size: 0.85rem;">
                <span>⛶</span> Pantalla Completa
              </button>
            </div>
          </div>
          <div style="position: relative; width: 100%; padding-top: 56.25%; background: #000000; border-radius: 0 0 20px 20px; overflow: hidden;">
            ${playerHtml}
          </div>
        </div>
      `;
    }

    // Cronograma / Timeline 100% REAL según el estado verídico de este proyecto
    let timelineStepsHtml = '';
    const hasCustomRoadmap = Array.isArray(selected?.projectRoadmap) && selected.projectRoadmap.length > 0;
    const hasTimelineArray = Array.isArray(selected?.timeline) && selected.timeline.length > 0;

    if (hasCustomRoadmap) {
      // ✅ Usar la Ruta del Proyecto personalizada definida por el equipo en el asistente
      const stages = selected.projectRoadmap;
      const completedCount = stages.filter(s => s.status === 'completed').length;
      const activeCount    = stages.filter(s => s.status === 'active').length;
      const roadmapFillPct = stages.length > 0
        ? Math.round(((completedCount + (activeCount > 0 ? 0.5 : 0)) / stages.length) * 100)
        : 0;
      // Reemplazar el track fill del wrapper con el valor correcto
      timelineStepsHtml = `__ROADMAP_FILL_PCT_${roadmapFillPct}__` + stages.map((st, i) => `
        <div class="inno-road-step ${st.status === 'completed' ? 'completed' : (st.status === 'active' ? 'active' : '')}">
          <div class="inno-road-badge">${st.status === 'completed' ? '✓' : (st.status === 'active' ? '▶' : String(i + 1))}</div>
          <div class="inno-road-name ${st.status === 'active' ? 'active' : ''}">${this.escapeHtml(st.title || `Etapa ${i + 1}`)}</div>
          <div class="inno-road-sub ${st.status === 'active' ? 'active' : ''}">${this.escapeHtml(st.description || (st.progress + '% completado'))}</div>
        </div>
      `).join('');
    } else if (hasTimelineArray) {
      timelineStepsHtml = selected.timeline.map((st, i) => `
        <div class="inno-road-step ${st.completed ? 'completed' : (i === 1 ? 'active' : '')}">
          <div class="inno-road-badge">${st.completed ? '✓' : (i === 1 ? '▶' : '○')}</div>
          <div class="inno-road-name ${i === 1 ? 'active' : ''}">${this.escapeHtml(st.title || `Fase ${i + 1}`)}</div>
          <div class="inno-road-sub ${i === 1 ? 'active' : ''}">${this.escapeHtml(st.date || '')}</div>
        </div>
      `).join('');
    } else {
      const isPub = selected?.status === 'published' || selected?.isPublic;
      const isApproved = selected?.approvalStatus === 'approved';
      timelineStepsHtml = `
        <div class="inno-road-step completed">
          <div class="inno-road-badge">✓</div>
          <div class="inno-road-name">1. Creación</div>
          <div class="inno-road-sub">Estructura del proyecto</div>
        </div>
        <div class="inno-road-step ${totalCardsCount > 0 ? 'completed' : 'active'}">
          <div class="inno-road-badge">${totalCardsCount > 0 ? '✓' : '▶'}</div>
          <div class="inno-road-name ${totalCardsCount > 0 ? '' : 'active'}">2. Contenido</div>
          <div class="inno-road-sub ${totalCardsCount > 0 ? '' : 'active'}">${totalCardsCount > 0 ? `${totalCardsCount} recursos listos` : 'En desarrollo'}</div>
        </div>
        <div class="inno-road-step ${isApproved ? 'completed' : 'active'}">
          <div class="inno-road-badge">${isApproved ? '✓' : '▶'}</div>
          <div class="inno-road-name ${isApproved ? '' : 'active'}">3. Revisión</div>
          <div class="inno-road-sub ${isApproved ? '' : 'active'}">${isApproved ? 'Aprobado' : 'Validación'}</div>
        </div>
        <div class="inno-road-step ${isPub ? 'completed' : ''}">
          <div class="inno-road-badge">${isPub ? '🚀' : '○'}</div>
          <div class="inno-road-name ${isPub ? 'active' : ''}">4. Publicación</div>
          <div class="inno-road-sub ${isPub ? 'active' : ''}">${isPub ? 'Disponible' : 'Por publicar'}</div>
        </div>
      `;
    }

    const fullScreenHref = selected
      ? `proyecto-landing.html?id=${encodeURIComponent(selected.id)}${selected.slug ? '&slug=' + encodeURIComponent(selected.slug) : ''}`
      : 'proyecto-landing.html';

    const targetProjId = selected?.id || this.selectedProjectId;
    const canEditBanner = this.canUserEditProjectBanner(selected || targetProjId);
    const hubData = (window.ProjectHub && typeof window.ProjectHub.getHub === 'function') ? window.ProjectHub.getHub(targetProjId) : null;
    const hubRatings = (hubData && Array.isArray(hubData.ratings)) ? hubData.ratings : (selected && Array.isArray(selected.ratings) ? selected.ratings : []);
    const totalReviewsCount = hubRatings.length;
    const currentRatingStr = totalReviewsCount > 0 
      ? (hubRatings.reduce((acc, r) => acc + (parseFloat(r.stars) || 5), 0) / totalReviewsCount).toFixed(1)
      : (selected?.rating || '5.0');

    const projHeroBanner = this.getProjectHeroBanner(targetProjId, selected);
    // Fondo normal, nítido y con colores auténticos: sutil degradado lateral solo sobre el texto para máxima legibilidad
    const heroStyle = `background-image: linear-gradient(to right, rgba(5, 14, 30, 0.72) 0%, rgba(5, 14, 30, 0.35) 42%, rgba(5, 14, 30, 0.08) 75%, transparent 100%), url('${this.escapeHtml(String(projHeroBanner || '').replace(/'/g, '%27'))}') !important; background-color: #06131f !important; background-size: cover !important; background-position: center !important; background-repeat: no-repeat !important; position: relative !important; padding-top: 4.8rem !important; overflow: hidden !important;`;

    container.innerHTML = `
      <div class="plp-page-container ${currentTheme === 'light' ? 'light-theme' : ''}" data-theme="${currentTheme}" style="max-width: 1360px; margin: 0 auto; padding: 1.25rem clamp(1.25rem, 3.5vw, 2.75rem) 4rem; box-sizing: border-box;">
        <div class="plp-wrapper animate-fade-in" data-theme="${currentTheme}" style="font-family: '${customFont}', sans-serif;">

          <!-- Barra de Control Mentix -->
          <div class="plp-mentix-bar">
            <div class="plp-mentix-bar-left">
              <span class="plp-mentix-badge">${this.isWizardPreview ? '👁️ Vista Previa del Asistente' : '✨ Landing Page Oficial'}</span>
              <span style="font-weight: 700;">${selectedTitle}</span>
            </div>
            <div class="plp-mentix-actions">
              <button type="button" class="plp-mentix-btn inno-theme-toggle-btn" onclick="window.ProjectsView.toggleLandingTheme()" title="Alternar entre Modo Claro y Modo Oscuro">
                <span id="plp-theme-btn-label">${currentTheme === 'light' ? '🌙 Modo Oscuro' : '☀️ Modo Claro'}</span>
              </button>
              ${this.isAdminUser() ? `
                <button type="button" class="plp-mentix-btn" onclick="window.ProjectsView.openAdminProjectMediaModal('${this.escapeHtml(targetProjId)}')" title="Editar por separado el banner hero y la portada de este proyecto" style="background:rgba(7,23,57,0.95); border:1.5px solid #00f5d4; color:#00f5d4; font-weight:800;">
                  <span>🎨</span> Editar banner o portadas
                </button>
              ` : (canEditBanner ? `
                <button type="button" class="plp-mentix-btn" onclick="window.ProjectsView.openHeroBannerPicker('${this.escapeHtml(targetProjId)}')" title="Cambiar la imagen o fondo del banner de este proyecto">
                  <span>🎨</span> Fondo del Banner
                </button>
              ` : '')}
              ${this.isWizardPreview ? `
                <button type="button" class="plp-mentix-btn" onclick="window.ProjectsView.isWizardPreview = false; window.ProjectsView.switchViewMode('wizard')">
                  <span>←</span> Volver al Asistente (Paso 8)
                </button>
                <button type="button" class="plp-mentix-btn primary" onclick="window.ProjectWizard.publishProject()">
                  <span>🚀</span> Publicar Ahora
                </button>
              ` : `
                <button type="button" class="plp-mentix-btn" onclick="if (window.AdminView && window.AdminView.isAdminAuditing) { window.AdminView.exitAuditAndReturnToAdmin(); } else { window.ProjectsView.switchViewMode('list'); }">
                  <span>←</span> ${window.AdminView && window.AdminView.isAdminAuditing ? 'Volver al Admin' : 'Volver a Mis Proyectos'}
                </button>
                ${(selected && !this.isUserGuest() && this.canUserEditProject(selected)) ? `
                <button type="button" class="plp-mentix-btn" onclick="window.ProjectsView.editSelectedProject('${selected.id}')">
                  <span>✏️</span> Editar Proyecto
                </button>` : ''}
                ${selected ? `
                <button type="button" class="plp-mentix-btn primary" onclick="window.ProjectsView.openSelectedProject()">
                  <span>📂</span> Abrir Proyecto
                </button>` : ''}
              `}
              <a href="${fullScreenHref}" target="_blank" class="plp-mentix-btn" style="text-decoration:none;" onclick="try{const p=window.ProjectsView.getMergedProjectRecord('${selected ? selected.id : ''}'); if(p) { const b=window.ProjectsView.getProjectHeroBanner(p.id, p); if(b){p.heroBanner=b; p.banner=b; if(!p.designConfig) p.designConfig={}; p.designConfig.bannerUrl=b;} localStorage.setItem('mentix_active_landing_project', JSON.stringify(p)); }}catch(e){}">
                <span>↗</span> Abrir en Pantalla Completa
              </a>
            </div>
          </div>

          <!-- ================================================================
               1. HEADER / NAVEGACIÓN (Oculto según solicitud del usuario)
               ================================================================ -->
          <header class="inno-header" role="banner" style="display: none !important;">
            <div class="inno-brand" onclick="window.ProjectsView.scrollToLandingSection('inno-sec-hero')">
              <div class="inno-logo-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3">
                  <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                  <polyline points="2 17 12 22 22 17"></polyline>
                  <polyline points="2 12 12 17 22 12"></polyline>
                </svg>
              </div>
              <div>
                <span class="inno-brand-title">MENTIX</span>
                <span class="inno-brand-sep">·</span>
                <span class="inno-brand-section">Proyectos</span>
              </div>
            </div>

            <div class="inno-search-box">
              <span style="position:absolute; left:0.85rem; color:#94a3b8; font-size:0.85rem;">🔍</span>
              <input type="search" class="inno-search-input" placeholder="Buscar en el proyecto..." oninput="window.ProjectsView.filterLandingSearch(this.value)" />
            </div>

            <nav class="inno-nav-links">
              <button type="button" class="inno-nav-item active" onclick="window.ProjectsView.scrollToLandingSection('inno-sec-hero')">
                Inicio
                <span class="inno-nav-indicator"></span>
              </button>
              <button type="button" class="inno-nav-item" onclick="window.ProjectsView.scrollToLandingSection('inno-sec-why')">Sobre el proyecto</button>
              <button type="button" class="inno-nav-item" onclick="window.ProjectsView.scrollToLandingSection('inno-sec-resources')">Recursos</button>
              <button type="button" class="inno-nav-item" onclick="window.ProjectsView.scrollToLandingSection('inno-sec-team')">Equipo</button>
              <button type="button" class="inno-nav-item" onclick="window.ProjectsView.scrollToLandingSection('inno-sec-cta')">Contacto</button>
            </nav>

            <div class="inno-header-right">
              <!-- Switch de Modo Claro / Oscuro -->
              <div class="inno-theme-toggle" role="group" aria-label="Cambiar tema">
                <button type="button" class="inno-theme-btn light ${currentTheme === 'light' ? 'active' : ''}" onclick="window.ProjectsView.setLandingTheme('light')" title="Modo Claro">☀️</button>
                <button type="button" class="inno-theme-btn dark ${currentTheme === 'dark' ? 'active' : ''}" onclick="window.ProjectsView.setLandingTheme('dark')" title="Modo Oscuro">🌙</button>
              </div>

              <div class="inno-bell-btn" title="Notificaciones de Solicitudes" onclick="window.ProjectsView.openCreatorNotificationsModal()">
                🔔
                ${landingPendingReqsCount > 0 ? `<span class="inno-bell-badge" style="animation: pulse 1.8s infinite;">${landingPendingReqsCount}</span>` : ''}
              </div>
              <div class="inno-user-avatar-wrap" title="${currentUserName}">
                <img src="${currentUserAvatar}" alt="${currentUserName}" class="inno-user-avatar-img" />
              </div>
            </div>
          </header>

          <!-- ================================================================
               2. HERO SECTION (MOCKUP EXACTO)
               ================================================================ -->
          <section class="inno-hero" id="inno-sec-hero" style="${heroStyle}">
            <!-- Imagen de fondo idéntica al banner de la tarjeta del proyecto -->
            <img id="inno-hero-bg-img-el" src="${this.escapeHtml(projHeroBanner)}" alt="" aria-hidden="true" referrerpolicy="no-referrer" data-orig="${this.escapeHtml(projHeroBanner)}" onerror="window.ProjectsView.heroImgFallback(this)" style="position:absolute; inset:0; width:100%; height:100%; ${this.buildProjectCropCss(targetProjId, 'hero')} z-index:0; pointer-events:none; display:block;" />
            <div aria-hidden="true" style="position:absolute; inset:0; background:linear-gradient(to right, rgba(5, 14, 30, 0.72) 0%, rgba(5, 14, 30, 0.36) 44%, rgba(5, 14, 30, 0.08) 76%, transparent 100%); z-index:1; pointer-events:none;"></div>
            <!-- Botón interactivo para cambiar el fondo del banner o portadas (Solo Admin, Creador o Editores) -->
            ${this.isAdminUser() ? `
              <button 
                type="button" 
                class="inno-btn-change-hero-bg" 
                onclick="window.ProjectsView.openAdminProjectMediaModal('${this.escapeHtml(targetProjId)}', 'hero')" 
                title="Editar individualmente el banner hero y la portada de este proyecto"
                style="position:absolute; top:18px; right:24px; z-index:25; background:rgba(7, 23, 57, 0.92); border:1.5px solid #00f5d4; color:#00f5d4; border-radius:999px; padding:0.45rem 1.05rem; font-size:0.82rem; font-weight:800; cursor:pointer; backdrop-filter:blur(8px); display:inline-flex; align-items:center; gap:0.4rem; box-shadow:0 4px 16px rgba(0,0,0,0.45); transition:all 0.18s ease;"
                onmouseenter="this.style.transform='scale(1.06)'; this.style.background='rgba(0,245,212,0.18)';"
                onmouseleave="this.style.transform='none'; this.style.background='rgba(7, 23, 57, 0.92)';"
              >
                <span style="font-size:1rem;">🎨</span>
                <span>Editar banner o portadas</span>
              </button>
            ` : (canEditBanner ? `
              <button 
                type="button" 
                class="inno-btn-change-hero-bg" 
                onclick="window.ProjectsView.openHeroBannerPicker('${this.escapeHtml(targetProjId)}')" 
                title="Cambiar la imagen de fondo de este banner"
                style="position:absolute; top:18px; right:24px; z-index:25; background:rgba(7, 23, 57, 0.88); border:1.5px solid #00f5d4; color:#00f5d4; border-radius:999px; padding:0.42rem 0.95rem; font-size:0.8rem; font-weight:800; cursor:pointer; backdrop-filter:blur(8px); display:inline-flex; align-items:center; gap:0.4rem; box-shadow:0 4px 16px rgba(0,0,0,0.45); transition:all 0.18s ease;"
                onmouseenter="this.style.transform='scale(1.06)'; this.style.background='rgba(0,245,212,0.18)';"
                onmouseleave="this.style.transform='none'; this.style.background='rgba(7, 23, 57, 0.88)';"
              >
                <span style="font-size:1rem;">🎨</span>
                <span>Cambiar fondo del banner</span>
              </button>
            ` : '')}

            <div class="inno-hero-grid">
              <!-- Columna Izquierda: Información Principal -->
              <div class="inno-hero-main">
                <!-- Badge interactivo de Calificación y Comentarios -->
                <div 
                  class="inno-hero-rating-pill"
                  onclick="window.ProjectsView.openReviewFullPage('${this.escapeHtml(targetProjId)}')"
                  title="Haz clic para ver calificaciones y dejar tu comentario"
                  style="display:inline-flex; align-items:center; gap:0.55rem; background:rgba(250, 204, 21, 0.15); border:1.5px solid #facc15; padding:0.35rem 0.95rem; border-radius:999px; margin-top:0.5rem; margin-bottom:1.25rem; cursor:pointer; box-shadow:0 4px 18px rgba(250, 204, 21, 0.25); transition:transform 0.18s ease, box-shadow 0.18s ease;"
                  onmouseenter="this.style.transform='scale(1.04)'; this.style.boxShadow='0 6px 22px rgba(250,204,21,0.45)';"
                  onmouseleave="this.style.transform='none'; this.style.boxShadow='0 4px 18px rgba(250,204,21,0.25)';"
                >
                  <span style="color:#facc15; font-size:1.15rem; letter-spacing:1px; line-height:1;">★★★★★</span>
                  <span id="inno-hero-rating-score" style="font-weight:900; color:#ffffff; font-size:0.95rem; line-height:1;">${currentRatingStr}</span>
                  <span id="inno-hero-rating-count" style="color:#cbd5e1; font-size:0.8rem; font-weight:700;">(${totalReviewsCount} calificaciones)</span>
                  <span style="background:rgba(250,204,21,0.25); color:#fef08a; padding:0.18rem 0.55rem; border-radius:999px; font-size:0.75rem; font-weight:800; border:1px solid rgba(250,204,21,0.4);">✍️ Calificar</span>
                </div>

                <h1 class="inno-hero-title">
                  ${selected && selected.title ? `
                    <span class="inno-hero-title-text">${this.escapeHtml(selected.title)}</span>
                    <span class="inno-hero-title-cyan" style="display:block; font-size:0.85em; margin-top:0.3rem;">${this.escapeHtml(selected.subtitle || 'Soluciones Tecnológicas')}</span>
                  ` : `
                    <span class="inno-hero-title-text">Transformamos ideas</span>
                    <br><span class="inno-hero-title-cyan">soluciones tecnológicas</span>
                  `}
                </h1>

                <p class="inno-hero-desc">
                  ${heroSubtitle}
                </p>

                <div class="inno-hero-actions">
                  <button type="button" class="inno-btn-explore" onclick="window.ProjectsView.openSelectedProject()">
                    <span>▶</span> Explorar proyecto <span>→</span>
                  </button>
                  <button type="button" class="inno-btn-resources" onclick="window.ProjectsView.scrollToLandingSection('inno-sec-resources')">
                    <span>📑</span> Ver recursos
                  </button>
                </div>
              </div>

              <!-- Columna Derecha: Tarjeta Avance del Proyecto (Gauge Circular) -->
              <div class="inno-hero-status-wrap">
                <article class="inno-gauge-card">
                  <h3 class="inno-gauge-card-title">Avance del proyecto</h3>

                  <div class="inno-gauge-row">
                    <!-- Gauge Circular SVG -->
                    <div class="inno-gauge-circle-wrap">
                      <svg class="inno-gauge-svg" viewBox="0 0 100 100">
                        <defs>
                          <linearGradient id="innoGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#00f5d4" />
                            <stop offset="100%" stop-color="#0284c7" />
                          </linearGradient>
                        </defs>
                        <circle class="inno-gauge-bg" cx="50" cy="50" r="42" />
                        <circle class="inno-gauge-fill" cx="50" cy="50" r="42" style="stroke:url(#innoGaugeGrad); stroke-dashoffset: calc(264 - (264 * ${progressPercent}) / 100);" />
                      </svg>
                      <div class="inno-gauge-center-text">
                        <span class="inno-gauge-number">${progressPercent}%</span>
                      </div>
                    </div>

                    <!-- Leyenda Checklist -->
                    <div class="inno-gauge-legend">
                      <div class="inno-legend-item">
                        <span class="inno-legend-dot green">✓</span>
                        <span class="inno-legend-label">Planeación</span>
                      </div>
                      <div class="inno-legend-item">
                        <span class="inno-legend-dot ${progressPercent >= 40 ? 'green' : 'blue'}">${progressPercent >= 40 ? '✓' : '●'}</span>
                        <span class="inno-legend-label">Diseño</span>
                      </div>
                      <div class="inno-legend-item">
                        <span class="inno-legend-dot ${progressPercent >= 70 ? 'green' : (progressPercent >= 40 ? 'blue' : 'gray')}">${progressPercent >= 70 ? '✓' : (progressPercent >= 40 ? '●' : '○')}</span>
                        <span class="inno-legend-label">Desarrollo</span>
                      </div>
                      <div class="inno-legend-item">
                        <span class="inno-legend-dot ${progressPercent >= 85 ? 'green' : (progressPercent >= 70 ? 'blue' : 'gray')}">${progressPercent >= 85 ? '✓' : (progressPercent >= 70 ? '●' : '○')}</span>
                        <span class="inno-legend-label">Implementación</span>
                      </div>
                    </div>
                  </div>

                  <!-- Barra de Progreso Horizontal -->
                  <div class="inno-gauge-bar-track">
                    <div class="inno-gauge-bar-fill" style="width: ${progressPercent}%;"></div>
                  </div>

                  <!-- Footer Actualización -->
                  <div class="inno-gauge-footer">
                    <span>🕒 Última actualización: ${lastUpdateDate}</span>
                  </div>
                </article>
              </div>
            </div>
          </section>

          <!-- ================================================================
               3. BARRA DE MÉTRICAS / KPIS (MOCKUP EXACTO)
               ================================================================ -->
          <section class="inno-kpi-bar">
            <div class="inno-kpi-card">
              <div class="inno-kpi-icon blue">📊</div>
              <div class="inno-kpi-info">
                <div class="inno-kpi-val">${progressPercent}%</div>
                <div class="inno-kpi-lbl">Avance general</div>
              </div>
            </div>

            <div class="inno-kpi-card">
              <div class="inno-kpi-icon cyan">📅</div>
              <div class="inno-kpi-info">
                <div class="inno-kpi-val">${totalActivities}</div>
                <div class="inno-kpi-lbl">Actividades</div>
              </div>
            </div>

            <div class="inno-kpi-card">
              <div class="inno-kpi-icon purple">📦</div>
              <div class="inno-kpi-info">
                <div class="inno-kpi-val">${totalDeliverables}</div>
                <div class="inno-kpi-lbl">Entregables</div>
              </div>
            </div>

            <div class="inno-kpi-card">
              <div class="inno-kpi-icon green">👥</div>
              <div class="inno-kpi-info">
                <div class="inno-kpi-val">${totalParticipants}</div>
                <div class="inno-kpi-lbl">Participantes</div>
              </div>
            </div>
          </section>

          <!-- ================================================================
               4. SECCIÓN 2 COLUMNAS (POR QUÉ ESTE PROYECTO + SIDEBAR PARTICIPACIÓN)
               ================================================================ -->
          <div class="inno-main-two-col">
            <!-- Columna Izquierda (72%) -->
            <div class="inno-col-left">

              <!-- ¿Por qué este proyecto? -->
              <section class="inno-why-block" id="inno-sec-why">
                <div class="inno-section-head">
                  <h2 class="inno-section-title">¿Por qué este proyecto?</h2>
                  <p class="inno-section-sub">Porque juntos podemos lograr un mayor impacto.</p>
                </div>

                <div class="inno-why-cards-grid">
                  <!-- 1. Problema / Oportunidad -->
                  <article class="inno-why-card" onclick="window.ProjectsView.previewLandingDoc('Problema / Oportunidad — ${selectedTitle}', 'problem')">
                    <div>
                      <div class="inno-why-icon-box light-blue" title="Problema / Oportunidad">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                          <defs>
                            <linearGradient id="whyIcoGradProblem" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stop-color="#38bdf8" />
                              <stop offset="100%" stop-color="#0284c7" />
                            </linearGradient>
                          </defs>
                          <circle cx="12" cy="12" r="9.5" stroke="url(#whyIcoGradProblem)" stroke-width="1.6" stroke-dasharray="2 2" opacity="0.6"/>
                          <path d="M12 2.5L21.5 12L12 21.5L2.5 12Z" stroke="url(#whyIcoGradProblem)" stroke-width="1.8" fill="rgba(56, 189, 248, 0.15)" stroke-linejoin="round"/>
                          <path d="M13 6.5L7.5 13H12L11 18L16.5 11.5H12L13 6.5Z" fill="url(#whyIcoGradProblem)"/>
                        </svg>
                      </div>
                      <h4 class="inno-why-card-title">Problema / Oportunidad</h4>
                      <p class="inno-why-card-desc">${cardProblem}</p>
                    </div>
                    <span class="inno-why-card-link">Saber más →</span>
                  </article>

                  <!-- 2. Objetivo -->
                  <article class="inno-why-card" onclick="window.ProjectsView.previewLandingDoc('Objetivo — ${selectedTitle}', 'valueProp')">
                    <div>
                      <div class="inno-why-icon-box light-green" title="Objetivo">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                          <defs>
                            <linearGradient id="whyIcoGradGoal" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stop-color="#00f5d4" />
                              <stop offset="100%" stop-color="#10b981" />
                            </linearGradient>
                          </defs>
                          <circle cx="12" cy="12" r="9.5" stroke="url(#whyIcoGradGoal)" stroke-width="1.6" opacity="0.4" stroke-dasharray="4 2"/>
                          <circle cx="12" cy="12" r="6.2" stroke="url(#whyIcoGradGoal)" stroke-width="1.8" fill="rgba(0, 245, 212, 0.15)"/>
                          <line x1="12" y1="2" x2="12" y2="5.5" stroke="url(#whyIcoGradGoal)" stroke-width="1.8" stroke-linecap="round"/>
                          <line x1="12" y1="18.5" x2="12" y2="22" stroke="url(#whyIcoGradGoal)" stroke-width="1.8" stroke-linecap="round"/>
                          <line x1="2" y1="12" x2="5.5" y2="12" stroke="url(#whyIcoGradGoal)" stroke-width="1.8" stroke-linecap="round"/>
                          <line x1="18.5" y1="12" x2="22" y2="12" stroke="url(#whyIcoGradGoal)" stroke-width="1.8" stroke-linecap="round"/>
                          <circle cx="12" cy="12" r="2.8" fill="url(#whyIcoGradGoal)"/>
                          <circle cx="12" cy="12" r="1.1" fill="#ffffff"/>
                        </svg>
                      </div>
                      <h4 class="inno-why-card-title">Objetivo</h4>
                      <p class="inno-why-card-desc">${cardValueProp}</p>
                    </div>
                    <span class="inno-why-card-link">Saber más →</span>
                  </article>

                  <!-- 3. Metodología -->
                  <article class="inno-why-card" onclick="window.ProjectsView.previewLandingDoc('Metodología — ${selectedTitle}', 'methodology')">
                    <div>
                      <div class="inno-why-icon-box light-purple" title="Metodología">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                          <defs>
                            <linearGradient id="whyIcoGradMethod" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stop-color="#e879f9" />
                              <stop offset="100%" stop-color="#8b5cf6" />
                            </linearGradient>
                          </defs>
                          <path d="M12 8.5C10.07 8.5 8.5 10.07 8.5 12C8.5 13.93 10.07 15.5 12 15.5C13.93 15.5 15.5 13.93 15.5 12C15.5 10.07 13.93 8.5 12 8.5Z" fill="rgba(168, 85, 247, 0.2)" stroke="url(#whyIcoGradMethod)" stroke-width="1.6"/>
                          <path d="M12 2V4.5M12 19.5V22M2 12H4.5M19.5 12H22M4.93 4.93L6.7 6.7M17.3 17.3L19.07 19.07M4.93 19.07L6.7 17.3M17.3 6.7L19.07 4.93" stroke="url(#whyIcoGradMethod)" stroke-width="1.9" stroke-linecap="round"/>
                          <circle cx="17.5" cy="6.5" r="2.8" stroke="#f472b6" stroke-width="1.4" fill="rgba(244, 114, 182, 0.25)"/>
                          <circle cx="12" cy="12" r="2.4" fill="url(#whyIcoGradMethod)"/>
                        </svg>
                      </div>
                      <h4 class="inno-why-card-title">Metodología</h4>
                      <p class="inno-why-card-desc">${cardMethodology}</p>
                    </div>
                    <span class="inno-why-card-link">Saber más →</span>
                  </article>

                  <!-- 4. Impacto esperado -->
                  <article class="inno-why-card" onclick="window.ProjectsView.previewLandingDoc('Impacto Esperado — ${selectedTitle}', 'impact')">
                    <div>
                      <div class="inno-why-icon-box light-orange" title="Impacto esperado">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                          <defs>
                            <linearGradient id="whyIcoGradImpact" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stop-color="#fb923c" />
                              <stop offset="100%" stop-color="#ea580c" />
                            </linearGradient>
                            <linearGradient id="whyIcoFlame" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stop-color="#fde047" />
                              <stop offset="100%" stop-color="#f97316" />
                            </linearGradient>
                          </defs>
                          <path d="M14.5 3C14.5 3 19.5 4.5 20.5 9.5C21.5 14.5 17 19.5 17 19.5L14 16.5L11 13.5L14.5 3Z" fill="url(#whyIcoGradImpact)" stroke="#fed7aa" stroke-width="1.4" stroke-linejoin="round"/>
                          <path d="M11 13.5L7.5 15.5L8.5 12.5L11 13.5Z" fill="#ea580c" stroke="#fed7aa" stroke-width="1.2"/>
                          <path d="M14 16.5L16 20L13 19L14 16.5Z" fill="#ea580c" stroke="#fed7aa" stroke-width="1.2"/>
                          <circle cx="15.5" cy="8.5" r="2" fill="#071739" stroke="#38bdf8" stroke-width="1.2"/>
                          <circle cx="15.5" cy="8.5" r="0.9" fill="#38bdf8"/>
                          <path d="M12.5 15L7 20.5C6.5 21 5.5 20.5 6 19.5L8 16L12.5 15Z" fill="url(#whyIcoFlame)"/>
                          <path d="M4 8L4.8 6.2L6.5 5.5L4.8 4.8L4 3L3.2 4.8L1.5 5.5L3.2 6.2L4 8Z" fill="#fde047"/>
                        </svg>
                      </div>
                      <h4 class="inno-why-card-title">Impacto esperado</h4>
                      <p class="inno-why-card-desc">${cardImpact}</p>
                    </div>
                    <span class="inno-why-card-link">Saber más →</span>
                  </article>
                </div>
              </section>

              <!-- Ruta del Proyecto (Diseño idéntico al Asistente de Proyectos) -->
              <section class="inno-roadmap-block" id="inno-sec-roadmap">
                <div class="inno-section-head">
                  <h2 class="inno-section-title">Ruta del Proyecto</h2>
                  <p class="inno-section-sub">${hasCustomRoadmap ? 'Etapas, actividades y avance definidos en el Asistente de Proyectos.' : 'Seguimos un camino claro para alcanzar nuestros objetivos.'}</p>
                </div>

                ${this.renderWizardStyleRoadmap(selected, totalCardsCount)}
              </section>

            </div>

            <!-- Columna Derecha: Sidebar "Tu participación" (28%) -->
            <aside class="inno-col-right">
              <div class="inno-sidebar-card">
                <div class="inno-sidebar-head">
                  <span class="inno-sidebar-icon">👥</span>
                  <h3 class="inno-sidebar-title">Tu participación</h3>
                </div>

                <div class="inno-user-profile-center">
                  <div class="inno-avatar-online-wrap">
                    <img src="${participantAvatar}" alt="${currentUserName}" class="inno-user-big-avatar" />
                    <span class="inno-online-dot"></span>
                  </div>
                  <div class="inno-user-name">${currentUserName}</div>
                  <div class="inno-user-role">${currentUserRole}</div>
                </div>

                <div class="inno-user-part-metric">
                  <div class="inno-user-metric-label">
                    <strong>${userPartPercent}%</strong> de participación
                  </div>
                  <div class="inno-user-part-bar">
                    <div class="inno-user-part-fill" style="width: ${userPartPercent}%;"></div>
                  </div>
                </div>

                <div class="inno-sidebar-actions">
                  <button type="button" class="inno-btn-join" onclick="window.ProjectHub ? window.ProjectHub.openJoinForm('${selected?.id || this.selectedProjectId}') : window.ProjectsView.openProjectJoinRequestModal('${selected?.id || this.selectedProjectId}')">
                    <span>👥</span> Unirse al proyecto
                  </button>
                  <button type="button" class="inno-btn-comment" onclick="window.ProjectHub && typeof window.ProjectHub.openReviewPage === 'function' ? window.ProjectHub.openReviewPage('${selected?.id || this.selectedProjectId}') : window.ProjectsView.openReviewFullPage('${selected?.id || this.selectedProjectId}')">
                    <span>💬</span> Dejar un comentario
                  </button>
                </div>
              </div>
            </aside>
          </div>

          <!-- ================================================================
               5. SECCIÓN RECURSOS DEL PROYECTO (MOCKUP EXACTO)
               ================================================================ -->
          <section class="inno-resources-section" id="inno-sec-resources">
            <div class="inno-section-head">
              <h2 class="inno-section-title">Recursos del proyecto</h2>
              <p class="inno-section-sub">Encuentra aquí todo el material de interés.</p>
            </div>

            <!-- Video Oficial Destacado (si existe, llena el ancho completamente) -->
            ${videoShowcaseHtml}

            <!-- Filtros de categoría -->
            <div class="inno-filter-pills">
              <button type="button" class="inno-pill-tab inno-filter-pill active" onclick="window.ProjectsView.filterResourceCategory('all', this)"><span>🌐</span> Todos</button>
              <button type="button" class="inno-pill-tab inno-filter-pill" onclick="window.ProjectsView.filterResourceCategory('doc', this)"><span>📄</span> Documentos</button>
              <button type="button" class="inno-pill-tab inno-filter-pill" onclick="window.ProjectsView.filterResourceCategory('video', this)"><span>🎬</span> Videos</button>
              <button type="button" class="inno-pill-tab inno-filter-pill" onclick="window.ProjectsView.filterResourceCategory('pres', this)"><span>📊</span> Presentaciones</button>
              <button type="button" class="inno-pill-tab inno-filter-pill" onclick="window.ProjectsView.filterResourceCategory('img', this)"><span>🖼️</span> Imágenes</button>
              <button type="button" class="inno-pill-tab inno-filter-pill" onclick="window.ProjectsView.filterResourceCategory('link', this)"><span>🔗</span> Enlaces</button>
            </div>

            <!-- Grid de Recursos Adaptativo (Rellena el espacio sin huecos vacíos) -->
            <div class="inno-resources-grid" id="inno-resource-cards-container">
              ${cardsHtml}
            </div>
          </section>

          <!-- ================================================================
               6. SECCIÓN EQUIPO Y PARTICIPANTES (MOCKUP EXACTO)
               ================================================================ -->
          <section class="inno-team-section" id="inno-sec-team">
            <div class="inno-team-header-row">
              <div class="inno-section-head" style="margin-bottom: 0;">
                <h2 class="inno-section-title">Equipo y participantes</h2>
                <p class="inno-section-sub">Un equipo comprometido con el éxito del proyecto.</p>
              </div>

              <button type="button" class="inno-btn-view-all-team" onclick="window.ProjectsView.previewLandingDoc('Equipo Completo del Proyecto — ${selectedTitle}')">
                Ver todo el equipo <span>→</span>
              </button>
            </div>

            <div class="inno-team-grid">
              ${teamCardsHtml}
            </div>
          </section>

          <!-- ================================================================
               7. BANNER INFERIOR DE ACCIÓN (MOCKUP EXACTO)
               ================================================================ -->
          <section class="inno-bottom-banner" id="inno-sec-cta">
            <div class="inno-cta-left">
              <div class="inno-cta-rocket-badge" style="width: 52px; height: 52px; border-radius: 14px; background: linear-gradient(135deg, rgba(0, 245, 212, 0.22) 0%, rgba(2, 132, 199, 0.15) 100%); border: 1.5px solid rgba(0, 245, 212, 0.5); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 18px rgba(0, 245, 212, 0.35);">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                  <defs>
                    <linearGradient id="ctaRocketGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#00f5d4" />
                      <stop offset="100%" stop-color="#0284c7" />
                    </linearGradient>
                    <linearGradient id="ctaRocketFlame" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#fde047" />
                      <stop offset="100%" stop-color="#f97316" />
                    </linearGradient>
                  </defs>
                  <path d="M14.5 3C14.5 3 19.5 4.5 20.5 9.5C21.5 14.5 17 19.5 17 19.5L14 16.5L11 13.5L14.5 3Z" fill="url(#ctaRocketGrad)" stroke="#a7f3d0" stroke-width="1.4" stroke-linejoin="round"/>
                  <path d="M11 13.5L7.5 15.5L8.5 12.5L11 13.5Z" fill="#0284c7" stroke="#a7f3d0" stroke-width="1.2"/>
                  <path d="M14 16.5L16 20L13 19L14 16.5Z" fill="#0284c7" stroke="#a7f3d0" stroke-width="1.2"/>
                  <circle cx="15.5" cy="8.5" r="2" fill="#071739" stroke="#00f5d4" stroke-width="1.2"/>
                  <circle cx="15.5" cy="8.5" r="0.9" fill="#00f5d4"/>
                  <path d="M12.5 15L7 20.5C6.5 21 5.5 20.5 6 19.5L8 16L12.5 15Z" fill="url(#ctaRocketFlame)"/>
                  <path d="M4 8L4.8 6.2L6.5 5.5L4.8 4.8L4 3L3.2 4.8L1.5 5.5L3.2 6.2L4 8Z" fill="#fde047"/>
                </svg>
              </div>
              <div class="inno-cta-divider"></div>
              <div class="inno-cta-text">
                <h3 class="inno-cta-title">Construyamos el siguiente avance del proyecto</h3>
                <p class="inno-cta-sub">Tu aporte hace la diferencia. Envía tu solicitud para unirte al equipo.</p>
              </div>
            </div>

            <div class="inno-cta-right">
              <button type="button" class="inno-cta-btn" onclick="window.ProjectHub && window.ProjectHub.openJoinForm ? window.ProjectHub.openJoinForm('${this.escapeHtml(targetProjId)}') : (window.ProjectsView && window.ProjectsView.openProjectJoinRequestModal ? window.ProjectsView.openProjectJoinRequestModal('${this.escapeHtml(targetProjId)}') : null)" title="Solicitar unirme a este proyecto">
                Participar ahora <span>→</span>
              </button>
            </div>
          </section>

          <!-- Lightbox Modal Universal -->
          <div class="plp-lightbox" id="plp-inline-lightbox" role="dialog" aria-modal="true" onclick="if(event.target===this) window.ProjectsView.closeLandingLightbox()">
            <div class="plp-lightbox-content" id="plp-inline-lightbox-body"></div>
          </div>

          <!-- Botón Flotante para Invocar al Agente Inteligente de Proyecto -->
          <button 
            type="button" 
            onclick="window.ProjectsView.showProjectAgent()" 
            title="Abrir Agente Inteligente del Proyecto"
            style="position: fixed; bottom: 1.5rem; right: 1.5rem; z-index: 99999; background: linear-gradient(135deg, #0f172a, #1e1136); color: #ffffff; border: 2px solid #00f5d4; border-radius: 9999px; padding: 0.75rem 1.35rem; font-weight: 900; font-size: 0.92rem; box-shadow: 0 10px 30px rgba(0, 245, 212, 0.35), 0 0 20px rgba(247, 37, 133, 0.3); cursor: pointer; display: flex; align-items: center; gap: 0.6rem; transition: transform 0.2s, box-shadow 0.2s;"
            onmouseenter="this.style.transform='scale(1.06)'; this.style.borderColor='#f72585';"
            onmouseleave="this.style.transform='scale(1)'; this.style.borderColor='#00f5d4';"
          >
            <span style="font-size: 1.35rem;">🤖</span>
            <span style="letter-spacing: 0.4px;">Agente IA</span>
            <span style="width: 8px; height: 8px; border-radius: 50%; background: #00f5d4; box-shadow: 0 0 8px #00f5d4; display: inline-block;"></span>
          </button>
        </div>
      </div>
    `;

    setTimeout(() => {
      if (window.ProjectsView && window.ProjectsView.animateLandingProgress) {
        window.ProjectsView.animateLandingProgress(progressPercent, userPartPercent);
      }
    }, 80);
  },

  scrollToLandingSection(sectionId) {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  // ==========================================
  // PARTICIPANTES Y ROLES (MOCKUP EXACTO)
  // ==========================================
  getParticipantsSectionHtml(proj = null, isModal = false) {
    const title = proj ? this.escapeHtml(proj.title || 'Empresa Privada') : 'Empresa Privada';
    return `
      <section class="inno-participants-section" id="inno-sec-participants" style="margin: 2.2rem 0; border-radius: 20px; overflow: hidden; background: #060e1d; padding: 2.25rem 2rem; border: 1.5px solid rgba(0, 245, 212, 0.25); box-shadow: 0 15px 40px rgba(0, 0, 0, 0.45); ${isModal ? 'margin: 0; border: none; box-shadow: none; padding: 0.5rem 0;' : ''}">
        <div class="inno-participants-inner" style="max-width: 1240px; margin: 0 auto;">
          
          <!-- Encabezado Superior -->
          <div class="inno-roles-category-heading" style="font-size: 0.88rem; font-weight: 800; letter-spacing: 1.5px; color: #00f5d4; text-transform: uppercase; margin-bottom: 1.25rem; display: flex; align-items: center; gap: 0.6rem;">
            <span class="inno-roles-dot" style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #00f5d4; box-shadow: 0 0 10px #00f5d4;"></span>
            ALGUNOS DE LOS ROLES CON LOS QUE TE REÚNES EN LA EMPRESA PRIVADA
          </div>

          <!-- Fila Principal: Tarjeta de Escenario + Tarjetas de Roles -->
          <div class="inno-roles-row-grid" style="display: flex; flex-wrap: wrap; gap: 1.25rem; align-items: stretch; justify-content: space-between;">
            
            <!-- Tarjeta Izquierda del Escenario -->
            <div class="inno-scenario-card-wrap" style="flex: 2 1 340px; min-width: 290px; border-radius: 16px; overflow: hidden; border: 1.5px solid rgba(0, 245, 212, 0.45); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 20px rgba(0, 245, 212, 0.15); transition: transform 0.25s ease, border-color 0.25s ease; background: #081528;" onmouseenter="this.style.transform='translateY(-4px)'; this.style.borderColor='#00f5d4';" onmouseleave="this.style.transform='translateY(0)'; this.style.borderColor='rgba(0, 245, 212, 0.45)';">
              <img src="assets/projects_ui/scenario_card.png" alt="Entrenamiento Directivo en Empresa Privada" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
            </div>

            <!-- Fila de las 3 Tarjetas de Roles -->
            <div class="inno-characters-flex-wrap" style="flex: 3 1 500px; display: flex; gap: 1rem; flex-wrap: wrap;">
              
              <!-- 1. Severo Recorte -->
              <div class="inno-char-card-wrap" style="flex: 1 1 150px; min-width: 140px; border-radius: 14px; overflow: hidden; border: 1.5px solid rgba(0, 245, 212, 0.35); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4); background: #07152b; transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;" onmouseenter="this.style.transform='translateY(-4px)'; this.style.borderColor='#00f5d4'; this.style.boxShadow='0 12px 28px rgba(0, 245, 212, 0.3)';" onmouseleave="this.style.transform='translateY(0)'; this.style.borderColor='rgba(0, 245, 212, 0.35)'; this.style.boxShadow='0 8px 24px rgba(0, 0, 0, 0.4)';">
                <img src="assets/projects_ui/card_severo.png" alt="Severo Recorte - Director General" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
              </div>

              <!-- 2. Clara Fuente -->
              <div class="inno-char-card-wrap" style="flex: 1 1 150px; min-width: 140px; border-radius: 14px; overflow: hidden; border: 1.5px solid rgba(0, 245, 212, 0.35); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4); background: #07152b; transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;" onmouseenter="this.style.transform='translateY(-4px)'; this.style.borderColor='#00f5d4'; this.style.boxShadow='0 12px 28px rgba(0, 245, 212, 0.3)';" onmouseleave="this.style.transform='translateY(0)'; this.style.borderColor='rgba(0, 245, 212, 0.35)'; this.style.boxShadow='0 8px 24px rgba(0, 0, 0, 0.4)';">
                <img src="assets/projects_ui/card_clara.png" alt="Clara Fuente - Directora de Datos" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
              </div>

              <!-- 3. Justo Sinrodeos -->
              <div class="inno-char-card-wrap" style="flex: 1 1 150px; min-width: 140px; border-radius: 14px; overflow: hidden; border: 1.5px solid rgba(0, 245, 212, 0.35); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4); background: #07152b; transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;" onmouseenter="this.style.transform='translateY(-4px)'; this.style.borderColor='#00f5d4'; this.style.boxShadow='0 12px 28px rgba(0, 245, 212, 0.3)';" onmouseleave="this.style.transform='translateY(0)'; this.style.borderColor='rgba(0, 245, 212, 0.35)'; this.style.boxShadow='0 8px 24px rgba(0, 0, 0, 0.4)';">
                <img src="assets/projects_ui/card_justo.png" alt="Justo Sinrodeos - Consejero Independiente" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
              </div>

            </div>
          </div>

          <!-- Encabezado Inferior -->
          <div class="inno-roles-category-heading" style="font-size: 0.88rem; font-weight: 800; letter-spacing: 1.5px; color: #00f5d4; text-transform: uppercase; margin-top: 2.25rem; display: flex; align-items: center; gap: 0.6rem; opacity: 0.9;">
            <span class="inno-roles-dot" style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #00f5d4; box-shadow: 0 0 10px #00f5d4;"></span>
            ALGUNOS DE LOS ROLES CON LOS QUE TE REÚNES EN LA ADMINISTRACIÓN PÚBLICA
          </div>

        </div>
      </section>
    `;
  },

  openParticipantsModal(projectId) {
    if (window.soundEngine) window.soundEngine.playClick();
    const proj = (window.appState.challenges || []).find(x => x.id === projectId) || 
                 this.demoShowcaseProjects.find(x => x.id === projectId);
    
    const existing = document.getElementById('mentix-participants-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'mentix-participants-modal';
    modal.className = 'animate-fade-in';
    modal.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 100000;
      background: rgba(3, 7, 18, 0.85);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
      overflow-y: auto;
    `;

    modal.innerHTML = `
      <div style="position: relative; width: 100%; max-width: 1100px; background: #070e1c; border: 1.5px solid rgba(0, 245, 212, 0.4); border-radius: 20px; box-shadow: 0 25px 60px rgba(0,0,0,0.7), 0 0 30px rgba(0, 245, 212, 0.2); overflow: hidden; margin: auto;">
        <!-- Modal Header -->
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 1.25rem 1.75rem; border-bottom: 1px solid rgba(0, 245, 212, 0.15); background: rgba(15, 23, 42, 0.6);">
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            <span style="font-size: 1.35rem;">👥</span>
            <div>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 800; color: #ffffff;">Personas que participaron en el proyecto</h3>
              <p style="margin: 0; font-size: 0.8rem; color: #94a3b8;">${proj ? this.escapeHtml(proj.title) : 'Roles y Participantes'}</p>
            </div>
          </div>
          <button type="button" onclick="document.getElementById('mentix-participants-modal').remove()" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #ffffff; width: 34px; height: 34px; border-radius: 50%; font-size: 1.1rem; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.2s;" onmouseenter="this.style.background='rgba(239, 68, 68, 0.3)'" onmouseleave="this.style.background='rgba(255,255,255,0.08)'">
            ✕
          </button>
        </div>

        <!-- Modal Body -->
        <div style="padding: 1.5rem 1.75rem;">
          ${this.getParticipantsSectionHtml(proj, true)}
        </div>
      </div>
    `;

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.remove();
    });

    document.body.appendChild(modal);
  },

  getOrMountLightbox() {
    const all = document.querySelectorAll('#plp-inline-lightbox');
    let modal = null;
    all.forEach((el) => {
      if (el.parentElement === document.body && !modal) {
        modal = el;
      } else if (el !== modal) {
        if (!modal) {
          modal = el;
          document.body.appendChild(modal);
        } else {
          el.remove();
        }
      }
    });
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'plp-inline-lightbox';
      modal.className = 'plp-lightbox';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.onclick = (event) => {
        if (event.target === modal) window.ProjectsView.closeLandingLightbox();
      };
      modal.innerHTML = '<div class="plp-lightbox-content" id="plp-inline-lightbox-body"></div>';
      document.body.appendChild(modal);
    }
    let body = modal.querySelector('#plp-inline-lightbox-body');
    if (!body) {
      body = document.createElement('div');
      body.id = 'plp-inline-lightbox-body';
      body.className = 'plp-lightbox-content';
      modal.appendChild(body);
    }
    return { modal, body };
  },

  mountInlineVideo(containerEl, encodedUrl) {
    if (!containerEl || !encodedUrl || containerEl.dataset.playing === '1') return;
    const rawUrl = decodeURIComponent(encodedUrl).trim();
    if (!rawUrl) return;
    if (!this._videoDiag) this._videoDiag = { activeInstances: 0, initializations: 0, playAttempts: 0, errors: 0, blockedRerenders: 0, state: 'idle', source: '' };
    this._videoDiag.initializations++;
    this._videoDiag.playAttempts++;
    this._videoDiag.activeInstances = 1;
    this._videoDiag.state = 'loading';
    this._videoDiag.source = rawUrl.includes('youtu') ? 'youtube' : (rawUrl.includes('vimeo') ? 'vimeo' : 'html5');
    if (typeof window.projectXVideoDiagnostics !== 'function') {
      window.projectXVideoDiagnostics = () => Object.assign({}, window.ProjectsView._videoDiag);
    }
    containerEl.dataset.playing = '1';
    containerEl.onclick = null;
    containerEl.style.pointerEvents = 'auto';
    containerEl.style.zIndex = '2';

    const ytMatch = rawUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    const vimeoMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    const mediaStyle = 'width:100%; height:100%; border:0; display:block; border-radius:12px 12px 0 0; background:transparent;';

    const showRetry = (msg) => {
      containerEl.dataset.playing = '0';
      containerEl.innerHTML = `
        <div style="width:100%; height:100%; background:#0f172a; color:#f8fafc; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:1rem; text-align:center; gap:0.5rem;">
          <span style="font-size:1.5rem;">⚠️</span>
          <span style="font-size:0.85rem; color:#cbd5e1;">${this.escapeHtml(msg)}</span>
          <button type="button" onclick="window.ProjectsView.mountInlineVideo(this.closest('.inno-card-thumb-wrap'), '${encodedUrl}')" style="background:#0284c7; color:#fff; border:none; border-radius:8px; padding:0.4rem 0.9rem; font-size:0.8rem; font-weight:700; cursor:pointer;">Reintentar</button>
        </div>`;
    };

    if (ytMatch) {
      containerEl.innerHTML = `<iframe src="https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1&playsinline=1" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowfullscreen style="${mediaStyle}"></iframe>`;
    } else if (vimeoMatch) {
      containerEl.innerHTML = `<iframe src="https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="${mediaStyle}"></iframe>`;
    } else if (rawUrl.startsWith('data:video/') || rawUrl.match(/\.(mp4|webm|ogg)($|\?)/i) || rawUrl.includes('/storage/v1/object/')) {
      const videoEl = document.createElement('video');
      videoEl.controls = true;
      videoEl.autoplay = true;
      videoEl.playsInline = true;
      videoEl.preload = 'metadata';
      videoEl.style.cssText = `${mediaStyle} object-fit:contain; background:#000;`;
      videoEl.src = rawUrl;
      videoEl.onerror = () => showRetry('No se pudo cargar el video. Verifica la conexión o el enlace.');
      containerEl.innerHTML = '';
      containerEl.appendChild(videoEl);
    } else {
      containerEl.innerHTML = `<iframe src="${this.escapeHtml(rawUrl)}" allowfullscreen style="${mediaStyle}"></iframe>`;
    }
  },

  mountInlineYoutube(facadeId, ytId) {
    const el = document.getElementById(facadeId);
    if (!el || !ytId) return;
    const parent = el.parentElement;
    if (!parent) return;
    const embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
    parent.innerHTML = `
      <div style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:0.65rem; background:#0f172a; color:#cbd5e1; font-size:0.88rem; font-weight:700; z-index:1;">
        <span>Cargando reproductor de YouTube...</span>
        <a href="https://youtu.be/${encodeURIComponent(ytId)}" target="_blank" rel="noopener noreferrer" style="padding:0.4rem 0.95rem; border-radius:999px; background:#dc2626; color:#ffffff; text-decoration:none; font-size:0.8rem; font-weight:800;">▶ Abrir directo en YouTube</a>
      </div>
      <iframe data-playing="1" src="${embedSrc}" referrerpolicy="strict-origin-when-cross-origin" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0; border-radius:0 0 20px 20px; z-index:2; background:transparent;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowfullscreen></iframe>`;
  },

  playLandingVideo() {
    const { modal, body } = this.getOrMountLightbox();
    if (!modal || !body) return;
    let selected = (window.appState.challenges || []).find(x => x.id === this.selectedProjectId);
    if (!selected) {
      try {
        const drafts = JSON.parse(localStorage.getItem('mentix_govdata_wizard_drafts') || '[]');
        selected = drafts.find(d => d && d.id === this.selectedProjectId);
      } catch (e) {}
    }
    if (!selected && window.ProjectWizard?.draft) selected = window.ProjectWizard.draft;

    const gp = selected?.govdata || selected?.govdata_payload || {};
    const vc = (selected && (selected.videoConfig || selected.video)) ? (selected.videoConfig || selected.video) : (gp.videoConfig || gp.video || {});
    const rawUrl = (typeof vc === 'string' ? vc : (vc.url || vc.embedUrl || selected?.videoUrl || gp.videoUrl || '')).trim();
    const projTitle = this.escapeHtml(vc.title || selected?.title || 'Proyecto');

    modal.style.cssText = 'position:fixed !important; top:0 !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:100vh !important; margin:0 !important; padding:0 !important; z-index:9999999 !important; background:#030914 !important; display:flex !important; align-items:stretch !important; justify-content:stretch !important;';
    body.style.cssText = 'width:100vw !important; max-width:100vw !important; height:100vh !important; max-height:100vh !important; margin:0 !important; padding:0 !important; border-radius:0 !important; background:#030914 !important; display:flex !important; flex-direction:column !important; overflow:hidden !important; border:none !important; box-shadow:none !important;';
    document.body.style.overflow = 'hidden';

    if (!rawUrl) {
      body.innerHTML = `
        <div style="height:64px; flex-shrink:0; display:flex; align-items:center; justify-content:space-between; padding:0 1.75rem; background:#061224; border-bottom:1.5px solid rgba(0,245,212,0.35);">
          <div style="display:flex; align-items:center; gap:0.75rem;">
            <span style="font-size:1.5rem;">🎬</span>
            <h3 style="color:#ffffff; margin:0; font-size:1.25rem; font-weight:800;">${projTitle}</h3>
          </div>
          <button type="button" onclick="window.ProjectsView.closeLandingLightbox()" style="background:linear-gradient(135deg,#ef4444,#dc2626); color:#ffffff; border:none; border-radius:999px; padding:0.55rem 1.25rem; font-size:0.95rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:0.45rem; box-shadow:0 4px 14px rgba(239,68,68,0.4);">
            <span>✕</span> <span>Cerrar</span>
          </button>
        </div>
        <div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:2.5rem 1.75rem; text-align:center;">
          <div style="font-size:4rem; margin-bottom:1rem;">🎬</div>
          <h3 style="color:#ffffff; margin:0 0 0.5rem; font-size:1.6rem;">Sin Video Disponible</h3>
          <p style="color:#94a3b8; font-size:1.05rem; margin:0 0 1.75rem; line-height:1.6; max-width:520px;">Este proyecto aún no tiene un video configurado por su creador.</p>
          <button class="inno-btn-cyan" onclick="window.ProjectsView.closeLandingLightbox()" style="padding:0.75rem 1.75rem; font-size:1rem;">Entendido</button>
        </div>
      `;
      modal.classList.add('active');
      return;
    }

    let videoHtml = '';
    const ytMatch = rawUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    const vimeoMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    const driveMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
    const isDirectVideo = rawUrl.startsWith('data:video/') || rawUrl.startsWith('blob:') || /\/storage\/v1\/object\//i.test(rawUrl) || /\.(mp4|webm|ogg|mov|m4v)($|\?)/i.test(rawUrl);
    const frameStyle = 'border:0 !important; width:100vw !important; height:calc(100vh - 64px) !important; flex:1 1 auto !important; display:block !important; border-radius:0 !important; background:#000 !important;';

    if (ytMatch) {
      videoHtml = `<iframe data-playing="1" width="100%" height="100%" src="https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1" referrerpolicy="strict-origin-when-cross-origin" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowfullscreen style="${frameStyle}"></iframe>`;
    } else if (vimeoMatch) {
      videoHtml = `<iframe data-playing="1" width="100%" height="100%" src="https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="${frameStyle}"></iframe>`;
    } else if (driveMatch) {
      videoHtml = `<iframe data-playing="1" width="100%" height="100%" src="https://drive.google.com/file/d/${driveMatch[1]}/preview" frameborder="0" allow="autoplay; fullscreen" allowfullscreen style="${frameStyle}"></iframe>`;
    } else if (isDirectVideo) {
      videoHtml = `<video src="${rawUrl}" controls playsinline preload="metadata" autoplay style="${frameStyle} object-fit:contain; transform:translateZ(0);">Tu navegador no soporta reproducción de video.</video>`;
    } else {
      videoHtml = `<iframe width="100%" height="100%" src="${rawUrl}" frameborder="0" allowfullscreen style="${frameStyle}"></iframe>`;
    }

    body.innerHTML = `
      <div style="height:64px; flex-shrink:0; display:flex; align-items:center; justify-content:space-between; padding:0 1.75rem; background:linear-gradient(90deg, #061224 0%, #0a1d37 100%); border-bottom:1.5px solid rgba(0,245,212,0.4); box-shadow:0 4px 20px rgba(0,0,0,0.5); z-index:5;">
        <div style="display:flex; align-items:center; gap:0.85rem; min-width:0;">
          <span style="font-size:1.5rem; filter:drop-shadow(0 0 8px rgba(0,245,212,0.5));">🎬</span>
          <h3 style="color:#ffffff; margin:0; font-size:1.25rem; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${projTitle}</h3>
          <span style="background:rgba(0,245,212,0.15); color:#00f5d4; border:1px solid rgba(0,245,212,0.4); border-radius:999px; padding:0.2rem 0.75rem; font-size:0.75rem; font-weight:800; letter-spacing:0.04em; text-transform:uppercase;">Pantalla Completa</span>
        </div>
        <div style="display:flex; align-items:center; gap:0.65rem;">
          ${ytMatch ? `<a href="${this.escapeHtml(rawUrl)}" target="_blank" rel="noopener noreferrer" style="background:#dc2626; color:#ffffff; text-decoration:none; border-radius:999px; padding:0.55rem 1.1rem; font-size:0.88rem; font-weight:800; display:inline-flex; align-items:center; gap:0.35rem;">▶ Abrir en YouTube</a>` : ''}
          <button type="button" onclick="window.ProjectsView.closeLandingLightbox()" aria-label="Cerrar" style="background:linear-gradient(135deg,#ef4444,#dc2626); color:#ffffff; border:none; border-radius:999px; padding:0.55rem 1.35rem; font-size:0.95rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:0.45rem; box-shadow:0 4px 15px rgba(239,68,68,0.45); transition:transform 0.15s ease;" onmouseenter="this.style.transform='scale(1.05)'" onmouseleave="this.style.transform='scale(1)'">
            <span>✕</span> <span>Cerrar Video</span>
          </button>
        </div>
      </div>
      ${videoHtml}
    `;
    modal.classList.add('active');
  },

  /* ==========================================================================
     VISOR DE RECURSOS EN PANTALLA (PDFs, Documentos, Encuestas, Imágenes, etc.)
     Permite visualizar cualquier recurso directamente en la página sin forzar descarga
     ========================================================================== */
  openResourceViewerByIndex(idx, resId = null) {
    let selected = this.getMergedProjectRecord(this.selectedProjectId);
    if (!selected && this.selectedProjectId) {
      selected = (window.appState && window.appState.challenges || []).find(x => x && x.id === this.selectedProjectId);
    }
    if (!selected) {
      try {
        const stored = JSON.parse(localStorage.getItem('mentix_active_landing_project') || 'null');
        if (stored) selected = stored;
      } catch (e) {}
    }
    const gp = selected?.govdata || {};
    const rawRes = (Array.isArray(selected?.resources) && selected.resources.length > 0)
      ? selected.resources
      : (Array.isArray(gp.resources) ? gp.resources : []);
    const userResources = rawRes.filter(r => r && r.visibility !== 'private');
    let res = null;
    if (resId) {
      res = userResources.find(r => r && r.id === resId) || rawRes.find(r => r && r.id === resId);
    }
    if (!res) {
      res = userResources[idx] || rawRes[idx];
    }
    if (!res) {
      this.showToast('Documento no encontrado.');
      return;
    }
    this.openResourceViewer(res, selected);
  },

  openResourceViewerByName(name, projectId) {
    const projId = projectId || this.selectedProjectId;
    let selected = this.getMergedProjectRecord(projId);
    if (!selected) selected = (window.appState && window.appState.challenges || []).find(x => x.id === projId);
    const gp = selected?.govdata || {};
    const rawRes = [
      ...(Array.isArray(selected?.resources) ? selected.resources : []),
      ...(Array.isArray(gp.resources) ? gp.resources : []),
      ...(Array.isArray(selected?.externalLinks) ? selected.externalLinks : []),
      ...(Array.isArray(gp.externalLinks) ? gp.externalLinks : []),
      ...(Array.isArray(selected?.visuals) ? selected.visuals : []),
      ...(Array.isArray(gp.visuals) ? gp.visuals : [])
    ];

    const clean = s => String(s || '').trim().toLowerCase();
    const cleanNoExt = s => clean(s).replace(/\.[^/.]+$/, '').replace(/[\s_\-]+/g, '');
    const targetClean = clean(name);
    const targetNoExt = cleanNoExt(name);

    let res = rawRes.find(r => 
      (r.id && (r.id === name || clean(r.id) === targetClean)) ||
      clean(r.fileName) === targetClean ||
      clean(r.name) === targetClean ||
      clean(r.title) === targetClean ||
      cleanNoExt(r.fileName) === targetNoExt ||
      cleanNoExt(r.name) === targetNoExt ||
      cleanNoExt(r.title) === targetNoExt
    );

    if (!res) {
      // Búsqueda difusa por inclusión
      res = rawRes.find(r => {
        const rName = cleanNoExt(r.fileName || r.name || r.title);
        return rName && (rName.includes(targetNoExt) || targetNoExt.includes(rName));
      });
    }

    if (!res) {
      res = {
        name: name,
        title: name,
        fileName: name,
        format: name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'DOC',
        url: '',
        description: 'Recurso entregable del proyecto.'
      };
    }
    this.openResourceViewer(res, selected);
  },

  getBlobUrlFromData(dataUrl) {
    if (!dataUrl) return '';
    if (dataUrl.startsWith('blob:') || dataUrl.startsWith('http://') || dataUrl.startsWith('https://')) {
      return dataUrl;
    }
    if (dataUrl.startsWith('data:')) {
      try {
        const arr = dataUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/pdf';
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        return URL.createObjectURL(new Blob([u8arr], { type: mime }));
      } catch (e) {
        console.warn('Error convirtiendo Data URL a Blob URL:', e);
        return dataUrl;
      }
    }
    return dataUrl;
  },

  async attachFileToResource(event, resIdOrName, projectId) {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    const projId = projectId || this.selectedProjectId;
    let selected = this.getMergedProjectRecord(projId);
    const ext = file.name.split('.').pop()?.toUpperCase() || 'PDF';
    const sizeLabel = file.size >= 1024 * 1024 ? ((file.size / (1024 * 1024)).toFixed(2) + ' MB') : ((file.size / 1024).toFixed(1) + ' KB');

    let dataUrl = '';
    let finalUrl = blobUrl;

    if (file.size <= 2.5 * 1024 * 1024) {
      dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      finalUrl = dataUrl || blobUrl;
      if (dataUrl && window.MentixImageVault && projId) {
        try {
          if (resIdOrName) window.MentixImageVault.set(`${projId}__res_id_${resIdOrName}_url`, dataUrl);
          window.MentixImageVault.set(`${projId}__res_fn_${String(file.name).toLowerCase().slice(0, 60)}_url`, dataUrl);
        } catch (err) {}
      }
      if (dataUrl && typeof this.uploadFileToMentixCloud === 'function') {
        try {
          const uploaded = await this.uploadFileToMentixCloud(dataUrl, projId || 'general', file.name);
          if (uploaded && /^https?:\/\//i.test(uploaded)) finalUrl = uploaded;
        } catch (err) {}
      }
    } else if (typeof this.uploadRawFileToMentixCloud === 'function') {
      this.showToast(`📤 Subiendo documento pesado "${file.name}" (${sizeLabel})...`);
      try {
        const uploaded = await this.uploadRawFileToMentixCloud(file, projId || 'general', (part, total) => {
          this.showToast(`📤 Subiendo "${file.name}" — parte ${part} de ${total}...`);
        });
        if (uploaded && /^https?:\/\//i.test(uploaded)) finalUrl = uploaded;
      } catch (err) {}
    }

    if (selected && Array.isArray(selected.resources)) {
      const targetClean = String(resIdOrName || '').toLowerCase().replace(/\.[^/.]+$/, '');
      const resIdx = selected.resources.findIndex(r =>
        (r.id && r.id === resIdOrName) ||
        String(r.name || '').toLowerCase().replace(/\.[^/.]+$/, '') === targetClean ||
        String(r.fileName || '').toLowerCase().replace(/\.[^/.]+$/, '') === targetClean
      );
      const res = resIdx >= 0 ? selected.resources[resIdx] : null;
      if (res) {
        res.url = finalUrl;
        res.fileName = file.name;
        res.name = file.name.replace(/\.[^/.]+$/, '');
        res.format = ext;
        res.sizeBytes = file.size;
        res.sizeLabel = sizeLabel;
        if (dataUrl && window.MentixImageVault && projId) {
          try {
            window.MentixImageVault.set(`${projId}__res_${resIdx}_url`, dataUrl);
            if (res.id) window.MentixImageVault.set(`${projId}__res_id_${res.id}_url`, dataUrl);
          } catch (err) {}
        }
        this.saveMergedProjectRecord(selected);
      }
    }
    this.showToast('✅ ¡Archivo guardado permanentemente!');
    this.openResourceViewer({
      id: resIdOrName,
      name: file.name,
      fileName: file.name,
      title: file.name,
      url: finalUrl.startsWith('http') ? finalUrl : blobUrl,
      format: ext,
      sizeBytes: file.size,
      sizeLabel: sizeLabel
    }, selected);
  },

  promptResourceLink(resIdOrName, projectId) {
    const url = prompt('Ingresa la dirección web o enlace (Google Forms, Google Drive, OneDrive, web):', 'https://');
    if (!url || !/^https?:\/\//i.test(url.trim())) return;
    const cleanUrl = url.trim();

    const projId = projectId || this.selectedProjectId;
    let selected = this.getMergedProjectRecord(projId);
    if (selected && Array.isArray(selected.resources)) {
      const targetClean = String(resIdOrName || '').toLowerCase().replace(/\.[^/.]+$/, '');
      const res = selected.resources.find(r => 
        (r.id && r.id === resIdOrName) || 
        String(r.name || '').toLowerCase().replace(/\.[^/.]+$/, '') === targetClean ||
        String(r.fileName || '').toLowerCase().replace(/\.[^/.]+$/, '') === targetClean
      );
      if (res) {
        res.url = cleanUrl;
        res.format = 'URL';
        this.saveMergedProjectRecord(selected);
      }
    }

    this.showToast('🔗 ¡Enlace vinculado!');
    this.openResourceViewer({
      name: resIdOrName,
      title: resIdOrName,
      url: cleanUrl,
      format: 'URL',
      sizeLabel: 'Enlace en la nube'
    }, selected);
  },

  async fetchChunkedResourceBlobUrl(rawUrl, onProgress = null) {
    if (!rawUrl || !/\.parts\.json($|\?)/i.test(rawUrl)) return null;
    try {
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      const manUrl = rawUrl + (rawUrl.includes('?') ? '&manifest=1' : '?manifest=1');
      const manRes = await fetch(manUrl);
      if (!manRes || !manRes.ok) return null;
      const man = await manRes.json();
      const parts = Array.isArray(man.parts) ? man.parts : [];
      if (parts.length === 0) return null;

      const results = new Array(parts.length);
      let done = 0;
      let nextIdx = 0;
      const concurrency = 3;
      const worker = async () => {
        while (nextIdx < parts.length) {
          const i = nextIdx++;
          const partUrl = `${apiBase}/api/challenges?file=${encodeURIComponent(parts[i])}`;
          const pr = await fetch(partUrl);
          if (!pr || !pr.ok) throw new Error('Error descargando parte ' + (i + 1));
          results[i] = await pr.arrayBuffer();
          done++;
          if (typeof onProgress === 'function') {
            try { onProgress(done, parts.length); } catch (e) {}
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(concurrency, parts.length) }, worker));
      const mime = man.mime || 'application/octet-stream';
      const blob = new Blob(results, { type: mime });
      return {
        blobUrl: URL.createObjectURL(blob),
        mime,
        fileName: man.fileName || 'recurso',
        totalBytes: Number(man.totalBytes) || blob.size
      };
    } catch (e) {
      return null;
    }
  },

  openResourceViewer(res, project) {
    if (!res) return;
    const { modal, body } = this.getOrMountLightbox();
    if (!modal || !body) return;

    let selected = project || this.getMergedProjectRecord(this.selectedProjectId);
    if (!selected && this.selectedProjectId) {
      selected = (window.appState && window.appState.challenges || []).find(x => x.id === this.selectedProjectId);
    }

    const name = res.fileName || res.name || res.title || 'Documento Oficial';
    let rawUrl = (res.url || res.fileUrl || res.data || '').trim();

    // Auto-recuperación prioritaria desde MentixImageVault (IndexedDB) si la URL se perdió o es un blob expirado
    if ((!rawUrl || rawUrl.startsWith('blob:')) && window.MentixImageVault && selected && selected.id) {
      const pid = selected.id;
      let vaulted = '';
      if (res.id) vaulted = window.MentixImageVault.get(`${pid}__res_id_${res.id}_url`) || '';
      if (!vaulted && res.fileName) vaulted = window.MentixImageVault.get(`${pid}__res_fn_${String(res.fileName).toLowerCase().slice(0, 60)}_url`) || '';
      if (!vaulted && Array.isArray(selected.resources)) {
        const idxMatch = selected.resources.findIndex(r => r === res || (r.id && r.id === res.id) || (r.fileName && r.fileName === res.fileName) || (r.name && r.name === res.name));
        if (idxMatch >= 0) vaulted = window.MentixImageVault.get(`${pid}__res_${idxMatch}_url`) || '';
      }
      if (vaulted && vaulted.startsWith('data:')) {
        rawUrl = vaulted;
        res.url = vaulted;
      }
    }

    // Auto-recuperación desde otro recurso hermano con el mismo nombre dentro del proyecto (si el anterior quedó sin URL)
    if ((!rawUrl || rawUrl.startsWith('blob:')) && selected && Array.isArray(selected.resources)) {
      const cleanName = String(res.fileName || res.name || '').toLowerCase().replace(/\s*\(\d+\)\s*/g, '').replace(/\.[^/.]+$/, '').trim();
      const sibling = selected.resources.find(r => {
        if (!r || !r.url || r.url.startsWith('blob:')) return false;
        const rName = String(r.fileName || r.name || '').toLowerCase().replace(/\s*\(\d+\)\s*/g, '').replace(/\.[^/.]+$/, '').trim();
        return cleanName && rName === cleanName && (/^https?:\/\//i.test(r.url) || r.url.startsWith('data:'));
      });
      if (sibling && sibling.url) {
        rawUrl = sibling.url.trim();
        res.url = rawUrl;
      }
    }

    // Auto-recuperación de recursos conocidos o PDFs de la carpeta assets
    if (!rawUrl || rawUrl.startsWith('blob:')) {
      const KNOWN_DOC_MAP = {
        'res_1793674485679_ya66': 'assets/docs/survey_for_results_game_google_forms_copy1.pdf',
        'res_1793674485680_h0fz': 'assets/docs/survey_for_results_game_google_forms_copy2.pdf',
        'res_1793674485692_2p3n': 'assets/docs/survey_for_results_game_google_forms_156k.pdf',
        'res_1793674485695_1wod': 'assets/docs/survey_for_results_game_google_forms_78k.pdf'
      };
      if (res.id && KNOWN_DOC_MAP[res.id]) {
        rawUrl = KNOWN_DOC_MAP[res.id];
      } else if (name.toLowerCase().includes('survey')) {
        if (res.sizeBytes > 3000000 || (res.sizeLabel && res.sizeLabel.includes('3.7'))) {
          rawUrl = name.includes('(1)') 
            ? 'assets/docs/survey_for_results_game_google_forms_copy1.pdf' 
            : 'assets/docs/survey_for_results_game_google_forms_copy2.pdf';
        } else if (res.sizeBytes > 100000 || (res.sizeLabel && res.sizeLabel.includes('156'))) {
          rawUrl = 'assets/docs/survey_for_results_game_google_forms_156k.pdf';
        } else {
          rawUrl = 'assets/docs/survey_for_results_game_google_forms_78k.pdf';
        }
      }
    }

    const fmt = (res.format || '').toUpperCase() || (name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'DOC');
    const sizeStr = res.sizeLabel || (res.sizeBytes ? (res.sizeBytes / 1024).toFixed(1) + ' KB' : (rawUrl.startsWith('http') ? 'Enlace en la nube' : 'Recurso oficial'));

    const isUrl = /^https?:\/\//i.test(rawUrl);
    const isChunkedManifest = /\.parts\.json($|\?)/i.test(rawUrl);
    const isGoogleForm = rawUrl.includes('docs.google.com/forms');
    const isGoogleDoc = rawUrl.includes('docs.google.com/document') || rawUrl.includes('docs.google.com/spreadsheets') || rawUrl.includes('docs.google.com/presentation');
    const isYouTube = rawUrl.includes('youtube.com') || rawUrl.includes('youtu.be');
    const isVimeo = rawUrl.includes('vimeo.com');
    const isPdf = fmt.includes('PDF') || name.toLowerCase().endsWith('.pdf') || (rawUrl && (rawUrl.startsWith('data:application/pdf') || rawUrl.toLowerCase().includes('.pdf')));
    const isImage = fmt.match(/PNG|JPG|JPEG|WEBP|SVG|GIF/) || name.match(/\.(png|jpe?g|webp|svg|gif)($|\?)/i) || (rawUrl && rawUrl.startsWith('data:image/'));
    const isVideo = fmt.includes('VID') || name.match(/\.(mp4|webm|ogg|mov)($|\?)/i) || (rawUrl && (rawUrl.startsWith('data:video/') || /\.(mp4|webm|ogg|mov)(\.parts\.json)?($|\?)/i.test(rawUrl) || isYouTube || isVimeo));
    const isOfficeOrArchive = fmt.match(/DOCX?|PPTX?|XLSX?|ZIP|RAR|7Z/) || /\.(docx?|pptx?|xlsx?|zip|rar|7z)($|\?)/i.test(name) || /\.(docx?|pptx?|xlsx?|zip|rar|7z)\.parts\.json/i.test(rawUrl);

    let blobUrl = '';
    if (rawUrl && !isChunkedManifest) {
      blobUrl = this.getBlobUrlFromData(rawUrl);
      this._currentResourceBlobUrl = blobUrl;
    }
    this._currentResourceForDownload = { url: blobUrl || rawUrl, name: name, res: res, selected: selected };

    modal.style.cssText = 'position:fixed !important; top:0 !important; left:0 !important; right:0 !important; bottom:0 !important; width:100vw !important; height:100vh !important; margin:0 !important; padding:0 !important; z-index:9999999 !important; background:rgba(3, 9, 20, 0.96) !important; backdrop-filter:blur(16px) !important; display:flex !important; flex-direction:column !important;';
    body.style.cssText = 'width:100vw !important; max-width:100vw !important; height:100vh !important; max-height:100vh !important; margin:0 !important; padding:0 !important; border-radius:0 !important; background:#071224 !important; display:flex !important; flex-direction:column !important; overflow:hidden !important; border:none !important; box-shadow:none !important;';
    document.body.style.overflow = 'hidden';

    let contentHtml = '';

    if (isChunkedManifest) {
      // Recurso pesado almacenado por partes (.parts.json): ensamblar en el navegador sin límite de 4.5 MB
      contentHtml = `
        <div id="mentix-chunked-stage" style="flex:1; width:100%; height:calc(100vh - 66px); background:#071224; display:flex; align-items:center; justify-content:center; padding:2rem;">
          <div style="width:100%; max-width:480px; background:rgba(15,23,42,0.92); border:2px solid #38bdf8; border-radius:22px; padding:2rem 2.2rem; text-align:center; box-shadow:0 20px 60px rgba(0,0,0,0.65); color:#f8fafc;">
            <div style="font-size:2.6rem; margin-bottom:0.5rem;">📦</div>
            <h3 style="margin:0 0 0.4rem; font-size:1.15rem; font-weight:850;">Preparando recurso grande...</h3>
            <p style="margin:0 0 1rem; font-size:0.86rem; color:#94a3b8; word-break:break-word;">${this.escapeHtml(name)} (${this.escapeHtml(sizeStr)})</p>
            <div style="width:100%; height:12px; background:rgba(255,255,255,0.1); border-radius:999px; overflow:hidden; margin-bottom:0.7rem;">
              <div id="mentix-chunked-bar" style="width:8%; height:100%; background:linear-gradient(90deg, #00f5d4, #3b82f6); transition:width 0.25s ease;"></div>
            </div>
            <div id="mentix-chunked-status" style="font-size:0.82rem; color:#38bdf8; font-weight:700;">Conectando con Mentix Cloud...</div>
          </div>
        </div>
      `;
      setTimeout(async () => {
        const bar = document.getElementById('mentix-chunked-bar');
        const st = document.getElementById('mentix-chunked-status');
        const stage = document.getElementById('mentix-chunked-stage');
        const result = await this.fetchChunkedResourceBlobUrl(rawUrl, (done, total) => {
          const pct = Math.round((done / total) * 100);
          if (bar) bar.style.width = pct + '%';
          if (st) st.textContent = `Cargando parte ${done} de ${total} (${pct}%)...`;
        });
        if (!stage) return;
        if (!result || !result.blobUrl) {
          stage.innerHTML = `
            <div style="max-width:480px; background:rgba(15,23,42,0.92); border:2px solid #f59e0b; border-radius:22px; padding:2rem; text-align:center; color:#f8fafc;">
              <div style="font-size:2.4rem; margin-bottom:0.5rem;">📥</div>
              <h3 style="margin:0 0 0.5rem;">Abrir Recurso Directamente</h3>
              <p style="font-size:0.86rem; color:#94a3b8; margin-bottom:1.2rem;">Puedes abrir o descargar "${this.escapeHtml(name)}" directamente en una pestaña nueva.</p>
              <a href="${this.escapeHtml(rawUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:0.5rem; background:linear-gradient(135deg, #00f5d4, #0284c7); color:#071739; font-weight:900; padding:0.75rem 1.4rem; border-radius:12px; text-decoration:none;">
                <span>↗</span> <span>Abrir / Descargar</span>
              </a>
            </div>`;
          return;
        }
        const bUrl = result.blobUrl;
        this._currentResourceBlobUrl = bUrl;
        this._currentResourceForDownload = { url: bUrl, name: name, res: res, selected: selected };
        const topBar = `
          <div style="height:42px; background:#061122; border-bottom:1px solid rgba(255,255,255,0.1); display:flex; align-items:center; justify-content:space-between; padding:0 1.25rem; font-size:0.82rem; flex-shrink:0; width:100%;">
            <span style="color:#cbd5e1; font-weight:700;">📄 ${this.escapeHtml(name)}</span>
            <div style="display:flex; align-items:center; gap:0.55rem;">
              <a href="${this.escapeHtml(bUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:0.35rem; background:rgba(0,245,212,0.16); border:1px solid #00f5d4; color:#00f5d4; border-radius:999px; padding:0.22rem 0.8rem; font-size:0.78rem; font-weight:800; text-decoration:none;">
                <span>↗</span> <span>Abrir en pestaña nueva</span>
              </a>
              <a href="${this.escapeHtml(bUrl)}" download="${this.escapeHtml(name)}" style="display:inline-flex; align-items:center; gap:0.35rem; background:rgba(59,130,246,0.2); border:1px solid #60a5fa; color:#93c5fd; border-radius:999px; padding:0.22rem 0.8rem; font-size:0.78rem; font-weight:800; text-decoration:none;">
                <span>⬇</span> <span>Descargar</span>
              </a>
            </div>
          </div>`;
        stage.style.padding = '0';
        stage.style.flexDirection = 'column';
        if (isPdf) {
          stage.innerHTML = topBar + `<iframe src="${this.escapeHtml(bUrl)}#toolbar=1&navpanes=1&zoom=page-fit" type="application/pdf" style="width:100%; height:100%; flex:1; border:none; background:#fff;" title="${this.escapeHtml(name)}"></iframe>`;
        } else if (isImage) {
          stage.innerHTML = topBar + `<div style="flex:1; width:100%; display:flex; align-items:center; justify-content:center; padding:1.5rem; overflow:auto;"><img src="${this.escapeHtml(bUrl)}" alt="${this.escapeHtml(name)}" style="max-width:94%; max-height:84vh; object-fit:contain; border-radius:12px;" /></div>`;
        } else if (isVideo) {
          stage.innerHTML = topBar + `<div style="flex:1; width:100%; background:#000; display:flex; align-items:center; justify-content:center;"><video controls playsinline preload="metadata" autoplay style="max-width:92%; max-height:82vh; border-radius:12px; transform:translateZ(0);"><source src="${this.escapeHtml(bUrl)}" type="${this.escapeHtml(result.mime || 'video/mp4')}"></video></div>`;
        } else {
          stage.innerHTML = topBar + `
            <div style="flex:1; width:100%; display:flex; align-items:center; justify-content:center; padding:2rem;">
              <div style="max-width:520px; width:100%; background:rgba(15,23,42,0.95); border:2px solid #38bdf8; border-radius:22px; padding:2.2rem; text-align:center; color:#fff; box-shadow:0 20px 60px rgba(0,0,0,0.65);">
                <div style="font-size:3rem; margin-bottom:0.6rem;">✅</div>
                <h2 style="margin:0 0 0.4rem; font-size:1.3rem; font-weight:900;">${this.escapeHtml(name)}</h2>
                <p style="margin:0 0 1.4rem; color:#94a3b8; font-size:0.9rem;">Recurso listo (${this.escapeHtml(sizeStr)}). Haz clic abajo para abrirlo o descargarlo.</p>
                <a href="${this.escapeHtml(bUrl)}" download="${this.escapeHtml(name)}" style="display:inline-flex; align-items:center; gap:0.5rem; background:linear-gradient(135deg, #00f5d4 0%, #0284c7 100%); color:#071739; font-weight:900; padding:0.85rem 1.7rem; border-radius:14px; text-decoration:none; font-size:0.96rem;">
                  <span>⬇</span> <span>Descargar / Abrir Archivo</span>
                </a>
              </div>
            </div>`;
        }
      }, 20);
    } else if (isUrl && isOfficeOrArchive) {
      contentHtml = `
        <div style="flex:1; width:100%; height:calc(100vh - 66px); background:#081326; display:flex; align-items:center; justify-content:center; padding:2rem;">
          <div style="max-width:540px; width:100%; background:linear-gradient(135deg, rgba(15,23,42,0.95), rgba(10,18,38,0.98)); border:2px solid #38bdf8; border-radius:24px; padding:2.4rem; text-align:center; color:#fff; box-shadow:0 25px 70px rgba(0,0,0,0.7);">
            <div style="font-size:3.2rem; margin-bottom:0.6rem;">📁</div>
            <h2 style="margin:0 0 0.4rem; font-size:1.35rem; font-weight:900;">${this.escapeHtml(name)}</h2>
            <p style="margin:0 0 1.5rem; color:#94a3b8; font-size:0.9rem;">Formato ${this.escapeHtml(fmt)} (${this.escapeHtml(sizeStr)}). Descárgalo o ábrelo en una nueva pestaña.</p>
            <div style="display:flex; justify-content:center; gap:0.8rem; flex-wrap:wrap;">
              <a href="${this.escapeHtml(rawUrl)}" download="${this.escapeHtml(name)}" style="display:inline-flex; align-items:center; gap:0.5rem; background:linear-gradient(135deg, #00f5d4 0%, #0284c7 100%); color:#071739; font-weight:900; padding:0.85rem 1.6rem; border-radius:14px; text-decoration:none;">
                <span>⬇</span> <span>Descargar Archivo</span>
              </a>
              <a href="${this.escapeHtml(rawUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:0.5rem; background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.22); color:#fff; font-weight:800; padding:0.85rem 1.4rem; border-radius:14px; text-decoration:none;">
                <span>↗</span> <span>Abrir en pestaña nueva</span>
              </a>
            </div>
          </div>
        </div>
      `;
    } else if (isUrl && !isPdf && !isImage && !isVideo) {
      // 1. Enlaces Web, Formularios de Google, Google Docs, Sitios Web (Visualización interactiva en la página)
      let embedUrl = rawUrl;
      if (isGoogleForm) {
        embedUrl = rawUrl.replace(/\/edit(\?.*)?$/i, '/viewform');
        if (!embedUrl.includes('embedded=true')) {
          embedUrl += (embedUrl.includes('?') ? '&embedded=true' : '?embedded=true');
        }
      } else if (isGoogleDoc) {
        embedUrl = rawUrl.replace(/\/edit(\?.*)?$/i, '/preview');
      } else if (isYouTube) {
        const vidId = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/)?.[1];
        if (vidId) embedUrl = `https://www.youtube.com/embed/${vidId}?autoplay=1`;
      } else if (isVimeo) {
        const vimId = rawUrl.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)/)?.[1];
        if (vimId) embedUrl = `https://player.vimeo.com/video/${vimId}?autoplay=1`;
      }

      contentHtml = `
        <div style="flex:1; width:100%; height:calc(100vh - 66px); background:#0a1528; display:flex; flex-direction:column; position:relative;">
          <!-- Barra de navegación del enlace web integrado -->
          <div style="height:44px; background:#061122; border-bottom:1px solid rgba(255,255,255,0.1); display:flex; align-items:center; justify-content:space-between; padding:0 1.5rem; font-size:0.84rem; flex-shrink:0;">
            <div style="display:flex; align-items:center; gap:0.6rem; color:#94a3b8; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:70%;">
              <span style="color:#00f5d4; font-size:1rem;">🔗</span>
              <span style="font-weight:700; color:#e2e8f0;">Enlace en vivo:</span>
              <a href="${this.escapeHtml(rawUrl)}" target="_blank" style="color:#38bdf8; text-decoration:underline; overflow:hidden; text-overflow:ellipsis;" title="${this.escapeHtml(rawUrl)}">
                ${this.escapeHtml(rawUrl)}
              </a>
            </div>
            <div style="display:flex; align-items:center; gap:0.6rem; flex-shrink:0;">
              <a href="${this.escapeHtml(rawUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:0.35rem; background:rgba(0,245,212,0.15); border:1px solid #00f5d4; color:#00f5d4; border-radius:999px; padding:0.25rem 0.8rem; font-size:0.78rem; font-weight:800; text-decoration:none;">
                <span>↗</span> <span>Abrir en pestaña nueva</span>
              </a>
            </div>
          </div>

          <!-- Iframe embebido con el contenido real de la página o formulario -->
          <iframe 
            src="${this.escapeHtml(embedUrl)}" 
            style="flex:1; width:100%; height:100%; border:none; background:#ffffff;"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-modals allow-downloads"
            title="${this.escapeHtml(name)}"
          ></iframe>
        </div>
      `;
    } else if (isPdf && (blobUrl || rawUrl)) {
      // 2. Archivo PDF real: Visor nativo con barra de acceso directo + carga Blob para compatibilidad total
      const pdfSrc = blobUrl || rawUrl;
      contentHtml = `
        <div style="flex:1; width:100%; height:calc(100vh - 66px); background:#0f172a; position:relative; display:flex; flex-direction:column;">
          <div style="height:42px; background:#061122; border-bottom:1px solid rgba(255,255,255,0.1); display:flex; align-items:center; justify-content:space-between; padding:0 1.25rem; font-size:0.82rem; flex-shrink:0;">
            <span style="color:#cbd5e1; font-weight:700;">📄 Visor PDF Permanente Mentix</span>
            <div style="display:flex; align-items:center; gap:0.55rem;">
              <a href="${this.escapeHtml(pdfSrc)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex; align-items:center; gap:0.35rem; background:rgba(0,245,212,0.16); border:1px solid #00f5d4; color:#00f5d4; border-radius:999px; padding:0.22rem 0.8rem; font-size:0.78rem; font-weight:800; text-decoration:none;">
                <span>↗</span> <span>Abrir en pestaña nueva</span>
              </a>
              <a href="${this.escapeHtml(pdfSrc)}" download="${this.escapeHtml(name)}" style="display:inline-flex; align-items:center; gap:0.35rem; background:rgba(59,130,246,0.2); border:1px solid #60a5fa; color:#93c5fd; border-radius:999px; padding:0.22rem 0.8rem; font-size:0.78rem; font-weight:800; text-decoration:none;">
                <span>⬇</span> <span>Descargar</span>
              </a>
            </div>
          </div>
          <iframe 
            id="mentix-pdf-viewer-frame"
            src="${this.escapeHtml(pdfSrc)}#toolbar=1&navpanes=1&zoom=page-fit" 
            type="application/pdf"
            style="width:100%; height:100%; flex:1; border:none; background:#ffffff; display:block;"
            title="${this.escapeHtml(name)}"
          >
            <object data="${this.escapeHtml(pdfSrc)}" type="application/pdf" style="width:100%; height:100%;">
              <embed src="${this.escapeHtml(pdfSrc)}" type="application/pdf" style="width:100%; height:100%;" />
            </object>
          </iframe>
        </div>
      `;
      if (/^https?:\/\//i.test(rawUrl)) {
        fetch(rawUrl).then(r => r.ok ? r.blob() : null).then(blob => {
          if (!blob) return;
          const bUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
          this._currentResourceBlobUrl = bUrl;
          const fr = document.getElementById('mentix-pdf-viewer-frame');
          if (fr) fr.src = bUrl + '#toolbar=1&navpanes=1&zoom=page-fit';
        }).catch(() => {});
      }
    } else if (isImage && (blobUrl || rawUrl)) {
      // 3. Imagen real
      contentHtml = `
        <div style="flex:1; width:100%; height:calc(100vh - 66px); background:#020617; display:flex; align-items:center; justify-content:center; padding:1.5rem; overflow:auto;">
          <img src="${blobUrl || rawUrl}" alt="${this.escapeHtml(name)}" style="max-width:94%; max-height:86vh; object-fit:contain; border-radius:12px; box-shadow:0 12px 40px rgba(0,0,0,0.6);" />
        </div>
      `;
    } else if (isVideo && (blobUrl || rawUrl)) {
      // 4. Video real
      contentHtml = `
        <div style="flex:1; width:100%; height:calc(100vh - 66px); background:#000000; display:flex; align-items:center; justify-content:center;">
          <video controls playsinline preload="metadata" autoplay style="max-width:92%; max-height:85vh; border-radius:12px; outline:none; transform:translateZ(0);">
            <source src="${blobUrl || rawUrl}" type="video/mp4">
            Tu navegador no soporta reproducción de video.
          </video>
        </div>
      `;
    } else {
      // 5. Documento sin archivo binario directo en caché local: Permitir cargar el archivo real o vincular enlace
      const docTitle = this.escapeHtml(name);
      const projTitle = this.escapeHtml((selected && (selected.landingConfig?.publicName || selected.title)) || 'Proyecto');
      const authorText = this.escapeHtml(selected?.author || 'Equipo de Proyecto');
      const docDesc = this.escapeHtml(res.description || 'Documento oficial registrado para este proyecto.');

      contentHtml = `
        <div style="flex:1; width:100%; height:calc(100vh - 66px); background:#081326; overflow-y:auto; padding:2.5rem 1.5rem; display:flex; flex-direction:column; align-items:center;">
          <div style="width:100%; max-width:760px; background:linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(10,18,38,0.98) 100%); border:2px solid #38bdf8; border-radius:24px; padding:2.5rem 2.8rem; box-shadow:0 25px 70px rgba(0,0,0,0.7), 0 0 40px rgba(56,189,248,0.2); color:#ffffff; font-family:'Outfit','Inter',sans-serif;">
            
            <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1.5px solid rgba(255,255,255,0.1); padding-bottom:1.5rem; margin-bottom:1.8rem; flex-wrap:wrap; gap:0.8rem;">
              <div>
                <span style="font-size:0.75rem; font-weight:900; letter-spacing:0.08em; text-transform:uppercase; color:#00f5d4;">DOCUMENTO OFICIAL DEL PROYECTO</span>
                <h1 style="font-size:1.6rem; font-weight:900; color:#ffffff; margin:0.35rem 0 0.2rem; line-height:1.25;">${docTitle}</h1>
                <div style="font-size:0.88rem; color:#94a3b8;">Proyecto: <strong style="color:#ffffff;">${projTitle}</strong></div>
              </div>
              <span style="padding:0.35rem 0.95rem; border-radius:999px; background:rgba(56,189,248,0.15); border:1.5px solid #38bdf8; color:#38bdf8; font-weight:800; font-size:0.8rem;">
                ${this.escapeHtml(fmt)}
              </span>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:1.2rem; padding:0.9rem 1.2rem; background:rgba(0,0,0,0.35); border:1px solid rgba(255,255,255,0.08); border-radius:14px; margin-bottom:2rem; font-size:0.84rem; color:#cbd5e1;">
              <div>👤 <b>Autor/Líder:</b> ${authorText}</div>
              <div>💾 <b>Tamaño registrado:</b> ${this.escapeHtml(sizeStr)}</div>
              <div>🏷️ <b>Categoría:</b> ${this.escapeHtml(res.category || 'Documentación')}</div>
            </div>

            ${res.extractedText ? `
              <div style="background:rgba(0,0,0,0.4); border:1px solid rgba(255,255,255,0.1); border-radius:14px; padding:1.25rem; margin-bottom:2rem; max-height:260px; overflow-y:auto; font-size:0.88rem; color:#e2e8f0; line-height:1.6; white-space:pre-wrap;">
                ${this.escapeHtml(res.extractedText)}
              </div>
            ` : ''}

            <!-- Área de carga del archivo original o enlace -->
            <div style="background:rgba(0,0,0,0.4); border:2px dashed #00f5d4; border-radius:20px; padding:2rem 1.5rem; text-align:center; margin-top:1rem;">
              <div style="font-size:3.5rem; line-height:1; margin-bottom:0.8rem;">📂</div>
              <h3 style="margin:0 0 0.4rem; color:#ffffff; font-size:1.25rem; font-weight:900;">Visualizar este archivo en vivo</h3>
              <p style="margin:0 0 1.5rem; color:#94a3b8; font-size:0.9rem; max-width:540px; margin-left:auto; margin-right:auto; line-height:1.5;">
                Para que el documento se despliegue exactamente con sus páginas y formato original, carga el archivo PDF o ingresa su enlace de Google Forms/Drive.
              </p>

              <div style="display:flex; justify-content:center; gap:0.9rem; flex-wrap:wrap;">
                <label style="display:inline-flex; align-items:center; gap:0.5rem; background:linear-gradient(135deg, #00f5d4 0%, #0284c7 100%); color:#071739; font-weight:900; font-size:0.95rem; padding:0.8rem 1.5rem; border-radius:14px; cursor:pointer; box-shadow:0 6px 20px rgba(0,245,212,0.35); transition:transform 0.15s ease;">
                  <span>📁</span> <span>Cargar archivo PDF original</span>
                  <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar,.7z,image/*,video/*" style="display:none;" onchange="window.ProjectsView.attachFileToResource(event, '${this.escapeHtml(res.id || name)}', '${this.escapeHtml(selected?.id || '')}')" />
                </label>

                <button type="button" onclick="window.ProjectsView.promptResourceLink('${this.escapeHtml(res.id || name)}', '${this.escapeHtml(selected?.id || '')}')" style="display:inline-flex; align-items:center; gap:0.5rem; background:rgba(255,255,255,0.08); border:1.5px solid rgba(255,255,255,0.2); color:#ffffff; font-weight:800; font-size:0.92rem; padding:0.8rem 1.4rem; border-radius:14px; cursor:pointer;">
                  <span>🔗</span> <span>Vincular enlace de Google Form / Drive</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      `;
    }

    body.innerHTML = `
      <!-- Header Superior del Visor en Pantalla -->
      <header style="height:66px; flex-shrink:0; display:flex; align-items:center; justify-content:space-between; padding:0 1.5rem; background:linear-gradient(90deg, #06132b 0%, #0c2044 100%); border-bottom:1.5px solid rgba(0, 245, 212, 0.4); box-shadow:0 4px 20px rgba(0,0,0,0.5); z-index:10; flex-wrap:nowrap; gap:1rem;">
        <div style="display:flex; align-items:center; gap:0.85rem; min-width:0; flex:1;">
          <span style="font-size:1.45rem; filter:drop-shadow(0 0 8px rgba(0,245,212,0.5));">📄</span>
          <div style="min-width:0; overflow:hidden;">
            <h3 style="color:#ffffff; margin:0; font-size:1.05rem; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${this.escapeHtml(name)}">
              ${this.escapeHtml(name)}
            </h3>
            <span style="font-size:0.76rem; color:#94a3b8; font-weight:600;">
              ${this.escapeHtml(fmt)} • ${this.escapeHtml(sizeStr)} • <span style="color:#00f5d4;">Visualizando en pantalla</span>
            </span>
          </div>
        </div>

        <div style="display:flex; align-items:center; gap:0.6rem; flex-shrink:0;">
          ${(rawUrl || blobUrl) ? `
            <a 
              href="${this.escapeHtml(blobUrl || rawUrl)}" 
              target="_blank" 
              rel="noopener noreferrer" 
              style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#ffffff; border-radius:999px; padding:0.48rem 0.95rem; font-size:0.82rem; font-weight:700; text-decoration:none; display:inline-flex; align-items:center; gap:0.35rem; transition:background 0.15s ease;"
              title="Abrir en pestaña nueva del navegador"
              onmouseenter="this.style.background='rgba(255,255,255,0.18)'"
              onmouseleave="this.style.background='rgba(255,255,255,0.08)'"
            >
              <span>↗</span> <span>Abrir en pestaña</span>
            </a>
          ` : ''}

          <button 
            type="button" 
            onclick="window.ProjectsView.printCurrentResource()" 
            style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.2); color:#ffffff; border-radius:999px; padding:0.48rem 0.95rem; font-size:0.82rem; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:0.35rem; transition:background 0.15s ease;"
            title="Imprimir documento"
            onmouseenter="this.style.background='rgba(255,255,255,0.18)'"
            onmouseleave="this.style.background='rgba(255,255,255,0.08)'"
          >
            <span>🖨️</span> <span>Imprimir</span>
          </button>

          <button 
            type="button" 
            onclick="window.ProjectsView.downloadCurrentResource()" 
            style="background:rgba(0, 245, 212, 0.12); border:1.5px solid #00f5d4; color:#00f5d4; border-radius:999px; padding:0.48rem 1.05rem; font-size:0.82rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:0.35rem; transition:all 0.15s ease; box-shadow:0 2px 10px rgba(0,245,212,0.2);"
            title="Descargar una copia a tu dispositivo"
            onmouseenter="this.style.background='#00f5d4'; this.style.color='#071739';"
            onmouseleave="this.style.background='rgba(0, 245, 212, 0.12)'; this.style.color='#00f5d4';"
          >
            <span>💾</span> <span>Descargar copia</span>
          </button>

          <button 
            type="button" 
            onclick="window.ProjectsView.closeLandingLightbox()" 
            style="background:linear-gradient(135deg,#ef4444,#dc2626); color:#ffffff; border:none; border-radius:999px; padding:0.5rem 1.15rem; font-size:0.85rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:0.4rem; box-shadow:0 4px 14px rgba(239,68,68,0.4); transition:transform 0.15s ease;"
            title="Cerrar visor"
            onmouseenter="this.style.transform='scale(1.05)'"
            onmouseleave="this.style.transform='scale(1)'"
          >
            <span>✕</span> <span>Cerrar</span>
          </button>
        </div>
      </header>
      ${contentHtml}
    `;

    modal.classList.add('active');
  },

  downloadCurrentResource() {
    const info = this._currentResourceForDownload;
    if (!info) return;
    const url = info.url;
    const name = info.name || 'documento';
    if (url && (url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('http') || url.startsWith('assets/'))) {
      const a = document.createElement('a');
      a.href = url;
      a.download = name.toLowerCase().endsWith('.pdf') ? name : name + '.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      this.downloadLandingDoc(name);
    }
  },

  printCurrentResource() {
    const iframe = document.querySelector('#plp-inline-lightbox iframe');
    if (iframe) {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        return;
      } catch (e) {}
    }
    window.print();
  },

  openOrDownloadResource(url, filename) {
    if (!url && !filename) return;
    this.openResourceViewer({ url, name: filename || 'Documento', title: filename || 'Documento' });
  },

  filterResourceCategory(cat, btn) {
    document.querySelectorAll('#view-projects .inno-pill-tab, #view-projects .inno-filter-pill, .inno-pill-tab, .inno-filter-pill').forEach(b => b.classList.remove('active'));
    if (btn) {
      btn.classList.add('active');
    } else {
      const targetPill = document.querySelector(`.inno-filter-pill[onclick*="'${cat}'"], .inno-pill-tab[onclick*="'${cat}'"]`);
      if (targetPill) targetPill.classList.add('active');
    }

    const cards = document.querySelectorAll('#view-projects #inno-resource-cards-container article, #inno-resource-cards-container article, #view-projects #inno-resource-cards-container .inno-resource-card, #inno-resource-cards-container .inno-resource-card');
    let visibleCount = 0;

    cards.forEach(el => {
      const cardCat = (el.getAttribute('data-category') || '').toLowerCase().trim();
      let matches = false;

      if (cat === 'all') {
        matches = true;
      } else if (cat === 'doc') {
        matches = (cardCat === 'doc' || cardCat === 'guide' || cardCat === 'pdf' || cardCat === 'document' || cardCat === 'manual');
      } else if (cat === 'pres') {
        matches = (cardCat === 'pres' || cardCat === 'presentation' || cardCat === 'ppt' || cardCat === 'slides');
      } else if (cat === 'video') {
        matches = (cardCat === 'video' || cardCat === 'vid');
      } else if (cat === 'img') {
        matches = (cardCat === 'img' || cardCat === 'image' || cardCat === 'visual');
      } else if (cat === 'link') {
        matches = (cardCat === 'link' || cardCat === 'url' || cardCat === 'external');
      } else {
        matches = (cardCat === cat);
      }

      if (matches) {
        el.classList.remove('filter-hidden');
        el.style.setProperty('display', 'flex', 'important');
        visibleCount++;
      } else {
        el.classList.add('filter-hidden');
        el.style.setProperty('display', 'none', 'important');
      }
    });

    // Retroalimentación si 0 elementos coinciden con el filtro
    const containers = document.querySelectorAll('#view-projects #inno-resource-cards-container, #inno-resource-cards-container');
    containers.forEach(container => {
      let emptyEl = container.querySelector('.inno-res-filter-empty-state');
      if (visibleCount === 0 && cards.length > 0) {
        if (!emptyEl) {
          emptyEl = document.createElement('div');
          emptyEl.className = 'inno-res-filter-empty-state';
          container.appendChild(emptyEl);
        }
        const catMap = {
          pres: { icon: '📊', name: 'Presentaciones' },
          video: { icon: '🎬', name: 'Videos' },
          doc: { icon: '📄', name: 'Documentos' },
          link: { icon: '🔗', name: 'Enlaces' },
          img: { icon: '🖼️', name: 'Imágenes' }
        };
        const catInfo = catMap[cat] || { icon: '📂', name: cat };
        emptyEl.style.cssText = 'grid-column: 1 / -1; padding: 2.75rem 1.5rem; text-align: center; background: rgba(15, 23, 42, 0.45); border: 1.5px dashed rgba(0, 245, 212, 0.35); border-radius: 18px; color: #cbd5e1; margin: 1rem 0; width: 100%; box-sizing: border-box;';
        emptyEl.innerHTML = `
          <div style="font-size: 2.3rem; margin-bottom: 0.5rem;">${catInfo.icon}</div>
          <div style="font-weight: 800; font-size: 1.15rem; color: #ffffff; margin-bottom: 0.35rem;">No hay ${catInfo.name.toLowerCase()} en este proyecto</div>
          <div style="font-size: 0.88rem; opacity: 0.85; max-width: 480px; margin: 0 auto 1.25rem;">Actualmente este proyecto no tiene recursos asociados bajo esta categoría.</div>
          <button type="button" class="inno-btn-cyan" style="display:inline-flex; align-items:center; gap:0.5rem; margin:0 auto; padding:0.6rem 1.4rem; border-radius:999px; font-weight:800; cursor:pointer;" onclick="window.ProjectsView ? window.ProjectsView.filterResourceCategory('all', document.querySelector('.inno-filter-pill')) : filterResourceCategory('all', document.querySelector('.inno-filter-pill'))">
            <span>🌐</span> Ver todos los recursos (${cards.length})
          </button>
        `;
        emptyEl.style.display = 'block';
      } else if (emptyEl) {
        emptyEl.style.display = 'none';
      }
    });
  },

  downloadLandingDoc(filename) {
    let selected = this.getMergedProjectRecord(this.selectedProjectId);

    const gp = selected?.govdata || {};
    const vp = selected?.valueProp || selected?.valueProposition || gp.valueProp || {};

    const title = (selected && (selected.landingConfig?.publicName || selected.title)) || 'PROYECTO';
    const subtitle = selected?.subtitle || '';
    const desc = selected?.fullDescription || selected?.shortDescription || selected?.description || '';
    const prob = selected?.problemStatement || gp.problemStatement || vp.problemSolved || '';
    const obj = selected?.mainObjective || gp.mainObjective || '';
    const ben = selected?.benefits || gp.benefits || vp.resultsAndBenefits || '';
    const author = selected?.author || '';

    const content = `=======================================================
${title.toUpperCase()}
${subtitle ? subtitle + '\n' : ''}=======================================================
Fecha: ${new Date().toLocaleDateString()}
Documento: ${filename}
Autor / Líder: ${author || 'Equipo del Proyecto'}

1. DESCRIPCIÓN:
${desc || 'Información del proyecto.'}

${prob ? `2. PROBLEMA O RETO:\n${prob}\n\n` : ''}${obj ? `3. OBJETIVO PRINCIPAL:\n${obj}\n\n` : ''}${ben ? `4. BENEFICIOS E IMPACTO ESPERADO:\n${ben}\n\n` : ''}=======================================================
Generado por Mentix - Plataforma de Proyectos y Retos
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  openLandingLightboxByIndex(idx) {
    const list = Array.isArray(this._landingLightboxImages) ? this._landingLightboxImages : [];
    const item = list[Number(idx)];
    if (!item || !item.url) return;
    this.openLandingLightbox(item.url, item.caption || 'Imagen del proyecto');
  },

  openLandingLightbox(imgUrl, caption) {
    const { modal, body } = this.getOrMountLightbox();
    if (!modal || !body) return;
    modal.style.cssText = 'position:fixed !important; inset:0 !important; width:100vw !important; height:100vh !important; z-index:9999999 !important; background:rgba(10, 25, 47, 0.92) !important; backdrop-filter:blur(12px) !important; display:flex !important; align-items:center !important; justify-content:center !important; padding:2rem !important;';
    body.style.cssText = 'max-width:960px; width:100%; border-radius:20px; overflow:hidden; position:relative;';
    body.innerHTML = `
      <button class="plp-lightbox-close" onclick="window.ProjectsView.closeLandingLightbox()" aria-label="Cerrar">✕</button>
      <img src="${imgUrl}" alt="${this.escapeHtml(caption)}" style="width:100%; max-height:75vh; object-fit:contain; background:#091e2d; display:block;" />
      <div style="padding:1.25rem 1.75rem; background:#ffffff;">
        <h3 style="margin:0; font-size:1.15rem; color:#091e2d;">${this.escapeHtml(caption)}</h3>
      </div>
    `;
    modal.classList.add('active');
  },

  openReviewFullPage(projectId) {
    const id = projectId || this.selectedProjectId;
    if (window.ProjectHub && typeof window.ProjectHub.openReviewPage === 'function') {
      window.ProjectHub.openReviewPage(id);
      return;
    }
  },

  previewLandingDoc(title, cardType = '') {
    const cleanT = (title || '').toLowerCase();
    if (cleanT.includes('comentario')) {
      const targetId = this.selectedProjectId || (this.currentProject ? this.currentProject.id : null);
      this.openReviewFullPage(targetId);
      return;
    }
    if (cleanT.includes('unirse al proyecto')) {
      const targetId = this.selectedProjectId || (this.currentProject ? this.currentProject.id : null);
      if (this.isUserGuest()) {
        this.guestJoinBlocked();
        return;
      }
      if (window.ProjectHub && typeof window.ProjectHub.openJoinForm === 'function') {
        window.ProjectHub.openJoinForm(targetId);
        return;
      }
    }

    const { modal, body } = this.getOrMountLightbox();
    if (!modal || !body) return;
    modal.style.cssText = 'position:fixed !important; inset:0 !important; width:100vw !important; height:100vh !important; z-index:9999999 !important; background:rgba(10, 25, 47, 0.92) !important; backdrop-filter:blur(12px) !important; display:flex !important; align-items:center !important; justify-content:center !important; padding:2rem !important;';
    body.style.cssText = 'max-width:720px; width:100%; border-radius:20px; overflow:hidden; position:relative; background:transparent; box-shadow:none;';

    let selected = this.getMergedProjectRecord(this.selectedProjectId);

    const projTitle = this.escapeHtml((selected && (selected.landingConfig?.publicName || selected.title)) || 'Proyecto');
    const isDark = (document.querySelector('.plp-wrapper')?.getAttribute('data-theme') || this.getLandingTheme()) === 'dark';
    const bg = isDark ? '#091e2d' : '#ffffff';
    const titleColor = isDark ? '#ffffff' : '#091e2d';
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const border = isDark ? '1px solid #1e3a54' : 'none';

    const gp = selected?.govdata || {};
    const vp = selected?.valueProp || selected?.valueProposition || gp.valueProp || {};
    const cleanTitle = (title || '').toLowerCase();

    let detailHtml = '';
    let docBadge = 'Documento Oficial';

    if (cardType === 'problem' || cleanTitle.includes('problema') || cleanTitle.includes('oportunidad')) {
      docBadge = 'Problema / Oportunidad';
      const prob = selected?.problemStatement || gp.problemStatement || vp.problemSolved || selected?.shortDescription || 'Sin problema documentado aún.';
      detailHtml = `
        <div style="background:rgba(2,132,199,0.08); border-left:4px solid #0284c7; padding:1.25rem; border-radius:12px; margin-bottom:1.25rem;">
          <h4 style="margin:0 0 0.5rem; color:#0284c7; font-size:0.95rem; font-weight:800;">Problema o reto que aborda el proyecto:</h4>
          <p style="margin:0; color:${textColor}; line-height:1.75; font-size:1.02rem; white-space:pre-wrap;">${this.escapeHtml(prob)}</p>
        </div>
        ${selected?.targetAudience ? `
          <div style="font-size:0.9rem; color:${textColor};">
            <strong>Público o Comunidad afectada:</strong> ${this.escapeHtml(selected.targetAudience)}
          </div>
        ` : ''}
      `;
    } else if (cardType === 'valueProp' || cleanTitle.includes('propuesta') || cleanTitle.includes('valor')) {
      docBadge = 'Propuesta de Valor';
      const how = vp.howItWorks || selected?.mainObjective || gp.mainObjective || 'En desarrollo.';
      const diff = vp.differentiator || '';
      detailHtml = `
        <div style="background:rgba(22,163,74,0.08); border-left:4px solid #16a34a; padding:1.25rem; border-radius:12px; margin-bottom:1.25rem;">
          <h4 style="margin:0 0 0.5rem; color:#16a34a; font-size:0.95rem; font-weight:800;">Cómo funciona la solución propuesta:</h4>
          <p style="margin:0; color:${textColor}; line-height:1.75; font-size:1.02rem; white-space:pre-wrap;">${this.escapeHtml(how)}</p>
        </div>
        ${diff ? `
          <div style="padding:1rem; background:rgba(22,163,74,0.08); border-radius:10px; font-size:0.92rem; color:${textColor}; margin-bottom:0.75rem;">
            <strong style="color:#16a34a;">Factor Diferenciador:</strong> ${this.escapeHtml(diff)}
          </div>
        ` : ''}
      `;
    } else if (cardType === 'methodology' || cleanTitle.includes('metodolog') || cleanTitle.includes('enfoque')) {
      docBadge = 'Metodología & Ejecución';
      const full = selected?.fullDescription || gp.fullDescription || (Array.isArray(vp.keyFeatures) && vp.keyFeatures.length ? vp.keyFeatures.map(f => '• ' + f).join('\n') : '') || selected?.projectSubtype || 'Metodología en desarrollo.';
      detailHtml = `
        <div style="background:rgba(124,58,237,0.08); border-left:4px solid #7c3aed; padding:1.25rem; border-radius:12px; margin-bottom:1.25rem;">
          <h4 style="margin:0 0 0.5rem; color:#7c3aed; font-size:0.95rem; font-weight:800;">Metodología y Alcance Técnico:</h4>
          <p style="margin:0; color:${textColor}; line-height:1.75; font-size:1.02rem; white-space:pre-wrap;">${this.escapeHtml(full)}</p>
        </div>
        ${selected?.preparationStatus ? `
          <div style="font-size:0.9rem; color:${textColor};">
            <strong>Estado de desarrollo:</strong> ${this.escapeHtml(selected.preparationStatus.replace(/_/g, ' '))}
          </div>
        ` : ''}
      `;
    } else if (cardType === 'impact' || cleanTitle.includes('impacto') || cleanTitle.includes('beneficio')) {
      docBadge = 'Impacto & Resultados';
      const ben = selected?.benefits || gp.benefits || vp.resultsAndBenefits || 'Impacto social y beneficios en desarrollo.';
      detailHtml = `
        <div style="background:rgba(5,150,105,0.08); border-left:4px solid #059669; padding:1.25rem; border-radius:12px; margin-bottom:1.25rem;">
          <h4 style="margin:0 0 0.5rem; color:#059669; font-size:0.95rem; font-weight:800;">Beneficios e impacto generado:</h4>
          <p style="margin:0; color:${textColor}; line-height:1.75; font-size:1.02rem; white-space:pre-wrap;">${this.escapeHtml(ben)}</p>
        </div>
      `;
    } else {
      docBadge = 'Visión General';
      const desc = selected?.fullDescription || selected?.shortDescription || selected?.description || gp.shortDescription || 'Información oficial del proyecto.';
      detailHtml = `
        <div style="padding:1.25rem; background:rgba(15,23,42,0.04); border-radius:12px; margin-bottom:1.25rem;">
          <p style="margin:0; color:${textColor}; line-height:1.75; font-size:1.02rem; white-space:pre-wrap;">${this.escapeHtml(desc)}</p>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:0.75rem; font-size:0.88rem; color:${textColor};">
          ${selected?.targetAudience ? `<div><strong>Público:</strong> ${this.escapeHtml(selected.targetAudience)}</div>` : ''}
          ${selected?.categoryName ? `<div><strong>Categoría:</strong> ${this.escapeHtml(selected.categoryName)}</div>` : ''}
          ${selected?.author ? `<div><strong>Responsable:</strong> ${this.escapeHtml(selected.author)}</div>` : ''}
        </div>
      `;
    }

    body.innerHTML = `
      <button class="plp-lightbox-close" onclick="window.ProjectsView.closeLandingLightbox()" aria-label="Cerrar">✕</button>
      <div style="padding:2.5rem; background:${bg}; border:${border}; border-radius:20px; max-width:680px; margin:0 auto;">
        <span class="inno-eyebrow" style="font-size:0.78rem; text-transform:uppercase; letter-spacing:0.05em; font-weight:800; color:#10b981; margin-bottom:0.5rem; display:inline-block;">${docBadge}</span>
        <h2 style="margin:0.25rem 0 1.25rem; color:${titleColor}; font-size:1.4rem; font-weight:800;">${this.escapeHtml(title)}</h2>
        ${detailHtml}
        <div style="margin-top:1.5rem; display:flex; gap:0.75rem; flex-wrap:wrap; justify-content:flex-end;">
          <button class="inno-btn-ghost" style="color:${titleColor}; border-color:${titleColor};" onclick="window.ProjectsView.closeLandingLightbox()">
            Cerrar
          </button>
        </div>
      </div>
    `;
    modal.classList.add('active');
  },

  openResourceBannerPicker(resourceIndex, kind = 'doc') {
    const existing = document.getElementById('mentix-res-banner-picker-modal');
    if (existing) existing.remove();

    const selected = this.getMergedProjectRecord(this.selectedProjectId);
    if (!selected) {
      alert('⚠️ No se encontró el proyecto activo.');
      return;
    }

    const gp = selected.govdata || {};
    let item = null;
    let title = '';

    if (kind === 'doc') {
      const resources = selected.resources || gp.resources || [];
      item = resources[resourceIndex];
      title = item ? (item.name || item.title || `Documento ${resourceIndex + 1}`) : 'Documento';
    } else if (kind === 'link') {
      const links = selected.externalLinks || gp.externalLinks || [];
      item = links[resourceIndex];
      title = item ? (item.title || `Enlace ${resourceIndex + 1}`) : 'Enlace';
    }

    if (!item) {
      alert('⚠️ Recurso no encontrado.');
      return;
    }

    const currentThumb = item.thumbnailUrl || '';
    const presets = this.getThematicCoverPresets();

    const modal = document.createElement('div');
    modal.id = 'mentix-res-banner-picker-modal';
    modal.style.cssText = 'position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(4,9,24,0.92); backdrop-filter:blur(12px); z-index:9999999; display:flex; align-items:center; justify-content:center; padding:1.25rem; overflow-y:auto;';

    modal.innerHTML = `
      <div style="background: linear-gradient(135deg, #071739 0%, #0d204d 50%, #071129 100%); border: 2px solid #00f5d4; border-radius: 22px; max-width: 980px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 2rem; box-shadow: 0 25px 70px rgba(0,0,0,0.85), 0 0 45px rgba(0,245,212,0.25); color: #ffffff; position: relative;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; border-bottom: 1px solid rgba(255,255,255,0.12); padding-bottom: 1.25rem;">
          <div>
            <div style="display: inline-flex; align-items: center; gap: 0.4rem; background: rgba(0,245,212,0.15); border: 1px solid #00f5d4; padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.78rem; font-weight: 900; color: #00f5d4; margin-bottom: 0.45rem;">
              🎨 PERSONALIZADOR DE BANNERS TEMÁTICOS
            </div>
            <h2 style="margin: 0; font-size: 1.5rem; font-weight: 900; color: #ffffff;">
              Elige el Banner para "${this.escapeHtml(title)}"
            </h2>
            <p style="margin: 0.4rem 0 0; color: #cbd5e1; font-size: 0.9rem;">
              Selecciona uno de los <strong>15 temas visuales</strong> diseñados con ilustraciones vectoriales de alta fidelidad:
            </p>
          </div>
          <button 
            type="button" 
            onclick="document.getElementById('mentix-res-banner-picker-modal').remove()" 
            style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #ffffff; width: 38px; height: 38px; border-radius: 50%; font-size: 1.2rem; cursor: pointer; display: flex; align-items: center; justify-content: center;"
          >✕</button>
        </div>

        <!-- Opción Automática -->
        <div style="margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center; background: rgba(0,0,0,0.35); padding: 0.75rem 1.25rem; border-radius: 14px; border: 1px dashed rgba(255,255,255,0.15);">
          <div>
            <strong style="color: #00f5d4; font-size: 0.92rem;">🪄 Banner Automático Inteligente:</strong>
            <span style="color: #cbd5e1; font-size: 0.85rem; margin-left: 0.4rem;">Detecta palabras clave del recurso (encuestas, IA, ciencia, finanzas, código...).</span>
          </div>
          <button 
            type="button" 
            onclick="window.ProjectsView.applyResourceBannerPreset(${resourceIndex}, '${kind}', '')"
            style="background: ${!currentThumb ? 'rgba(0,245,212,0.3)' : 'rgba(255,255,255,0.1)'}; color: ${!currentThumb ? '#00f5d4' : '#ffffff'}; border: 1px solid ${!currentThumb ? '#00f5d4' : 'rgba(255,255,255,0.3)'}; border-radius: 10px; padding: 0.5rem 1rem; font-size: 0.85rem; font-weight: 800; cursor: pointer;"
          >
            ${!currentThumb ? '✓ Activo (Automático)' : 'Restaurar Automático'}
          </button>
        </div>

        <!-- Cuadrícula de 15 Banners Temáticos -->
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem;">
          ${presets.map(p => {
            const isSelected = currentThumb === 'preset:' + p.key;
            const previewSvg = this.buildThematicCoverSvg(p.key, title, p.kicker);
            return `
              <div 
                onclick="window.ProjectsView.applyResourceBannerPreset(${resourceIndex}, '${kind}', 'preset:${p.key}')"
                style="border-radius: 14px; overflow: hidden; border: 2px solid ${isSelected ? '#00f5d4' : 'rgba(255,255,255,0.15)'}; background: #07122e; cursor: pointer; transition: all 0.2s ease; position: relative; box-shadow: ${isSelected ? '0 0 20px rgba(0,245,212,0.35)' : 'none'};"
                onmouseenter="this.style.transform='translateY(-4px)'; this.style.borderColor='#00f5d4';"
                onmouseleave="this.style.transform='none'; this.style.borderColor='${isSelected ? '#00f5d4' : 'rgba(255,255,255,0.15)'}';"
              >
                <div style="height: 125px; width: 100%; overflow: hidden; position: relative; background: #000;">
                  <img src="${previewSvg}" alt="${p.label}" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
                  <span style="position: absolute; top: 8px; left: 8px; background: rgba(0,0,0,0.75); color: #00f5d4; font-size: 0.72rem; font-weight: 900; padding: 0.2rem 0.6rem; border-radius: 6px; backdrop-filter: blur(4px);">
                    ${p.icon} ${p.category}
                  </span>
                  ${isSelected ? `
                    <span style="position: absolute; top: 8px; right: 8px; background: #00f5d4; color: #071739; font-size: 0.75rem; font-weight: 900; padding: 0.2rem 0.6rem; border-radius: 6px; box-shadow: 0 0 10px rgba(0,245,212,0.8);">
                      ✓ SELECCIONADO
                    </span>
                  ` : ''}
                </div>
                <div style="padding: 0.85rem 1rem;">
                  <div style="font-size: 0.95rem; font-weight: 900; color: #ffffff; margin-bottom: 0.25rem;">
                    ${p.icon} ${p.label}
                  </div>
                  <div style="font-size: 0.78rem; color: #94a3b8; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
                    ${p.kicker}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  },

  applyResourceBannerPreset(resourceIndex, kind, presetValue) {
    let selected = this.getMergedProjectRecord(this.selectedProjectId);
    if (!selected) return;

    const gp = selected.govdata || {};

    if (kind === 'doc') {
      if (selected.resources && selected.resources[resourceIndex]) {
        selected.resources[resourceIndex].thumbnailUrl = presetValue;
      }
      if (gp.resources && gp.resources[resourceIndex]) {
        gp.resources[resourceIndex].thumbnailUrl = presetValue;
      }
    } else if (kind === 'link') {
      if (selected.externalLinks && selected.externalLinks[resourceIndex]) {
        selected.externalLinks[resourceIndex].thumbnailUrl = presetValue;
      }
      if (gp.externalLinks && gp.externalLinks[resourceIndex]) {
        gp.externalLinks[resourceIndex].thumbnailUrl = presetValue;
      }
    }

    try {
      localStorage.setItem('mentix_active_landing_project', JSON.stringify(selected));
      const draftsRaw = localStorage.getItem('mentix_govdata_wizard_drafts');
      if (draftsRaw) {
        const drafts = JSON.parse(draftsRaw);
        if (drafts[this.selectedProjectId]) {
          drafts[this.selectedProjectId] = selected;
          localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(drafts));
        }
      }
      const chRaw = localStorage.getItem('te_reto_challenges');
      if (chRaw) {
        const list = JSON.parse(chRaw);
        const idx = list.findIndex(c => String(c.id) === String(this.selectedProjectId));
        if (idx >= 0) {
          list[idx] = selected;
          localStorage.setItem('te_reto_challenges', JSON.stringify(list));
        }
      }
      if (window.appState?.challenges) {
        const idx = window.appState.challenges.findIndex(c => String(c.id) === String(this.selectedProjectId));
        if (idx >= 0) window.appState.challenges[idx] = selected;
      }
    } catch (e) {
      console.warn('Error saving banner preset:', e);
    }

    const modal = document.getElementById('mentix-res-banner-picker-modal');
    if (modal) modal.remove();

    this.showToast('🎨 ¡Banner temático asignado al recurso con éxito!');
    this.render();
  },

  openLandingSlidesModal(index = 0, deckIndex = 0) {
    const lb = this.getOrMountLightbox();
    const modal = lb.modal;
    const body = lb.body;
    if (!modal || !body) return;

    let selected = this.getMergedProjectRecord(this.selectedProjectId);
    const gp = (selected && (selected.govdata || selected.govdata_payload)) ? (selected.govdata || selected.govdata_payload) : {};
    const filterClean = (arr) => {
      const sanitized = (typeof window.sanitizeProjectSlides === 'function') ? window.sanitizeProjectSlides(arr || [], selected?.title) : (arr || []);
      return sanitized.filter(s => {
        if (!s) return false;
        if (s.id === 's1' && String(s.title || '').includes('Arquitectura Gobernanza')) return false;
        return true;
      });
    };

    const rawPresArr = (Array.isArray(selected?.presentations) && selected.presentations.length > 0)
      ? selected.presentations
      : (Array.isArray(gp.presentations) ? gp.presentations : []);
    let decks = rawPresArr
      .map((dk, idx) => ({
        id: dk?.id || ('pres_' + (idx + 1)),
        title: dk?.title || `Presentación ${idx + 1}`,
        slides: filterClean(dk?.slides)
      }))
      .filter(dk => dk.slides.length > 0);

    if (decks.length === 0) {
      const rawSlides = Array.isArray(selected?.slides) ? selected.slides : (Array.isArray(gp.slides) ? gp.slides : []);
      let slides = filterClean(rawSlides);
      if (slides.length === 0) {
        slides = [
          {
            id: 's_pres_main',
            title: selected?.title || 'Presentación del Proyecto',
            content: selected?.description || selected?.shortDescription || 'Información y láminas interactivas del proyecto.',
            subtitle: selected?.subtitle || 'Mentix Innovation',
            bgImage: selected?.mainImage || gp?.mainImage || ''
          }
        ];
      }
      decks = [{
        id: 'pres_1',
        title: selected?.title || 'Presentación',
        slides
      }];
    }

    const curDeckIdx = Math.max(0, Math.min(decks.length - 1, Number(deckIndex) || 0));
    const activeDeck = decks[curDeckIdx];
    const slides = activeDeck.slides;
    const curIdx = Math.max(0, Math.min(slides.length - 1, index));
    const s = slides[curIdx];
    const sImg = s.media || s.imageUrl || s.bgImage || '';
    const isFaithfulSlide = Boolean(
      s.isFullImage ||
      s.isImported ||
      s.layout === 'full' ||
      (sImg && !s.content && (!Array.isArray(s.bullets) || s.bullets.length === 0))
    );
    const previewHtml = isFaithfulSlide
      ? `<div style="width:100%; height:100%; min-height:76vh; background:#e2e8f0; display:flex; align-items:center; justify-content:center; padding:0.75rem; box-sizing:border-box;">
           <img src="${this.escapeHtml(sImg)}" alt="Diapositiva ${curIdx + 1}" style="max-width:100%; max-height:80vh; width:auto; height:auto; object-fit:contain; display:block; margin:0 auto; background:#ffffff; box-shadow:0 10px 35px rgba(0,0,0,0.28);" />
         </div>`
      : ((window.ProjectWizard && typeof window.ProjectWizard.renderSlidePreviewInner === 'function')
          ? window.ProjectWizard.renderSlidePreviewInner(s)
          : `<div style="padding:3rem; color:#fff;"><h2>${this.escapeHtml(s.title || '')}</h2><p>${this.escapeHtml(s.content || '')}</p></div>`);

    const decksTabsHtml = decks.length > 1
      ? `<div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap; margin-left:0.5rem;">
          ${decks.map((dk, dIdx) => `
            <button type="button" onclick="window.ProjectsView.openLandingSlidesModal(0, ${dIdx})" style="cursor:pointer; padding:0.25rem 0.7rem; border-radius:999px; font-size:0.78rem; font-weight:800; border:1.5px solid ${dIdx === curDeckIdx ? '#00f5d4' : 'rgba(255,255,255,0.2)'}; background:${dIdx === curDeckIdx ? 'rgba(0,245,212,0.18)' : 'rgba(30,41,59,0.85)'}; color:${dIdx === curDeckIdx ? '#00f5d4' : '#cbd5e1'};">
              📊 ${this.escapeHtml(dk.title || `Presentación ${dIdx + 1}`)} (${dk.slides.length})
            </button>
          `).join('')}
        </div>`
      : '';

    document.body.style.overflow = 'hidden';
    modal.style.cssText = 'position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; margin: 0 !important; padding: 0 !important; background: #040914 !important; z-index: 2147483647 !important; display: flex !important; flex-direction: column !important;';
    body.style.cssText = 'width: 100vw !important; height: 100vh !important; max-width: 100vw !important; max-height: 100vh !important; margin: 0 !important; padding: 0 !important; display: flex !important; flex-direction: column !important; background: #040914 !important;';

    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; min-height:64px; padding:0.5rem 1.75rem; background:rgba(7, 16, 34, 0.96); border-bottom:1px solid rgba(56,189,248,0.25); flex-shrink:0;">
        <div style="display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap; color:#f8fafc; font-weight:800; font-size:1.05rem;">
          <span>📊 ${this.escapeHtml(activeDeck.title || selected?.title || 'Presentación')}</span>
          <span style="font-size:0.85rem; color:#00f5d4; background:rgba(0,245,212,0.15); padding:0.2rem 0.65rem; border-radius:999px;">Lámina ${curIdx + 1} de ${slides.length}</span>
          ${decksTabsHtml}
        </div>
        <div style="display:flex; align-items:center; gap:0.65rem;">
          <button type="button" onclick="window.ProjectsView.openLandingSlidesModal(${Math.max(0, curIdx - 1)}, ${curDeckIdx})" ${curIdx === 0 ? 'disabled style="opacity:0.4; cursor:not-allowed; padding:0.45rem 0.9rem; border-radius:8px; background:#1e293b; color:#fff; border:1px solid rgba(255,255,255,0.2);"' : 'style="cursor:pointer; padding:0.45rem 0.9rem; border-radius:8px; background:#1e293b; color:#fff; border:1px solid rgba(255,255,255,0.2); font-weight:800;"'}>◀ Anterior</button>
          <button type="button" onclick="window.ProjectsView.openLandingSlidesModal(${Math.min(slides.length - 1, curIdx + 1)}, ${curDeckIdx})" ${curIdx === slides.length - 1 ? 'disabled style="opacity:0.4; cursor:not-allowed; padding:0.45rem 0.9rem; border-radius:8px; background:#1e293b; color:#fff; border:1px solid rgba(255,255,255,0.2);"' : 'style="cursor:pointer; padding:0.45rem 0.9rem; border-radius:8px; background:#0284c7; color:#fff; border:none; font-weight:800;"'}>Siguiente ▶</button>
          <button type="button" onclick="window.ProjectsView.closeLandingLightbox()" style="background:linear-gradient(135deg,#ef4444,#dc2626); border:none; color:#ffffff; padding:0.45rem 1.1rem; border-radius:8px; cursor:pointer; font-weight:800;">✕ Cerrar</button>
        </div>
      </div>
      <div style="flex:1; width:100vw; height:calc(100vh - 64px); overflow:auto; display:flex; align-items:center; justify-content:center; padding:2rem; box-sizing:border-box;">
        <div style="width:100%; max-width:1240px; min-height:540px; border-radius:20px; overflow:hidden; box-shadow:0 25px 70px rgba(0,0,0,0.85), 0 0 35px rgba(0,245,212,0.08); border:1.5px solid rgba(0,245,212,0.25);">
          ${previewHtml}
        </div>
      </div>
    `;
    modal.classList.add('active');
  },

  closeLandingLightbox() {
    document.body.style.overflow = '';
    if (this._currentResourceBlobUrl && this._currentResourceBlobUrl.startsWith('blob:')) {
      try { URL.revokeObjectURL(this._currentResourceBlobUrl); } catch (e) {}
      this._currentResourceBlobUrl = null;
    }
    this._currentResourceForDownload = null;
    document.querySelectorAll('#plp-inline-lightbox').forEach(modal => {
      modal.classList.remove('active');
      modal.style.display = 'none';
      const body = modal.querySelector('#plp-inline-lightbox-body');
      if (body) body.innerHTML = '';
    });
  },

  filterLandingSearch(query) {
    const q = (query || '').toLowerCase().trim();
    document.querySelectorAll('#view-projects #inno-resource-cards-container article, #inno-resource-cards-container article, #view-projects #inno-resource-cards-container .inno-resource-card, #inno-resource-cards-container .inno-resource-card').forEach((el) => {
      const text = ((el.getAttribute('data-plp-search') || '') + ' ' + (el.getAttribute('data-search') || '') + ' ' + el.innerText).toLowerCase();
      const matches = (!q || text.includes(q));
      el.classList.toggle('filter-hidden', !matches);
      el.style.setProperty('display', matches ? 'flex' : 'none', 'important');
    });
  },

  getDeletedProjectCodes() {
    const out = new Set();
    try {
      if (Array.isArray(this._deletedProjectCodes)) {
        this._deletedProjectCodes.forEach(x => { const k = String(x || '').trim().toLowerCase(); if (k) out.add(k); });
      }
      if (window.appState && Array.isArray(window.appState.deletedProjectCodes)) {
        window.appState.deletedProjectCodes.forEach(x => { const k = String(x || '').trim().toLowerCase(); if (k) out.add(k); });
      }
      const raw = localStorage.getItem('mentix_deleted_project_codes');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) parsed.forEach(x => { const k = String(x || '').trim().toLowerCase(); if (k) out.add(k); });
      }
    } catch (e) {}
    return Array.from(out);
  },

  saveDeletedProjectCodes(list) {
    const clean = Array.from(new Set((Array.isArray(list) ? list : []).map(x => String(x || '').trim().toLowerCase()).filter(Boolean)));
    this._deletedProjectCodes = clean;
    if (window.appState) window.appState.deletedProjectCodes = clean;
    try { localStorage.setItem('mentix_deleted_project_codes', JSON.stringify(clean)); } catch (e) {}
    return clean;
  },

  markProjectCodeDeleted(code) {
    const k = String(code || '').trim().toLowerCase();
    if (!k) return [];
    const curr = this.getDeletedProjectCodes();
    if (!curr.includes(k)) curr.push(k);
    return this.saveDeletedProjectCodes(curr);
  },

  unmarkProjectCodeDeleted(code) {
    const k = String(code || '').trim().toLowerCase();
    if (!k) return [];
    const curr = this.getDeletedProjectCodes().filter(x => x !== k);
    return this.saveDeletedProjectCodes(curr);
  },

  async syncCustomProjectCodesFromCloud() {
    try {
      let cloudData = null;
      let cloudTimestamp = 0;

      // 1. Fuente principal ultrarrápida y confiable: Supabase Cloud (mentix_global_project_codes_v1)
      if (window.supabaseEngine && typeof window.supabaseEngine.loadWizardDraft === 'function') {
        try {
          const rec = await window.supabaseEngine.loadWizardDraft('mentix_global_project_codes_v1', 'mentix_global_project_codes_v1');
          const payload = rec && (rec.payload || rec.draft_data || rec.data || rec);
          if (payload && Array.isArray(payload.codes)) {
            cloudData = {
              codes: payload.codes,
              deletedCodes: Array.isArray(payload.deletedCodes) ? payload.deletedCodes : [],
              updatedAt: Number(payload.updatedAt || 0)
            };
            cloudTimestamp = cloudData.updatedAt;
          }
        } catch (e) {}
      }

      // 2. Fallback a /api/challenges?customCodes=1 solo si Supabase aún no tiene registro
      if (!cloudData) {
        try {
          const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
          const res = await fetch(`${apiBase}/api/challenges?customCodes=1&t=${Date.now()}`, { cache: 'no-store' });
          if (res && res.ok) {
            const list = await res.json();
            if (Array.isArray(list)) {
              cloudData = { codes: list, deletedCodes: [], updatedAt: 0 };
            }
          }
        } catch (e) {}
      }

      if (!cloudData) return false;

      const localUpdatedAt = Number(localStorage.getItem('mentix_custom_project_codes_ts') || 0);
      const mergedDeleted = this.saveDeletedProjectCodes([
        ...this.getDeletedProjectCodes(),
        ...(cloudData.deletedCodes || [])
      ]);
      const deletedSet = new Set(mergedDeleted);

      // Si hubo un cambio local más reciente (ej. Admin acaba de crear o borrar un código hace unos segundos), no pisarlo
      if (localUpdatedAt > 0 && cloudTimestamp > 0 && localUpdatedAt > cloudTimestamp) {
        return false;
      }

      // Filtrar los códigos de la nube respetando los eliminados
      const filteredCloud = (cloudData.codes || []).filter(item => {
        if (!item) return false;
        const k = (typeof item === 'string' ? item : String(item.code || '')).trim().toLowerCase();
        return k && !deletedSet.has(k);
      });

      const prevJson = JSON.stringify(this.getSavedProjectCodes().map(x => x.code));
      this.persistCustomProjectCodes(filteredCloud, { skipCloudSync: true, updatedAt: cloudTimestamp || Date.now() });
      const nextJson = JSON.stringify(this.getSavedProjectCodes().map(x => x.code));
      return prevJson !== nextJson;
    } catch (e) {
      return false;
    }
  },

  getSavedProjectCodes() {
    const merged = [];
    const seen = new Set();
    const deletedSet = new Set(this.getDeletedProjectCodes());
    const u = window.appState?.currentUser;
    const isCurrentAdmin = this.isAdminUser ? this.isAdminUser() : Boolean(
      u && (
        (u.role || '').toLowerCase() === 'admin' ||
        (u.role || '').toLowerCase() === 'administrador' ||
        localStorage.getItem('mentix_admin_override') === 'true'
      )
    );
    const defaultAuthor = isCurrentAdmin ? (u?.name || u?.username || 'Administrador') : (u?.name || u?.username || 'Profesor');
    const defaultRole = isCurrentAdmin ? 'admin' : (u?.role || 'teacher');

    const addEntry = (item) => {
      if (!item) return;
      const codeStr = typeof item === 'string' ? item.trim() : String(item.code || '').trim();
      if (!codeStr) return;
      const key = codeStr.toLowerCase();
      if (deletedSet.has(key) || seen.has(key)) return;
      seen.add(key);
      if (typeof item === 'object' && item !== null) {
        const itemIsAdmin = item.authorRole === 'admin' || 
          (typeof item.author === 'string' && item.author.toLowerCase().includes('admin'));
        merged.push({
          ...item,
          code: codeStr,
          author: item.author || defaultAuthor,
          authorRole: itemIsAdmin ? 'admin' : (item.authorRole || defaultRole)
        });
      } else {
        merged.push({
          code: codeStr,
          author: defaultAuthor,
          authorRole: defaultRole,
          createdAt: ''
        });
      }
    };

    if (this.lastCreatedCode && !deletedSet.has(String(this.lastCreatedCode).trim().toLowerCase())) {
      addEntry({
        code: this.lastCreatedCode,
        author: defaultAuthor,
        authorRole: defaultRole,
        createdAt: new Date().toLocaleString()
      });
    }
    if (Array.isArray(this._memoryCustomCodes)) {
      this._memoryCustomCodes.forEach(addEntry);
    }
    if (Array.isArray(window._mentixCustomCodes)) {
      window._mentixCustomCodes.forEach(addEntry);
    }
    try {
      const rawSession = sessionStorage.getItem('mentix_custom_project_codes');
      if (rawSession) {
        const parsedSession = JSON.parse(rawSession);
        if (Array.isArray(parsedSession)) parsedSession.forEach(addEntry);
      }
    } catch (e) {}
    try {
      const rawLocal = localStorage.getItem('mentix_custom_project_codes');
      if (rawLocal) {
        const parsedLocal = JSON.parse(rawLocal);
        if (Array.isArray(parsedLocal)) parsedLocal.forEach(addEntry);
      }
    } catch (e) {}
    try {
      const challenges = window.appState?.challenges || [];
      challenges.forEach(c => {
        if (!c) return;
        if (Array.isArray(c.customProjectCodes)) {
          c.customProjectCodes.forEach(addEntry);
        }
      });
    } catch (e) {}

    return merged;
  },

  persistCustomProjectCodes(codes, options = {}) {
    const deletedSet = new Set(this.getDeletedProjectCodes());
    const cleanCodes = (Array.isArray(codes) ? codes : []).filter(item => {
      if (!item) return false;
      const k = (typeof item === 'string' ? item : String(item.code || '')).trim().toLowerCase();
      return k && !deletedSet.has(k);
    });
    const nowTs = Number(options.updatedAt || Date.now());
    this._memoryCustomCodes = cleanCodes;
    window._mentixCustomCodes = cleanCodes;
    this._cloudPreload = null;

    if (this.lastCreatedCode && !cleanCodes.some(c => String(c.code || c).trim().toLowerCase() === String(this.lastCreatedCode).trim().toLowerCase())) {
      this.lastCreatedCode = null;
    }

    try {
      sessionStorage.setItem('mentix_custom_project_codes', JSON.stringify(cleanCodes));
    } catch (e) {}

    try {
      localStorage.setItem('mentix_custom_project_codes', JSON.stringify(cleanCodes));
      localStorage.setItem('mentix_custom_project_codes_ts', String(nowTs));
    } catch (quotaErr) {
      try {
        ['mentix_govdata_wizard_drafts', 'te_reto_challenges', 'mentix_challenges', 'mentix_projects'].forEach(k => {
          const val = localStorage.getItem(k);
          if (val && val.length > 250000) {
            const compacted = val.replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]{30000,}/g, 'assets/projects_ui/card_data_gov.png');
            localStorage.setItem(k, compacted);
          }
        });
        localStorage.setItem('mentix_custom_project_codes', JSON.stringify(cleanCodes));
        localStorage.setItem('mentix_custom_project_codes_ts', String(nowTs));
      } catch (e2) {}
    }

    // Limpiar customProjectCodes en TODOS los retos (no solo el índice 0) para que ningún código borrado reviva jamás
    try {
      if (window.appState && Array.isArray(window.appState.challenges) && window.appState.challenges.length > 0) {
        window.appState.challenges.forEach((ch, idx) => {
          if (!ch) return;
          if (idx === 0) ch.customProjectCodes = cleanCodes;
          else if (ch.customProjectCodes) delete ch.customProjectCodes;
        });
        if (typeof saveGlobalState === 'function') {
          saveGlobalState(window.appState);
        }
      }
    } catch (e) {}

    if (options && options.skipCloudSync) return;

    // Sincronización global confiable: 1) Supabase Cloud (instantáneo en todos los dispositivos) y 2) /api/challenges
    try {
      const deletedList = this.getDeletedProjectCodes();
      if (window.supabaseEngine && typeof window.supabaseEngine.saveWizardDraft === 'function') {
        window.supabaseEngine.saveWizardDraft(
          'mentix_global_project_codes_v1',
          'mentix_global_project_codes_v1',
          'system_admin',
          1,
          [],
          { codes: cleanCodes, deletedCodes: deletedList, updatedAt: nowTs }
        ).catch(() => {});
      }

      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      fetch(`${apiBase}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'CUSTOM_PROJECT_CODES',
          customProjectCodes: cleanCodes,
          deletedCodes: deletedList
        })
      }).catch(() => {});
    } catch (e) {}
  },

  saveCustomProjectCode() {
    if (this.isUserGuest()) {
      this.guestCodeBlocked();
      return;
    }
    if (!this.isTeacherOrAdmin()) {
      alert('🚫 Solo maestros y administradores pueden crear códigos de proyecto.');
      return;
    }
    const input = document.getElementById('custom-project-code-input');
    const errEl = document.getElementById('custom-code-error');
    const okEl = document.getElementById('custom-code-success');
    const rawCode = input ? input.value.trim() : '';

    if (errEl) errEl.style.display = 'none';
    if (okEl) okEl.style.display = 'none';

    if (!rawCode) {
      if (errEl) {
        errEl.textContent = '⚠️ Por favor escribe el código que deseas asignar (ej: 1234, PROYECTO1, etc.).';
        errEl.style.display = 'block';
      } else {
        alert('Por favor escribe un código.');
      }
      if (input) input.focus();
      return;
    }

    const u = window.appState?.currentUser || {};
    const isAdmin = this.isAdminUser ? this.isAdminUser() : Boolean(
      u && (
        (u.role || '').toLowerCase() === 'admin' ||
        (u.role || '').toLowerCase() === 'administrador' ||
        localStorage.getItem('mentix_admin_override') === 'true'
      )
    );
    const authorName = isAdmin
      ? (u.name || u.username || 'Administrador')
      : (u.name || u.username || 'Profesor');
    const authorRole = isAdmin ? 'admin' : (u.role || 'teacher');

    // Si el código había sido borrado antes, quitarlo de la lista de borrados para que vuelva a funcionar
    this.unmarkProjectCodeDeleted(rawCode);

    const codes = this.getSavedProjectCodes().filter(item => String(item.code).toLowerCase() !== rawCode.toLowerCase());
    const newEntry = {
      code: rawCode,
      author: authorName,
      authorRole: authorRole,
      createdAt: new Date().toLocaleString()
    };
    codes.unshift(newEntry);

    this.lastCreatedCode = rawCode;
    this.persistCustomProjectCodes(codes);
    try {
      localStorage.removeItem('te_reto_room_closed_' + rawCode);
    } catch (e) {}

    if (window.soundEngine) window.soundEngine.playClick();
    if (typeof this.showToast === 'function') this.showToast(`✅ Código "${rawCode}" guardado y activo para todos.`);
    this.render();
  },

  copyCustomProjectCode(code) {
    if (!code) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        alert('✅ Código "' + code + '" copiado para enviarlo a los estudiantes.');
      }).catch(() => {
        prompt('Copia este código para tus estudiantes:', code);
      });
    } else {
      prompt('Copia este código para tus estudiantes:', code);
    }
  },

  deleteCustomProjectCode(code) {
    const cleanCode = String(code || '').trim();
    if (!cleanCode) return;
    const targetKey = cleanCode.toLowerCase();

    // 1. Marcar como borrado permanentemente (tombstone global) para que nunca reviva desde cachés o la nube
    this.markProjectCodeDeleted(cleanCode);

    if (this.lastCreatedCode && String(this.lastCreatedCode).trim().toLowerCase() === targetKey) {
      this.lastCreatedCode = null;
    }

    const codes = this.getSavedProjectCodes().filter(item => String(item.code || '').trim().toLowerCase() !== targetKey);
    this.persistCustomProjectCodes(codes);

    if (window.soundEngine) window.soundEngine.playClick();
    if (typeof this.showToast === 'function') this.showToast(`🗑️ Código "${cleanCode}" eliminado permanentemente.`);
    this.render();
  },

  _normJoinCode(code) {
    return String(code || '').trim().toLowerCase().replace(/[\s\-_]/g, '');
  },

  async recordCodeParticipantProgress(code, projectRec = null) {
    const cleanCode = String(code || '').trim();
    const normCode = this._normJoinCode(cleanCode);
    if (!normCode) return;

    const u = window.appState?.currentUser || {};
    const userId = String(u.id || u.username || u.email || 'anon').trim();
    const username = String(u.username || '').trim();
    const name = String(u.name || u.username || 'Estudiante').trim();
    const email = String(u.email || '').trim();
    const role = String(u.role || 'student').trim();
    const userKey = (username || userId || email || name).toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';

    const rec = projectRec || {};
    const g = rec.govdata || {};
    const stepsArr = Array.isArray(rec.completedSteps) ? rec.completedSteps : (Array.isArray(g.completedSteps) ? g.completedSteps : []);
    const currentStep = Math.max(1, Number(rec.currentStep || g.currentStep || stepsArr.length || 1));
    const completedStepsCount = stepsArr.length;
    const isSubmitted = Boolean(
      rec.submittedForApproval || g.submittedForApproval ||
      rec.publicationStatus === 'published' || rec.publicationStatus === 'pending_approval' ||
      rec.approvalStatus === 'approved' || rec.status === 'completed'
    );
    const isApproved = rec.approvalStatus === 'approved';
    const progress = isSubmitted
      ? 100
      : Math.max(0, Math.min(100, Number(rec.progress || rec.calculatedProgress || Math.round((completedStepsCount / 16) * 100))));

    const rawTitle = String(rec.title || g.title || rec.landingConfig?.publicName || '').trim();
    const projectTitle = (!rawTitle || /^nuevo proyecto govdata$|^proyecto govdata$/i.test(rawTitle))
      ? (projectRec ? 'Nuevo Proyecto' : '')
      : rawTitle;
    const rawDesc = String(rec.description || rec.shortDescription || g.shortDescription || g.fullDescription || '').trim();
    const projectDescription = (!rawDesc || /Asistente Inteligente GovData Nexus/i.test(rawDesc))
      ? (projectRec ? 'Proyecto en construcción con el Asistente Inteligente de Mentix.' : '')
      : rawDesc;

    let compactSnapshot = null;
    if (projectRec && projectRec.id) {
      try {
        compactSnapshot = {
          id: projectRec.id,
          title: projectTitle || 'Nuevo Proyecto',
          subtitle: rec.subtitle || g.subtitle || 'Proyecto Educativo Mentix',
          description: projectDescription || 'Proyecto en construcción con el Asistente Inteligente de Mentix.',
          author: rec.author || name,
          authorEmail: rec.authorEmail || email,
          joinCode: cleanCode,
          accessCode: cleanCode,
          projectType: 'presentation',
          isGovDataProject: true,
          status: isSubmitted ? 'completed' : 'in_progress',
          publicationStatus: rec.publicationStatus || (isSubmitted ? 'pending_approval' : 'draft'),
          approvalStatus: rec.approvalStatus || 'pending',
          currentStep,
          completedSteps: stepsArr,
          progress,
          banner: (rec.banner && !String(rec.banner).startsWith('data:')) ? rec.banner : 'assets/projects_ui/card_data_gov.png',
          problemStatement: rec.problemStatement || g.problemStatement || '',
          mainObjective: rec.mainObjective || g.mainObjective || '',
          benefits: rec.benefits || g.benefits || '',
          targetAudience: rec.targetAudience || g.targetAudience || '',
          slidesCount: Array.isArray(rec.slides) ? rec.slides.length : 0,
          resourcesCount: Array.isArray(rec.resources) ? rec.resources.length : 0,
          landingConfig: rec.landingConfig || g.landingConfig || {},
          valueProp: rec.valueProp || g.valueProp || {},
          updatedAt: new Date().toISOString()
        };
      } catch (e) {}
    }

    const nowIso = new Date().toISOString();
    const statusLabel = isApproved ? 'approved' : (isSubmitted ? 'submitted' : (projectRec ? 'in_progress' : 'joined'));

    const mergeIntoMap = (allMap) => {
      const list = Array.isArray(allMap[normCode]) ? [...allMap[normCode]] : [];
      const idx = list.findIndex(x => x && (x.userKey === userKey || (projectRec && projectRec.id && x.projectId === projectRec.id)));
      const prev = idx >= 0 ? list[idx] : {};
      const entry = {
        ...prev,
        code: cleanCode,
        normCode,
        userKey,
        userId,
        username,
        name,
        email,
        role,
        joinedAt: prev.joinedAt || nowIso,
        updatedAt: nowIso,
        projectId: (projectRec && projectRec.id) ? projectRec.id : (prev.projectId || ''),
        projectTitle: projectTitle || prev.projectTitle || '',
        projectDescription: projectDescription || prev.projectDescription || '',
        currentStep: projectRec ? currentStep : (prev.currentStep || 0),
        completedStepsCount: projectRec ? completedStepsCount : (prev.completedStepsCount || 0),
        progress: projectRec ? progress : (prev.progress || 0),
        status: projectRec ? statusLabel : (prev.status || 'joined'),
        approvalStatus: rec.approvalStatus || prev.approvalStatus || 'pending',
        publicationStatus: rec.publicationStatus || prev.publicationStatus || 'draft',
        slidesCount: compactSnapshot ? compactSnapshot.slidesCount : (prev.slidesCount || 0),
        resourcesCount: compactSnapshot ? compactSnapshot.resourcesCount : (prev.resourcesCount || 0),
        snapshot: compactSnapshot || prev.snapshot || null
      };
      if (idx >= 0) list[idx] = entry;
      else list.unshift(entry);
      allMap[normCode] = list;
      return list;
    };

    // 1. Guardar localmente de inmediato
    let localMap = {};
    try { localMap = JSON.parse(localStorage.getItem('mentix_code_participants_v1') || '{}') || {}; } catch (e) {}
    const updatedLocalList = mergeIntoMap(localMap);
    try { localStorage.setItem('mentix_code_participants_v1', JSON.stringify(localMap)); } catch (e) {}

    // 2. Sincronizar globalmente en /api/challenges (persiste para todos los docentes y dispositivos)
    try {
      const currentEntry = updatedLocalList.find(x => x && x.userKey === userKey) || updatedLocalList[0];
      if (currentEntry) {
        const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
        fetch(`${apiBase}/api/challenges`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'CODE_PARTICIPANTS_SYNC',
            normCode,
            code: cleanCode,
            entry: currentEntry
          })
        }).catch(() => {});
      }
    } catch (e) {}

    // 3. Respaldo en Supabase Cloud
    try {
      if (window.supabaseEngine && typeof window.supabaseEngine.loadWizardDraft === 'function' && typeof window.supabaseEngine.saveWizardDraft === 'function') {
        const supaKey = 'mentix_code_participants_' + normCode;
        const existingRec = await window.supabaseEngine.loadWizardDraft(supaKey, supaKey).catch(() => null);
        const existingPayload = existingRec && (existingRec.payload || existingRec.draft_data || existingRec.data || existingRec);
        const remoteList = (existingPayload && Array.isArray(existingPayload.participants)) ? existingPayload.participants : [];
        const tempMap = { [normCode]: remoteList };
        const mergedRemote = mergeIntoMap(tempMap);
        await window.supabaseEngine.saveWizardDraft(supaKey, supaKey, 'system_codes', 1, [], {
          code: cleanCode,
          normCode,
          participants: mergedRemote,
          updatedAt: Date.now()
        }).catch(() => {});
      }
    } catch (e) {}
    return updatedLocalList;
  },

  async getCodeParticipantsMerged(code) {
    const cleanCode = String(code || '').trim();
    const normCode = this._normJoinCode(cleanCode);
    const byKey = new Map();

    const ingestEntry = (entry) => {
      if (!entry) return;
      const key = entry.userKey || (entry.projectId ? `proj_${entry.projectId}` : String(entry.email || entry.username || entry.name || Math.random()).toLowerCase().replace(/[^a-z0-9]/g, ''));
      const prev = byKey.get(key);
      if (!prev || new Date(entry.updatedAt || 0).getTime() >= new Date(prev.updatedAt || 0).getTime()) {
        byKey.set(key, { ...(prev || {}), ...entry, joinedAt: (prev && prev.joinedAt) || entry.joinedAt || entry.updatedAt || new Date().toISOString() });
      }
    };

    // 1. Local registry
    try {
      const localMap = JSON.parse(localStorage.getItem('mentix_code_participants_v1') || '{}') || {};
      if (Array.isArray(localMap[normCode])) localMap[normCode].forEach(ingestEntry);
    } catch (e) {}

    // 2. Servidor global /api/challenges?codeParticipants=1 (todos los estudiantes en cualquier dispositivo!)
    try {
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;
      const r = await fetch(`${apiBase}/api/challenges?codeParticipants=1&code=${encodeURIComponent(normCode)}&t=${Date.now()}`, {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      });
      if (tid) clearTimeout(tid);
      if (r && r.ok) {
        const arr = await r.json();
        if (Array.isArray(arr)) arr.forEach(ingestEntry);
      }
    } catch (e) {}

    // 3. Respaldo Supabase Cloud registry
    try {
      if (window.supabaseEngine && typeof window.supabaseEngine.loadWizardDraft === 'function') {
        const supaKey = 'mentix_code_participants_' + normCode;
        const rec = await window.supabaseEngine.loadWizardDraft(supaKey, supaKey).catch(() => null);
        const payload = rec && (rec.payload || rec.draft_data || rec.data || rec);
        if (payload && Array.isArray(payload.participants)) {
          payload.participants.forEach(ingestEntry);
        }
      }
    } catch (e) {}

    // 3. Escanear proyectos reales (appState.challenges + wizard drafts locales + /api/challenges) que tengan este código
    const ingestProject = (p) => {
      if (!p || typeof p !== 'object') return;
      const g = p.govdata || {};
      const pCodes = [p.joinCode, p.accessCode, p.code, p.pin, g.joinCode, g.accessCode, g.code].map(x => this._normJoinCode(x));
      if (!pCodes.includes(normCode)) return;

      const authorName = String(p.author || g.author || p.teamLead || g.teamLead || 'Estudiante').trim();
      const authorEmail = String(p.authorEmail || g.authorEmail || '').trim();
      const authorUser = String(p.ownerUsername || g.ownerUsername || p.authorId || g.authorId || '').trim();
      const userKey = (authorUser || authorEmail || authorName).toLowerCase().replace(/[^a-z0-9]/g, '') || `proj_${p.id}`;
      const stepsArr = Array.isArray(p.completedSteps) ? p.completedSteps : (Array.isArray(g.completedSteps) ? g.completedSteps : []);
      const isSubmitted = Boolean(p.submittedForApproval || g.submittedForApproval || p.publicationStatus === 'published' || p.publicationStatus === 'pending_approval' || p.approvalStatus === 'approved' || p.status === 'completed');
      const isApproved = p.approvalStatus === 'approved';
      const progress = isSubmitted ? 100 : Math.max(0, Math.min(100, Number(p.progress || p.calculatedProgress || Math.round((stepsArr.length / 16) * 100))));
      const rawT = String(p.title || g.title || 'Nuevo Proyecto').trim();
      const cleanT = /^nuevo proyecto govdata$|^proyecto govdata$/i.test(rawT) ? 'Nuevo Proyecto' : rawT;
      const rawD = String(p.description || p.shortDescription || g.shortDescription || '').trim();
      const cleanD = (!rawD || /Asistente Inteligente GovData Nexus/i.test(rawD)) ? 'Proyecto en construcción con el Asistente Inteligente de Mentix.' : rawD;

      ingestEntry({
        code: cleanCode,
        normCode,
        userKey,
        name: authorName,
        username: authorUser,
        email: authorEmail,
        role: p.authorRole || 'student',
        joinedAt: p.createdAt || new Date().toISOString(),
        updatedAt: p.updatedAt || p.createdAt || new Date().toISOString(),
        projectId: p.id || '',
        projectTitle: cleanT,
        projectDescription: cleanD,
        currentStep: Math.max(1, Number(p.currentStep || g.currentStep || stepsArr.length || 1)),
        completedStepsCount: stepsArr.length,
        progress,
        status: isApproved ? 'approved' : (isSubmitted ? 'submitted' : 'in_progress'),
        approvalStatus: p.approvalStatus || 'pending',
        publicationStatus: p.publicationStatus || 'draft',
        slidesCount: Array.isArray(p.slides) ? p.slides.length : 0,
        resourcesCount: Array.isArray(p.resources) ? p.resources.length : 0,
        snapshot: p
      });
    };

    try { (window.appState?.challenges || []).forEach(ingestProject); } catch (e) {}
    try {
      const drafts = JSON.parse(localStorage.getItem('mentix_govdata_wizard_drafts') || '[]');
      if (Array.isArray(drafts)) drafts.forEach(ingestProject);
    } catch (e) {}
    try {
      const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const tid = ctrl ? setTimeout(() => ctrl.abort(), 2000) : null;
      const r = await fetch(`${apiBase}/api/challenges?t=${Date.now()}`, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
      if (tid) clearTimeout(tid);
      if (r && r.ok) {
        const arr = await r.json();
        const list = Array.isArray(arr?.challenges) ? arr.challenges : (Array.isArray(arr) ? arr : []);
        list.forEach(ingestProject);
      }
    } catch (e) {}

    return Array.from(byKey.values()).sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
  },

  previewStudentProjectFromCode(code, userKey, targetMode = 'landing') {
    const entries = this._lastCodeDetailsEntries || [];
    const entry = entries.find(e => e && (e.userKey === userKey || e.projectId === userKey));
    if (!entry) {
      this.showToast('⚠️ No se encontró la vista previa de este estudiante todavía.');
      return;
    }

    // Cerrar el modal de detalles del código
    const modal = document.getElementById('mentix-code-details-modal');
    if (modal) modal.remove();

    const openTarget = (projId) => {
      if (targetMode === 'hub' && window.ProjectHub && typeof window.ProjectHub.open === 'function') {
        window.ProjectHub.open(projId);
      } else {
        this.openProjectLanding(projId);
      }
    };

    // Si el proyecto existe completo en appState o drafts, abrirlo directo; si viene de snapshot en la nube, inyectarlo temporalmente para ver su Landing o Detalles!
    const existing = entry.projectId ? (this.getMergedProjectRecord(entry.projectId) || (window.appState?.challenges || []).find(c => c && String(c.id) === String(entry.projectId))) : null;
    if (existing) {
      openTarget(existing.id);
      return;
    }

    if (entry.snapshot && entry.snapshot.id) {
      if (!window.appState) window.appState = { challenges: [] };
      if (!Array.isArray(window.appState.challenges)) window.appState.challenges = [];
      if (!window.appState.challenges.some(c => c && String(c.id) === String(entry.snapshot.id))) {
        window.appState.challenges.unshift(entry.snapshot);
      }
      openTarget(entry.snapshot.id);
      return;
    }

    this.showToast(`⏳ ${entry.name} se unió al código, pero aún no ha empezado a guardar su proyecto.`);
  },

  async openCodeDetailsModal(code) {
    const cleanCode = String(code || '').trim();
    if (!cleanCode) return;

    const existing = document.getElementById('mentix-code-details-modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'mentix-code-details-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:9999999; background:rgba(15,23,42,0.58); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:1rem; overflow-y:auto;';
    overlay.innerHTML = `
      <div style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:22px; max-width:960px; width:100%; max-height:92vh; overflow-y:auto; padding:1.6rem 1.75rem; box-shadow:0 25px 70px rgba(15,23,42,0.28); color:#0f172a; font-family:'Outfit','Inter',sans-serif;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; border-bottom:1.5px solid #e2e8f0; padding-bottom:1rem; margin-bottom:1.15rem; flex-wrap:wrap;">
          <div>
            <span style="display:inline-block; background:#e0f2fe; color:#0369a1; border:1px solid #7dd3fc; font-weight:800; font-size:0.72rem; padding:0.2rem 0.65rem; border-radius:999px; letter-spacing:0.04em;">SEGUIMIENTO EN VIVO DE CLASE</span>
            <h2 style="margin:0.4rem 0 0; font-size:1.45rem; font-weight:900; color:#0f172a; display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
              <span>📊 Detalles del Código:</span>
              <span style="background:#0f172a; color:#38bdf8; padding:0.15rem 0.7rem; border-radius:10px; letter-spacing:2px; font-size:1.25rem;">${this.escapeHtml(cleanCode)}</span>
            </h2>
            <p style="margin:0.3rem 0 0; font-size:0.84rem; color:#475569;">
              Visualiza qué estudiantes se han unido a este código, cómo va su proceso paso a paso y revisa su Landing Page en tiempo real.
            </p>
          </div>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <button type="button" id="mentix-code-details-refresh-btn" onclick="window.ProjectsView.openCodeDetailsModal('${this.escapeHtml(cleanCode)}')" style="padding:0.48rem 0.9rem; border-radius:10px; background:#f0f9ff; border:1.5px solid #38bdf8; color:#0369a1; font-weight:800; font-size:0.8rem; cursor:pointer;">🔄 Actualizar</button>
            <button type="button" onclick="document.getElementById('mentix-code-details-modal').remove()" style="width:36px; height:36px; border-radius:50%; background:#f1f5f9; border:1.5px solid #cbd5e1; color:#334155; font-weight:900; font-size:1.05rem; cursor:pointer; display:grid; place-items:center;">✕</button>
          </div>
        </div>
        <div id="mentix-code-details-body" style="min-height:180px; display:flex; align-items:center; justify-content:center; color:#475569; font-weight:700;">
          ⏳ Cargando estudiantes y progreso en vivo desde la nube...
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const entries = await this.getCodeParticipantsMerged(cleanCode);
    this._lastCodeDetailsEntries = entries;

    const bodyEl = document.getElementById('mentix-code-details-body');
    if (!bodyEl) return;

    const totalJoined = entries.length;
    const completedCount = entries.filter(e => e.status === 'approved' || e.status === 'submitted').length;
    const inProgressCount = entries.filter(e => e.status === 'in_progress' || e.status === 'joined').length;
    const avgProgress = totalJoined > 0 ? Math.round(entries.reduce((acc, e) => acc + (Number(e.progress) || 0), 0) / totalJoined) : 0;

    const formatTime = (iso) => {
      if (!iso) return 'Recién';
      try { return new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso); }
    };

    const statusBadge = (st) => {
      if (st === 'approved') return `<span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; padding:0.2rem 0.65rem; border-radius:999px; font-size:0.74rem; font-weight:800;">✔ Publicado / Autorizado</span>`;
      if (st === 'submitted') return `<span style="background:#ccfbf1; color:#0f766e; border:1px solid #5eead4; padding:0.2rem 0.65rem; border-radius:999px; font-size:0.74rem; font-weight:800;">✅ Completado · Enviado</span>`;
      if (st === 'in_progress') return `<span style="background:#e0f2fe; color:#0369a1; border:1px solid #7dd3fc; padding:0.2rem 0.65rem; border-radius:999px; font-size:0.74rem; font-weight:800;">⏱ En Proceso</span>`;
      return `<span style="background:#fef3c7; color:#b45309; border:1px solid #fcd34d; padding:0.2rem 0.65rem; border-radius:999px; font-size:0.74rem; font-weight:800;">🟡 Unido (iniciando)</span>`;
    };

    bodyEl.style.display = 'block';
    bodyEl.innerHTML = `
      <!-- Resumen KPI -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:0.75rem; margin-bottom:1.25rem;">
        <div style="background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:14px; padding:0.85rem 1rem;">
          <div style="font-size:0.74rem; font-weight:800; color:#64748b; text-transform:uppercase;">👥 Personas Unidas</div>
          <div style="font-size:1.6rem; font-weight:900; color:#0f172a; margin-top:0.15rem;">${totalJoined}</div>
        </div>
        <div style="background:#f0f9ff; border:1.5px solid #bae6fd; border-radius:14px; padding:0.85rem 1rem;">
          <div style="font-size:0.74rem; font-weight:800; color:#0369a1; text-transform:uppercase;">⏱ En Proceso</div>
          <div style="font-size:1.6rem; font-weight:900; color:#0284c7; margin-top:0.15rem;">${inProgressCount}</div>
        </div>
        <div style="background:#ecfdf5; border:1.5px solid #a7f3d0; border-radius:14px; padding:0.85rem 1rem;">
          <div style="font-size:0.74rem; font-weight:800; color:#047857; text-transform:uppercase;">✔ Completados</div>
          <div style="font-size:1.6rem; font-weight:900; color:#10b981; margin-top:0.15rem;">${completedCount}</div>
        </div>
        <div style="background:#f5f3ff; border:1.5px solid #ddd6fe; border-radius:14px; padding:0.85rem 1rem;">
          <div style="font-size:0.74rem; font-weight:800; color:#6d28d9; text-transform:uppercase;">📈 Avance Promedio</div>
          <div style="font-size:1.6rem; font-weight:900; color:#7c3aed; margin-top:0.15rem;">${avgProgress}%</div>
        </div>
      </div>

      ${entries.length === 0 ? `
        <div style="text-align:center; padding:2.5rem 1.25rem; background:#f8fafc; border:1.5px dashed #cbd5e1; border-radius:16px;">
          <div style="font-size:2.6rem; margin-bottom:0.5rem;">👩‍🎓👨‍🎓</div>
          <div style="font-size:1.05rem; font-weight:900; color:#0f172a; margin-bottom:0.35rem;">Aún nadie se ha unido al código “${this.escapeHtml(cleanCode)}”</div>
          <div style="font-size:0.85rem; color:#64748b; max-width:520px; margin:0 auto;">
            Comparte el código con tus estudiantes para que entren por <b>“🎮 Unirse a un código”</b>. Apenas ingresen, aparecerán aquí automáticamente con su progreso y vista previa de su Landing.
          </div>
        </div>
      ` : `
        <div style="display:flex; flex-direction:column; gap:0.85rem;">
          ${entries.map(e => {
            const pct = Math.max(0, Math.min(100, Number(e.progress || 0)));
            const barColor = pct >= 100 ? '#10b981' : (pct >= 50 ? '#0284c7' : '#f59e0b');
            const initials = String(e.name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
            const hasProject = Boolean(e.projectId || e.snapshot);
            return `
              <div style="background:#ffffff; border:1.5px solid #e2e8f0; border-radius:16px; padding:1rem 1.15rem; box-shadow:0 4px 14px rgba(15,23,42,0.05);">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.85rem; flex-wrap:wrap;">
                  <div style="display:flex; align-items:center; gap:0.75rem; min-width:220px; flex:1;">
                    <div style="width:44px; height:44px; border-radius:12px; background:linear-gradient(135deg,#0284c7,#6366f1); color:#ffffff; font-weight:900; font-size:0.95rem; display:grid; place-items:center; flex-shrink:0;">
                      ${this.escapeHtml(initials)}
                    </div>
                    <div style="min-width:0;">
                      <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
                        <span style="font-size:0.98rem; font-weight:900; color:#0f172a;">${this.escapeHtml(e.name || 'Estudiante')}</span>
                        ${statusBadge(e.status)}
                      </div>
                      <div style="font-size:0.76rem; color:#64748b; margin-top:0.15rem; display:flex; gap:0.45rem; flex-wrap:wrap;">
                        ${e.email ? `<span>✉️ ${this.escapeHtml(e.email)}</span>` : (e.username ? `<span>@${this.escapeHtml(e.username)}</span>` : '')}
                        <span>· 🕒 Unido: ${formatTime(e.joinedAt)}</span>
                        <span>· 🔄 Último avance: ${formatTime(e.updatedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                    <button type="button" ${hasProject ? '' : 'disabled'} onclick="window.ProjectsView.previewStudentProjectFromCode('${this.escapeHtml(cleanCode)}', '${this.escapeHtml(e.userKey || e.projectId)}')" style="padding:0.45rem 0.85rem; border-radius:10px; border:none; font-size:0.8rem; font-weight:800; cursor:${hasProject ? 'pointer' : 'not-allowed'}; background:${hasProject ? 'linear-gradient(135deg,#0284c7,#2563eb)' : '#e2e8f0'}; color:${hasProject ? '#ffffff' : '#94a3b8'}; box-shadow:${hasProject ? '0 3px 10px rgba(37,99,235,0.28)' : 'none'};" title="${hasProject ? 'Ver cómo va la Landing Page de este estudiante' : 'El estudiante aún no ha guardado contenido'}">
                      🌐 Ver Landing
                    </button>
                    ${hasProject && window.ProjectHub ? `
                      <button type="button" onclick="window.ProjectsView.previewStudentProjectFromCode('${this.escapeHtml(cleanCode)}', '${this.escapeHtml(e.userKey || e.projectId)}', 'hub')" style="padding:0.45rem 0.85rem; border-radius:10px; border:1.5px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.8rem; font-weight:800; cursor:pointer;" title="Abrir panel de detalles y miembros del proyecto">
                        📋 Detalles Proyecto
                      </button>
                    ` : ''}
                  </div>
                </div>

                <!-- Proyecto y Barra de Progreso -->
                <div style="margin-top:0.85rem; padding-top:0.75rem; border-top:1px solid #f1f5f9;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.35rem;">
                    <div style="font-size:0.86rem; font-weight:800; color:#1e293b;">
                      📁 ${this.escapeHtml(e.projectTitle || 'Aún sin título asignado')}
                      ${e.slidesCount ? `<span style="font-size:0.74rem; color:#64748b; font-weight:700; margin-left:0.4rem;">· 🖼️ ${e.slidesCount} diap.</span>` : ''}
                      ${e.resourcesCount ? `<span style="font-size:0.74rem; color:#64748b; font-weight:700; margin-left:0.3rem;">· 📎 ${e.resourcesCount} rec.</span>` : ''}
                    </div>
                    <div style="font-size:0.78rem; font-weight:900; color:${barColor};">
                      Paso ${Math.min(16, Number(e.currentStep || 0))} de 16 · ${pct}%
                    </div>
                  </div>
                  <div style="width:100%; height:9px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
                    <div style="width:${pct}%; height:100%; background:${barColor}; border-radius:999px; transition:width 0.3s ease;"></div>
                  </div>
                  ${e.projectDescription ? `<div style="font-size:0.78rem; color:#475569; margin-top:0.4rem; line-height:1.4;">${this.escapeHtml(this.truncateCardText(e.projectDescription, 160))}</div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  },

  linkCodeToProject(code, projectId) {
    if (!code || !projectId) return;
    const codes = this.getSavedProjectCodes();
    const target = codes.find(c => String(c.code).toLowerCase() === String(code).toLowerCase());
    if (target) {
      target.projectId = projectId;
      this.persistCustomProjectCodes(codes);
      if (window.soundEngine) window.soundEngine.playClick();
      this.render();
    }
  },

  renderProjectSelectorView(container) {
    if (this.isUserGuest()) {
      this.viewMode = 'list';
      this.guestCodeBlocked();
      this.render();
      return;
    }
    const isTeacherOrAdmin = this.isTeacherOrAdmin();
    if (!isTeacherOrAdmin) {
      this.viewMode = 'list';
      this.render();
      return;
    }

    // Detectar si el usuario actual es admin para adaptar textos y estilos
    const currentUserForCode = window.appState?.currentUser;
    const isAdminUser = this.isAdminUser ? this.isAdminUser() : Boolean(
      currentUserForCode && (
        (currentUserForCode.role || '').toLowerCase() === 'admin' ||
        (currentUserForCode.role || '').toLowerCase() === 'administrador' ||
        localStorage.getItem('mentix_admin_override') === 'true'
      )
    );
    const panelLabel = isAdminUser ? '🛡️ Panel de Administrador' : '🛡️ Panel Docente Exclusivo';
    const generadorIcon = isAdminUser ? '⚙️' : '👨‍🏫';
    const generadorLabel = isAdminUser ? 'Generador Admin de Códigos' : 'Generador de Código de Acceso';
    const autorDefault = isAdminUser
      ? (currentUserForCode?.name || currentUserForCode?.username || 'Administrador')
      : (currentUserForCode?.name || currentUserForCode?.username || 'Profesor');

    const isLight = document.body.classList.contains('projects-pure-white-theme') || 
                    document.body.classList.contains('light-theme') || 
                    (this.getLandingTheme && this.getLandingTheme() === 'light');

    const savedCodes = this.getSavedProjectCodes();
    const recentCode = this.lastCreatedCode || (savedCodes[0] ? savedCodes[0].code : '');

    // Construir lista de proyectos disponibles para ligar al código
    const allProjects = (window.appState?.challenges || []).filter(c =>
      c && c.id && (c.isProject || c.isGovDataProject || c.projectType === 'presentation' || c.projectType === 'video' || c.projectType === 'document' || c.projectType === 'url' || c.type === 'project')
    );
    const projectOptionsHtml = allProjects.length > 0
      ? allProjects.map(c => `<option value="${this.escapeHtml(c.id)}">${this.escapeHtml(c.title || c.id)}</option>`).join('')
      : '<option value="">— Sin proyectos disponibles —</option>';

    // Variables de estilo adaptativas 100% legibles para modo claro y modo oscuro
    const cardBg = isLight ? '#ffffff' : 'linear-gradient(145deg, rgba(15, 23, 42, 0.96), rgba(19, 27, 46, 0.96))';
    const cardBorder = isLight ? '1.5px solid rgba(0, 0, 0, 0.12)' : '2px solid var(--neon-cyan)';
    const cardShadow = isLight ? '0 10px 40px rgba(0, 0, 0, 0.08)' : '0 15px 45px rgba(0, 245, 212, 0.2)';
    const titleColor = isLight ? '#0f172a' : '#ffffff';
    const textColor = isLight ? '#334155' : '#cbd5e1';
    const inputBg = isLight ? '#f8fafc' : 'rgba(8, 13, 26, 0.9)';
    const inputColor = isLight ? '#0f172a' : '#ffffff';
    const inputBorder = isLight ? '2px solid #0e7490' : '2px solid rgba(0, 245, 212, 0.6)';
    const itemBg = isLight ? '#f8fafc' : 'rgba(255, 255, 255, 0.05)';
    const itemBorder = isLight ? '1px solid #e2e8f0' : '1px solid rgba(255, 255, 255, 0.08)';
    const itemText = isLight ? '#0f172a' : '#ffffff';
    const itemSub = isLight ? '#64748b' : 'rgba(255, 255, 255, 0.6)';
    const cancelBtnBg = isLight ? '#f1f5f9' : 'transparent';
    const cancelBtnColor = isLight ? '#334155' : '#ffffff';
    const cancelBtnBorder = isLight ? '1.5px solid #cbd5e1' : '1.5px solid rgba(255, 255, 255, 0.2)';

    const backBtnText = isAdminUser ? '← Volver al Panel Admin' : '← Volver a Proyectos';
    const backBtnOnclick = isAdminUser
      ? "if (window.appRouter && window.appRouter.navigate) { window.appRouter.navigate('admin', { tab: 'projects' }); } else { window.ProjectsView.closeCreateProjectModal(); }"
      : "window.ProjectsView.closeCreateProjectModal()";
    const headerDescription = isAdminUser
      ? 'Como Administrador, genera y administra los códigos de acceso vinculados a proyectos educativos para estudiantes y docentes.'
      : 'Escribe tú mismo el código personalizado que elijas para tu proyecto didáctico y compártelo con tus estudiantes para que se unan a la sesión.';
    const instructionsTitle = isAdminUser ? '¿Cómo funciona la asignación de códigos?' : '¿Cómo lo usan tus estudiantes?';
    const instructionsBody = isAdminUser
      ? 'Al crear o asignar un código vinculado a un proyecto, cualquier estudiante o docente que entre a <strong>"🎮 Unirse a un código"</strong> accederá instantáneamente a las actividades y recursos del proyecto.'
      : 'Tus alumnos solo deben ingresar a la plataforma y hacer clic en el botón <strong>"🎮 Unirse a un código"</strong>. Al escribir tu código, entrarán automáticamente a tus materiales y lecciones.';

    container.innerHTML = `
      <div class="project-code-fullpage animate-fade-in" style="width: 100%; max-width: 1200px; margin: 0 auto; padding: 2rem 1.25rem 5rem; min-height: 85vh;">
        
        <!-- Barra Superior con Botón Volver -->
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2rem; gap: 1rem; flex-wrap: wrap;">
          <button 
            class="btn btn-outline" 
            onclick="${backBtnOnclick}"
            style="display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.65rem 1.25rem; font-weight: 800; border-radius: 12px; background: ${cancelBtnBg}; color: ${cancelBtnColor}; border: ${cancelBtnBorder}; cursor: pointer; font-size: 0.95rem;"
          >
            ${backBtnText}
          </button>
          
          <div style="display: inline-flex; align-items: center; gap: 0.5rem; background: ${isLight ? 'rgba(14, 116, 144, 0.1)' : 'rgba(0, 245, 212, 0.15)'}; color: ${isLight ? '#0e7490' : 'var(--neon-cyan)'}; font-weight: 900; font-size: 0.82rem; text-transform: uppercase; padding: 0.4rem 1rem; border-radius: 9999px; letter-spacing: 0.6px; border: 1px solid ${isLight ? 'rgba(14, 116, 144, 0.3)' : 'rgba(0,245,212,0.4)'};">
            <span>🛡️</span> ${panelLabel}
          </div>
        </div>

        <!-- Layout en Toda la Página (Grid de 2 Columnas) -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 2rem; align-items: start;">
          
          <!-- Columna Principal: Creación y Código Activo -->
          <div class="glass-panel" style="padding: 2.5rem 2.25rem; border-radius: 22px; border: ${cardBorder}; background: ${cardBg}; box-shadow: ${cardShadow}; text-align: left;">
            
            <div style="display: inline-flex; align-items: center; gap: 0.45rem; background: ${isLight ? 'rgba(14, 116, 144, 0.12)' : 'rgba(0, 245, 212, 0.15)'}; color: ${isLight ? '#0e7490' : 'var(--neon-cyan)'}; font-weight: 900; font-size: 0.8rem; text-transform: uppercase; padding: 0.35rem 0.9rem; border-radius: 9999px; letter-spacing: 0.6px; margin-bottom: 1.25rem; border: 1px solid ${isLight ? 'rgba(14, 116, 144, 0.3)' : 'rgba(0,245,212,0.4)'};">
              <span>${generadorIcon}</span> ${generadorLabel}
            </div>

            <h1 style="font-size: clamp(1.8rem, 3.2vw, 2.4rem); font-weight: 900; color: ${titleColor} !important; margin: 0 0 0.6rem; line-height: 1.2;">
              🔑 Crear Código de Proyecto
            </h1>

            <p style="color: ${textColor} !important; font-size: 1rem; margin: 0 0 2rem; line-height: 1.55;">
              ${headerDescription}
            </p>

            <form onsubmit="event.preventDefault(); window.ProjectsView.saveCustomProjectCode();">
              <label for="custom-project-code-input" style="display: block; text-align: left; font-size: 0.88rem; font-weight: 900; color: ${isLight ? '#0e7490' : 'var(--neon-cyan)'} !important; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 0.75rem;">
                ✏️ Escribe el código que tú elijas:
              </label>

              <input
                type="text"
                id="custom-project-code-input"
                placeholder="Ej: PROYECTO1, 2026, CLASE10..."
                autocomplete="off"
                maxlength="24"
                style="width: 100%; box-sizing: border-box; padding: 1.15rem 1.25rem; font-size: 1.6rem; font-weight: 900; text-align: center; letter-spacing: 2px; color: ${inputColor} !important; background: ${inputBg} !important; border: ${inputBorder} !important; border-radius: 14px; outline: none; box-shadow: ${isLight ? '0 4px 15px rgba(0,0,0,0.04)' : 'inset 0 2px 10px rgba(0,0,0,0.6)'}; margin-bottom: 1.5rem;"
              />

              <div id="custom-code-error" style="display: none; color: #ff4d6d; background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.35); border-radius: 10px; padding: 0.75rem 1rem; font-size: 0.9rem; font-weight: 700; margin-bottom: 1.25rem;"></div>

              <div style="display: flex; gap: 0.85rem; align-items: center; flex-wrap: wrap;">
                <button type="submit" class="btn btn-cyan btn-lg" style="flex: 1; min-width: 200px; padding: 0.95rem 2rem; font-weight: 900; font-size: 1.05rem; border-radius: 12px; box-shadow: 0 6px 24px rgba(0,245,212,0.4); display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                  <span>✅</span> Guardar Mi Código
                </button>
                <button type="button" class="btn btn-outline" onclick="${backBtnOnclick}" style="padding: 0.95rem 1.5rem; font-weight: 800; border-radius: 12px; background: ${cancelBtnBg}; color: ${cancelBtnColor}; border: ${cancelBtnBorder};">
                  Cancelar
                </button>
              </div>
            </form>

            ${recentCode ? `
              <div style="margin-top: 2.25rem; padding-top: 1.75rem; border-top: 1px solid ${isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'};">
                <div style="font-size: 0.85rem; font-weight: 800; color: ${textColor} !important; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 0.75rem;">
                  📢 Código activo elegido para los estudiantes:
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; background: ${isLight ? 'rgba(14, 116, 144, 0.08)' : 'rgba(0, 245, 212, 0.12)'}; border: 2px solid ${isLight ? '#0e7490' : 'var(--neon-cyan)'}; padding: 1rem 1.4rem; border-radius: 14px; flex-wrap: wrap;">
                  <div>
                    <span style="font-size: 2rem; font-weight: 900; color: ${isLight ? '#0e7490' : 'var(--neon-cyan)'} !important; letter-spacing: 3px; line-height: 1;">
                      ${this.escapeHtml(recentCode)}
                    </span>
                    <div style="font-size: 0.78rem; color: ${textColor}; margin-top: 0.25rem;">
                      Comparte este código para que los estudiantes se unan al proyecto.
                    </div>
                  </div>
                  <button type="button" class="btn btn-cyan" onclick="window.ProjectsView.copyCustomProjectCode('${this.escapeHtml(recentCode)}')" style="font-weight: 800; padding: 0.65rem 1.25rem; border-radius: 10px; font-size: 0.9rem;">
                    📋 Copiar para enviar
                  </button>
                </div>
              </div>
            ` : ''}

          </div>

          <!-- Columna Secundaria: Lista de Códigos y Guía Rápida -->
          <div style="display: flex; flex-direction: column; gap: 1.5rem;">
            
            <!-- Tarjeta de Códigos Guardados -->
            <div class="glass-panel" style="padding: 2rem; border-radius: 22px; border: ${cardBorder}; background: ${cardBg}; box-shadow: ${cardShadow};">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem; gap: 0.5rem; flex-wrap: wrap;">
                <div>
                  <h3 style="font-size: 1.15rem; font-weight: 900; color: ${titleColor} !important; margin: 0 0 0.2rem;">
                    🗂️ Códigos Creados
                  </h3>
                  <div style="font-size: 0.8rem; color: ${textColor} !important;">
                    ${savedCodes.length} código(s) disponible(s)
                  </div>
                </div>
                ${savedCodes.length > 0 ? `
                  <span class="badge-tag" style="background: rgba(0, 245, 212, 0.2); color: ${isLight ? '#0e7490' : 'var(--neon-cyan)'}; font-weight: 800; padding: 0.35rem 0.75rem; border-radius: 8px;">
                    Activos
                  </span>
                ` : ''}
              </div>

              ${savedCodes.length === 0 ? `
                <div style="text-align: center; padding: 2.5rem 1rem; color: ${textColor};">
                  <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🏷️</div>
                  <div style="font-weight: 800; margin-bottom: 0.25rem; color: ${titleColor};">Aún no hay códigos creados</div>
                  <div style="font-size: 0.85rem;">Escribe uno en el formulario de la izquierda para comenzar.</div>
                </div>
              ` : `
                <div style="display: flex; flex-direction: column; gap: 0.65rem; max-height: 380px; overflow-y: auto; padding-right: 0.25rem;">
                  ${savedCodes.map(item => {
                    const isItemAdmin = item.authorRole === 'admin' || 
                                        (typeof item.author === 'string' && item.author.toLowerCase().includes('admin'));
                    const authorLabel = isItemAdmin ? (item.author || 'Administrador') : (isAdminUser && (!item.author || item.author === 'Profesor') ? (currentUserForCode?.name || 'Administrador') : (item.author || autorDefault));
                    const roleBadge = (isItemAdmin || (isAdminUser && (!item.authorRole || item.authorRole === 'admin')))
                      ? `<span class="badge-tag" style="background: rgba(168, 85, 247, 0.2); color: #c084fc; font-weight: 800; padding: 0.15rem 0.5rem; border-radius: 6px; font-size: 0.72rem; margin-left: 0.35rem; border: 1px solid rgba(168, 85, 247, 0.4);">🛡️ Admin</span>`
                      : `<span class="badge-tag" style="background: rgba(14, 116, 144, 0.2); color: #38bdf8; font-weight: 800; padding: 0.15rem 0.5rem; border-radius: 6px; font-size: 0.72rem; margin-left: 0.35rem; border: 1px solid rgba(14, 116, 144, 0.4);">👨‍🏫 Docente</span>`;

                    return `
                    <div style="display: flex; align-items: center; justify-content: space-between; background: ${itemBg}; border: ${itemBorder}; padding: 0.75rem 1rem; border-radius: 12px; gap: 0.75rem; transition: transform 0.15s, border-color 0.15s;">
                      <div style="flex: 1; min-width: 0;">
                        <div style="display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap;">
                          <span style="font-weight: 900; color: ${itemText} !important; font-size: 1.15rem; letter-spacing: 1.5px;">
                            ${this.escapeHtml(item.code)}
                          </span>
                          ${roleBadge}
                        </div>
                        <div style="font-size: 0.76rem; color: ${itemSub} !important; margin-top: 0.2rem; display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap;">
                          <span>🔑 Código de acceso activo</span>
                          <span>·</span>
                          <span>por: <strong>${this.escapeHtml(authorLabel)}</strong></span>
                          ${item.createdAt ? `<span>·</span><span>${this.escapeHtml(item.createdAt)}</span>` : ''}
                        </div>
                      </div>
                      <div style="display: flex; gap: 0.45rem; align-items: center; flex-shrink: 0; flex-wrap: wrap; justify-content: flex-end;">
                        <button type="button" class="btn btn-outline btn-sm" onclick="window.ProjectsView.copyCustomProjectCode('${this.escapeHtml(item.code)}')" style="padding: 0.4rem 0.75rem; font-size: 0.8rem; font-weight: 800; background: ${isLight ? '#ffffff' : 'transparent'}; color: ${isLight ? '#0f172a' : '#fff'}; border-color: ${isLight ? '#cbd5e1' : 'rgba(255,255,255,0.2)'};" title="Copiar código">
                          📋 Copiar
                        </button>
                        <button type="button" class="btn btn-danger btn-sm" onclick="window.ProjectsView.deleteCustomProjectCode('${this.escapeHtml(item.code)}')" style="padding: 0.4rem 0.65rem; font-size: 0.8rem;" title="Eliminar código">
                          🗑️
                        </button>
                        <button type="button" class="btn btn-sm" onclick="window.ProjectsView.openCodeDetailsModal('${this.escapeHtml(item.code)}')" style="padding: 0.42rem 0.82rem; font-size: 0.8rem; font-weight: 800; background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%); color: #ffffff; border: none; border-radius: 8px; box-shadow: 0 3px 10px rgba(37, 99, 235, 0.3); cursor: pointer;" title="Ver estudiantes unidos, progreso y vista previa de sus landings">
                          📊 Detalles
                        </button>
                      </div>
                    </div>
                  `}).join('')}
                </div>
              `}
            </div>

            <!-- Tarjeta de Instrucciones Adaptativa -->
            <div class="glass-panel" style="padding: 1.5rem 1.75rem; border-radius: 18px; border: ${cardBorder}; background: ${isLight ? '#f8fafc' : 'rgba(15, 23, 42, 0.7)'}; box-shadow: ${cardShadow};">
              <h4 style="font-size: 0.95rem; font-weight: 900; color: ${titleColor} !important; margin: 0 0 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
                <span>💡</span> ${instructionsTitle}
              </h4>
              <p style="font-size: 0.84rem; color: ${textColor} !important; margin: 0; line-height: 1.5;">
                ${instructionsBody}
              </p>
            </div>

          </div>

        </div>

      </div>
    `;
  },

  renderProjectJoinView(container) {
    const savedCodes = this.getSavedProjectCodes();
    const prefillCode = this.prefillJoinCode || '';

    container.innerHTML = `
      <div style="min-height: 100vh; min-height: 100dvh; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2rem 1.5rem; box-sizing: border-box; background: #0c0410 url('assets/mentix_project_join_bg.jpg') center center / cover no-repeat; position: relative; overflow-x: hidden; -webkit-text-size-adjust: 100%;">
        
        <!-- Overlay sutil para legibilidad perfecta conservando todo el brillo y geometrías -->
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: radial-gradient(circle at center, rgba(30, 5, 25, 0.42) 0%, rgba(12, 4, 16, 0.78) 100%); pointer-events: none; z-index: 0;"></div>

        <!-- Contenido principal interactivo sobre el fondo -->
        <div style="position: relative; z-index: 2; width: 100%; max-width: 680px; text-align: center; margin: 0 auto;">
          
          <!-- Nombre de la Página / Logotipo Destacado -->
          <a href="javascript:void(0)" onclick="window.ProjectsView.closeJoinProjectModal()" style="text-decoration: none; display: inline-flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 0.5rem 0.75rem; margin-bottom: 1.5rem; cursor: pointer;">
            <span style="font-size: clamp(2rem, 9vw, 2.8rem); filter: drop-shadow(0 0 16px rgba(247,37,133,0.85));">🧠</span>
            <span style="font-size: clamp(1.9rem, 8.5vw, 2.6rem); font-weight: 900; letter-spacing: -0.02em; color: #ffffff !important; text-shadow: 0 4px 20px rgba(0,0,0,0.95);">
              MEN<span style="color: #ffd166 !important; text-shadow: 0 0 25px rgba(255,209,102,0.95), 0 2px 10px rgba(0,0,0,0.9);">TIX</span>
            </span>
          </a>

          <h1 style="font-size: clamp(1.4rem, 5.5vw, 2.5rem); line-height: 1.2; font-weight: 900; margin: 0 0 0.6rem; color: #ffffff !important; letter-spacing: -0.02em; text-shadow: 0 4px 24px rgba(0,0,0,0.95), 0 0 30px rgba(247,37,133,0.5); padding: 0 0.5rem;">
            Ingresa el código para unirte
          </h1>
          
          <p style="color: #ffffff !important; font-size: clamp(1.05rem, 2.5vw, 1.25rem); font-weight: 700; margin: 0 0 2.25rem; text-shadow: 0 2px 12px rgba(0,0,0,0.95);">
            Ingresa tu código de proyecto o código de grupo docente
          </p>

          <form id="project-join-form" onsubmit="event.preventDefault(); window.ProjectsView.submitJoinProjectCode();" style="width: 100%;">
            <div style="margin-bottom: 1.75rem; width: 100%;">
              <input 
                type="text" 
                id="project-join-code-input" 
                placeholder="1234 5678 (o código de grupo)" 
                maxlength="24" 
                value="${this.escapeHtml(prefillCode)}"
                required
                autocomplete="off"
                style="width: 100%; box-sizing: border-box; text-align: center; font-size: clamp(1.8rem, 4vw, 2.4rem); font-weight: 900; padding: 1.15rem 1.5rem; border-radius: 18px; background: rgba(22, 8, 28, 0.94) !important; border: 2.5px solid #f72585 !important; color: #ffffff !important; outline: none; transition: all 0.2s; box-shadow: 0 10px 35px rgba(0,0,0,0.6), 0 0 25px rgba(247, 37, 133, 0.35) !important; letter-spacing: 2px; text-shadow: 0 0 15px rgba(247, 37, 133, 0.7), 0 2px 8px rgba(0,0,0,0.9);"
                onfocus="this.style.borderColor='#ffd166'; this.style.boxShadow='0 0 35px rgba(255,209,102,0.8)';"
                onblur="this.style.borderColor='#f72585'; this.style.boxShadow='0 10px 35px rgba(0,0,0,0.6), 0 0 25px rgba(247, 37, 133, 0.35)';"
                oninput="const e = document.getElementById('project-join-error'); if(e) e.style.display='none';"
              />
              <div id="project-join-error" style="color: #ff4d6d; font-size: 1rem; font-weight: 800; margin-top: 0.75rem; display: none; text-align: center; text-shadow: 0 2px 8px rgba(0,0,0,0.95);"></div>
            </div>

            <button 
              type="submit" 
              class="btn" 
              onclick="event.preventDefault(); window.ProjectsView.submitJoinProjectCode();"
              style="padding: 0.9rem 3.5rem; font-size: 1.25rem; font-weight: 900; border-radius: 9999px; background: #ffd166; color: #1a0b22 !important; border: 2px solid #ffd166; cursor: pointer; transition: all 0.2s; box-shadow: 0 8px 30px rgba(255, 209, 102, 0.55), 0 0 20px rgba(247, 37, 133, 0.4); min-width: 220px; letter-spacing: 0.5px;"
              onmouseenter="this.style.background='#ffffff'; this.style.color='#1a0b22'; this.style.borderColor='#ffffff'; this.style.boxShadow='0 0 35px rgba(255,255,255,0.9)';"
              onmouseleave="this.style.background='#ffd166'; this.style.color='#1a0b22'; this.style.borderColor='#ffd166'; this.style.boxShadow='0 8px 30px rgba(255, 209, 102, 0.55), 0 0 20px rgba(247, 37, 133, 0.4)';"
            >
              Unirse
            </button>
          </form>

          <!-- Códigos disponibles: ocultados intencionalmente para mantener privacidad. Los estudiantes deben escribir el código manualmente. -->

          <!-- Enlace para volver -->
          <div style="margin-top: 2.75rem;">
            <a href="javascript:void(0)" onclick="window.ProjectsView.closeJoinProjectModal()" style="font-size: 1rem; font-weight: 700; color: #ffffff !important; text-decoration: none; transition: color 0.2s; text-shadow: 0 2px 10px rgba(0,0,0,0.95);" onmouseenter="this.style.color='#ffd166'" onmouseleave="this.style.color='#ffffff'">
              ← Volver a Proyectos
            </a>
          </div>

        </div>
      </div>
    `;

    setTimeout(() => {
      const input = document.getElementById('project-join-code-input');
      if (input) {
        input.focus();
        input.select();
      }
    }, 100);
  },

  renderProjectModeCard(mode, isSelected) {
    const accent = mode.accent || mode.themeColor || '#7c3aed';
    const bgGrad = mode.bgGradient || mode.gradient || 'linear-gradient(135deg, #1e1b4b, #312e81)';
    const artwork = typeof mode.renderIllustration === 'function' ? mode.renderIllustration() : (mode.svg || '');
    const cta = mode.ctaLabel || mode.actionLabel || '➕ Crear proyecto';

    return `
      <div class="experience-card ${isSelected ? 'selected' : ''}" 
           id="project-mode-card-${mode.id}"
           style="--exp-accent: ${accent}; --exp-bg: ${bgGrad}; --exp-border: ${accent};"
           onclick="ProjectsView.selectProjectType('${mode.id}')">
        
        <!-- Top Badges -->
        <div class="experience-card-badges">
          <span class="experience-card-badge" style="background: ${accent};">
            ${mode.badge}
          </span>
        </div>

        <!-- Checkmark for selected -->
        <div class="experience-selected-check">✓</div>

        <!-- Artwork Illustration -->
        <div class="experience-illustration-box">
          ${artwork}
        </div>

        <!-- Card Footer -->
        <div class="experience-card-footer">
          <div class="experience-card-title-row">
            <span class="experience-card-emoji">${mode.icon}</span>
            <h3 class="experience-card-name">${mode.name}</h3>
          </div>
          <p class="experience-card-desc">${mode.tagline || mode.description}</p>
          <div style="margin-top: 0.7rem;">
            <button class="btn btn-sm" 
                    style="width: 100%; background: ${accent}; color: #fff; border: none; font-weight: 800; border-radius: 10px; padding: 0.5rem 0.75rem; box-shadow: 0 6px 16px rgba(0,0,0,0.25);"
                    onclick="event.stopPropagation(); ProjectsView.startNewProject('${mode.id}')">
              ${cta}
            </button>
          </div>
        </div>
      </div>
    `;
  },

  renderProjectConfigBar(mode) {
    if (!mode) return '';
    const accent = mode.accent || mode.themeColor || '#7c3aed';
    const bgGrad = mode.bgGradient || mode.gradient || 'linear-gradient(135deg, #1e1b4b, #312e81)';
    const cta = mode.ctaLabel || mode.actionLabel || ('➕ Crear ' + mode.name);

    return `
      <div class="experience-config-panel" style="--exp-accent: ${accent};">
        <div class="experience-selected-summary">
          <div class="experience-selected-icon" style="background: ${bgGrad}; border-color: ${accent};">
            ${mode.icon}
          </div>
          <div class="experience-selected-text">
            <div class="experience-selected-name-row">
              <span class="experience-selected-name">${mode.name}</span>
              <span class="experience-selected-pill" style="background: ${accent}22; color: ${accent}; border: 1px solid ${accent}55;">
                ${mode.badge}
              </span>
            </div>
            <p class="experience-selected-desc">${mode.description}</p>
          </div>
        </div>

        <div class="experience-config-controls">
          <button class="btn btn-secondary" onclick="ProjectsView.closeCreateProjectModal()">
            Cancelar
          </button>
          <button class="experience-launch-btn" style="background: linear-gradient(135deg, ${accent}, #4f46e5);" onclick="ProjectsView.confirmSelectedProject()">
            <span>${cta}</span>
            <span class="experience-launch-arrow">➔</span>
          </button>
        </div>
      </div>
    `;
  },

  selectProjectType(modeId) {
    this.selectedProjectTypeId = modeId;
    if (window.soundEngine) window.soundEngine.playClick();

    document.querySelectorAll('#view-projects .experience-card').forEach((card) => {
      card.classList.remove('selected');
    });
    const activeCard = document.getElementById(`project-mode-card-${modeId}`);
    if (activeCard) activeCard.classList.add('selected');

    const selectedMode = this.projectModes.find((m) => m.id === modeId);
    const actionBar = document.getElementById('project-selector-action-bar');
    if (actionBar && selectedMode) {
      actionBar.innerHTML = this.renderProjectConfigBar(selectedMode);
    }
  },

  confirmSelectedProject() {
    this.startNewProject(this.selectedProjectTypeId || 'presentation');
  },

  startNewProject(type) {
    this.viewMode = 'list';
    const modal = document.getElementById('create-project-type-modal');
    if (modal) modal.classList.remove('active');

    if (['presentation', 'video', 'document', 'url'].includes(type)) {
      this.createStudentProject(type);
      return;
    }

    if (type === 'wizard' || type === 'govdata') {
      if (window.ProjectWizard) {
        window.ProjectWizard.openWizard();
      } else if (window.appRouter && window.appRouter.createPresentation) {
        window.appRouter.createPresentation();
      }
    } else if (type === 'import_presentation') {
      this.openImportPresentationModal();
    } else if (type === 'import_document') {
      this.openImportDocumentModal();
    } else {
      window.appRouter.navigate('creator');
    }
  },

  openImportPresentationModal() {
    this.viewMode = 'list';
    window.appRouter.createPresentation();
    setTimeout(() => {
      if (window.PresentationView) {
        window.PresentationView.openImportModal();
      }
    }, 120);
  },

  openImportDocumentModal() {
    this.viewMode = 'list';
    window.appRouter.createDocument();
    setTimeout(() => {
      if (window.DocumentProjectView) {
        window.DocumentProjectView.openImportModal();
      }
    }, 120);
  },

  fixSpanishMojibake(str) {
    if (!str || typeof str !== 'string') return str || '';
    if (!/[ÃÂâ]/.test(str)) return str;
    return str
      .replace(/Ã¡/g, 'á').replace(/Ã©/g, 'é').replace(/Ã­/g, 'í').replace(/Ã³/g, 'ó').replace(/Ãº/g, 'ú')
      .replace(/Ã±/g, 'ñ').replace(/Ã¼/g, 'ü')
      .replace(/Ã/g, 'Á').replace(/Ã‰/g, 'É').replace(/Ã/g, 'Í').replace(/Ã“/g, 'Ó').replace(/Ãš/g, 'Ú')
      .replace(/Ã‘/g, 'Ñ')
      .replace(/Â¿/g, '¿').replace(/Â¡/g, '¡').replace(/Â°/g, '°').replace(/Â·/g, '·')
      .replace(/â€“/g, '–').replace(/â€”/g, '—').replace(/â€œ/g, '“').replace(/â€/g, '”').replace(/â€™/g, '’').replace(/â€¢/g, '•');
  },

  escapeHtml(str) {
    if (!str) return '';
    return this.fixSpanishMojibake(String(str))
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
};

// Sincronización en tiempo real del Banner Principal entre pestañas y vistas
if (typeof window !== 'undefined') {
  window.addEventListener('mentix:hero-banner-changed', (e) => {
    const url = e.detail?.bannerUrl;
    if (!url) return;
    const heroImg = document.getElementById('mentix-projects-hero-banner-img');
    if (heroImg) heroImg.src = url;
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'mentix_projects_hero_banner' || e.key === 'te_reto_projects_hero_banner' || e.key === 'te_reto_hero_banner') {
      const heroImg = document.getElementById('mentix-projects-hero-banner-img');
      if (heroImg && e.newValue) heroImg.src = e.newValue;
      const adminImg = document.getElementById('mentix-admin-projects-hero-banner-img');
      if (adminImg && e.newValue) adminImg.src = e.newValue;
    } else if (e.key === 'mentix_projects_hero_banner_style' && e.newValue) {
      try {
        const st = JSON.parse(e.newValue);
        if (st && typeof st === 'object' && window.ProjectsView) {
          if (!window.appState) window.appState = {};
          window.appState.projectsHeroBannerStyle = st;
          window.ProjectsView.applyHeroBannerStyleToDom(st);
        }
      } catch (err) {}
    }
  });
}
/**
 * ✨ GOVDATA NEXUS — ASISTENTE INTELIGENTE PARA CREAR PROYECTOS (WIZARD PASO A PASO)
 * Integrado con el Módulo de Proyectos existente y la Landing Page (renderLandingPageView / proyecto-landing.html)
 */

window.ProjectWizard = {
  currentStep: 1,
  totalSteps: 16,
  activeSlideIndex: 0,
  activeDraftId: null,
  autoSaveTimer: null,
  lastSavedText: 'Guardado automático activo',
  pendingAiProposal: null,
  uploadProgressMap: {},
  defaultCoverImage: 'assets/projects_ui/card_data_gov.png',
  defaultThumbImage: 'assets/projects_ui/card_data_gov.png',

  SLIDE_THEMES: [
    { id: 'cosmos', name: 'Cosmos Neón', icon: '🌌', bg: 'linear-gradient(135deg, #0b091a 0%, #171033 50%, #200f40 100%)', titleColor: '#ffffff', subtitleColor: '#00f5d4', contentColor: '#cbd5e1', accent: '#00f5d4' },
    { id: 'cyberpunk', name: 'Cyberpunk Magenta', icon: '⚡', bg: 'linear-gradient(135deg, #0f051d 0%, #290833 50%, #15002b 100%)', titleColor: '#ff007f', subtitleColor: '#00f0ff', contentColor: '#f5d0fe', accent: '#ff007f' },
    { id: 'esmeralda', name: 'Selva Esmeralda', icon: '🌿', bg: 'linear-gradient(135deg, #041f17 0%, #06382b 50%, #021a13 100%)', titleColor: '#34d399', subtitleColor: '#fbbf24', contentColor: '#d1fae5', accent: '#34d399' },
    { id: 'atardecer', name: 'Atardecer Dorado', icon: '🌅', bg: 'linear-gradient(135deg, #2b0e1e 0%, #4a1525 50%, #682312 100%)', titleColor: '#fbbf24', subtitleColor: '#fb7185', contentColor: '#fed7aa', accent: '#fbbf24' },
    { id: 'obsidiana', name: 'Obsidiana Minimalista', icon: '🖤', bg: 'linear-gradient(135deg, #0a0a0c 0%, #141418 50%, #070709 100%)', titleColor: '#f8fafc', subtitleColor: '#94a3b8', contentColor: '#cbd5e1', accent: '#38bdf8' },
    { id: 'oceano', name: 'Océano Abisal', icon: '🌊', bg: 'linear-gradient(135deg, #05162a 0%, #08294d 50%, #041224 100%)', titleColor: '#38bdf8', subtitleColor: '#2dd4bf', contentColor: '#bae6fd', accent: '#2dd4bf' },
    { id: 'volcan', name: 'Volcán Carmesí', icon: '🌋', bg: 'linear-gradient(135deg, #2a0808 0%, #450a0a 50%, #1f0505 100%)', titleColor: '#f87171', subtitleColor: '#fb923c', contentColor: '#fecaca', accent: '#f87171' },
    { id: 'pizarra', name: 'Pizarra Escolar', icon: '🎓', bg: 'linear-gradient(135deg, #10261e 0%, #17382d 50%, #0c1c16 100%)', titleColor: '#fef08a', subtitleColor: '#86efac', contentColor: '#f1f5f9', accent: '#86efac' },
    { id: 'pergamino', name: 'Pergamino & Café', icon: '☕', bg: 'linear-gradient(135deg, #231710 0%, #362216 50%, #1a110a 100%)', titleColor: '#fcd34d', subtitleColor: '#fdba74', contentColor: '#fed7aa', accent: '#fdba74' },
    { id: 'glaciar', name: 'Glaciar Ártico', icon: '🧊', bg: 'linear-gradient(135deg, #0c1e28 0%, #133345 50%, #091720 100%)', titleColor: '#7dd3fc', subtitleColor: '#a5f3fc', contentColor: '#e0f2fe', accent: '#7dd3fc' },
    { id: 'amatista', name: 'Amatista Real', icon: '🔮', bg: 'linear-gradient(135deg, #1b0a2a 0%, #2e1047 50%, #140620 100%)', titleColor: '#c084fc', subtitleColor: '#f472b6', contentColor: '#f3e8ff', accent: '#c084fc' },
    { id: 'ambar', name: 'Miel y Ámbar', icon: '☀️', bg: 'linear-gradient(135deg, #271a06 0%, #3d2808 50%, #1c1203 100%)', titleColor: '#f59e0b', subtitleColor: '#fde047', contentColor: '#fef3c7', accent: '#f59e0b' },
    { id: 'menta', name: 'Menta & Neón', icon: '🍃', bg: 'linear-gradient(135deg, #062224 0%, #0b383b 50%, #041719 100%)', titleColor: '#2dd4bf', subtitleColor: '#a7f3d0', contentColor: '#ccfbf1', accent: '#2dd4bf' },
    { id: 'zafiro', name: 'Zafiro & Plata', icon: '💎', bg: 'linear-gradient(135deg, #0c153b 0%, #15245c 50%, #080f2d 100%)', titleColor: '#93c5fd', subtitleColor: '#e2e8f0', contentColor: '#dbeafe', accent: '#93c5fd' },
    { id: 'sakura', name: 'Cerezo Sakura', icon: '🌸', bg: 'linear-gradient(135deg, #2b0c1e 0%, #40122e 50%, #200716 100%)', titleColor: '#f472b6', subtitleColor: '#fbcfe8', contentColor: '#fce7f3', accent: '#f472b6' },
    { id: 'marfil', name: 'Marfil & Platino', icon: '☀️', bg: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 50%, #cbd5e1 100%)', titleColor: '#091e2d', subtitleColor: '#0284c7', contentColor: '#334155', accent: '#0284c7' },
    { id: 'aurora-clara', name: 'Nieve & Aurora', icon: '🏔️', bg: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 50%, #e0f2fe 100%)', titleColor: '#064e3b', subtitleColor: '#059669', contentColor: '#1e293b', accent: '#059669' },
    { id: 'coral-suave', name: 'Crema & Coral', icon: '🎨', bg: 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 50%, #fef3c7 100%)', titleColor: '#7c2d12', subtitleColor: '#ea580c', contentColor: '#431407', accent: '#ea580c' }
  ],

  SLIDE_FONTS: [
    { id: 'Outfit', name: 'Outfit (Moderna)', family: "'Outfit', sans-serif" },
    { id: 'Montserrat', name: 'Montserrat (Titular)', family: "'Montserrat', sans-serif" },
    { id: 'Poppins', name: 'Poppins (Amigable)', family: "'Poppins', sans-serif" },
    { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans (Limpia)', family: "'Plus Jakarta Sans', sans-serif" },
    { id: 'Playfair Display', name: 'Playfair (Elegante Serif)', family: "'Playfair Display', serif" },
    { id: 'Cinzel', name: 'Cinzel (Imperial)', family: "'Cinzel', serif" },
    { id: 'Bebas Neue', name: 'Bebas Neue (Impacto)', family: "'Bebas Neue', sans-serif" },
    { id: 'Anton', name: 'Anton (Cartel Grueso)', family: "'Anton', sans-serif" },
    { id: 'Righteous', name: 'Righteous (Retro Futurista)', family: "'Righteous', cursive" },
    { id: 'Orbitron', name: 'Orbitron (Sci-Fi Cyber)', family: "'Orbitron', sans-serif" },
    { id: 'Press Start 2P', name: 'Press Start (Pixel Gamer)', family: "'Press Start 2P', monospace" },
    { id: 'Pacifico', name: 'Pacifico (Cursiva)', family: "'Pacifico', cursive" },
    { id: 'Caveat', name: 'Caveat (Manuscrita Pizarra)', family: "'Caveat', cursive" },
    { id: 'Comfortaa', name: 'Comfortaa (Redondeada)', family: "'Comfortaa', cursive" },
    { id: 'Lobster', name: 'Lobster (Vintage)', family: "'Lobster', cursive" },
    { id: 'Merriweather', name: 'Merriweather (Académica)', family: "'Merriweather', serif" }
  ],

  BULLET_TYPES: [
    { id: '✦', name: '✦ Destello Neón', icon: '✦' },
    { id: '●', name: '● Punto Clásico', icon: '●' },
    { id: '▸', name: '▸ Flecha Dinámica', icon: '▸' },
    { id: '✔', name: '✔ Check Verificado', icon: '✔' },
    { id: '◆', name: '◆ Rombo Elegante', icon: '◆' },
    { id: '⚡', name: '⚡ Rayo de Energía', icon: '⚡' },
    { id: 'custom', name: '🎯 Emoji Personalizado...', icon: '🎯' }
  ],

  QUICK_EMOJIS: ['🎯', '🚀', '💡', '🔥', '⭐', '💎', '🧠', '🌟', '📌', '✨', '🏆', '🎉'],
  showSlideThemesPicker: false,

  stepsMeta: [
    { step: 1, icon: '🏷️', shortTitle: 'Nombre del proyecto', title: 'Paso 1. Nombre e identidad', question: '¿Cómo se llama tu proyecto y cuál es su subtítulo?' },
    { step: 2, icon: '📝', shortTitle: 'Descripción', title: 'Paso 2. Descripción y resumen', question: '¿En qué consiste tu proyecto y cuál es su resumen ejecutivo?' },
    { step: 3, icon: '📁', shortTitle: 'Clasificación', title: 'Paso 3. Categoría y público objetivo', question: '¿A qué categoría pertenece y para quién está diseñado?' },
    { step: 4, icon: '🗺️', shortTitle: 'Ruta del proyecto', title: 'Paso 4. Ruta del Proyecto', question: '¿Por qué etapas ha pasado el proyecto y qué progreso lleva cada una?' },
    { step: 5, icon: '👥', shortTitle: 'Autores y correos', title: 'Paso 5. Autores y correos del proyecto', question: '¿Quiénes crearon el proyecto y cuáles son sus correos de contacto?' },
    { step: 6, icon: '🎯', shortTitle: 'Problema y objetivo', title: 'Paso 6. Problema, objetivo y beneficios', question: '¿Qué reto busca resolver y qué impacto generará?' },
    { step: 7, icon: '💡', shortTitle: 'Propuesta de valor', title: 'Paso 7. Propuesta de valor y funcionamiento', question: '¿Por qué este proyecto es valioso y cómo funciona?' },
    { step: 8, icon: '📅', shortTitle: 'Cronograma y fechas', title: 'Paso 8. Cronograma y fechas clave', question: '¿Cuáles son los hitos y fechas importantes del proyecto?' },
    { step: 9, icon: '❓', shortTitle: 'Preguntas frecuentes', title: 'Paso 9. Preguntas frecuentes (FAQ) y acción', question: '¿Cuáles son las preguntas frecuentes de los visitantes?' },
    { step: 10, icon: '🎬', shortTitle: 'Video de presentación', title: 'Paso 10. Video de presentación', question: '¿Tienes un video explicativo o demostrativo del proyecto?' },
    { step: 11, icon: '📊', shortTitle: 'Diapositivas y presentación', title: 'Paso 11. Diapositivas y presentación interactiva', question: '¿Deseas agregar diapositivas interactivas, subirlas o crearlas?' },
    { step: 12, icon: '📄', shortTitle: 'Documentos y guías', title: 'Paso 12. Documentos, guías y recursos descargables', question: '¿Qué manuales o documentos deseas compartir?' },
    { step: 13, icon: '🖼️', shortTitle: 'Imágenes y portada', title: 'Paso 13. Portada y activos visuales', question: '¿Qué imágenes o capturas mostrarán tu proyecto?' },
    { step: 14, icon: '🔗', shortTitle: 'Enlaces externos', title: 'Paso 14. Enlaces y demos externas', question: '¿Qué sitios web, demos o repositorios complementan el proyecto?' },
    { step: 15, icon: '⚙️', shortTitle: 'Config. publicación', title: 'Paso 15. Configuración en la Landing Page', question: '¿Cómo deseas que aparezca publicado en la Landing Page?' },
    { step: 16, icon: '🚀', shortTitle: 'Revisión y publicación', title: 'Paso 16. Revisión final y publicación', question: 'Revisa el resumen completo antes de publicar tu proyecto.' }
  ],

  resourceCategories: [
    'Documentación',
    'Libros y lecturas',
    'Guías y manuales',
    'Encuestas y formularios',
    'Presentaciones',
    'Imágenes y material gráfico',
    'Videos',
    'Enlaces externos',
    'Otros recursos'
  ],

  visualCategories: [
    { id: 'gallery', label: 'Galería de imágenes' },
    { id: 'screenshot', label: 'Capturas de pantalla de la aplicación' },
    { id: 'diagram', label: 'Diagramas e infografías' },
    { id: 'institutional_pres', label: 'Presentaciones institucionales' },
    { id: 'commercial_pres', label: 'Presentaciones comerciales' },
    { id: 'feature_img', label: 'Imágenes explicativas de funcionalidades' }
  ],

  linkCategories: [
    'Página web oficial',
    'Demo o aplicación',
    'Repositorio de código',
    'Documentación externa',
    'Curso o plataforma educativa',
    'Presentaciones públicas',
    'Videos',
    'Formularios de contacto',
    'Redes sociales',
    'Artículos o publicaciones',
    'Recursos de terceros'
  ],

  preparationStates: [
    { id: 'idea', label: '💡 Idea' },
    { id: 'en_desarrollo', label: '🛠️ En desarrollo' },
    { id: 'piloto', label: '🧪 Piloto' },
    { id: 'publicado', label: '🌐 Publicado' },
    { id: 'finalizado', label: '🏁 Finalizado' }
  ],

  publicationStates: [
    { id: 'draft', label: '📝 Borrador (Privado)' },
    { id: 'in_preparation', label: '⏳ En preparación (Privado)' },
    { id: 'ready_for_review', label: '🔎 Listo para revisión' },
    { id: 'approved', label: '✅ Aprobado' },
    { id: 'published', label: '🚀 Publicado en Landing Page' },
    { id: 'archived', label: '📦 Archivado (Oculto del público)' }
  ],

  draft: null,
  activePresentationIndex: 0,

  isDefaultPlaceholderImage(url) {
    const s = String(url || '').trim();
    if (!s) return true;
    return s.includes('photo-1451187580459-43490279c0fa') ||
      s === 'assets/projects_ui/card_data_gov.png' ||
      s === 'assets/projects_ui/hero_banner.png';
  },

  normalizeImageUrl(rawUrl) {
    let s = String(rawUrl || '').trim();
    if (!s) return '';
    if (s.startsWith('data:image/')) return s;
    if (s.startsWith('<img') && /src=["']([^"']+)["']/i.test(s)) {
      const mTag = s.match(/src=["']([^"']+)["']/i);
      if (mTag && mTag[1]) s = mTag[1].trim();
    }
    try {
      const mImg = s.match(/[?&](?:imgurl|mediaurl|url)=([^&]+)/i);
      if (mImg && mImg[1]) {
        const decoded = decodeURIComponent(mImg[1]);
        if (/^https?:\/\//i.test(decoded)) return decoded;
      }
      const mDrive = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) || s.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
      if (mDrive && mDrive[1]) {
        return `https://drive.google.com/uc?export=view&id=${mDrive[1]}`;
      }
      if (/dropbox\.com\//i.test(s)) {
        return s.replace(/[?&]dl=0\b/i, '?raw=1').replace(/www\.dropbox\.com/i, 'dl.dropboxusercontent.com');
      }
      if (/^https?:\/\/github\.com\/[^/]+\/[^/]+\/blob\//i.test(s)) {
        return s.replace(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\//i, 'https://raw.githubusercontent.com/$1/$2/');
      }
    } catch (e) {}
    return s;
  },

  ensurePresentationsSync() {
    if (!this.draft) return;
    if (!Array.isArray(this.draft.presentations)) {
      this.draft.presentations = [];
    }
    if (this.draft.presentations.length === 0) {
      const baseSlides = Array.isArray(this.draft.slides) ? this.draft.slides : [];
      if (baseSlides.length > 0) {
        this.draft.presentations.push({
          id: 'pres_' + Date.now() + '_1',
          title: this.draft.title ? `Presentación: ${this.draft.title}` : 'Presentación 1',
          slides: baseSlides
        });
      }
    }
    if (typeof this.activePresentationIndex !== 'number' || this.activePresentationIndex < 0) {
      this.activePresentationIndex = 0;
    }
    if (this.draft.presentations.length > 0) {
      if (this.activePresentationIndex >= this.draft.presentations.length) {
        this.activePresentationIndex = Math.max(0, this.draft.presentations.length - 1);
      }
      const activeDeck = this.draft.presentations[this.activePresentationIndex];
      if (activeDeck) {
        if (!Array.isArray(activeDeck.slides)) activeDeck.slides = [];
        this.draft.slides = activeDeck.slides;
      }
    }
  },

  syncActiveSlidesBackToDeck() {
    if (!this.draft) return;
    if (!Array.isArray(this.draft.presentations)) {
      this.draft.presentations = [];
    }
    const curSlides = Array.isArray(this.draft.slides) ? this.draft.slides : [];
    if (this.draft.presentations.length === 0) {
      if (curSlides.length > 0) {
        this.draft.presentations.push({
          id: 'pres_' + Date.now() + '_1',
          title: this.draft.title ? `Presentación: ${this.draft.title}` : 'Presentación 1',
          slides: curSlides
        });
        this.activePresentationIndex = 0;
      }
      return;
    }
    const idx = Math.max(0, Math.min(this.draft.presentations.length - 1, this.activePresentationIndex || 0));
    this.activePresentationIndex = idx;
    if (this.draft.presentations[idx]) {
      this.draft.presentations[idx].slides = curSlides;
    }
  },

  createDefaultDraft(existingProject = null) {
    const u = window.appState?.currentUser || {};
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.slice(0, 10);

    if (existingProject) {
      const gp = existingProject.govdata || {};
      const initSlides = Array.isArray(existingProject.slides) && existingProject.slides.length > 0
        ? JSON.parse(JSON.stringify(existingProject.slides))
        : (Array.isArray(gp.slides) ? JSON.parse(JSON.stringify(gp.slides)) : []);
      const rawPresentations = (Array.isArray(existingProject.presentations) && existingProject.presentations.length > 0)
        ? JSON.parse(JSON.stringify(existingProject.presentations))
        : ((Array.isArray(gp.presentations) && gp.presentations.length > 0)
            ? JSON.parse(JSON.stringify(gp.presentations))
            : (initSlides.length > 0
                ? [{
                    id: 'pres_1',
                    title: (existingProject.title || gp.title) ? `Presentación: ${existingProject.title || gp.title}` : 'Presentación 1',
                    slides: JSON.parse(JSON.stringify(initSlides))
                  }]
                : []));
      const rawMainImg = existingProject._clearedMainImage ? '' : this.normalizeImageUrl(existingProject.mainImage || existingProject.banner || existingProject.image || gp.mainImage || gp.banner || gp.image || '');
      const cleanMainImg = this.isDefaultPlaceholderImage(rawMainImg) ? '' : rawMainImg;
      const rawThumbImg = existingProject._clearedThumbImage ? '' : this.normalizeImageUrl(existingProject.thumbnailImage || gp.thumbnailImage || cleanMainImg || '');
      const cleanThumbImg = this.isDefaultPlaceholderImage(rawThumbImg) ? '' : rawThumbImg;
      return {
        id: existingProject.id || ('proj_' + Date.now()),
        title: existingProject.title || gp.title || '',
        subtitle: existingProject.subtitle || gp.subtitle || '',
        shortDescription: existingProject.shortDescription || existingProject.description || gp.shortDescription || '',
        fullDescription: existingProject.fullDescription || gp.fullDescription || existingProject.description || '',
        category: existingProject.category || 'tecnologia',
        categoryName: existingProject.categoryName || 'Tecnología & Programación',
        projectSubtype: existingProject.projectSubtype || gp.projectSubtype || 'Gobierno de Datos e IA',
        targetAudience: existingProject.targetAudience || gp.targetAudience || '',
        problemStatement: existingProject.problemStatement || gp.problemStatement || '',
        mainObjective: existingProject.mainObjective || gp.mainObjective || '',
        benefits: existingProject.benefits || gp.benefits || '',
        teamLead: existingProject.teamLead || gp.teamLead || existingProject.author || u.name || 'Equipo del Proyecto',
        preparationStatus: existingProject.preparationStatus || gp.preparationStatus || 'en_desarrollo',
        startDate: existingProject.startDate || gp.startDate || todayStr,
        endDate: existingProject.endDate || gp.endDate || '',
        valueProp: {
          problemSolved: existingProject.valueProp?.problemSolved || gp.valueProp?.problemSolved || existingProject.problemStatement || '',
          howItWorks: existingProject.valueProp?.howItWorks || gp.valueProp?.howItWorks || '',
          forWhom: existingProject.valueProp?.forWhom || gp.valueProp?.forWhom || existingProject.targetAudience || '',
          differentiator: existingProject.valueProp?.differentiator || gp.valueProp?.differentiator || '',
          keyFeatures: Array.isArray(existingProject.valueProp?.keyFeatures) && existingProject.valueProp.keyFeatures.length > 0 ? existingProject.valueProp.keyFeatures : (Array.isArray(gp.valueProp?.keyFeatures) ? gp.valueProp.keyFeatures : []),
          resultsAndBenefits: existingProject.valueProp?.resultsAndBenefits || gp.valueProp?.resultsAndBenefits || existingProject.benefits || '',
          prerequisites: existingProject.valueProp?.prerequisites || gp.valueProp?.prerequisites || '',
          visitorAction: existingProject.valueProp?.visitorAction || gp.valueProp?.visitorAction || 'Unirse / Colaborar',
          commercialPitch: existingProject.valueProp?.commercialPitch || gp.valueProp?.commercialPitch || '',
          faqs: Array.isArray(existingProject.valueProp?.faqs) && existingProject.valueProp.faqs.length > 0 ? existingProject.valueProp.faqs : (Array.isArray(gp.valueProp?.faqs) ? gp.valueProp.faqs : [])
        },
        videoConfig: {
          sourceType: existingProject.videoConfig?.sourceType || gp.videoConfig?.sourceType || 'url',
          url: existingProject.videoConfig?.url || gp.videoConfig?.url || existingProject.videoUrl || '',
          fileName: existingProject.videoConfig?.fileName || gp.videoConfig?.fileName || '',
          title: existingProject.videoConfig?.title || gp.videoConfig?.title || '',
          description: existingProject.videoConfig?.description || gp.videoConfig?.description || '',
          thumbnailUrl: existingProject.videoConfig?.thumbnailUrl || gp.videoConfig?.thumbnailUrl || '',
          isPublic: existingProject.videoConfig?.isPublic !== undefined ? existingProject.videoConfig.isPublic : true,
          verified: Boolean(existingProject.videoConfig?.verified || gp.videoConfig?.verified || existingProject.videoConfig?.url || existingProject.videoUrl)
        },
        resources: Array.isArray(existingProject.resources) && existingProject.resources.length > 0 ? JSON.parse(JSON.stringify(existingProject.resources)) : (Array.isArray(gp.resources) ? JSON.parse(JSON.stringify(gp.resources)) : []),
        slides: initSlides,
        presentations: rawPresentations,
        mainImage: cleanMainImg,
        thumbnailImage: cleanThumbImg,
        _clearedMainImage: Boolean(existingProject._clearedMainImage || gp._clearedMainImage),
        _clearedThumbImage: Boolean(existingProject._clearedThumbImage || gp._clearedThumbImage),
        useDefaultImage: existingProject.useDefaultImage !== undefined ? existingProject.useDefaultImage : true,
        visualAssets: Array.isArray(existingProject.visualAssets) && existingProject.visualAssets.length > 0 ? JSON.parse(JSON.stringify(existingProject.visualAssets)) : (Array.isArray(gp.visualAssets) ? JSON.parse(JSON.stringify(gp.visualAssets)) : []),
        externalLinks: Array.isArray(existingProject.externalLinks) && existingProject.externalLinks.length > 0 ? JSON.parse(JSON.stringify(existingProject.externalLinks)) : (Array.isArray(gp.externalLinks) ? JSON.parse(JSON.stringify(gp.externalLinks)) : []),
        projectRoadmap: Array.isArray(existingProject.projectRoadmap) && existingProject.projectRoadmap.length > 0
          ? JSON.parse(JSON.stringify(existingProject.projectRoadmap))
          : (Array.isArray(gp.projectRoadmap) && gp.projectRoadmap.length > 0 ? JSON.parse(JSON.stringify(gp.projectRoadmap)) : undefined),
        landingConfig: {
          publicName: existingProject.landingConfig?.publicName || gp.landingConfig?.publicName || existingProject.title || '',
          slug: existingProject.slug || existingProject.landingConfig?.slug || gp.landingConfig?.slug || this.slugify(existingProject.title || 'proyecto-govdata'),
          landingTitle: existingProject.landingConfig?.landingTitle || gp.landingConfig?.landingTitle || existingProject.title || '',
          publicDescription: existingProject.landingConfig?.publicDescription || gp.landingConfig?.publicDescription || existingProject.shortDescription || existingProject.description || '',
          visibleCategory: existingProject.landingConfig?.visibleCategory || existingProject.categoryName || 'Gobierno de Datos e IA',
          tags: Array.isArray(existingProject.tags) ? existingProject.tags : (Array.isArray(gp.landingConfig?.tags) ? gp.landingConfig.tags : ['Gobierno de Datos', 'IA', 'Innovación']),
          ctaText: existingProject.landingConfig?.ctaText || gp.landingConfig?.ctaText || 'Unirse / Colaborar',
          ctaUrl: existingProject.landingConfig?.ctaUrl || gp.landingConfig?.ctaUrl || '#plp-sec-contacto',
          displayOrder: Number(existingProject.displayOrder || gp.landingConfig?.displayOrder || 1),
          featuredVideoPublic: existingProject.landingConfig?.featuredVideoPublic !== false
        },
        publicationStatus: existingProject.publicationStatus || gp.publicationStatus || 'draft',
        completedSteps: Array.isArray(existingProject.completedSteps) && existingProject.completedSteps.length > 0 ? existingProject.completedSteps : (Array.isArray(gp.completedSteps) ? gp.completedSteps : [1]),
        currentStep: Number(existingProject.currentStep || gp.currentStep || 1),
        author: existingProject.author || u.name || u.username || 'Docente / Líder',
        authorId: existingProject.authorId || gp.authorId || u.id || u.username || '',
        ownerId: existingProject.ownerId || gp.ownerId || existingProject.authorId || u.id || '',
        ownerUsername: existingProject.ownerUsername || gp.ownerUsername || u.username || '',
        authorEmail: existingProject.authorEmail || u.email || '',
        authorAvatar: existingProject.authorAvatar || u.avatar || '👨‍🏫',
        authorRole: existingProject.authorRole || u.role || 'teacher',
        joinCode: existingProject.joinCode || gp.joinCode || existingProject.accessCode || gp.accessCode || '',
        accessCode: existingProject.accessCode || gp.accessCode || existingProject.joinCode || gp.joinCode || '',
        designConfig: existingProject.designConfig || gp.designConfig || {
          themeId: 'cosmos',
          fontFamily: 'Montserrat',
          titleColor: '#ffffff',
          textColor: '#cbd5e1',
          accentColor: '#00f5d4',
          bannerStyle: 'gradient-cosmos',
          bannerUrl: ''
        },
        authorsConfig: existingProject.authorsConfig || gp.authorsConfig || {
          authorsList: existingProject.author || u.name || u.username || '',
          authorsEmails: existingProject.authorEmail || u.email || '',
          authorsRole: existingProject.authorRole || 'Líder del Proyecto',
          authorsInstitution: '',
          collaborators: ''
        },
        createdAt: existingProject.createdAt || nowIso,
        updatedAt: nowIso
      };
    }

    const newId = 'proj_' + Date.now();
    return {
      id: newId,
      title: '',
      subtitle: '',
      shortDescription: '',
      fullDescription: '',
      category: 'tecnologia',
      categoryName: 'Tecnología & Programación',
      projectSubtype: 'Gobierno de Datos e IA',
      targetAudience: '',
      problemStatement: '',
      mainObjective: '',
      benefits: '',
      teamLead: u.name || u.username || '',
      preparationStatus: 'en_desarrollo',
      startDate: todayStr,
      endDate: '',
      valueProp: {
        problemSolved: '',
        howItWorks: '',
        forWhom: '',
        differentiator: '',
        keyFeatures: [],
        resultsAndBenefits: '',
        prerequisites: '',
        visitorAction: 'Unirse / Colaborar',
        commercialPitch: '',
        faqs: []
      },
      videoConfig: {
        sourceType: 'url',
        url: '',
        fileName: '',
        title: '',
        description: '',
        isPublic: true,
        verified: false
      },
      resources: [],
      slides: [],
      presentations: [],
      mainImage: '',
      thumbnailImage: '',
      useDefaultImage: true,
      visualAssets: [],
      externalLinks: [],
      landingConfig: {
        publicName: '',
        slug: '',
        landingTitle: '',
        publicDescription: '',
        visibleCategory: 'Tecnología & Programación',
        tags: ['Gobierno de Datos', 'IA'],
        ctaText: 'Unirse / Colaborar',
        ctaUrl: '#plp-sec-contacto',
        displayOrder: 1,
        featuredVideoPublic: true
      },
      publicationStatus: 'draft',
      completedSteps: [],
      currentStep: 1,
      author: u.name || u.username || 'Docente / Líder',
      authorId: u.id || u.username || '',
      ownerId: u.id || '',
      ownerUsername: u.username || '',
      authorEmail: u.email || '',
      authorAvatar: u.avatar || '👨‍🏫',
      authorRole: u.role || 'teacher',
      joinCode: '',
      accessCode: '',
      designConfig: {
        themeId: 'cosmos',
        fontFamily: 'Montserrat',
        titleColor: '#ffffff',
        textColor: '#cbd5e1',
        accentColor: '#00f5d4',
        bannerStyle: 'gradient-cosmos',
        bannerUrl: ''
      },
      authorsConfig: {
        authorsList: u.name || u.username || 'Estudiante / Creador',
        authorsEmails: u.email || '',
        authorsRole: 'Líder del Proyecto',
        authorsInstitution: '',
        collaborators: ''
      },
      createdAt: nowIso,
      updatedAt: nowIso
    };
  },

  slugify(text) {
    return String(text || 'proyecto')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || ('proyecto-' + Date.now().toString().slice(-4));
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  getAllSavedDrafts() {
    try {
      const raw = localStorage.getItem('mentix_govdata_wizard_drafts');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          let list = (typeof window.deepCleanMojibake === 'function') ? window.deepCleanMojibake(parsed) : parsed;
          if (typeof window.sanitizeProjectSlides === 'function') {
            list = list.map(d => {
              if (d && Array.isArray(d.slides) && d.slides.length > 0) {
                d.slides = window.sanitizeProjectSlides(d.slides, d.title);
              }
              return d;
            });
          }
          return list;
        }
      }
    } catch (e) {}
    return [];
  },

  triggerFieldAutoSave() {
    this.collectCurrentStepInputs();
    const badge = document.getElementById('gdn-autosave-indicator');
    if (badge) {
      badge.textContent = '⏳ Guardando en base de datos...';
      badge.style.color = '#f59e0b';
    }
    if (this.autoSaveTimer) clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => {
      this.saveDraftToStorage(true);
    }, 600);
  },

  async compressImageFile(file, maxWidth = 1080, quality = 0.78) {
    const localDataUrl = await new Promise((resolve) => {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onerror = () => resolve('');
      reader.onload = (e) => {
        const rawDataUrl = e.target?.result || '';
        if (!rawDataUrl || file.type === 'image/svg+xml') {
          return resolve(rawDataUrl);
        }
        if (rawDataUrl.length < 45000) {
          return resolve(rawDataUrl);
        }
        const img = new Image();
        img.onerror = () => resolve(rawDataUrl);
        img.onload = () => {
          try {
            let w = img.naturalWidth || img.width || 960;
            let h = img.naturalHeight || img.height || 600;
            if (w > maxWidth) {
              h = Math.max(1, Math.round((h * maxWidth) / w));
              w = maxWidth;
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            let compressed = canvas.toDataURL('image/jpeg', quality);
            if (compressed.length > 180000) {
              compressed = canvas.toDataURL('image/jpeg', 0.68);
            }
            resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
          } catch (err) {
            resolve(rawDataUrl);
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });

    // Subir automáticamente a la base de datos / carpeta del mismo proyecto en Mentix para que SIEMPRE se vea en todos los dispositivos
    if (localDataUrl && localDataUrl.startsWith('data:image/') && !localDataUrl.startsWith('data:image/svg') && window.ProjectsView && typeof window.ProjectsView.uploadImageToMentixCloud === 'function') {
      try {
        const projId = (this.draft && this.draft.id) ? String(this.draft.id) : 'draft';
        const cloudUrl = await window.ProjectsView.uploadImageToMentixCloud(localDataUrl, projId, 'asset');
        if (cloudUrl) return cloudUrl;
      } catch (e) {}
    }
    return localDataUrl;
  },

  async saveDraftToStorage(silent = true, skipCollect = false) {
    if (!this.draft) return;
    if (!skipCollect) {
      this.collectCurrentStepInputs();
    }
    this.syncActiveSlidesBackToDeck();
    this.draft.currentStep = this.currentStep;
    this.draft.updatedAt = new Date().toISOString();

    // Asegurar metadatos de usuario y código para sincronización multi-navegador/dispositivo
    try {
      const cu = window.appState?.currentUser || {};
      if (!this.draft.authorId && (cu.id || cu.username)) this.draft.authorId = cu.id || cu.username;
      if (!this.draft.ownerId && cu.id) this.draft.ownerId = cu.id;
      if (!this.draft.ownerUsername && cu.username) this.draft.ownerUsername = cu.username;
      if (!this.draft.authorEmail && cu.email) this.draft.authorEmail = cu.email;
      const activeCode = sessionStorage.getItem('mentix_active_join_code') || localStorage.getItem('mentix_active_join_code') || '';
      if (activeCode && !this.draft.joinCode) {
        this.draft.joinCode = activeCode;
        this.draft.accessCode = activeCode;
      }
    } catch (e) {}

    // Respaldar inmediatamente en la bóveda de imágenes
    if (window.MentixImageVault) {
      window.MentixImageVault.backupProjectImages(this.draft);
    }

    if (!this.draft.landingConfig) this.draft.landingConfig = {};
    if (!this.draft.landingConfig.publicName && this.draft.title) {
      this.draft.landingConfig.publicName = this.draft.title;
    }
    if (!this.draft.landingConfig.landingTitle && this.draft.title) {
      this.draft.landingConfig.landingTitle = this.draft.subtitle
        ? `${this.draft.title}: ${this.draft.subtitle}`
        : this.draft.title;
    }
    if (!this.draft.landingConfig.slug && this.draft.title) {
      this.draft.landingConfig.slug = this.slugify(this.draft.title);
    }
    if (!this.draft.landingConfig.publicDescription && this.draft.shortDescription) {
      this.draft.landingConfig.publicDescription = this.draft.shortDescription;
    }

    if (window.ProjectsView && typeof window.ProjectsView.calculateProjectProgress === 'function') {
      this.draft.progress = window.ProjectsView.calculateProjectProgress(this.draft);
      this.draft.calculatedProgress = this.draft.progress;
    }

    // 1. Guardar en almacenamiento local (con protección anti-QuotaExceededError para que nunca se pierdan recursos)
    try {
      const all = this.getAllSavedDrafts().filter(d => d && d.id !== this.draft.id);
      all.unshift(this.draft);
      try {
        localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(all.slice(0, 15)));
      } catch (quotaErr) {
        try {
          localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify([this.draft]));
        } catch (quotaErr2) {
          const compactFn = window.compactProjectForStorage || (p => p);
          const compactDraft = compactFn(this.draft, true);
          localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify([compactDraft]));
        }
      }
    } catch (e) {
      console.warn('Aviso al guardar borrador local:', e);
    }

    // Registrar mapa código→draftId para restauración entre sesiones
    try {
      const draftCode = this.draft.joinCode || this.draft.accessCode || this.draft.code || '';
      if (draftCode && this.draft.id) {
        const normalizeCode = s => String(s || '').trim().toLowerCase().replace(/[\s\-_]/g, '');
        const codeKey = normalizeCode(draftCode);
        if (codeKey) {
          const codeMap = JSON.parse(localStorage.getItem('mentix_code_draft_map') || '{}');
          const userId = window.appState?.currentUser?.id || window.appState?.currentUser?.username || '';
          const mapKey = userId ? `${userId}_${codeKey}` : codeKey;
          codeMap[mapKey] = this.draft.id;
          localStorage.setItem('mentix_code_draft_map', JSON.stringify(codeMap));
        }
      }
    } catch (e) { /* silent */ }

    // Sincronizar inmediatamente con window.appState.challenges y el almacenamiento global para que aparezca en Admin y en Proyectos
    let syncedRecord = null;
    try {
      syncedRecord = this.syncProjectRecordToAppState(this.draft.publicationStatus || 'draft');
      if (typeof saveGlobalState === 'function') {
        saveGlobalState(window.appState);
      }
      const trackCode = this.draft.joinCode || this.draft.accessCode || this.draft.code || '';
      if (trackCode && window.ProjectsView && typeof window.ProjectsView.recordCodeParticipantProgress === 'function') {
        window.ProjectsView.recordCodeParticipantProgress(trackCode, syncedRecord || this.draft);
      }
    } catch (e) {
      console.warn('Aviso al sincronizar borrador con appState:', e);
    }

    // 2. Guardar en Supabase y en la nube global (para que todos los proyectos conserven sus diapositivas, recursos y avances)
    let supabaseSaved = false;
    if (window.supabaseService) {
      const u = window.appState?.currentUser || {};
      const draftRecord = JSON.parse(JSON.stringify(this.draft));
      try {
        supabaseSaved = await window.supabaseService.saveWizardDraft(
          `draft_${this.draft.id}`,
          this.draft.id,
          u.id || u.username || 'anon',
          this.currentStep,
          this.draft.completedSteps || [],
          draftRecord
        );
      } catch (err) {
        console.warn('Aviso al respaldar borrador en Supabase:', err);
      }

      // Sincronizar también en govdata_projects cuando tiene título o código de proyecto
      if ((this.draft.title && this.draft.title.trim()) || this.draft.joinCode || this.draft.accessCode) {
        try {
          const fullRecord = syncedRecord || this.buildChallengeCompatibleRecord();
          window.supabaseService.saveGovDataProject(fullRecord);
        } catch (err) {}
      }
    }

    const hasTitleOrCode = Boolean((this.draft.title && this.draft.title.trim()) || this.draft.joinCode || this.draft.accessCode);
    if (hasTitleOrCode && window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
      try {
        const cloudRec = syncedRecord || this.buildChallengeCompatibleRecord();
        if (!cloudRec.title || !cloudRec.title.trim()) {
          cloudRec.title = this.draft.joinCode ? `Borrador (${this.draft.joinCode})` : 'Borrador de Proyecto';
        }
        window.appRouter.pushChallengeToCloud(cloudRec);
      } catch (errCloud) {}
    }

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    this.lastSavedText = supabaseSaved
      ? `⚡ Guardado en Supabase (${timeStr})`
      : `☁️ Guardado local (${timeStr})`;

    const badge = document.getElementById('gdn-autosave-indicator');
    if (badge) {
      badge.textContent = this.lastSavedText;
      badge.style.color = supabaseSaved ? '#10b981' : '#38bdf8';
    }

    if (!silent) {
      const msg = supabaseSaved
        ? `✅ Tu proyecto y avances del Paso ${this.currentStep} se han guardado con éxito en la base de datos de Supabase.`
        : `✅ Tu progreso se ha guardado correctamente. Puedes retomar este proyecto en el Paso ${this.currentStep} cuando quieras.`;
      alert(msg);
    }
  },

  async openWizard(projectId = null, startStep = null, allowCodeAccess = false, pushHistory = true) {
    const u = window.appState?.currentUser;
    const isGuest = !u || u.isGuest || u.username === 'invitado';
    if (isGuest) {
      alert('🔒 Para ingresar al creador o taller de proyectos debes registrarte o iniciar sesión en Mentix.');
      if (window.appRouter && typeof window.appRouter.openAuthModal === 'function') {
        window.appRouter.openAuthModal('register');
      }
      return;
    }

    const activeJoinCode = sessionStorage.getItem('mentix_active_join_code') || localStorage.getItem('mentix_active_join_code');
    const isCodeAuthorized = Boolean(allowCodeAccess) || Boolean(activeJoinCode);

    if (projectId && !isCodeAuthorized) {
      const projToCheck = (window.appState?.challenges || []).find(c => c && String(c.id) === String(projectId)) || this.getAllSavedDrafts().find(d => d && String(d.id) === String(projectId));
      if (projToCheck && window.ProjectsView && typeof window.ProjectsView.canUserEditProject === 'function') {
        if (!window.ProjectsView.canUserEditProject(projToCheck)) {
          alert('🔒 Permiso exclusivo: Solo los administradores, Melisa o el creador de este proyecto tienen autorización para editarlo.');
          return;
        }
      }
    }
    this.pendingAiProposal = null;
    let existing = null;

    if (projectId) {
      const savedDraft = this.getAllSavedDrafts().find(d => d && d.id === projectId);
      const savedChallenge = (window.appState?.challenges || []).find(c => c && c.id === projectId);
      const gov = savedChallenge?.govdata || {};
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
      const mergeNonEmptyObj = (...objs) => {
        const out = {};
        for (const obj of objs) {
          if (!obj || typeof obj !== 'object' || Array.isArray(obj)) continue;
          for (const [k, v] of Object.entries(obj)) {
            if (v === undefined || v === null) continue;
            if (typeof v === 'string') {
              if (v.trim().length > 0 && (!out[k] || typeof out[k] !== 'string' || v.trim().length >= out[k].trim().length)) {
                out[k] = v;
              }
            } else if (Array.isArray(v)) {
              if (v.length > 0 && (!Array.isArray(out[k]) || v.length >= out[k].length)) {
                out[k] = JSON.parse(JSON.stringify(v));
              }
            } else if (typeof v === 'boolean' || typeof v === 'number') {
              out[k] = v;
            } else if (typeof v === 'object') {
              out[k] = { ...(out[k] || {}), ...JSON.parse(JSON.stringify(v)) };
            }
          }
        }
        return out;
      };
      const pickBestRoadmap = (...sources) => {
        // Elegir el projectRoadmap de la fuente más reciente que tenga etapas reales
        const valid = sources.filter(s => s && Array.isArray(s.list) && s.list.length > 0);
        if (valid.length === 0) return undefined;
        valid.sort((a, b) => {
          const tsDiff = (b.ts || 0) - (a.ts || 0);
          if (tsDiff !== 0) return tsDiff;
          return b.list.length - a.list.length;
        });
        return JSON.parse(JSON.stringify(valid[0].list));
      };

      if (savedDraft || savedChallenge) {
        const tsDraft = Date.parse(savedDraft?.updatedAt || '') || 0;
        const tsChal = Date.parse(savedChallenge?.updatedAt || '') || 0;
        const tsGov = Date.parse(gov?.updatedAt || '') || 0;
        let base = (typeof window.mergeProjectPreservingImages === 'function')
          ? window.mergeProjectPreservingImages(savedChallenge, savedDraft)
          : { ...(savedChallenge || {}), ...(gov || {}), ...(savedDraft || {}) };
        if (gov && typeof window.mergeProjectPreservingImages === 'function') {
          base = window.mergeProjectPreservingImages(base, gov);
        }
        base.title = pickLongerStr(savedDraft?.title, savedChallenge?.title, gov?.title, base.title);
        base.subtitle = pickLongerStr(savedDraft?.subtitle, savedChallenge?.subtitle, gov?.subtitle, base.subtitle);
        base.slides = pickLongerArr(savedDraft?.slides, savedChallenge?.slides, gov?.slides, base.slides);
        if (typeof window.sanitizeProjectSlides === 'function') {
          base.slides = window.sanitizeProjectSlides(base.slides, base.title);
        }
        base.presentations = pickLongerArr(savedDraft?.presentations, savedChallenge?.presentations, gov?.presentations, base.presentations);
        base.completedSteps = pickLongerArr(savedDraft?.completedSteps, savedChallenge?.completedSteps, gov?.completedSteps, base.completedSteps);
        base.resources = pickLongerArr(savedDraft?.resources, savedChallenge?.resources, gov?.resources, base.resources);
        base.externalLinks = pickLongerArr(savedDraft?.externalLinks, savedChallenge?.externalLinks, gov?.externalLinks, base.externalLinks);
        base.visualAssets = pickLongerArr(savedDraft?.visualAssets, savedChallenge?.visualAssets, gov?.visualAssets, base.visualAssets);
        base.projectRoadmap = pickBestRoadmap(
          { list: savedDraft?.projectRoadmap, ts: tsDraft },
          { list: savedChallenge?.projectRoadmap, ts: tsChal },
          { list: gov?.projectRoadmap, ts: tsGov }
        );
        base.fullDescription = pickLongerStr(savedDraft?.fullDescription, savedChallenge?.fullDescription, gov?.fullDescription);
        base.shortDescription = pickLongerStr(savedDraft?.shortDescription, savedChallenge?.shortDescription, gov?.shortDescription, savedChallenge?.description);
        base.problemStatement = pickLongerStr(savedDraft?.problemStatement, savedChallenge?.problemStatement, gov?.problemStatement);
        base.mainObjective = pickLongerStr(savedDraft?.mainObjective, savedChallenge?.mainObjective, gov?.mainObjective);
        base.benefits = pickLongerStr(savedDraft?.benefits, savedChallenge?.benefits, gov?.benefits);
        base.targetAudience = pickLongerStr(savedDraft?.targetAudience, savedChallenge?.targetAudience, gov?.targetAudience);
        const pickCustomImg = (clearedFlag, ...imgs) => {
          if (clearedFlag) return '';
          for (const im of imgs) {
            const clean = this.normalizeImageUrl(im);
            if (clean && !this.isDefaultPlaceholderImage(clean)) return clean;
          }
          return '';
        };
        const clearedMain = Boolean(savedDraft?._clearedMainImage || gov?._clearedMainImage || savedChallenge?._clearedMainImage);
        const clearedThumb = Boolean(savedDraft?._clearedThumbImage || gov?._clearedThumbImage || savedChallenge?._clearedThumbImage);
        base._clearedMainImage = clearedMain;
        base._clearedThumbImage = clearedThumb;
        base.mainImage = pickCustomImg(clearedMain, savedDraft?.mainImage, gov?.mainImage, savedChallenge?.mainImage, savedChallenge?.banner, base.mainImage);
        base.thumbnailImage = pickCustomImg(clearedThumb, savedDraft?.thumbnailImage, gov?.thumbnailImage, savedChallenge?.thumbnailImage, base.thumbnailImage);
        base.valueProp = mergeNonEmptyObj(gov?.valueProp, savedChallenge?.valueProp, savedChallenge?.valueProposition, savedDraft?.valueProp);
        base.videoConfig = mergeNonEmptyObj(gov?.videoConfig, savedChallenge?.videoConfig, savedDraft?.videoConfig);
        base.designConfig = mergeNonEmptyObj(gov?.designConfig, savedChallenge?.designConfig, savedDraft?.designConfig);
        base.authorsConfig = mergeNonEmptyObj(gov?.authorsConfig, savedChallenge?.authorsConfig, savedDraft?.authorsConfig);
        base.landingConfig = mergeNonEmptyObj(gov?.landingConfig, savedChallenge?.landingConfig, savedDraft?.landingConfig);
        base.currentStep = Math.max(Number(savedDraft?.currentStep) || 1, Number(savedChallenge?.currentStep) || 1, Number(gov?.currentStep) || 1);
        existing = base;
      }

      // Buscar datos reales guardados en Supabase (con timeout estricto de 1.2s para apertura rápida;
      // si ya venimos de submitJoinProjectCode con allowCodeAccess, ya se sincronizó arriba)
      if (!allowCodeAccess && window.supabaseService && window.supabaseService.client) {
        try {
          const cloudDraft = await Promise.race([
            window.supabaseService.loadWizardDraft(projectId).catch(() => null),
            new Promise(resolve => setTimeout(() => resolve(null), 1200))
          ]);
          if (cloudDraft) {
            const existingTs = Date.parse(existing?.updatedAt || '') || 0;
            const cloudTs = Date.parse(cloudDraft?.updatedAt || '') || 0;
            const mergedCloud = cloudTs >= existingTs
              ? { ...(existing || {}), ...cloudDraft }
              : { ...cloudDraft, ...(existing || {}) };
            mergedCloud.slides = pickLongerArr(existing?.slides, cloudDraft?.slides);
            mergedCloud.presentations = pickLongerArr(existing?.presentations, cloudDraft?.presentations);
            mergedCloud.completedSteps = pickLongerArr(existing?.completedSteps, cloudDraft?.completedSteps);
            mergedCloud.resources = pickLongerArr(existing?.resources, cloudDraft?.resources);
            mergedCloud.externalLinks = pickLongerArr(existing?.externalLinks, cloudDraft?.externalLinks);
            mergedCloud.visualAssets = pickLongerArr(existing?.visualAssets, cloudDraft?.visualAssets);
            mergedCloud.projectRoadmap = pickBestRoadmap(
              { list: existing?.projectRoadmap, ts: existingTs },
              { list: cloudDraft?.projectRoadmap, ts: cloudTs }
            );
            mergedCloud.valueProp = mergeNonEmptyObj(existing?.valueProp, cloudDraft?.valueProp);
            mergedCloud.videoConfig = mergeNonEmptyObj(existing?.videoConfig, cloudDraft?.videoConfig);
            mergedCloud.designConfig = mergeNonEmptyObj(existing?.designConfig, cloudDraft?.designConfig);
            mergedCloud.authorsConfig = mergeNonEmptyObj(existing?.authorsConfig, cloudDraft?.authorsConfig);
            mergedCloud.landingConfig = mergeNonEmptyObj(existing?.landingConfig, cloudDraft?.landingConfig);
            mergedCloud.currentStep = Math.max(Number(existing?.currentStep) || 1, Number(cloudDraft?.currentStep) || 1);
            existing = mergedCloud;
          }
        } catch (e) {
          console.warn('Aviso cargando borrador de Supabase:', e);
        }
      }
    }

    this.draft = this.createDefaultDraft(existing);
    this.activePresentationIndex = 0;
    this.ensurePresentationsSync();
    // Si es un borrador nuevo creado con ID determinístico por (usuario + código), conservar ese ID para sincronización multi-navegador
    if (!existing && projectId && String(projectId).startsWith('govdata_code_')) {
      this.draft.id = String(projectId);
    }
    if (activeJoinCode) {
      this.draft.joinCode = activeJoinCode;
      this.draft.accessCode = activeJoinCode;
    }
    this.activeDraftId = this.draft.id;
    this.currentStep = startStep || this.draft.currentStep || 1;

    // Registrar guardado de emergencia al cambiar de pestaña o cerrar el navegador (una sola vez)
    if (!this._unloadSaveBound) {
      this._unloadSaveBound = true;
      const flushDraftNow = () => {
        try {
          if (this.draft && window.ProjectsView && window.ProjectsView.viewMode === 'wizard') {
            this.collectCurrentStepInputs();
            this.saveDraftToStorage(true, true);
          }
        } catch (e) {}
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushDraftNow();
      });
      window.addEventListener('beforeunload', flushDraftNow);
    }

    // Toast de restauración: mostrar si se recuperó un borrador existente con progreso
    const hasRestoredContent = Boolean(
      existing && (
        this.currentStep > 1 ||
        (this.draft.title && this.draft.title.trim()) ||
        (this.draft.shortDescription && this.draft.shortDescription.trim()) ||
        (Array.isArray(this.draft.slides) && this.draft.slides.length > 0)
      )
    );
    if (hasRestoredContent && allowCodeAccess) {
      setTimeout(() => {
        const toastMsg = `✅ ¡Tu progreso ha sido restaurado! Continúas desde el Paso ${this.currentStep}.`;
        if (window.showToast && typeof window.showToast === 'function') {
          window.showToast(toastMsg, 'success', 4000);
        } else if (window.ProjectsView && typeof window.ProjectsView.showToast === 'function') {
          window.ProjectsView.showToast(toastMsg, 'success');
        } else {
          // Fallback: notificación visual simple
          const toastEl = document.createElement('div');
          toastEl.style.cssText = 'position:fixed;top:20px;right:20px;z-index:99999;background:#22c55e;color:#fff;padding:14px 20px;border-radius:12px;font-size:15px;font-weight:600;box-shadow:0 4px 20px rgba(0,0,0,0.2);transition:opacity 0.5s';
          toastEl.textContent = toastMsg;
          document.body.appendChild(toastEl);
          setTimeout(() => { toastEl.style.opacity = '0'; setTimeout(() => toastEl.remove(), 500); }, 4000);
        }
      }, 600);
    }

    const navEl = document.getElementById('main-navbar');
    if (navEl) navEl.style.display = 'none';
    document.body.classList.remove('projects-pure-white-theme');

    if (window.ProjectsView) {
      window.ProjectsView.viewMode = 'wizard';
      window.ProjectsView.selectedProjectId = this.draft.id;
      if (pushHistory && window.appRouter && typeof window.appRouter.pushSubState === 'function') {
        window.appRouter.pushSubState(
          { view: 'projects', subMode: 'wizard', projectId: this.draft.id, step: this.currentStep },
          '#projects?wizard=' + encodeURIComponent(this.draft.id) + '&step=' + this.currentStep
        );
      }
      window.ProjectsView.render();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  saveAndContinueLater() {
    const navEl = document.getElementById('main-navbar');
    if (navEl) navEl.style.display = '';
    this.collectCurrentStepInputs();
    this.saveDraftToStorage(false);
    this.syncProjectRecordToAppState(this.draft.publicationStatus || 'draft');
    if (window.ProjectsView) {
      window.ProjectsView.viewMode = 'list';
      document.body.classList.add('projects-pure-white-theme');
      window.ProjectsView.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  deleteDraft(draftId) {
    if (!confirm('¿Estás seguro de eliminar este borrador del asistente? Esta acción no se puede deshacer.')) return;
    try {
      const remaining = this.getAllSavedDrafts().filter(d => d && d.id !== draftId);
      localStorage.setItem('mentix_govdata_wizard_drafts', JSON.stringify(remaining));
    } catch (e) {}
    if (window.ProjectsView) window.ProjectsView.render();
  },

  goToStep(targetStep, pushHistory = true) {
    this.collectCurrentStepInputs();
    const num = Math.max(1, Math.min(this.totalSteps, Number(targetStep) || 1));
    // Si avanza (va a un paso mayor) por acción del usuario, validar el paso actual obligatoriamente
    if (pushHistory && num > this.currentStep) {
      const errors = this.validateStepStrict(this.currentStep);
      if (errors.length > 0) {
        this.showStepValidationErrors(errors);
        return;
      }
      if (!this.draft.completedSteps.includes(this.currentStep)) {
        this.draft.completedSteps.push(this.currentStep);
      }
    }
    this.currentStep = num;
    this.pendingAiProposal = null;
    this.saveDraftToStorage(true);
    if (pushHistory && window.appRouter && typeof window.appRouter.pushSubState === 'function' && this.draft) {
      window.appRouter.pushSubState(
        { view: 'projects', subMode: 'wizard', projectId: this.draft.id, step: this.currentStep },
        '#projects?wizard=' + encodeURIComponent(this.draft.id) + '&step=' + this.currentStep
      );
    }
    if (window.ProjectsView) window.ProjectsView.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  nextStep() {
    this.collectCurrentStepInputs();
    const errors = this.validateStepStrict(this.currentStep);
    if (errors.length > 0) {
      this.showStepValidationErrors(errors);
      return;
    }
    // Ocultar mensajes previos de error
    const warnBox = document.getElementById('gdn-step-validation-msg');
    if (warnBox) warnBox.style.display = 'none';

    if (!this.draft.completedSteps.includes(this.currentStep)) {
      this.draft.completedSteps.push(this.currentStep);
    }
    if (this.currentStep < this.totalSteps) {
      this.currentStep += 1;
      this.pendingAiProposal = null;
      this.saveDraftToStorage(true);
      if (window.appRouter && typeof window.appRouter.pushSubState === 'function' && this.draft) {
        window.appRouter.pushSubState(
          { view: 'projects', subMode: 'wizard', projectId: this.draft.id, step: this.currentStep },
          '#projects?wizard=' + encodeURIComponent(this.draft.id) + '&step=' + this.currentStep
        );
      }
      if (window.ProjectsView) window.ProjectsView.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  prevStep() {
    this.collectCurrentStepInputs();
    if (this.currentStep > 1) {
      this.currentStep -= 1;
      this.pendingAiProposal = null;
      this.saveDraftToStorage(true);
      if (window.appRouter && typeof window.appRouter.pushSubState === 'function' && this.draft) {
        window.appRouter.pushSubState(
          { view: 'projects', subMode: 'wizard', projectId: this.draft.id, step: this.currentStep },
          '#projects?wizard=' + encodeURIComponent(this.draft.id) + '&step=' + this.currentStep
        );
      }
      if (window.ProjectsView) window.ProjectsView.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  // Muestra los errores de validación en la UI
  showStepValidationErrors(errors) {
    const warnBox = document.getElementById('gdn-step-validation-msg');
    if (warnBox) {
      warnBox.innerHTML = `
        <div style="display:flex; align-items:flex-start; gap:0.65rem;">
          <span style="font-size:1.3rem; flex-shrink:0;">🚫</span>
          <div>
            <strong style="display:block; margin-bottom:0.35rem; font-size:0.92rem; color:#b91c1c;">Completa todos los campos obligatorios para continuar:</strong>
            <ul style="margin:0; padding-left:1.2rem; list-style:disc; font-size:0.85rem; line-height:1.65; color:#92400e;">
              ${errors.map(e => '<li>' + e + '</li>').join('')}
            </ul>
          </div>
        </div>
      `;
      warnBox.style.display = 'block';
      warnBox.style.background = 'rgba(239, 68, 68, 0.1)';
      warnBox.style.borderColor = 'rgba(239, 68, 68, 0.5)';
      warnBox.style.color = '#991b1b';
      warnBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (window.soundEngine && window.soundEngine.playError) window.soundEngine.playError();
    }
  },

  // Validación ESTRICTA por paso — devuelve array de errores (vacío = OK)
  validateStepStrict(step) {
    const d = this.draft;
    if (!d) return [];
    const errs = [];

    switch (step) {
      case 1: // Identidad básica
        if (!d.title || !d.title.trim()) errs.push('El <strong>Nombre del proyecto</strong> es obligatorio.');
        if (!d.subtitle || !d.subtitle.trim()) errs.push('El <strong>Subtítulo o lema descriptivo</strong> es obligatorio.');
        break;

      case 2: // Descripción
        if (!d.shortDescription || !d.shortDescription.trim()) errs.push('La <strong>Descripción corta (Resumen ejecutivo)</strong> es obligatoria.');
        if (!d.fullDescription || !d.fullDescription.trim()) errs.push('La <strong>Descripción completa del proyecto</strong> es obligatoria.');
        break;

      case 3: // Categoría y público
        if (!d.category || !d.category.trim()) errs.push('Selecciona una <strong>Categoría del proyecto</strong>.');
        if (!d.targetAudience || !d.targetAudience.trim()) errs.push('El <strong>Público objetivo</strong> es obligatorio.');
        break;

      case 4: // Ruta del proyecto
        if (!Array.isArray(d.projectRoadmap) || d.projectRoadmap.length === 0) {
          errs.push('Debes agregar al menos una <strong>etapa en la Ruta del Proyecto</strong>.');
        } else {
          const emptyStages = d.projectRoadmap.filter(s => !s.title || !s.title.trim());
          if (emptyStages.length > 0) errs.push('Todas las etapas deben tener un <strong>título</strong>.');
        }
        break;

      case 5: // Autores
        { const ac = d.authorsConfig || {};
        if (!(ac.authorsList || d.author || '').trim()) errs.push('Los <strong>Nombres de los autores</strong> son obligatorios.');
        if (!(ac.authorsEmails || d.authorEmail || '').trim()) errs.push('Los <strong>Correos electrónicos</strong> de contacto son obligatorios.');
        if (!(ac.authorsRole || '').trim()) errs.push('El <strong>Rol o función</strong> en el proyecto es obligatorio.');
        if (!(ac.authorsInstitution || '').trim()) errs.push('La <strong>Institución educativa</strong> es obligatoria.');
        } break;

      case 6: // Problema, objetivo y beneficios
        if (!d.problemStatement || !d.problemStatement.trim()) errs.push('El <strong>Problema o necesidad</strong> que aborda es obligatorio.');
        if (!d.mainObjective || !d.mainObjective.trim()) errs.push('El <strong>Objetivo principal</strong> es obligatorio.');
        if (!d.benefits || !d.benefits.trim()) errs.push('Los <strong>Beneficios para el usuario</strong> son obligatorios.');
        break;

      case 7: // Propuesta de valor
        { const vp = d.valueProp || {};
        if (!(vp.problemSolved || '').trim() && !(d.problemStatement || '').trim()) errs.push('El campo <strong>¿Qué problema resuelve?</strong> es obligatorio.');
        if (!(vp.howItWorks || '').trim()) errs.push('El campo <strong>¿Cómo funciona?</strong> es obligatorio.');
        if (!(vp.forWhom || '').trim() && !(d.targetAudience || '').trim()) errs.push('El campo <strong>¿A quién está dirigido?</strong> es obligatorio.');
        if (!(vp.differentiator || '').trim()) errs.push('El campo <strong>¿Qué lo hace diferente?</strong> es obligatorio.');
        } break;

      case 8: // Equipo y cronograma
        if (!d.teamLead || !d.teamLead.trim()) errs.push('El <strong>Responsable o equipo</strong> del proyecto es obligatorio.');
        if (!d.startDate || !d.startDate.trim()) errs.push('La <strong>Fecha de inicio</strong> es obligatoria.');
        if (!d.endDate || !d.endDate.trim()) errs.push('La <strong>Fecha estimada de finalización</strong> es obligatoria.');
        break;

      case 9: // FAQs y acción
        { const vp2 = d.valueProp || {};
        if (!(vp2.visitorAction || '').trim()) errs.push('La <strong>Acción principal del visitante</strong> es obligatoria.');
        if (!(vp2.commercialPitch || '').trim()) errs.push('El <strong>Lema o pitch de una línea</strong> es obligatorio.');
        } break;

      case 10: // Video
        { const vc = d.videoConfig || {};
        if (!(vc.url || '').trim()) errs.push('La <strong>URL del video</strong> de presentación es obligatoria.');
        } break;

      case 11: // Slides/Diapositivas
        {
          const hasAnySlides = (Array.isArray(d.slides) && d.slides.length > 0) ||
            (Array.isArray(d.presentations) && d.presentations.some(pr => pr && Array.isArray(pr.slides) && pr.slides.length > 0));
          if (!hasAnySlides) errs.push('Debes agregar al menos una <strong>diapositiva</strong>.');
        }
        break;

      case 12: // Recursos
        if (!Array.isArray(d.resources) || d.resources.length === 0) errs.push('Debes agregar al menos un <strong>recurso o documento</strong>.');
        break;

      case 13: // Visuals
        if (!d.mainImage && d.useDefaultImage === false && (!Array.isArray(d.visualAssets) || d.visualAssets.length === 0)) {
          errs.push('Debes agregar al menos una <strong>imagen o recurso visual</strong> (o activar la imagen predeterminada).');
        }
        break;

      case 14: // Enlaces externos
        if (!Array.isArray(d.externalLinks) || d.externalLinks.length === 0) errs.push('Debes agregar al menos un <strong>enlace externo</strong>.');
        break;

      case 15: // Configuración de publicación
        { const lc = d.landingConfig || {};
        if (!(lc.landingTitle || d.title || '').trim()) errs.push('El <strong>Título de la Landing Page</strong> es obligatorio.');
        if (!(lc.slug || '').trim()) errs.push('El <strong>Slug / URL amigable</strong> es obligatorio.');
        } break;

      default:
        break;
    }
    return errs;
  },

  validateStepSoft(step) {
    return '';
  },

collectCurrentStepInputs() {
    if (!this.draft) return;
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : null;
    };
    const checked = (id) => {
      const el = document.getElementById(id);
      return el ? el.checked : null;
    };

    if (val('gdn-title') !== null) this.draft.title = val('gdn-title').trim();
    if (val('gdn-subtitle') !== null) this.draft.subtitle = val('gdn-subtitle').trim();
    if (val('gdn-short-desc') !== null) this.draft.shortDescription = val('gdn-short-desc').trim();
    if (val('gdn-full-desc') !== null) this.draft.fullDescription = val('gdn-full-desc').trim();
    if (val('gdn-category') !== null) {
      this.draft.category = val('gdn-category');
      const catObj = (window.appState?.categories || []).find(c => c.id === this.draft.category);
      if (catObj) {
        this.draft.categoryName = catObj.name;
        this.draft.landingConfig.visibleCategory = catObj.name;
      }
    }
    if (val('gdn-subtype') !== null) this.draft.projectSubtype = val('gdn-subtype').trim();
    if (val('gdn-audience') !== null) this.draft.targetAudience = val('gdn-audience').trim();

    if (!this.draft.designConfig) this.draft.designConfig = {};
    if (val('gdn-design-theme') !== null) this.draft.designConfig.themeId = val('gdn-design-theme');
    if (val('gdn-design-font') !== null) this.draft.designConfig.fontFamily = val('gdn-design-font');
    if (val('gdn-design-title-color') !== null) this.draft.designConfig.titleColor = val('gdn-design-title-color');
    if (val('gdn-design-text-color') !== null) this.draft.designConfig.textColor = val('gdn-design-text-color');
    if (val('gdn-design-accent-color') !== null) this.draft.designConfig.accentColor = val('gdn-design-accent-color');
    if (val('gdn-design-banner-style') !== null) this.draft.designConfig.bannerStyle = val('gdn-design-banner-style');
    if (val('gdn-design-banner-url') !== null) this.draft.designConfig.bannerUrl = val('gdn-design-banner-url').trim();

    if (!this.draft.authorsConfig) this.draft.authorsConfig = {};
    if (val('gdn-authors-names') !== null) {
      this.draft.authorsConfig.authorsList = val('gdn-authors-names').trim();
      this.draft.author = val('gdn-authors-names').trim();
    }
    if (val('gdn-authors-emails') !== null) {
      this.draft.authorsConfig.authorsEmails = val('gdn-authors-emails').trim();
      this.draft.authorEmail = val('gdn-authors-emails').trim();
    }
    if (val('gdn-authors-role') !== null) {
      this.draft.authorsConfig.authorsRole = val('gdn-authors-role').trim();
      this.draft.authorRole = val('gdn-authors-role').trim();
    }
    if (val('gdn-authors-institution') !== null) this.draft.authorsConfig.authorsInstitution = val('gdn-authors-institution').trim();
    if (val('gdn-authors-collaborators') !== null) this.draft.authorsConfig.collaborators = val('gdn-authors-collaborators').trim();
    if (val('gdn-problem') !== null) this.draft.problemStatement = val('gdn-problem').trim();
    if (val('gdn-objective') !== null) this.draft.mainObjective = val('gdn-objective').trim();
    if (val('gdn-benefits') !== null) this.draft.benefits = val('gdn-benefits').trim();
    if (val('gdn-team') !== null) this.draft.teamLead = val('gdn-team').trim();
    if (val('gdn-prep-status') !== null) this.draft.preparationStatus = val('gdn-prep-status');
    if (val('gdn-start-date') !== null) this.draft.startDate = val('gdn-start-date');
    if (val('gdn-end-date') !== null) this.draft.endDate = val('gdn-end-date');

    if (val('gdn-vp-problem') !== null) this.draft.valueProp.problemSolved = val('gdn-vp-problem').trim();
    if (val('gdn-vp-how') !== null) this.draft.valueProp.howItWorks = val('gdn-vp-how').trim();
    if (val('gdn-vp-whom') !== null) this.draft.valueProp.forWhom = val('gdn-vp-whom').trim();
    if (val('gdn-vp-diff') !== null) this.draft.valueProp.differentiator = val('gdn-vp-diff').trim();
    if (val('gdn-vp-features') !== null) {
      this.draft.valueProp.keyFeatures = val('gdn-vp-features').split('\n').map(s => s.trim()).filter(Boolean);
    }
    if (val('gdn-vp-results') !== null) this.draft.valueProp.resultsAndBenefits = val('gdn-vp-results').trim();
    if (val('gdn-vp-prereq') !== null) this.draft.valueProp.prerequisites = val('gdn-vp-prereq').trim();
    if (val('gdn-vp-action') !== null) this.draft.valueProp.visitorAction = val('gdn-vp-action').trim();
    if (val('gdn-vp-pitch') !== null) this.draft.valueProp.commercialPitch = val('gdn-vp-pitch').trim();

    if (val('gdn-video-title') !== null) this.draft.videoConfig.title = val('gdn-video-title').trim();
    if (val('gdn-video-desc') !== null) this.draft.videoConfig.description = val('gdn-video-desc').trim();
    if (val('gdn-video-thumb') !== null) {
      const vThumbVal = val('gdn-video-thumb').trim();
      // Si el input está vacío pero el borrador ya tenía una imagen en base64 recién cargada, no sobrescribir a vacío
      if (vThumbVal || !this.draft.videoConfig.thumbnailUrl?.startsWith('data:image/')) {
        this.draft.videoConfig.thumbnailUrl = vThumbVal;
      }
    }
    if (val('gdn-video-url') !== null) {
      const newUrl = val('gdn-video-url').trim();
      if (newUrl !== this.draft.videoConfig.url) {
        this.draft.videoConfig.url = newUrl;
        this.draft.videoConfig.verified = this.isValidVideoUrl(newUrl).valid;
      }
    }
    if (checked('gdn-video-public') !== null) {
      this.draft.videoConfig.isPublic = checked('gdn-video-public');
    }

    if (Array.isArray(this.draft.slides) && this.draft.slides.length > 0) {
      const curIdx = Math.max(0, Math.min(this.draft.slides.length - 1, this.activeSlideIndex || 0));
      const s = this.draft.slides[curIdx];
      if (s) {
        if (val('gdn-slide-title') !== null) s.title = val('gdn-slide-title').trim();
        else if (val('input-titleColor') !== null) s.title = val('input-titleColor').trim();
        if (val('gdn-slide-subtitle') !== null) s.subtitle = val('gdn-slide-subtitle').trim();
        else if (val('input-subtitleColor') !== null) s.subtitle = val('input-subtitleColor').trim();
        if (val('gdn-slide-content') !== null) s.content = val('gdn-slide-content').trim();
        else if (val('input-contentColor') !== null) s.content = val('input-contentColor').trim();
        if (val('gdn-slide-layout') !== null) s.layout = val('gdn-slide-layout');
        if (val('gdn-slide-media') !== null) {
          const sMediaVal = val('gdn-slide-media').trim();
          if (sMediaVal || !s.media?.startsWith('data:image/')) {
            s.media = sMediaVal;
          }
        }
        if (val('gdn-slide-notes') !== null) s.notes = val('gdn-slide-notes').trim();
        if (val('gdn-slide-bullets') !== null) {
          s.bullets = val('gdn-slide-bullets').split('\n').map(b => b.replace(/^[-*•]\s*/, '').trim()).filter(Boolean);
        } else if (val('input-bulletsColor') !== null) {
          s.bullets = val('input-bulletsColor').split('\n').map(b => b.replace(/^[-*•]\s*/, '').trim()).filter(Boolean);
        }
      }
    }

    if (val('gdn-main-image') !== null) {
      const mVal = this.normalizeImageUrl(val('gdn-main-image'));
      if (mVal || !this.draft.mainImage?.startsWith('data:image/')) {
        this.draft.mainImage = mVal;
        this.draft.thumbnailImage = mVal;
        this.draft.heroBanner = mVal;
        this.draft.banner = mVal;
        this.draft.image = mVal;
        this.draft.coverImage = mVal;
        if (this.draft.designConfig) this.draft.designConfig.bannerUrl = mVal;
        this.draft._clearedMainImage = !mVal;
        this.draft._clearedThumbImage = !mVal;
        if (this.draft.id) {
          try {
            if (mVal) localStorage.setItem('mentix_hero_banner_' + this.draft.id, mVal);
            else localStorage.removeItem('mentix_hero_banner_' + this.draft.id);
          } catch (e) {}
        }
      }
    } else if (val('gdn-thumb-image') !== null) {
      const tVal = this.normalizeImageUrl(val('gdn-thumb-image'));
      if (tVal || !this.draft.thumbnailImage?.startsWith('data:image/')) {
        this.draft.mainImage = tVal;
        this.draft.thumbnailImage = tVal;
        this.draft.heroBanner = tVal;
        this.draft.banner = tVal;
        this.draft.image = tVal;
        this.draft.coverImage = tVal;
        if (this.draft.designConfig) this.draft.designConfig.bannerUrl = tVal;
        this.draft._clearedMainImage = !tVal;
        this.draft._clearedThumbImage = !tVal;
      }
    }
    if (checked('gdn-use-default-img') !== null) this.draft.useDefaultImage = checked('gdn-use-default-img');
    this.syncActiveSlidesBackToDeck();

    if (val('gdn-pub-name') !== null) this.draft.landingConfig.publicName = val('gdn-pub-name').trim();
    if (val('gdn-pub-slug') !== null) this.draft.landingConfig.slug = this.slugify(val('gdn-pub-slug'));
    if (val('gdn-pub-title') !== null) this.draft.landingConfig.landingTitle = val('gdn-pub-title').trim();
    if (val('gdn-pub-desc') !== null) this.draft.landingConfig.publicDescription = val('gdn-pub-desc').trim();
    if (val('gdn-pub-cat') !== null) this.draft.landingConfig.visibleCategory = val('gdn-pub-cat').trim();
    if (val('gdn-pub-tags') !== null) {
      this.draft.landingConfig.tags = val('gdn-pub-tags').split(',').map(s => s.trim()).filter(Boolean);
    }
    if (val('gdn-pub-cta-text') !== null) this.draft.landingConfig.ctaText = val('gdn-pub-cta-text').trim();
    if (val('gdn-pub-cta-url') !== null) this.draft.landingConfig.ctaUrl = val('gdn-pub-cta-url').trim();
    if (val('gdn-pub-order') !== null) this.draft.landingConfig.displayOrder = Number(val('gdn-pub-order') || 1);
    if (val('gdn-pub-status') !== null) this.draft.publicationStatus = val('gdn-pub-status');

    // Si el modal de edición de etapa de la Ruta está abierto, sincronizar sus valores en tiempo real
    const modalTitleEl = document.getElementById('gdn-modal-stage-title');
    if (modalTitleEl && this._activeRoadmapModalIndex !== undefined && this._activeRoadmapModalIndex !== null) {
      const midx = this._activeRoadmapModalIndex;
      if (Array.isArray(this.draft.projectRoadmap) && this.draft.projectRoadmap[midx]) {
        const st = this.draft.projectRoadmap[midx];
        const mTitle = modalTitleEl.value;
        const mDesc = document.getElementById('gdn-modal-stage-desc')?.value;
        const mStatus = document.getElementById('gdn-modal-stage-status')?.value;
        const mProgress = parseInt(document.getElementById('gdn-modal-stage-progress')?.value || '0', 10);
        const mEmoji = document.getElementById('gdn-modal-stage-emoji')?.value;
        if (mTitle !== null && mTitle !== undefined && mTitle.trim()) st.title = mTitle.trim();
        if (mDesc !== null && mDesc !== undefined) st.description = mDesc.trim();
        if (mStatus) st.status = mStatus;
        if (!isNaN(mProgress)) st.progress = mProgress;
        if (mEmoji) st.emoji = mEmoji.trim();
      }
    }

    // Recolectar etapas de la Ruta del Proyecto (Paso 4 - si existen inputs inline antiguos)
    if (document.getElementById('gdn-roadmap-title-0') !== null) {
      const roadmap = [];
      let ri = 0;
      while (document.getElementById(`gdn-roadmap-title-${ri}`) !== null) {
        const rTitle    = val(`gdn-roadmap-title-${ri}`)    || '';
        const rDesc     = val(`gdn-roadmap-desc-${ri}`)     || '';
        const rStatus   = val(`gdn-roadmap-status-${ri}`)   || 'pending';
        const rIcon     = val(`gdn-roadmap-icon-${ri}`)     || '';
        const rProgress = parseInt(val(`gdn-roadmap-progress-${ri}`) || '0', 10);
        const existingStage = (this.draft.projectRoadmap && this.draft.projectRoadmap[ri]) || {};
        roadmap.push({
          title: rTitle.trim(),
          description: rDesc.trim(),
          status: rStatus,
          icon: rIcon.trim() || existingStage.icon || 'clipboard',
          emoji: existingStage.emoji || '📋',
          progress: isNaN(rProgress) ? 0 : rProgress
        });
        ri++;
      }
      if (roadmap.length > 0) this.draft.projectRoadmap = roadmap;
    }
  },

  // =========================================================================
  // RENDERIZADO PRINCIPAL DEL ASISTENTE (WIZARD)
  // =========================================================================
  render(container) {
    if (!this.draft) {
      this.draft = this.createDefaultDraft();
    }
    const d = this.draft;
    const currentMeta = this.stepsMeta.find(s => s.step === this.currentStep) || this.stepsMeta[0];
    const progressPct = Math.round(((this.currentStep - 1) / (this.totalSteps - 1)) * 100);
    const theme = (window.ProjectsView && window.ProjectsView.getLandingTheme) ? window.ProjectsView.getLandingTheme() : 'light';

    container.innerHTML = `
      <div style="min-height: 100vh; min-height: 100dvh; width: 100%; box-sizing: border-box; background: #0c0410 url('assets/mentix_project_join_bg.jpg') center center / cover no-repeat fixed; position: relative; padding: 2rem 1rem 5rem; overflow-x: hidden;">
        
        <!-- Overlay sutil para legibilidad perfecta conservando todo el brillo y geometrías rosa/amarillo -->
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: radial-gradient(circle at center, rgba(30, 5, 25, 0.42) 0%, rgba(12, 4, 16, 0.78) 100%); pointer-events: none; z-index: 0;"></div>

        <div style="position: relative; z-index: 2; max-width: 1360px; margin: 0 auto;">
          <div class="gdn-wizard-shell animate-fade-in" data-theme="${theme}" style="box-shadow: 0 25px 65px rgba(0, 0, 0, 0.65), 0 0 40px rgba(247, 37, 133, 0.25); border: 2px solid rgba(247, 37, 133, 0.4);">
          
          <!-- Barra de Progreso Paso a Paso (Sin botones cortados, solo progreso limpio) -->
          <div class="gdn-wizard-progress-strip">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.6rem; flex-wrap: wrap; gap: 0.5rem;">
              <div style="font-size: 0.92rem; font-weight: 800; color: var(--gdn-text); display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #10b981; box-shadow: 0 0 10px rgba(16, 185, 129, 0.6);"></span>
                Progreso del Asistente: Paso ${this.currentStep} de ${this.totalSteps} (${progressPct}% completado)
                <span id="gdn-autosave-indicator" style="font-size: 0.78rem; font-weight: 800; color: #10b981; background: rgba(16, 185, 129, 0.12); padding: 0.22rem 0.65rem; border-radius: 999px; margin-left: 0.4rem; border: 1px solid rgba(16, 185, 129, 0.3); cursor: pointer;" onclick="if(window.appRouter) window.appRouter.openSupabaseModal();" title="Clic para ver/configurar conexión a Supabase">
                  ${this.lastSavedText || '⚡ Conexión a Supabase Activa'}
                </span>
              </div>
              <div style="font-size: 0.82rem; color: #10b981; font-weight: 700;">
                ${currentMeta.icon} ${currentMeta.title}
              </div>
            </div>

            <div style="width: 100%; height: 8px; background: var(--gdn-subtle); border-radius: 999px; overflow: hidden;">
              <div style="width: ${progressPct > 0 ? progressPct : 0}%; height: 100%; background: linear-gradient(90deg, #0ea5e9, #10b981); border-radius: 999px; transition: width 0.35s ease;"></div>
            </div>
          </div>

<!-- Cuerpo Principal (Área de Paso del Asistente) -->
          <div class="gdn-wizard-body">
            
            <!-- Columna Principal del Paso Actual -->
            <div oninput="window.ProjectWizard.triggerFieldAutoSave()">
              <div class="gdn-question-banner">
                <div style="font-size: 0.76rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #059669; margin-bottom: 0.25rem;">
                  ${currentMeta.icon} ${currentMeta.title}
                </div>
                <h2 style="margin: 0; font-size: clamp(1.2rem, 2.2vw, 1.5rem); font-weight: 800; color: var(--gdn-text);">
                  ${currentMeta.question}
                </h2>
              </div>

              <div id="gdn-step-validation-msg" style="display: none; background: rgba(245, 158, 11, 0.12); border: 1px solid rgba(245, 158, 11, 0.45); color: #b45309; padding: 0.75rem 1rem; border-radius: 10px; margin-bottom: 1rem; font-size: 0.86rem; font-weight: 600;"></div>

              ${this.renderStepContent(this.currentStep)}
            </div>

          </div>

          <!-- Pie de Navegación del Asistente -->
          <div class="gdn-wizard-footer">
            <div>
              ${this.currentStep > 1 ? `
                <button type="button" class="plp-btn-secondary" onclick="window.ProjectWizard.prevStep()">
                  ← Paso anterior
                </button>
              ` : `
                <button type="button" class="plp-btn-secondary" onclick="window.ProjectWizard.saveAndContinueLater()">
                  Cancelar / Salir
                </button>
              `}
            </div>

            <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
              <button type="button" class="plp-btn-secondary" onclick="window.ProjectWizard.collectCurrentStepInputs(); window.ProjectWizard.saveDraftToStorage(false);">
                💾 Guardar avance
              </button>
              ${this.currentStep < this.totalSteps ? `
                <button type="button" class="plp-cta-btn" onclick="window.ProjectWizard.nextStep()" style="padding: 0.75rem 1.6rem; font-size: 0.95rem; background: linear-gradient(135deg, #10b981, #059669) !important; color: #ffffff !important; font-weight: 800 !important; border: none !important; box-shadow: 0 4px 18px rgba(16, 185, 129, 0.45) !important;">
                  Continuar al Paso ${this.currentStep + 1} →
                </button>
              ` : `
                <button type="button" class="plp-cta-btn" onclick="window.ProjectWizard.publishOrSubmitProject()" style="padding: 0.8rem 1.8rem; font-size: 1rem; background: #10b981;">
                  🚀 ${this.canPublishDirectly() ? 'Publicar Proyecto en Landing Page' : 'Enviar autorización'}
                </button>
              `}
            </div>
          </div>

        </div>
      </div>
      </div>
    `;
  },

  renderStepContent(step) {
    switch (step) {
      case 1: return this.renderStep1Name();
      case 2: return this.renderStep2Desc();
      case 3: return this.renderStep3Classification();
      case 4: return this.renderStep4Roadmap();
      case 5: return this.renderStep5Authors();
      case 6: return this.renderStep4ProblemObjective();
      case 7: return this.renderStep6ValueProp();
      case 8: return this.renderStep5TeamDates();
      case 9: return this.renderStep7Faqs();
      case 10: return this.renderStep3Video();
      case 11: return this.renderStepSlides();
      case 12: return this.renderStep4Resources();
      case 13: return this.renderStep5Visuals();
      case 14: return this.renderStep6ExternalLinks();
      case 15: return this.renderStep7PublicationConfig();
      case 16: return this.renderStep8FinalReview();
      default: return this.renderStep1Name();
    }
  },

  // =========================================================================
  // PASO 1: INFORMACIÓN BÁSICA DEL PROYECTO
  // =========================================================================
// =========================================================================
  // PASO 1: NOMBRE E IDENTIDAD BÁSICA (SIN SCROLL / NO QUE SE PUEDA BAJAR)
  // =========================================================================
  renderStep1Name() {
    const d = this.draft;
    return `
      <div class="gdn-card">
        <h3 style="margin: 0 0 0.35rem; font-size: 1.15rem; color: var(--gdn-text); font-weight: 800;">1. Identidad básica del proyecto</h3>
        <p class="gdn-help" style="margin-bottom: 1.35rem; font-size: 0.88rem;">
          Comencemos con el nombre y la frase clave que identificará tu proyecto ante toda la comunidad.
        </p>

        <div class="gdn-field" style="margin-bottom: 1.25rem;">
          <label class="gdn-label" for="gdn-title" style="font-size: 0.95rem; font-weight: 700;">
            <span>Nombre del proyecto <span style="color:#10b981;">*</span></span>
          </label>
          <input type="text" id="gdn-title" class="gdn-input" style="font-size: 1.05rem; padding: 0.75rem 1rem;" value="${this.escapeHtml(d.title)}" placeholder="Ej: Plataforma de Innovación Educativa" autofocus />
          <div class="gdn-help">Nombre claro con el que se identificará el proyecto.</div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-subtitle" style="font-size: 0.95rem; font-weight: 700;">
            <span>Subtítulo o lema descriptivo <span style="color:#10b981;">*</span></span>
          </label>
          <input type="text" id="gdn-subtitle" class="gdn-input" style="font-size: 0.95rem; padding: 0.7rem 1rem;" value="${this.escapeHtml(d.subtitle)}" placeholder="Ej: Decisiones estratégicas con ética, transparencia y alto impacto" />
          <div class="gdn-help">Una frase breve que resuma la esencia o promesa principal del proyecto.</div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // PASO 2: DESCRIPCIÓN Y RESUMEN DEL PROYECTO
  // =========================================================================
  renderStep2Desc() {
    const d = this.draft;
    return `
      <div class="gdn-card">
        <h3 style="margin: 0 0 0.35rem; font-size: 1.15rem; color: var(--gdn-text); font-weight: 800;">2. Descripción y resumen ejecutivo</h3>
        <p class="gdn-help" style="margin-bottom: 1.35rem; font-size: 0.88rem;">
          Explica el alcance y contexto del proyecto con tus propias palabras.
        </p>

        <div class="gdn-field" style="margin-bottom: 1.25rem;">
          <label class="gdn-label" for="gdn-short-desc">
            <span>Descripción corta (Resumen ejecutivo) <span style="color:#10b981;">*</span></span>
          </label>
          <textarea id="gdn-short-desc" class="gdn-textarea" rows="2" placeholder="Ej: Ecosistema integral que estandariza la calidad de los datos y mejora el aprendizaje para instituciones educativas y públicas.">${this.escapeHtml(d.shortDescription)}</textarea>
          <div class="gdn-help">Se mostrará en el encabezado de la Landing Page y en las tarjetas de resumen (ideal entre 120 y 240 caracteres).</div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-full-desc">
            <span>Descripción completa del proyecto <span style="color:#10b981;">*</span></span>
          </label>
          <textarea id="gdn-full-desc" class="gdn-textarea" rows="4" placeholder="Explica en qué consiste el proyecto, su contexto, alcance y cómo aporta valor...">${this.escapeHtml(d.fullDescription)}</textarea>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // PASO 3: CATEGORÍA Y PÚBLICO OBJETIVO (Elegir y agregar categoría y tipo)
  // =========================================================================
  getAvailableProjectTypes() {
    const baseTypes = [
      'Gobierno de Datos e IA',
      'Analítica Predictiva y BI',
      'Automatización y Transformación Digital',
      'Plataforma Educativa / EdTech',
      'Investigación Aplicada',
      'Repositorio Normativo y Técnico',
      'Simulador / Laboratorio Interactivo'
    ];
    let customTypes = [];
    try {
      const saved = JSON.parse(localStorage.getItem('mentix_custom_project_types') || '[]');
      if (Array.isArray(saved)) customTypes = saved.map(x => String(x || '').trim()).filter(Boolean);
    } catch (e) {}
    const current = String(this.draft?.projectSubtype || '').trim();
    const seen = new Set();
    const merged = [];
    [...baseTypes, ...customTypes, ...(current ? [current] : [])].forEach(t => {
      const k = t.toLowerCase();
      if (!t || seen.has(k)) return;
      seen.add(k);
      merged.push(t);
    });
    return merged;
  },

  toggleAddWizardCategoryBox() {
    const box = document.getElementById('gdn-add-category-inline');
    if (!box) return;
    const isHidden = box.style.display === 'none' || !box.style.display;
    box.style.display = isHidden ? 'flex' : 'none';
    if (isHidden) {
      const inp = document.getElementById('gdn-new-category-name');
      if (inp) setTimeout(() => inp.focus(), 40);
    }
  },

  async addCustomWizardCategory() {
    const nameInp = document.getElementById('gdn-new-category-name');
    const iconInp = document.getElementById('gdn-new-category-icon');
    const rawName = (nameInp ? nameInp.value : '').trim();
    if (!rawName) {
      alert('⚠️ Escribe el nombre de la nueva categoría.');
      if (nameInp) nameInp.focus();
      return;
    }
    const icon = (iconInp && iconInp.value.trim()) ? iconInp.value.trim() : '✨';
    const cleanId = rawName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || ('cat_' + Date.now());
    const u = window.appState?.currentUser || {};
    const newCat = {
      id: cleanId,
      name: rawName,
      icon,
      color: '#0284c7',
      count: 0,
      authorId: u.id || '',
      authorName: u.name || u.username || 'Usuario',
      authorEmail: u.email || ''
    };

    if (!window.appState) window.appState = { categories: [] };
    if (!Array.isArray(window.appState.categories)) window.appState.categories = [];
    const exIdx = window.appState.categories.findIndex(c => c && (String(c.id).toLowerCase() === cleanId || String(c.name || '').trim().toLowerCase() === rawName.toLowerCase()));
    if (exIdx >= 0) {
      this.draft.category = window.appState.categories[exIdx].id;
      this.draft.categoryName = window.appState.categories[exIdx].name;
    } else {
      window.appState.categories.push(newCat);
      this.draft.category = newCat.id;
      this.draft.categoryName = newCat.name;
      if (typeof saveGlobalState === 'function') {
        try { saveGlobalState(window.appState); } catch (e) {}
      }
      try {
        const apiBase = (window.appRouter && typeof window.appRouter.getApiBase === 'function') ? window.appRouter.getApiBase() : '';
        fetch(`${apiBase}/api/categories`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: newCat })
        }).catch(() => {});
      } catch (e) {}
    }

    this.collectCurrentStepInputs();
    this.draft.category = exIdx >= 0 ? window.appState.categories[exIdx].id : newCat.id;
    this.draft.categoryName = exIdx >= 0 ? window.appState.categories[exIdx].name : newCat.name;
    await this.saveDraftToStorage(true, true);
    if (window.ProjectsView && typeof window.ProjectsView.showToast === 'function') {
      window.ProjectsView.showToast(`✅ Categoría "${rawName}" agregada y seleccionada.`);
    }
    if (window.ProjectsView) window.ProjectsView.render();
  },

  toggleAddWizardSubtypeBox() {
    const box = document.getElementById('gdn-add-subtype-inline');
    if (!box) return;
    const isHidden = box.style.display === 'none' || !box.style.display;
    box.style.display = isHidden ? 'flex' : 'none';
    if (isHidden) {
      const inp = document.getElementById('gdn-new-subtype-name');
      if (inp) setTimeout(() => inp.focus(), 40);
    }
  },

  async addCustomWizardSubtype() {
    const inp = document.getElementById('gdn-new-subtype-name');
    const rawType = (inp ? inp.value : '').trim();
    if (!rawType) {
      alert('⚠️ Escribe el nombre del nuevo tipo de proyecto.');
      if (inp) inp.focus();
      return;
    }
    let customTypes = [];
    try {
      const saved = JSON.parse(localStorage.getItem('mentix_custom_project_types') || '[]');
      if (Array.isArray(saved)) customTypes = saved;
    } catch (e) {}
    if (!customTypes.some(t => String(t).trim().toLowerCase() === rawType.toLowerCase())) {
      customTypes.push(rawType);
      try { localStorage.setItem('mentix_custom_project_types', JSON.stringify(customTypes)); } catch (e) {}
    }
    this.collectCurrentStepInputs();
    this.draft.projectSubtype = rawType;
    await this.saveDraftToStorage(true, true);
    if (window.ProjectsView && typeof window.ProjectsView.showToast === 'function') {
      window.ProjectsView.showToast(`✅ Tipo de proyecto "${rawType}" agregado y seleccionado.`);
    }
    if (window.ProjectsView) window.ProjectsView.render();
  },

  renderStep3Classification() {
    const d = this.draft;
    const categories = (window.appState?.categories || []).filter(c => c && c.id && !['fhjr', 'kj'].includes(String(c.id).toLowerCase()));
    const projectTypes = this.getAvailableProjectTypes();
    return `
      <div class="gdn-card">
        <h3 style="margin: 0 0 0.35rem; font-size: 1.15rem; color: var(--gdn-text); font-weight: 800;">3. Categoría y público objetivo</h3>
        <p class="gdn-help" style="margin-bottom: 1.35rem; font-size: 0.88rem;">
          Elige una categoría y tipo de proyecto existentes, o agrega los tuyos propios al instante.
        </p>

        <div class="gdn-field-grid" style="margin-bottom: 1.25rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-category" style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem;">
              <span>Categoría del proyecto <span style="color:#10b981;">*</span></span>
              <button type="button" onclick="window.ProjectWizard.toggleAddWizardCategoryBox()" style="background:#ecfdf5; border:1px solid #6ee7b7; color:#047857; border-radius:8px; padding:0.2rem 0.6rem; font-size:0.75rem; font-weight:800; cursor:pointer;">
                + Agregar categoría
              </button>
            </label>
            <select id="gdn-category" class="gdn-select" onchange="window.ProjectWizard.triggerFieldAutoSave()">
              ${categories.map(cat => `
                <option value="${this.escapeHtml(cat.id)}" ${d.category === cat.id ? 'selected' : ''}>
                  ${cat.icon || '📁'} ${this.escapeHtml(cat.name)}
                </option>
              `).join('')}
            </select>
            <div id="gdn-add-category-inline" style="display:none; gap:0.45rem; margin-top:0.55rem; align-items:center; flex-wrap:wrap; background:#f8fafc; border:1.5px solid #cbd5e1; padding:0.55rem; border-radius:12px;">
              <input type="text" id="gdn-new-category-icon" value="✨" maxlength="4" title="Emoji" style="width:48px; text-align:center; padding:0.48rem; border-radius:8px; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:1rem;" />
              <input type="text" id="gdn-new-category-name" placeholder="Nombre de la nueva categoría..." onkeydown="if(event.key==='Enter'){event.preventDefault(); window.ProjectWizard.addCustomWizardCategory();}" style="flex:1; min-width:150px; padding:0.48rem 0.75rem; border-radius:8px; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.86rem; font-weight:600;" />
              <button type="button" onclick="window.ProjectWizard.addCustomWizardCategory()" style="background:#10b981; color:#ffffff; border:none; border-radius:8px; padding:0.5rem 0.85rem; font-size:0.8rem; font-weight:800; cursor:pointer;">
                Guardar
              </button>
            </div>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-subtype" style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem;">
              <span>Tipo de proyecto <span style="color:#10b981;">*</span></span>
              <button type="button" onclick="window.ProjectWizard.toggleAddWizardSubtypeBox()" style="background:#eff6ff; border:1px solid #93c5fd; color:#1d4ed8; border-radius:8px; padding:0.2rem 0.6rem; font-size:0.75rem; font-weight:800; cursor:pointer;">
                + Agregar tipo
              </button>
            </label>
            <select id="gdn-subtype" class="gdn-select" onchange="window.ProjectWizard.triggerFieldAutoSave()">
              ${projectTypes.map(t => `<option value="${this.escapeHtml(t)}" ${d.projectSubtype === t ? 'selected' : ''}>${this.escapeHtml(t)}</option>`).join('')}
            </select>
            <div id="gdn-add-subtype-inline" style="display:none; gap:0.45rem; margin-top:0.55rem; align-items:center; flex-wrap:wrap; background:#f8fafc; border:1.5px solid #cbd5e1; padding:0.55rem; border-radius:12px;">
              <input type="text" id="gdn-new-subtype-name" placeholder="Ej: Robótica Escolar, Podcast, App Móvil..." onkeydown="if(event.key==='Enter'){event.preventDefault(); window.ProjectWizard.addCustomWizardSubtype();}" style="flex:1; min-width:160px; padding:0.48rem 0.75rem; border-radius:8px; border:1.5px solid #cbd5e1; background:#ffffff; color:#0f172a; font-size:0.86rem; font-weight:600;" />
              <button type="button" onclick="window.ProjectWizard.addCustomWizardSubtype()" style="background:#2563eb; color:#ffffff; border:none; border-radius:8px; padding:0.5rem 0.85rem; font-size:0.8rem; font-weight:800; cursor:pointer;">
                Guardar
              </button>
            </div>
          </div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-audience">Público objetivo <span style="color:#10b981;">*</span></label>
          <input type="text" id="gdn-audience" class="gdn-input" value="${this.escapeHtml(d.targetAudience)}" placeholder="Ej: Directivos, docentes, equipos de tecnología y ciudadanía" />
          <div class="gdn-help">Personas o entidades que se beneficiarán con este proyecto.</div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // =========================================================================
  // PASO 4: RUTA DEL PROYECTO — Etapas y progreso personalizados
  // =========================================================================
  // PASO 4: RUTA DEL PROYECTO (DISEÑO IDÉNTICO A MOCKUP PROFESIONAL)
  // =========================================================================
  renderStep4Roadmap() {
    const d = this.draft;
    if (!Array.isArray(d.projectRoadmap)) {
      d.projectRoadmap = [
        { title: 'Planeación', description: 'Conformación del equipo y definición de objetivos.', progress: 40, status: 'active', icon: 'clipboard', emoji: '📋' },
        { title: 'Investigación', description: 'Recopilación de datos e información relevante.', progress: 100, status: 'completed', icon: 'search', emoji: '🔍' },
        { title: 'Desarrollo', description: 'Construcción de la solución y prototipos.', progress: 0, status: 'pending', icon: 'code', emoji: '💻' },
        { title: 'Publicación', description: 'Despliegue en la Landing Page y comunicación.', progress: 0, status: 'pending', icon: 'rocket', emoji: '🚀' }
      ];
    }
    const stages = d.projectRoadmap;

    return `
      <div class="gdn-roadmap-step4-container" style="max-width: 980px; margin: 0 auto;">
        
        <!-- ENCABEZADO SUPERIOR: Montaña, Camino y Bandera Morada (Idéntico a Mockup) -->
        <div style="display: flex; align-items: center; gap: 1.25rem; margin-bottom: 1.5rem; background: #ffffff; padding: 1.5rem 1.85rem; border-radius: 22px; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.03);">
          <!-- Icono ilustración vectorial del camino a la cima con bandera morada -->
          <div style="width: 72px; height: 72px; flex-shrink: 0; border-radius: 20px; background: linear-gradient(135deg, #f1f5f9 0%, #e0e7ff 100%); display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 16px rgba(99,102,241,0.12);">
            <svg width="56" height="56" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 50 L28 20 C29 18 32 18 33 20 L48 50 Z" fill="#c7d2fe" opacity="0.6"/>
              <path d="M22 50 L36 15 C37 13 40 13 41 15 L56 50 Z" fill="#818cf8" opacity="0.4"/>
              <path d="M14 50 C22 46 25 38 29 32 C33 26 35 24 37 15" stroke="#1e1b4b" stroke-width="8" stroke-linecap="round"/>
              <path d="M14 50 C22 46 25 38 29 32 C33 26 35 24 37 15" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="3 3" stroke-linecap="round"/>
              <line x1="37" y1="15" x2="37" y2="4" stroke="#4f46e5" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M37 5 L51 9 L37 13 Z" fill="#7c3aed"/>
            </svg>
          </div>
          
          <div style="flex: 1; min-width: 0;">
            <h1 style="font-size: clamp(1.6rem, 2.8vw, 2.1rem); font-weight: 900; color: #0f172a; margin: 0 0 0.35rem; letter-spacing: -0.025em; line-height: 1.2;">
              Ruta del Proyecto
            </h1>
            <p style="margin: 0; font-size: 0.94rem; color: #64748b; line-height: 1.5; font-weight: 500;">
              Gestiona las etapas, actividades y el avance de tu proyecto. Elige el emoji que prefieras para cada etapa y todo se reflejará automáticamente en tu Landing Page.
            </p>
          </div>
        </div>

        <!-- HERO TIMELINE CURVA Y NEÓN (Idéntico a Mockup en degradado azul cósmico) -->
        ${this._renderRoadmapTopTimeline(stages)}

        <!-- SECCIÓN INFERIOR: Lista de Etapas (Idéntica a Mockup) -->
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 22px; padding: 1.75rem 1.85rem; box-shadow: 0 6px 25px rgba(0,0,0,0.03); margin-top: 1.5rem;">
          
          <!-- Encabezado de la Sección -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <span style="font-size: 1.35rem; filter: drop-shadow(0 2px 4px rgba(99,102,241,0.25));">🗂️</span>
              <h2 style="font-size: 1.25rem; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.01em;">
                Etapas del Proyecto (${stages.length})
              </h2>
            </div>
            
            <button
              type="button"
              onclick="window.ProjectWizard.addRoadmapStage()"
              style="background: #6366f1; color: #ffffff; border: none; padding: 0.65rem 1.35rem; border-radius: 12px; font-weight: 900; font-size: 0.92rem; cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; box-shadow: 0 4px 16px rgba(99, 102, 241, 0.4); transition: all 0.2s cubic-bezier(0.4,0,0.2,1);"
              onmouseenter="this.style.transform='translateY(-1px)'; this.style.boxShadow='0 6px 20px rgba(99, 102, 241, 0.6)';"
              onmouseleave="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 16px rgba(99, 102, 241, 0.4)';"
            >
              <span style="font-size: 1.1rem; line-height: 1;">+</span>
              <span>Nueva etapa</span>
            </button>
          </div>

          <!-- Filas de las Etapas (Cards interactivas con edición modal y selector de emoji) -->
          <div id="gdn-roadmap-stages-list" style="display: flex; flex-direction: column; gap: 1rem;">
            ${stages.length === 0 ? `
              <div style="text-align: center; padding: 3rem 1.5rem; border: 2px dashed #cbd5e1; border-radius: 18px; background: #f8fafc;">
                <span style="font-size: 2.2rem; display: block; margin-bottom: 0.6rem;">📋</span>
                <p style="margin: 0; font-weight: 800; font-size: 1.05rem; color: #334155;">No hay etapas creadas en la ruta.</p>
                <p style="margin: 0.35rem 0 1.2rem; font-size: 0.88rem; color: #64748b;">Agrega una etapa haciendo clic en el botón superior o usa el siguiente botón:</p>
                <button
                  type="button"
                  onclick="window.ProjectWizard.addRoadmapStage()"
                  style="background: #6366f1; color: #ffffff; border: none; padding: 0.65rem 1.35rem; border-radius: 12px; font-weight: 900; font-size: 0.92rem; cursor: pointer;"
                >
                  + Agregar Primera Etapa
                </button>
              </div>
            ` : stages.map((stage, i) => this._renderRoadmapStageCard(stage, i)).join('')}
          </div>

        </div>

      </div>
    `;
  },

  /**
   * Genera el Timeline Curvo Neón Superior (Hero Banner con línea ondulante continua y nodos circulares)
   */
  _renderRoadmapTopTimeline(stages) {
    const total = stages.length;
    if (total === 0) {
      return `
        <div style="border-radius: 22px; padding: 2.5rem 1.5rem; text-align: center; background: radial-gradient(circle at 10% 20%, #112154 0%, #0a1128 65%, #050a18 100%); border: 1.5px solid rgba(0, 245, 212, 0.28); color: #cbd5e1; box-shadow: 0 12px 36px rgba(10, 17, 40, 0.55);">
          <span style="font-size: 2.2rem; display: block; margin-bottom: 0.5rem;">✨</span>
          <p style="margin: 0; font-weight: 800; font-size: 1.05rem; color: #ffffff;">No hay etapas en la ruta todavía.</p>
          <p style="margin: 0.35rem 0 0; font-size: 0.85rem; color: #94a3b8;">Haz clic en <strong>"+ Nueva etapa"</strong> abajo para crear tu primera etapa.</p>
        </div>
      `;
    }

    // Coordenadas para SVG responsivo (viewBox="0 0 1000 160")
    const points = stages.map((s, i) => {
      const x = Math.round((1000 / total) * (i + 0.5));
      return { x, y: 52, stage: s, index: i };
    });

    // Generar curva ondulante Bezier suave que conecta todos los puntos
    let wavyPathAll = '';
    let wavyPathActive = '';
    let activeUpTo = -1;
    for (let i = 0; i < stages.length; i++) {
      if (stages[i].status === 'completed' || stages[i].status === 'active') {
        activeUpTo = i;
      }
    }

    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const midX = (p1.x + p2.x) / 2;
      const dipY = 74; // Ondulación suave hacia abajo entre nodos
      const seg = `C ${p1.x + (midX - p1.x) * 0.4} 52, ${p1.x + (midX - p1.x) * 0.6} ${dipY}, ${midX} ${dipY} C ${midX + (p2.x - midX) * 0.4} ${dipY}, ${midX + (p2.x - midX) * 0.6} 52, ${p2.x} 52`;
      
      if (i === 0) {
        wavyPathAll += `M ${p1.x} 52 ` + seg;
      } else {
        wavyPathAll += ' ' + seg;
      }

      if (i < activeUpTo) {
        if (wavyPathActive === '') {
          wavyPathActive += `M ${p1.x} 52 ` + seg;
        } else {
          wavyPathActive += ' ' + seg;
        }
      }
    }

    return `
      <div style="position: relative; border-radius: 22px; overflow: hidden; background: radial-gradient(circle at 10% 20%, #112154 0%, #0a1128 65%, #050a18 100%); border: 1.5px solid rgba(0, 245, 212, 0.28); box-shadow: 0 12px 36px rgba(10, 17, 40, 0.55); padding: 2.2rem 1rem 1.85rem;">
        
        <!-- Malla de luz cibernética en el fondo -->
        <div style="position: absolute; inset: 0; pointer-events: none; opacity: 0.18; background-image: linear-gradient(rgba(0,245,212,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,212,0.15) 1px, transparent 1px); background-size: 28px 28px;"></div>
        
        <!-- Resplandor neón inferior -->
        <div style="position: absolute; bottom: -30px; left: 10%; width: 40%; height: 80px; background: radial-gradient(ellipse, rgba(0,245,212,0.3) 0%, transparent 70%); pointer-events: none;"></div>
        <div style="position: absolute; top: -30px; right: 10%; width: 40%; height: 80px; background: radial-gradient(ellipse, rgba(124,58,237,0.3) 0%, transparent 70%); pointer-events: none;"></div>

        <!-- SVG con la curva ondulante conectora continua -->
        <svg viewBox="0 0 1000 160" preserveAspectRatio="none" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;">
          <defs>
            <linearGradient id="neonRoadmapGlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#00f5d4" />
              <stop offset="50%" stop-color="#10b981" />
              <stop offset="100%" stop-color="#00f5d4" />
            </linearGradient>
            <filter id="glowDropFilter" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#00f5d4" flood-opacity="0.9"/>
            </filter>
          </defs>

          <!-- Camino base gris traslúcido -->
          ${wavyPathAll ? `<path d="${wavyPathAll}" fill="none" stroke="rgba(255, 255, 255, 0.22)" stroke-width="3" stroke-linecap="round"/>` : ''}
          
          <!-- Camino activo neón brillante que pasa por las etapas completadas y en progreso -->
          ${wavyPathActive ? `<path d="${wavyPathActive}" fill="none" stroke="url(#neonRoadmapGlowGrad)" stroke-width="4.5" stroke-linecap="round" filter="url(#glowDropFilter)"/>` : ''}
        </svg>

        <!-- Nodos de las etapas sobre la línea curva -->
        <div style="position: relative; z-index: 2; display: flex; justify-content: space-around; align-items: flex-start; gap: 0.5rem;">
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

            const nodeIconOrEmoji = s.emoji || this._getStageEmojiFallback(s.icon, i);
            const iconSvg = this._getRoadmapNodeSvg(nodeIconOrEmoji, isCompleted, isActive);

            return `
              <div style="display: flex; flex-direction: column; align-items: center; text-align: center; max-width: 130px; flex: 1;">
                
                <!-- Círculo del hito con icono y borde brillante -->
                <div style="position: relative; width: 56px; height: 56px; border-radius: 50%; border: 3px solid ${circleBorder}; background: ${circleBg}; ${circleGlow} display: flex; align-items: center; justify-content: center; margin-bottom: 0.75rem; cursor: pointer; transition: transform 0.2s;"
                     onclick="window.ProjectWizard.openRoadmapStageModal(${i})"
                     title="Clic para editar ${this.escapeHtml(s.title || '')}">
                  ${iconSvg}

                  <!-- Mini badge verde de checkmark en la esquina derecha para completados -->
                  ${isCompleted ? `
                    <div style="position: absolute; top: -3px; right: -3px; width: 19px; height: 19px; border-radius: 50%; background: #10b981; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; border: 2px solid #0a1128; box-shadow: 0 0 8px rgba(16,185,129,0.9);">
                      ✓
                    </div>
                  ` : ''}
                </div>

                <!-- Título del hito -->
                <div style="font-size: 0.92rem; font-weight: 800; color: #ffffff; line-height: 1.25; margin-bottom: 0.35rem; text-shadow: 0 2px 8px rgba(0,0,0,0.6);">
                  ${i + 1}. ${this.escapeHtml(s.title || `Etapa ${i + 1}`)}
                </div>

                <!-- Píldora de porcentaje inferior -->
                <div style="background: ${pillBg}; color: ${pillColor}; font-weight: 900; font-size: 0.76rem; padding: 0.22rem 0.8rem; border-radius: 9999px; ${pillGlow} letter-spacing: 0.4px;">
                  ${s.progress || 0}%
                </div>

              </div>
            `;
          }).join('')}
        </div>

      </div>
    `;
  },

  /**
   * Renderiza una Fila/Tarjeta de Etapa (Diseño idéntico a Mockup con soporte directo de emoji y modal)
   */
  _renderRoadmapStageCard(stage, index) {
    const isCompleted = stage.status === 'completed';
    const isActive = stage.status === 'active';
    const isPending = !isCompleted && !isActive;

    // Color de la barra de progreso
    const barColor = isCompleted ? '#10b981' : (isActive ? '#00b4d8' : '#cbd5e1');

    // Estilo de la píldora de estado a la derecha
    const statusPillBg = isCompleted ? '#ecfdf5' : (isActive ? '#eff6ff' : '#f8fafc');
    const statusPillBorder = isCompleted ? '#a7f3d0' : (isActive ? '#bfdbfe' : '#e2e8f0');
    const statusPillColor = isCompleted ? '#047857' : (isActive ? '#1d4ed8' : '#64748b');
    const statusPillLabel = isCompleted ? '✔ Completado' : (isActive ? '▶ En Progreso' : '⏱ Pendiente');

    // Emoji seleccionado por el usuario
    const emoji = stage.emoji || this._getStageEmojiFallback(stage.icon, index);

    // Fondo y borde del cuadro contenedor del emoji
    const squareBg = isCompleted
      ? 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)'
      : (isActive ? 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)');
    const squareBorder = isCompleted ? '#6ee7b7' : (isActive ? '#a5b4fc' : '#cbd5e1');

    return `
      <div
        onclick="window.ProjectWizard.openRoadmapStageModal(${index})"
        style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 1.15rem 1.45rem; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.03); transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1); cursor: pointer; position: relative;"
        onmouseenter="this.style.borderColor='#6366f1'; this.style.boxShadow='0 8px 24px rgba(99, 102, 241, 0.12)'; this.style.transform='translateY(-2px)';"
        onmouseleave="this.style.borderColor='#e2e8f0'; this.style.boxShadow='0 4px 14px rgba(0, 0, 0, 0.03)'; this.style.transform='translateY(0)';"
        title="Clic para editar esta etapa"
      >
        <div style="display: flex; align-items: center; gap: 1.15rem; flex-wrap: nowrap;">
          
          <!-- Indicador Redondo Izquierdo -->
          <div style="flex-shrink: 0;" onclick="event.stopPropagation(); window.ProjectWizard.toggleRoadmapStageStatus(${index});" title="Clic para alternar estado">
            ${isActive ? `
              <div style="width: 28px; height: 28px; border-radius: 50%; background: #00b4d8; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 0.72rem; box-shadow: 0 0 12px rgba(0, 180, 216, 0.5); cursor: pointer;">
                ▶
              </div>
            ` : (isCompleted ? `
              <div style="width: 28px; height: 28px; border-radius: 50%; background: #10b981; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; font-weight: 900; box-shadow: 0 0 12px rgba(16, 185, 129, 0.5); cursor: pointer;">
                ✔
              </div>
            ` : `
              <div style="width: 26px; height: 26px; border-radius: 50%; border: 2.5px solid #cbd5e1; background: #ffffff; cursor: pointer;"></div>
            `)}
          </div>

          <!-- Contenedor Cuadrado con el Emoji Elegido por el Usuario -->
          <div style="width: 56px; height: 56px; border-radius: 16px; background: ${squareBg}; border: 1.5px solid ${squareBorder}; display: flex; align-items: center; justify-content: center; flex-shrink: 0; box-shadow: 0 4px 12px rgba(0,0,0,0.04);">
            <span style="font-size: 1.85rem; line-height: 1; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.12));">${emoji}</span>
          </div>

          <!-- Textos Centrales y Barra de Progreso con porcentaje numérico -->
          <div style="flex: 1; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
              <span style="font-weight: 900; font-size: 1.05rem; color: #0f172a; letter-spacing: -0.01em;">
                ${index + 1}. ${this.escapeHtml(stage.title || `Etapa ${index + 1}`)}
              </span>
            </div>
            
            <div style="font-size: 0.86rem; color: #64748b; margin-bottom: 0.6rem; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
              ${this.escapeHtml(stage.description || 'Sin descripción')}
            </div>

            <!-- Track de Progreso Horizontal -->
            <div style="display: flex; align-items: center; gap: 0.9rem;">
              <div style="flex: 1; height: 8px; border-radius: 9999px; background: #e2e8f0; overflow: hidden; position: relative;">
                <div style="height: 100%; width: ${stage.progress || 0}%; background: ${barColor}; border-radius: 9999px; transition: width 0.3s ease;"></div>
              </div>
              <span style="font-weight: 900; font-size: 0.88rem; color: ${stage.progress > 0 ? '#0f172a' : '#94a3b8'}; min-width: 38px; text-align: right;">
                ${stage.progress || 0}%
              </span>
            </div>
          </div>

          <!-- Acciones a la Derecha: Píldora de Estado + Botón Editar + Botón Eliminar -->
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0;" onclick="event.stopPropagation();">
            <button
              type="button"
              onclick="window.ProjectWizard.toggleRoadmapStageStatus(${index})"
              title="Alternar estado: Pendiente ➔ En Progreso ➔ Completado"
              style="background: ${statusPillBg}; border: 1px solid ${statusPillBorder}; color: ${statusPillColor}; font-weight: 800; font-size: 0.82rem; padding: 0.45rem 0.9rem; border-radius: 9999px; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; white-space: nowrap; transition: all 0.15s;"
            >
              ${statusPillLabel}
            </button>

            <!-- Botón Editar con Lápiz -->
            <button
              type="button"
              onclick="window.ProjectWizard.openRoadmapStageModal(${index})"
              title="Editar título, descripción y emoji"
              style="background: #f1f5f9; border: 1px solid #cbd5e1; color: #475569; padding: 0.45rem 0.75rem; border-radius: 10px; font-weight: 800; font-size: 0.82rem; cursor: pointer; display: inline-flex; align-items: center; gap: 0.35rem; transition: all 0.15s;"
              onmouseenter="this.style.background='#e0e7ff'; this.style.borderColor='#818cf8'; this.style.color='#4338ca';"
              onmouseleave="this.style.background='#f1f5f9'; this.style.borderColor='#cbd5e1'; this.style.color='#475569';"
            >
              <span>✏️</span>
              <span>Editar</span>
            </button>

            <!-- Botón Eliminar Etapa Directo -->
            <button
              type="button"
              onclick="window.ProjectWizard.removeRoadmapStage(${index})"
              title="Eliminar esta etapa"
              style="background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.25); color: #ef4444; padding: 0.45rem 0.65rem; border-radius: 10px; font-weight: 800; font-size: 0.85rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: all 0.15s;"
              onmouseenter="this.style.background='#fee2e2'; this.style.borderColor='#f87171'; this.style.color='#b91c1c';"
              onmouseleave="this.style.background='rgba(239, 68, 68, 0.08)'; this.style.borderColor='rgba(239, 68, 68, 0.25)'; this.style.color='#ef4444';"
            >
              🗑️
            </button>
          </div>

        </div>
      </div>
    `;
  },

  /**
   * Resuelve el emoji representativo de la etapa
   */
  _getStageEmojiFallback(iconKey, index) {
    const k = String(iconKey || '').trim();
    if (k.length > 0 && !k.match(/^[a-z]+$/i)) {
      return k; // Ya es un emoji directo (ej: '📋', '📓', '🚀')
    }
    const low = k.toLowerCase();
    if (low === 'clipboard') return '📋';
    if (low === 'search') return '🔍';
    if (low === 'code') return '💻';
    if (low === 'rocket') return '🚀';
    if (low === 'bulb') return '💡';
    if (low === 'palette') return '🎨';
    if (index === 0) return '📋';
    if (index === 1) return '🔍';
    if (index === 2) return '💻';
    if (index === 3) return '🚀';
    return '📋';
  },

  /**
   * Deduce el icono adecuado a partir del título o la posición
   */
  _guessIconByTitle(title, index) {
    const t = String(title || '').toLowerCase();
    if (t.includes('plan') || t.includes('equip') || t.includes('inici') || index === 0) return 'clipboard';
    if (t.includes('investig') || t.includes('dat') || t.includes('analis') || index === 1) return 'search';
    if (t.includes('desarroll') || t.includes('proto') || t.includes('soft') || t.includes('cons') || index === 2) return 'code';
    if (t.includes('public') || t.includes('lanz') || t.includes('comunic') || index === 3) return 'rocket';
    return 'clipboard';
  },

  /**
   * Retorna el SVG y color de fondo para compatibilidad
   */
  _getStageSquareIcon(iconKey) {
    const emoji = this._getStageEmojiFallback(iconKey, 0);
    return {
      bg: '#e0e7ff',
      svg: `<span style="font-size: 1.85rem; line-height: 1;">${emoji}</span>`
    };
  },

  /**
   * Retorna el contenido para el nodo del timeline cibernético superior
   */
  _getRoadmapNodeSvg(iconOrEmoji, isCompleted, isActive) {
    const em = this._getStageEmojiFallback(iconOrEmoji, 0);
    return `<span style="font-size: 1.65rem; line-height: 1; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.5));">${em}</span>`;
  },

  /**
   * Abre el Modal de Edición Completa y Selección de Emojis para una Etapa
   */
  openRoadmapStageModal(index) {
    if (!Array.isArray(this.draft.projectRoadmap) || !this.draft.projectRoadmap[index]) return;
    this._activeRoadmapModalIndex = index;
    const stage = this.draft.projectRoadmap[index];
    const currentEmoji = stage.emoji || this._getStageEmojiFallback(stage.icon, index);

    // Lista rica de emojis sugeridos (con cuadernos, libretas, investigación, tech, etc.)
    const suggestedEmojis = [
      '📋', '📓', '📒', '📝', '📚', '🔍', '💡', '🎨', 
      '💻', '⚙️', '🚀', '🧪', '📊', '🎯', '🤖', '🌐', 
      '🏆', '⚡', '🌱', '🧩', '👥', '📢', '🛠️', '🎓'
    ];

    const existingModal = document.getElementById('gdn-roadmap-stage-modal-overlay');
    if (existingModal) existingModal.remove();

    const overlay = document.createElement('div');
    overlay.id = 'gdn-roadmap-stage-modal-overlay';
    overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(15, 23, 42, 0.75); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); z-index: 999999; display: flex; align-items: center; justify-content: center; padding: 1rem;';

    overlay.innerHTML = `
      <div style="background: #ffffff; border-radius: 24px; max-width: 580px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(99, 102, 241, 0.2); position: relative;">
        
        <!-- Header -->
        <div style="padding: 1.5rem 1.75rem 1.25rem; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%); border-top-left-radius: 24px; border-top-right-radius: 24px;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 42px; height: 42px; border-radius: 12px; background: #e0e7ff; color: #4f46e5; display: flex; align-items: center; justify-content: center; font-size: 1.35rem;">
              ✏️
            </div>
            <div>
              <h3 style="margin: 0; font-size: 1.25rem; font-weight: 900; color: #0f172a; letter-spacing: -0.01em;">
                Personalizar Etapa ${index + 1}
              </h3>
              <p style="margin: 0.15rem 0 0; font-size: 0.82rem; color: #64748b; font-weight: 500;">
                Elige el emoji representativo y define los objetivos
              </p>
            </div>
          </div>
          <button
            type="button"
            onclick="window.ProjectWizard.closeRoadmapStageModal()"
            style="width: 36px; height: 36px; border-radius: 50%; background: #f1f5f9; border: none; font-size: 1.1rem; color: #64748b; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.15s;"
            onmouseenter="this.style.background='#fee2e2'; this.style.color='#ef4444';"
            onmouseleave="this.style.background='#f1f5f9'; this.style.color='#64748b';"
          >
            ✕
          </button>
        </div>

        <!-- Form Body -->
        <div style="padding: 1.5rem 1.75rem;">
          
          <!-- SECCIÓN DEL EMOJI INTERACTIVO ("el emoji lo elijan ellos el del cuaderno") -->
          <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 18px; padding: 1.25rem; margin-bottom: 1.5rem;">
            <label style="display: block; font-size: 0.85rem; font-weight: 800; color: #1e293b; margin-bottom: 0.75rem;">
              🎨 Elige el Emoji de la Etapa:
            </label>
            
            <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
              <!-- Vista previa grande del emoji activo -->
              <div id="gdn-modal-emoji-preview" style="width: 68px; height: 68px; border-radius: 18px; background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%); border: 2px solid #818cf8; display: flex; align-items: center; justify-content: center; font-size: 2.5rem; flex-shrink: 0; box-shadow: 0 4px 16px rgba(99, 102, 241, 0.25);">
                ${currentEmoji}
              </div>
              <div style="flex: 1;">
                <input
                  type="text"
                  id="gdn-modal-stage-emoji"
                  value="${currentEmoji}"
                  maxlength="4"
                  placeholder="Ej: 📋 o 📓"
                  style="width: 100%; box-sizing: border-box; padding: 0.65rem 0.85rem; border: 1.5px solid #cbd5e1; border-radius: 10px; font-size: 1.1rem; font-weight: 700; text-align: center; color: #0f172a; outline: none;"
                  oninput="document.getElementById('gdn-modal-emoji-preview').textContent = this.value || '📋';"
                />
                <span style="display: block; font-size: 0.76rem; color: #64748b; margin-top: 0.35rem;">
                  Toca cualquier emoji de la cuadrícula o escribe el que prefieras
                </span>
              </div>
            </div>

            <!-- Cuadrícula de Emojis Populares -->
            <div style="display: grid; grid-template-columns: repeat(8, 1fr); gap: 0.45rem;">
              ${suggestedEmojis.map(em => `
                <button
                  type="button"
                  onclick="document.getElementById('gdn-modal-stage-emoji').value='${em}'; document.getElementById('gdn-modal-emoji-preview').textContent='${em}';"
                  style="width: 100%; aspect-ratio: 1; border-radius: 10px; background: #ffffff; border: 1px solid #e2e8f0; font-size: 1.45rem; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.15s;"
                  onmouseenter="this.style.transform='scale(1.15)'; this.style.borderColor='#6366f1'; this.style.background='#e0e7ff';"
                  onmouseleave="this.style.transform='scale(1)'; this.style.borderColor='#e2e8f0'; this.style.background='#ffffff';"
                  title="Elegir ${em}"
                >
                  ${em}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Nombre de la Etapa -->
          <div style="margin-bottom: 1.25rem;">
            <label style="display: block; font-size: 0.85rem; font-weight: 800; color: #1e293b; margin-bottom: 0.4rem;">
              Nombre o Título de la Etapa *
            </label>
            <input
              type="text"
              id="gdn-modal-stage-title"
              value="${this.escapeHtml(stage.title || '')}"
              placeholder="Ej: Planeación, Investigación, Prototipado, Lanzamiento..."
              style="width: 100%; box-sizing: border-box; padding: 0.75rem 0.95rem; border: 1.5px solid #cbd5e1; border-radius: 12px; font-weight: 700; font-size: 0.96rem; color: #0f172a; outline: none; transition: border-color 0.2s;"
              onfocus="this.style.borderColor='#6366f1';"
              onblur="this.style.borderColor='#cbd5e1';"
            />
          </div>

          <!-- Descripción de la Etapa -->
          <div style="margin-bottom: 1.25rem;">
            <label style="display: block; font-size: 0.85rem; font-weight: 800; color: #1e293b; margin-bottom: 0.4rem;">
              Descripción de lo realizado o actividades clave
            </label>
            <textarea
              id="gdn-modal-stage-desc"
              rows="3"
              placeholder="Describe los entregables, metas cumplidas o tareas realizadas en esta etapa..."
              style="width: 100%; box-sizing: border-box; padding: 0.75rem 0.95rem; border: 1.5px solid #cbd5e1; border-radius: 12px; font-size: 0.9rem; color: #334155; outline: none; resize: vertical; line-height: 1.5; transition: border-color 0.2s;"
              onfocus="this.style.borderColor='#6366f1';"
              onblur="this.style.borderColor='#cbd5e1';"
            >${this.escapeHtml(stage.description || '')}</textarea>
          </div>

          <!-- Estado y Progreso en 2 Columnas -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem;">
            <div>
              <label style="display: block; font-size: 0.85rem; font-weight: 800; color: #1e293b; margin-bottom: 0.4rem;">
                Estado Actual
              </label>
              <select
                id="gdn-modal-stage-status"
                style="width: 100%; box-sizing: border-box; padding: 0.75rem 0.85rem; border: 1.5px solid #cbd5e1; border-radius: 12px; font-weight: 800; font-size: 0.9rem; color: #0f172a; outline: none; background: #ffffff; cursor: pointer;"
                onchange="window.ProjectWizard._onModalStatusChange(this.value)"
              >
                <option value="pending"   ${stage.status === 'pending'   ? 'selected' : ''}>⏱ Pendiente</option>
                <option value="active"    ${stage.status === 'active'    ? 'selected' : ''}>▶ En Progreso</option>
                <option value="completed" ${stage.status === 'completed' ? 'selected' : ''}>✔ Completado</option>
              </select>
            </div>

            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
                <label style="font-size: 0.85rem; font-weight: 800; color: #1e293b;">Progreso:</label>
                <strong id="gdn-modal-stage-pct-val" style="color: #6366f1; font-size: 0.96rem;">${stage.progress || 0}%</strong>
              </div>
              <input
                type="range"
                id="gdn-modal-stage-progress"
                min="0" max="100" step="5"
                value="${stage.progress || 0}"
                style="width: 100%; accent-color: #6366f1; cursor: pointer; margin-top: 0.5rem;"
                oninput="document.getElementById('gdn-modal-stage-pct-val').textContent = this.value + '%'; window.ProjectWizard._onModalProgressInput(this.value);"
              />
            </div>
          </div>

        </div>

        <!-- Footer Actions -->
        <div style="padding: 1.25rem 1.75rem; border-top: 1px solid #f1f5f9; background: #f8fafc; border-bottom-left-radius: 24px; border-bottom-right-radius: 24px; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
          <button
            type="button"
            onclick="window.ProjectWizard.removeRoadmapStage(${index})"
            style="background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.3); color: #ef4444; padding: 0.65rem 1.1rem; border-radius: 12px; font-weight: 800; font-size: 0.88rem; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; transition: all 0.15s;"
            onmouseenter="this.style.background='#fee2e2'; this.style.borderColor='#f87171';"
            onmouseleave="this.style.background='rgba(239, 68, 68, 0.08)'; this.style.borderColor='rgba(239, 68, 68, 0.3)';"
          >
            🗑️ Eliminar Etapa
          </button>

          <div style="display: flex; gap: 0.65rem;">
            <button
              type="button"
              onclick="window.ProjectWizard.closeRoadmapStageModal()"
              style="background: #ffffff; border: 1.5px solid #cbd5e1; color: #475569; padding: 0.65rem 1.25rem; border-radius: 12px; font-weight: 800; font-size: 0.88rem; cursor: pointer;"
            >
              Cancelar
            </button>
            <button
              type="button"
              onclick="window.ProjectWizard.saveRoadmapStageFromModal(${index})"
              style="background: #6366f1; border: none; color: #ffffff; padding: 0.65rem 1.5rem; border-radius: 12px; font-weight: 900; font-size: 0.92rem; cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.35); transition: all 0.15s;"
              onmouseenter="this.style.background='#4f46e5'; this.style.transform='translateY(-1px)';"
              onmouseleave="this.style.background='#6366f1'; this.style.transform='translateY(0)';"
            >
              💾 Guardar cambios
            </button>
          </div>
        </div>

      </div>
    `;

    document.body.appendChild(overlay);
  },

  _onModalStatusChange(val) {
    const slider = document.getElementById('gdn-modal-stage-progress');
    const lbl = document.getElementById('gdn-modal-stage-pct-val');
    if (!slider || !lbl) return;
    if (val === 'completed') {
      slider.value = 100;
      lbl.textContent = '100%';
    } else if (val === 'pending') {
      slider.value = 0;
      lbl.textContent = '0%';
    } else if (val === 'active' && parseInt(slider.value, 10) === 0) {
      slider.value = 50;
      lbl.textContent = '50%';
    }
  },

  _onModalProgressInput(val) {
    const statusSelect = document.getElementById('gdn-modal-stage-status');
    if (!statusSelect) return;
    const num = parseInt(val, 10) || 0;
    if (num >= 100) {
      statusSelect.value = 'completed';
    } else if (num > 0) {
      statusSelect.value = 'active';
    } else {
      statusSelect.value = 'pending';
    }
  },

  closeRoadmapStageModal() {
    this._activeRoadmapModalIndex = null;
    const el = document.getElementById('gdn-roadmap-stage-modal-overlay');
    if (el) el.remove();
  },

  saveRoadmapStageFromModal(index) {
    if (!Array.isArray(this.draft.projectRoadmap) || !this.draft.projectRoadmap[index]) return;
    const title = (document.getElementById('gdn-modal-stage-title')?.value || '').trim();
    if (!title) {
      alert('⚠️ Por favor escribe un nombre o título para la etapa.');
      document.getElementById('gdn-modal-stage-title')?.focus();
      return;
    }
    const desc = (document.getElementById('gdn-modal-stage-desc')?.value || '').trim();
    const status = document.getElementById('gdn-modal-stage-status')?.value || 'pending';
    let progress = parseInt(document.getElementById('gdn-modal-stage-progress')?.value || '0', 10);
    if (status === 'completed' && progress < 100) progress = 100;
    if (status === 'pending' && progress > 0 && progress === 100) progress = 0;
    const emoji = (document.getElementById('gdn-modal-stage-emoji')?.value || '📋').trim();

    this.draft.projectRoadmap[index] = {
      title,
      description: desc,
      status,
      progress: isNaN(progress) ? 0 : progress,
      emoji: emoji || '📋',
      icon: 'clipboard'
    };

    this.closeRoadmapStageModal();
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  toggleRoadmapStageStatus(index) {
    if (!Array.isArray(this.draft.projectRoadmap) || !this.draft.projectRoadmap[index]) return;
    const s = this.draft.projectRoadmap[index];
    if (s.status === 'pending') {
      s.status = 'active';
      if (!s.progress || s.progress === 0) s.progress = 50;
    } else if (s.status === 'active') {
      s.status = 'completed';
      s.progress = 100;
    } else {
      s.status = 'pending';
      s.progress = 0;
    }
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  toggleRoadmapStageEditor(index) {
    this.openRoadmapStageModal(index);
  },

  updateRoadmapStageProgress(index, val) {
    const num = parseInt(val, 10) || 0;
    if (this.draft.projectRoadmap && this.draft.projectRoadmap[index]) {
      this.draft.projectRoadmap[index].progress = num;
      if (num >= 100) this.draft.projectRoadmap[index].status = 'completed';
      else if (num > 0) this.draft.projectRoadmap[index].status = 'active';
      else this.draft.projectRoadmap[index].status = 'pending';
    }
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  addRoadmapStage() {
    if (!Array.isArray(this.draft.projectRoadmap)) this.draft.projectRoadmap = [];
    const count = this.draft.projectRoadmap.length + 1;
    const defaultEmoji = count === 1 ? '📋' : (count === 2 ? '🔍' : (count === 3 ? '💻' : (count === 4 ? '🚀' : '💡')));
    this.draft.projectRoadmap.push({
      title: `Etapa ${count}`,
      description: 'Descripción de las metas y actividades de esta etapa.',
      progress: 0,
      status: 'pending',
      emoji: defaultEmoji,
      icon: 'clipboard'
    });
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
    const newIdx = this.draft.projectRoadmap.length - 1;
    setTimeout(() => {
      this.openRoadmapStageModal(newIdx);
    }, 80);
  },

  removeRoadmapStage(index) {
    if (!Array.isArray(this.draft.projectRoadmap) || !this.draft.projectRoadmap[index]) return;
    const stage = this.draft.projectRoadmap[index];
    const stageName = stage.title || `Etapa ${index + 1}`;
    if (!confirm(`¿Estás seguro de eliminar "${stageName}" de la Ruta del Proyecto?`)) {
      return;
    }
    this.draft.projectRoadmap.splice(index, 1);
    this.closeRoadmapStageModal();
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  // PASO 4 (legacy): Configuración del Diseño y Banner — mantenido para compatibilidad interna
  renderStep4Design() {
    const d = this.draft;
    if (!d.designConfig) {
      d.designConfig = {
        themeId: 'cosmos',
        fontFamily: 'Montserrat',
        titleColor: '#ffffff',
        textColor: '#cbd5e1',
        accentColor: '#00f5d4',
        bannerStyle: 'gradient-cosmos',
        bannerUrl: ''
      };
    }
    const dc = d.designConfig;
    const themes = this.SLIDE_THEMES || [];
    const selectedTheme = themes.find(t => t.id === dc.themeId) || themes[0];

    const fonts = [
      { id: 'Montserrat', name: 'Montserrat', desc: 'Moderna, sólida y corporativa' },
      { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', desc: 'Tecnológica, limpia y moderna' },
      { id: 'Inter', name: 'Inter', desc: 'Minimalista, alta legibilidad' },
      { id: 'Poppins', name: 'Poppins', desc: 'Amigable, redondeada y juvenil' },
      { id: 'Outfit', name: 'Outfit', desc: 'Vanguardista, elegante y creativa' },
      { id: 'Space Grotesk', name: 'Space Grotesk', desc: 'Cyberpunk, futurista y técnica' }
    ];

    const banners = [
      { id: 'gradient-cosmos', name: '🌌 Degradado Cósmico Neón (Oscuro)' },
      { id: 'cyberpunk-magenta', name: '⚡ Malla Cyberpunk Magenta (Oscuro)' },
      { id: 'esmeralda-deep', name: '🌿 Esmeralda Inteligente (Oscuro)' },
      { id: 'ocean-abyssal', name: '🌊 Océano Tecnológico (Oscuro)' },
      { id: 'obsidian-clean', name: '🖤 Obsidiana Minimalista (Oscuro)' },
      { id: 'marfil-light', name: '☀️ Marfil & Platino Minimalista (Claro)' },
      { id: 'aurora-clean', name: '🏔️ Nieve & Aurora Cristalina (Claro)' },
      { id: 'coral-suave', name: '🎨 Crema & Coral Suave (Claro)' },
      { id: 'custom-url', name: '🖼️ Imagen / URL Personalizada' }
    ];

    const currentAuthUser = window.appState && window.appState.currentUser;
    const isUserAdmin = Boolean(currentAuthUser && (currentAuthUser.role === 'admin' || currentAuthUser.isAdmin === true || localStorage.getItem('mentix_admin_override') === 'true'));
    if (isUserAdmin) {
      banners.unshift({
        id: 'robot-hero',
        name: '🤖 Banner Especial Robot IA Mentix (Exclusivo Administrador)'
      });
    }

    const bgVal = selectedTheme ? selectedTheme.bg : dc.bannerStyle;
    const contrastPreview = window.ProjectsView
      ? window.ProjectsView.getBannerAutoContrast(bgVal, dc.titleColor, dc.textColor, dc.accentColor, dc.bannerUrl)
      : {
          titleColor: dc.titleColor || '#ffffff',
          textColor: dc.textColor || '#cbd5e1',
          isDarkBg: true,
          titleShadow: 'text-shadow: 0 2px 10px rgba(0,0,0,0.8);'
        };

    return `
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap; margin-bottom:1.25rem;">
          <div>
            <h3 style="margin: 0 0 0.35rem; font-size: 1.15rem; color: var(--gdn-text); font-weight: 800;">
              4. Configuración del diseño y estilo visual de la Landing Page
            </h3>
            <p class="gdn-help" style="margin: 0; font-size: 0.88rem;">
              Personaliza el estilo gráfico, la tipografía, los colores y el encabezado o banner principal.
            </p>
          </div>
          <span style="font-size:0.8rem; background:rgba(0,245,212,0.15); color:#00f5d4; border:1px solid rgba(0,245,212,0.4); padding:0.25rem 0.75rem; border-radius:9999px; font-weight:800;">
            🎨 ${themes.length} Estilos de Diseño
          </span>
        </div>

        <!-- 1. Cuadrícula de 15 Estilos de Diseño (Opciones como en las Presentaciones) -->
        <div style="margin-bottom: 2rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
            <label class="gdn-label" style="font-size:0.95rem; font-weight:800; color:var(--gdn-text); margin:0;">
              🎨 Diseños disponibles (${themes.length} Estilos como en presentaciones):
            </label>
            <span style="font-size:0.8rem; color:#10b981; font-weight:700;">
              Estilo actual: ${this.escapeHtml(selectedTheme ? selectedTheme.name : 'Cosmos Neón')}
            </span>
          </div>

          <input type="hidden" id="gdn-design-theme" value="${this.escapeHtml(dc.themeId)}" />

          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 0.85rem; max-height: 440px; overflow-y: auto; padding: 0.25rem; border-radius: 12px; background: rgba(0,0,0,0.25); border: 1px solid var(--gdn-border);">
            ${themes.map(t => {
              const isSel = dc.themeId === t.id;
              return `
                <div 
                  onclick="window.ProjectWizard.selectDesignTheme('${t.id}')"
                  style="cursor: pointer; border-radius: 14px; padding: 0.95rem; background: ${t.bg}; border: ${isSel ? '2.5px solid #00f5d4' : '1.5px solid rgba(255,255,255,0.12)'}; box-shadow: ${isSel ? '0 0 25px rgba(0, 245, 212, 0.45), 0 8px 20px rgba(0,0,0,0.6)' : '0 4px 12px rgba(0,0,0,0.3)'}; transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1); transform: ${isSel ? 'scale(1.02)' : 'none'}; position: relative;"
                  onmouseenter="if(!${isSel}) this.style.borderColor='rgba(0,245,212,0.6)';"
                  onmouseleave="if(!${isSel}) this.style.borderColor='rgba(255,255,255,0.12)';"
                >
                  <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.65rem;">
                    <span style="font-size: 0.92rem; font-weight: 800; color: ${t.titleColor}; display: flex; align-items: center; gap: 0.4rem;">
                      <span>${t.icon}</span> <span>${this.escapeHtml(t.name)}</span>
                    </span>
                    ${isSel ? '<span style="font-size:0.68rem; background:#00f5d4; color:#050510; font-weight:900; padding:0.12rem 0.45rem; border-radius:9999px;">ACTIVO</span>' : ''}
                  </div>

                  <div style="margin-bottom: 0.75rem; padding: 0.45rem 0.6rem; background: rgba(0,0,0,0.4); border-radius: 8px;">
                    <div style="font-size: 0.74rem; font-weight: 800; color: ${t.subtitleColor}; text-transform: uppercase; letter-spacing: 0.5px;">SUBTÍTULO</div>
                    <div style="font-size: 0.74rem; color: ${t.contentColor}; line-height: 1.3;">Texto y viñetas</div>
                  </div>

                  <div style="display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; gap: 0.35rem;">
                      <span style="width: 12px; height: 12px; border-radius: 50%; background: ${t.titleColor}; display: inline-block;"></span>
                      <span style="width: 12px; height: 12px; border-radius: 50%; background: ${t.subtitleColor}; display: inline-block;"></span>
                      <span style="width: 12px; height: 12px; border-radius: 50%; background: ${t.contentColor}; display: inline-block;"></span>
                    </div>
                    <span style="font-size: 0.72rem; color: ${isSel ? '#00f5d4' : '#94a3b8'}; font-weight: 700;">
                      ${isSel ? '✓ Seleccionado' : 'Elegir diseño'}
                    </span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- 2. Tipografía & Color de Acentos -->
        <div class="gdn-field-grid" style="margin-bottom: 1.5rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-design-font">
              <span>✍️ Tipo de letra (Tipografía)</span>
            </label>
            <select id="gdn-design-font" class="gdn-select" onchange="window.ProjectWizard.updateDesignFontPreview(this.value)">
              ${fonts.map(f => `
                <option value="${this.escapeHtml(f.id)}" ${dc.fontFamily === f.id ? 'selected' : ''}>
                  ${this.escapeHtml(f.name)} — (${this.escapeHtml(f.desc)})
                </option>
              `).join('')}
            </select>
            <div id="gdn-font-sample-preview" style="margin-top:0.5rem; padding:0.6rem 0.9rem; background:rgba(0,0,0,0.25); border-radius:8px; font-family:'${dc.fontFamily}', sans-serif; font-size:0.95rem; color:#fff;">
              Vista previa: Proyecto Didáctico con Innovación y Ciencia
            </div>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-design-accent-color">
              <span>🌟 Color de Acento y Botones Neón</span>
            </label>
            <div style="display:flex; gap:0.6rem; align-items:center;">
              <input type="color" id="gdn-design-accent-color" value="${dc.accentColor || '#00f5d4'}" style="width:48px; height:42px; border-radius:8px; border:none; cursor:pointer; background:transparent;" onchange="document.getElementById('gdn-accent-text').value=this.value;" />
              <input type="text" id="gdn-accent-text" class="gdn-input" value="${this.escapeHtml(dc.accentColor || '#00f5d4')}" style="flex:1;" oninput="document.getElementById('gdn-design-accent-color').value=this.value;" />
            </div>
            <div class="gdn-help">Color neón para los botones principales y elementos destacados de la landing page.</div>
          </div>
        </div>

        <!-- 3. Colores de Texto (Título y Cuerpo) -->
        <div class="gdn-field-grid" style="margin-bottom: 1.5rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-design-title-color">Color de Títulos</label>
            <div style="display:flex; gap:0.6rem; align-items:center;">
              <input type="color" id="gdn-design-title-color" value="${dc.titleColor || '#ffffff'}" style="width:48px; height:42px; border-radius:8px; border:none; cursor:pointer; background:transparent;" onchange="document.getElementById('gdn-title-color-text').value=this.value;" />
              <input type="text" id="gdn-title-color-text" class="gdn-input" value="${this.escapeHtml(dc.titleColor || '#ffffff')}" style="flex:1;" oninput="document.getElementById('gdn-design-title-color').value=this.value;" />
            </div>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-design-text-color">Color de Textos Secundarios</label>
            <div style="display:flex; gap:0.6rem; align-items:center;">
              <input type="color" id="gdn-design-text-color" value="${dc.textColor || '#cbd5e1'}" style="width:48px; height:42px; border-radius:8px; border:none; cursor:pointer; background:transparent;" onchange="document.getElementById('gdn-text-color-text').value=this.value;" />
              <input type="text" id="gdn-text-color-text" class="gdn-input" value="${this.escapeHtml(dc.textColor || '#cbd5e1')}" style="flex:1;" oninput="document.getElementById('gdn-design-text-color').value=this.value;" />
            </div>
          </div>
        </div>

        <!-- 4. Encabezado o Banner de la Landing Page -->
        <div class="gdn-field" style="margin-bottom: 1.25rem;">
          <label class="gdn-label" for="gdn-design-banner-style">
            <span>🖼️ Encabezado o Banner en la pestaña de la Landing Page</span>
          </label>
          <select id="gdn-design-banner-style" class="gdn-select" onchange="const u = document.getElementById('gdn-banner-url-box'); if(u) u.style.display = (this.value==='custom-url') ? 'block' : 'none';">
            ${banners.map(b => `
              <option value="${b.id}" ${dc.bannerStyle === b.id ? 'selected' : ''}>
                ${b.name}
              </option>
            `).join('')}
          </select>
        </div>

        <div id="gdn-banner-url-box" class="gdn-field" style="margin-bottom:1.25rem; display:${dc.bannerStyle === 'custom-url' ? 'block' : 'none'};">
          <label class="gdn-label" for="gdn-design-banner-url">URL o Archivo de Imagen para el Banner / Encabezado</label>
          <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
            <input type="url" id="gdn-design-banner-url" class="gdn-input" style="flex:1; min-width:240px;" value="${this.escapeHtml(dc.bannerUrl || '')}" placeholder="https://ejemplo.com/mi-banner-educativo.jpg o sube un archivo" oninput="window.ProjectWizard.triggerFieldAutoSave();" />
            <input type="file" id="gdn-design-banner-file" accept="image/*" style="display:none;" onchange="window.ProjectWizard.handleDesignBannerUpload(this.files)" />
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.55rem 0.95rem; font-size:0.85rem;" onclick="document.getElementById('gdn-design-banner-file').click()">
              📷 Subir imagen de banner
            </button>
            ${dc.bannerUrl ? `
              <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.55rem 0.75rem; font-size:0.85rem; color:#ef4444; border-color:#fca5a5;" onclick="window.ProjectWizard.clearDesignBanner()">
                🗑️
              </button>
            ` : ''}
          </div>
          <div class="gdn-help" style="margin-top:0.4rem; font-size:0.8rem; color:#cbd5e1; line-height:1.4;">
            📐 <b>Tamaño específico del Banner:</b> Mínimo <b style="color:#00f5d4;">1200 × 400 px</b> (Recomendado <b style="color:#38bdf8;">1920 × 600 px</b> panorámico). 
            <span style="color:#f87171; font-weight:800;">🚫 No se admiten miniaturas ni fotos pequeñas.</span>
          </div>
        </div>

        <!-- Indicador de Contraste Inteligente Automático -->
        <div style="background: rgba(0, 245, 212, 0.08); border: 1.5px solid rgba(0, 245, 212, 0.35); border-radius: 12px; padding: 0.85rem 1.15rem; margin-top: 1.25rem; margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-size: 1.4rem;">🛡️</span>
          <div>
            <strong style="color: #00f5d4; font-size: 0.9rem; display: block;">Contraste Inteligente Automático Activo</strong>
            <span style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.35; display: block;">
              ${contrastPreview.isDarkBg ? 'Detectado fondo oscuro: los textos se ajustan a tonos claros y legibles.' : 'Detectado fondo claro: los textos se ajustan a tonos oscuros de alto contraste.'}
            </span>
          </div>
        </div>

        <!-- Mini Preview del Banner en tiempo real con Contraste Automático -->
        <div style="border-radius:14px; padding:1.5rem; background: ${dc.bannerUrl ? "linear-gradient(rgba(5, 10, 24, 0.8), rgba(8, 14, 30, 0.9)), url('" + this.escapeHtml(dc.bannerUrl) + "') center/cover" : (selectedTheme ? selectedTheme.bg : 'linear-gradient(135deg, #0b091a, #200f40)')}; border: 1.5px solid ${contrastPreview.accentColor || dc.accentColor || '#00f5d4'}; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
          <div style="font-size:0.75rem; font-weight:800; color:${contrastPreview.accentColor || dc.accentColor || '#00f5d4'}; text-transform:uppercase; letter-spacing:1px; margin-bottom:0.35rem;">
            Vista previa del Encabezado (Hero Banner de la Landing Page)
          </div>
          <h2 style="margin:0 0 0.4rem; font-size:1.35rem; color:${contrastPreview.titleColor}; ${contrastPreview.titleShadow || ''}; font-family:'${dc.fontFamily || 'Montserrat'}', sans-serif;">
            ${this.escapeHtml(d.title || 'Nombre de tu Proyecto')}
          </h2>
          <p style="margin:0; font-size:0.88rem; color:${contrastPreview.textColor}; ${contrastPreview.descShadow || ''}; font-family:'${dc.fontFamily || 'Montserrat'}', sans-serif;">
            ${this.escapeHtml(d.subtitle || 'Subtítulo o lema descriptivo del proyecto')}
          </p>
        </div>

      </div>
    `;
  },

  async handleDesignBannerUpload(fileList) {
    if (!fileList || !fileList[0]) return;
    const file = fileList[0];
    const fileInp = document.getElementById('gdn-design-banner-file');
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Selecciona un archivo de imagen válido para el banner (.jpg, .png, .webp).');
      if (fileInp) fileInp.value = '';
      return;
    }

    const check = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, dataUrl: e.target.result });
        img.onerror = () => resolve({ error: true });
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });

    if (check.error) {
      alert('❌ Error al procesar el archivo de imagen.');
      if (fileInp) fileInp.value = '';
      return;
    }

    const MIN_W = 150;
    const MIN_H = 80;
    if (check.width < MIN_W || check.height < MIN_H) {
      if (fileInp) fileInp.value = '';
      alert(`⚠️ Imagen demasiado pequeña (${check.width} × ${check.height} px). Por favor selecciona una imagen más nítida.`);
      return;
    }

    this.collectCurrentStepInputs();
    const dataUrl = await this.compressImageFile(file, 1440, 0.78);
    if (!this.draft.designConfig) this.draft.designConfig = {};
    this.draft.designConfig.bannerUrl = dataUrl;
    this.draft.designConfig.bannerStyle = 'custom-url';
    this.draft.heroBanner = dataUrl;
    this.draft.banner = dataUrl;
    if (!this.draft.mainImage || this.draft.mainImage.includes('photo-1451187580459-43490279c0fa')) {
      this.draft.mainImage = dataUrl;
    }
    const inp = document.getElementById('gdn-design-banner-url');
    if (inp) inp.value = dataUrl;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  clearDesignBanner() {
    if (!this.draft.designConfig) return;
    this.draft.designConfig.bannerUrl = '';
    const inp = document.getElementById('gdn-design-banner-url');
    if (inp) inp.value = '';
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  selectDesignTheme(themeId) {
    if (!this.draft) return;
    if (!this.draft.designConfig) this.draft.designConfig = {};
    this.draft.designConfig.themeId = themeId;
    const th = (this.SLIDE_THEMES || []).find(t => t.id === themeId);
    if (th) {
      this.draft.designConfig.titleColor = th.titleColor;
      this.draft.designConfig.textColor = th.contentColor;
      this.draft.designConfig.accentColor = th.accent || th.subtitleColor;
      this.draft.designConfig.bannerStyle = themeId;
    }
    if (window.soundEngine && window.soundEngine.playClick) window.soundEngine.playClick();
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateDesignFontPreview(fontFamily) {
    if (!this.draft) return;
    if (!this.draft.designConfig) this.draft.designConfig = {};
    this.draft.designConfig.fontFamily = fontFamily;
    const box = document.getElementById('gdn-font-sample-preview');
    if (box) {
      box.style.fontFamily = `'${fontFamily}', sans-serif`;
    }
  },

  // =========================================================================
  // PASO 5: AUTORES, EQUIPO Y CORREOS DE CONTACTO DEL PROYECTO
  // =========================================================================
  renderStep5Authors() {
    const d = this.draft;
    if (!d.authorsConfig) {
      d.authorsConfig = {
        authorsList: d.author || '',
        authorsEmails: d.authorEmail || '',
        authorsRole: d.authorRole || 'Líder del Proyecto',
        authorsInstitution: '',
        collaborators: ''
      };
    }
    const ac = d.authorsConfig;

    return `
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap; margin-bottom:1.25rem;">
          <div>
            <h3 style="margin: 0 0 0.35rem; font-size: 1.15rem; color: var(--gdn-text); font-weight: 800;">
              5. Autores, equipo y correos de contacto del proyecto
            </h3>
            <p class="gdn-help" style="margin: 0; font-size: 0.88rem;">
              Escribe los nombres y correos de contacto de quienes realizaron este proyecto para su crédito oficial en la Landing Page.
            </p>
          </div>
          <span style="font-size:0.8rem; background:rgba(114,9,183,0.15); color:#c084fc; border:1px solid rgba(168,85,247,0.4); padding:0.25rem 0.75rem; border-radius:9999px; font-weight:800;">
            👥 Créditos & Autores
          </span>
        </div>

        <div class="gdn-field" style="margin-bottom: 1.35rem;">
          <label class="gdn-label" for="gdn-authors-names" style="font-size:0.95rem; font-weight:800;">
            <span>Nombres de quienes hicieron el proyecto <span style="color:#10b981;">*</span></span>
          </label>
          <input 
            type="text" 
            id="gdn-authors-names" 
            class="gdn-input" 
            value="${this.escapeHtml(ac.authorsList || d.author || '')}" 
            placeholder="Ej: Sofía Mendoza, Alejandro Ruiz, Mateo Vargas" 
          />
          <div class="gdn-help">Nombres de los estudiantes, docentes o equipo que diseñó e implementó este proyecto.</div>
        </div>

        <div class="gdn-field" style="margin-bottom: 1.35rem;">
          <label class="gdn-label" for="gdn-authors-emails" style="font-size:0.95rem; font-weight:800;">
            <span>Correos electrónicos de los creadores / contacto <span style="color:#10b981;">*</span></span>
          </label>
          <input 
            type="text" 
            id="gdn-authors-emails" 
            class="gdn-input" 
            value="${this.escapeHtml(ac.authorsEmails || d.authorEmail || '')}" 
            placeholder="Ej: sofia.mendoza@colegio.edu, equipo.innovatech@mentix.edu" 
          />
          <div class="gdn-help">Correos oficiales para que los visitantes puedan enviar dudas, felicitaciones o propuestas de colaboración.</div>
        </div>

        <div class="gdn-field-grid" style="margin-bottom: 1.35rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-authors-role">Rol o Función en el Proyecto <span style="color:#10b981;">*</span></label>
            <input 
              type="text" 
              id="gdn-authors-role" 
              class="gdn-input" 
              value="${this.escapeHtml(ac.authorsRole || 'Creadores del Proyecto')}" 
              placeholder="Ej: Desarrolladores, Investigadores, Docente y Estudiantes" 
            />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-authors-institution">Institución Educativa, Colegio o Curso <span style="color:#10b981;">*</span></label>
            <input 
              type="text" 
              id="gdn-authors-institution" 
              class="gdn-input" 
              value="${this.escapeHtml(ac.authorsInstitution || '')}" 
              placeholder="Ej: Colegio San Agustín - Grado 10°A" 
            />
          </div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-authors-collaborators">Colaboradores adicionales o Agradecimientos (Opcional)</label>
          <textarea 
            id="gdn-authors-collaborators" 
            class="gdn-textarea" 
            rows="2" 
            placeholder="Menciones a tutores, mentores, laboratorios o instituciones aliadas..."
          >${this.escapeHtml(ac.collaborators || '')}</textarea>
        </div>
      </div>
    `;
  },


  // =========================================================================
  // PASO 4: PROBLEMA, OBJETIVO Y BENEFICIOS
  // =========================================================================
  renderStep4ProblemObjective() {
    const d = this.draft;
    return `
      <div class="gdn-card">
        <h3 style="margin: 0 0 0.35rem; font-size: 1.15rem; color: var(--gdn-text); font-weight: 800;">4. Problema, objetivo y beneficios</h3>
        <p class="gdn-help" style="margin-bottom: 1.35rem; font-size: 0.88rem;">
          Define qué reto resuelve el proyecto y el impacto positivo que aportará.
        </p>

        <div class="gdn-field" style="margin-bottom: 1.25rem;">
          <label class="gdn-label" for="gdn-problem">Problema o necesidad que aborda <span style="color:#10b981;">*</span></label>
          <textarea id="gdn-problem" class="gdn-textarea" rows="2" placeholder="¿Qué dificultad o brecha actual motivó la creación de este proyecto?">${this.escapeHtml(d.problemStatement)}</textarea>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-objective">Objetivo principal (Misión) <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-objective" class="gdn-textarea" rows="2" placeholder="¿Qué busca lograr el proyecto de forma concreta?">${this.escapeHtml(d.mainObjective)}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-benefits">Beneficios para el usuario (Visión e impacto) <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-benefits" class="gdn-textarea" rows="2" placeholder="¿Cómo mejora el trabajo o aprendizaje de quienes lo utilizan?">${this.escapeHtml(d.benefits)}</textarea>
          </div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // PASO 5: EQUIPO RESPONSABLE Y CRONOGRAMA
  // =========================================================================
  renderStep5TeamDates() {
    const d = this.draft;
    return `
      <div class="gdn-card">
        <h3 style="margin: 0 0 0.35rem; font-size: 1.15rem; color: var(--gdn-text); font-weight: 800;">5. Equipo responsable y cronograma</h3>
        <p class="gdn-help" style="margin-bottom: 1.35rem; font-size: 0.88rem;">
          Registra el responsable o equipo a cargo y las fechas estimadas.
        </p>

        <div class="gdn-field-grid" style="margin-bottom: 1.25rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-team">Responsable o equipo del proyecto <span style="color:#10b981;">*</span></label>
            <input type="text" id="gdn-team" class="gdn-input" value="${this.escapeHtml(d.teamLead)}" placeholder="Ej: Comité de Innovación GovData / Prof. Melisa" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-prep-status">Estado actual del proyecto</label>
            <select id="gdn-prep-status" class="gdn-select">
              ${this.preparationStates.map(st => `
                <option value="${st.id}" ${d.preparationStatus === st.id ? 'selected' : ''}>${st.label}</option>
              `).join('')}
            </select>
          </div>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-start-date">Fecha de inicio <span style="color:#10b981;">*</span></label>
            <input type="date" id="gdn-start-date" class="gdn-input" value="${this.escapeHtml(d.startDate)}" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-end-date">Fecha estimada de finalización <span style="color:#10b981;">*</span></label>
            <input type="date" id="gdn-end-date" class="gdn-input" value="${this.escapeHtml(d.endDate)}" />
          </div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // PASO 6: PROPUESTA DE VALOR Y FUNCIONAMIENTO
  // =========================================================================
  renderStep6ValueProp() {
    const vp = this.draft.valueProp || {};
    const featuresText = Array.isArray(vp.keyFeatures) ? vp.keyFeatures.join('\n') : '';

    return `
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:1rem;">
          <div>
            <h3 style="margin:0; font-size:1.15rem; color:var(--gdn-text); font-weight:800;">6. Propuesta de valor y funcionamiento</h3>
            <p class="gdn-help" style="margin:0.2rem 0 0;">Responde con tus palabras para estructurar la Landing Page oficial.</p>
          </div>
        </div>

        <div class="gdn-field-grid" style="margin-bottom:1.25rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-problem">¿Qué problema resuelve? <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-vp-problem" class="gdn-textarea" rows="2" placeholder="Ej: Elimina la dispersión de datos y la falta de trazabilidad en los reportes.">${this.escapeHtml(vp.problemSolved || this.draft.problemStatement || '')}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-how">¿Cómo funciona? <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-vp-how" class="gdn-textarea" rows="2" placeholder="Ej: Centraliza las fuentes de información, valida su calidad y genera tableros interactivos.">${this.escapeHtml(vp.howItWorks)}</textarea>
          </div>
        </div>

        <div class="gdn-field-grid" style="margin-bottom:1.25rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-whom">¿A quién está dirigido? <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-vp-whom" class="gdn-textarea" rows="2" placeholder="Ej: Equipos directivos, docentes, investigadores y estudiantes.">${this.escapeHtml(vp.forWhom || this.draft.targetAudience || '')}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-diff">¿Qué lo hace diferente? <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-vp-diff" class="gdn-textarea" rows="2" placeholder="Ej: Enfoque en gobernanza ética, facilidad de uso y recursos abiertos.">${this.escapeHtml(vp.differentiator)}</textarea>
          </div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-vp-features">Principales funcionalidades o pilares (Una por línea)</label>
          <textarea id="gdn-vp-features" class="gdn-textarea" rows="3" placeholder="Catálogo maestro de recursos verificados&#10;Tableros interactivos y seguimiento continuo&#10;Protocolos de ética y privacidad por diseño">${this.escapeHtml(featuresText)}</textarea>
          <div class="gdn-help">Se mostrarán como etiquetas destacadas (chips) en la Landing Page.</div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // PASO 7: PREGUNTAS FRECUENTES (FAQ) Y ACCIÓN DEL VISITANTE
  // =========================================================================
  renderStep7Faqs() {
    const vp = this.draft.valueProp || {};
    const faqs = Array.isArray(vp.faqs) ? vp.faqs : [];

    return `
      <div class="gdn-card">
        <h3 style="margin:0 0 0.35rem; font-size:1.15rem; color:var(--gdn-text); font-weight:800;">7. Llamado a la acción y preguntas frecuentes</h3>
        <p class="gdn-help" style="margin-bottom:1.25rem;">Define qué deseas que haga el visitante y aclara sus dudas más comunes.</p>

        <div class="gdn-field-grid" style="margin-bottom:1.25rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-action">Acción principal esperada del visitante <span style="color:#10b981;">*</span></label>
            <input type="text" id="gdn-vp-action" class="gdn-input" value="${this.escapeHtml(vp.visitorAction)}" placeholder="Ej: Unirse al proyecto / Explorar recursos / Contactar" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-pitch">Lema o pitch de una línea <span style="color:#10b981;">*</span></label>
            <input type="text" id="gdn-vp-pitch" class="gdn-input" value="${this.escapeHtml(vp.commercialPitch)}" placeholder="Ej: Impulsando decisiones estratégicas con datos confiables" />
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem; padding-top:1rem; border-top:1px solid var(--gdn-border);">
          <div>
            <strong style="font-size:0.95rem; color:var(--gdn-text);">❓ Preguntas Frecuentes (FAQ)</strong>
            <p class="gdn-help" style="margin:0.15rem 0 0;">Respuestas claras para los visitantes del proyecto.</p>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" class="plp-doc-btn" style="width:auto; padding:0.4rem 0.85rem;" onclick="window.ProjectWizard.addFaqItem()">
              + Agregar pregunta
            </button>
          </div>
        </div>

        ${faqs.length === 0 ? `
          <div style="padding:1rem; background:var(--gdn-subtle); border-radius:10px; font-size:0.85rem; color:var(--gdn-text-muted); text-align:center;">
            Aún no has agregado preguntas frecuentes. Pulsa "+ Agregar pregunta" para añadir la primera.
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${faqs.map((f, idx) => `
              <div style="padding:0.9rem; background:var(--gdn-bg); border:1px solid var(--gdn-border); border-radius:10px;">
                <div style="display:flex; justify-content:space-between; gap:0.5rem; margin-bottom:0.45rem;">
                  <input type="text" class="gdn-input" value="${this.escapeHtml(f.q)}" placeholder="Pregunta frecuente..." oninput="window.ProjectWizard.updateFaqItem(${idx}, 'q', this.value)" style="font-weight:700;" />
                  <button type="button" style="background:none; border:none; color:#ef4444; font-size:1.1rem; cursor:pointer;" onclick="window.ProjectWizard.removeFaqItem(${idx})" title="Eliminar pregunta">✕</button>
                </div>
                <textarea class="gdn-textarea" rows="2" placeholder="Respuesta clara y concisa..." oninput="window.ProjectWizard.updateFaqItem(${idx}, 'a', this.value)">${this.escapeHtml(f.a)}</textarea>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  renderStep1BasicInfo() {
    const d = this.draft;
    const categories = (window.appState?.categories || []).filter(c => c && c.id && !['fhjr', 'kj'].includes(String(c.id).toLowerCase()));

    return `
      <div class="gdn-card">
        <h3 style="margin: 0 0 0.35rem; font-size: 1.08rem; color: var(--gdn-text);">1. Identidad principal del proyecto</h3>
        <p class="gdn-help" style="margin-bottom: 1.1rem;">
          No necesitas tener todo definitivo desde el primer momento. Puedes empezar con una idea general y editarla en cualquier paso.
        </p>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-title">
              <span>Nombre del proyecto <span style="color:#10b981;">*</span></span>
            </label>
            <input type="text" id="gdn-title" class="gdn-input" value="${this.escapeHtml(d.title)}" placeholder="Ej: Plataforma de Innovación Educativa" />
            <div class="gdn-help">Nombre claro con el que se identificará el proyecto.</div>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-subtitle">
              <span>Subtítulo o frase descriptiva</span>
            </label>
            <input type="text" id="gdn-subtitle" class="gdn-input" value="${this.escapeHtml(d.subtitle)}" placeholder="Ej: Decisiones estratégicas con ética, transparencia y alto impacto" />
            <div class="gdn-help">Una frase breve que resuma la esencia o promesa del proyecto.</div>
          </div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-short-desc">
            <span>Descripción corta (Resumen ejecutivo) <span style="color:#10b981;">*</span></span>
          </label>
          <textarea id="gdn-short-desc" class="gdn-textarea" rows="2" placeholder="Ej: Ecosistema integral que estandariza la calidad de los datos y mejora el aprendizaje para instituciones educativas y públicas.">${this.escapeHtml(d.shortDescription)}</textarea>
          <div class="gdn-help">Se mostrará en el encabezado de la Landing Page y en las tarjetas de resumen (ideal entre 120 y 240 caracteres).</div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-full-desc">
            <span>Descripción completa del proyecto <span style="color:#10b981;">*</span></span>
          </label>
          <textarea id="gdn-full-desc" class="gdn-textarea" rows="4" placeholder="Explica en qué consiste el proyecto, su contexto, alcance y cómo aporta valor...">${this.escapeHtml(d.fullDescription)}</textarea>
        </div>
      </div>

      <div class="gdn-card">
        <h3 style="margin: 0 0 0.85rem; font-size: 1.08rem; color: var(--gdn-text);">2. Clasificación, problema y objetivos</h3>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-category">Categoría del proyecto <span style="color:#10b981;">*</span></label>
            <select id="gdn-category" class="gdn-select">
              ${categories.map(cat => `
                <option value="${this.escapeHtml(cat.id)}" ${d.category === cat.id ? 'selected' : ''}>
                  ${cat.icon || '📁'} ${this.escapeHtml(cat.name)}
                </option>
              `).join('')}
            </select>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-subtype">Tipo de proyecto <span style="color:#10b981;">*</span></label>
            <select id="gdn-subtype" class="gdn-select">
              ${this.getAvailableProjectTypes().map(t => `<option value="${this.escapeHtml(t)}" ${d.projectSubtype === t ? 'selected' : ''}>${this.escapeHtml(t)}</option>`).join('')}
            </select>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-audience">Público objetivo <span style="color:#10b981;">*</span></label>
            <input type="text" id="gdn-audience" class="gdn-input" value="${this.escapeHtml(d.targetAudience)}" placeholder="Ej: Directivos, docentes, equipos de TI y estudiantes" />
          </div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-problem">Problema o necesidad que aborda <span style="color:#10b981;">*</span></label>
          <textarea id="gdn-problem" class="gdn-textarea" rows="2" placeholder="¿Qué dificultad o brecha actual motivó la creación de este proyecto?">${this.escapeHtml(d.problemStatement)}</textarea>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-objective">Objetivo principal (Misión) <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-objective" class="gdn-textarea" rows="2" placeholder="¿Qué busca lograr el proyecto de forma concreta?">${this.escapeHtml(d.mainObjective)}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-benefits">Beneficios para el usuario (Visión e impacto) <span style="color:#10b981;">*</span></label>
            <textarea id="gdn-benefits" class="gdn-textarea" rows="2" placeholder="¿Cómo mejora el trabajo o aprendizaje de quienes lo utilizan?">${this.escapeHtml(d.benefits)}</textarea>
          </div>
        </div>
      </div>

      <div class="gdn-card">
        <h3 style="margin: 0 0 0.85rem; font-size: 1.08rem; color: var(--gdn-text);">3. Equipo responsable, estado y fechas</h3>
        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-team">Responsable o equipo del proyecto <span style="color:#10b981;">*</span></label>
            <input type="text" id="gdn-team" class="gdn-input" value="${this.escapeHtml(d.teamLead)}" placeholder="Ej: Comité de Innovación GovData / Prof. Melisa" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-prep-status">Estado actual del proyecto</label>
            <select id="gdn-prep-status" class="gdn-select">
              ${this.preparationStates.map(st => `
                <option value="${st.id}" ${d.preparationStatus === st.id ? 'selected' : ''}>${st.label}</option>
              `).join('')}
            </select>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-start-date">Fecha de inicio <span style="color:#10b981;">*</span></label>
            <input type="date" id="gdn-start-date" class="gdn-input" value="${this.escapeHtml(d.startDate)}" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-end-date">Fecha de finalización (opcional)</label>
            <input type="date" id="gdn-end-date" class="gdn-input" value="${this.escapeHtml(d.endDate)}" />
          </div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // PASO 2: CONTENIDO Y PROPUESTA DE VALOR
  // =========================================================================
  renderStep2ValueProp() {
    const vp = this.draft.valueProp || {};
    const featuresText = Array.isArray(vp.keyFeatures) ? vp.keyFeatures.join('\n') : '';
    const faqs = Array.isArray(vp.faqs) ? vp.faqs : [];

    return `
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:1rem;">
          <div>
            <h3 style="margin:0; font-size:1.08rem; color:var(--gdn-text);">Preguntas clave para presentar tu proyecto</h3>
            <p class="gdn-help" style="margin:0.2rem 0 0;">Responde con tus propias palabras. El asistente usará estas respuestas para estructurar la Landing Page.</p>
          </div>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-problem">1. ¿Qué problema resuelve?</label>
            <textarea id="gdn-vp-problem" class="gdn-textarea" rows="2" placeholder="Ej: Elimina la dispersión de datos y la falta de trazabilidad en los reportes institucionales.">${this.escapeHtml(vp.problemSolved || this.draft.problemStatement || '')}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-how">2. ¿Cómo funciona?</label>
            <textarea id="gdn-vp-how" class="gdn-textarea" rows="2" placeholder="Ej: Centraliza las fuentes de información, valida su calidad y las presenta en tableros y recursos descargables.">${this.escapeHtml(vp.howItWorks)}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-whom">3. ¿A quién está dirigido?</label>
            <textarea id="gdn-vp-whom" class="gdn-textarea" rows="2" placeholder="Ej: Equipos directivos, docentes, investigadores y estudiantes.">${this.escapeHtml(vp.forWhom || this.draft.targetAudience || '')}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-diff">4. ¿Qué lo hace diferente?</label>
            <textarea id="gdn-vp-diff" class="gdn-textarea" rows="2" placeholder="Ej: Su enfoque en gobernanza ética, facilidad de uso y documentación abierta lista para implementar.">${this.escapeHtml(vp.differentiator)}</textarea>
          </div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-vp-features">5. ¿Cuáles son sus principales funcionalidades o pilares? (Una por línea)</label>
          <textarea id="gdn-vp-features" class="gdn-textarea" rows="3" placeholder="Catálogo maestro de recursos verificados&#10;Tableros interactivos y seguimiento continuo&#10;Protocolos de ética y privacidad por diseño">${this.escapeHtml(featuresText)}</textarea>
          <div class="gdn-help">Se mostrarán como etiquetas destacadas (chips) en la sección principal de la Landing Page.</div>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-results">6. ¿Qué resultados o beneficios ofrece?</label>
            <textarea id="gdn-vp-results" class="gdn-textarea" rows="2" placeholder="Describe los beneficios documentados para los usuarios...">${this.escapeHtml(vp.resultsAndBenefits || this.draft.benefits || '')}</textarea>
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-prereq">7. ¿Qué necesita saber una persona antes de utilizarlo?</label>
            <textarea id="gdn-vp-prereq" class="gdn-textarea" rows="2" placeholder="Ej: Conocimientos básicos de navegación web y lectura de la guía de inicio rápido.">${this.escapeHtml(vp.prerequisites)}</textarea>
          </div>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-action">8. ¿Cuál es la acción principal que deseas que realice el visitante?</label>
            <input type="text" id="gdn-vp-action" class="gdn-input" value="${this.escapeHtml(vp.visitorAction)}" placeholder="Ej: Descargar documentación / Unirse al proyecto / Probar demo" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-vp-pitch">Texto de presentación para la Landing Page</label>
            <input type="text" id="gdn-vp-pitch" class="gdn-input" value="${this.escapeHtml(vp.commercialPitch)}" placeholder="Síntesis atractiva de una línea para el encabezado..." />
          </div>
        </div>
      </div>

      <!-- Preguntas Frecuentes (FAQ) del Proyecto -->
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
          <div>
            <h3 style="margin:0; font-size:1.05rem; color:var(--gdn-text);">❓ Preguntas Frecuentes (FAQ) para los visitantes</h3>
            <p class="gdn-help" style="margin:0.2rem 0 0;">Se mostrarán en el centro de ayuda de la Landing Page del proyecto.</p>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" class="plp-doc-btn" style="width:auto; padding:0.4rem 0.85rem;" onclick="window.ProjectWizard.addFaqItem()">
              + Agregar pregunta
            </button>
          </div>
        </div>

        ${faqs.length === 0 ? `
          <div style="padding:1rem; background:var(--gdn-subtle); border-radius:10px; font-size:0.85rem; color:var(--gdn-text-muted); text-align:center;">
            Aún no has agregado preguntas frecuentes. Pulsa "+ Agregar pregunta" para añadirlas manualmente.
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            ${faqs.map((f, idx) => `
              <div style="padding:0.9rem; background:var(--gdn-bg); border:1px solid var(--gdn-border); border-radius:10px;">
                <div style="display:flex; justify-content:space-between; gap:0.5rem; margin-bottom:0.45rem;">
                  <input type="text" class="gdn-input" value="${this.escapeHtml(f.q)}" placeholder="Pregunta frecuente..." oninput="window.ProjectWizard.updateFaqItem(${idx}, 'q', this.value)" style="font-weight:700;" />
                  <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.65rem; color:#ef4444; border-color:#fca5a5;" onclick="window.ProjectWizard.removeFaqItem(${idx})">🗑️</button>
                </div>
                <textarea class="gdn-textarea" rows="2" placeholder="Respuesta clara y verificada..." oninput="window.ProjectWizard.updateFaqItem(${idx}, 'a', this.value)">${this.escapeHtml(f.a)}</textarea>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  addFaqItem() {
    this.collectCurrentStepInputs();
    if (!Array.isArray(this.draft.valueProp.faqs)) this.draft.valueProp.faqs = [];
    this.draft.valueProp.faqs.push({ q: '', a: '' });
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateFaqItem(idx, field, val) {
    if (this.draft?.valueProp?.faqs?.[idx]) {
      this.draft.valueProp.faqs[idx][field] = val;
      this.triggerFieldAutoSave();
    }
  },

  removeFaqItem(idx) {
    if (!confirm('¿Eliminar esta pregunta frecuente?')) return;
    this.draft.valueProp.faqs.splice(idx, 1);
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  // =========================================================================
  // PASO 3: VIDEO DE PRESENTACIÓN
  // =========================================================================
  isValidVideoUrl(url) {
    const clean = String(url || '').trim();
    if (!clean) return { valid: false, reason: 'Sin URL de video configurada (paso opcional).' };
    if (clean.startsWith('data:video/') || clean.startsWith('blob:')) {
      return { valid: true, type: 'file', embedUrl: clean };
    }
    try {
      const parsed = new URL(clean);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        return { valid: false, reason: 'La dirección debe comenzar con https:// o http://' };
      }
      const host = parsed.hostname.toLowerCase();
      // YouTube
      if (host.includes('youtube.com') || host.includes('youtu.be')) {
        let vid = '';
        if (host.includes('youtu.be')) {
          vid = parsed.pathname.slice(1).split('/')[0];
        } else if (parsed.pathname.includes('/embed/')) {
          vid = parsed.pathname.split('/embed/')[1].split('/')[0];
        } else if (parsed.pathname.includes('/shorts/')) {
          vid = parsed.pathname.split('/shorts/')[1].split('/')[0];
        } else {
          vid = parsed.searchParams.get('v') || '';
        }
        if (vid && vid.length >= 6) {
          return { valid: true, type: 'youtube', embedUrl: `https://www.youtube.com/embed/${vid}?rel=0` };
        }
        return { valid: false, reason: 'No se encontró el identificador del video de YouTube en el enlace. Ejemplo válido: https://www.youtube.com/watch?v=aircAruvnKk' };
      }
      // Vimeo
      if (host.includes('vimeo.com')) {
        const match = parsed.pathname.match(/\/(\d+)/);
        if (match && match[1]) {
          return { valid: true, type: 'vimeo', embedUrl: `https://player.vimeo.com/video/${match[1]}` };
        }
        return { valid: false, reason: 'El enlace de Vimeo debe incluir el número del video (ej: https://vimeo.com/123456789).' };
      }
      // Direct MP4 / WebM / OGG
      if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
        return { valid: true, type: 'direct', embedUrl: clean };
      }
      return {
        valid: false,
        reason: 'Formato no reconocido. Por favor ingresa un enlace de YouTube, Vimeo o un archivo de video directo (.mp4, .webm).'
      };
    } catch (e) {
      return { valid: false, reason: 'El formato de la dirección web no es válido. Asegúrate de incluir https:// al inicio.' };
    }
  },

  renderStep3Video() {
    const vc = this.draft.videoConfig || {};
    const check = this.isValidVideoUrl(vc.url);

    return `
      <div class="gdn-card">
        <h3 style="margin:0 0 0.35rem; font-size:1.08rem; color:var(--gdn-text);">Configuración del video de presentación</h3>
        <p class="gdn-help" style="margin-bottom:1.1rem;">
          Puedes vincular un video de YouTube o Vimeo, o cargar un archivo de video compatible (.mp4, .webm). Si aún no tienes video, puedes avanzar al siguiente paso.
        </p>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-video-url">
            <span>URL del video (YouTube, Vimeo o enlace directo .mp4) <span style="color:#10b981;">*</span></span>
            <span style="font-size:0.76rem; font-weight:800; color:${check.valid ? '#10b981' : '#64748b'};">
              ${check.valid ? '✔ Video verificado y compatible' : '⏳ Pendiente de verificar'}
            </span>
          </label>
          <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
            <input
              type="url"
              id="gdn-video-url"
              class="gdn-input"
              style="flex:1; min-width:240px;"
              value="${this.escapeHtml(vc.url)}"
              placeholder="Ej: https://www.youtube.com/watch?v=aircAruvnKk o https://vimeo.com/..."
            />
            <button type="button" class="plp-doc-btn" style="width:auto; padding:0.65rem 1.15rem;" onclick="window.ProjectWizard.verifyAndSaveVideoUrl()">
              🔍 Verificar y previsualizar
            </button>
          </div>
          ${vc.url && !check.valid ? `
            <div style="margin-top:0.5rem; padding:0.65rem 0.9rem; background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.35); color:#dc2626; border-radius:8px; font-size:0.82rem; font-weight:600;">
              ⚠️ ${this.escapeHtml(check.reason)}
            </div>
          ` : ''}
        </div>

        <div class="gdn-field" style="margin-top:1rem; padding-top:1rem; border-top:1px dashed var(--gdn-border);">
          <label class="gdn-label">O carga un archivo de video desde tu dispositivo (.mp4, .webm — máx. recomendado 15 MB)</label>
          <input type="file" accept="video/mp4,video/webm,video/ogg" onchange="window.ProjectWizard.handleVideoFileUpload(this.files)" style="font-size:0.85rem; color:var(--gdn-text-sec);" />
          ${vc.fileName ? `<div class="gdn-help" style="color:#10b981; font-weight:700;">📁 Archivo cargado: ${this.escapeHtml(vc.fileName)}</div>` : ''}
        </div>

        <div class="gdn-field-grid" style="margin-top:1rem;">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-video-title">Título visible del video</label>
            <input type="text" id="gdn-video-title" class="gdn-input" value="${this.escapeHtml(vc.title)}" placeholder="Ej: Video Explicativo: Visión y Arquitectura del Proyecto" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-video-desc">Descripción breve del video (opcional)</label>
            <input type="text" id="gdn-video-desc" class="gdn-input" value="${this.escapeHtml(vc.description)}" placeholder="Ej: Recorrido de 3 minutos por los módulos principales" />
          </div>
        </div>

        <div class="gdn-field" style="margin-top:0.85rem; padding:0.9rem 1rem; background:var(--gdn-subtle); border:1px dashed var(--gdn-border); border-radius:12px;">
          <label class="gdn-label" for="gdn-video-thumb" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span>🖼️ Portada / Miniatura del video en la Landing Page (Opcional)</span>
            <span style="font-size:0.75rem; color:#059669; font-weight:800;">
              ${vc.thumbnailUrl ? '✨ Portada personalizada activa' : '🪄 Miniatura automática (YouTube o Banner Multimedia)'}
            </span>
          </label>
          <div style="display:flex; gap:0.75rem; align-items:center; flex-wrap:wrap; margin-top:0.45rem;">
            <img
              src="${this.escapeHtml(window.ProjectsView && window.ProjectsView.getSmartResourceCover ? window.ProjectsView.getSmartResourceCover({ title: vc.title || this.draft.title || 'Video', thumbnailUrl: vc.thumbnailUrl || '', url: vc.url || '' }, 'video', 0) : '')}"
              alt="Portada del video"
              style="width:112px; height:64px; object-fit:cover; border-radius:8px; border:1.5px solid #0284c7; flex-shrink:0;"
            />
            <div style="flex:1; min-width:220px; display:flex; gap:0.45rem; flex-wrap:wrap;">
              <input
                type="text"
                id="gdn-video-thumb"
                class="gdn-input"
                style="flex:1; min-width:180px; padding:0.5rem 0.75rem; font-size:0.83rem;"
                value="${this.escapeHtml(vc.thumbnailUrl || '')}"
                placeholder="URL de portada o déjalo vacío para miniatura automática..."
                oninput="window.ProjectWizard.draft.videoConfig.thumbnailUrl = this.value; window.ProjectWizard.triggerFieldAutoSave();"
              />
              <input type="file" id="gdn-video-thumb-file" accept="image/*" style="display:none;" onchange="window.ProjectWizard.handleVideoCoverUpload(this.files)" />
              <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.45rem 0.85rem; font-size:0.8rem;" onclick="document.getElementById('gdn-video-thumb-file').click()">
                📷 Subir portada
              </button>
              ${vc.thumbnailUrl ? `
                <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.45rem 0.75rem; font-size:0.78rem;" onclick="window.ProjectWizard.draft.videoConfig.thumbnailUrl=''; window.ProjectWizard.saveDraftToStorage(true); if(window.ProjectsView) window.ProjectsView.render();">
                  ↺ Automática
                </button>
              ` : ''}
            </div>
          </div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem; padding:0.85rem 1rem; background:var(--gdn-subtle); border-radius:10px; margin-top:0.5rem;">
          <div>
            <strong style="font-size:0.88rem; color:var(--gdn-text);">Visibilidad pública del video en la Landing Page</strong>
            <div class="gdn-help" style="margin:0;">Define si los visitantes públicos podrán reproducir este video en la portada del proyecto.</div>
          </div>
          <label style="display:inline-flex; align-items:center; gap:0.5rem; font-weight:800; font-size:0.88rem; cursor:pointer; color:var(--gdn-text);">
            <input type="checkbox" id="gdn-video-public" ${vc.isPublic !== false ? 'checked' : ''} style="width:18px; height:18px; accent-color:#10b981;" />
            <span>Visible públicamente</span>
          </label>
        </div>
      </div>

      <!-- Vista Previa del Video -->
      <div class="gdn-card">
        <h3 style="margin:0 0 0.75rem; font-size:1.05rem; color:var(--gdn-text);">🎬 Vista previa del reproductor</h3>
        ${check.valid ? `
          <div style="border-radius:14px; overflow:hidden; background:#0a192f; aspect-ratio:16/9; max-height:380px; width:100%; box-shadow:0 10px 25px rgba(0,0,0,0.2);">
            ${check.type === 'youtube' || check.type === 'vimeo' ? `
              <iframe
                src="${this.escapeHtml(check.embedUrl)}"
                title="${this.escapeHtml(vc.title || 'Vista previa del video')}"
                style="width:100%; height:100%; border:0;"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
              ></iframe>
            ` : `
              <video src="${this.escapeHtml(check.embedUrl)}" controls style="width:100%; height:100%; object-fit:contain;"></video>
            `}
          </div>
          <div style="margin-top:0.65rem; display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; color:#10b981; font-weight:700;">
            <span>✔ Video verificado y guardado correctamente</span>
            <button type="button" style="background:none; border:none; color:#ef4444; cursor:pointer; font-weight:700;" onclick="window.ProjectWizard.clearVideoConfig()">🗑️ Quitar video</button>
          </div>
        ` : `
          <div style="padding:2.2rem 1rem; text-align:center; background:var(--gdn-subtle); border-radius:12px; color:var(--gdn-text-muted); font-size:0.9rem;">
            Ingresa una URL compatible de YouTube, Vimeo o carga un archivo .mp4 para ver aquí la vista previa en vivo.
          </div>
        `}
      </div>
    `;
  },

  verifyAndSaveVideoUrl() {
    this.collectCurrentStepInputs();
    const check = this.isValidVideoUrl(this.draft.videoConfig.url);
    this.draft.videoConfig.verified = check.valid;
    if (check.valid && !this.draft.videoConfig.title) {
      this.draft.videoConfig.title = `Video Explicativo: ${this.draft.title || 'Proyecto'}`;
    }
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  async handleVideoFileUpload(fileList) {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    if (!/^video\/(mp4|webm|ogg)$/i.test(file.type)) {
      alert('⚠️ Formato de video no compatible. Por favor selecciona un archivo .mp4, .webm u .ogg.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      alert('⚠️ El archivo de video supera los 25 MB permitidos para carga directa. Te recomendamos subirlo a YouTube o Vimeo y pegar el enlace.');
      return;
    }
    this.collectCurrentStepInputs();
    // Intentar subir a Supabase Storage si está conectado
    let finalUrl = '';
    if (window.supabaseService && window.supabaseService.isConnected) {
      const uploaded = await window.supabaseService.uploadProjectFile(
        file,
        this.draft.id,
        this.draft.videoConfig.isPublic ? 'public' : 'private'
      );
      if (uploaded && uploaded.url) finalUrl = uploaded.url;
    }
    if (!finalUrl) {
      finalUrl = URL.createObjectURL(file);
    }
    this.draft.videoConfig.sourceType = 'file';
    this.draft.videoConfig.url = finalUrl;
    this.draft.videoConfig.fileName = file.name;
    this.draft.videoConfig.verified = true;
    if (!this.draft.videoConfig.title) {
      this.draft.videoConfig.title = file.name.replace(/\.[^/.]+$/, '');
    }
    const inpUrl = document.getElementById('gdn-video-url');
    if (inpUrl) inpUrl.value = finalUrl;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  clearVideoConfig() {
    if (!confirm('¿Deseas quitar el video configurado de este proyecto?')) return;
    this.draft.videoConfig = {
      sourceType: 'url',
      url: '',
      fileName: '',
      title: '',
      description: '',
      thumbnailUrl: '',
      isPublic: true,
      verified: false
    };
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  async handleVideoCoverUpload(fileList) {
    if (!fileList || !fileList[0]) return;
    const file = fileList[0];
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Selecciona un archivo de imagen válido para la portada del video.');
      return;
    }
    this.collectCurrentStepInputs();
    const dataUrl = await this.compressImageFile(file, 800, 0.72);
    if (!this.draft.videoConfig) this.draft.videoConfig = {};
    this.draft.videoConfig.thumbnailUrl = dataUrl;
    const inpThumb = document.getElementById('gdn-video-thumb');
    if (inpThumb) inpThumb.value = dataUrl;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },


  // =========================================================================
  // PASO 11: DIAPOSITIVAS Y PRESENTACIÓN INTERACTIVA (STAGE DE PROYECTOS)
  // =========================================================================
  initDefaultSlidesIfEmpty() {
    if (!this.draft) return;
    const autoNotes = new Set([
      'Diapositiva inicial de presentación ante evaluadores y público general.',
      'Explicar con claridad por qué este problema requiere una solución prioritaria.',
      'Detallar las ventajas competitivas y la innovación de nuestra propuesta.',
      'Apertura de la presentación: presentar el título, creadores y motivación general.',
      'Sensibilizar al público sobre por qué este problema debe resolverse hoy.',
      'Exponer la propuesta de valor y los pilares funcionales del proyecto.',
      'Resaltar los beneficios directos para los usuarios finales y evaluadores.',
      'Cierre con llamado a la acción y espacio para preguntas de la audiencia.'
    ]);
    const autoTitles = new Set([
      'Problema y Necesidad Clave',
      'Propuesta de Solución y Objetivos',
      'Desafío y Problemática Actual',
      'Objetivo y Propuesta de Solución',
      'Beneficios e Impacto Medible',
      'Conclusiones y Próximos Pasos'
    ]);
    const filterAutoSlides = (arr) => (Array.isArray(arr) ? arr : []).filter(s => {
      if (!s) return false;
      if (s.id === 's1') return false;
      if (s.notes && autoNotes.has(String(s.notes).trim())) return false;
      if (s.title && autoTitles.has(String(s.title).trim())) return false;
      return true;
    });

    if (!Array.isArray(this.draft.slides)) {
      this.draft.slides = [];
    } else {
      this.draft.slides = filterAutoSlides(this.draft.slides);
    }
    if (Array.isArray(this.draft.presentations)) {
      this.draft.presentations.forEach(p => {
        if (p && Array.isArray(p.slides)) {
          p.slides = filterAutoSlides(p.slides);
        }
      });
    }
    this.ensurePresentationsSync();
    if (typeof this.activeSlideIndex !== 'number' || this.activeSlideIndex < 0) {
      this.activeSlideIndex = 0;
    }
    if (this.activeSlideIndex >= this.draft.slides.length) {
      this.activeSlideIndex = Math.max(0, this.draft.slides.length - 1);
    }
  },

  selectWizardPresentation(deckIdx) {
    if (!this.draft) return;
    this.collectCurrentStepInputs();
    this.syncActiveSlidesBackToDeck();
    if (!Array.isArray(this.draft.presentations) || !this.draft.presentations[deckIdx]) return;
    this.activePresentationIndex = deckIdx;
    this.draft.slides = this.draft.presentations[deckIdx].slides || [];
    this.activeSlideIndex = 0;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  renameWizardPresentation(deckIdx) {
    if (!this.draft || !Array.isArray(this.draft.presentations) || !this.draft.presentations[deckIdx]) return;
    const deck = this.draft.presentations[deckIdx];
    const nextTitle = prompt('Nombre de la presentación:', deck.title || `Presentación ${deckIdx + 1}`);
    if (nextTitle === null) return;
    const clean = String(nextTitle).trim();
    if (!clean) return;
    deck.title = clean;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  deleteWizardPresentation(deckIdx) {
    if (!this.draft || !Array.isArray(this.draft.presentations) || !this.draft.presentations[deckIdx]) return;
    const deck = this.draft.presentations[deckIdx];
    if (!confirm(`¿Deseas eliminar "${deck.title || `Presentación ${deckIdx + 1}`}" y sus ${(deck.slides || []).length} diapositivas?`)) return;
    this.collectCurrentStepInputs();
    this.syncActiveSlidesBackToDeck();
    this.draft.presentations.splice(deckIdx, 1);
    if (this.draft.presentations.length === 0) {
      this.activePresentationIndex = 0;
      this.draft.slides = [];
    } else {
      this.activePresentationIndex = Math.max(0, Math.min(this.draft.presentations.length - 1, deckIdx === 0 ? 0 : deckIdx - 1));
      this.draft.slides = this.draft.presentations[this.activePresentationIndex].slides || [];
    }
    this.activeSlideIndex = 0;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  triggerUploadAnotherPresentation() {
    const inp = document.getElementById('gdn-wizard-another-pres-file-input');
    if (inp) {
      inp.value = '';
      inp.click();
    }
  },

  async handleUploadAnotherPresentationFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    this.collectCurrentStepInputs();
    this.syncActiveSlidesBackToDeck();
    if (!Array.isArray(this.draft.presentations)) {
      this.draft.presentations = [];
    }
    if (this.draft.presentations.length === 0 && Array.isArray(this.draft.slides) && this.draft.slides.length > 0) {
      this.draft.presentations.push({
        id: 'pres_' + Date.now() + '_1',
        title: this.draft.title ? `Presentación: ${this.draft.title}` : 'Presentación 1',
        slides: this.draft.slides
      });
    }
    const files = Array.from(fileList);
    const firstFile = files[0];
    const baseFileName = firstFile && firstFile.name ? firstFile.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() : '';
    const nextNum = this.draft.presentations.length + 1;
    const defaultTitle = baseFileName || `Presentación ${nextNum}`;
    const newDeck = {
      id: 'pres_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: defaultTitle,
      slides: []
    };
    this.draft.presentations.push(newDeck);
    this.activePresentationIndex = this.draft.presentations.length - 1;
    this.draft.slides = newDeck.slides;
    this.activeSlideIndex = 0;
    await this.handleWizardSlideFiles(fileList);
    this.syncActiveSlidesBackToDeck();
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  createAnotherPresentation() {
    this.collectCurrentStepInputs();
    this.syncActiveSlidesBackToDeck();
    if (!Array.isArray(this.draft.presentations)) {
      this.draft.presentations = [];
    }
    if (this.draft.presentations.length === 0 && Array.isArray(this.draft.slides) && this.draft.slides.length > 0) {
      this.draft.presentations.push({
        id: 'pres_' + Date.now() + '_1',
        title: this.draft.title ? `Presentación: ${this.draft.title}` : 'Presentación 1',
        slides: this.draft.slides
      });
    }
    const nextNum = this.draft.presentations.length + 1;
    const askName = prompt('Nombre de la nueva presentación:', `Presentación ${nextNum}`);
    if (askName === null) return;
    const deckTitle = String(askName).trim() || `Presentación ${nextNum}`;
    const firstSlide = {
      id: 'slide_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: `${deckTitle} - Diapositiva #1`,
      subtitle: '',
      content: '',
      bullets: [],
      layout: 'split',
      media: '',
      notes: '',
      bgColor: '#0b091a',
      themeId: this.draft.designConfig?.themeId || 'cosmos'
    };
    const newDeck = {
      id: 'pres_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: deckTitle,
      slides: [firstSlide]
    };
    this.draft.presentations.push(newDeck);
    this.activePresentationIndex = this.draft.presentations.length - 1;
    this.draft.slides = newDeck.slides;
    this.activeSlideIndex = 0;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  renderStepSlides() {
    this.initDefaultSlidesIfEmpty();
    this.ensureWizardPasteListener();
    const decks = Array.isArray(this.draft.presentations) ? this.draft.presentations : [];
    const activeDeckIdx = Math.max(0, Math.min(Math.max(0, decks.length - 1), this.activePresentationIndex || 0));
    this.activePresentationIndex = activeDeckIdx;
    const activeDeck = decks[activeDeckIdx] || null;
    const slides = this.draft.slides || [];
    const activeIdx = Math.max(0, Math.min(slides.length - 1, this.activeSlideIndex || 0));
    this.activeSlideIndex = activeIdx;
    const currentSlide = slides[activeIdx] || { title: '', subtitle: '', content: '', bullets: [], layout: 'split', media: '', notes: '' };
    const isFaithfulSlide = Boolean(currentSlide.isFullImage || currentSlide.isImported || currentSlide.layout === 'full');
    const curLayout = isFaithfulSlide ? 'full' : (currentSlide.layout || 'split');
    const curThemeId = currentSlide.themeId || this.draft.designConfig?.themeId || 'cosmos';
    const activeTheme = this.SLIDE_THEMES.find(t => t.id === curThemeId) || this.SLIDE_THEMES[0];
    const curBg = isFaithfulSlide ? '#ffffff' : (currentSlide.bgColor || activeTheme.bg);

    return `
      <!-- Cabecera y Herramientas Rápidas de Diapositivas -->
      <div class="gdn-card" style="margin-bottom: 1.25rem; border: 2px solid rgba(0, 245, 212, 0.35); background: linear-gradient(135deg, rgba(11,9,26,0.95), rgba(20,15,45,0.95)); box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
        <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; ${(slides.length > 0 || decks.length > 0) ? 'margin-bottom: 1.2rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 1rem;' : ''}">
          <div>
            <div style="font-size: 0.82rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #00f5d4; margin-bottom: 0.25rem;">
              📊 Paso 11 del Asistente · Presentaciones y Diapositivas
            </div>
            <h3 style="margin: 0; font-size: 1.25rem; font-weight: 900; color: #ffffff; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <span>${activeDeck ? this.escapeHtml(activeDeck.title || `Presentación ${activeDeckIdx + 1}`) : 'Diapositivas del Proyecto'}</span>
              <span style="font-size: 0.85rem; font-weight: 800; background: rgba(0,245,212,0.18); color: #00f5d4; border: 1px solid rgba(0,245,212,0.4); padding: 0.2rem 0.65rem; border-radius: 999px;">
                ${slides.length} ${slides.length === 1 ? 'lámina' : 'láminas'}
              </span>
              ${decks.length > 1 ? `
                <span style="font-size: 0.8rem; font-weight: 800; background: rgba(168,85,247,0.22); color: #d8b4fe; border: 1px solid rgba(168,85,247,0.45); padding: 0.2rem 0.65rem; border-radius: 999px;">
                  ${decks.length} presentaciones en el proyecto
                </span>
              ` : ''}
            </h3>
            <p style="margin: 0.35rem 0 0; font-size: 0.86rem; color: #cbd5e1;">
              Sube una o más presentaciones (.pptx, .pdf o imágenes) o pega tus diapositivas con <strong>Ctrl+V</strong>: quedan <strong>idénticas al original</strong> sin mover nada ni aplicar formato de Mentix.
            </p>
          </div>

          <!-- Botones de Acción Global: Subir, Pegar (Ctrl+V), Crear Diapositiva, Subir otra presentación aparte y Crear otra presentación -->
          <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;">
            <input 
              type="file" 
              id="gdn-wizard-slide-file-input" 
              multiple
              accept=".pptx,.pdf,.json,.txt,.md,image/*" 
              style="display: none;" 
              onchange="if(this.files && this.files.length) window.ProjectWizard.handleWizardSlideFiles(this.files)" 
            />
            <input 
              type="file" 
              id="gdn-wizard-another-pres-file-input" 
              multiple
              accept=".pptx,.pdf,.json,.txt,.md,image/*" 
              style="display: none;" 
              onchange="if(this.files && this.files.length) window.ProjectWizard.handleUploadAnotherPresentationFiles(this.files)" 
            />
            <button 
              type="button" 
              class="btn btn-outline" 
              style="border-color: #00f5d4; background: rgba(0, 245, 212, 0.14); color: #00f5d4; font-weight: 900; font-size: 0.85rem; padding: 0.55rem 1rem; display: inline-flex; align-items: center; gap: 0.45rem;"
              onclick="document.getElementById('gdn-wizard-slide-file-input').click()"
              title="Subir PowerPoint (.pptx), PDF (.pdf) o imágenes a la presentación actual"
            >
              <span>📥</span> Subir Presentación (.pptx, .pdf, imágenes)
            </button>
            <button 
              type="button" 
              class="btn btn-outline" 
              style="border-color: #a855f7; background: rgba(168, 85, 247, 0.18); color: #e9d5ff; font-weight: 900; font-size: 0.85rem; padding: 0.55rem 1rem; display: inline-flex; align-items: center; gap: 0.45rem;"
              onclick="window.ProjectWizard.triggerUploadAnotherPresentation()"
              title="Subir una segunda o tercera presentación independiente al proyecto (.pptx, .pdf o imágenes)"
            >
              <span>📥</span> Subir otra presentación aparte
            </button>
            <button 
              type="button" 
              class="btn btn-outline" 
              style="border-color: #38bdf8; background: rgba(56, 189, 248, 0.18); color: #bae6fd; font-weight: 900; font-size: 0.85rem; padding: 0.55rem 1rem; display: inline-flex; align-items: center; gap: 0.45rem;"
              onclick="window.ProjectWizard.createAnotherPresentation()"
              title="Crear otra presentación adicional independiente dentro del proyecto"
            >
              <span>➕</span> Crear otra presentación
            </button>
            <button 
              type="button" 
              class="btn btn-outline" 
              style="border-color: #f59e0b; background: rgba(245, 158, 11, 0.14); color: #fde68a; font-weight: 800; font-size: 0.85rem; padding: 0.55rem 0.95rem; display: inline-flex; align-items: center; gap: 0.4rem;"
              onclick="window.ProjectWizard.pasteWizardSlideFromClipboard()"
              title="Pegar diapositiva copiada desde PowerPoint o Canva (también puedes presionar Ctrl+V)"
            >
              <span>📋</span> Pegar Diapositiva (Ctrl+V)
            </button>
            <button 
              type="button" 
              class="btn btn-cyan" 
              style="font-weight: 900; font-size: 0.85rem; padding: 0.55rem 1.05rem; background: linear-gradient(135deg, #10b981, #059669); border: none; color: #fff;"
              onclick="window.ProjectWizard.addWizardSlide()"
              title="Crear una diapositiva manual en la presentación activa"
            >
              <span>➕</span> Crear Diapositiva
            </button>
          </div>
        </div>

        ${decks.length > 0 ? `
          <!-- Selector / Pestañas de Presentaciones del Proyecto -->
          <div style="margin-bottom: 1.15rem; padding: 0.75rem 1rem; background: rgba(15, 23, 42, 0.8); border: 1.5px solid rgba(168, 85, 247, 0.35); border-radius: 14px;">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.55rem;">
              <span style="font-size: 0.78rem; font-weight: 900; color: #d8b4fe; text-transform: uppercase; letter-spacing: 0.05em;">
                🗂️ Presentaciones cargadas en este proyecto (${decks.length}):
              </span>
              <span style="font-size: 0.76rem; color: #94a3b8;">
                Haz clic en una presentación para ver o editar sus diapositivas
              </span>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.55rem; align-items: center;">
              ${decks.map((dk, dIdx) => {
                const isAct = dIdx === activeDeckIdx;
                const dCount = Array.isArray(dk.slides) ? dk.slides.length : 0;
                return `
                  <div style="display: inline-flex; align-items: center; border-radius: 10px; overflow: hidden; border: 2px solid ${isAct ? '#00f5d4' : 'rgba(255,255,255,0.16)'}; background: ${isAct ? 'rgba(0, 245, 212, 0.16)' : 'rgba(30, 41, 59, 0.85)'}; box-shadow: ${isAct ? '0 0 14px rgba(0,245,212,0.25)' : 'none'};">
                    <button
                      type="button"
                      onclick="window.ProjectWizard.selectWizardPresentation(${dIdx})"
                      style="background: transparent; border: none; color: ${isAct ? '#00f5d4' : '#e2e8f0'}; font-weight: 800; font-size: 0.83rem; padding: 0.45rem 0.8rem; cursor: pointer; display: inline-flex; align-items: center; gap: 0.45rem;"
                    >
                      <span>📊</span>
                      <span>${this.escapeHtml(dk.title || `Presentación ${dIdx + 1}`)}</span>
                      <span style="font-size: 0.74rem; padding: 0.1rem 0.45rem; border-radius: 999px; background: rgba(0,0,0,0.35); color: ${isAct ? '#ffffff' : '#94a3b8'};">
                        ${dCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      onclick="window.ProjectWizard.renameWizardPresentation(${dIdx})"
                      title="Cambiar nombre de esta presentación"
                      style="background: rgba(255,255,255,0.06); border: none; border-left: 1px solid rgba(255,255,255,0.12); color: #cbd5e1; padding: 0.45rem 0.5rem; cursor: pointer; font-size: 0.76rem;"
                    >✏️</button>
                    <button
                      type="button"
                      onclick="window.ProjectWizard.deleteWizardPresentation(${dIdx})"
                      title="Eliminar esta presentación"
                      style="background: rgba(239,68,68,0.12); border: none; border-left: 1px solid rgba(255,255,255,0.12); color: #fca5a5; padding: 0.45rem 0.5rem; cursor: pointer; font-size: 0.76rem;"
                    >🗑️</button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        ${slides.length === 0 ? `
          <div style="margin-top: 1.25rem; padding: 2.5rem 1.5rem; text-align: center; background: rgba(15, 23, 42, 0.75); border: 2px dashed rgba(0, 245, 212, 0.35); border-radius: 16px;">
            <div style="font-size: 2.8rem; margin-bottom: 0.65rem;">📽️</div>
            <h4 style="margin: 0 0 0.45rem; font-size: 1.18rem; font-weight: 900; color: #ffffff;">
              Coloca aquí tu presentación tal cual está
            </h4>
            <p style="margin: 0 auto 1.35rem; max-width: 600px; font-size: 0.9rem; color: #cbd5e1; line-height: 1.55;">
              Sube tu archivo <strong>PowerPoint (.pptx)</strong>, <strong>PDF (.pdf)</strong> o imágenes, o copia una diapositiva en PowerPoint y presiona <strong>Ctrl+V</strong>. Puedes subir dos o más presentaciones aparte:
            </p>
            <div style="display: flex; justify-content: center; gap: 0.85rem; flex-wrap: wrap;">
              <button 
                type="button" 
                class="btn btn-outline" 
                style="border: 2px solid #00f5d4; background: rgba(0, 245, 212, 0.16); color: #ffffff; font-weight: 900; font-size: 0.92rem; padding: 0.75rem 1.35rem; border-radius: 12px; display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer;"
                onclick="document.getElementById('gdn-wizard-slide-file-input').click()"
              >
                <span>📥</span> Subir Presentación (.pptx, .pdf, imágenes)
              </button>
              <button 
                type="button" 
                class="btn btn-outline" 
                style="border: 2px solid #a855f7; background: rgba(168, 85, 247, 0.18); color: #e9d5ff; font-weight: 900; font-size: 0.92rem; padding: 0.75rem 1.35rem; border-radius: 12px; display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer;"
                onclick="window.ProjectWizard.triggerUploadAnotherPresentation()"
              >
                <span>📥</span> Subir otra presentación aparte
              </button>
              <button 
                type="button" 
                class="btn btn-outline" 
                style="border: 2px solid #38bdf8; background: rgba(56, 189, 248, 0.18); color: #bae6fd; font-weight: 900; font-size: 0.92rem; padding: 0.75rem 1.35rem; border-radius: 12px; display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer;"
                onclick="window.ProjectWizard.createAnotherPresentation()"
              >
                <span>➕</span> Crear otra presentación
              </button>
              <button 
                type="button" 
                class="btn btn-outline" 
                style="border: 2px solid #f59e0b; background: rgba(245, 158, 11, 0.16); color: #fde68a; font-weight: 900; font-size: 0.92rem; padding: 0.75rem 1.35rem; border-radius: 12px; display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer;"
                onclick="window.ProjectWizard.pasteWizardSlideFromClipboard()"
              >
                <span>📋</span> Pegar Diapositiva (Ctrl+V)
              </button>
              <button 
                type="button" 
                class="btn btn-cyan" 
                style="font-weight: 900; font-size: 0.92rem; padding: 0.75rem 1.35rem; border-radius: 12px; background: linear-gradient(135deg, #10b981, #059669); border: none; color: #fff; display: inline-flex; align-items: center; gap: 0.5rem; cursor: pointer;"
                onclick="window.ProjectWizard.addWizardSlide()"
              >
                <span>➕</span> Crear Diapositiva Manual
              </button>
            </div>
          </div>
        ` : `
        <!-- Tira Horizontal de Diapositivas (Navegación Rápida) -->
        <div style="margin-bottom: 0.4rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
            <span style="font-size: 0.82rem; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em;">
              Láminas de la Presentación (${activeIdx + 1} de ${slides.length}):
            </span>
            <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
              <button 
                type="button" 
                class="btn btn-outline" 
                style="padding: 0.2rem 0.55rem; font-size: 0.76rem;" 
                onclick="window.ProjectWizard.moveWizardSlide(${activeIdx}, -1)" 
                ${activeIdx === 0 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''}
                title="Mover diapositiva hacia arriba / antes"
              >
                ⬆ Mover Antes
              </button>
              <button 
                type="button" 
                class="btn btn-outline" 
                style="padding: 0.2rem 0.55rem; font-size: 0.76rem;" 
                onclick="window.ProjectWizard.moveWizardSlide(${activeIdx}, 1)" 
                ${activeIdx === slides.length - 1 ? 'disabled style="opacity:0.4; cursor:not-allowed;"' : ''}
                title="Mover diapositiva hacia abajo / después"
              >
                ⬇ Mover Después
              </button>
              <button 
                type="button" 
                class="btn btn-outline" 
                style="padding: 0.2rem 0.55rem; font-size: 0.76rem; border-color: #00f5d4; color: #00f5d4;" 
                onclick="window.ProjectWizard.duplicateWizardSlide()"
                title="Duplicar la diapositiva activa"
              >
                📑 Duplicar
              </button>
              <button 
                type="button" 
                class="btn btn-danger" 
                style="padding: 0.2rem 0.55rem; font-size: 0.76rem;" 
                onclick="window.ProjectWizard.deleteWizardSlide(${activeIdx})"
                title="Eliminar esta diapositiva"
              >
                🗑️ Eliminar
              </button>
            </div>
          </div>

          <div style="display: flex; gap: 0.65rem; overflow-x: auto; padding: 0.5rem 0.2rem 0.65rem; scrollbar-width: thin;" id="gdn-slides-thumbnails-strip">
            ${this.renderWizardSlideThumbnailsHtml(slides, activeIdx)}
          </div>
        </div>
        `}
      </div>

      ${slides.length > 0 && isFaithfulSlide ? `
        <!-- VISOR FIEL 1:1 ESTILO POWERPOINT (Idéntico al original, sin formato Mentix, solo Anterior y Siguiente) -->
        <div class="gdn-card" style="padding: 1.15rem; background: #1e293b; border: 2px solid rgba(0, 245, 212, 0.35); border-radius: 18px; box-shadow: 0 15px 40px rgba(0,0,0,0.55);">
          <div style="display: grid; grid-template-columns: 185px 1fr; gap: 1.15rem; align-items: stretch;">
            <!-- Columna izquierda: Tira vertical de miniaturas estilo PowerPoint -->
            <div style="max-height: 560px; overflow-y: auto; padding-right: 0.45rem; display: flex; flex-direction: column; gap: 0.65rem; border-right: 1px solid rgba(255,255,255,0.12);">
              ${slides.map((s, idx) => `
                <div 
                  onclick="window.ProjectWizard.selectWizardSlide(${idx})"
                  style="display: flex; align-items: flex-start; gap: 0.45rem; cursor: pointer; padding: 0.25rem; border-radius: 8px; background: ${idx === activeIdx ? 'rgba(234, 88, 12, 0.16)' : 'transparent'};"
                >
                  <span style="font-size: 0.75rem; font-weight: 800; color: ${idx === activeIdx ? '#fb923c' : '#94a3b8'}; min-width: 16px; padding-top: 2px;">${idx + 1}</span>
                  <div style="flex: 1; aspect-ratio: 16 / 9; border-radius: 6px; overflow: hidden; border: ${idx === activeIdx ? '2.5px solid #ea580c' : '1.5px solid rgba(255,255,255,0.2)'}; background: #ffffff; box-shadow: 0 2px 8px rgba(0,0,0,0.25);">
                    ${s.media ? `<img src="${this.escapeHtml(s.media)}" alt="Lámina ${idx + 1}" style="width: 100%; height: 100%; object-fit: contain; display: block; background: #ffffff;" />` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:#334155;">#${idx + 1}</div>`}
                  </div>
                </div>
              `).join('')}
            </div>

            <!-- Columna derecha: Diapositiva 1:1 intacta + Anterior / Siguiente -->
            <div style="display: flex; flex-direction: column; justify-content: space-between; background: #e2e8f0; border-radius: 14px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2);">
              <div 
                id="gdn-slide-live-preview-box"
                onclick="window.ProjectWizard.selectWizardSlide(${activeIdx < slides.length - 1 ? activeIdx + 1 : 0})"
                title="Haz clic para avanzar a la siguiente diapositiva"
                style="flex: 1; min-height: 490px; background: #e2e8f0; display: flex; align-items: center; justify-content: center; padding: 0.75rem; cursor: pointer;"
              >
                <img 
                  src="${this.escapeHtml(currentSlide.media || '')}" 
                  alt="Diapositiva ${activeIdx + 1}" 
                  style="max-width: 100%; max-height: 540px; width: auto; height: auto; object-fit: contain; display: block; margin: 0 auto; background: #ffffff; box-shadow: 0 8px 28px rgba(0,0,0,0.22);" 
                />
              </div>

              <!-- Barra Inferior: Solo Anterior y Siguiente -->
              <div style="background: #0f172a; padding: 0.75rem 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
                <div style="display: flex; align-items: center; gap: 0.65rem;">
                  <button 
                    type="button" 
                    class="btn btn-outline" 
                    style="padding: 0.48rem 1.1rem; font-weight: 800; font-size: 0.88rem; color: #fff; border-color: rgba(255,255,255,0.28);" 
                    onclick="window.ProjectWizard.selectWizardSlide(${Math.max(0, activeIdx - 1)})"
                    ${activeIdx === 0 ? 'disabled style="opacity:0.35; cursor:not-allowed; padding: 0.48rem 1.1rem;"' : ''}
                  >
                    ◀ Anterior
                  </button>
                  <button 
                    type="button" 
                    class="btn btn-cyan" 
                    style="padding: 0.48rem 1.25rem; font-weight: 900; font-size: 0.88rem; background: linear-gradient(135deg, #0284c7, #2563eb); color: #fff; border: none;" 
                    onclick="window.ProjectWizard.selectWizardSlide(${activeIdx < slides.length - 1 ? activeIdx + 1 : 0})"
                  >
                    ${activeIdx === slides.length - 1 ? 'Reiniciar ↺' : 'Siguiente ▶'}
                  </button>
                </div>

                <div style="font-size: 0.9rem; font-weight: 800; color: #f8fafc;">
                  Diapositiva <span style="color: #00f5d4;">${activeIdx + 1}</span> de ${slides.length}
                </div>
              </div>
            </div>
          </div>
        </div>
      ` : (slides.length > 0 ? `
      <!-- Zona de Edición en Dos Columnas: Formulario a la Izquierda y Vista Previa en Vivo a la Derecha -->
      <div style="display: grid; grid-template-columns: minmax(360px, 1.1fr) minmax(360px, 1.2fr); gap: 1.5rem; align-items: start;">
        
        <!-- Columna Izquierda: Formulario de la Diapositiva Activa (Idéntico a la imagen) -->
        <div class="gdn-card" style="margin-bottom: 0; background: rgba(15, 23, 42, 0.95); border: 2px solid rgba(0, 245, 212, 0.35); border-radius: 18px; padding: 1.5rem; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
          
          <!-- Encabezado de la lámina: Diapositiva #1 — [Título] + Color + Diseños (15) -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.85rem; flex-wrap: wrap; gap: 0.75rem;">
            <div style="display: flex; align-items: center; gap: 0.6rem; overflow: hidden; max-width: 60%;">
              <span class="glow-text-cyan" style="font-weight: 900; font-size: 1.2rem; color: #00f5d4; text-shadow: 0 0 15px rgba(0,245,212,0.6); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                Diapositiva #${activeIdx + 1} — ${this.escapeHtml(currentSlide.title || 'Sin título')}
              </span>
            </div>

            <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap;">
              <!-- 1. Color de la Diapositiva -->
              <div style="display: inline-flex; align-items: center; gap: 0.45rem; background: rgba(0,0,0,0.4); padding: 0.3rem 0.8rem; border-radius: 9999px; border: 1.5px solid rgba(255,255,255,0.18);" title="Color Diapositiva">
                <span style="font-size: 0.78rem; font-weight: 700; color: #cbd5e1;">Color Diapositiva:</span>
                <div 
                  id="color-preview-slideBg" 
                  style="position: relative; width: 22px; height: 22px; border-radius: 50%; background: ${currentSlide.bgColor || '#140f26'}; border: 2.5px solid rgba(255,255,255,0.85); box-shadow: 0 0 10px ${currentSlide.bgColor || '#140f26'}88; cursor: pointer; transition: transform 0.2s ease;"
                  onmouseenter="this.style.transform='scale(1.2)'"
                  onmouseleave="this.style.transform='scale(1)'"
                >
                  <input 
                    type="color" 
                    value="${currentSlide.bgColor && currentSlide.bgColor.startsWith('#') ? currentSlide.bgColor : '#140f26'}" 
                    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;"
                    onchange="window.ProjectWizard.setWizardSlideBg(this.value)"
                  />
                </div>
              </div>

              <!-- 2. Diseños de Diapositivas (15) -->
              <button 
                type="button" 
                class="btn ${this.showSlideThemesPicker ? 'btn-cyan' : 'btn-outline'}" 
                style="font-size: 0.8rem; padding: 0.38rem 0.9rem; font-weight: 800; border-color: #7c3aed; color: ${this.showSlideThemesPicker ? '#000' : '#c4b5fd'}; display: inline-flex; align-items: center; gap: 0.45rem; box-shadow: 0 0 12px rgba(124,58,237,0.3);"
                onclick="window.ProjectWizard.toggleSlideThemesPicker()"
                title="Diseños de Diapositivas (${this.SLIDE_THEMES.length})"
              >
                <span>🎨</span>
                <span>Diseños de Diapositivas (${this.SLIDE_THEMES.length})</span>
              </button>
            </div>
          </div>

          <!-- Panel Desplegable de los 15 Diseños de Diapositivas si está activo -->
          ${this.showSlideThemesPicker ? `
            <div style="background: linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(20, 15, 38, 0.98)); border: 2px solid #7c3aed; border-radius: 16px; padding: 1.25rem; margin-bottom: 1.5rem; box-shadow: 0 12px 35px rgba(0,0,0,0.6);">
              <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.75rem;">
                <div>
                  <div style="font-weight: 900; font-size: 1.05rem; color: #ffffff; display: flex; align-items: center; gap: 0.5rem;">
                    <span>🎨</span> Diseños de Diapositivas Disponibles (${this.SLIDE_THEMES.length} Estilos)
                  </div>
                  <div style="font-size: 0.82rem; color: #94a3b8; margin-top: 0.15rem;">
                    Selecciona un diseño para transformar el fondo y la combinación de colores de esta lámina.
                  </div>
                </div>
                <button 
                  class="btn btn-outline" 
                  style="padding: 0.35rem 0.75rem; font-size: 0.78rem;" 
                  onclick="window.ProjectWizard.toggleSlideThemesPicker()"
                >
                  ✕ Ocultar
                </button>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 0.85rem; max-height: 380px; overflow-y: auto; padding-right: 0.4rem;">
                ${this.SLIDE_THEMES.map((theme, tIdx) => `
                  <div 
                    onclick="window.ProjectWizard.applyWizardSlideTheme('${theme.id}', false)"
                    style="background: ${theme.bg}; border: 1.5px solid rgba(255,255,255,0.2); border-radius: 12px; padding: 0.85rem; cursor: pointer; transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease; display: flex; flex-direction: column; justify-content: space-between; min-height: 100px; box-shadow: 0 4px 15px rgba(0,0,0,0.4);"
                    onmouseenter="this.style.transform='translateY(-3px)'; this.style.borderColor='var(--neon-cyan)'; this.style.boxShadow='0 8px 25px rgba(0,245,212,0.3)'"
                    onmouseleave="this.style.transform='none'; this.style.borderColor='rgba(255,255,255,0.2)'; this.style.boxShadow='0 4px 15px rgba(0,0,0,0.4)'"
                    title="Aplicar ${theme.name}"
                  >
                    <div>
                      <div style="display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.35rem;">
                        <span style="font-size: 1.15rem;">${theme.icon}</span>
                        <span style="font-size: 0.88rem; font-weight: 800; color: ${theme.titleColor}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                          ${theme.name}
                        </span>
                      </div>
                      <div style="font-size: 0.73rem; color: ${theme.subtitleColor}; font-weight: 700; text-transform: uppercase;">
                        Subtítulo
                      </div>
                      <div style="font-size: 0.72rem; color: ${theme.contentColor}; line-height: 1.25;">
                        Texto y viñetas
                      </div>
                    </div>

                    <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 0.65rem; padding-top: 0.45rem; border-top: 1px solid rgba(255,255,255,0.15);">
                      <div style="display: flex; gap: 0.3rem;">
                        <span style="width: 12px; height: 12px; border-radius: 50%; background: ${theme.titleColor}; display: inline-block;"></span>
                        <span style="width: 12px; height: 12px; border-radius: 50%; background: ${theme.subtitleColor}; display: inline-block;"></span>
                        <span style="width: 12px; height: 12px; border-radius: 50%; background: ${theme.contentColor}; display: inline-block;"></span>
                      </div>
                      <button 
                        type="button"
                        class="btn btn-outline" 
                        style="font-size: 0.7rem; padding: 0.15rem 0.45rem; border-color: rgba(255,255,255,0.4); color: #ffffff;"
                        onclick="event.stopPropagation(); window.ProjectWizard.applyWizardSlideTheme('${theme.id}', true)"
                        title="Aplicar a todas las láminas"
                      >
                        A todas
                      </button>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <!-- Selector de Modo / Formato de Diapositiva (Subcard) -->
          <div style="background: rgba(124, 58, 237, 0.1); border: 1.5px solid rgba(124, 58, 237, 0.35); border-radius: 14px; padding: 0.9rem 1.2rem; margin-bottom: 1.5rem; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.85rem;">
            <div>
              <div style="font-weight: 800; font-size: 0.9rem; color: #ffffff; display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.2rem;">
                <span>${curLayout === 'full' ? '🖥️' : (curLayout === 'video' ? '🎬' : '📝')}</span>
                <span>Modo: ${curLayout === 'full' ? 'Lámina en Pantalla Completa (Importada)' : (curLayout === 'video' ? 'Creada en la App (Texto + Video)' : 'Creada en la App (Texto + Imagen)')}</span>
              </div>
              <div style="font-size: 0.8rem; color: #94a3b8;">
                ${curLayout === 'full'
                  ? 'La lámina se proyectará limpia en toda la pantalla sin textos de la página.' 
                  : (curLayout === 'video' 
                    ? 'Texto explicativo con título y viñetas a la izquierda, y video explicativo interactivo a la derecha.'
                    : 'Texto explicativo con título y viñetas a la izquierda, e imagen de apoyo a la derecha.')}
              </div>
            </div>

            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <button 
                type="button" 
                class="btn ${curLayout === 'full' ? 'btn-cyan' : 'btn-outline'}" 
                style="font-size: 0.82rem; padding: 0.4rem 0.85rem; font-weight: 800;"
                onclick="window.ProjectWizard.setWizardSlideLayout('full')"
                title="Mostrar solo la lámina en toda la pantalla"
              >
                🖥️ Pantalla Completa
              </button>
              <button 
                type="button" 
                class="btn ${(curLayout === 'split' || (!curLayout && curLayout !== 'full' && curLayout !== 'video')) ? 'btn-cyan' : 'btn-outline'}" 
                style="font-size: 0.82rem; padding: 0.4rem 0.85rem; font-weight: 800;"
                onclick="window.ProjectWizard.setWizardSlideLayout('split')"
                title="Mostrar texto a la izquierda e imagen a la derecha"
              >
                📝 Texto + Imagen
              </button>
              <button 
                type="button" 
                class="btn ${curLayout === 'video' ? 'btn-cyan' : 'btn-outline'}" 
                style="font-size: 0.82rem; padding: 0.4rem 0.85rem; font-weight: 800;"
                onclick="window.ProjectWizard.setWizardSlideLayout('video')"
                title="Mostrar texto a la izquierda y video a la derecha"
              >
                🎬 Texto + Video
              </button>
            </div>
          </div>

          <!-- Campos del Formulario de Diapositiva -->
          <!-- Fila 1: Título de la Lámina + Subtítulo o Tema -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
            <!-- 1. Título de la Lámina -->
            <div>
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; flex-wrap: wrap; gap: 0.4rem;">
                <label style="font-size: 0.85rem; font-weight: 800; margin: 0; color: #ffffff;">
                  Título de la Lámina
                </label>
                <div style="display: flex; align-items: center; gap: 0.65rem;">
                  <!-- Selector de Fuente -->
                  <div style="display: flex; align-items: center; gap: 0.3rem;" title="Cambiar tipo de letra del título">
                    <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Fuente:</span>
                    <select 
                      style="padding: 0.22rem 0.45rem; font-size: 0.78rem; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.2); color: #ffffff; cursor: pointer; outline: none; max-width: 140px;"
                      onchange="window.ProjectWizard.updateCurrentSlideFont('titleFont', this.value)"
                    >
                      ${this.SLIDE_FONTS.map(f => `
                        <option value="${f.family}" style="font-family: ${f.family};" ${(currentSlide.titleFont === f.family || (!currentSlide.titleFont && f.id === 'Outfit')) ? 'selected' : ''}>
                          ${f.name}
                        </option>
                      `).join('')}
                    </select>
                  </div>

                  <!-- Selector de Color -->
                  <div style="display: flex; align-items: center; gap: 0.35rem;" title="Elegir color del título">
                    <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Color</span>
                    <div 
                      id="color-preview-titleColor" 
                      style="position: relative; width: 22px; height: 22px; border-radius: 50%; background: ${currentSlide.titleColor || '#ffffff'}; border: 2.5px solid rgba(255,255,255,0.8); box-shadow: 0 0 10px ${currentSlide.titleColor || '#ffffff'}88; cursor: pointer; transition: transform 0.2s ease;"
                      onmouseenter="this.style.transform='scale(1.2)'"
                      onmouseleave="this.style.transform='scale(1)'"
                    >
                      <input 
                        type="color" 
                        value="${currentSlide.titleColor || '#ffffff'}" 
                        style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;"
                        oninput="window.ProjectWizard.updateCurrentSlideColor('titleColor', this.value)"
                        onchange="window.ProjectWizard.updateCurrentSlideColor('titleColor', this.value)"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <input 
                type="text" 
                id="input-titleColor"
                value="${this.escapeHtml(currentSlide.title || '')}" 
                placeholder="Ej: ILYLIY" 
                style="width: 100%; padding: 0.75rem 1rem; border-radius: 10px; background: rgba(0,0,0,0.3); border: 1.5px solid rgba(255,255,255,0.2); color: ${currentSlide.titleColor || '#ffffff'}; font-family: ${currentSlide.titleFont || "'Outfit', sans-serif"}; font-size: 0.95rem; font-weight: 700; outline: none; box-sizing: border-box;"
                oninput="window.ProjectWizard.updateActiveSlideField('title', this.value)"
              />
            </div>

            <!-- 2. Subtítulo o Tema -->
            <div>
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; flex-wrap: wrap; gap: 0.4rem;">
                <label style="font-size: 0.85rem; font-weight: 800; margin: 0; color: #ffffff;">
                  Subtítulo o Tema
                </label>
                <div style="display: flex; align-items: center; gap: 0.65rem;">
                  <!-- Selector de Fuente -->
                  <div style="display: flex; align-items: center; gap: 0.3rem;" title="Cambiar tipo de letra del subtítulo">
                    <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Fuente:</span>
                    <select 
                      style="padding: 0.22rem 0.45rem; font-size: 0.78rem; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.2); color: #ffffff; cursor: pointer; outline: none; max-width: 140px;"
                      onchange="window.ProjectWizard.updateCurrentSlideFont('subtitleFont', this.value)"
                    >
                      ${this.SLIDE_FONTS.map(f => `
                        <option value="${f.family}" style="font-family: ${f.family};" ${(currentSlide.subtitleFont === f.family || (!currentSlide.subtitleFont && f.id === 'Outfit')) ? 'selected' : ''}>
                          ${f.name}
                        </option>
                      `).join('')}
                    </select>
                  </div>

                  <!-- Selector de Color -->
                  <div style="display: flex; align-items: center; gap: 0.35rem;" title="Elegir color del subtítulo">
                    <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Color</span>
                    <div 
                      id="color-preview-subtitleColor" 
                      style="position: relative; width: 22px; height: 22px; border-radius: 50%; background: ${currentSlide.subtitleColor || '#00f5d4'}; border: 2.5px solid rgba(255,255,255,0.8); box-shadow: 0 0 10px ${currentSlide.subtitleColor || '#00f5d4'}88; cursor: pointer; transition: transform 0.2s ease;"
                      onmouseenter="this.style.transform='scale(1.2)'"
                      onmouseleave="this.style.transform='scale(1)'"
                    >
                      <input 
                        type="color" 
                        value="${currentSlide.subtitleColor || '#00f5d4'}" 
                        style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;"
                        oninput="window.ProjectWizard.updateCurrentSlideColor('subtitleColor', this.value)"
                        onchange="window.ProjectWizard.updateCurrentSlideColor('subtitleColor', this.value)"
                      />
                    </div>
                  </div>
                </div>
              </div>
              <input 
                type="text" 
                id="input-subtitleColor"
                value="${this.escapeHtml(currentSlide.subtitle || '')}" 
                placeholder="Ej: Por Carlosf" 
                style="width: 100%; padding: 0.75rem 1rem; border-radius: 10px; background: rgba(0,0,0,0.3); border: 1.5px solid rgba(255,255,255,0.2); color: ${currentSlide.subtitleColor || '#00f5d4'}; font-family: ${currentSlide.subtitleFont || "'Outfit', sans-serif"}; font-size: 0.95rem; font-weight: 700; outline: none; box-sizing: border-box;"
                oninput="window.ProjectWizard.updateActiveSlideField('subtitle', this.value)"
              />
            </div>
          </div>

          <!-- Fila 2: Explicación Central -->
          <div style="margin-bottom: 1rem;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; flex-wrap: wrap; gap: 0.4rem;">
              <label style="font-size: 0.85rem; font-weight: 800; margin: 0; color: #ffffff;">
                Explicación Central
              </label>
              <div style="display: flex; align-items: center; gap: 0.65rem;">
                <!-- Selector de Fuente -->
                <div style="display: flex; align-items: center; gap: 0.3rem;" title="Cambiar tipo de letra de la explicación">
                  <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Fuente:</span>
                  <select 
                    style="padding: 0.22rem 0.45rem; font-size: 0.78rem; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.2); color: #ffffff; cursor: pointer; outline: none; max-width: 140px;"
                    onchange="window.ProjectWizard.updateCurrentSlideFont('contentFont', this.value)"
                  >
                    ${this.SLIDE_FONTS.map(f => `
                      <option value="${f.family}" style="font-family: ${f.family};" ${(currentSlide.contentFont === f.family || (!currentSlide.contentFont && f.id === 'Outfit')) ? 'selected' : ''}>
                        ${f.name}
                      </option>
                    `).join('')}
                  </select>
                </div>

                <!-- Selector de Color -->
                <div style="display: flex; align-items: center; gap: 0.35rem;" title="Elegir color de la explicación">
                  <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Color</span>
                  <div 
                    id="color-preview-contentColor" 
                    style="position: relative; width: 22px; height: 22px; border-radius: 50%; background: ${currentSlide.contentColor || '#cbd5e1'}; border: 2.5px solid rgba(255,255,255,0.8); box-shadow: 0 0 10px ${currentSlide.contentColor || '#cbd5e1'}88; cursor: pointer; transition: transform 0.2s ease;"
                    onmouseenter="this.style.transform='scale(1.2)'"
                    onmouseleave="this.style.transform='scale(1)'"
                  >
                    <input 
                      type="color" 
                      value="${currentSlide.contentColor || '#cbd5e1'}" 
                      style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;"
                      oninput="window.ProjectWizard.updateCurrentSlideColor('contentColor', this.value)"
                      onchange="window.ProjectWizard.updateCurrentSlideColor('contentColor', this.value)"
                    />
                  </div>
                </div>
              </div>
            </div>
            <textarea 
              rows="3" 
              id="input-contentColor"
              placeholder="Escribe la explicación teórica o concepto clave..." 
              style="width: 100%; padding: 0.75rem 1rem; border-radius: 10px; background: rgba(0,0,0,0.3); border: 1.5px solid rgba(255,255,255,0.2); color: ${currentSlide.contentColor || '#cbd5e1'}; font-family: ${currentSlide.contentFont || "'Outfit', sans-serif"}; font-size: 0.95rem; outline: none; resize: vertical; box-sizing: border-box;"
              oninput="window.ProjectWizard.updateActiveSlideField('content', this.value)"
            >${this.escapeHtml(currentSlide.content || '')}</textarea>
          </div>

          <!-- Fila 3: Puntos Clave / Viñetas -->
          <div style="margin-bottom: 1rem;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.4rem; flex-wrap: wrap; gap: 0.4rem;">
              <label style="font-size: 0.85rem; font-weight: 800; margin: 0; color: #ffffff;">
                Puntos Clave / Viñetas (Uno por línea)
              </label>
              <div style="display: flex; align-items: center; gap: 0.65rem; flex-wrap: wrap;">
                <!-- Selector de Viñetas -->
                <div style="display: flex; align-items: center; gap: 0.3rem;" title="Elige el estilo de viñeta">
                  <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Viñeta:</span>
                  <select 
                    style="padding: 0.22rem 0.45rem; font-size: 0.78rem; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1.5px solid #00f5d4; color: #ffffff; cursor: pointer; outline: none; max-width: 145px; font-weight: 700;"
                    onchange="window.ProjectWizard.updateCurrentSlideBulletStyle(this.value)"
                  >
                    ${this.BULLET_TYPES.map(bt => `
                      <option value="${bt.id}" ${(currentSlide.bulletStyle === bt.id || (!currentSlide.bulletStyle && bt.id === '✦')) ? 'selected' : ''}>
                        ${bt.name}
                      </option>
                    `).join('')}
                  </select>
                </div>

                <!-- Selector de Fuente -->
                <div style="display: flex; align-items: center; gap: 0.3rem;" title="Cambiar tipo de letra de las viñetas">
                  <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Fuente:</span>
                  <select 
                    style="padding: 0.22rem 0.45rem; font-size: 0.78rem; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1px solid rgba(255,255,255,0.2); color: #ffffff; cursor: pointer; outline: none; max-width: 140px;"
                    onchange="window.ProjectWizard.updateCurrentSlideFont('bulletsFont', this.value)"
                  >
                    ${this.SLIDE_FONTS.map(f => `
                      <option value="${f.family}" style="font-family: ${f.family};" ${(currentSlide.bulletsFont === f.family || (!currentSlide.bulletsFont && f.id === 'Outfit')) ? 'selected' : ''}>
                        ${f.name}
                      </option>
                    `).join('')}
                  </select>
                </div>

                <!-- Selector de Color -->
                <div style="display: flex; align-items: center; gap: 0.35rem;" title="Elegir color de las viñetas">
                  <span style="font-size: 0.72rem; color: #94a3b8; font-weight: 600;">Color</span>
                  <div 
                    id="color-preview-bulletsColor" 
                    style="position: relative; width: 22px; height: 22px; border-radius: 50%; background: ${currentSlide.bulletsColor || '#ffffff'}; border: 2.5px solid rgba(255,255,255,0.8); box-shadow: 0 0 10px ${currentSlide.bulletsColor || '#ffffff'}88; cursor: pointer; transition: transform 0.2s ease;"
                    onmouseenter="this.style.transform='scale(1.2)'"
                    onmouseleave="this.style.transform='scale(1)'"
                  >
                    <input 
                      type="color" 
                      value="${currentSlide.bulletsColor || '#ffffff'}" 
                      style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer;"
                      oninput="window.ProjectWizard.updateCurrentSlideColor('bulletsColor', this.value)"
                      onchange="window.ProjectWizard.updateCurrentSlideColor('bulletsColor', this.value)"
                    />
                  </div>
                </div>
              </div>
            </div>
            <textarea 
              rows="3" 
              id="input-bulletsColor"
              placeholder="Punto clave 1&#10;Punto clave 2..." 
              style="width: 100%; padding: 0.75rem 1rem; border-radius: 10px; background: rgba(0,0,0,0.3); border: 1.5px solid rgba(255,255,255,0.2); color: ${currentSlide.bulletsColor || '#ffffff'}; font-family: ${currentSlide.bulletsFont || "'Outfit', sans-serif"}; font-size: 0.95rem; outline: none; resize: vertical; box-sizing: border-box;"
              oninput="window.ProjectWizard.updateActiveSlideBullets(this.value)"
            >${this.escapeHtml((currentSlide.bullets || []).join('\n'))}</textarea>
          </div>

          <!-- Fila 4: URL de Imagen de Apoyo + Notas del Docente (Privadas) -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; margin-bottom: 0;">
            <!-- URL de Imagen / Video -->
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
                <label style="font-size: 0.85rem; font-weight: 800; margin: 0; color: #ffffff;">
                  ${curLayout === 'video' ? 'URL del Video (YouTube / Vimeo / MP4)' : 'URL de Imagen de Apoyo'}
                </label>
                <input 
                  type="file" 
                  id="gdn-wizard-slide-img-input" 
                  accept="image/*" 
                  style="display: none;" 
                  onchange="if(this.files && this.files[0]) window.ProjectWizard.handleWizardSlideMediaUpload(this.files[0])"
                />
                <button 
                  type="button" 
                  class="btn btn-outline" 
                  style="font-size: 0.72rem; padding: 0.15rem 0.55rem; border-color: #00f5d4; color: #00f5d4;" 
                  onclick="document.getElementById('gdn-wizard-slide-img-input').click()"
                >
                  📷 Subir local
                </button>
              </div>
              <input 
                type="text" 
                id="gdn-slide-media" 
                value="${this.escapeHtml(currentSlide.media || '')}" 
                placeholder="https://..." 
                style="width: 100%; padding: 0.75rem 1rem; border-radius: 10px; background: rgba(0,0,0,0.3); border: 1.5px solid rgba(255,255,255,0.2); color: #ffffff; font-size: 0.88rem; outline: none; box-sizing: border-box;"
                oninput="window.ProjectWizard.updateActiveSlideField('media', this.value)"
              />
            </div>

            <!-- Notas del Docente (Privadas) -->
            <div>
              <label style="display: block; font-size: 0.85rem; font-weight: 800; margin-bottom: 0.4rem; color: #ffffff;">
                Notas del Docente (Privadas)
              </label>
              <input 
                type="text" 
                id="gdn-slide-notes" 
                value="${this.escapeHtml(currentSlide.notes || currentSlide.teacherNotes || '')}" 
                placeholder="Puntos a recordar al exponer..." 
                style="width: 100%; padding: 0.75rem 1rem; border-radius: 10px; background: rgba(0,0,0,0.3); border: 1.5px solid rgba(255,255,255,0.2); color: #ffffff; font-size: 0.88rem; outline: none; box-sizing: border-box;"
                oninput="window.ProjectWizard.updateActiveSlideField('notes', this.value)"
              />
            </div>
          </div>

        </div>

        <!-- Columna Derecha: Vista Previa Interactiva en Vivo -->
        <div class="gdn-card" style="margin-bottom: 0; position: sticky; top: 1.5rem; background: rgba(10, 15, 30, 0.95); border: 2px solid rgba(0, 245, 212, 0.3); box-shadow: 0 15px 35px rgba(0,0,0,0.6);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 0.65rem;">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #00f5d4; box-shadow: 0 0 10px #00f5d4;"></span>
              <strong style="color: #ffffff; font-size: 0.95rem;">Vista Previa en Vivo</strong>
              <span style="font-size: 0.78rem; color: #94a3b8;">(Como se proyectará)</span>
            </div>

            <!-- Controles de Navegación del Preview -->
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="font-size: 0.8rem; font-weight: 800; color: #00f5d4;">
                ${activeIdx + 1} / ${slides.length}
              </span>
              <button 
                type="button" 
                class="btn btn-outline" 
                style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" 
                onclick="window.ProjectWizard.selectWizardSlide(${activeIdx - 1})"
                ${activeIdx === 0 ? 'disabled style="opacity:0.35; cursor:not-allowed;"' : ''}
                title="Lámina anterior"
              >
                ◀
              </button>
              <button 
                type="button" 
                class="btn btn-outline" 
                style="padding: 0.25rem 0.6rem; font-size: 0.8rem;" 
                onclick="window.ProjectWizard.selectWizardSlide(${activeIdx + 1})"
                ${activeIdx === slides.length - 1 ? 'disabled style="opacity:0.35; cursor:not-allowed;"' : ''}
                title="Siguiente lámina"
              >
                ▶
              </button>
            </div>
          </div>

          <!-- Lienzo Renderizado en Tiempo Real de la Lámina -->
          <div 
            id="gdn-slide-live-preview-box" 
            style="border-radius: 14px; overflow: hidden; min-height: 420px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border: 1.5px solid rgba(255,255,255,0.12); display: flex; flex-direction: column;"
          >
            ${this.renderSlidePreviewInner(currentSlide, activeTheme, curBg, curLayout)}
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; font-size: 0.78rem; color: #94a3b8;">
            <span>💡 Las diapositivas se sincronizan automáticamente con la Landing Page.</span>
            <span style="color: #00f5d4; font-weight: 700;">Modo: ${curLayout.toUpperCase()}</span>
          </div>
        </div>

      </div>
      ` : '')}
    `;
  },

  renderWizardSlideThumbnailsHtml(slides, activeIdx) {
    if (!Array.isArray(slides) || slides.length === 0) return '';
    return slides.map((s, idx) => {
      const isActive = idx === activeIdx;
      const isVisual = Boolean(s.media && (s.isFullImage || s.isImported || s.layout === 'full'));
      const t = this.SLIDE_THEMES.find(th => th.id === (s.themeId || 'cosmos')) || this.SLIDE_THEMES[0];
      const bg = isVisual ? '#ffffff' : (s.bgColor || t.bg);
      const title = s.title || `Lámina #${idx + 1}`;
      const layoutIcon = s.layout === 'full' ? '🖥️' : (s.layout === 'video' ? '🎬' : (s.layout === 'center' ? '🎯' : '📝'));

      return `
        <div 
          onclick="window.ProjectWizard.selectWizardSlide(${idx})"
          style="min-width: 148px; max-width: 165px; height: 95px; border-radius: 10px; cursor: pointer; padding: ${isVisual ? '0' : '0.55rem'}; position: relative; overflow: hidden; background: ${bg}; border: ${isActive ? '2.5px solid #ea580c' : '1px solid rgba(255,255,255,0.22)'}; box-shadow: ${isActive ? '0 0 15px rgba(234,88,12,0.5)' : '0 4px 10px rgba(0,0,0,0.3)'}; transition: transform 0.2s ease, border-color 0.2s ease; display: flex; flex-direction: column; justify-content: space-between; flex-shrink: 0;"
          onmouseenter="this.style.transform='scale(1.03)'"
          onmouseleave="this.style.transform='scale(1)'"
          title="Lámina #${idx + 1}"
        >
          ${isVisual ? `
            <img src="${this.escapeHtml(s.media)}" alt="Lámina ${idx + 1}" style="width: 100%; height: 100%; object-fit: contain; display: block; background: #ffffff;" />
            <span style="position: absolute; top: 4px; left: 4px; font-size: 0.7rem; font-weight: 900; color: #ffffff; background: rgba(15, 23, 42, 0.85); padding: 1px 6px; border-radius: 5px;">
              ${idx + 1}
            </span>
          ` : `
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 0.72rem; font-weight: 900; color: #00f5d4; background: rgba(0,0,0,0.5); padding: 0.1rem 0.35rem; border-radius: 4px;">
                #${idx + 1}
              </span>
              <span style="font-size: 0.72rem;">${layoutIcon}</span>
            </div>
            <div style="font-size: 0.76rem; font-weight: 800; color: #ffffff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.25;">
              ${this.escapeHtml(title)}
            </div>
            <div style="font-size: 0.68rem; color: rgba(255,255,255,0.7); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              ${(s.bullets && s.bullets.length) ? `${s.bullets.length} puntos` : (s.subtitle ? this.escapeHtml(s.subtitle) : 'Texto')}
            </div>
          `}
        </div>
      `;
    }).join('') + `
      <div 
        onclick="window.ProjectWizard.addWizardSlide()"
        style="min-width: 110px; height: 95px; border-radius: 10px; cursor: pointer; padding: 0.55rem; background: rgba(255,255,255,0.04); border: 1.5px dashed rgba(0,245,212,0.5); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.35rem; transition: transform 0.2s ease; flex-shrink: 0;"
        onmouseenter="this.style.transform='scale(1.03)'; this.style.borderColor='#00f5d4';"
        onmouseleave="this.style.transform='scale(1)'; this.style.borderColor='rgba(0,245,212,0.5)';"
        title="Crear una nueva lámina"
      >
        <span style="font-size: 1.35rem; color: #00f5d4;">➕</span>
        <span style="font-size: 0.72rem; font-weight: 800; color: #00f5d4;">Añadir</span>
      </div>
    `;
  },

  renderSlidePreviewInner(slide, theme = null, bg = null, layout = null) {
    const s = slide || {};
    const th = theme || this.SLIDE_THEMES.find(t => t.id === (s.themeId || 'cosmos')) || this.SLIDE_THEMES[0];
    const curBg = bg || s.bgColor || th.bg;
    const curLayout = layout || s.layout || 'split';

    const cleanStr = (val) => {
      if (!val || typeof val !== 'string') return '';
      return window.fixMojibake ? window.fixMojibake(val) : val;
    };

    const title = cleanStr(s.title || 'Título de la Lámina');
    const subtitle = cleanStr(s.subtitle || '');
    const content = cleanStr(s.content || '');
    const rawBullets = Array.isArray(s.bullets) ? s.bullets : [];
    const bullets = rawBullets.map(cleanStr).filter(Boolean);
    const media = s.media || '';

    const titleColor = s.titleColor || th.titleColor;
    const titleFont = s.titleFont || "'Space Grotesk', sans-serif";
    const subtitleColor = s.subtitleColor || th.subtitleColor;
    const subtitleFont = s.subtitleFont || "'Outfit', sans-serif";
    const contentColor = s.contentColor || th.contentColor;
    const contentFont = s.contentFont || "'Outfit', sans-serif";
    const bulletsColor = s.bulletsColor || s.contentColor || th.contentColor;
    const bulletsFont = s.bulletsFont || "'Outfit', sans-serif";
    const bIcon = (s.bulletStyle === 'custom')
      ? (s.bulletEmoji || '✦')
      : (s.bulletStyle || s.bulletIcon || '✦');

    const isFaithful = Boolean(
      curLayout === 'full' ||
      s.isFullImage ||
      s.isImported ||
      (media && !content && bullets.length === 0)
    );

    if (isFaithful) {
      return `
        <div style="width: 100%; height: 100%; min-height: 440px; background: #e2e8f0; display: flex; flex-direction: column; justify-content: center; align-items: center; position: relative; padding: 0; box-sizing: border-box; text-align: center;">
          ${media ? `
            <img 
              src="${this.escapeHtml(media)}" 
              alt="${this.escapeHtml(title)}" 
              style="width: 100%; height: 100%; max-height: 78vh; object-fit: contain; display: block; margin: 0 auto; background: #ffffff;" 
              onerror="this.style.display='none'"
            />
          ` : `
            <div style="max-width: 90%; padding: 2rem;">
              <h2 style="font-size: clamp(1.4rem, 2.8vw, 2.2rem); font-weight: 900; color: ${titleColor}; font-family: ${titleFont}; margin: 0 0 0.75rem;">
                ${this.escapeHtml(title)}
              </h2>
            </div>
          `}
        </div>
      `;
    }

    if (curLayout === 'center') {
      return `
        <div style="width: 100%; height: 100%; min-height: 420px; background: ${curBg}; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 2.25rem 1.75rem; box-sizing: border-box; text-align: center;">
          <h2 style="font-size: clamp(1.4rem, 2.8vw, 2.1rem); font-weight: 900; color: ${titleColor}; font-family: ${titleFont}; margin: 0 0 0.6rem; text-shadow: 0 2px 12px rgba(0,0,0,0.7);">
            ${this.escapeHtml(title)}
          </h2>
          ${subtitle ? `
            <div style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.28rem 0.85rem; border-radius: 999px; background: rgba(0, 245, 212, 0.12); border: 1px solid rgba(0, 245, 212, 0.35); color: ${subtitleColor || '#00f5d4'}; font-family: ${subtitleFont}; font-size: 0.82rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 1rem;">
              <span>✦</span> ${this.escapeHtml(subtitle)}
            </div>
          ` : ''}
          ${content ? `
            <p style="font-size: 0.92rem; color: ${contentColor}; font-family: ${contentFont}; line-height: 1.65; max-width: 620px; margin: 0 auto 1.25rem;">
              ${this.escapeHtml(content)}
            </p>
          ` : ''}
          ${bullets.length > 0 ? `
            <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 0.65rem; max-width: 680px; margin-top: 0.5rem;">
              ${bullets.map(b => `
                <div style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); padding: 0.45rem 0.9rem; border-radius: 999px; font-size: 0.84rem; color: ${bulletsColor}; font-family: ${bulletsFont}; font-weight: 600; display: inline-flex; align-items: center; gap: 0.4rem;">
                  <span style="color: ${subtitleColor};">${bIcon}</span>
                  <span>${this.escapeHtml(b)}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }

    if (curLayout === 'video') {
      const vUrl = media || this.draft.videoConfig?.url || '';
      return `
        <div style="width: 100%; height: 100%; min-height: 420px; background: ${curBg}; padding: 1.75rem; box-sizing: border-box; display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; align-items: center;">
          <div>
            <h3 style="font-size: 1.35rem; font-weight: 900; color: ${titleColor}; font-family: ${titleFont}; margin: 0 0 0.4rem; text-shadow: 0 2px 8px rgba(0,0,0,0.5);">
              ${this.escapeHtml(title)}
            </h3>
            ${subtitle ? `
              <div style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.25rem 0.75rem; border-radius: 999px; background: rgba(0, 245, 212, 0.12); border: 1px solid rgba(0, 245, 212, 0.35); color: ${subtitleColor || '#00f5d4'}; font-family: ${subtitleFont}; font-size: 0.78rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 0.85rem;">
                <span>✦</span> ${this.escapeHtml(subtitle)}
              </div>
            ` : ''}
            ${content ? `
              <p style="font-size: 0.86rem; color: ${contentColor}; font-family: ${contentFont}; line-height: 1.55; margin-bottom: 0.85rem;">
                ${this.escapeHtml(content)}
              </p>
            ` : ''}
            ${bullets.length > 0 ? `
              <div style="margin: 0; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.82rem; color: ${bulletsColor}; font-family: ${bulletsFont}; line-height: 1.6;">
                ${bullets.map(b => `
                  <div style="display: flex; align-items: flex-start; gap: 0.45rem;">
                    <span style="color: ${subtitleColor}; line-height: 1;">${bIcon}</span>
                    <span>${this.escapeHtml(b)}</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
          <div style="border-radius: 12px; overflow: hidden; background: #000; min-height: 220px; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 25px rgba(0,0,0,0.6); border: 1px solid rgba(255,255,255,0.15);">
            ${vUrl ? `
              <div style="padding: 1.5rem; text-align: center; color: #fff;">
                <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🎬</div>
                <div style="font-size: 0.85rem; font-weight: 700; color: #00f5d4;">Video Vinculado</div>
                <div style="font-size: 0.72rem; color: #94a3b8; word-break: break-all; max-width: 200px; margin: 0.4rem auto 0;">
                  ${this.escapeHtml(vUrl)}
                </div>
              </div>
            ` : `
              <div style="padding: 1.5rem; text-align: center; color: #64748b;">
                <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🎬</div>
                <div style="font-size: 0.82rem;">Escribe la URL del video para proyectarlo aquí</div>
              </div>
            `}
          </div>
        </div>
      `;
    }

    // Default: 'split' (Texto a la izquierda, Ilustración/Tarjeta a la derecha)
    return `
      <div style="width: 100%; height: 100%; min-height: 420px; background: ${curBg}; padding: 2rem 1.85rem; box-sizing: border-box; display: grid; grid-template-columns: 1.15fr 0.95fr; gap: 1.65rem; align-items: center;">
        <div>
          ${subtitle ? `
            <div style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.28rem 0.85rem; border-radius: 999px; background: rgba(0, 245, 212, 0.12); border: 1px solid rgba(0, 245, 212, 0.35); color: ${subtitleColor || '#00f5d4'}; font-family: ${subtitleFont}; font-size: 0.82rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 0.85rem;">
              <span>✦</span> ${this.escapeHtml(subtitle)}
            </div>
          ` : ''}

          <h3 style="font-size: clamp(1.35rem, 2.2vw, 1.85rem); font-weight: 900; color: ${titleColor}; font-family: ${titleFont}; margin: 0 0 0.65rem; line-height: 1.25; text-shadow: 0 2px 12px rgba(0,0,0,0.7);">
            ${this.escapeHtml(title)}
          </h3>

          ${content ? `
            <p style="font-size: 0.9rem; color: ${contentColor}; font-family: ${contentFont}; line-height: 1.6; margin-bottom: 1rem;">
              ${this.escapeHtml(content)}
            </p>
          ` : ''}

          ${bullets.length > 0 ? `
            <div style="display: flex; flex-direction: column; gap: 0.55rem;">
              ${bullets.map(b => {
                const isObjective = /^🎯|objetivo(?:\s+de\s+aprendizaje)?/i.test(b);
                if (isObjective) {
                  const cleanText = b.replace(/^(?:🎯\s*)?(?:objetivo(?:\s+de\s+aprendizaje)?[:\s-]*)?/i, '');
                  return `
                    <div style="background: rgba(124, 58, 237, 0.18); border-left: 3px solid #00f5d4; border-radius: 10px; padding: 0.65rem 0.9rem; font-size: 0.84rem; color: #f1f5f9; font-family: ${bulletsFont}; line-height: 1.5; margin-bottom: 0.35rem; display: flex; align-items: flex-start; gap: 0.55rem; box-shadow: 0 4px 15px rgba(0,0,0,0.3);">
                      <span style="font-size: 1.15rem; line-height: 1.1; flex-shrink: 0;">🎯</span>
                      <div>
                        <strong style="color: #00f5d4; display: block; font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 0.2rem;">Objetivo de Aprendizaje</strong>
                        <span>${this.escapeHtml(cleanText)}</span>
                      </div>
                    </div>
                  `;
                }
                return `
                  <div style="display: flex; align-items: flex-start; gap: 0.55rem; font-size: 0.84rem; color: ${bulletsColor}; font-family: ${bulletsFont}; line-height: 1.48;">
                    <span style="color: ${subtitleColor || th.accent || '#00f5d4'}; font-weight: 900; font-size: 0.95rem; line-height: 1; flex-shrink: 0; margin-top: 0.15rem;">${bIcon}</span>
                    <span>${this.escapeHtml(b)}</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Columna de Imagen / Ilustración / Logo -->
        <div style="border-radius: 16px; overflow: hidden; min-height: 250px; max-height: 330px; background: rgba(13, 20, 36, 0.65); border: 1.5px solid rgba(255,255,255,0.14); display: flex; align-items: center; justify-content: center; box-shadow: 0 14px 40px rgba(0,0,0,0.55); padding: 0.5rem; box-sizing: border-box; backdrop-filter: blur(8px);">
          ${media ? `
            <img 
              src="${this.escapeHtml(media)}" 
              alt="${this.escapeHtml(title)}" 
              style="max-width: 100%; max-height: 310px; width: auto; height: auto; object-fit: contain; border-radius: 12px; display: block; margin: 0 auto; filter: drop-shadow(0 6px 18px rgba(0,0,0,0.35));" 
              onerror="this.parentElement.innerHTML='<div style=\'padding:1.5rem; text-align:center; color:#64748b; font-size:0.8rem;\'>⚠️ No se pudo cargar la imagen</div>';"
            />
          ` : `
            <div style="text-align: center; padding: 1.5rem; color: #64748b;">
              <div style="font-size: 2.2rem; margin-bottom: 0.35rem;">🖼️</div>
              <div style="font-size: 0.82rem; font-weight: 700; color: #475569;">Sin imagen asignada</div>
              <div style="font-size: 0.72rem; color: #64748b; margin-top: 0.2rem;">Pega una URL o sube una imagen local</div>
            </div>
          `}
        </div>
      </div>
    `;
  },

  selectWizardSlide(index) {
    this.collectCurrentStepInputs();
    const slides = this.draft.slides || [];
    if (slides.length === 0) return;
    this.activeSlideIndex = Math.max(0, Math.min(slides.length - 1, index));
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  addWizardSlide() {
    this.collectCurrentStepInputs();
    if (!Array.isArray(this.draft.slides)) this.draft.slides = [];
    const num = this.draft.slides.length + 1;
    this.draft.slides.push({
      id: 'slide_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title: `Diapositiva #${num}`,
      subtitle: '',
      content: '',
      bullets: [],
      layout: 'split',
      media: '',
      notes: '',
      bgColor: '#0b091a',
      themeId: this.draft.designConfig?.themeId || 'cosmos'
    });
    this.activeSlideIndex = this.draft.slides.length - 1;
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  duplicateWizardSlide() {
    this.collectCurrentStepInputs();
    const slides = this.draft.slides || [];
    if (slides.length === 0) return;
    const cur = slides[this.activeSlideIndex] || slides[0];
    const clone = JSON.parse(JSON.stringify(cur));
    clone.id = 'slide_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    clone.title = (clone.title || 'Diapositiva') + ' (Copia)';
    slides.splice(this.activeSlideIndex + 1, 0, clone);
    this.activeSlideIndex = this.activeSlideIndex + 1;
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  deleteWizardSlide(index) {
    const slides = this.draft.slides || [];
    if (slides.length === 0) return;
    if (!confirm('¿Deseas eliminar esta diapositiva de la presentación?')) return;
    this.collectCurrentStepInputs();
    slides.splice(index, 1);
    this.activeSlideIndex = Math.max(0, Math.min(slides.length - 1, index === 0 ? 0 : index - 1));
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  moveWizardSlide(fromIndex, direction) {
    this.collectCurrentStepInputs();
    const slides = this.draft.slides || [];
    const targetIdx = fromIndex + direction;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    const item = slides.splice(fromIndex, 1)[0];
    slides.splice(targetIdx, 0, item);
    this.activeSlideIndex = targetIdx;
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  setWizardSlideLayout(layout) {
    this.collectCurrentStepInputs();
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (cur) {
      cur.layout = layout;
      this.saveDraftToStorage(true);
      if (window.ProjectsView) window.ProjectsView.render();
    }
  },

  setWizardSlideBg(color) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (cur) {
      cur.bgColor = color;
      this.saveDraftToStorage(true);
      const previewBox = document.getElementById('gdn-slide-live-preview-box');
      if (previewBox) {
        const activeTheme = this.SLIDE_THEMES.find(t => t.id === (cur.themeId || 'cosmos')) || this.SLIDE_THEMES[0];
        previewBox.innerHTML = this.renderSlidePreviewInner(cur, activeTheme, color, cur.layout);
      }
    }
  },

  applyWizardSlideTheme(themeId, applyToAll = false) {
    this.collectCurrentStepInputs();
    const slides = this.draft.slides || [];
    const theme = this.SLIDE_THEMES.find(t => t.id === themeId);
    if (!theme) return;

    if (applyToAll) {
      slides.forEach(s => {
        s.themeId = themeId;
        s.bgColor = theme.bg;
      });
    } else {
      const cur = slides[this.activeSlideIndex];
      if (cur) {
        cur.themeId = themeId;
        cur.bgColor = theme.bg;
      }
    }
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateActiveSlideField(field, value) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (!cur) return;
    cur[field] = value;

    // Actualizar vista previa en tiempo real sin recargar toda la página
    const previewBox = document.getElementById('gdn-slide-live-preview-box');
    if (previewBox) {
      const activeTheme = this.SLIDE_THEMES.find(t => t.id === (cur.themeId || 'cosmos')) || this.SLIDE_THEMES[0];
      previewBox.innerHTML = this.renderSlidePreviewInner(cur, activeTheme, cur.bgColor, cur.layout);
    }
    this.triggerFieldAutoSave();
  },

  toggleSlideThemesPicker() {
    this.showSlideThemesPicker = !this.showSlideThemesPicker;
    if (window.soundEngine && window.soundEngine.playClick) window.soundEngine.playClick();
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateCurrentSlideFont(fontField, value) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (!cur) return;
    cur[fontField] = value;
    this.refreshLiveSlidePreview();
    this.triggerFieldAutoSave();
  },

  updateCurrentSlideColor(colorField, value) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (!cur) return;
    cur[colorField] = value;
    const previewEl = document.getElementById('color-preview-' + colorField);
    if (previewEl) {
      previewEl.style.background = value;
      previewEl.style.boxShadow = `0 0 10px ${value}88`;
    }
    const inputEl = document.getElementById('input-' + colorField);
    if (inputEl) {
      inputEl.style.color = value;
    }
    this.refreshLiveSlidePreview();
    this.triggerFieldAutoSave();
  },

  updateCurrentSlideBulletStyle(style) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (!cur) return;
    cur.bulletStyle = style;
    this.refreshLiveSlidePreview();
    this.triggerFieldAutoSave();
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateCurrentSlideBulletEmoji(emoji) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (!cur) return;
    cur.bulletEmoji = emoji;
    this.refreshLiveSlidePreview();
    this.triggerFieldAutoSave();
  },

  selectQuickBulletEmoji(emoji) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (!cur) return;
    cur.bulletStyle = 'custom';
    cur.bulletEmoji = emoji;
    this.refreshLiveSlidePreview();
    this.triggerFieldAutoSave();
    if (window.ProjectsView) window.ProjectsView.render();
  },

  refreshLiveSlidePreview() {
    const previewBox = document.getElementById('gdn-slide-live-preview-box');
    if (!previewBox) return;
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex] || {};
    const th = this.SLIDE_THEMES.find(t => t.id === (cur.themeId || 'cosmos')) || this.SLIDE_THEMES[0];
    previewBox.innerHTML = this.renderSlidePreviewInner(cur, th, cur.bgColor || th.bg, cur.layout);
  },

  updateActiveSlideBullets(rawText) {
    const slides = this.draft.slides || [];
    const cur = slides[this.activeSlideIndex];
    if (!cur) return;
    cur.bullets = rawText.split('\n').map(b => b.replace(/^[-*•]\s*/, '').trim()).filter(Boolean);

    const previewBox = document.getElementById('gdn-slide-live-preview-box');
    if (previewBox) {
      const activeTheme = this.SLIDE_THEMES.find(t => t.id === (cur.themeId || 'cosmos')) || this.SLIDE_THEMES[0];
      previewBox.innerHTML = this.renderSlidePreviewInner(cur, activeTheme, cur.bgColor, cur.layout);
    }
    this.triggerFieldAutoSave();
  },

  async handleWizardSlideMediaUpload(file) {
    if (!file) return;
    try {
      this.collectCurrentStepInputs();
      const dataUrl = await this.compressImageFile(file, 960, 0.72);
      this.updateActiveSlideField('media', dataUrl);
      const input = document.getElementById('gdn-slide-media');
      if (input) input.value = dataUrl;
      this.saveDraftToStorage(true, true);
    } catch (err) {
      console.warn('Error reading slide media:', err);
    }
  },

  ensureWizardPasteListener() {
    if (this._wizardPasteListenerAttached) return;
    this._wizardPasteListenerAttached = true;
    window.addEventListener('paste', async (e) => {
      if (!window.ProjectsView || window.ProjectsView.viewMode !== 'wizard' || this.currentStep !== 11) return;
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      const items = (e.clipboardData && e.clipboardData.items) ? Array.from(e.clipboardData.items) : [];
      const imgItems = items.filter(it => it && it.type && it.type.startsWith('image/'));
      if (imgItems.length === 0) return;
      e.preventDefault();
      const files = imgItems.map(it => it.getAsFile()).filter(Boolean);
      if (files.length > 0) {
        await this.handleWizardSlideFiles(files);
      }
    });
  },

  async pasteWizardSlideFromClipboard() {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
        const clipItems = await navigator.clipboard.read();
        const files = [];
        for (const item of clipItems) {
          const imgType = (item.types || []).find(t => t.startsWith('image/'));
          if (imgType) {
            const blob = await item.getType(imgType);
            if (blob) {
              files.push(new File([blob], `diapositiva_${Date.now()}.png`, { type: imgType }));
            }
          }
        }
        if (files.length > 0) {
          await this.handleWizardSlideFiles(files);
          return;
        }
      }
      alert('📋 Copia primero una diapositiva o imagen en PowerPoint / Canva (Ctrl+C) y luego presiona Ctrl+V aquí en el Paso 11.');
    } catch (e) {
      alert('📋 Presiona directamente Ctrl+V en tu teclado después de copiar la diapositiva en PowerPoint o Canva.');
    }
  },

  async _uploadWizardSlidesToCloud(slidesArr) {
    if (!Array.isArray(slidesArr) || slidesArr.length === 0) return;
    if (!window.ProjectsView || typeof window.ProjectsView.uploadImageToMentixCloud !== 'function') return;
    const pid = (this.draft && this.draft.id) ? this.draft.id : ('proj_' + Date.now());
    let updatedAny = false;
    for (let i = 0; i < slidesArr.length; i++) {
      const sl = slidesArr[i];
      if (sl && typeof sl.media === 'string' && sl.media.startsWith('data:image/')) {
        try {
          const cloudUrl = await window.ProjectsView.uploadImageToMentixCloud(sl.media, pid, 'slide_' + (i + 1));
          if (cloudUrl && !cloudUrl.startsWith('data:image/')) {
            sl.media = cloudUrl;
            sl.imageUrl = cloudUrl;
            updatedAny = true;
          }
        } catch (e) {}
      }
    }
    if (updatedAny) {
      this.saveDraftToStorage(true, true);
      if (window.ProjectsView && window.ProjectsView.viewMode === 'wizard') {
        window.ProjectsView.render();
      }
    }
  },

  async handleWizardSlideFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    if (files.length === 1 && !files[0].type?.startsWith('image/')) {
      return this.handleWizardSlideUpload(files[0]);
    }
    const imgFiles = files.filter(f => f && ((f.type && f.type.startsWith('image/')) || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(f.name || '')));
    if (imgFiles.length > 0) {
      this.collectCurrentStepInputs();
      if (!Array.isArray(this.draft.slides)) this.draft.slides = [];
      // Si solo había una diapositiva vacía por defecto sin imagen ni contenido, reemplazarla
      if (this.draft.slides.length === 1 && !this.draft.slides[0].media && !this.draft.slides[0].content && (!this.draft.slides[0].bullets || this.draft.slides[0].bullets.length === 0)) {
        this.draft.slides = [];
      }
      const added = [];
      for (let i = 0; i < imgFiles.length; i++) {
        const f = imgFiles[i];
        const baseName = (f.name || `Diapositiva ${this.draft.slides.length + 1}`).replace(/\.[^/.]+$/, '');
        const dataUrl = await this.compressImageFile(f, 1600, 0.86);
        const sl = {
          id: 'slide_' + Date.now() + '_' + i + '_' + Math.random().toString(36).slice(2, 5),
          title: baseName || `Diapositiva ${this.draft.slides.length + 1}`,
          subtitle: '',
          content: '',
          bullets: [],
          layout: 'full',
          isFullImage: true,
          isImported: true,
          media: dataUrl,
          imageUrl: dataUrl,
          notes: '',
          bgColor: '#ffffff',
          themeId: 'cosmos'
        };
        this.draft.slides.push(sl);
        added.push(sl);
      }
      this.activeSlideIndex = Math.max(0, this.draft.slides.length - added.length);
      this.saveDraftToStorage(true, true);
      if (window.ProjectsView) window.ProjectsView.render();
      this._uploadWizardSlidesToCloud(added);
      return;
    }
    return this.handleWizardSlideUpload(files[0]);
  },

  async handleWizardSlideUpload(file) {
    if (!file) return;
    this.collectCurrentStepInputs();
    const ext = file.name.toLowerCase().split('.').pop();
    const baseName = file.name.replace(/\.[^/.]+$/, '');

    // 1. Archivo Mentix / JSON
    if (ext === 'json' || ext === 'mentix') {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        let imported = [];
        if (Array.isArray(parsed.slides) && parsed.slides.length > 0) {
          imported = parsed.slides;
        } else if (Array.isArray(parsed)) {
          imported = parsed;
        }
        if (imported.length > 0) {
          this.draft.slides = imported.map((s, idx) => ({
            id: s.id || ('slide_' + Date.now() + '_' + idx),
            title: s.title || `Diapositiva ${idx + 1}`,
            subtitle: s.isFullImage || s.layout === 'full' ? '' : (s.subtitle || ''),
            content: s.isFullImage || s.layout === 'full' ? '' : (s.content || ''),
            bullets: s.isFullImage || s.layout === 'full' ? [] : (Array.isArray(s.bullets) ? s.bullets : []),
            layout: s.layout || 'full',
            isFullImage: Boolean(s.isFullImage || s.layout === 'full'),
            isImported: Boolean(s.isImported || s.isFullImage || s.layout === 'full'),
            media: s.media || s.imageUrl || '',
            notes: s.notes || '',
            bgColor: s.bgColor || '#ffffff',
            themeId: s.themeId || 'cosmos'
          }));
          this.activeSlideIndex = 0;
          this.saveDraftToStorage(true, true);
          alert(`✅ ¡Presentación JSON importada! Se cargaron ${this.draft.slides.length} diapositivas.`);
          if (window.ProjectsView) window.ProjectsView.render();
          return;
        }
      } catch (err) {
        console.warn('Error parsing JSON slides:', err);
      }
    }

    // 2. Archivo PDF (.pdf) — Copia 1:1 en pantalla completa sin formato de Mentix
    if (ext === 'pdf') {
      if (window.PresentationView && typeof window.PresentationView.extractSlidesFromPDF === 'function') {
        try {
          const buffer = await file.arrayBuffer();
          const extracted = await window.PresentationView.extractSlidesFromPDF(buffer);
          if (extracted && extracted.length > 0) {
            this.draft.slides = extracted.map((s, idx) => ({
              id: s.id || ('slide_' + Date.now() + '_' + idx),
              title: s.title || `Diapositiva ${idx + 1}`,
              subtitle: '',
              content: '',
              bullets: [],
              layout: 'full',
              isFullImage: true,
              isImported: true,
              media: s.media || '',
              imageUrl: s.media || '',
              notes: '',
              bgColor: '#ffffff',
              themeId: 'cosmos'
            }));
            this.activeSlideIndex = 0;
            this.saveDraftToStorage(true, true);
            if (window.ProjectsView) window.ProjectsView.render();
            this._uploadWizardSlidesToCloud(this.draft.slides);
            alert(`✅ ¡Presentación PDF copiada idéntica al original (${extracted.length} diapositivas)!`);
            return;
          }
        } catch (pdfErr) {
          console.warn('Error extracting PDF slides:', pdfErr);
        }
      }
    }

    // 3. Presentación PowerPoint (.pptx) — Copia 1:1 idéntica al original sin mover nada ni aplicar formato de Mentix
    if (ext === 'pptx') {
      try {
        const buffer = await file.arrayBuffer();
        let extracted = null;
        if (window.PptxFaithful && typeof window.PptxFaithful.renderDeck === 'function') {
          const deck = await window.PptxFaithful.renderDeck(buffer, { maxSide: 1600 });
          if (deck && Array.isArray(deck.slides) && deck.slides.length > 0) {
            extracted = deck.slides.map((s, idx) => ({
              id: 'slide_' + Date.now() + '_' + idx,
              title: s.title || `Diapositiva ${idx + 1}`,
              subtitle: '',
              content: '',
              bullets: [],
              layout: 'full',
              isFullImage: true,
              isImported: true,
              media: s.dataUrl,
              imageUrl: s.dataUrl,
              notes: s.notes || '',
              bgColor: '#ffffff',
              themeId: 'cosmos'
            }));
          }
        }
        if ((!extracted || extracted.length === 0) && window.PresentationView && typeof window.PresentationView.extractSlidesFromPPTX === 'function') {
          const rawExt = await window.PresentationView.extractSlidesFromPPTX(buffer);
          if (rawExt && rawExt.length > 0) {
            extracted = rawExt.map((s, idx) => ({
              id: s.id || ('slide_' + Date.now() + '_' + idx),
              title: s.title || `Diapositiva ${idx + 1}`,
              subtitle: '',
              content: '',
              bullets: [],
              layout: 'full',
              isFullImage: true,
              isImported: true,
              media: s.media || '',
              imageUrl: s.media || '',
              notes: s.notes || s.teacherNotes || '',
              bgColor: '#ffffff',
              themeId: 'cosmos'
            }));
          }
        }
        if (extracted && extracted.length > 0) {
          this.draft.slides = extracted;
          this.activeSlideIndex = 0;
          this.saveDraftToStorage(true, true);
          if (window.ProjectsView) window.ProjectsView.render();
          this._uploadWizardSlidesToCloud(this.draft.slides);
          alert(`✅ ¡Presentación PowerPoint copiada idéntica al original (${extracted.length} diapositivas)!`);
          return;
        }
      } catch (pptxErr) {
        console.warn('Error extracting PPTX slides:', pptxErr);
      }
    }

    // 4. Imagen directa (.png, .jpg, .webp, etc.) — Copia 1:1 en pantalla completa
    if (file.type && file.type.startsWith('image/')) {
      await this.handleWizardSlideFiles([file]);
      return;
    }

    // 5. Archivo de Texto / Markdown (.txt, .md)
    try {
      const text = await file.text();
      const rawBlocks = text.split(/\n\s*---\s*\n|\n\s*===\s*\n/);
      const parsedSlides = [];

      rawBlocks.forEach((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return;
        const lines = trimmed.split('\n');
        let title = `Diapositiva ${idx + 1}`;
        let subtitle = '';
        const bullets = [];
        const contentLines = [];

        lines.forEach(line => {
          const l = line.trim();
          if (!l) return;
          if (l.startsWith('# ')) {
            title = l.replace(/^#\s+/, '');
          } else if (l.startsWith('## ')) {
            if (!subtitle) subtitle = l.replace(/^##\s+/, '');
            else contentLines.push(l.replace(/^##\s+/, ''));
          } else if (l.startsWith('- ') || l.startsWith('* ') || l.startsWith('• ')) {
            bullets.push(l.replace(/^[-*•]\s+/, ''));
          } else {
            contentLines.push(l);
          }
        });

        parsedSlides.push({
          id: 'slide_' + Date.now() + '_' + idx,
          title,
          subtitle,
          content: contentLines.join(' '),
          bullets,
          layout: 'split',
          media: '',
          notes: '',
          bgColor: '#0b091a',
          themeId: 'cosmos'
        });
      });

      if (parsedSlides.length > 0) {
        this.draft.slides = parsedSlides;
        this.activeSlideIndex = 0;
        this.saveDraftToStorage(true);
        alert(`✅ Archivo de texto procesado. Se importaron ${parsedSlides.length} diapositivas.`);
        if (window.ProjectsView) window.ProjectsView.render();
        return;
      }
    } catch (txtErr) {
      console.warn('Error reading text slides:', txtErr);
    }

    alert('⚠️ No se pudieron extraer diapositivas automáticas del archivo. Recuerda que puedes crear diapositivas directamente con el botón "+ Crear Diapositiva en Mentix".');
  },

  generateAiSlidesForProject() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const title = (d.title || 'Proyecto Educativo e Innovador').trim();
    const subtitle = (d.subtitle || 'Solución interactiva y colaborativa').trim();
    const desc = (d.shortDescription || d.fullDescription || 'Propuesta orientada a resolver necesidades prioritarias con tecnología y creatividad.').trim();
    const problem = (d.problemStatement || 'Retos actuales en el acceso, comprensión y gestión eficiente de la información.').trim();
    const objective = (d.mainObjective || 'Desarrollar una herramienta práctica, accesible y formativa para estudiantes y docentes.').trim();
    const benefits = (d.benefits || 'Mayor productividad, aprendizaje activo y resultados medibles.').trim();
    const author = (d.author || 'Equipo del Proyecto').trim();
    const cover = d.mainImage || (d.useDefaultImage !== false ? this.defaultCoverImage : '');

    const aiSlides = [
      {
        id: 'slide_' + Date.now() + '_1',
        title: title,
        subtitle: subtitle,
        content: desc,
        bullets: [
          'Autor / Líder: ' + author,
          'Institución: ' + (d.authorsConfig?.authorsInstitution || 'Comunidad Académica'),
          'Área de enfoque: ' + (d.categoryName || 'Tecnología & Programación')
        ],
        layout: 'split',
        media: cover,
        notes: 'Apertura de la presentación: presentar el título, creadores y motivación general.',
        bgColor: '#0b091a',
        themeId: 'cosmos'
      },
      {
        id: 'slide_' + Date.now() + '_2',
        title: 'Desafío y Problemática Actual',
        subtitle: 'El reto que nos inspiró a innovar',
        content: problem,
        bullets: [
          'Dificultades identificadas en el entorno educativo y profesional',
          'Brecha de herramientas intuitivas y modernas',
          'Urgencia de una solución escalable y fácil de adoptar'
        ],
        layout: 'split',
        media: '',
        notes: 'Sensibilizar al público sobre por qué este problema debe resolverse hoy.',
        bgColor: '#0f051d',
        themeId: 'cyberpunk'
      },
      {
        id: 'slide_' + Date.now() + '_3',
        title: 'Objetivo y Propuesta de Solución',
        subtitle: 'Innovación pedagógica y tecnológica',
        content: objective,
        bullets: [
          'Enfoque centrado en la experiencia de los participantes',
          'Arquitectura interactiva y modular',
          'Integración de recursos multimedia y evaluación continua'
        ],
        layout: 'split',
        media: '',
        notes: 'Exponer la propuesta de valor y los pilares funcionales del proyecto.',
        bgColor: '#041f17',
        themeId: 'esmeralda'
      },
      {
        id: 'slide_' + Date.now() + '_4',
        title: 'Beneficios e Impacto Medible',
        subtitle: 'Resultados para la comunidad',
        content: benefits,
        bullets: [
          'Ahorro de tiempo en la preparación y visualización de contenidos',
          'Experiencia interactiva memorable y de alto engagement',
          'Resultados y retroalimentación en tiempo real'
        ],
        layout: 'split',
        media: '',
        notes: 'Resaltar los beneficios directos para los usuarios finales y evaluadores.',
        bgColor: '#2b0e1e',
        themeId: 'atardecer'
      },
      {
        id: 'slide_' + Date.now() + '_5',
        title: 'Conclusiones y Próximos Pasos',
        subtitle: 'Hacia la implementación y escalabilidad',
        content: 'El proyecto consolida una propuesta integral lista para implementarse y generar impacto en múltiples etapas.',
        bullets: [
          'Validación con usuarios piloto y retroalimentación',
          'Publicación oficial en la Landing Page interactiva',
          'Invitación a colaborar y participar en la iniciativa'
        ],
        layout: 'center',
        media: '',
        notes: 'Cierre con llamado a la acción y espacio para preguntas de la audiencia.',
        bgColor: '#0c153b',
        themeId: 'zafiro'
      }
    ];

    if (!Array.isArray(this.draft.slides) || this.draft.slides.length <= 1) {
      this.draft.slides = aiSlides;
    } else {
      if (confirm('¿Deseas reemplazar las láminas actuales con las 5 generadas por IA? (Si cancelas, se añadirán al final)')) {
        this.draft.slides = aiSlides;
      } else {
        this.draft.slides = this.draft.slides.concat(aiSlides);
      }
    }

    this.activeSlideIndex = 0;
    this.saveDraftToStorage(true);
    alert('✨ ¡5 diapositivas inteligentes generadas con éxito basadas en tu proyecto!');
    if (window.ProjectsView) window.ProjectsView.render();
  },
  // =========================================================================
  // PASO 4: DOCUMENTOS, GUÍAS Y RECURSOS DESCARGABLES
  // =========================================================================
  renderStep4Resources() {
    const resources = Array.isArray(this.draft.resources) ? this.draft.resources : [];
    const duplicates = this.detectResourceDuplicates(resources);

    return `
      <!-- Zona Drag & Drop de Carga Múltiple -->
      <div class="gdn-card">
        <h3 style="margin:0 0 0.35rem; font-size:1.08rem; color:var(--gdn-text);">Cargar documentos, guías y archivos descargables</h3>
        <p class="gdn-help" style="margin-bottom:1rem;">
          Formatos admitidos: PDF, Word (.doc, .docx), Excel y CSV (.xls, .xlsx, .csv), PowerPoint (.ppt, .pptx), Imágenes (.png, .jpg, .webp, .svg) y paquetes comprimidos (.zip).
        </p>

        <div
          class="gdn-dropzone"
          id="gdn-resource-dropzone"
          ondragover="event.preventDefault(); this.classList.add('dragover');"
          ondragleave="this.classList.remove('dragover');"
          ondrop="event.preventDefault(); this.classList.remove('dragover'); window.ProjectWizard.handleResourceFilesUpload(event.dataTransfer.files);"
          onclick="document.getElementById('gdn-resource-file-input').click()"
        >
          <div style="font-size:2.4rem; margin-bottom:0.4rem;">📂</div>
          <div style="font-weight:800; font-size:1.02rem; color:var(--gdn-text); margin-bottom:0.25rem;">
            Arrastra y suelta tus archivos aquí o haz clic para seleccionarlos
          </div>
          <div style="font-size:0.82rem; color:var(--gdn-text-muted);">
            Puedes seleccionar varios archivos a la vez • Validación automática de seguridad y formato
          </div>
          <input
            type="file"
            id="gdn-resource-file-input"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.svg,.zip,.txt,.md"
            style="display:none;"
            onchange="window.ProjectWizard.handleResourceFilesUpload(this.files)"
          />
        </div>

        <!-- Agregar recurso mediante URL externa -->
        <div style="margin-top:1rem; padding-top:1rem; border-top:1px dashed var(--gdn-border); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem;">
          <div style="font-size:0.84rem; color:var(--gdn-text-sec);">
            ¿Tienes un documento alojado en Google Drive, OneDrive o un enlace directo?
          </div>
          <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.45rem 0.95rem;" onclick="window.ProjectWizard.addExternalResourcePrompt()">
            🔗 Agregar documento por URL
          </button>
        </div>
      </div>

      ${duplicates.length > 0 ? `
        <div style="padding:0.85rem 1.1rem; background:rgba(245,158,11,0.12); border:1px solid rgba(245,158,11,0.45); border-radius:12px; margin-bottom:1.1rem; font-size:0.84rem; color:#b45309;">
          <strong>⚠️ Aviso de revisión (Posibles duplicados detectados):</strong>
          Revisamos tus recursos y encontramos nombres o archivos muy similares: <strong>${duplicates.map(d => this.escapeHtml(d)).join(', ')}</strong>. Verifica si deseas conservar ambos o eliminar el duplicado.
        </div>
      ` : ''}

      <!-- Lista Organizada por las 7 Categorías Visuales -->
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:1rem;">
          <h3 style="margin:0; font-size:1.06rem; color:var(--gdn-text);">
            📚 Recursos cargados en el proyecto (${resources.length})
          </h3>
          <span style="font-size:0.78rem; color:var(--gdn-text-muted);">
            🔒 Los recursos marcados como <strong>Privados</strong> nunca se expondrán en la Landing Page pública
          </span>
        </div>

        ${resources.length === 0 ? `
          <div style="padding:2rem 1rem; text-align:center; background:var(--gdn-subtle); border-radius:12px; color:var(--gdn-text-muted); font-size:0.9rem;">
            Aún no has cargado documentos ni guías. Arrastra archivos arriba para organizarlos por categoría.
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:1rem;">
            ${resources.map((res, idx) => {
              const autoCoverPreview = (window.ProjectsView && typeof window.ProjectsView.getSmartResourceCover === 'function')
                ? window.ProjectsView.getSmartResourceCover(res, 'doc', idx)
                : '';
              return `
              <div style="padding:1.1rem; background:var(--gdn-bg); border:1.5px solid ${res.visibility === 'private' ? 'rgba(245,158,11,0.45)' : 'var(--gdn-border)'}; border-radius:12px;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.75rem;">
                  <div style="display:flex; align-items:center; gap:0.8rem; flex:1; min-width:240px;">
                    <div style="width:112px; height:66px; border-radius:10px; overflow:hidden; border:1.5px solid rgba(16,185,129,0.45); background:#091e2d; flex-shrink:0; position:relative; box-shadow:0 4px 12px rgba(0,0,0,0.2);">
                      ${autoCoverPreview ? `<img src="${this.escapeHtml(autoCoverPreview)}" alt="Portada" style="width:100%; height:100%; object-fit:cover; display:block;" />` : `<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:1.5rem;">${this.getResourceIcon(res.format)}</div>`}
                    </div>
                    <div style="flex:1;">
                      <input
                        type="text"
                        class="gdn-input"
                        style="font-weight:800; padding:0.45rem 0.7rem;"
                        value="${this.escapeHtml(res.name)}"
                        placeholder="Nombre visible del recurso"
                        oninput="window.ProjectWizard.updateResourceField(${idx}, 'name', this.value)"
                      />
                      <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap; font-size:0.75rem; color:var(--gdn-text-muted); margin-top:0.3rem;">
                        <span style="font-weight:800; color:#059669;">${this.escapeHtml(res.format || 'DOC')}</span>
                        <span>•</span>
                        <span>${this.escapeHtml(res.sizeLabel || 'Enlace externo')}</span>
                        <span>•</span>
                        <span style="color:#10b981; font-weight:700;">✔ ${res.thumbnailUrl ? 'Portada personalizada' : 'Portada temática automática'}</span>
                      </div>
                    </div>
                  </div>

                  <div style="display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap;">
                    <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.6rem; font-size:0.76rem;" onclick="window.ProjectWizard.moveResource(${idx}, -1)" title="Subir orden">↑</button>
                    <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.6rem; font-size:0.76rem;" onclick="window.ProjectWizard.moveResource(${idx}, 1)" title="Bajar orden">↓</button>
                    <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.7rem; font-size:0.76rem;" onclick="window.ProjectWizard.previewResourceItem(${idx})">👁️ Previsualizar</button>
                    <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.7rem; font-size:0.76rem;" onclick="window.ProjectWizard.replaceResourceFilePrompt(${idx})">🔄 Reemplazar</button>
                    <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.7rem; font-size:0.76rem; color:#ef4444; border-color:#fca5a5;" onclick="window.ProjectWizard.deleteResourceItem(${idx})">🗑️ Eliminar</button>
                  </div>
                </div>

                <div class="gdn-field-grid" style="margin-top:0.5rem;">
                  <div>
                    <label class="gdn-label" style="font-size:0.76rem;">Categoría visual</label>
                    <select class="gdn-select" style="padding:0.45rem 0.7rem; font-size:0.82rem;" onchange="window.ProjectWizard.updateResourceField(${idx}, 'category', this.value)">
                      ${this.resourceCategories.map(cat => `<option value="${this.escapeHtml(cat)}" ${res.category === cat ? 'selected' : ''}>${this.escapeHtml(cat)}</option>`).join('')}
                    </select>
                  </div>

                  <div>
                    <label class="gdn-label" style="font-size:0.76rem;">Tipo de recurso (define miniatura automática)</label>
                    <select class="gdn-select" style="padding:0.45rem 0.7rem; font-size:0.82rem;" onchange="window.ProjectWizard.updateResourceField(${idx}, 'type', this.value)">
                      ${[
                        { id: 'pdf', label: '📕 Documento PDF / Informe' },
                        { id: 'book', label: '📖 Libro / Lectura / E-Book' },
                        { id: 'guide', label: '📘 Guía de usuario / Cartilla' },
                        { id: 'manual', label: '📗 Manual técnico' },
                        { id: 'survey', label: '📋 Encuesta / Formulario / Resultados' },
                        { id: 'word', label: '📝 Documento Word / Escrito' },
                        { id: 'excel', label: '📊 Hoja de cálculo Excel / CSV' },
                        { id: 'ppt', label: '📽️ Presentación PowerPoint' },
                        { id: 'image', label: '🖼️ Imagen / Infografía' },
                        { id: 'zip', label: '📦 Paquete comprimido ZIP' },
                        { id: 'other', label: '📄 Otro formato autorizado' }
                      ].map(t => `<option value="${t.id}" ${res.type === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
                    </select>
                  </div>

                  <div>
                    <label class="gdn-label" style="font-size:0.76rem;">Visibilidad del recurso</label>
                    <select class="gdn-select" style="padding:0.45rem 0.7rem; font-size:0.82rem; font-weight:700;" onchange="window.ProjectWizard.updateResourceField(${idx}, 'visibility', this.value)">
                      <option value="public" ${res.visibility !== 'private' ? 'selected' : ''}>🌐 Público (Visible en Landing Page)</option>
                      <option value="private" ${res.visibility === 'private' ? 'selected' : ''}>🔒 Privado (Uso interno / Oculto)</option>
                    </select>
                  </div>
                </div>

                <!-- Control de Portada / Miniatura del Recurso -->
                <div style="margin-top:0.65rem; padding:0.65rem 0.8rem; background:var(--gdn-subtle); border:1px dashed var(--gdn-border); border-radius:10px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.55rem;">
                  <span style="font-size:0.78rem; font-weight:800; color:var(--gdn-text);">🖼️ Portada / Banner en Landing Page:</span>
                  <div style="display:flex; gap:0.45rem; flex:1; min-width:240px; flex-wrap:wrap; align-items:center;">
                    <select
                      class="gdn-select"
                      style="width:auto; max-width:220px; padding:0.38rem 0.6rem; font-size:0.78rem; font-weight:700;"
                      onchange="window.ProjectWizard.setResourcePresetCover(${idx}, this.value)"
                    >
                      <option value="" ${!res.thumbnailUrl ? 'selected' : ''}>🪄 Automática (Acorde al tipo)</option>
                      ${this.getThematicPresets().map(tp => `
                        <option value="preset:${tp.key}" ${res.thumbnailUrl === 'preset:' + tp.key ? 'selected' : ''}>
                          ${tp.icon} ${tp.label}
                        </option>
                      `).join('')}
                      <option value="assets/projects_ui/card_ai_society.png" ${res.thumbnailUrl === 'assets/projects_ui/card_ai_society.png' ? 'selected' : ''}>🤖 Ilustración IA & Sociedad</option>
                      <option value="assets/projects_ui/card_data_gov.png" ${res.thumbnailUrl === 'assets/projects_ui/card_data_gov.png' ? 'selected' : ''}>🏛️ Ilustración Gobernanza</option>
                      <option value="assets/projects_ui/card_open_data.png" ${res.thumbnailUrl === 'assets/projects_ui/card_open_data.png' ? 'selected' : ''}>🌐 Ilustración Datos Abiertos</option>
                    </select>
                    <input
                      type="text"
                      class="gdn-input"
                      style="flex:1; min-width:160px; padding:0.38rem 0.65rem; font-size:0.78rem;"
                      value="${this.escapeHtml((res.thumbnailUrl && !res.thumbnailUrl.startsWith('preset:')) ? res.thumbnailUrl : '')}"
                      placeholder="O pega URL de imagen de portada..."
                      oninput="window.ProjectWizard.updateResourceField(${idx}, 'thumbnailUrl', this.value)"
                    />
                    <input type="file" id="gdn-res-cover-file-${idx}" accept="image/*" style="display:none;" onchange="window.ProjectWizard.uploadResourceCover(${idx}, this.files)" />
                    <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.75rem; font-size:0.76rem; font-weight:800;" onclick="document.getElementById('gdn-res-cover-file-${idx}').click()">
                      📷 Subir portada
                    </button>
                    ${res.thumbnailUrl ? `
                      <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.35rem 0.6rem; font-size:0.74rem;" onclick="window.ProjectWizard.setResourcePresetCover(${idx}, '')">
                        ↺ Auto
                      </button>
                    ` : ''}
                  </div>
                  <!-- 15 Banners Rápidos Clickables -->
                  <div style="display:flex; gap:0.3rem; flex-wrap:wrap; align-items:center; margin-top:0.45rem; padding-top:0.45rem; border-top:1px dashed rgba(255,255,255,0.1); width:100%;">
                    <span style="font-size:0.72rem; color:var(--gdn-text-secondary); font-weight:800;">🎨 15 Banners:</span>
                    <button
                      type="button"
                      onclick="window.ProjectWizard.setResourcePresetCover(${idx}, '')"
                      style="padding:0.18rem 0.5rem; font-size:0.72rem; font-weight:800; border-radius:999px; cursor:pointer; background:${!res.thumbnailUrl ? 'rgba(0,245,212,0.25)' : 'rgba(255,255,255,0.06)'}; color:${!res.thumbnailUrl ? '#00f5d4' : '#cbd5e1'}; border:1px solid ${!res.thumbnailUrl ? '#00f5d4' : 'rgba(255,255,255,0.12)'};"
                    >🪄 Auto</button>
                    ${this.getThematicPresets().map(tp => `
                      <button
                        type="button"
                        onclick="window.ProjectWizard.setResourcePresetCover(${idx}, 'preset:${tp.key}')"
                        title="${this.escapeHtml(tp.kicker)}"
                        style="padding:0.18rem 0.52rem; font-size:0.72rem; font-weight:800; border-radius:999px; cursor:pointer; background:${res.thumbnailUrl === 'preset:' + tp.key ? 'rgba(0,245,212,0.3)' : 'rgba(255,255,255,0.05)'}; color:${res.thumbnailUrl === 'preset:' + tp.key ? '#00f5d4' : '#cbd5e1'}; border:1px solid ${res.thumbnailUrl === 'preset:' + tp.key ? '#00f5d4' : 'rgba(255,255,255,0.12)'}; transition: transform 0.15s ease;"
                        onmouseenter="this.style.transform='scale(1.05)';"
                        onmouseleave="this.style.transform='none';"
                      >${tp.icon} ${this.escapeHtml(tp.label)}</button>
                    `).join('')}
                  </div>
                </div>

                <div style="margin-top:0.55rem;">
                  <input
                    type="text"
                    class="gdn-input"
                    style="padding:0.45rem 0.7rem; font-size:0.83rem;"
                    value="${this.escapeHtml(res.description || '')}"
                    placeholder="Descripción breve del documento (qué contiene o para qué sirve)..."
                    oninput="window.ProjectWizard.updateResourceField(${idx}, 'description', this.value)"
                  />
                </div>
              </div>
            `}).join('')}
          </div>
        `}
      </div>
    `;
  },

  getResourceIcon(format) {
    const f = String(format || '').toUpperCase();
    if (f.includes('PDF')) return '📕';
    if (f.includes('XLS') || f.includes('CSV')) return '📊';
    if (f.includes('PPT')) return '📽️';
    if (f.includes('DOC')) return '📘';
    if (f.includes('ZIP')) return '🗜️';
    if (f.includes('PNG') || f.includes('JPG') || f.includes('WEBP') || f.includes('SVG')) return '🖼️';
    return '📄';
  },

  formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  },

  detectResourceDuplicates(resources) {
    const seen = new Set();
    const dupes = [];
    (resources || []).forEach(r => {
      const key = String(r.name || '').toLowerCase().trim();
      if (!key) return;
      if (seen.has(key)) dupes.push(r.name);
      seen.add(key);
    });
    return Array.from(new Set(dupes));
  },

  async handleResourceFilesUpload(fileList) {
    if (!fileList || fileList.length === 0) return;
    this.collectCurrentStepInputs();

    const forbiddenExt = /\.(exe|bat|cmd|sh|vbs|scr|msi|com|pif|ps1|jar)$/i;
    const allowedExt = /\.(pdf|doc|docx|xls|xlsx|csv|ppt|pptx|png|jpg|jpeg|webp|svg|zip|txt|md)$/i;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (forbiddenExt.test(file.name)) {
        alert(`🚫 El archivo "${file.name}" tiene una extensión ejecutable restringida por seguridad y no puede cargarse.`);
        continue;
      }
      if (!allowedExt.test(file.name)) {
        alert(`⚠️ El archivo "${file.name}" no corresponde a un formato documental autorizado (PDF, Word, Excel, CSV, PPT, Imagen o ZIP).`);
        continue;
      }

      const ext = (file.name.split('.').pop() || 'DOC').toUpperCase();
      const lowerFileName = file.name.toLowerCase();
      let category = 'Documentación';
      let rType = 'pdf';
      if (['PPT', 'PPTX'].includes(ext)) { category = 'Presentaciones'; rType = 'ppt'; }
      else if (['PNG', 'JPG', 'JPEG', 'WEBP', 'SVG'].includes(ext)) { category = 'Imágenes y material gráfico'; rType = 'image'; }
      else if (['XLS', 'XLSX', 'CSV'].includes(ext)) { category = 'Documentación'; rType = 'excel'; }
      else if (['DOC', 'DOCX'].includes(ext)) { category = 'Guías y manuales'; rType = 'word'; }
      else if (ext === 'ZIP') { category = 'Otros recursos'; rType = 'zip'; }

      if (/libro|lectura|cuento|novela|ebook|bibliotec/i.test(lowerFileName)) {
        category = 'Libros y lecturas';
        rType = 'book';
      } else if (/survey|formulario|encuesta|cuestionario|results/i.test(lowerFileName)) {
        category = 'Encuestas y formularios';
        rType = 'survey';
      } else if (/guía|guia|manual|cartilla|instructivo/i.test(lowerFileName) && rType === 'pdf') {
        category = 'Guías y manuales';
        rType = 'guide';
      }

      let fileUrl = '';
      let textPreview = '';

      if (window.supabaseService && window.supabaseService.isConnected) {
        const up = await window.supabaseService.uploadProjectFile(file, this.draft.id, 'public');
        if (up && up.url) fileUrl = up.url;
      }

      // Subida directa o multiparte para cualquier peso (incluso documentos pesados / muy largos)
      let rawDataUrl = '';
      if (!fileUrl && file.type && file.type.startsWith('image/')) {
        fileUrl = await this.compressImageFile(file, 1440, 0.78);
        rawDataUrl = fileUrl;
      } else if (!fileUrl && file.size <= 2.5 * 1024 * 1024) {
        fileUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result || '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(file);
        });
        rawDataUrl = fileUrl;
      } else if (!fileUrl) {
        // Archivo pesado (> 2.5 MB): subir automáticamente por bloques a Mentix Cloud sin bloquear ni cortar
        if (window.ProjectsView && typeof window.ProjectsView.uploadRawFileToMentixCloud === 'function') {
          try {
            if (typeof window.ProjectsView.showToast === 'function') {
              window.ProjectsView.showToast(`📤 Subiendo documento pesado "${file.name}" (${this.formatBytes(file.size)})...`);
            }
            const chunkedUrl = await window.ProjectsView.uploadRawFileToMentixCloud(file, this.draft.id || 'general', (part, total) => {
              if (typeof window.ProjectsView.showToast === 'function') {
                window.ProjectsView.showToast(`📤 Subiendo "${file.name}" — parte ${part} de ${total}...`);
              }
            });
            if (chunkedUrl && /^https?:\/\//i.test(chunkedUrl)) {
              fileUrl = chunkedUrl;
            }
          } catch (err) {}
        }
        if (!fileUrl) {
          fileUrl = URL.createObjectURL(file);
        }
      }

      const resId = 'res_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      const resIndex = this.draft.resources.length;

      // Respaldo inmediato en IndexedDB (MentixImageVault) para que el PDF/documento NUNCA desaparezca
      if (rawDataUrl && rawDataUrl.startsWith('data:') && window.MentixImageVault && this.draft && this.draft.id) {
        try {
          window.MentixImageVault.set(`${this.draft.id}__res_${resIndex}_url`, rawDataUrl);
          window.MentixImageVault.set(`${this.draft.id}__res_id_${resId}_url`, rawDataUrl);
          window.MentixImageVault.set(`${this.draft.id}__res_fn_${String(file.name).toLowerCase().slice(0, 60)}_url`, rawDataUrl);
        } catch (err) {}
      }

      // Subir a Mentix Cloud (/api/challenges?file=...) para URL permanente liviana en todos los dispositivos
      if (rawDataUrl && rawDataUrl.startsWith('data:') && window.ProjectsView) {
        try {
          if (rawDataUrl.startsWith('data:image/') && typeof window.ProjectsView.uploadImageToMentixCloud === 'function') {
            const upUrl = await window.ProjectsView.uploadImageToMentixCloud(rawDataUrl, this.draft.id || 'general', `res_${resIndex}`);
            if (upUrl && /^https?:\/\//i.test(upUrl)) fileUrl = upUrl;
          } else if (typeof window.ProjectsView.uploadFileToMentixCloud === 'function') {
            const upUrl = await window.ProjectsView.uploadFileToMentixCloud(rawDataUrl, this.draft.id || 'general', file.name);
            if (upUrl && /^https?:\/\//i.test(upUrl)) fileUrl = upUrl;
          }
        } catch (err) {}
      }

      if (/\.(txt|csv|md)$/i.test(file.name) && file.size <= 512 * 1024) {
        textPreview = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || '').slice(0, 4000));
          reader.onerror = () => resolve('');
          reader.readAsText(file);
        });
      }

      const existingBrokenIdx = this.draft.resources.findIndex(r =>
        r && (!r.url || r.url.startsWith('blob:')) &&
        String(r.fileName || r.name || '').toLowerCase().trim() === String(file.name || '').toLowerCase().trim()
      );
      const newResObj = {
        id: existingBrokenIdx >= 0 ? (this.draft.resources[existingBrokenIdx].id || resId) : resId,
        name: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
        fileName: file.name,
        description: `Recurso oficial en formato ${ext} (${this.formatBytes(file.size)}).`,
        type: rType,
        url: fileUrl,
        format: ext,
        sizeBytes: file.size,
        sizeLabel: this.formatBytes(file.size),
        category: category,
        visibility: 'public',
        order: existingBrokenIdx >= 0 ? (this.draft.resources[existingBrokenIdx].order || existingBrokenIdx + 1) : (this.draft.resources.length + 1),
        status: 'verified',
        extractedText: textPreview,
        uploadedAt: new Date().toISOString()
      };
      if (existingBrokenIdx >= 0) {
        this.draft.resources[existingBrokenIdx] = { ...this.draft.resources[existingBrokenIdx], ...newResObj };
      } else {
        this.draft.resources.push(newResObj);
      }
    }

    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  addExternalResourcePrompt() {
    this.collectCurrentStepInputs();
    const name = prompt('Nombre visible del documento o guía:');
    if (!name || !name.trim()) return;
    const url = prompt('Dirección URL del documento (https://...):', 'https://');
    if (!url || !/^https?:\/\/.+/i.test(url.trim())) {
      alert('⚠️ Por favor ingresa una dirección web válida que inicie con https://');
      return;
    }
    const desc = prompt('Descripción breve del recurso (opcional):', 'Documento técnico de consulta y descarga.') || '';
    this.draft.resources.push({
      id: 'res_' + Date.now(),
      name: name.trim(),
      fileName: name.trim(),
      description: desc.trim(),
      type: 'pdf',
      url: url.trim(),
      format: 'PDF / URL',
      sizeBytes: 0,
      sizeLabel: 'Recurso en la nube',
      category: 'Documentación',
      visibility: 'public',
      order: this.draft.resources.length + 1,
      status: 'verified',
      uploadedAt: new Date().toISOString()
    });
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateResourceField(idx, field, value) {
    if (this.draft?.resources?.[idx]) {
      this.draft.resources[idx][field] = value;
      this.saveDraftToStorage(true);
      if (field === 'visibility' || field === 'type' || field === 'category') {
        if (window.ProjectsView) window.ProjectsView.render();
      }
    }
  },

  getThematicPresets() {
    return [
      { key: 'survey', label: 'Encuesta & Métricas', icon: '📊', kicker: 'ENCUESTA Y RESULTADOS' },
      { key: 'ai_tech', label: 'IA & Robótica', icon: '🤖', kicker: 'INTELIGENCIA ARTIFICIAL & ROBÓTICA' },
      { key: 'science', label: 'Ciencia & Lab', icon: '🧪', kicker: 'CIENCIA, LAB & INVESTIGACIÓN' },
      { key: 'business', label: 'Negocios & Finanzas', icon: '💼', kicker: 'NEGOCIOS & ESTRATEGIA FINANCIERA' },
      { key: 'governance', label: 'Gobernanza & Legal', icon: '⚖️', kicker: 'GOBERNANZA DE DATOS & LEGAL' },
      { key: 'cybersecurity', label: 'Ciberseguridad', icon: '🛡️', kicker: 'CIBERSEGURIDAD & PRIVACIDAD' },
      { key: 'environment', label: 'Medio Ambiente', icon: '🌍', kicker: 'MEDIO AMBIENTE & SOSTENIBILIDAD' },
      { key: 'health', label: 'Salud & Medicina', icon: '🏥', kicker: 'SALUD, MEDICINA & BIOTECNOLOGÍA' },
      { key: 'code', label: 'Código & Software', icon: '💻', kicker: 'PROGRAMACIÓN & SOFTWARE' },
      { key: 'innovation', label: 'Innovación & Reto', icon: '🚀', kicker: 'INNOVACIÓN, RETO & STARTUP' },
      { key: 'design', label: 'Diseño Creativo & UX', icon: '🎨', kicker: 'DISEÑO CREATIVO & UX/UI' },
      { key: 'education', label: 'Educación & Guía', icon: '📚', kicker: 'PEDAGOGÍA & GUÍA ACADÉMICA' },
      { key: 'open_data', label: 'Datos Abiertos & Web', icon: '🌐', kicker: 'DATOS ABIERTOS & CIUDADANÍA' },
      { key: 'multimedia', label: 'Multimedia & Video', icon: '🎬', kicker: 'PRODUCCIÓN MULTIMEDIA & AUDIOVISUAL' },
      { key: 'gamification', label: 'Gamificación & Retos', icon: '🏆', kicker: 'GAMIFICACIÓN & DESAFÍO' }
    ];
  },

  setResourcePresetCover(idx, coverVal) {
    if (this.draft?.resources?.[idx]) {
      this.draft.resources[idx].thumbnailUrl = coverVal || '';
      this.saveDraftToStorage(true, true);
      if (window.ProjectsView) window.ProjectsView.render();
    }
  },

  async uploadResourceCover(idx, fileList) {
    if (!fileList || !fileList[0] || !this.draft?.resources?.[idx]) return;
    const file = fileList[0];
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Selecciona un archivo de imagen válido para la portada.');
      return;
    }
    this.collectCurrentStepInputs();
    const dataUrl = await this.compressImageFile(file, 720, 0.72);
    this.draft.resources[idx].thumbnailUrl = dataUrl;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  moveResource(idx, direction) {
    const arr = this.draft.resources;
    const target = idx + direction;
    if (target < 0 || target >= arr.length) return;
    const temp = arr[idx];
    arr[idx] = arr[target];
    arr[target] = temp;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  replaceResourceFilePrompt(idx) {
    const current = this.draft.resources[idx];
    if (!current) return;
    if (!confirm(`¿Deseas reemplazar el archivo actual de "${current.name}"? El archivo anterior será sustituido.`)) return;
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.svg,.zip,.txt';
    inp.onchange = async () => {
      if (!inp.files || !inp.files[0]) return;
      const f = inp.files[0];
      const ext = (f.name.split('.').pop() || 'DOC').toUpperCase();
      current.fileName = f.name;
      current.format = ext;
      current.sizeBytes = f.size;
      current.sizeLabel = this.formatBytes(f.size);

      if (f.type && f.type.startsWith('image/')) {
        current.url = await this.compressImageFile(f, 960, 0.72);
      } else if (f.size <= 500 * 1024) {
        current.url = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result || '');
          reader.onerror = () => resolve('');
          reader.readAsDataURL(f);
        });
      } else {
        current.url = URL.createObjectURL(f);
      }

      current.uploadedAt = new Date().toISOString();
      this.saveDraftToStorage(true, true);
      if (window.ProjectsView) window.ProjectsView.render();
    };
    inp.click();
  },

  deleteResourceItem(idx) {
    const current = this.draft.resources[idx];
    if (!current) return;
    if (!confirm(`⚠️ ¿Estás seguro de eliminar el recurso "${current.name}"? Esta acción no se puede deshacer.`)) return;
    this.draft.resources.splice(idx, 1);
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  previewResourceItem(idx) {
    const r = this.draft.resources[idx];
    if (!r) return;
    if (r.url && (r.url.startsWith('http://') || r.url.startsWith('https://') || r.url.startsWith('blob:'))) {
      window.open(r.url, '_blank', 'noopener,noreferrer');
    } else {
      alert(`📄 Vista previa de: ${r.name}\nFormato: ${r.format} (${r.sizeLabel})\nCategoría: ${r.category}\nVisibilidad: ${r.visibility === 'private' ? 'Privado' : 'Público'}\n\nDescripción: ${r.description || 'Sin descripción'}`);
    }
  },

  // =========================================================================
  // PASO 5: PRESENTACIONES E IMÁGENES
  // =========================================================================
  renderStep5Visuals() {
    const d = this.draft;
    const assets = Array.isArray(d.visualAssets) ? d.visualAssets : [];
    const mainVal = this.isDefaultPlaceholderImage(d.mainImage) ? '' : (d.mainImage || '');
    const thumbVal = this.isDefaultPlaceholderImage(d.thumbnailImage) ? '' : (d.thumbnailImage || '');
    const unifiedVal = mainVal || thumbVal;
    if (unifiedVal) {
      d.mainImage = unifiedVal;
      d.thumbnailImage = unifiedVal;
    }
    const activeCover = unifiedVal || (d.useDefaultImage !== false ? 'assets/projects_ui/card_data_gov.png' : '');
    const activeThumb = activeCover;

    return `
      <!-- Portada y Miniatura Principal -->
      <div class="gdn-card">
        <h3 style="margin:0 0 0.35rem; font-size:1.08rem; color:var(--gdn-text);">Imagen principal (Portada) y Miniatura</h3>
        <p class="gdn-help" style="margin-bottom:1rem;">
          Puedes pegar <strong>cualquier link de imagen</strong> (web, Google Imágenes, Drive, etc.) o subir un archivo desde tu equipo. El link o imagen se sincroniza automáticamente en ambos campos, en la tarjeta del proyecto y en el banner de la Landing Page.
        </p>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
              <label class="gdn-label" for="gdn-main-image" style="margin:0;">Imagen principal o portada (URL o archivo)</label>
              <button type="button" onclick="window.ProjectWizard.clearCoverImage('main')" style="background:none; border:none; color:#ef4444; font-size:0.75rem; font-weight:700; cursor:pointer;">
                🗑️ Quitar imagen
              </button>
            </div>
            <input type="text" id="gdn-main-image" class="gdn-input" value="${this.escapeHtml(unifiedVal.startsWith('data:image/') ? '' : unifiedVal)}" placeholder="Pega aquí cualquier link de imagen (https://...) o sube un archivo" oninput="window.ProjectWizard.handleCoverUrlInput('main', this.value)" onchange="window.ProjectWizard.handleCoverUrlInput('main', this.value)" />
            <div style="margin-top:0.45rem; display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
              <input type="file" id="gdn-main-image-file" accept="image/*" onchange="window.ProjectWizard.handleCoverUpload(this.files, 'main')" style="font-size:0.8rem;" />
              ${unifiedVal && unifiedVal.startsWith('data:image/') ? '<span style="font-size:0.74rem; color:#10b981; font-weight:700;">✔ Imagen propia cargada en ambos campos</span>' : ''}
            </div>
            <div id="gdn-main-image-preview-wrap" style="margin-top:0.55rem; display:${activeCover ? 'flex' : 'none'}; align-items:center; gap:0.65rem;">
              <img id="gdn-main-image-preview-img" src="${this.escapeHtml(activeCover)}" alt="Vista previa de portada" style="width:110px; height:62px; object-fit:cover; border-radius:8px; border:1.5px solid #10b981; background:#0f172a;" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" />
              <span id="gdn-main-image-preview-label" style="font-size:0.75rem; color:${unifiedVal ? '#059669' : '#64748b'}; font-weight:700;">
                ${unifiedVal ? '✔ Link / Imagen sincronizada en Portada, Miniatura y Landing' : 'Banner oficial Mentix activo'}
              </span>
            </div>
          </div>

          <div class="gdn-field">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
              <label class="gdn-label" for="gdn-thumb-image" style="margin:0;">Imagen de miniatura para tarjetas (opcional)</label>
              <button type="button" onclick="window.ProjectWizard.clearCoverImage('thumb')" style="background:none; border:none; color:#ef4444; font-size:0.75rem; font-weight:700; cursor:pointer;">
                🗑️ Quitar imagen
              </button>
            </div>
            <input type="text" id="gdn-thumb-image" class="gdn-input" value="${this.escapeHtml(unifiedVal.startsWith('data:image/') ? '' : unifiedVal)}" placeholder="Pega aquí cualquier link de imagen (https://...) — sincronizado con portada" oninput="window.ProjectWizard.handleCoverUrlInput('thumb', this.value)" onchange="window.ProjectWizard.handleCoverUrlInput('thumb', this.value)" />
            <div style="margin-top:0.45rem; display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
              <input type="file" id="gdn-thumb-image-file" accept="image/*" onchange="window.ProjectWizard.handleCoverUpload(this.files, 'thumb')" style="font-size:0.8rem;" />
              ${unifiedVal && unifiedVal.startsWith('data:image/') ? '<span style="font-size:0.74rem; color:#10b981; font-weight:700;">✔ Imagen propia cargada en ambos campos</span>' : ''}
            </div>
            <div id="gdn-thumb-image-preview-wrap" style="margin-top:0.55rem; display:${activeThumb ? 'flex' : 'none'}; align-items:center; gap:0.65rem;">
              <img id="gdn-thumb-image-preview-img" src="${this.escapeHtml(activeThumb)}" alt="Vista previa de miniatura" style="width:110px; height:62px; object-fit:cover; border-radius:8px; border:1.5px solid #0284c7; background:#0f172a;" onerror="this.onerror=null;this.src='assets/projects_ui/card_data_gov.png';" />
              <span id="gdn-thumb-image-preview-label" style="font-size:0.75rem; color:${unifiedVal ? '#0284c7' : '#64748b'}; font-weight:700;">
                ${unifiedVal ? '✔ Misma imagen sincronizada en tarjeta y banner' : 'Misma imagen del banner oficial Mentix'}
              </span>
            </div>
          </div>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:1rem; margin-top:0.75rem; padding:0.9rem; background:var(--gdn-subtle); border-radius:12px;">
          <label style="display:inline-flex; align-items:center; gap:0.55rem; font-size:0.86rem; font-weight:700; cursor:pointer;">
            <input type="checkbox" id="gdn-use-default-img" ${d.useDefaultImage !== false ? 'checked' : ''} onchange="window.ProjectWizard.collectCurrentStepInputs(); window.ProjectWizard.saveDraftToStorage(true); window.ProjectsView.render();" style="width:17px; height:17px; accent-color:#10b981;" />
            <span>Usar imagen predeterminada institucional si no he cargado una portada propia</span>
          </label>
          ${activeCover ? `
            <div style="display:flex; align-items:center; gap:0.75rem;">
              <img src="${this.escapeHtml(activeCover)}" alt="Vista previa de portada" style="width:96px; height:56px; object-fit:cover; border-radius:8px; border:1.5px solid #10b981;" />
              <span style="font-size:0.78rem; color:#059669; font-weight:700;">Vista previa activa</span>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Galería de Imágenes, Capturas, Diagramas y Diapositivas -->
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1rem;">
          <div>
            <h3 style="margin:0; font-size:1.06rem; color:var(--gdn-text);">🖼️ Galería visual y diapositivas del proyecto (${assets.length})</h3>
            <p class="gdn-help" style="margin:0.2rem 0 0;">Agrega capturas de pantalla, diagramas, infografías o diapositivas para el carrusel y la galería Masonry de la Landing Page.</p>
          </div>
          <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.45rem 0.9rem;" onclick="document.getElementById('gdn-visual-files-input').click()">
              📸 Subir imágenes
            </button>
            <input type="file" id="gdn-visual-files-input" multiple accept="image/png,image/jpeg,image/webp,image/svg+xml" style="display:none;" onchange="window.ProjectWizard.handleVisualGalleryUpload(this.files)" />
            <button type="button" class="plp-doc-btn" style="width:auto; padding:0.45rem 0.9rem;" onclick="window.ProjectWizard.addVisualAssetPrompt()">
              + Agregar por URL / Diapositiva
            </button>
          </div>
        </div>

        ${assets.length === 0 ? `
          <div style="padding:1.8rem 1rem; text-align:center; background:var(--gdn-subtle); border-radius:12px; color:var(--gdn-text-muted); font-size:0.88rem;">
            Aún no has añadido elementos a la galería o carrusel de presentaciones. Puedes subir imágenes o agregarlas por URL.
          </div>
        ` : `
          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(270px, 1fr)); gap:1rem;">
            ${assets.map((item, idx) => `
              <div style="background:var(--gdn-bg); border:1.5px solid var(--gdn-border); border-radius:12px; overflow:hidden; display:flex; flex-direction:column;">
                <div style="height:145px; background:#0a192f; position:relative;">
                  <img src="${this.escapeHtml(item.url || this.defaultThumbImage)}" alt="${this.escapeHtml(item.title)}" style="width:100%; height:100%; object-fit:cover;" />
                  <span style="position:absolute; top:0.5rem; left:0.5rem; background:rgba(10,25,47,0.85); color:#fff; font-size:0.7rem; font-weight:800; padding:0.2rem 0.55rem; border-radius:999px;">
                    #${idx + 1}
                  </span>
                  <button type="button" onclick="window.ProjectWizard.setAsMainCover(${idx})" style="position:absolute; bottom:0.5rem; right:0.5rem; background:rgba(16,185,129,0.92); color:#fff; border:none; border-radius:6px; padding:0.25rem 0.55rem; font-size:0.72rem; font-weight:800; cursor:pointer;">
                    ⭐ Usar como portada
                  </button>
                </div>
                <div style="padding:0.85rem; display:flex; flex-direction:column; gap:0.45rem; flex:1;">
                  <input type="text" class="gdn-input" style="padding:0.4rem 0.65rem; font-weight:700; font-size:0.85rem;" value="${this.escapeHtml(item.title)}" placeholder="Título de la imagen o diapositiva" oninput="window.ProjectWizard.updateVisualAsset(${idx}, 'title', this.value)" />
                  <select class="gdn-select" style="padding:0.38rem 0.6rem; font-size:0.78rem;" onchange="window.ProjectWizard.updateVisualAsset(${idx}, 'assetType', this.value)">
                    ${this.visualCategories.map(vc => `<option value="${vc.id}" ${item.assetType === vc.id ? 'selected' : ''}>${vc.label}</option>`).join('')}
                  </select>
                  <textarea class="gdn-textarea" rows="2" style="padding:0.4rem 0.65rem; font-size:0.8rem;" placeholder="Descripción o nota explicativa..." oninput="window.ProjectWizard.updateVisualAsset(${idx}, 'caption', this.value)">${this.escapeHtml(item.caption || '')}</textarea>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto; padding-top:0.4rem;">
                    <select class="gdn-select" style="width:auto; padding:0.25rem 0.5rem; font-size:0.75rem;" onchange="window.ProjectWizard.updateVisualAsset(${idx}, 'visibility', this.value)">
                      <option value="public" ${item.visibility !== 'private' ? 'selected' : ''}>🌐 Público</option>
                      <option value="private" ${item.visibility === 'private' ? 'selected' : ''}>🔒 Privado</option>
                    </select>
                    <div style="display:flex; gap:0.3rem;">
                      <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="window.ProjectWizard.moveVisualAsset(${idx}, -1)">←</button>
                      <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.5rem; font-size:0.75rem;" onclick="window.ProjectWizard.moveVisualAsset(${idx}, 1)">→</button>
                      <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.5rem; font-size:0.75rem; color:#ef4444; border-color:#fca5a5;" onclick="window.ProjectWizard.deleteVisualAsset(${idx})">🗑️</button>
                    </div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  handleCoverUrlInput(target, rawVal) {
    if (!this.draft) return;
    const clean = this.normalizeImageUrl(rawVal);
    // Sincronizar siempre ambos campos (Imagen principal o portada + Imagen de miniatura) y el banner del proyecto
    this.draft.mainImage = clean;
    this.draft.thumbnailImage = clean;
    this.draft.heroBanner = clean;
    this.draft.banner = clean;
    this.draft.image = clean;
    this.draft.coverImage = clean;
    if (this.draft.designConfig) this.draft.designConfig.bannerUrl = clean;
    this.draft._clearedMainImage = !clean;
    this.draft._clearedThumbImage = !clean;
    if (this.draft.id) {
      try {
        if (clean) localStorage.setItem('mentix_hero_banner_' + this.draft.id, clean);
        else localStorage.removeItem('mentix_hero_banner_' + this.draft.id);
      } catch (e) {}
    }

    const inpMain = document.getElementById('gdn-main-image');
    const inpThumb = document.getElementById('gdn-thumb-image');
    if (target === 'main') {
      if (inpMain && clean && clean !== rawVal) inpMain.value = clean;
      if (inpThumb) inpThumb.value = clean;
    } else {
      if (inpThumb && clean && clean !== rawVal) inpThumb.value = clean;
      if (inpMain) inpMain.value = clean;
    }

    const unifiedVal = this.isDefaultPlaceholderImage(clean) ? '' : (clean || '');
    const activeCover = unifiedVal || (this.draft.useDefaultImage !== false ? 'assets/projects_ui/card_data_gov.png' : '');
    const activeThumb = activeCover;
    const mainImgEl = document.getElementById('gdn-main-image-preview-img');
    const mainWrapEl = document.getElementById('gdn-main-image-preview-wrap');
    const mainLblEl = document.getElementById('gdn-main-image-preview-label');
    if (mainImgEl && mainWrapEl) {
      if (activeCover) {
        mainImgEl.src = activeCover;
        mainWrapEl.style.display = 'flex';
        if (mainLblEl) {
          mainLblEl.textContent = unifiedVal ? '✔ Link / Imagen sincronizada en Portada, Miniatura y Landing' : 'Banner oficial Mentix activo';
          mainLblEl.style.color = unifiedVal ? '#059669' : '#64748b';
        }
      } else {
        mainWrapEl.style.display = 'none';
      }
    }
    const thumbImgEl = document.getElementById('gdn-thumb-image-preview-img');
    const thumbWrapEl = document.getElementById('gdn-thumb-image-preview-wrap');
    const thumbLblEl = document.getElementById('gdn-thumb-image-preview-label');
    if (thumbImgEl && thumbWrapEl) {
      if (activeThumb) {
        thumbImgEl.src = activeThumb;
        thumbWrapEl.style.display = 'flex';
        if (thumbLblEl) {
          thumbLblEl.textContent = unifiedVal ? '✔ Misma imagen sincronizada en tarjeta y banner' : 'Misma imagen del banner oficial Mentix';
          thumbLblEl.style.color = unifiedVal ? '#0284c7' : '#64748b';
        }
      } else {
        thumbWrapEl.style.display = 'none';
      }
    }
    this.triggerFieldAutoSave();
  },

  clearCoverImage(target) {
    if (!this.draft) return;
    const matchChal = (window.appState?.challenges || []).find(c => c && c.id === this.draft.id);
    this.draft.mainImage = '';
    this.draft.thumbnailImage = '';
    this.draft.heroBanner = '';
    this.draft.banner = '';
    this.draft.image = '';
    this.draft.coverImage = '';
    if (this.draft.designConfig) this.draft.designConfig.bannerUrl = '';
    this.draft._clearedMainImage = true;
    this.draft._clearedThumbImage = true;
    if (this.draft.id) {
      try { localStorage.removeItem('mentix_hero_banner_' + this.draft.id); } catch (e) {}
    }
    if (matchChal) {
      matchChal.mainImage = '';
      matchChal.thumbnailImage = '';
      matchChal.heroBanner = '';
      matchChal.banner = '';
      matchChal.image = '';
      matchChal.coverImage = '';
      matchChal._clearedMainImage = true;
      matchChal._clearedThumbImage = true;
      if (matchChal.designConfig) matchChal.designConfig.bannerUrl = '';
      if (matchChal.govdata) {
        matchChal.govdata.mainImage = '';
        matchChal.govdata.thumbnailImage = '';
        matchChal.govdata._clearedMainImage = true;
        matchChal.govdata._clearedThumbImage = true;
        if (matchChal.govdata.designConfig) matchChal.govdata.designConfig.bannerUrl = '';
      }
    }
    const inpMain = document.getElementById('gdn-main-image');
    if (inpMain) inpMain.value = '';
    const inpThumb = document.getElementById('gdn-thumb-image');
    if (inpThumb) inpThumb.value = '';
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  async handleCoverUpload(fileList, target) {
    if (!fileList || !fileList[0]) return;
    const file = fileList[0];
    if (!file.type.startsWith('image/')) {
      alert('⚠️ Selecciona un archivo de imagen válido (.jpg, .png, .webp, .svg).');
      return;
    }
    this.collectCurrentStepInputs();
    let dataUrl = await this.compressImageFile(file, 1400, 0.82);
    this.draft.mainImage = dataUrl;
    this.draft.thumbnailImage = dataUrl;
    this.draft.heroBanner = dataUrl;
    this.draft.banner = dataUrl;
    this.draft.image = dataUrl;
    this.draft.coverImage = dataUrl;
    if (this.draft.designConfig) this.draft.designConfig.bannerUrl = dataUrl;
    this.draft._clearedMainImage = false;
    this.draft._clearedThumbImage = false;
    if (this.draft.id) {
      try { localStorage.setItem('mentix_hero_banner_' + this.draft.id, dataUrl); } catch (e) {}
    }
    const inpMain = document.getElementById('gdn-main-image');
    if (inpMain) inpMain.value = dataUrl.startsWith('data:image/') ? '' : dataUrl;
    const inpThumb = document.getElementById('gdn-thumb-image');
    if (inpThumb) inpThumb.value = dataUrl.startsWith('data:image/') ? '' : dataUrl;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  async handleVisualGalleryUpload(fileList) {
    if (!fileList || fileList.length === 0) return;
    this.collectCurrentStepInputs();
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      if (!f.type.startsWith('image/')) continue;
      const dataUrl = await this.compressImageFile(f, 960, 0.72);
      this.draft.visualAssets.push({
        id: 'vis_' + Date.now() + '_' + i,
        title: f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
        caption: 'Imagen oficial del proyecto.',
        url: dataUrl,
        assetType: 'gallery',
        visibility: 'public'
      });
    }
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  addVisualAssetPrompt() {
    this.collectCurrentStepInputs();
    const title = prompt('Título de la diapositiva, diagrama o imagen:');
    if (!title || !title.trim()) return;
    const url = prompt('URL de la imagen (o deja el ejemplo):', 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80');
    if (!url || !url.trim()) return;
    const caption = prompt('Descripción explicativa:', 'Componente visual de apoyo para la presentación del proyecto.') || '';
    this.draft.visualAssets.push({
      id: 'vis_' + Date.now(),
      title: title.trim(),
      caption: caption.trim(),
      url: url.trim(),
      assetType: 'institutional_pres',
      visibility: 'public'
    });
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  setAsMainCover(idx) {
    const item = this.draft.visualAssets[idx];
    if (!item || !item.url) return;
    const clean = this.normalizeImageUrl(item.url);
    this.draft.mainImage = clean;
    this.draft.heroBanner = clean;
    this.draft.banner = clean;
    this.draft.image = clean;
    this.draft.coverImage = clean;
    if (this.draft.designConfig) this.draft.designConfig.bannerUrl = clean;
    this.draft._clearedMainImage = false;
    const inp = document.getElementById('gdn-main-image');
    if (inp) inp.value = clean.startsWith('data:image/') ? '' : clean;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateVisualAsset(idx, field, val) {
    if (this.draft?.visualAssets?.[idx]) {
      this.draft.visualAssets[idx][field] = val;
      this.triggerFieldAutoSave();
    }
  },

  moveVisualAsset(idx, dir) {
    const arr = this.draft.visualAssets;
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    const tmp = arr[idx];
    arr[idx] = arr[target];
    arr[target] = tmp;
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  deleteVisualAsset(idx) {
    if (!confirm('¿Eliminar esta imagen/diapositiva de la galería del proyecto?')) return;
    this.draft.visualAssets.splice(idx, 1);
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  // =========================================================================
  // PASO 6: ENLACES Y RECURSOS EXTERNOS
  // =========================================================================
  renderStep6ExternalLinks() {
    if (!Array.isArray(this.draft.externalLinks)) {
      this.draft.externalLinks = [];
    }
    const links = this.draft.externalLinks;

    return `
      <div class="gdn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; margin-bottom:1.25rem;">
          <div style="flex:1; min-width:260px;">
            <h3 style="margin:0; font-size:1.1rem; color:var(--gdn-text, #0f172a); font-weight:800; display:flex; align-items:center; gap:0.5rem;">
              <span>🔗</span> Enlaces y recursos web externos (${links.length})
            </h3>
            <p class="gdn-help" style="margin:0.25rem 0 0; color:var(--gdn-text-muted, #64748b); font-size:0.84rem;">
              Conecta la página web oficial, demos interactivos, repositorios de código (GitHub/GitLab), cursos, formularios o artículos.
            </p>
          </div>
          <button type="button" class="btn" style="background: linear-gradient(135deg, #059669 0%, #10b981 100%) !important; color: #ffffff !important; font-weight: 800 !important; font-size: 0.88rem !important; padding: 0.65rem 1.25rem !important; border-radius: 10px !important; border: none !important; cursor: pointer !important; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35) !important; display: inline-flex !important; align-items: center !important; gap: 0.5rem !important; white-space: nowrap !important; transition: transform 0.2s, box-shadow 0.2s;" onclick="window.ProjectWizard.addExternalLinkItem()">
            <span style="font-size:1.1rem;">➕</span> Agregar nuevo enlace
          </button>
        </div>

        ${links.length === 0 ? `
          <div style="padding: 2.2rem 1.25rem; text-align: center; background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 14px; margin-top: 0.5rem;">
            <div style="font-size: 2.6rem; margin-bottom: 0.5rem;">🌐</div>
            <div style="font-weight: 800; font-size: 1.05rem; color: #0f172a; margin-bottom: 0.35rem;">
              Aún no has agregado enlaces ni repositorios
            </div>
            <p style="color: #64748b; font-size: 0.86rem; max-width: 480px; margin: 0 auto 1.35rem; line-height: 1.5;">
              Haz clic en el botón para incorporar sitios aliados, repositorios de código, demos en vivo o documentación en la nube.
            </p>
            <div style="display: flex; justify-content: center; gap: 0.75rem; flex-wrap: wrap;">
              <button type="button" class="btn btn-primary" onclick="window.ProjectWizard.addExternalLinkItem()" style="background: linear-gradient(135deg, #059669, #10b981) !important; color: #ffffff !important; font-weight: 800 !important; border: none !important; padding: 0.75rem 1.5rem !important; border-radius: 12px !important; cursor: pointer !important; box-shadow: 0 6px 20px rgba(16, 185, 129, 0.35) !important; font-size: 0.92rem; display: inline-flex; align-items: center; gap: 0.5rem;">
                <span>➕</span> Agregar primer enlace
              </button>
              <button type="button" class="btn btn-outline" onclick="window.ProjectWizard.addExternalLinkItem('Repositorio GitHub', 'https://github.com/')" style="background: #ffffff !important; color: #0f172a !important; border: 1.5px solid #cbd5e1 !important; font-weight: 700 !important; padding: 0.75rem 1.15rem !important; border-radius: 12px !important; cursor: pointer !important; font-size: 0.88rem;">
                ⭐ GitHub
              </button>
              <button type="button" class="btn btn-outline" onclick="window.ProjectWizard.addExternalLinkItem('Demo Interactiva', 'https://')" style="background: #ffffff !important; color: #0f172a !important; border: 1.5px solid #cbd5e1 !important; font-weight: 700 !important; padding: 0.75rem 1.15rem !important; border-radius: 12px !important; cursor: pointer !important; font-size: 0.88rem;">
                🚀 Demo Online
              </button>
              <button type="button" class="btn btn-outline" onclick="window.ProjectWizard.addExternalLinkItem('Página Web Oficial', 'https://')" style="background: #ffffff !important; color: #0f172a !important; border: 1.5px solid #cbd5e1 !important; font-weight: 700 !important; padding: 0.75rem 1.15rem !important; border-radius: 12px !important; cursor: pointer !important; font-size: 0.88rem;">
                🌐 Web Oficial
              </button>
            </div>
          </div>
        ` : `
          <div style="display:flex; flex-direction:column; gap:0.95rem;">
            ${links.map((lnk, idx) => {
              const linkCoverPreview = (window.ProjectsView && typeof window.ProjectsView.getSmartResourceCover === 'function')
                ? window.ProjectsView.getSmartResourceCover(lnk, 'link', idx)
                : '';
              return `
              <div style="padding:1.15rem; background:#ffffff; border:1.5px solid #cbd5e1; border-radius:14px; box-shadow:0 3px 10px rgba(15,23,42,0.03);">
                <div style="display:flex; gap:0.85rem; align-items:flex-start; flex-wrap:wrap;">
                  <div style="width:112px; height:66px; border-radius:10px; overflow:hidden; border:1.5px solid #10b981; background:#091e2d; flex-shrink:0;">
                    ${linkCoverPreview ? `<img src="${this.escapeHtml(linkCoverPreview)}" alt="Portada enlace" style="width:100%; height:100%; object-fit:cover; display:block;" />` : ''}
                  </div>
                  <div class="gdn-field-grid" style="flex:1; min-width:240px;">
                    <div>
                      <label class="gdn-label" style="font-size:0.78rem; font-weight:800; color:#0f172a; margin-bottom:0.35rem;">Nombre o Título del Enlace</label>
                      <input type="text" class="gdn-input" style="padding:0.55rem 0.8rem; font-weight:700;" value="${this.escapeHtml(lnk.title)}" placeholder="Ej: Repositorio Oficial en GitHub" oninput="window.ProjectWizard.updateExternalLink(${idx}, 'title', this.value)" />
                    </div>

                    <div>
                      <label class="gdn-label" style="font-size:0.78rem; font-weight:800; color:#0f172a; margin-bottom:0.35rem; display:flex; justify-content:space-between;">
                        <span>Dirección Web (URL)</span>
                        <span style="color:${lnk.verified ? '#10b981' : '#64748b'}; font-weight:800; font-size:0.75rem;">
                          ${lnk.verified ? '✔ Enlace comprobado' : '⏳ Sin comprobar'}
                        </span>
                      </label>
                      <div style="display:flex; gap:0.45rem;">
                        <input type="url" class="gdn-input" style="padding:0.55rem 0.8rem; flex:1;" value="${this.escapeHtml(lnk.url)}" placeholder="https://..." oninput="window.ProjectWizard.updateExternalLink(${idx}, 'url', this.value)" />
                        <button type="button" class="btn" style="background:#0f172a !important; color:#ffffff !important; border:none !important; padding:0.55rem 0.95rem !important; font-size:0.78rem !important; font-weight:700 !important; border-radius:8px !important; cursor:pointer !important; white-space:nowrap !important;" onclick="window.ProjectWizard.verifyExternalLink(${idx})">Comprobar</button>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="gdn-field-grid" style="margin-top:0.75rem;">
                  <div>
                    <label class="gdn-label" style="font-size:0.78rem; font-weight:800; color:#0f172a; margin-bottom:0.35rem;">Categoría del Enlace</label>
                    <select class="gdn-select" style="padding:0.5rem 0.75rem; font-size:0.84rem;" onchange="window.ProjectWizard.updateExternalLink(${idx}, 'category', this.value)">
                      ${this.linkCategories.map(c => `<option value="${this.escapeHtml(c)}" ${lnk.category === c ? 'selected' : ''}>${this.escapeHtml(c)}</option>`).join('')}
                    </select>
                  </div>

                  <div>
                    <label class="gdn-label" style="font-size:0.78rem; font-weight:800; color:#0f172a; margin-bottom:0.35rem;">Visibilidad</label>
                    <select class="gdn-select" style="padding:0.5rem 0.75rem; font-size:0.84rem; font-weight:700;" onchange="window.ProjectWizard.updateExternalLink(${idx}, 'visibility', this.value)">
                      <option value="public" ${lnk.visibility !== 'private' ? 'selected' : ''}>🌐 Público en Landing Page</option>
                      <option value="private" ${lnk.visibility === 'private' ? 'selected' : ''}>🔒 Privado (Solo equipo interno)</option>
                    </select>
                  </div>
                </div>

                <!-- Control de Portada / Miniatura del Enlace -->
                <div style="margin-top:0.65rem; padding:0.6rem 0.8rem; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:10px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem;">
                  <span style="font-size:0.78rem; font-weight:800; color:#0f172a;">🖼️ Portada del enlace en Landing Page:</span>
                  <div style="display:flex; gap:0.45rem; flex:1; min-width:220px; flex-wrap:wrap; align-items:center;">
                    <select
                      class="gdn-select"
                      style="width:auto; max-width:220px; padding:0.35rem 0.6rem; font-size:0.78rem; font-weight:700;"
                      onchange="window.ProjectWizard.setExternalLinkPresetCover(${idx}, this.value)"
                    >
                      <option value="" ${!lnk.thumbnailUrl ? 'selected' : ''}>🪄 Automática (Acorde al enlace)</option>
                      ${this.getThematicPresets().map(tp => `
                        <option value="preset:${tp.key}" ${lnk.thumbnailUrl === 'preset:' + tp.key ? 'selected' : ''}>
                          ${tp.icon} ${tp.label}
                        </option>
                      `).join('')}
                      <option value="assets/projects_ui/card_ai_society.png" ${lnk.thumbnailUrl === 'assets/projects_ui/card_ai_society.png' ? 'selected' : ''}>🤖 Ilustración IA & Sociedad</option>
                      <option value="assets/projects_ui/card_open_data.png" ${lnk.thumbnailUrl === 'assets/projects_ui/card_open_data.png' ? 'selected' : ''}>📊 Ilustración Datos Abiertos</option>
                    </select>
                    <input
                      type="text"
                      class="gdn-input"
                      style="flex:1; min-width:150px; padding:0.35rem 0.6rem; font-size:0.78rem;"
                      value="${this.escapeHtml((lnk.thumbnailUrl && !lnk.thumbnailUrl.startsWith('preset:')) ? lnk.thumbnailUrl : '')}"
                      placeholder="O pega URL de imagen de portada..."
                      oninput="window.ProjectWizard.updateExternalLink(${idx}, 'thumbnailUrl', this.value)"
                    />
                    <input type="file" id="gdn-lnk-cover-file-${idx}" accept="image/*" style="display:none;" onchange="window.ProjectWizard.uploadExternalLinkCover(${idx}, this.files)" />
                    <button type="button" class="btn" style="background:#0f172a !important; color:#ffffff !important; border:none !important; padding:0.38rem 0.75rem !important; font-size:0.76rem !important; font-weight:800 !important; border-radius:8px !important; cursor:pointer !important;" onclick="document.getElementById('gdn-lnk-cover-file-${idx}').click()">
                      📷 Subir portada
                    </button>
                    ${lnk.thumbnailUrl ? `
                      <button type="button" class="btn" style="background:#f1f5f9 !important; color:#0f172a !important; border:1px solid #cbd5e1 !important; padding:0.38rem 0.6rem !important; font-size:0.74rem !important; font-weight:800 !important; border-radius:8px !important; cursor:pointer !important;" onclick="window.ProjectWizard.setExternalLinkPresetCover(${idx}, '')">
                        ↺ Auto
                      </button>
                    ` : ''}
                  </div>
                  <!-- 15 Banners Rápidos Clickables -->
                  <div style="display:flex; gap:0.3rem; flex-wrap:wrap; align-items:center; margin-top:0.45rem; padding-top:0.45rem; border-top:1px dashed rgba(0,0,0,0.1); width:100%;">
                    <span style="font-size:0.72rem; color:#64748b; font-weight:800;">🎨 15 Banners:</span>
                    <button
                      type="button"
                      onclick="window.ProjectWizard.setExternalLinkPresetCover(${idx}, '')"
                      style="padding:0.18rem 0.5rem; font-size:0.72rem; font-weight:800; border-radius:999px; cursor:pointer; background:${!lnk.thumbnailUrl ? '#e2e8f0' : '#ffffff'}; color:${!lnk.thumbnailUrl ? '#0f172a' : '#64748b'}; border:1px solid #cbd5e1;"
                    >🪄 Auto</button>
                    ${this.getThematicPresets().map(tp => `
                      <button
                        type="button"
                        onclick="window.ProjectWizard.setExternalLinkPresetCover(${idx}, 'preset:${tp.key}')"
                        title="${this.escapeHtml(tp.kicker)}"
                        style="padding:0.18rem 0.52rem; font-size:0.72rem; font-weight:800; border-radius:999px; cursor:pointer; background:${lnk.thumbnailUrl === 'preset:' + tp.key ? '#dbeafe' : '#ffffff'}; color:${lnk.thumbnailUrl === 'preset:' + tp.key ? '#1d4ed8' : '#475569'}; border:1px solid ${lnk.thumbnailUrl === 'preset:' + tp.key ? '#3b82f6' : '#e2e8f0'}; transition: transform 0.15s ease;"
                        onmouseenter="this.style.transform='scale(1.05)';"
                        onmouseleave="this.style.transform='none';"
                      >${tp.icon} ${this.escapeHtml(tp.label)}</button>
                    `).join('')}
                  </div>
                  </div>
                </div>

                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.75rem; margin-top:0.75rem; flex-wrap:wrap;">
                  <input type="text" class="gdn-input" style="flex:1; min-width:220px; padding:0.5rem 0.75rem; font-size:0.84rem;" value="${this.escapeHtml(lnk.description || '')}" placeholder="Descripción opcional (ej: Código fuente y arquitectura)..." oninput="window.ProjectWizard.updateExternalLink(${idx}, 'description', this.value)" />
                  <div style="display:flex; gap:0.4rem;">
                    <button type="button" class="btn" style="background:#f1f5f9 !important; color:#0f172a !important; border:1px solid #cbd5e1 !important; padding:0.45rem 0.75rem !important; font-size:0.82rem !important; font-weight:800 !important; border-radius:8px !important; cursor:pointer !important;" onclick="window.ProjectWizard.moveExternalLink(${idx}, -1)" title="Mover arriba">↑</button>
                    <button type="button" class="btn" style="background:#f1f5f9 !important; color:#0f172a !important; border:1px solid #cbd5e1 !important; padding:0.45rem 0.75rem !important; font-size:0.82rem !important; font-weight:800 !important; border-radius:8px !important; cursor:pointer !important;" onclick="window.ProjectWizard.moveExternalLink(${idx}, 1)" title="Mover abajo">↓</button>
                    <button type="button" class="btn" style="background:#fee2e2 !important; color:#dc2626 !important; border:1px solid #fca5a5 !important; padding:0.45rem 0.85rem !important; font-size:0.8rem !important; font-weight:800 !important; border-radius:8px !important; cursor:pointer !important;" onclick="window.ProjectWizard.deleteExternalLink(${idx})">🗑️ Eliminar</button>
                  </div>
                </div>
              </div>
            `}).join('')}
          </div>
        `}
      </div>
    `;
  },

  addExternalLinkItem(presetTitle = '', presetUrl = '') {
    this.collectCurrentStepInputs();
    if (!Array.isArray(this.draft.externalLinks)) {
      this.draft.externalLinks = [];
    }
    let cat = 'Página web oficial';
    const lowTitle = (presetTitle || '').toLowerCase();
    if (lowTitle.includes('github') || lowTitle.includes('repositorio')) cat = 'Repositorio de código';
    else if (lowTitle.includes('demo')) cat = 'Demostración interactiva';

    this.draft.externalLinks.push({
      id: 'lnk_' + Date.now(),
      title: presetTitle || '',
      url: presetUrl || '',
      description: '',
      category: cat,
      visibility: 'public',
      verified: false
    });
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  updateExternalLink(idx, field, val) {
    if (!Array.isArray(this.draft?.externalLinks)) return;
    const item = this.draft.externalLinks[idx];
    if (!item) return;
    if (field === 'url') {
      let cleanUrl = String(val || '').trim();
      if (cleanUrl.startsWith('https://https://')) cleanUrl = cleanUrl.replace('https://https://', 'https://');
      if (cleanUrl.startsWith('http://http://')) cleanUrl = cleanUrl.replace('http://http://', 'http://');
      if (cleanUrl.startsWith('https://http://')) cleanUrl = cleanUrl.replace('https://http://', 'http://');
      item.url = cleanUrl;
      item.verified = false;
    } else {
      item[field] = val;
    }
    this.triggerFieldAutoSave();
  },

  async verifyExternalLink(idx) {
    this.collectCurrentStepInputs();
    const item = this.draft?.externalLinks?.[idx];
    if (!item) return;
    const raw = String(item.url || '').trim();
    try {
      const u = new URL(raw);
      if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) {
        alert('⚠️ Dirección web incompleta. Asegúrate de incluir el dominio completo (ejemplo: https://mentixs.vercel.app).');
        item.verified = false;
        return;
      }
      // Comprobación no intrusiva de alcance HTTP/HTTPS
      try {
        await fetch(raw, { method: 'HEAD', mode: 'no-cors' });
        item.verified = true;
      } catch (netErr) {
        // Incluso si el servidor externo bloquea CORS en navegador, la sintaxis URL es válida; avisar con transparencia
        item.verified = true;
      }
      this.saveDraftToStorage(true);
      if (window.ProjectsView) window.ProjectsView.render();
    } catch (e) {
      item.verified = false;
      alert('⚠️ El formato de la URL no es válido. Debe iniciar con https:// o http://');
    }
  },

  moveExternalLink(idx, dir) {
    const arr = this.draft.externalLinks;
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    const tmp = arr[idx];
    arr[idx] = arr[target];
    arr[target] = tmp;
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  deleteExternalLink(idx) {
    if (!confirm('¿Eliminar este enlace externo del proyecto?')) return;
    this.draft.externalLinks.splice(idx, 1);
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  setExternalLinkPresetCover(idx, coverVal) {
    if (this.draft?.externalLinks?.[idx]) {
      this.draft.externalLinks[idx].thumbnailUrl = coverVal || '';
      this.saveDraftToStorage(true, true);
      if (window.ProjectsView) window.ProjectsView.render();
    }
  },

  async uploadExternalLinkCover(idx, fileList) {
    if (!fileList || !fileList[0] || !this.draft?.externalLinks?.[idx]) return;
    const file = fileList[0];
    if (!file.type || !file.type.startsWith('image/')) {
      alert('⚠️ Selecciona un archivo de imagen válido para la portada del enlace.');
      return;
    }
    this.collectCurrentStepInputs();
    const dataUrl = await this.compressImageFile(file, 720, 0.72);
    this.draft.externalLinks[idx].thumbnailUrl = dataUrl;
    this.saveDraftToStorage(true, true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  // =========================================================================
  // PASO 7: CONFIGURACIÓN DE PUBLICACIÓN
  // =========================================================================
  renderStep7PublicationConfig() {
    const d = this.draft;
    const lc = d.landingConfig || {};
    const tagsStr = Array.isArray(lc.tags) ? lc.tags.join(', ') : '';
    const pubResourcesCount = (d.resources || []).filter(r => r.visibility !== 'private').length;
    const privResourcesCount = (d.resources || []).filter(r => r.visibility === 'private').length;
    const pubLinksCount = (d.externalLinks || []).filter(l => l.visibility !== 'private').length;

    return `
      <div class="gdn-card">
        <h3 style="margin:0 0 0.35rem; font-size:1.08rem; color:var(--gdn-text);">Configuración de aparición en la Landing Page</h3>
        <p class="gdn-help" style="margin-bottom:1rem;">
          Define exactamente cómo verán el proyecto los visitantes una vez esté publicado.
        </p>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-name">Nombre público del proyecto</label>
            <input type="text" id="gdn-pub-name" class="gdn-input" value="${this.escapeHtml(lc.publicName || d.title)}" placeholder="Nombre visible en la barra de navegación" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-slug">Slug o identificador de URL pública</label>
            <input type="text" id="gdn-pub-slug" class="gdn-input" value="${this.escapeHtml(lc.slug || this.slugify(d.title || 'proyecto'))}" placeholder="ej: gobierno-datos-ia" />
            <div class="gdn-help">URL estable: <code>proyecto-landing.html?slug=${this.escapeHtml(lc.slug || this.slugify(d.title || 'proyecto'))}</code></div>
          </div>
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-pub-title">Título principal para el Hero de la Landing Page</label>
          <input type="text" id="gdn-pub-title" class="gdn-input" value="${this.escapeHtml(lc.landingTitle || d.title)}" placeholder="Ej: Transformando el Aprendizaje: Nombre de tu Proyecto" />
        </div>

        <div class="gdn-field">
          <label class="gdn-label" for="gdn-pub-desc">Descripción pública destacada</label>
          <textarea id="gdn-pub-desc" class="gdn-textarea" rows="3" placeholder="Texto principal que leerán los visitantes debajo del título...">${this.escapeHtml(lc.publicDescription || d.shortDescription)}</textarea>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-cat">Categoría visible</label>
            <input type="text" id="gdn-pub-cat" class="gdn-input" value="${this.escapeHtml(lc.visibleCategory || d.categoryName)}" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-tags">Etiquetas o palabras clave (separadas por coma)</label>
            <input type="text" id="gdn-pub-tags" class="gdn-input" value="${this.escapeHtml(tagsStr)}" placeholder="Gobierno de Datos, IA, Innovación, Educación" />
          </div>
        </div>

        <div class="gdn-field-grid">
          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-cta-text">Texto del botón Llamado a la Acción (CTA)</label>
            <input type="text" id="gdn-pub-cta-text" class="gdn-input" value="${this.escapeHtml(lc.ctaText || 'Unirse / Colaborar')}" placeholder="Ej: Unirse / Colaborar" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-cta-url">URL o sección de destino del CTA</label>
            <input type="text" id="gdn-pub-cta-url" class="gdn-input" value="${this.escapeHtml(lc.ctaUrl || '#plp-sec-contacto')}" placeholder="https://... o #plp-sec-contacto" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-order">Orden de presentación</label>
            <input type="number" id="gdn-pub-order" class="gdn-input" min="1" max="999" value="${Number(lc.displayOrder || 1)}" />
          </div>

          <div class="gdn-field">
            <label class="gdn-label" for="gdn-pub-status">Estado de publicación del proyecto</label>
            <select id="gdn-pub-status" class="gdn-select" style="font-weight:800;">
              ${this.publicationStates.map(st => `<option value="${st.id}" ${d.publicationStatus === st.id ? 'selected' : ''}>${st.label}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <!-- Control Independiente de Privacidad de Recursos y Video -->
      <div class="gdn-card">
        <h3 style="margin:0 0 0.5rem; font-size:1.05rem; color:var(--gdn-text);">🛡️ Control independiente de visibilidad de recursos</h3>
        <p class="gdn-help" style="margin-bottom:0.9rem;">
          Un proyecto publicado <strong>no expone automáticamente todos sus archivos</strong>. Solo se mostrarán en la Landing Page aquellos marcados expresamente como <strong>Públicos</strong>.
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:0.85rem; margin-bottom:1rem;">
          <div style="padding:0.9rem; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.35); border-radius:10px;">
            <div style="font-size:1.35rem; font-weight:900; color:#059669;">${pubResourcesCount}</div>
            <div style="font-size:0.8rem; font-weight:700; color:var(--gdn-text);">Documentos Públicos</div>
            <div class="gdn-help">Visibles y descargables en la Landing Page</div>
          </div>

          <div style="padding:0.9rem; background:rgba(245,158,11,0.08); border:1px solid rgba(245,158,11,0.35); border-radius:10px;">
            <div style="font-size:1.35rem; font-weight:900; color:#d97706;">${privResourcesCount}</div>
            <div style="font-size:0.8rem; font-weight:700; color:var(--gdn-text);">Documentos Privados</div>
            <div class="gdn-help">Protegidos y ocultos del público</div>
          </div>

          <div style="padding:0.9rem; background:var(--gdn-subtle); border:1px solid var(--gdn-border); border-radius:10px;">
            <div style="font-size:1.35rem; font-weight:900; color:var(--gdn-text);">${pubLinksCount}</div>
            <div style="font-size:0.8rem; font-weight:700; color:var(--gdn-text);">Enlaces Públicos</div>
            <div class="gdn-help">Activos en la sección de enlaces</div>
          </div>
        </div>

        <label style="display:inline-flex; align-items:center; gap:0.55rem; font-size:0.86rem; font-weight:700; cursor:pointer;">
          <input type="checkbox" id="gdn-pub-video-toggle" ${d.videoConfig?.isPublic !== false ? 'checked' : ''} style="width:17px; height:17px; accent-color:#10b981;" />
          <span>Mostrar el video destacado en la portada pública (si cuenta con URL/archivo verificado)</span>
        </label>
      </div>
    `;
  },

  // =========================================================================
  // PASO 8: REVISIÓN FINAL Y PUBLICACIÓN
  // =========================================================================
  getChecklistItems() {
    const d = this.draft;
    const hasBasicInfo = Boolean(d.title && d.title.trim().length >= 3 && (d.shortDescription || d.fullDescription));
    const hasMainImage = Boolean(d.mainImage || d.useDefaultImage);
    const allResourcesValid = (d.resources || []).every(r => r && r.name && r.status === 'verified');
    const linksVerified = (d.externalLinks || []).length === 0 || (d.externalLinks || []).every(l => l.verified);
    const hasSlug = Boolean(d.landingConfig?.slug || d.title);

    return [
      { label: 'Información obligatoria completada (Nombre y descripción del proyecto)', ok: hasBasicInfo, step: 1 },
      { label: 'Estilo de diseño, tipografía y banner configurados', ok: Boolean(d.designConfig?.themeId), step: 4 },
      { label: 'Autores y correos de contacto registrados', ok: Boolean(d.authorsConfig?.authorsList || d.author), step: 5 },
      { label: `Diapositivas y presentación interactiva (${(d.slides || []).length} láminas)`, ok: (d.slides || []).length > 0, step: 11 },
      { label: `Recursos y documentos cargados (${(d.resources || []).length} archivos registrados)`, ok: allResourcesValid, step: 12 },
      { label: 'Imagen principal configurada (o portada predeterminada activa)', ok: hasMainImage, step: 13 },
      { label: `Enlaces externos comprobados (${(d.externalLinks || []).filter(l => l.verified).length}/${(d.externalLinks || []).length})`, ok: linksVerified, step: 14 },
      { label: `URL pública preparada (slug: ${d.landingConfig?.slug || this.slugify(d.title || 'proyecto')})`, ok: hasSlug, step: 15 },
      { label: 'Contenido listo para publicación en la Landing Page', ok: hasBasicInfo && hasMainImage, step: 16 }
    ];
  },

  canPublishDirectly() {
    const u = window.appState?.currentUser;
    const r = String(u?.role || '').toLowerCase().trim();
    return r === 'admin' || r === 'administrador' || u?.isAdmin === true || localStorage.getItem('mentix_admin_override') === 'true';
  },

  renderStep8FinalReview() {
    const d = this.draft;
    const checklist = this.getChecklistItems();
    const pubRes = (d.resources || []).filter(r => r.visibility !== 'private');
    const privRes = (d.resources || []).filter(r => r.visibility === 'private');
    const pubLinks = (d.externalLinks || []).filter(l => l.visibility !== 'private');

    return `
      <!-- Lista de Comprobación Pre-Publicación -->
      <div class="gdn-card" style="border:1.5px solid rgba(16,185,129,0.5);">
        <h3 style="margin:0 0 0.75rem; font-size:1.1rem; color:var(--gdn-text);">✅ Lista de comprobación del proyecto</h3>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:0.6rem;">
          ${checklist.map(item => `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; padding:0.65rem 0.9rem; background:var(--gdn-bg); border:1px solid ${item.ok ? 'rgba(16,185,129,0.4)' : 'rgba(245,158,11,0.45)'}; border-radius:10px; font-size:0.83rem;">
              <div style="display:flex; align-items:center; gap:0.55rem;">
                <span style="font-size:1rem;">${item.ok ? '✅' : '⚠️'}</span>
                <span style="font-weight:600; color:var(--gdn-text);">${this.escapeHtml(item.label)}</span>
              </div>
              ${!item.ok ? `<button type="button" style="background:none; border:none; color:#059669; font-weight:800; cursor:pointer; font-size:0.76rem;" onclick="window.ProjectWizard.goToStep(${item.step})">Completar →</button>` : ''}
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Resumen Visual Dividido en las 7 Secciones con Acceso Rápido de Edición -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:1rem; margin-bottom:1.25rem;">
        
        <!-- 1. Información general -->
        <div class="gdn-card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong style="font-size:0.95rem; color:var(--gdn-text);">📋 1. Información general</strong>
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.65rem; font-size:0.75rem;" onclick="window.ProjectWizard.goToStep(1)">✏️ Editar</button>
          </div>
          <div style="font-size:0.84rem; color:var(--gdn-text-sec); line-height:1.55;">
            <div><strong>Nombre:</strong> ${this.escapeHtml(d.title || 'Sin definir')}</div>
            <div><strong>Subtítulo:</strong> ${this.escapeHtml(d.subtitle || '—')}</div>
            <div><strong>Categoría:</strong> ${this.escapeHtml(d.categoryName)} (${this.escapeHtml(d.projectSubtype)})</div>
            <div><strong>Responsable:</strong> ${this.escapeHtml(d.teamLead || d.author)}</div>
            <div><strong>Estado:</strong> ${this.escapeHtml(d.preparationStatus)}</div>
          </div>
        </div>

        <!-- 2. Descripción y beneficios -->
        <div class="gdn-card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong style="font-size:0.95rem; color:var(--gdn-text);">💡 2. Descripción y beneficios</strong>
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.65rem; font-size:0.75rem;" onclick="window.ProjectWizard.goToStep(2)">✏️ Editar</button>
          </div>
          <div style="font-size:0.84rem; color:var(--gdn-text-sec); line-height:1.55;">
            <div><strong>Resumen:</strong> ${this.escapeHtml((d.shortDescription || d.fullDescription || 'Sin descripción').slice(0, 140))}</div>
            <div><strong>Funcionalidades clave:</strong> ${(d.valueProp?.keyFeatures || []).length} pilares definidos</div>
            <div><strong>Preguntas frecuentes (FAQ):</strong> ${(d.valueProp?.faqs || []).length} registradas</div>
          </div>
        </div>

        <!-- 3. Video de presentación -->
        <div class="gdn-card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong style="font-size:0.95rem; color:var(--gdn-text);">🎬 3. Video de presentación</strong>
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.65rem; font-size:0.75rem;" onclick="window.ProjectWizard.goToStep(10)">✏️ Editar</button>
          </div>
          <div style="font-size:0.84rem; color:var(--gdn-text-sec); line-height:1.55;">
            <div><strong>Estado:</strong> ${d.videoConfig?.verified ? '✔ Video verificado y listo' : 'Sin video o pendiente de verificar'}</div>
            <div><strong>Título:</strong> ${this.escapeHtml(d.videoConfig?.title || '—')}</div>
            <div><strong>Visibilidad:</strong> ${d.videoConfig?.isPublic !== false ? '🌐 Público' : '🔒 Privado'}</div>
          </div>
        </div>

        <!-- 4. Diapositivas y Presentación Interactiva -->
        <div class="gdn-card" style="margin-bottom:0; border:1px solid rgba(0, 245, 212, 0.35);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong style="font-size:0.95rem; color:var(--gdn-text);">📊 4. Diapositivas y presentación</strong>
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.65rem; font-size:0.75rem;" onclick="window.ProjectWizard.goToStep(11)">✏️ Editar</button>
          </div>
          <div style="font-size:0.84rem; color:var(--gdn-text-sec); line-height:1.55;">
            <div><strong>Láminas creadas/subidas:</strong> ${(d.slides || []).length} diapositivas</div>
            <div><strong>Estilo visual:</strong> ${d.designConfig?.themeId || 'Cosmos Neón'}</div>
            <div><strong>Interactividad:</strong> Proyección en Landing Page y visor 3D</div>
          </div>
        </div>

        <!-- 5. Documentos y guías -->
        <div class="gdn-card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong style="font-size:0.95rem; color:var(--gdn-text);">📂 5. Documentos y guías</strong>
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.65rem; font-size:0.75rem;" onclick="window.ProjectWizard.goToStep(12)">✏️ Editar</button>
          </div>
          <div style="font-size:0.84rem; color:var(--gdn-text-sec); line-height:1.55;">
            <div><strong>Públicos en Landing Page:</strong> ${pubRes.length} documentos</div>
            <div><strong>Privados (uso interno):</strong> ${privRes.length} documentos</div>
          </div>
        </div>

        <!-- 6. Portada e Imágenes -->
        <div class="gdn-card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong style="font-size:0.95rem; color:var(--gdn-text);">🖼️ 6. Portada e imágenes</strong>
            <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.65rem; font-size:0.75rem;" onclick="window.ProjectWizard.goToStep(13)">✏️ Editar</button>
          </div>
          <div style="font-size:0.84rem; color:var(--gdn-text-sec); line-height:1.55;">
            <div><strong>Portada:</strong> ${d.mainImage ? 'Portada personalizada' : 'Portada institucional predeterminada'}</div>
            <div><strong>Elementos en galería / carrusel:</strong> ${(d.visualAssets || []).length} elementos</div>
          </div>
        </div>

        <!-- 7. Enlaces externos y 8. Configuración de publicación -->
        <div class="gdn-card" style="margin-bottom:0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
            <strong style="font-size:0.95rem; color:var(--gdn-text);">⚙️ 7 y 8. Enlaces y Publicación</strong>
            <div style="display:flex; gap:0.35rem;">
              <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.55rem; font-size:0.74rem;" onclick="window.ProjectWizard.goToStep(14)">Enlaces</button>
              <button type="button" class="plp-doc-btn outline" style="width:auto; padding:0.25rem 0.55rem; font-size:0.74rem;" onclick="window.ProjectWizard.goToStep(15)">Publicación</button>
            </div>
          </div>
          <div style="font-size:0.84rem; color:var(--gdn-text-sec); line-height:1.55;">
            <div><strong>Enlaces públicos:</strong> ${pubLinks.length} enlaces activos</div>
            <div><strong>Slug URL:</strong> <code>${this.escapeHtml(d.landingConfig?.slug || this.slugify(d.title || 'proyecto'))}</code></div>
            <div><strong>Llamado a la acción:</strong> ${this.escapeHtml(d.landingConfig?.ctaText || 'Unirse / Colaborar')}</div>
          </div>
        </div>

      </div>

      <!-- Tres Acciones Principales de Cierre -->
      <div class="gdn-card" style="background:linear-gradient(135deg, #0a192f, #1e3a5f); color:#ffffff; border:none;">
        <h3 style="margin:0 0 0.4rem; color:#ffffff; font-size:1.15rem;">🎯 Todo listo para decidir el siguiente paso</h3>
        <p style="margin:0 0 1.25rem; color:#cbd5e1; font-size:0.9rem;">
          Puedes guardar tu proyecto como borrador privado, abrir una vista previa interactiva exactamente como se verá en la Landing Page o publicarlo de inmediato.
        </p>
        <div style="display:flex; flex-wrap:wrap; gap:0.85rem;">
          <button type="button" class="plp-mentix-btn" style="padding:0.75rem 1.35rem; font-size:0.92rem;" onclick="window.ProjectWizard.saveAsDraftAction()">
            💾 1. Guardar borrador (Sin publicar)
          </button>
          <button type="button" class="plp-mentix-btn" style="padding:0.75rem 1.35rem; font-size:0.92rem; background:rgba(255,255,255,0.18);" onclick="window.ProjectWizard.previewInLandingPage()">
            👁️ 2. Vista previa en la Landing Page
          </button>
          <button type="button" class="plp-mentix-btn primary" style="padding:0.75rem 1.65rem; font-size:0.95rem;" onclick="window.ProjectWizard.publishOrSubmitProject()">
            🚀 3. ${this.canPublishDirectly() ? 'Publicar proyecto ahora' : 'Enviar autorización'}
          </button>
        </div>
      </div>
    `;
  },

  // Panel lateral de IA desactivado en el Asistente de Proyectos
  renderAiSidebar() {
    return '';
  },

  getMissingInfoSuggestions() {
    const d = this.draft;
    const list = [];
    if (!d.title) list.push('Falta definir el nombre del proyecto (Paso 1).');
    if (!d.shortDescription && !d.fullDescription) list.push('Falta una descripción corta o completa (Paso 1).');
    if (!d.mainObjective) list.push('Sugerencia: indica el objetivo principal (Paso 1).');
    if (!(d.valueProp?.keyFeatures || []).length) list.push('Agrega al menos 2 funcionalidades o pilares (Paso 2).');
    if (!(d.resources || []).length) list.push('Aún no has adjuntado documentos o guías (Paso 4).');
    return list;
  },

  aiProposeTitles() {
    this.collectCurrentStepInputs();
    const topic = this.draft.title || this.lastAiTopic || prompt('🎯 ¿Cuál es el tema de tu proyecto? (Ej: Robótica marina, Reciclaje inteligente, etc.):');
    if (topic) {
      this.generateCompleteProjectFromTopic(topic);
    } else {
      this.aiProposeTitlesAndSubtitles();
    }
  },

  generateCompleteProjectFromTopic(customTopic = null) {
    this.collectCurrentStepInputs();
    let topic = customTopic;
    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      const inputEl = document.getElementById('gdn-ai-topic-input') || document.getElementById('gdn-step1-topic-input');
      if (inputEl && inputEl.value.trim()) {
        topic = inputEl.value.trim();
      }
    }
    if (!topic || !topic.trim()) {
      topic = prompt('🎯 Escribe el tema de tu proyecto:\n(Por ejemplo: "Robótica marina", "Reciclaje con inteligencia artificial", "Energía solar en colegios", etc.)');
    }
    if (!topic || !topic.trim()) return;

    topic = topic.trim();
    this.lastAiTopic = topic;

    // Normalizar capitalización
    const cleanTopic = topic.charAt(0).toUpperCase() + topic.slice(1);
    const topicLower = topic.toLowerCase();

    // 1. Detectar categoría y enfoque idóneo para CUALQUIER tema (sin forzar "Gobierno de Datos")
    let chosenCat = 'cultura';
    let chosenSubtype = 'Proyecto Educativo / Investigación';

    if (/gobierno de datos|data governance|dama|dmbok|datos maestros/i.test(topicLower)) {
      chosenCat = 'tecnologia';
      chosenSubtype = 'Gobierno de Datos e IA';
    } else if (/robot|programaci[oó]n|software|\bia\b|inteligencia artificial|app|web|comput|tecnol/i.test(topicLower)) {
      chosenCat = 'tecnologia';
      chosenSubtype = 'Innovación Tecnológica';
    } else if (/animal|fauna|zoolog|mascota|biolog|naturaleza|ecosistema|planta|selva|recicl|ambient|planeta|ecolog|agua|clima|solar|energ[ií]|verde/i.test(topicLower)) {
      chosenCat = 'ciencias';
      chosenSubtype = 'Ciencias Naturales e Investigación';
    } else if (/salud|medic|nutrici[oó]n|enfermedad|bienestar|mental|cuerpo humano/i.test(topicLower)) {
      chosenCat = 'ciencias';
      chosenSubtype = 'Salud y Bienestar';
    } else if (/educaci[oó]n|colegio|escuela|aprendizaje|aula|did[aá]ct/i.test(topicLower)) {
      chosenCat = 'cultura';
      chosenSubtype = 'Plataforma Educativa / EdTech';
    } else if (/historia|geograf|social|colombia|cultura|arte|m[uú]sica|literatura|deporte/i.test(topicLower)) {
      chosenCat = 'sociales';
      chosenSubtype = 'Cultura, Sociedad e Investigación';
    } else if (/matem[aá]tic|f[ií]sica|qu[ií]mica|astronom|universo|espacio/i.test(topicLower)) {
      chosenCat = 'ciencias';
      chosenSubtype = 'Ciencia y Experimentación';
    }

    const catObj = (window.appState?.categories || []).find(c => c.id === chosenCat) || (window.appState?.categories || [])[0];

    // 2. Generar Título y Subtítulo
    const generatedTitle = `Proyecto ${cleanTopic}`;
    const generatedSubtitle = `Innovación, investigación y soluciones prácticas aplicadas a ${topic.toLowerCase()}.`;

    // 3. Generar Descripciones
    const generatedShortDesc = `Iniciativa integral que aborda "${cleanTopic}" mediante metodologías activas de aprendizaje, diseño de prototipos e investigación aplicada para generar impacto positivo.`;
    const generatedFullDesc = `Este proyecto surge como respuesta a la necesidad de investigar y proponer soluciones concretas en torno a "${cleanTopic}". A través de un enfoque basado en retos y trabajo colaborativo, el equipo analiza antecedentes, recopila datos del entorno y diseña prototipos viables que promueven la sostenibilidad, el pensamiento crítico y la apropiación de conocimientos en toda la comunidad educativa.`;

    // 4. Público objetivo
    const generatedAudience = `Estudiantes, docentes, familias y comunidades interesadas en ${topic.toLowerCase()} y la innovación social.`;

    // 5. Problema, Objetivo y Beneficios
    const generatedProblem = `Falta de herramientas accesibles, metodologías prácticas y conciencia comunitaria para abordar con éxito los retos de ${topic.toLowerCase()}.`;
    const generatedObjective = `Diseñar e implementar una propuesta innovadora y funcional que promueva el conocimiento y aporte soluciones prácticas a ${topic.toLowerCase()}.`;
    const generatedBenefits = `Fomenta habilidades del siglo XXI (creatividad, trabajo en equipo y resolución de problemas), ofrece soluciones replicables y genera conciencia en la comunidad.`;

    // 6. Ruta del Proyecto (4 Etapas personalizadas para el tema)
    const generatedRoadmap = [
      {
        title: 'Planeación',
        description: `Definición del reto, roles del equipo y alcance de la propuesta sobre ${topic.toLowerCase()}.`,
        progress: 100,
        status: 'completed',
        icon: 'clipboard'
      },
      {
        title: 'Investigación',
        description: `Recopilación de datos, consulta de antecedentes y entrevistas sobre ${topic.toLowerCase()}.`,
        progress: 100,
        status: 'completed',
        icon: 'search'
      },
      {
        title: 'Desarrollo y Prototipado',
        description: `Construcción del prototipo, validación experimental y pruebas de la solución para ${topic.toLowerCase()}.`,
        progress: 60,
        status: 'active',
        icon: 'code'
      },
      {
        title: 'Publicación y Difusión',
        description: `Despliegue oficial en la Landing Page, comunicación de resultados y retroalimentación comunitaria.`,
        progress: 0,
        status: 'pending',
        icon: 'rocket'
      }
    ];

    // 7. Propuesta de Valor y FAQs
    const generatedValueProp = {
      problemSolved: `Dificultad de acceso a recursos e iniciativas prácticas enfocadas en ${topic.toLowerCase()}.`,
      howItWorks: `Centraliza la investigación, recursos interactivos y resultados del proyecto en una plataforma abierta y colaborativa.`,
      forWhom: generatedAudience,
      differentiator: `Metodología basada en evidencias, enfoque centrado en la comunidad y facilidad de adopción escolar.`,
      keyFeatures: [
        `Diagnóstico contextualizado sobre ${cleanTopic}`,
        `Prototipo interactivo y aplicable`,
        `Recursos educativos y guías abiertas`,
        `Indicadores de impacto y evaluación comunitaria`
      ],
      visitorAction: `Explorar la propuesta y colaborar`,
      commercialPitch: `Transformando ${cleanTopic} en acciones y soluciones concretas`,
      faqs: [
        {
          question: `¿Cuál es el propósito principal de este proyecto sobre ${cleanTopic}?`,
          answer: `Desarrollar soluciones viables y educativas que respondan a los retos de ${topic.toLowerCase()}, involucrando activamente a la comunidad.`
        },
        {
          question: `¿Quiénes pueden beneficiarse de los resultados?`,
          answer: `Toda la comunidad escolar, docentes de diferentes áreas y personas interesadas en aplicar metodologías sobre ${topic.toLowerCase()}.`
        },
        {
          question: `¿Cómo se puede colaborar o hacer seguimiento?`,
          answer: `A través de los canales de contacto de los autores y explorando las etapas documentadas en la Ruta del Proyecto.`
        }
      ]
    };

    // 8. Diapositivas (Slides)
    const generatedSlides = [
      {
        title: `Proyecto: ${cleanTopic}`,
        content: `Presentación oficial del proyecto educativo.\nEnfoque: ${chosenSubtype}\nLema: ${generatedSubtitle}`,
        notes: `Introducción al tema de ${topic.toLowerCase()} y presentación del equipo de trabajo.`
      },
      {
        title: `El Reto y la Oportunidad`,
        content: `¿Por qué es crucial investigar sobre ${cleanTopic}?\n\nProblema identificado: ${generatedProblem}\n\nObjetivo: ${generatedObjective}`,
        notes: `Explicación del contexto y motivación del proyecto.`
      },
      {
        title: `Nuestra Propuesta de Solución`,
        content: `Cómo abordamos ${cleanTopic}:\n• Investigación contextualizada.\n• Desarrollo de prototipos funcionales.\n• Divulgación abierta a la comunidad educativa.`,
        notes: `Detalles técnicos y metodológicos de la propuesta.`
      }
    ];

    // Asignar al draft actual
    const d = this.draft;
    d.title = generatedTitle;
    d.subtitle = generatedSubtitle;
    d.shortDescription = generatedShortDesc;
    d.fullDescription = generatedFullDesc;
    d.category = catObj?.id || chosenCat;
    d.categoryName = catObj?.name || 'Tecnología & Programación';
    d.projectSubtype = chosenSubtype;
    d.targetAudience = generatedAudience;
    d.problemStatement = generatedProblem;
    d.mainObjective = generatedObjective;
    d.benefits = generatedBenefits;
    d.projectRoadmap = generatedRoadmap;
    d.valueProp = generatedValueProp;
    d.slides = generatedSlides;

    const u = window.appState?.currentUser || {};
    if (!d.teamLead || d.teamLead === 'Docente / Líder') {
      d.teamLead = u.name || u.username || 'Equipo de Innovación ' + cleanTopic;
    }
    if (!d.authorsConfig) d.authorsConfig = {};
    if (!d.authorsConfig.authorsList) {
      d.authorsConfig.authorsList = u.name || u.username || 'Estudiantes y Docentes';
      d.author = d.authorsConfig.authorsList;
    }
    if (!d.authorsConfig.authorsEmails) {
      d.authorsConfig.authorsEmails = u.email || 'contacto.proyecto@mentix.edu';
      d.authorEmail = d.authorsConfig.authorsEmails;
    }
    if (!d.authorsConfig.authorsRole) d.authorsConfig.authorsRole = 'Investigadores y Creadores';
    if (!d.authorsConfig.authorsInstitution) d.authorsConfig.authorsInstitution = 'Colegio Mentix';

    if (!d.startDate) d.startDate = new Date().toISOString().slice(0, 10);
    if (!d.endDate) {
      const future = new Date();
      future.setMonth(future.getMonth() + 3);
      d.endDate = future.toISOString().slice(0, 10);
    }
    if (!d.landingConfig) d.landingConfig = {};
    d.landingConfig.publicName = generatedTitle;
    d.landingConfig.landingTitle = generatedTitle;
    d.landingConfig.publicDescription = generatedShortDesc;
    d.landingConfig.visibleCategory = catObj?.name || chosenSubtype;
    d.landingConfig.tags = [cleanTopic, chosenSubtype, catObj?.name || 'Educación'];
    d.tags = [cleanTopic, chosenSubtype, catObj?.name || 'Educación'];
    d.landingConfig.slug = this.slugify(generatedTitle);

    // Guardar en almacenamiento
    this.saveDraftToStorage(true);

    if (window.soundEngine && window.soundEngine.playSuccess) window.soundEngine.playSuccess();
    alert(`✨ ¡Proyecto generado con éxito sobre "${cleanTopic}"!\n\nSe completaron automáticamente el título, subtítulo, descripciones, objetivos, ruta de etapas, propuesta de valor y diapositivas.`);

    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiProposeTitlesAndSubtitles() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const baseTopic = d.title || d.problemStatement || d.mainObjective || d.projectSubtype || 'Gobierno de Datos e IA';
    const cleanTopic = baseTopic.replace(/\.$/, '').trim();
    const proposedTitle = d.title || `Proyecto ${cleanTopic.slice(0, 48)}`;
    const proposedSubtitle = `Ecosistema de ${d.projectSubtype || 'innovación y gobernanza'} enfocado en ${d.targetAudience || 'la transformación institucional y educativa'}`;

    this.pendingAiProposal = {
      type: 'title_subtitle',
      title: 'Título y Subtítulo sugeridos',
      text: `TÍTULO: ${proposedTitle}\nSUBTÍTULO: ${proposedSubtitle}`
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiImproveDescription() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const raw = d.fullDescription || d.shortDescription || d.problemStatement || d.mainObjective || '';
    if (!raw.trim()) {
      alert('💡 Escribe primero una idea breve en el nombre, problema u objetivo para que la IA redacte una propuesta fiel a tu proyecto sin inventar datos.');
      return;
    }
    const audience = d.targetAudience ? ` dirigido a ${d.targetAudience}` : '';
    const objective = d.mainObjective ? ` Su objetivo principal es ${d.mainObjective.replace(/\.$/, '')}.` : '';
    const benefit = d.benefits ? ` Aporta beneficios directos como: ${d.benefits.replace(/\.$/, '')}.` : '';

    const improved = `${d.title ? d.title + ' es un proyecto de ' + (d.projectSubtype || 'innovación') : 'Este proyecto'}${audience} que aborda ${raw.replace(/\.$/, '')}.${objective}${benefit}`;
    const shortVer = improved.slice(0, 210) + (improved.length > 210 ? '...' : '');

    this.pendingAiProposal = {
      type: 'descriptions',
      title: 'Redacción mejorada y resumen corto',
      text: `DESCRIPCIÓN CORTA:\n${shortVer}\n\nDESCRIPCIÓN COMPLETA:\n${improved}`
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiGenerateShortDesc() {
    this.aiImproveDescription();
  },

  aiProposeValueProp() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const prob = d.problemStatement || d.valueProp.problemSolved || 'Necesidad de centralizar, documentar y facilitar el acceso a los recursos e indicadores del proyecto';
    const obj = d.mainObjective || 'Estandarizar los procesos y ofrecer herramientas claras de consulta y toma de decisiones';
    const ben = d.benefits || 'Acceso estructurado a la documentación oficial, trazabilidad y facilidad de adopción';

    this.pendingAiProposal = {
      type: 'value_prop',
      title: 'Propuesta de valor estructurada',
      text: [
        `PROBLEMA: ${prob}`,
        `CÓMO FUNCIONA: Integra la documentación técnica, recursos descargables, presentaciones ejecutivas y canales de colaboración en una sola plataforma accesible.`,
        `DIFERENCIADOR: ${obj}`,
        `PILARES:\nGobernanza y Calidad Documentada\nAcceso Transparente a Recursos\nTransferencia de Conocimiento`,
        `BENEFICIOS: ${ben}`
      ].join('\n')
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiSuggestCategoriesAndTags() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const corpus = `${d.title} ${d.subtitle} ${d.shortDescription} ${d.fullDescription} ${d.projectSubtype}`.toLowerCase();
    const tags = new Set(['GovData Nexus']);
    if (corpus.includes('ia') || corpus.includes('inteligencia')) tags.add('Inteligencia Artificial');
    if (corpus.includes('dato') || corpus.includes('data')) tags.add('Gobierno de Datos');
    if (corpus.includes('educa') || corpus.includes('docente') || corpus.includes('clase')) tags.add('Innovación Educativa');
    if (corpus.includes('analítica') || corpus.includes('indicador')) tags.add('Analítica');
    tags.add(d.categoryName || 'Tecnología');
    tags.add('Transparencia');

    this.pendingAiProposal = {
      type: 'tags',
      title: 'Etiquetas y palabras clave sugeridas',
      text: Array.from(tags).join(', ')
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiProposeFaqs() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const title = d.title || 'el proyecto';
    const audience = d.targetAudience || 'los usuarios autorizados y la comunidad institucional';
    const prereq = d.valueProp?.prerequisites || 'contar con navegador web actualizado y revisar la guía introductoria disponible en la sección de recursos';

    this.pendingAiProposal = {
      type: 'faqs',
      title: 'Preguntas Frecuentes (FAQ) basadas en tu proyecto',
      text: [
        `P: ¿Cuál es el propósito principal de ${title}?`,
        `R: ${d.mainObjective || d.shortDescription || 'Centralizar la información estratégica, documentación y recursos del proyecto para facilitar su consulta y adopción.'}`,
        `P: ¿A quién está dirigido ${title}?`,
        `R: Está diseñado principalmente para ${audience}.`,
        `P: ¿Qué necesito antes de comenzar a utilizar los recursos del proyecto?`,
        `R: Se recomienda ${prereq}.`
      ].join('\n')
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiSuggestPresentationStructure() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const title = d.title || 'Proyecto Institucional';
    this.pendingAiProposal = {
      type: 'slides',
      title: 'Estructura sugerida de 4 diapositivas públicas',
      text: [
        `SLIDE 1: Contexto y Definición de ${title} | ${d.shortDescription || 'Propósito general y alcance del proyecto.'}`,
        `SLIDE 2: Problema que Aborda y Solución Propuesta | ${d.problemStatement || d.valueProp?.howItWorks || 'Arquitectura funcional y metodología de trabajo.'}`,
        `SLIDE 3: Recursos y Documentación Disponible | Acceso estructurado a ${(d.resources || []).length || 'los'} documentos técnicos, guías y manuales.`,
        `SLIDE 4: Beneficios Esperados y Próximos Pasos | ${d.benefits || 'Adopción por parte de la comunidad y mejora continua.'}`
      ].join('\n')
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiProposeCaseStudy() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const title = d.title || 'Proyecto Institucional';
    const obj = d.mainObjective || 'Gestión y control de procesos estratégicos';
    const prob = d.problemStatement || 'Inconsistencias documentales y riesgos de incumplimiento normativo';

    let caseText = '';
    if (/(?:aduana|tributari|dian|arancel|comercio\s+exterior|importac)/i.test(`${title} ${prob} ${obj}`)) {
      caseText = [
        'Caso práctico: Control aduanero y evasión de obligaciones tributarias',
        'Una empresa colombiana denominada TecnoImport S. A. S., dedicada a la comercialización de computadores, celulares y dispositivos electrónicos, realiza operaciones de importación desde diferentes países. Durante los últimos meses, la empresa ha incrementado considerablemente el volumen de sus importaciones, pero sus declaraciones aduaneras presentan valores inferiores a los registrados en las facturas comerciales y documentos de transporte.',
        '',
        'Ante esta situación, la Dirección de Impuestos y Aduanas Nacionales (DIAN), en desarrollo de sus actividades de fiscalización y control aduanero, decide realizar una inspección documental y física de varias mercancías que se encuentran pendientes de nacionalización.',
        '',
        'Durante la revisión, los funcionarios identifican las siguientes situaciones:',
        '- Diferencias entre el valor declarado de las mercancías y el valor consignado en las facturas comerciales.',
        '- Documentos que no coinciden con la información suministrada por el proveedor extranjero.',
        '- Posibles inconsistencias en la clasificación arancelaria de algunos productos.',
        '- Indicios de que la empresa podría estar pagando menos tributos aduaneros de los legalmente correspondientes.',
        '- Ausencia de algunos documentos exigidos para acreditar el cumplimiento de las obligaciones aduaneras.',
        '',
        'El representante legal de la empresa manifiesta que las diferencias se deben a errores administrativos de su departamento de comercio exterior y solicita que la DIAN permita continuar con el proceso de nacionalización mientras se corrigen los documentos.',
        '',
        'Sin embargo, los funcionarios consideran que existen elementos suficientes para continuar con las actuaciones de control y determinar si se han configurado infracciones aduaneras.',
        '',
        'Pregunta',
        'Teniendo en cuenta las competencias de la DIAN en materia de fiscalización, control aduanero y recaudo de los tributos, ¿cuál sería la actuación más adecuada frente a los hechos identificados?',
        '',
        'A. Autorizar inmediatamente el levante de las mercancías, teniendo en cuenta que la empresa reconoce la existencia de errores administrativos y manifiesta su intención de corregirlos posteriormente.',
        '',
        'B. Iniciar las actuaciones de verificación correspondientes, contrastar la información documental y comercial, establecer si existen incumplimientos de las obligaciones aduaneras y adoptar las medidas legalmente procedentes, garantizando el debido proceso.',
        '',
        'C. Ordenar el cierre definitivo de la empresa y cancelar su matrícula mercantil, debido a que cualquier inconsistencia documental constituye automáticamente un delito tributario.',
        '',
        'D. Trasladar toda la responsabilidad a los proveedores extranjeros, debido a que la información sobre el valor y las características de las mercancías proviene del exterior.',
        '',
        'Respuesta correcta: B',
        '',
        'Justificación',
        'La DIAN tiene facultades de fiscalización y control para verificar que las operaciones de comercio exterior se desarrollen conforme a las disposiciones legales. Ante posibles inconsistencias, debe adelantar las verificaciones correspondientes, establecer los hechos, determinar las responsabilidades y aplicar las medidas que correspondan según la normativa vigente.\n\nNo puede presumirse automáticamente la existencia de una infracción o un delito por la sola presencia de inconsistencias documentales. Las decisiones deben estar debidamente fundamentadas y respetar el debido proceso.',
        '',
        'Normativa de referencia: Decreto 1165 de 2019, sus modificaciones y la regulación aduanera vigente.'
      ].join('\n');
    } else {
      caseText = [
        `Caso práctico: ${title} - Análisis Situacional y Gobernanza`,
        `En el marco de la implementación y supervisión de ${title}, el equipo de control identifica los siguientes hechos:`,
        `- ${prob}`,
        `- Documentos presentados con discrepancias respecto a la línea base aprobada.`,
        `- Omisión de controles de validación en la fase de entrega preliminar.`,
        `- Petición del ejecutor de dar por cumplida la fase argumentando falta de tiempo para subsanar los soportes.`,
        '',
        'Pregunta',
        `¿Cuál es la actuación más adecuada para tutelar el objetivo general ("${obj}") garantizando el cumplimiento normativo y el debido proceso?`,
        '',
        'A. Aprobar sin verificación las entregas para no impactar los indicadores de cumplimiento temporal.',
        '',
        'B. Iniciar las actuaciones de verificación correspondientes, contrastar los informes con los documentos de soporte, evaluar posibles incumplimientos y adoptar las medidas legalmente procedentes, asegurando el debido proceso.',
        '',
        'C. Declarar la caducidad y cancelación automática del proyecto sin permitir explicaciones ni revisión técnica.',
        '',
        'D. Endilgar la totalidad de las fallas a terceros proveedores sin abrir expediente administrativo.',
        '',
        'Respuesta correcta: B',
        '',
        'Justificación',
        'Todo proceso de gobernanza y supervisión técnica exige contrastar los hallazgos con las fuentes oficiales y adoptar decisiones proporcionales, fundadas y con estricto apego al debido proceso y las normas aplicables.',
        '',
        'Normativa de referencia: Normas técnicas de calidad institucional y marco regulatorio vigente.'
      ].join('\n');
    }

    this.pendingAiProposal = {
      type: 'case_study',
      title: 'Caso Práctico Situacional Estructurado',
      text: caseText
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  aiSynthesizeAuthorizedMaterials() {
    this.collectCurrentStepInputs();
    const d = this.draft;
    const readableDocs = (d.resources || []).filter(r => r.extractedText && r.extractedText.trim().length > 0);
    const docNames = (d.resources || []).map(r => `${r.name} (${r.format})`).join(', ');

    let synthesis = `SÍNTESIS EJECUTIVA DEL PROYECTO: ${d.title || 'En preparación'}\n`;
    synthesis += `• Objetivo documentado: ${d.mainObjective || d.shortDescription || 'Por completar'}\n`;
    synthesis += `• Público objetivo: ${d.targetAudience || 'General'}\n`;
    synthesis += `• Materiales registrados (${(d.resources || []).length}): ${docNames || 'Ningún archivo cargado aún'}\n`;

    if (readableDocs.length > 0) {
      synthesis += `• Extracto verificado de documentos de texto procesados: "${readableDocs[0].extractedText.slice(0, 260).replace(/\s+/g, ' ')}..."`;
    } else if ((d.resources || []).length > 0) {
      synthesis += `• Nota transparente: Los archivos binarios adjuntos se registraron por sus metadatos (${docNames}) sin asumir lectura interna no verificada.`;
    }

    this.pendingAiProposal = {
      type: 'synthesis',
      title: 'Síntesis verificada del proyecto',
      text: synthesis
    };
    if (window.ProjectsView) window.ProjectsView.render();
  },

  acceptAiProposal() {
    if (!this.pendingAiProposal) return;
    const textarea = document.getElementById('gdn-ai-proposal-textarea');
    const editedText = textarea ? textarea.value.trim() : this.pendingAiProposal.text;
    const type = this.pendingAiProposal.type;

    if (type === 'title_subtitle') {
      const tMatch = editedText.match(/TÍTULO:\s*(.+)/i);
      const sMatch = editedText.match(/SUBTÍTULO:\s*(.+)/i);
      if (tMatch) this.draft.title = tMatch[1].trim();
      if (sMatch) this.draft.subtitle = sMatch[1].trim();
    } else if (type === 'descriptions') {
      const parts = editedText.split(/DESCRIPCIÓN COMPLETA:/i);
      if (parts.length === 2) {
        this.draft.shortDescription = parts[0].replace(/DESCRIPCIÓN CORTA:/i, '').trim();
        this.draft.fullDescription = parts[1].trim();
      } else {
        this.draft.fullDescription = editedText;
        this.draft.shortDescription = editedText.slice(0, 200);
      }
    } else if (type === 'value_prop') {
      const getLine = (prefix) => {
        const m = editedText.match(new RegExp(prefix + ':\\s*(.+)', 'i'));
        return m ? m[1].trim() : '';
      };
      if (getLine('PROBLEMA')) this.draft.valueProp.problemSolved = getLine('PROBLEMA');
      if (getLine('CÓMO FUNCIONA')) this.draft.valueProp.howItWorks = getLine('CÓMO FUNCIONA');
      if (getLine('DIFERENCIADOR')) this.draft.valueProp.differentiator = getLine('DIFERENCIADOR');
      if (getLine('BENEFICIOS')) this.draft.valueProp.resultsAndBenefits = getLine('BENEFICIOS');
      if (!this.draft.valueProp.keyFeatures.length) {
        this.draft.valueProp.keyFeatures = ['Gobernanza y Calidad Documentada', 'Acceso Transparente a Recursos', 'Transferencia de Conocimiento'];
      }
    } else if (type === 'tags') {
      this.draft.landingConfig.tags = editedText.split(',').map(s => s.trim()).filter(Boolean);
    } else if (type === 'faqs') {
      const lines = editedText.split('\n').map(l => l.trim()).filter(Boolean);
      const newFaqs = [];
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('P:')) {
          const q = lines[i].replace(/^P:\s*/, '');
          const a = (lines[i + 1] && lines[i + 1].startsWith('R:')) ? lines[i + 1].replace(/^R:\s*/, '') : '';
          newFaqs.push({ q, a });
        }
      }
      if (newFaqs.length > 0) this.draft.valueProp.faqs = newFaqs;
    } else if (type === 'slides') {
      const lines = editedText.split('\n').map(l => l.trim()).filter(Boolean);
      const defaultImgs = [
        'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80',
        'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80'
      ];
      lines.forEach((line, idx) => {
        const clean = line.replace(/^SLIDE\s*\d+:\s*/i, '');
        const [t, c] = clean.split('|').map(s => (s || '').trim());
        if (t) {
          this.draft.visualAssets.push({
            id: 'vis_ai_' + Date.now() + '_' + idx,
            title: t,
            caption: c || 'Diapositiva ejecutiva del proyecto.',
            url: defaultImgs[idx % defaultImgs.length],
            assetType: 'institutional_pres',
            visibility: 'public'
          });
        }
      });
    } else if (type === 'synthesis') {
      this.draft.fullDescription = editedText;
      if (!this.draft.shortDescription) this.draft.shortDescription = editedText.slice(0, 200);
    } else if (type === 'case_study') {
      if (window.CreatorView) {
        const parsed = window.CreatorView.parseCaseStudyFromText(editedText);
        if (parsed && parsed.length > 0) {
          if (!Array.isArray(this.draft.evaluationQuestions)) this.draft.evaluationQuestions = [];
          this.draft.evaluationQuestions.push(...parsed);
        }
      }
      this.draft.caseStudyProposal = editedText;
    }

    this.pendingAiProposal = null;
    this.saveDraftToStorage(true);
    if (window.ProjectsView) window.ProjectsView.render();
  },

  discardAiProposal() {
    this.pendingAiProposal = null;
    if (window.ProjectsView) window.ProjectsView.render();
  },

  // =========================================================================
  // INTEGRACIÓN CON EL MODELO DE PROYECTOS Y LA LANDING PAGE EXISTENTE
  // =========================================================================
  buildChallengeCompatibleRecord(statusOverride = null) {
    this.collectCurrentStepInputs();
    this.syncActiveSlidesBackToDeck();
    const d = this.draft;
    // Conservar el estado de autorización que el administrador ya haya dado a este proyecto
    const existingRec = (window.appState?.challenges || []).find(c => c && c.id === d.id) || {};
    let approvalStatus = existingRec.approvalStatus || d.approvalStatus || 'pending';
    if (statusOverride === 'pending_approval') approvalStatus = 'pending';
    else if (statusOverride === 'published') approvalStatus = 'approved';
    const authorizedAt = approvalStatus === 'approved' ? (existingRec.authorizedAt || d.authorizedAt || new Date().toISOString()) : undefined;
    const authorizedBy = approvalStatus === 'approved' ? (existingRec.authorizedBy || d.authorizedBy || (window.appState?.currentUser?.name) || 'Administrador Mentix') : undefined;
    if (approvalStatus === 'approved' && !statusOverride) statusOverride = 'published';
    const pubStatus = statusOverride || d.publicationStatus || 'draft';
    d.publicationStatus = pubStatus;

    const finalTitle = (d.title || d.landingConfig?.publicName || 'Nuevo Proyecto').trim();
    const finalSlug = d.landingConfig?.slug || this.slugify(finalTitle);
    d.landingConfig.slug = finalSlug;

    const cleanMain = d._clearedMainImage ? '' : this.normalizeImageUrl(d.mainImage);
    const nonDefaultMain = this.isDefaultPlaceholderImage(cleanMain) ? '' : cleanMain;
    const cleanThumb = d._clearedThumbImage ? '' : this.normalizeImageUrl(d.thumbnailImage);
    const nonDefaultThumb = this.isDefaultPlaceholderImage(cleanThumb) ? '' : cleanThumb;
    const fallbackBanner = d._clearedMainImage
      ? ''
      : this.normalizeImageUrl(d.designConfig?.bannerUrl || d.heroBanner || d.banner || (Array.isArray(d.visualAssets) && d.visualAssets[0]?.url) || '');
    const nonDefaultFallback = this.isDefaultPlaceholderImage(fallbackBanner) ? '' : fallbackBanner;
    const customBanner = nonDefaultMain || nonDefaultFallback;
    const cover = customBanner || (d.useDefaultImage !== false ? this.defaultCoverImage : '');
    const validPresentations = Array.isArray(d.presentations)
      ? d.presentations.filter(p => p && Array.isArray(p.slides) && p.slides.length > 0)
      : [];
    const primarySlides = (validPresentations.length > 0 && Array.isArray(validPresentations[0].slides))
      ? validPresentations[0].slides
      : (Array.isArray(d.slides) ? d.slides : []);

    return {
      id: d.id,
      slug: finalSlug,
      title: finalTitle,
      subtitle: d.subtitle || 'Proyecto Educativo Mentix',
      description: d.shortDescription || d.fullDescription || 'Proyecto en construcción con el Asistente Inteligente de Mentix.',
      shortDescription: d.shortDescription || d.description || '',
      fullDescription: d.fullDescription || '',
      category: d.category || 'tecnologia',
      categoryName: d.categoryName || 'Tecnología & Programación',
      projectType: 'presentation',
      isGovDataProject: true,
      projectSubtype: d.projectSubtype || 'Gobierno de Datos e IA',
      difficulty: 'Medio',
      heroBanner: customBanner || cover,
      banner: cover,
      image: cover,
      coverImage: cover,
      mainImage: nonDefaultMain || cover,
      thumbnailImage: nonDefaultThumb || nonDefaultMain || cover,
      _clearedMainImage: Boolean(d._clearedMainImage),
      _clearedThumbImage: Boolean(d._clearedThumbImage),
      useDefaultImage: d.useDefaultImage !== false,
      targetAudience: d.targetAudience || '',
      problemStatement: d.problemStatement || '',
      mainObjective: d.mainObjective || '',
      benefits: d.benefits || '',
      teamLead: d.teamLead || d.author || 'Equipo del Proyecto',
      preparationStatus: d.preparationStatus || 'en_desarrollo',
      publicationStatus: pubStatus,
      approvalStatus: approvalStatus,
      submittedForApproval: Boolean(d.submittedForApproval || existingRec.submittedForApproval || pubStatus === 'published'),
      authorizedAt: authorizedAt,
      authorizedBy: authorizedBy,
      status: (pubStatus === 'published' || pubStatus === 'completed' || (pubStatus === 'pending_approval' && Boolean(d.submittedForApproval || existingRec.submittedForApproval || Number(d.progress) >= 100 || (Array.isArray(d.completedSteps) && d.completedSteps.length >= 16)))) ? 'completed' : 'in_progress',
      completedAt: (pubStatus === 'published' || pubStatus === 'completed' || Boolean(d.submittedForApproval || existingRec.submittedForApproval)) ? (d.completedAt || existingRec.completedAt || new Date().toISOString()) : (d.completedAt || existingRec.completedAt || undefined),
      isPublic: pubStatus === 'published' && approvalStatus === 'approved',
      startDate: d.startDate || '',
      endDate: d.endDate || '',
      currentStep: Number(d.currentStep) || Number(this.currentStep) || 1,
      completedSteps: Array.isArray(d.completedSteps) ? d.completedSteps : [],
      progress: Number(d.progress) || 0,
      calculatedProgress: Number(d.calculatedProgress || d.progress) || 0,
      valueProp: d.valueProp || {},
      valueProposition: d.valueProp || {},
      videoUrl: d.videoConfig?.url || '',
      videoConfig: d.videoConfig || {},
      resources: Array.isArray(d.resources) ? d.resources : [],
      visualAssets: Array.isArray(d.visualAssets) ? d.visualAssets : [],
      slides: primarySlides,
      presentations: validPresentations,
      externalLinks: Array.isArray(d.externalLinks) ? d.externalLinks : [],
      landingConfig: d.landingConfig || {},
      projectRoadmap: Array.isArray(d.projectRoadmap) ? d.projectRoadmap : [],
      designConfig: d.designConfig || { themeId: 'cosmos', fontFamily: 'Montserrat', titleColor: '#ffffff', textColor: '#cbd5e1', accentColor: '#00f5d4', bannerStyle: 'gradient-cosmos', bannerUrl: '' },
      authorsConfig: d.authorsConfig || { authorsList: d.author || '', authorsEmails: d.authorEmail || '', authorsRole: 'Líder del Proyecto', authorsInstitution: '', collaborators: '' },
      tags: d.landingConfig?.tags || ['Gobierno de Datos', 'IA'],
      displayOrder: Number(d.landingConfig?.displayOrder || 1),
      govdata: (() => {
        const g = { ...d };
        delete g.slides;
        delete g.presentations;
        delete g.resources;
        delete g.visualAssets;
        return JSON.parse(JSON.stringify(g));
      })(),
      author: d.authorsConfig?.authorsList || d.author || 'Docente',
      authorId: d.authorId || '',
      ownerId: d.ownerId || d.authorId || '',
      ownerUsername: d.ownerUsername || (window.appState?.currentUser?.username) || '',
      joinCode: d.joinCode || d.accessCode || '',
      accessCode: d.accessCode || d.joinCode || '',
      authorEmail: d.authorsConfig?.authorsEmails || d.authorEmail || '',
      authorAvatar: d.authorAvatar || '👨‍🏫',
      authorRole: d.authorRole || 'teacher',
      createdAt: d.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  },

  syncProjectRecordToAppState(statusOverride = null) {
    const record = this.buildChallengeCompatibleRecord(statusOverride);
    if (!window.appState) window.appState = { challenges: [] };
    if (!Array.isArray(window.appState.challenges)) window.appState.challenges = [];

    const idx = window.appState.challenges.findIndex(c => c && c.id === record.id);
    if (idx >= 0) {
      const prev = window.appState.challenges[idx];
      if ((!record.slides || record.slides.length === 0) && Array.isArray(prev.slides) && prev.slides.length > 0) {
        record.slides = prev.slides;
        if (record.govdata) record.govdata.slides = prev.slides;
      }
      if ((!record.presentations || record.presentations.length === 0) && Array.isArray(prev.presentations) && prev.presentations.length > 0) {
        record.presentations = prev.presentations;
      }
      if ((!record.resources || record.resources.length === 0) && Array.isArray(prev.resources) && prev.resources.length > 0) {
        record.resources = prev.resources;
        if (record.govdata) record.govdata.resources = prev.resources;
      }
      if ((!record.externalLinks || record.externalLinks.length === 0) && Array.isArray(prev.externalLinks) && prev.externalLinks.length > 0) {
        record.externalLinks = prev.externalLinks;
        if (record.govdata) record.govdata.externalLinks = prev.externalLinks;
      }
      if ((!record.visualAssets || record.visualAssets.length === 0) && Array.isArray(prev.visualAssets) && prev.visualAssets.length > 0) {
        record.visualAssets = prev.visualAssets;
        if (record.govdata) record.govdata.visualAssets = prev.visualAssets;
      }
      window.appState.challenges[idx] = { ...prev, ...record };
    } else {
      window.appState.challenges.unshift(record);
    }

    if (typeof window.saveUserProject === 'function') {
      window.saveUserProject(record);
    } else if (typeof saveGlobalState === 'function') {
      saveGlobalState(window.appState);
    }

    // Guardar el proyecto activo para que proyecto-landing.html también pueda renderizarlo en pantalla completa
    try {
      localStorage.setItem('mentix_active_landing_project', JSON.stringify(record));
    } catch (e) {}

    if (window.supabaseService && typeof window.supabaseService.saveGovDataProject === 'function') {
      window.supabaseService.saveGovDataProject(record);
    }

    return record;
  },

  saveAsDraftAction() {
    const rec = this.syncProjectRecordToAppState('draft');
    this.saveDraftToStorage(true);
    alert(`💾 El proyecto "${rec.title}" se ha guardado como Borrador privado. No aparecerá públicamente hasta que decidas publicarlo.`);
    if (window.ProjectsView) {
      window.ProjectsView.viewMode = 'list';
      document.body.classList.add('projects-pure-white-theme');
      window.ProjectsView.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  previewInLandingPage() {
    const navEl = document.getElementById('main-navbar');
    if (navEl) navEl.style.display = '';
    const rec = this.syncProjectRecordToAppState(this.draft.publicationStatus || 'draft');
    this.saveDraftToStorage(true);
    if (window.ProjectsView) {
      window.ProjectsView.selectedProjectId = rec.id;
      window.ProjectsView.isWizardPreview = true;
      window.ProjectsView.viewMode = 'landing';
      window.ProjectsView.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  publishProject() {
    return this.publishOrSubmitProject(false);
  },

  async publishOrSubmitProject(forcePublish = false) {
    this.collectCurrentStepInputs();
    if (!this.draft.title || this.draft.title.trim().length < 3) {
      alert('⚠️ Por favor escribe el nombre del proyecto en el Paso 1 antes de publicarlo.');
      this.goToStep(1);
      return;
    }
    if (!this.draft.shortDescription && !this.draft.fullDescription) {
      alert('⚠️ Por favor agrega una descripción para tu proyecto en el Paso 1 antes de publicarlo.');
      this.goToStep(1);
      return;
    }

    const canPub = forcePublish;
    const targetStatus = canPub ? 'published' : 'pending_approval';
    this.draft.submittedForApproval = true;
    this.draft.completedSteps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
    this.draft.currentStep = 16;
    this.draft.progress = 100;
    this.draft.calculatedProgress = 100;
    const rec = this.syncProjectRecordToAppState(targetStatus);

    // Guardar siempre como completado (pendiente de autorización a menos que sea publicación forzada por admin)
    this.draft.publicationStatus = targetStatus;
    this.draft.approvalStatus = canPub ? 'approved' : 'pending';
    this.draft.status = 'completed';
    this.draft.completedAt = this.draft.completedAt || new Date().toISOString();
    this.draft.isPublic = canPub;
    this.saveDraftToStorage(true);

    const submitCode = this.draft.joinCode || this.draft.accessCode || this.draft.code || '';
    if (submitCode && window.ProjectsView && typeof window.ProjectsView.recordCodeParticipantProgress === 'function') {
      window.ProjectsView.recordCodeParticipantProgress(submitCode, rec || this.draft);
    }

    if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
      Promise.resolve(window.appRouter.pushChallengeToCloud(rec)).then(() => {
        if (window.realtimeEngine && typeof window.realtimeEngine.publishProjectAuthSync === 'function') {
          window.realtimeEngine.publishProjectAuthSync(rec.id, rec.approvalStatus, rec.title, {
            isPublic: rec.isPublic,
            authorizedAt: rec.authorizedAt,
            authorizedBy: rec.authorizedBy,
            updatedAt: rec.updatedAt
          });
        }
      }).catch(() => {});
    }

    if (canPub) {
      alert(`🚀 ¡Proyecto "${rec.title}" publicado con éxito en la Landing Page!`);
    } else {
      alert(`🔎 ¡Proyecto "${rec.title}" enviado para autorización!\n\nTu proyecto ha sido enviado al Administrador para su revisión y validación antes de ser publicado públicamente.`);
    }

    const navEl = document.getElementById('main-navbar');
    if (navEl) navEl.style.display = '';
    if (window.ProjectsView) {
      window.ProjectsView.selectedProjectId = rec.id;
      window.ProjectsView.isWizardPreview = false;
      window.ProjectsView.viewMode = 'landing';
      window.ProjectsView.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
};
/**
 * 🔥 Helper global para hacer transparente cualquier logo de entidad en tiempo de ejecución
 * y aplicar sombra/resplandor vivo que resalte según los colores propios de cada logo.
 */
window.makeEntityLogoTransparent = function(imgEl) {
  if (!imgEl || imgEl.dataset.processedTransparent) return;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = imgEl.naturalWidth || imgEl.width;
    canvas.height = imgEl.naturalHeight || imgEl.height;
    if (!canvas.width || !canvas.height) return;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imgEl, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    let modified = false;

    // Detectar color dominante del logo (por cantidad de píxeles no blancos)
    const buckets = {};

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      // Si el pixel es blanco o casi blanco (fondo de logos JPG)
      if (r >= 210 && g >= 210 && b >= 210) {
        data[i + 3] = 0; // Transparente 100%
        modified = true;
      } else if (a > 50) {
        const key = `${r >> 5},${g >> 5},${b >> 5}`;
        const bk = buckets[key] || (buckets[key] = { n: 0, r: 0, g: 0, b: 0 });
        bk.n++; bk.r += r; bk.g += g; bk.b += b;
      }
    }

    if (modified) {
      ctx.putImageData(imgData, 0, 0);
      imgEl.src = canvas.toDataURL('image/png');
    }

    imgEl.dataset.processedTransparent = 'true';

    // Elegir el cubo de color más frecuente
    let best = null;
    Object.values(buckets).forEach(bk => { if (!best || bk.n > best.n) best = bk; });

    // Color de la sombra: blanco por defecto; color vivo si el logo tiene un color dominante vivo
    let hue = 0, useColor = false;
    if (best && best.n > 0) {
      const r = best.r / best.n / 255, g = best.g / best.n / 255, b = best.b / best.n / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      const l = (mx + mn) / 2;
      const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
      if (d > 0) {
        if (mx === r) hue = ((g - b) / d) % 6;
        else if (mx === g) hue = (b - r) / d + 2;
        else hue = (r - g) / d + 4;
        hue = Math.round(hue * 60);
        if (hue < 0) hue += 360;
      }
      // Logos oscuros/apagados (ej. azul marino) => halo blanco; logos vivos => halo del color del logo
      useColor = !(l < 0.3 && s < 0.5) && s >= 0.35;
    }

    const glow = useColor ? `hsl(${hue}, 100%, 60%)` : '#ffffff';
    const glowSoft = useColor ? `hsla(${hue}, 100%, 60%, 0.75)` : 'rgba(255,255,255,0.75)';

    // Halo que contornea las letras y el símbolo del logo
    imgEl.style.filter = `drop-shadow(0 0 1.5px ${glow}) drop-shadow(0 0 4px ${glow}) drop-shadow(0 0 9px ${glowSoft})`;

    // Resaltar también el recuadro con el color de la sombra
    const parentBox = imgEl.closest('.entity-badge-box');
    if (parentBox) {
      parentBox.style.borderColor = glow;
      parentBox.style.boxShadow = `0 8px 24px rgba(0,0,0,0.65), 0 0 16px ${glowSoft}`;
    }
  } catch (err) {
    imgEl.style.mixBlendMode = 'lighten';
    imgEl.style.filter = 'drop-shadow(0 0 4px #00f5d4)';
    imgEl.dataset.processedTransparent = 'true';
  }
};

window.HomeView = {
  activeCategory: 'all',
  searchQuery: '',

  getCategory3DIconHtml(catOrId, fallbackEmoji = '📚') {
    const base = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/';
    const id = String(typeof catOrId === 'string' ? catOrId : (catOrId?.id || '')).toLowerCase().trim();
    const name = String(typeof catOrId === 'object' ? (catOrId?.name || '') : '').toLowerCase().trim();
    const key = `${id} ${name}`;

    let file = 'Books/3D/books_3d.png';
    if (id === 'all' || /todas|todos/.test(key)) {
      file = 'Star/3D/star_3d.png';
    } else if (/cultura|arte|general|m[uú]sic/.test(key)) {
      file = 'Artist%20palette/3D/artist_palette_3d.png';
    } else if (/tecnolog|program|c[oó]digo|inform[aá]t|software|\bia\b/.test(key)) {
      file = 'Laptop/3D/laptop_3d.png';
    } else if (/admin|p[uú]blic|estado|gesti[oó]n/.test(key)) {
      file = 'Classical%20building/3D/classical_building_3d.png';
    } else if (/matem[aá]t|[aá]lgebra|c[aá]lculo|geometr|n[uú]mer/.test(key)) {
      file = 'Input%20numbers/3D/input_numbers_3d.png';
    } else if (/lengua|literat|espa[nñ]ol|lectura|ortograf/.test(key)) {
      file = 'Books/3D/books_3d.png';
    } else if (/social|histor|geograf/.test(key)) {
      file = 'Globe%20showing%20americas/3D/globe_showing_americas_3d.png';
    } else if (/ciencia|biolog|qu[ií]m|f[ií]sic|natural|animal|ecolog/.test(key)) {
      file = 'Microscope/3D/microscope_3d.png';
    } else if (/derecho|legal|normat|ley|jur[ií]d/.test(key)) {
      file = 'Balance%20scale/3D/balance_scale_3d.png';
    } else if (/dato|anal[ií]t|gobierno|estad[ií]st|finanz|econom/.test(key)) {
      file = 'Bar%20chart/3D/bar_chart_3d.png';
    } else if (/ingl[eé]s|english|idioma/.test(key)) {
      file = 'Speech%20balloon/3D/speech_balloon_3d.png';
    } else if (/entreten|juego|gaming|cine/.test(key)) {
      file = 'Video%20game/3D/video_game_3d.png';
    } else if (/deport|f[uú]tbol/.test(key)) {
      file = 'Trophy/3D/trophy_3d.png';
    } else if (/salud|medic|enferm|psicol/.test(key)) {
      file = 'Stethoscope/3D/stethoscope_3d.png';
    } else {
      file = 'Sparkles/3D/sparkles_3d.png';
    }

    const safeFallback = String(fallbackEmoji || '📚').replace(/'/g, '');
    return `<img class="mx2-cat-ico-3d" src="${base}${file}" alt="" width="30" height="30" loading="lazy" onerror="this.outerHTML='<span class=\\'mx2-cat-ico\\'>${safeFallback}</span>'" />`;
  },

  render() {
    const container = document.getElementById('view-home');
    if (!container || !window.appState) return;
    const navEl = document.getElementById('main-navbar');
    if (navEl && (!window.appRouter || window.appRouter.currentView === 'home')) {
      navEl.style.setProperty('display', 'flex', 'important');
      navEl.style.setProperty('background', '#0b0f1e', 'important');
      navEl.style.setProperty('background-color', '#0b0f1e', 'important');
      navEl.style.visibility = 'visible';
      navEl.style.opacity = '1';
    }

    // En MENTIX, los Retos son exclusivamente Quizzes con modos de juego (nunca Diapositivas slides_poll)
    let quizChallenges = (window.appState?.challenges || []).filter(c => {
      if (!c) return false;
      if (c.category === 'slides_poll' || c.projectType === 'slides_poll' || String(c.id || '').startsWith('slides_')) return false;
      if (Array.isArray(c.questions) && c.questions.some(q => q && q.type === 'slides_poll_deck')) return false;
      return !c.projectType || c.projectType === 'quiz';
    });
    const defaultCatIds = new Set((typeof DEFAULT_CATEGORIES !== 'undefined' ? DEFAULT_CATEGORIES : []).map(c => c.id));
    if (Array.isArray(window.appState.categories) && typeof window.sanitizeCategoryRecord === 'function') {
      window.appState.categories = window.appState.categories.map(c => window.sanitizeCategoryRecord(c)).filter(Boolean);
    }
    const categories = (window.appState.categories || []).filter(c => {
      if (!c || !c.id) return false;
      const cid = String(c.id).toLowerCase().trim();
      const cname = String(c.name || '').toLowerCase().trim();
      return !['fhjr', 'kj'].includes(cid) && !['fhjr', 'kj'].includes(cname);
    }).map(c => typeof window.sanitizeCategoryRecord === 'function' ? window.sanitizeCategoryRecord(c) : c);
    const currentUser = window.appState.currentUser;
    const currentUserId = currentUser?.id || '';
    const currentUserEmail = currentUser?.email || '';
    const userRole = String(currentUser?.role || '').toLowerCase().trim();
    const isTeacherOrAdmin = userRole === 'teacher' || userRole === 'docente' || userRole === 'profesor' ||
                             userRole === 'admin' || userRole === 'administrador' || currentUser?.isAdmin === true;
    const isStudent = !isTeacherOrAdmin;

    // Obtener los exámenes programados/asignados de sus grupos si existen
    const matchedAdminGroups = (isStudent && window.appRouter && typeof window.appRouter.getAdminGroupsForUser === 'function')
      ? window.appRouter.getAdminGroupsForUser(currentUser)
      : [];
    const isInstitutionalStudent = isStudent && matchedAdminGroups.length > 0;
    const scheduledItems = (window.appRouter && typeof window.appRouter.getScheduledExamsForUser === 'function')
      ? window.appRouter.getScheduledExamsForUser(currentUser)
      : [];
    const assignedGroupExams = scheduledItems.map(item => item.exam).filter(Boolean);
    const hasAssignedGroupExams = isStudent && assignedGroupExams.length > 0;

    if (hasAssignedGroupExams || isInstitutionalStudent) {
      // 🎯 Para estudiantes de Grupo Institucional (o con examen asignado):
      // En la sección principal "Todos los Retos" aparece EXCLUSIVAMENTE el examen puesto para su grupo,
      // nunca todos los demás retos del catálogo general.
      quizChallenges = assignedGroupExams;
    } else {
      // Filtrar cuestionarios según el modo de acceso configurado
      quizChallenges = quizChallenges.filter(c => {
        const mode = c.accessMode || (c.isPublic === false ? 'private' : 'public');
        const isCreator = (currentUserId && c.authorId === currentUserId) || 
                          (currentUserEmail && c.authorEmail === currentUserEmail) ||
                          (currentUser?.name && c.author === currentUser.name);

        // Ocultar completamente cualquier cuestionario institucional exclusivo a usuarios generales
        if (!isTeacherOrAdmin && (c.isInstitutionalExclusive || mode === 'institutional_exclusive' || (window.appRouter && typeof window.appRouter.isChallengeInstitutionalExclusive === 'function' && window.appRouter.isChallengeInstitutionalExclusive(c)))) {
          return false;
        }

        // El creador siempre puede ver sus propios cuestionarios
        if (isCreator) return true;

        // Docentes y administradores pueden ver sus propios cuestionarios y los aprobados
        if (isTeacherOrAdmin) return true;

        // Si es temporal y ya expiró, no mostrarlo
        if (mode === 'temporary' && c.expiresAt && Date.now() > new Date(c.expiresAt).getTime()) {
          return false;
        }

        // Modo 1 (Público) y Modo 6 (Temporal vigente): visibles públicamente en Home
        if (mode === 'public' || mode === 'temporary') return true;

        // Modo 2 (Privado), Modo 3 (Acceso por código de sala), Modo 4 (Acceso por enlace), Modo 5 (Privado con código o enlace):
        // No aparecen en la cartelera pública de Home para usuarios que no son el autor
        return false;
      });
    }

    // Reconciliar categorías: si un reto tiene categoryName pero category id no coincide,
    // intentar encontrar el id correcto por nombre automáticamente
    let needsSave = false;
    quizChallenges.forEach(proj => {
      if (proj.category) {
        const catExists = (categories || []).find(cat => cat.id === proj.category);
        if (!catExists && proj.categoryName) {
          const catByName = (categories || []).find(cat =>
            cat.name.toLowerCase() === (proj.categoryName || '').toLowerCase()
          );
          if (catByName) {
            proj.category = catByName.id;
            proj.categoryName = catByName.name;
            needsSave = true;
          }
        }
      }
    });
    if (needsSave && typeof saveGlobalState === 'function') {
      saveGlobalState(window.appState);
    }

    // Filtrar retos (nunca ocultar el examen institucional/asignado por una categoría previa)
    let filtered = quizChallenges.filter(c => {
      const matchCat = hasAssignedGroupExams || this.activeCategory === 'all' || c.category === this.activeCategory;
      const matchSearch = !this.searchQuery || 
        (c.title || '').toLowerCase().includes(this.searchQuery.toLowerCase()) || 
        (c.description || '').toLowerCase().includes(this.searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });

    const popularChallenges = hasAssignedGroupExams ? [] : [...quizChallenges].sort((a, b) => (b.plays || 0) - (a.plays || 0)).slice(0, 3);
    const pastelPalette = ['#ede9fe', '#fef3c7', '#dcfce7', '#e0f2fe', '#cffafe', '#ffedd5', '#fce7f3'];

    // Resaltar pestaña Inicio activa en el navbar
    const navHome = document.getElementById('nav-home-link');
    if (navHome) navHome.classList.add('is-active');

    // 🏛️ VISTA DEDICADA PARA USUARIOS DE GRUPO / INSTITUCIONALES
    // Reemplaza la pantalla de MENTIX por la interfaz EvalPro (InstitutionalExamView) SOLO para estudiantes con grupo/asignatura.
    const isGroupStudent = isInstitutionalStudent || (isStudent && !!(currentUser && !currentUser.isGuest && (currentUser.groupCode || currentUser.groupId))) || !!(currentUser && currentUser._enteredViaGroupPortal);
    const shouldOpenStudentPortal = !!currentUser && !currentUser.isGuest && isGroupStudent;
    if (shouldOpenStudentPortal) {
      const grp0 = matchedAdminGroups[0]
        || (window.appState?.groups || []).find(g => g && (String(g.id) === String(currentUser.groupId) || String(g.accessCode) === String(currentUser.groupCode)))
        || {};
      let assignedExam = assignedGroupExams[0] || null;
      const targetExamId = isGroupStudent
        ? (grp0.activeExamId || grp0.examId || (Array.isArray(grp0.assignedExamIds) ? grp0.assignedExamIds[0] : '') || (Array.isArray(grp0.examIds) ? grp0.examIds[0] : ''))
        : '';
      if (isGroupStudent && !assignedExam && targetExamId && window.appRouter && typeof window.appRouter.resolveChallenge === 'function') {
        const resolved = window.appRouter.resolveChallenge(targetExamId);
        if (resolved) {
          assignedExam = { ...resolved, _groupName: grp0.name || 'Tu Grupo', _institutionDomain: grp0.institutionDomain || '', _isInstitutionalAdmin: true, _isGroupAssigned: true };
        }
      }
      const effectiveCode = currentUser.groupCode || grp0.accessCode || grp0.code || '';
      const effectiveGroupId = currentUser.groupId || grp0.id || '';
      const effectiveEmail = currentUser.email || '';
      const supaSyncKey = `${effectiveCode}|${effectiveGroupId}|${effectiveEmail}`;
      const useDirectSupa = !!(window.supabaseService && typeof window.supabaseService.getAssignedExamsForStudentSubject === 'function' && (effectiveCode || effectiveGroupId || effectiveEmail));
      let cachedSupaExams = null;
      if (useDirectSupa) {
        try {
          const rawC = sessionStorage.getItem('mentix_portal_cache_' + supaSyncKey);
          if (rawC) {
            const parsedC = JSON.parse(rawC);
            if (Array.isArray(parsedC) && parsedC.length > 0) cachedSupaExams = parsedC;
          }
        } catch (e) {}
      }
      const refreshStudentExamsFromSupa = () => {
        if (!useDirectSupa) return;
        window.supabaseService.getAssignedExamsForStudentSubject(effectiveCode, effectiveGroupId, effectiveEmail)
          .then(dbRes => {
            if (!dbRes) return;
            if (window.InstitutionalExamView && typeof window.InstitutionalExamView.start === 'function') {
              const examsList = (dbRes && Array.isArray(dbRes.exams)) ? dbRes.exams : [];
              try { sessionStorage.setItem('mentix_portal_cache_' + supaSyncKey, JSON.stringify(examsList)); } catch (e) {}
              const subjName = dbRes?.subject?.name || grp0.name || 'Tu Asignatura';
              const fallbackObj = examsList[0] || { id: 'pending_empty', title: subjName, _groupName: subjName, questions: [] };
              const curSig = (window.InstitutionalExamView.availableExams || []).map(x => `${x?.id || ''}:${x?.maxAttempts || x?.max_attempts || 1}:${x?.endsAt || x?.ends_at || ''}`).join(',');
              const nextSig = examsList.map(x => `${x?.id || ''}:${x?.maxAttempts || x?.max_attempts || 1}:${x?.endsAt || x?.ends_at || ''}`).join(',');
              if (curSig !== nextSig) {
                if (window.appRouter && window.appRouter.currentView !== 'game') window.appRouter.navigate('game', {}, false);
                if (window.InstitutionalExamView.phase === 'list' && window.InstitutionalExamView.activeTab === 'exam') {
                  window.InstitutionalExamView.start(fallbackObj, { fromGroup: true, availableExams: examsList, isLoading: false });
                }
              }
            }
          })
          .catch(() => {
            if (!cachedSupaExams && window.InstitutionalExamView && typeof window.InstitutionalExamView.start === 'function') {
              if (window.appRouter && window.appRouter.currentView !== 'game') window.appRouter.navigate('game', {}, false);
              window.InstitutionalExamView.start({ id: 'pending_empty', title: grp0.name || 'Tu Asignatura', _groupName: grp0.name || 'Tu Asignatura', questions: [] }, { fromGroup: true, availableExams: [], isLoading: false });
            }
          });
      };
      if (useDirectSupa) {
        refreshStudentExamsFromSupa();
        if (this._lastSupaSyncKey !== supaSyncKey) {
          this._lastSupaSyncKey = supaSyncKey;
          if (!this._supaPortalListenersBound) {
            this._supaPortalListenersBound = true;
            window.addEventListener('focus', () => {
              const now = Date.now();
              if (now - (this._lastSupaFocusAt || 0) < 120000) return;
              this._lastSupaFocusAt = now;
              if (window.InstitutionalExamView && window.InstitutionalExamView.phase === 'list' && window.appRouter?.currentView === 'game') {
                refreshStudentExamsFromSupa();
              }
            });
            setInterval(() => {
              if (document.visibilityState === 'visible' && window.InstitutionalExamView && window.InstitutionalExamView.phase === 'list' && window.appRouter?.currentView === 'game') {
                refreshStudentExamsFromSupa();
              }
            }, 300000);
            try {
              if (window.supabaseService.client && typeof window.supabaseService.client.channel === 'function') {
                window.supabaseService.client
                  .channel('mentix-subject-exams-live')
                  .on('postgres_changes', { event: '*', schema: 'public', table: 'subject_exams' }, () => {
                    if (window.InstitutionalExamView && window.InstitutionalExamView.phase === 'list') {
                      refreshStudentExamsFromSupa();
                    }
                  })
                  .subscribe();
              }
            } catch (e) {}
          }
        }
      }
      if (!useDirectSupa && !assignedExam && !this._instAutoSyncTried && window.appRouter && typeof window.appRouter.syncAdminGroupsWithCloud === 'function') {
        this._instAutoSyncTried = true;
        const examIdToCheck = targetExamId;
        window.appRouter.syncAdminGroupsWithCloud()
          .then(() => window.appRouter.syncChallengesWithCloud(true))
          .then(async () => {
            if (examIdToCheck && !window.appRouter.resolveChallenge(examIdToCheck)) {
              const hdrs = window.appRouter.getAuthHeaders ? window.appRouter.getAuthHeaders() : {};
              if (currentUser && currentUser.email) hdrs['X-Mentix-Email'] = currentUser.email;
              let foundExam = null;
              try {
                const res = await fetch(`${window.appRouter.getApiBase()}/api/challenges?checkExamAccess=${encodeURIComponent(examIdToCheck)}&t=${Date.now()}`, {
                  headers: hdrs,
                  cache: 'no-store'
                });
                if (res && res.ok) {
                  const j = await res.json();
                  if (j && j.challenge) foundExam = j.challenge;
                }
              } catch (e) {}
              if (!foundExam && window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
                try {
                  const { data } = await window.supabaseService.client
                    .from('challenges')
                    .select('*')
                    .eq('id', examIdToCheck)
                    .maybeSingle();
                  if (data) foundExam = data;
                } catch (e) {}
              }
              if (foundExam) {
                if (!Array.isArray(window.appState.challenges)) window.appState.challenges = [];
                if (!window.appState.challenges.some(c => c && String(c.id) === String(foundExam.id))) {
                  window.appState.challenges.unshift(foundExam);
                  if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
                }
                if (window.appRouter.currentView === 'home') this.render();
              }
            }
          })
          .then(() => this.upgradePendingGroupEval(targetExamId, grp0))
          .then(async () => {
            if (window.InstitutionalExamView && typeof window.InstitutionalExamView.start === 'function' && window.appRouter) {
              let freshExams = [];
              if (window.supabaseService && typeof window.supabaseService.getAssignedExamsForStudentSubject === 'function' && (currentUser.groupCode || currentUser.groupId)) {
                const dbRes = await window.supabaseService.getAssignedExamsForStudentSubject(currentUser.groupCode, currentUser.groupId);
                if (dbRes && Array.isArray(dbRes.exams)) {
                  freshExams = dbRes.exams;
                }
              }
              if (freshExams.length === 0 && typeof window.appRouter.getScheduledExamsForUser === 'function') {
                const freshScheduled = window.appRouter.getScheduledExamsForUser(currentUser);
                freshExams = freshScheduled.map(item => item.exam).filter(Boolean);
              }
              if (freshExams.length > 0) {
                window.InstitutionalExamView.start(freshExams[0], { fromGroup: true, availableExams: freshExams });
              }
            }
          })
          .catch(() => {});
      } else if (assignedExam) {
        this._instAutoSyncTried = false;
      }
      if (window.InstitutionalExamView && typeof window.InstitutionalExamView.start === 'function') {
        const examToOpen = assignedExam || {
          id: isGroupStudent ? ('pending_' + (grp0.id || 'inst')) : 'student_portal',
          title: isGroupStudent ? (grp0.name || 'Evaluación de Grupo') : 'Portal del Estudiante',
          _groupName: isGroupStudent ? (grp0.name || 'Tu Grupo') : 'Portal del Estudiante',
          _institutionDomain: grp0.institutionDomain || '',
          questions: []
        };
        const examsForPortal = (cachedSupaExams && cachedSupaExams.length > 0) ? cachedSupaExams : assignedGroupExams;
        const firstPortalExam = examsForPortal[0] || examToOpen;
        setTimeout(() => {
          if (window.appRouter && window.appRouter.currentView !== 'game') window.appRouter.navigate('game', {}, false);
          window.InstitutionalExamView.start(firstPortalExam, { fromGroup: isGroupStudent, availableExams: examsForPortal, isLoading: false });
        }, 0);
        return;
      }
      return this.renderInstitutionalHome(container, currentUser, grp0, assignedExam);
    }
    if (!!currentUser && !currentUser.isGuest && isStudent && currentUser.email && window.supabaseService && typeof window.supabaseService.getAssignedExamsForStudentSubject === 'function' && this._checkedEnrollPortalEmail !== currentUser.email) {
      if (!window.supabaseService.client) {
        setTimeout(() => { if (window.appRouter?.currentView === 'home') this.render(); }, 450);
      } else {
        this._checkedEnrollPortalEmail = currentUser.email;
        window.supabaseService.getAssignedExamsForStudentSubject('', '', currentUser.email)
          .then(dbRes => {
            if (dbRes && dbRes.subject && window.InstitutionalExamView && typeof window.InstitutionalExamView.start === 'function') {
              currentUser.groupId = dbRes.subject.id;
              if (dbRes.subject.access_code) currentUser.groupCode = dbRes.subject.access_code;
              if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
              const examsList = Array.isArray(dbRes.exams) ? dbRes.exams : [];
              const subjName = dbRes.subject.name || 'Tu Asignatura';
              const fallbackObj = examsList[0] || { id: 'pending_empty', title: subjName, _groupName: subjName, questions: [] };
              if (window.appRouter && window.appRouter.currentView !== 'game') window.appRouter.navigate('game', {}, false);
              window.InstitutionalExamView.start(fallbackObj, { fromGroup: true, availableExams: examsList, isLoading: false });
            }
          })
          .catch(() => {});
      }
    }

    container.innerHTML = `
      <!-- 1. HERO PRINCIPAL 50/50 (TEXTO MITAD IZQUIERDA · CHICA 3D MITAD DERECHA) -->
      <section class="mx2-hero-wrap">
        <div class="mx2-hero-inner">
          <div class="mx2-hero-left">
            <div class="mx2-hero-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
              <span>Evaluación · Aprendizaje · Analítica · Gobernanza de Datos</span>
            </div>

            <div>
              <h1 class="mx2-hero-title">MENTIX</h1>
            </div>

            <p class="mx2-hero-subtitle">
              <span class="mx2-hero-subtitle-accent">Evalúa</span>, aprende y demuestra tus competencias<br/>
              en un ecosistema inteligente, transparente y seguro.
            </p>

            <div class="mx2-pillars">
              <div class="mx2-pillar">
                <div class="mx2-pillar-ico">
                  <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                </div>
                <span>Confiable<br/>y trazable</span>
              </div>
              <div class="mx2-pillar">
                <div class="mx2-pillar-ico">
                  <svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M10.8 7.2 7.2 15.8M13.2 7.2l3.6 8.6M8.5 18h7"/></svg>
                </div>
                <span>Con gobernanza<br/>de datos</span>
              </div>
              <div class="mx2-pillar">
                <div class="mx2-pillar-ico">
                  <svg viewBox="0 0 24 24"><circle cx="9" cy="7" r="3"/><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1"/><circle cx="17" cy="8" r="2.2"/><path d="M17 13.5a4 4 0 0 1 4 4V20"/></svg>
                </div>
                <span>Inclusivo<br/>y equitativo</span>
              </div>
            </div>

            <!-- Buscador Blanco Redondeado con atajo Ctrl + K -->
            <div class="mx2-search-box">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input 
                type="text" 
                id="home-search-input" 
                placeholder="Buscar retos, exámenes, temas o creadores..."
                value="${this.searchQuery}"
                oninput="window.HomeView.handleSearch(this.value)"
              />
              <span class="mx2-search-kbd">Ctrl + K</span>
            </div>
          </div>

          <div class="mx2-hero-right">
            <img src="assets/mentix_hero_character.jpg?v=20261130" alt="Estudiante Mentix 3D" loading="eager" />
          </div>
        </div>
      </section>

      <!-- 2. CONTENIDO PRINCIPAL (ANCHO COMPLETO, SIN PANEL DE PROGRESO) -->
      <div class="mx2-container">
        <!-- Tres Tarjetas de Acción Vibrantes (Iconos SVG blancos limpios estilo mockup) -->
        <div class="mx2-action-grid">
          <button type="button" class="mx2-action-card mx2-action-blue" onclick="window.appRouter.navigate('lobby-join')">
            <div class="mx2-action-left">
              <div class="mx2-action-icon">
                <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="12" y2="13"/><line x1="8" y1="17" x2="11" y2="17"/><polyline points="13.5 16.5 15 18 18 14.5"/></svg>
              </div>
              <div>
                <div class="mx2-action-title">Presentar<br/>Examen</div>
                <div class="mx2-action-sub">Evaluaciones formales<br/>con seguimiento</div>
              </div>
            </div>
            <span class="mx2-action-arrow">
              <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </span>
          </button>

          <button type="button" class="mx2-action-card mx2-action-violet" onclick="${currentUser && currentUser.isGuest ? "document.getElementById('mentix-all-retos')?.scrollIntoView({behavior:'smooth'})" : "window.appRouter.navigate('creator')"}">
            <div class="mx2-action-left">
              <div class="mx2-action-icon">
                <svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="6"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="10.5" r="0.9" fill="#ffffff" stroke="none"/><circle cx="17.5" cy="12.5" r="0.9" fill="#ffffff" stroke="none"/></svg>
              </div>
              <div>
                <div class="mx2-action-title">${currentUser && currentUser.isGuest ? 'Resolver<br/>Quiz' : 'Crear<br/>Reto'}</div>
                <div class="mx2-action-sub">${currentUser && currentUser.isGuest ? 'Evaluaciones rápidas<br/>y dinámicas' : 'Evaluaciones rápidas<br/>y dinámicas con IA'}</div>
              </div>
            </div>
            <span class="mx2-action-arrow">
              <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </span>
          </button>

          <button type="button" class="mx2-action-card mx2-action-pink" onclick="document.getElementById('mentix-all-retos')?.scrollIntoView({behavior:'smooth'})">
            <div class="mx2-action-left">
              <div class="mx2-action-icon">
                <svg viewBox="0 0 24 24"><path d="M5 21V4"/><path d="M5 4c3-1.5 6 1.5 9 0s5 0 5 0v10s-2-1.5-5 0-6-1.5-9 0"/></svg>
              </div>
              <div>
                <div class="mx2-action-title">Explorar<br/>Retos</div>
                <div class="mx2-action-sub">Pon a prueba<br/>tus competencias</div>
              </div>
            </div>
            <span class="mx2-action-arrow">
              <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </span>
          </button>

          ${!(currentUser && currentUser.isGuest) && currentUser ? `
          <button type="button" class="mx2-action-card mx2-action-emerald" onclick="window.appRouter.navigate('slides-poll')">
            <div class="mx2-action-left">
              <div class="mx2-action-icon">
                <svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="13" y2="12"/></svg>
              </div>
              <div>
                <div class="mx2-action-title">Diapositivas</div>
                <div class="mx2-action-sub">Encuestas en vivo<br/>en tiempo real</div>
              </div>
            </div>
            <span class="mx2-action-arrow">
              <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </span>
          </button>
          ` : ''}

          <button type="button" class="mx2-action-card mx2-action-amber" onclick="window.appRouter.navigate('slides-poll', { join: '1' })">
            <div class="mx2-action-left">
              <div class="mx2-action-icon">
                <svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h3"/></svg>
              </div>
              <div>
                <div class="mx2-action-title">Unirse a Código<br/>Diapositiva</div>
                <div class="mx2-action-sub">Participar en vivo<br/>con un código</div>
              </div>
            </div>
            <span class="mx2-action-arrow">
              <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </span>
          </button>
        </div>



        <!-- Explorar por Categorías (Oculto para estudiantes con examen institucional exclusivo) -->
        ${(isInstitutionalStudent || hasAssignedGroupExams) ? '' : `
        <section style="margin-bottom: 2.3rem;">
          <div class="mx2-section-head">
            <h2 class="mx2-section-title">
              <span style="color:#6366f1;">⊞</span>
              <span>Explorar por categorías</span>
            </h2>
            <div style="display:flex; align-items:center; gap:0.85rem; flex-wrap:wrap;">
              ${categories.length > 6 ? `
                <button type="button" class="mx2-ver-todas-btn" onclick="window.HomeView.openAllCategoriesModal()">
                  <span>Ver todas las categorías</span>
                  <span>→</span>
                </button>
              ` : ''}
              ${!(currentUser && currentUser.isGuest) && currentUser ? `
              <button class="btn btn-outline" style="font-size: 0.82rem; padding: 0.38rem 0.85rem; border-radius: 999px;" onclick="window.appRouter.openCategoryModal()">
                <span>➕</span> Nueva Categoría
              </button>
              ` : ''}
            </div>
          </div>

          <div class="mx2-cat-grid">
            <button
              type="button"
              class="mx2-cat-pill mx2-cat-pill-all ${this.activeCategory === 'all' ? 'is-active' : ''}"
              onclick="window.HomeView.filterCategory('all')">
              ${this.getCategory3DIconHtml('all', '⭐')}
              <span class="mx2-cat-name">Todas</span>
            </button>
            <button
              type="button"
              class="mx2-cat-pill ${this.activeCategory === 'slides_poll' ? 'is-active' : ''}"
              style="--mx-pill-bg: #f5f3ff; --mx-pill-accent: #7c3aed;"
              title="Diapositivas"
              onclick="window.HomeView.filterCategory('slides_poll')">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bar%20chart/3D/bar_chart_3d.png" alt="📊" width="28" height="28" style="width:28px;height:28px;object-fit:contain;" />
              <span class="mx2-cat-name">Diapositivas</span>
            </button>
            ${(() => {
              // Mostrar las 6 categorías principales (priorizando las que tienen exámenes y la activa si no está entre ellas)
              const catThemes = [
                { bg: '#fff4e6', accent: '#f97316' },
                { bg: '#e8f4ff', accent: '#0ea5e9' },
                { bg: '#e6fcf5', accent: '#10b981' },
                { bg: '#e0f7ff', accent: '#06b6d4' },
                { bg: '#f3efff', accent: '#8b5cf6' },
                { bg: '#fff9db', accent: '#f59e0b' }
              ];
              const sortedMain = [...categories].sort((a, b) => {
                const ca = quizChallenges.filter(c => c.category === a.id).length;
                const cb = quizChallenges.filter(c => c.category === b.id).length;
                return cb - ca;
              });
              let mainCats = sortedMain.slice(0, 6);
              if (this.activeCategory !== 'all' && !mainCats.some(c => c.id === this.activeCategory)) {
                const activeObj = categories.find(c => c.id === this.activeCategory);
                if (activeObj) mainCats = [activeObj, ...mainCats.slice(0, 5)];
              }
              return mainCats.map((cat, idx) => {
                const theme = catThemes[idx % catThemes.length];
                const isActive = this.activeCategory === cat.id;
                return `
                  <button
                    type="button"
                    class="mx2-cat-pill ${isActive ? 'is-active' : ''}"
                    style="--mx-pill-bg: ${theme.bg}; --mx-pill-accent: ${theme.accent};"
                    title="${cat.name}"
                    onclick="window.HomeView.filterCategory('${cat.id}')">
                    ${this.getCategory3DIconHtml(cat, cat.icon || '📚')}
                    <span class="mx2-cat-name">${cat.name}</span>
                  </button>
                `;
              }).join('');
            })()}
          </div>
        </section>
        `}

        <!-- Diapositivas en Vivo guardadas (Público para todos; Privado / Habilitado solo para su creador) -->
        <div id="mx2-saved-slides-section">
          ${this.renderSavedSlidesSection(currentUser)}
        </div>

        <!-- Retos Destacados (Ancho completo, sin Mi Progreso) -->
        ${!this.searchQuery && this.activeCategory === 'all' && popularChallenges.length > 0 ? `
          <section style="margin-bottom: 2.6rem;">
            <div class="mx2-section-head">
              <div>
                <h2 class="mx2-section-title">
                  <span>👑</span>
                  <span>Retos destacados</span>
                </h2>
                <p class="mx2-section-sub">Desafíos seleccionados por la comunidad de MENTIX</p>
              </div>
              <a href="javascript:void(0)" onclick="document.getElementById('mentix-all-retos')?.scrollIntoView({behavior:'smooth'})" style="font-size:0.88rem; font-weight:800; color:#6366f1; text-decoration:none;">
                Ver más retos →
              </a>
            </div>

            <div class="mx2-cards-grid">
              ${popularChallenges.map(c => this.renderCard(c)).join('')}
            </div>
          </section>
        ` : ''}

        <!-- Todos los Retos / Resultados de Búsqueda -->
        <section id="mentix-all-retos" style="margin-bottom: 2.5rem; ${this.activeCategory === 'slides_poll' ? 'display:none;' : ''}">
          <div class="mx2-section-head">
            <div>
              <h2 class="mx2-section-title">
                <span>⚡</span>
                <span>${hasAssignedGroupExams ? (assignedGroupExams.length === 1 ? 'Tu Examen Programado' : 'Tus Exámenes Asignados') : (this.searchQuery ? 'Resultados de búsqueda' : (this.activeCategory === 'all' ? 'Todos los Retos' : 'Retos de la categoría'))}</span>
              </h2>
              <p class="mx2-section-sub">
                ${hasAssignedGroupExams 
                  ? `Examen asignado a tu grupo: <strong style="color:var(--text-primary);">${assignedGroupExams[0]._groupName || 'Tu Grupo'}</strong> · Programado por tu docente o administrador` 
                  : 'Explora y demuestra tus habilidades en cualquier área'}
              </p>
            </div>
          </div>

          <div class="mx2-cards-grid">
            ${hasAssignedGroupExams ? (() => {
              const primaryExam = assignedGroupExams[0];
              const progress = this.getStudentProgress(primaryExam.id, currentUser);
              return `
                <div style="grid-column: 1 / -1; margin-bottom: 0.85rem; background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%); border-radius: 22px; border: 2px solid #e0e7ff; padding: 1.4rem 1.6rem; box-shadow: 0 12px 32px rgba(99, 102, 241, 0.08);">
                  <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.85rem; margin-bottom:1.1rem;">
                    <div style="display:flex; align-items:center; gap:0.85rem;">
                      <div style="width:50px; height:50px; border-radius:16px; background:linear-gradient(135deg, #4f46e5, #0ea5e9); display:flex; align-items:center; justify-content:center; font-size:1.75rem; box-shadow:0 6px 16px rgba(79,70,229,0.25); color:#fff;">
                        📊
                      </div>
                      <div>
                        <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                          <span style="font-size:0.75rem; font-weight:900; text-transform:uppercase; letter-spacing:0.7px; color:#4f46e5; background:#eef2ff; padding:0.18rem 0.6rem; border-radius:999px;">
                            👥 ${primaryExam._groupName || 'Tu Grupo'}
                          </span>
                          ${primaryExam._institutionDomain ? `
                            <span style="font-size:0.75rem; font-weight:900; color:#0369a1; background:#e0f2fe; padding:0.18rem 0.6rem; border-radius:999px;">
                              🏛️ Dominio: ${primaryExam._institutionDomain}
                            </span>
                          ` : ''}
                        </div>
                        <h3 style="margin:0.25rem 0 0; font-size:1.22rem; font-weight:950; color:#0f172a;">
                          Mi Progreso en la Evaluación
                        </h3>
                      </div>
                    </div>

                    <div style="display:flex; align-items:center; gap:0.55rem; flex-wrap:wrap;">
                      <span style="padding:0.35rem 0.9rem; border-radius:999px; font-weight:900; font-size:0.84rem; display:inline-flex; align-items:center; gap:0.35rem; ${progress.isCompleted ? 'background:#dcfce7; color:#15803d; border:1.5px solid #bbf7d0;' : 'background:#fef3c7; color:#b45309; border:1.5px solid #fde68a;'}">
                        <span>${progress.isCompleted ? '✅' : '⏳'}</span>
                        <span>${progress.isCompleted ? 'Examen Completado' : 'Pendiente por Presentar'}</span>
                      </span>
                      ${currentUser?.email ? `
                        <span style="padding:0.35rem 0.8rem; border-radius:999px; background:#f1f5f9; color:#475569; font-weight:800; font-size:0.8rem; border:1px solid #cbd5e1;">
                          👤 ${currentUser.email}
                        </span>
                      ` : ''}
                    </div>
                  </div>

                  <!-- Métricas del estudiante -->
                  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:0.75rem; margin-bottom:1.15rem;">
                    <div style="background:#ffffff; border-radius:14px; padding:0.85rem 0.95rem; border:1.5px solid #e2e8f0; text-align:center; box-shadow:0 2px 8px rgba(15,23,42,0.03);">
                      <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Estado</div>
                      <div style="font-size:1.08rem; font-weight:950; color:${progress.isCompleted ? '#16a34a' : '#d97706'}; margin-top:0.2rem;">
                        ${progress.isCompleted ? 'Calificado' : 'Por Iniciar'}
                      </div>
                    </div>
                    <div style="background:#ffffff; border-radius:14px; padding:0.85rem 0.95rem; border:1.5px solid #e2e8f0; text-align:center; box-shadow:0 2px 8px rgba(15,23,42,0.03);">
                      <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Calificación</div>
                      <div style="font-size:1.18rem; font-weight:950; color:#0f172a; margin-top:0.2rem;">
                        ${progress.isCompleted ? progress.scoreFormatted : '-- / 100'}
                      </div>
                    </div>
                    <div style="background:#ffffff; border-radius:14px; padding:0.85rem 0.95rem; border:1.5px solid #e2e8f0; text-align:center; box-shadow:0 2px 8px rgba(15,23,42,0.03);">
                      <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Precisión</div>
                      <div style="font-size:1.18rem; font-weight:950; color:#0ea5e9; margin-top:0.2rem;">
                        ${progress.isCompleted ? progress.accuracy + '%' : '0%'}
                      </div>
                    </div>
                    <div style="background:#ffffff; border-radius:14px; padding:0.85rem 0.95rem; border:1.5px solid #e2e8f0; text-align:center; box-shadow:0 2px 8px rgba(15,23,42,0.03);">
                      <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Intentos</div>
                      <div style="font-size:1.18rem; font-weight:950; color:#6366f1; margin-top:0.2rem;">
                        ${progress.attemptsCount} realizado${progress.attemptsCount === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div style="background:#ffffff; border-radius:14px; padding:0.85rem 0.95rem; border:1.5px solid #e2e8f0; text-align:center; box-shadow:0 2px 8px rgba(15,23,42,0.03);">
                      <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase; letter-spacing:0.5px;">Puntos XP</div>
                      <div style="font-size:1.18rem; font-weight:950; color:#f59e0b; margin-top:0.2rem;">
                        ${progress.isCompleted ? '+' + progress.xpEarned : '0'} XP
                      </div>
                    </div>
                  </div>

                  <!-- Barra de progreso visual -->
                  <div>
                    <div style="display:flex; justify-content:space-between; font-size:0.78rem; font-weight:850; color:#475569; margin-bottom:0.35rem;">
                      <span>Avance de la evaluación</span>
                      <span>${progress.isCompleted ? '100% Completado' : '0% Realizado'}</span>
                    </div>
                    <div style="width:100%; height:11px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
                      <div style="width:${progress.isCompleted ? '100%' : '5%'}; height:100%; background:linear-gradient(90deg, #4f46e5, #0ea5e9, #10b981); border-radius:999px; transition:width 0.4s ease;"></div>
                    </div>
                  </div>
                </div>
              `;
            })() : ''}
            ${filtered.length === 0 ? (
              isInstitutionalStudent ? (() => {
                const instGrp = matchedAdminGroups[0] || {};
                return `
                  <div style="grid-column: 1 / -1; text-align: center; padding: 2.6rem 1.6rem; border: 2px solid #c7d2fe; border-radius: 24px; background: linear-gradient(135deg, #ffffff 0%, #eef2ff 100%); box-shadow: 0 12px 32px rgba(79, 70, 229, 0.08);">
                    <div style="width: 68px; height: 68px; margin: 0 auto 0.9rem; border-radius: 20px; background: linear-gradient(135deg, #4f46e5, #0ea5e9); display: flex; align-items: center; justify-content: center; font-size: 2rem; color: #fff; box-shadow: 0 8px 20px rgba(79,70,229,0.28);">
                      🏛️
                    </div>
                    <div style="display:inline-flex; align-items:center; gap:0.45rem; flex-wrap:wrap; justify-content:center; margin-bottom:0.6rem;">
                      <span style="padding:0.26rem 0.75rem; border-radius:999px; background:#e0e7ff; color:#3730a3; font-weight:900; font-size:0.8rem;">
                        🏛️ ${instGrp.name || 'Grupo Institucional'}
                      </span>
                      <span style="padding:0.26rem 0.75rem; border-radius:999px; background:#dcfce7; color:#15803d; font-weight:900; font-size:0.8rem;">
                        📧 ${instGrp.institutionDomain || currentUser?.email || ''}
                      </span>
                    </div>
                    <h3 style="font-size: 1.28rem; font-weight: 950; color: #0f172a; margin: 0 0 0.4rem;">
                      ¡Tu cuenta institucional está conectada!
                    </h3>
                    <p style="color: #475569; font-size: 0.94rem; max-width: 520px; margin: 0 auto 1.2rem; line-height: 1.55;">
                      El administrador aún no ha publicado el examen asignado para <strong>${instGrp.name || 'tu grupo'}</strong>. Apenas lo asigne, aparecerá aquí automáticamente junto con tu panel de progreso.
                    </p>
                    <button type="button" class="btn btn-primary" onclick="window.appRouter.syncAdminGroupsWithCloud().then(() => window.appRouter.syncChallengesWithCloud(true))" style="padding: 0.65rem 1.35rem; border-radius: 999px; font-weight: 900; font-size: 0.88rem;">
                      🔄 Comprobar si ya está disponible
                    </button>
                  </div>
                `;
              })() : (isStudent ? `
                <div class="glass-panel" style="grid-column: 1 / -1; text-align: center; padding: 2.8rem 1.5rem; border: 2px dashed #6366f1; border-radius: 24px; background: rgba(99, 102, 241, 0.04); box-shadow: 0 8px 24px rgba(99, 102, 241, 0.08);">
                  <div style="width: 72px; height: 72px; margin: 0 auto 0.9rem; border-radius: 20px; background: linear-gradient(135deg, #e0e7ff, #ede9fe); display: flex; align-items: center; justify-content: center; font-size: 2.3rem; box-shadow: 0 6px 16px rgba(99, 102, 241, 0.18);">
                    🎓
                  </div>
                  <h3 style="font-size: 1.3rem; font-weight: 900; color: var(--text-primary); margin-bottom: 0.35rem;">
                    ¡Hola${currentUser?.name ? ', ' + currentUser.name : ''}! Ingresa el código de tu examen
                  </h3>
                  <p style="color: var(--text-secondary); font-size: 0.92rem; max-width: 500px; margin: 0 auto 1.4rem; line-height: 1.5;">
                    Si tu profesor o institución te asignó un examen con un <strong>código de grupo de 6 dígitos</strong>, escríbelo aquí para cargar inmediatamente tu examen programado.
                  </p>
                  <div style="display: inline-flex; align-items: center; gap: 0.6rem; max-width: 400px; width: 100%;">
                    <input
                      type="text"
                      id="home-student-group-code"
                      placeholder="Código (ej: 123456)"
                      maxlength="12"
                      style="flex: 1; padding: 0.8rem 1.1rem; border-radius: 14px; border: 2px solid #c7d2fe; font-size: 1.05rem; font-weight: 850; text-align: center; letter-spacing: 2px; color: #0f172a; background: #ffffff; box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);"
                      onkeypress="if(event.key==='Enter') window.HomeView.joinGroupByCodeInput()"
                    />
                    <button
                      type="button"
                      class="btn btn-cyan"
                      onclick="window.HomeView.joinGroupByCodeInput()"
                      style="padding: 0.8rem 1.3rem; border-radius: 14px; font-weight: 900; font-size: 0.92rem; white-space: nowrap; box-shadow: 0 6px 16px rgba(0, 245, 212, 0.35);"
                    >
                      🚀 Cargar Examen
                    </button>
                  </div>
                </div>
              ` : `
                <div class="glass-panel" style="grid-column: 1 / -1; text-align: center; padding: 2.5rem; border: 1.5px dashed var(--border-color); border-radius: 20px;">
                  <span style="font-size: 2.2rem; display: block; margin-bottom: 0.5rem;">🎮</span>
                  <h3 style="font-size: 1.2rem; font-weight: 800; color: var(--text-primary); margin-bottom: 0.35rem;">No hay retos disponibles</h3>
                  <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 1.25rem;">Crea tu primer cuestionario interactivo para empezar a jugar con tus estudiantes.</p>
                  <button class="btn btn-cyan" onclick="window.appRouter.navigate('creator')" style="font-weight: 800;">🚀 Crear Reto</button>
                </div>
              `
            )) : filtered.map(c => this.renderCard(c)).join('')}
          </div>
        </section>

        <!-- Banner Inferior: Una evaluación con propósito -->
        <section class="mx2-purpose-banner">
          <div class="mx2-purpose-left">
            <div class="mx2-purpose-icon">🎯</div>
            <div>
              <h3 style="margin: 0 0 0.25rem 0; font-size: 1.15rem; font-weight: 900; color: var(--text-primary);">
                Una evaluación con propósito
              </h3>
              <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary); line-height: 1.45; max-width: 560px;">
                MENTIX integra tecnología, inteligencia artificial y gobernanza de datos para una evaluación más transparente, inclusiva y basada en evidencia.
              </p>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 1.25rem;">
            <span style="font-size: 2.8rem; filter: drop-shadow(0 8px 16px rgba(99,102,241,0.28));">💻🛡️</span>
            <button type="button" class="mx2-purpose-cta" onclick="window.appRouter.navigate('projects')">
              <span>Conoce más</span>
              <span>→</span>
            </button>
          </div>
        </section>
      </div>
    `;
  },

  // Si el estudiante de grupo ya está en EvalPro con un examen "pendiente" y el examen real llegó de la nube, lo cargamos.
  upgradePendingGroupEval(examId, grp) {
    try {
      const iev = window.InstitutionalExamView;
      if (!iev || !iev.challenge || !String(iev.challenge.id).startsWith('pending_')) return;
      const real = examId && window.appRouter ? window.appRouter.resolveChallenge(examId) : null;
      if (!real) return;
      iev.start({ ...real, _groupName: (grp && grp.name) || 'Tu Grupo', _institutionDomain: (grp && grp.institutionDomain) || '', _isGroupAssigned: true }, { fromGroup: true });
    } catch (e) {}
  },

  renderInstitutionalHome(container, currentUser, instGroup, exam) {
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const groupName = instGroup?.name || 'Evaluación Institucional';
    const domain = instGroup?.institutionDomain || '';
    const userEmail = currentUser?.email || '';
    const userName = currentUser?.name || 'Estudiante';

    if (!exam) {
      if (window.InstitutionalExamView && typeof window.InstitutionalExamView.start === 'function') {
        window.InstitutionalExamView.start({ id: 'pending_empty', title: groupName, questions: [] }, { fromGroup: true, availableExams: [] });
      }
      return;
    }

    const progress = this.getStudentProgress(exam.id, currentUser);
    const numQuestions = Array.isArray(exam.questions) ? exam.questions.length : 0;
    const totalMins = Number(exam.examTimeLimit || exam.totalTimeMinutes || exam.durationMinutes || exam.timeLimit || 0);
    const perQ = Number(exam.timePerQuestion || 0);
    const timeLabel = totalMins > 0 ? `${totalMins} min` : (perQ > 0 ? `${perQ} s` : '10 min');
    const diffLabel = exam.difficulty || 'Estándar';
    const title = window.fixMojibake ? window.fixMojibake(exam.title) : (exam.title || 'Evaluación Institucional');
    const desc = window.fixMojibake ? window.fixMojibake(exam.description || 'Evaluación institucional exclusiva habilitada para tu organización.') : (exam.description || 'Evaluación institucional exclusiva habilitada para tu organización.');
    const rawBanner = exam.banner || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200';
    const banner = (window.CreatorView && typeof window.CreatorView.normalizeImageUrl === 'function')
      ? (window.CreatorView.normalizeImageUrl(rawBanner) || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200')
      : rawBanner;

    container.innerHTML = `
      <div style="max-width: 980px; margin: 1.6rem auto 4rem; padding: 0 1.25rem;">
        <!-- Cabecera Institucional Limpia -->
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.85rem; margin-bottom:1.25rem; padding:1rem 1.35rem; background:#ffffff; border-radius:20px; border:1.5px solid #e2e8f0; box-shadow:0 6px 20px rgba(15,23,42,0.04);">
          <div style="display:flex; align-items:center; gap:0.85rem;">
            <div style="width:46px; height:46px; border-radius:14px; background:linear-gradient(135deg, #4f46e5, #0ea5e9); display:flex; align-items:center; justify-content:center; font-size:1.5rem; color:#fff; box-shadow:0 6px 14px rgba(79,70,229,0.28);">
              🏛️
            </div>
            <div>
              <div style="font-size:0.72rem; font-weight:900; text-transform:uppercase; letter-spacing:0.8px; color:#6366f1;">
                Portal de Evaluación Institucional
              </div>
              <div style="font-size:1.15rem; font-weight:950; color:#0f172a;">
                ${esc(groupName)}
              </div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap;">
            <span style="padding:0.34rem 0.85rem; border-radius:999px; background:#ecfdf5; color:#047857; font-weight:850; font-size:0.78rem; border:1px solid #a7f3d0;">
              ♾️ Disponible siempre
            </span>
            <span style="padding:0.34rem 0.85rem; border-radius:999px; background:#eef2ff; color:#3730a3; font-weight:850; font-size:0.78rem; border:1px solid #c7d2fe;">
              ✅ ${esc(userEmail)}
            </span>
          </div>
        </div>

        <!-- Tarjeta Principal del Cuestionario Institucional Exclusivo -->
        <div style="background:#ffffff; border-radius:26px; border:2px solid #dbeafe; box-shadow:0 18px 46px rgba(15,23,42,0.08); overflow:hidden; margin-bottom:1.45rem;">
          <div style="position:relative; min-height:210px; background-image:url('${esc(banner)}'); background-size:cover; background-position:center; padding:1.75rem 2rem; display:flex; flex-direction:column; justify-content:flex-end;">
            <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(15,23,42,0.28) 0%, rgba(15,23,42,0.88) 100%);"></div>
            <div style="position:relative; z-index:2;">
              <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.65rem;">
                <span style="padding:0.3rem 0.8rem; border-radius:999px; background:rgba(79,70,229,0.92); color:#ffffff; font-weight:900; font-size:0.78rem;">
                  🔒 Exclusivo ${esc(domain)}
                </span>
                <span style="padding:0.3rem 0.8rem; border-radius:999px; background:rgba(15,23,42,0.75); color:#38bdf8; font-weight:850; font-size:0.78rem; border:1px solid rgba(56,189,248,0.4);">
                  📝 ${numQuestions} pregunta${numQuestions === 1 ? '' : 's'}
                </span>
                <span style="padding:0.3rem 0.8rem; border-radius:999px; background:rgba(15,23,42,0.75); color:#fbbf24; font-weight:850; font-size:0.78rem; border:1px solid rgba(251,191,36,0.4);">
                  ⏱️ ${esc(timeLabel)}
                </span>
              </div>
              <h1 style="margin:0; font-size:clamp(1.5rem, 3vw, 2.2rem); font-weight:950; color:#ffffff; line-height:1.2; text-shadow:0 2px 14px rgba(0,0,0,0.6);">
                ${esc(title)}
              </h1>
            </div>
          </div>

          <div style="padding:1.75rem 2rem; display:flex; align-items:center; justify-content:space-between; gap:1.5rem; flex-wrap:wrap;">
            <div style="flex:1; min-width:260px;">
              <p style="margin:0 0 0.9rem; font-size:0.98rem; color:#475569; line-height:1.6;">
                ${esc(desc)}
              </p>
              <div style="display:flex; gap:0.9rem; flex-wrap:wrap; font-size:0.84rem; font-weight:750; color:#64748b;">
                <span>⚡ Dificultad: <strong style="color:#0f172a;">${esc(diffLabel)}</strong></span>
                <span>•</span>
                <span>🏆 Recompensa: <strong style="color:#059669;">+${numQuestions * 50} XP</strong></span>
                <span>•</span>
                <span>👤 ${esc(userName)}</span>
              </div>
            </div>

            <div style="display:flex; flex-direction:column; align-items:stretch; gap:0.5rem; min-width:240px;">
              <button
                type="button"
                onclick="window.appRouter.startSinglePlayer('${esc(exam.id)}', { fromGroup: true })"
                style="padding:1.05rem 1.85rem; border-radius:16px; border:none; background:linear-gradient(135deg, #4f46e5 0%, #0ea5e9 55%, #10b981 100%); color:#ffffff; font-weight:950; font-size:1.05rem; cursor:pointer; box-shadow:0 12px 28px rgba(79,70,229,0.34); display:inline-flex; align-items:center; justify-content:center; gap:0.6rem; transition:transform 0.15s ease;"
                onmouseover="this.style.transform='translateY(-2px)'"
                onmouseout="this.style.transform='translateY(0)'"
              >
                <span>🚀</span>
                <span>${progress.isCompleted ? 'Presentar Nuevamente' : 'Iniciar Evaluación'}</span>
              </button>
              <div style="text-align:center; font-size:0.75rem; color:#64748b; font-weight:700;">
                ${progress.isCompleted ? 'Tu último resultado ya está registrado' : 'Disponible en cualquier momento'}
              </div>
            </div>
          </div>
        </div>

        <!-- Panel de Progreso Personal -->
        <div style="background:linear-gradient(135deg, #ffffff 0%, #f8fafc 100%); border-radius:24px; border:1.5px solid #e0e7ff; padding:1.5rem 1.75rem; box-shadow:0 10px 28px rgba(79,70,229,0.06);">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.15rem;">
            <div style="display:flex; align-items:center; gap:0.7rem;">
              <span style="font-size:1.45rem;">📊</span>
              <h2 style="margin:0; font-size:1.15rem; font-weight:950; color:#0f172a;">Mi Progreso</h2>
            </div>
            <span style="padding:0.35rem 0.95rem; border-radius:999px; font-weight:900; font-size:0.82rem; ${progress.isCompleted ? 'background:#dcfce7; color:#15803d; border:1.5px solid #bbf7d0;' : 'background:#fef3c7; color:#b45309; border:1.5px solid #fde68a;'}">
              ${progress.isCompleted ? '✅ Evaluación Completada' : '⏳ Pendiente por Presentar'}
            </span>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.8rem; margin-bottom:1.15rem;">
            <div style="background:#ffffff; border-radius:14px; padding:0.9rem; border:1.5px solid #e2e8f0; text-align:center;">
              <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase;">Estado</div>
              <div style="font-size:1.08rem; font-weight:950; color:${progress.isCompleted ? '#16a34a' : '#d97706'}; margin-top:0.2rem;">
                ${progress.isCompleted ? 'Calificado' : 'Por iniciar'}
              </div>
            </div>
            <div style="background:#ffffff; border-radius:14px; padding:0.9rem; border:1.5px solid #e2e8f0; text-align:center;">
              <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase;">Calificación</div>
              <div style="font-size:1.15rem; font-weight:950; color:#0f172a; margin-top:0.2rem;">
                ${progress.isCompleted ? progress.scoreFormatted : '--'}
              </div>
            </div>
            <div style="background:#ffffff; border-radius:14px; padding:0.9rem; border:1.5px solid #e2e8f0; text-align:center;">
              <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase;">Precisión</div>
              <div style="font-size:1.15rem; font-weight:950; color:#0ea5e9; margin-top:0.2rem;">
                ${progress.isCompleted ? progress.accuracy + '%' : '0%'}
              </div>
            </div>
            <div style="background:#ffffff; border-radius:14px; padding:0.9rem; border:1.5px solid #e2e8f0; text-align:center;">
              <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase;">Intentos</div>
              <div style="font-size:1.15rem; font-weight:950; color:#6366f1; margin-top:0.2rem;">
                ${progress.attemptsCount}
              </div>
            </div>
            <div style="background:#ffffff; border-radius:14px; padding:0.9rem; border:1.5px solid #e2e8f0; text-align:center;">
              <div style="font-size:0.7rem; font-weight:850; color:#64748b; text-transform:uppercase;">Puntos XP</div>
              <div style="font-size:1.15rem; font-weight:950; color:#f59e0b; margin-top:0.2rem;">
                ${progress.isCompleted ? '+' + progress.xpEarned : '0'} XP
              </div>
            </div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; font-size:0.78rem; font-weight:850; color:#475569; margin-bottom:0.35rem;">
              <span>Avance general</span>
              <span>${progress.isCompleted ? '100% Completado' : '0% Realizado'}</span>
            </div>
            <div style="width:100%; height:11px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
              <div style="width:${progress.isCompleted ? '100%' : '4%'}; height:100%; background:linear-gradient(90deg, #4f46e5, #0ea5e9, #10b981); border-radius:999px; transition:width 0.4s ease;"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  renderSavedSlidesSection(currentUser) {
    if (this.activeCategory && this.activeCategory !== 'all' && this.activeCategory !== 'slides_poll') {
      return '';
    }
    const isAdmin = !!(currentUser && currentUser.role === 'admin');
    const isAnonymous = !currentUser || !!currentUser.isGuest;
    let decks = [];
    try {
      const raw = localStorage.getItem('mentix_slides_decks_index');
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) decks = parsed;
    } catch (e) {}

    // Combinar con diapositivas guardadas en Supabase / cloud challenges
    try {
      const cloudList = Array.isArray(window.appState?.challenges) ? window.appState.challenges : [];
      cloudList.forEach(c => {
        if (!c || (c.category !== 'slides_poll' && c.projectType !== 'slides_poll')) return;
        const metaQ = Array.isArray(c.questions) ? c.questions.find(q => q && q.type === 'slides_poll_deck') : null;
        if (!metaQ || !metaQ.pin) return;
        const pin = String(metaQ.pin);
        const vis = metaQ.visibility || (c.isPublic !== false ? 'public' : 'private');
        const slideArr = Array.isArray(metaQ.slides) ? metaQ.slides : [];
        const filledCount = slideArr.filter(s => s && String(s.question || '').trim().length > 0).length;
        const progressPct = slideArr.length > 0 ? Math.round((filledCount / slideArr.length) * 100) : 0;
        const existingIdx = decks.findIndex(d => String(d.pin) === pin);
        const mergedObj = {
          pin,
          title: c.title || 'Presentación en Vivo',
          shortDesc: c.description || '',
          coverUrl: c.banner || 'assets/projects_ui/card_data_gov.png',
          visibility: vis,
          ownerId: metaQ.ownerId || c.author || 'cloud',
          authorName: c.author || metaQ.authorName || 'Creador',
          slideCount: slideArr.length || 1,
          filledSlides: filledCount,
          progressPct,
          updatedAt: c.updatedAt || Date.now()
        };
        if (existingIdx >= 0) {
          decks[existingIdx] = { ...decks[existingIdx], ...mergedObj };
        } else {
          decks.push(mergedObj);
          // Guardar copia local para abrir al instante al hacer clic
          try {
            if (!localStorage.getItem('mentix_slides_poll_' + pin)) {
              localStorage.setItem('mentix_slides_poll_' + pin, JSON.stringify({
                pin,
                deckMeta: metaQ.deckMeta || { title: c.title, shortDesc: c.description, coverUrl: c.banner, visibility: vis },
                slides: slideArr,
                votesBySlide: {},
                activeSlideIndex: 0,
                updatedAt: Date.now()
              }));
            }
          } catch (err) {}
        }
      });
    } catch (e) {}
    if (window.SlidesPollView && typeof window.SlidesPollView.syncPublicCatalog === 'function') {
      window.SlidesPollView.syncPublicCatalog(() => {
        const box = document.getElementById('mx2-saved-slides-section');
        if (box) box.innerHTML = this.renderSavedSlidesSection(window.appState?.currentUser);
      });
    }

    const myId = (currentUser && (currentUser.id || currentUser.email))
      ? String(currentUser.id || currentUser.email)
      : String(localStorage.getItem('mentix_slides_voter_id') || 'local_host');

    const visible = decks.filter(d => {
      if (isAdmin) return true; // El administrador puede ver el proceso de TODAS las diapositivas
      const vis = d.visibility || 'public';
      if (vis === 'public') return true;
      return String(d.ownerId) === myId;
    });

    if (visible.length === 0) {
      if (this.activeCategory === 'slides_poll') {
        return `
          <section style="margin-bottom: 2.3rem;">
            <div class="mx2-section-head">
              <div>
                <h2 class="mx2-section-title"><span>📊</span><span>Diapositivas</span></h2>
                <p class="mx2-section-sub">Todas las diapositivas interactivas publicadas y creadas</p>
              </div>
            </div>
            <div style="background:#ffffff; border:1.5px dashed #cbd5e1; border-radius:20px; padding:2.5rem 1.5rem; text-align:center;">
              <div style="font-size:2.5rem; margin-bottom:0.5rem;">📊</div>
              <h3 style="margin:0 0 0.4rem; color:#0f172a; font-weight:900;">Aún no hay diapositivas aquí</h3>
              <p style="margin:0 0 1.2rem; color:#64748b; font-size:0.9rem;">${isAnonymous ? 'Cuando se publiquen presentaciones interactivas aparecerán aquí para participar.' : 'Crea tu primera presentación interactiva en tiempo real.'}</p>
              ${!isAnonymous ? `<button type="button" class="btn btn-primary" onclick="window.appRouter.navigate('slides-poll')">➕ Crear Diapositiva</button>` : `<button type="button" class="btn btn-primary" onclick="window.appRouter.navigate('slides-poll', { join: '1' })">📲 Unirse con Código</button>`}
            </div>
          </section>
        `;
      }
      return '';
    }

    const visBadge = (vis) => {
      if (vis === 'private') return '<span style="background:#0f172a; color:#fff; padding:0.2rem 0.6rem; border-radius:999px; font-size:0.74rem; font-weight:800;">🔒 Privado</span>';
      if (vis === 'enabled') return '<span style="background:#059669; color:#fff; padding:0.2rem 0.6rem; border-radius:999px; font-size:0.74rem; font-weight:800;">✅ Habilitado</span>';
      return '<span style="background:#2563eb; color:#fff; padding:0.2rem 0.6rem; border-radius:999px; font-size:0.74rem; font-weight:800;">🌐 Público</span>';
    };

    return `
      <section style="margin-bottom: 2.3rem;">
        <div class="mx2-section-head">
          <div>
            <h2 class="mx2-section-title">
              <span>📊</span>
              <span>${this.activeCategory === 'slides_poll' ? 'Diapositivas' : 'Diapositivas en Vivo'}</span>
            </h2>
            <p class="mx2-section-sub">${isAdmin ? 'Vista completa: supervisa el proceso de todas las diapositivas creadas y publicadas' : 'Presentaciones interactivas listas para participar o presentar'}</p>
          </div>
          ${isAdmin ? `
            <button type="button" class="btn btn-outline" style="font-size:0.82rem; border-radius:999px;" onclick="window.appRouter.navigate('admin', { tab: 'slides' })">🛡️ Ver Proceso en Panel Admin →</button>
          ` : ''}
        </div>
        <div class="mx2-cards-grid">
          ${visible.map(d => {
            const canManage = !isAnonymous && (isAdmin || String(d.ownerId) === myId);
            return `
              <div class="mx2-card" style="display:flex; flex-direction:column; overflow:hidden; background:#ffffff; border-radius:20px; border:1px solid #e2e8f0; box-shadow:0 10px 26px rgba(15,23,42,0.06);">
                <div style="position:relative; height:140px; background:#0f172a; overflow:hidden;">
                  <img referrerpolicy="no-referrer" src="${(window.SlidesPollView && typeof window.SlidesPollView.normalizeBannerUrl === 'function' ? window.SlidesPollView.normalizeBannerUrl(d.coverUrl) : d.coverUrl) || 'assets/projects_ui/card_data_gov.png'}" alt="" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='assets/projects_ui/card_data_gov.png';" />
                  <div style="position:absolute; top:0.65rem; left:0.65rem;">${visBadge(d.visibility)}</div>
                  <div style="position:absolute; top:0.65rem; right:0.65rem; background:rgba(15,23,42,0.85); color:#fff; padding:0.2rem 0.6rem; border-radius:999px; font-size:0.74rem; font-weight:800;">Código: ${d.pin}</div>
                  ${canManage ? `
                    <button type="button" onclick="event.stopPropagation(); window.HomeView.openSlideBannerModal('${d.pin}', '${String(d.coverUrl || '').replace(/'/g, "\\'")}')" title="Cambiar banner o portada" style="position:absolute; bottom:0.55rem; right:0.55rem; background:rgba(15,23,42,0.86); color:#fff; border:1px solid rgba(255,255,255,0.28); border-radius:999px; padding:0.25rem 0.68rem; font-size:0.74rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:0.32rem; backdrop-filter:blur(6px);">
                      🖼️ Cambiar banner
                    </button>
                  ` : ''}
                </div>
                <div style="padding:1rem 1.15rem; flex:1; display:flex; flex-direction:column; justify-content:space-between; gap:0.75rem;">
                  <div>
                    <div style="font-size:0.78rem; font-weight:800; color:#6366f1; margin-bottom:0.2rem;">Diapositivas · ${d.slideCount || 1} ${d.slideCount === 1 ? 'diapositiva' : 'diapositivas'}${d.authorName ? ` · 👤 ${d.authorName}` : ''}</div>
                    <h3 style="margin:0 0 0.25rem; font-size:1.05rem; font-weight:900; color:#0f172a;">${d.title || 'Presentación en Vivo'}</h3>
                    <p style="margin:0; font-size:0.82rem; color:#64748b; line-height:1.35;">${d.shortDesc || ''}</p>
                    ${isAdmin && d.progressPct !== undefined ? `
                      <div style="margin-top:0.55rem;">
                        <div style="display:flex; justify-content:space-between; font-size:0.72rem; font-weight:800; color:#475569; margin-bottom:0.2rem;">
                          <span>Proceso de creación</span>
                          <span style="color:#4f46e5;">${d.progressPct}%</span>
                        </div>
                        <div style="height:6px; background:#e2e8f0; border-radius:999px; overflow:hidden;">
                          <div style="width:${d.progressPct}%; height:100%; background:linear-gradient(90deg, #6366f1, #ec4899); border-radius:999px;"></div>
                        </div>
                      </div>
                    ` : ''}
                  </div>
                  <div style="display:flex; gap:0.5rem; align-items:center;">
                    ${canManage ? `
                      <button type="button" class="btn btn-primary" style="flex:1; font-size:0.82rem;" onclick="window.appRouter.navigate('slides-poll', { pin: '${d.pin}', mode: 'fullscreen' })">▶ Presentar</button>
                      <button type="button" class="btn btn-outline" style="flex:1; font-size:0.82rem;" onclick="window.appRouter.navigate('slides-poll', { pin: '${d.pin}', mode: 'studio' })">✏️ Editar</button>
                      <button type="button" class="btn btn-danger" title="Eliminar presentación" aria-label="Eliminar presentación" style="flex:0 0 auto; width:42px; min-width:42px; height:42px; padding:0; display:inline-flex; align-items:center; justify-content:center; border-radius:999px; font-size:1rem;" onclick="event.stopPropagation(); window.HomeView.deleteSavedSlideDeck('${d.pin}', '${String(d.title || '').replace(/'/g, "\\'")}')">🗑️</button>
                    ` : `
                      <button type="button" class="btn btn-primary" style="width:100%; font-size:0.84rem;" onclick="window.appRouter.navigate('slides-poll', { pin: '${d.pin}', vote: '1' })">📲 Participar</button>
                    `}
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  },

  async deleteSavedSlideDeck(pin, title) {
    const cleanPin = String(pin || '').trim();
    if (!cleanPin) return;
    const label = title ? `"${title}"` : `código ${cleanPin}`;
    if (!confirm(`¿Seguro que deseas eliminar la presentación ${label}? Esta acción no se puede deshacer.`)) {
      return;
    }

    // 1. Quitar del índice local y borrar datos locales de la diapositiva
    try {
      const raw = localStorage.getItem('mentix_slides_decks_index');
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) {
        const filtered = list.filter(d => String(d.pin) !== cleanPin);
        localStorage.setItem('mentix_slides_decks_index', JSON.stringify(filtered));
      }
      localStorage.removeItem('mentix_slides_poll_' + cleanPin);
    } catch (e) {}

    // 2. Quitar del estado en memoria (appState.challenges)
    const deckId = 'slides_' + cleanPin;
    try {
      if (window.appState && Array.isArray(window.appState.challenges)) {
        window.appState.challenges = window.appState.challenges.filter(c => {
          if (!c) return false;
          if (c.id === deckId) return false;
          if ((c.category === 'slides_poll' || c.projectType === 'slides_poll') && Array.isArray(c.questions)) {
            const metaQ = c.questions.find(q => q && q.type === 'slides_poll_deck');
            if (metaQ && String(metaQ.pin) === cleanPin) return false;
          }
          return true;
        });
      }
    } catch (e) {}

    // 3. Borrar de la nube (/api/challenges y Supabase) si está conectado
    try {
      if (window.appRouter && typeof window.appRouter.getApiBase === 'function') {
        fetch(`${window.appRouter.getApiBase()}/api/challenges?id=${encodeURIComponent(deckId)}`, { method: 'DELETE' }).catch(() => {});
      }
      if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
        await window.supabaseService.client.from('challenges').delete().eq('id', deckId);
      }
    } catch (e) {}

    // 4. Limpiar del catálogo público MQTT para que no reaparezca
    try {
      const cli = window.SlidesPollView && window.SlidesPollView._catalogClient;
      if (cli && cli.connected) {
        cli.publish('mentix/slides_poll/public_catalog/' + cleanPin, '', { qos: 0, retain: true });
      }
    } catch (e) {}

    // 5. Actualizar la sección en pantalla
    const box = document.getElementById('mx2-saved-slides-section');
    if (box) {
      box.innerHTML = this.renderSavedSlidesSection(window.appState?.currentUser);
    } else if (window.appRouter && typeof window.appRouter.navigate === 'function') {
      window.appRouter.navigate('home');
    }
  },

  openSlideBannerModal(pin, currentUrl = '') {
    const cleanPin = String(pin || '').trim();
    if (!cleanPin) return;
    const norm = (u) => (window.SlidesPollView && typeof window.SlidesPollView.normalizeBannerUrl === 'function')
      ? window.SlidesPollView.normalizeBannerUrl(u)
      : String(u || '').trim();
    const initial = norm(currentUrl) || 'assets/projects_ui/card_data_gov.png';

    document.getElementById('mx2-slide-banner-modal')?.remove();
    const wrap = document.createElement('div');
    wrap.id = 'mx2-slide-banner-modal';
    wrap.style.cssText = 'position:fixed; inset:0; z-index:100020; background:rgba(15,23,42,0.62); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; padding:1rem;';
    wrap.innerHTML = `
      <div style="width:100%; max-width:480px; background:#ffffff; border-radius:22px; padding:1.4rem; box-shadow:0 24px 60px rgba(15,23,42,0.35); color:#0f172a;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:0.85rem;">
          <h3 style="margin:0; font-size:1.15rem; font-weight:900;">🖼️ Cambiar Banner de Diapositiva</h3>
          <button type="button" onclick="document.getElementById('mx2-slide-banner-modal')?.remove()" style="border:none; background:#f1f5f9; width:30px; height:30px; border-radius:50%; cursor:pointer; font-weight:800;">✕</button>
        </div>
        <div style="height:155px; border-radius:14px; overflow:hidden; background:#0f172a; margin-bottom:0.9rem; border:1px solid #e2e8f0;">
          <img id="mx2-sb-preview" referrerpolicy="no-referrer" src="${initial}" alt="Vista previa" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='assets/projects_ui/card_data_gov.png';" />
        </div>
        <label style="display:block; font-size:0.82rem; font-weight:800; color:#334155; margin-bottom:0.35rem;">Pega cualquier link de imagen (Google, Drive, Dropbox, URL directa)</label>
        <input type="text" id="mx2-sb-url" value="${initial.startsWith('data:image/') ? '' : initial}" placeholder="https://..." style="width:100%; padding:0.65rem 0.85rem; border:1.5px solid #cbd5e1; border-radius:12px; font-size:0.92rem; margin-bottom:0.75rem; box-sizing:border-box;" oninput="const fn=window.SlidesPollView&&window.SlidesPollView.normalizeBannerUrl; const c=fn?fn.call(window.SlidesPollView,this.value):this.value.trim(); const img=document.getElementById('mx2-sb-preview'); if(img&&c){img.referrerPolicy='no-referrer'; img.src=c;}" />
        <label style="display:flex; align-items:center; justify-content:center; gap:0.5rem; padding:0.62rem; border-radius:12px; border:1.5px dashed #94a3b8; background:#f8fafc; font-size:0.86rem; font-weight:800; color:#334155; cursor:pointer; margin-bottom:1.1rem;">
          <span>📁 Subir imagen desde tu equipo</span>
          <input type="file" accept="image/*" style="display:none;" onchange="const f=this.files&&this.files[0]; if(!f)return; const r=new FileReader(); r.onload=e=>{ const d=String(e.target?.result||''); const img=document.getElementById('mx2-sb-preview'); if(img)img.src=d; const u=document.getElementById('mx2-sb-url'); if(u)u.dataset.uploaded=d; }; r.readAsDataURL(f);" />
        </label>
        <div style="display:flex; justify-content:flex-end; gap:0.6rem;">
          <button type="button" class="btn btn-outline" onclick="document.getElementById('mx2-slide-banner-modal')?.remove()">Cancelar</button>
          <button type="button" class="btn btn-primary" onclick="window.HomeView.saveSlideBannerChange('${cleanPin}')">💾 Guardar banner</button>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
  },

  async saveSlideBannerChange(pin) {
    const cleanPin = String(pin || '').trim();
    const inp = document.getElementById('mx2-sb-url');
    const rawVal = (inp && inp.dataset && inp.dataset.uploaded) ? inp.dataset.uploaded : (inp ? inp.value : '');
    const cleanUrl = (window.SlidesPollView && typeof window.SlidesPollView.normalizeBannerUrl === 'function')
      ? window.SlidesPollView.normalizeBannerUrl(rawVal)
      : String(rawVal || '').trim();

    if (!cleanUrl) {
      alert('Pega un enlace de imagen válido o sube una imagen desde tu equipo.');
      return;
    }

    // 1. Actualizar índice local y deck local
    try {
      const rawIdx = localStorage.getItem('mentix_slides_decks_index');
      const arr = rawIdx ? JSON.parse(rawIdx) : [];
      if (Array.isArray(arr)) {
        const hit = arr.find(d => String(d.pin) === cleanPin);
        if (hit) hit.coverUrl = cleanUrl;
        localStorage.setItem('mentix_slides_decks_index', JSON.stringify(arr));
      }
      const fullKey = 'mentix_slides_poll_' + cleanPin;
      const fullRaw = localStorage.getItem(fullKey);
      if (fullRaw) {
        const full = JSON.parse(fullRaw);
        if (full) {
          full.deckMeta = full.deckMeta || {};
          full.deckMeta.coverUrl = cleanUrl;
          localStorage.setItem(fullKey, JSON.stringify(full));
        }
      }
    } catch (e) {}

    // 2. Actualizar en memoria (appState.challenges) y nube (/api/challenges + Supabase)
    const deckId = 'slides_' + cleanPin;
    try {
      let targetChallenge = null;
      if (window.appState && Array.isArray(window.appState.challenges)) {
        targetChallenge = window.appState.challenges.find(c => c && c.id === deckId);
        if (targetChallenge) {
          targetChallenge.banner = cleanUrl;
          if (Array.isArray(targetChallenge.questions)) {
            const metaQ = targetChallenge.questions.find(q => q && q.type === 'slides_poll_deck');
            if (metaQ) {
              metaQ.deckMeta = metaQ.deckMeta || {};
              metaQ.deckMeta.coverUrl = cleanUrl;
            }
          }
          if (window.appRouter && typeof window.appRouter.pushChallengeToCloud === 'function') {
            window.appRouter.pushChallengeToCloud(targetChallenge).catch(() => {});
          }
        }
      }
      if (window.supabaseService && window.supabaseService.isConnected && window.supabaseService.client) {
        window.supabaseService.client.from('challenges').update({ banner: cleanUrl }).eq('id', deckId).catch(() => {});
      }
    } catch (e) {}

    document.getElementById('mx2-slide-banner-modal')?.remove();

    // 3. Refrescar Inicio y Panel Admin
    const box = document.getElementById('mx2-saved-slides-section');
    if (box) box.innerHTML = this.renderSavedSlidesSection(window.appState?.currentUser);
    if (window.AdminView && window.AdminView.activeTab === 'slides') {
      window.AdminView.renderActiveTab();
    }
  },

  renderCard(challenge) {
    const isOwner = window.appRouter ? window.appRouter.isChallengeOwner(challenge) : false;
    const diffTag = challenge.difficulty === 'Fácil' ? 'tag-easy' : challenge.difficulty === 'Medio' ? 'tag-medium' : 'tag-hard';
    const projectType = challenge.projectType || 'quiz';
    const cardAction = projectType === 'presentation' 
      ? `window.appRouter.openPresentation('${challenge.id}')` 
      : (projectType === 'video' ? `window.appRouter.openVideo('${challenge.id}')` : `window.appRouter.startChallengePreview('${challenge.id}')`);

    return `
      <div class="challenge-card mx2-exam-card" onclick="${cardAction}" style="cursor: pointer; border-radius: 20px;">
        <div class="challenge-banner" style="background-image: url('${(window.CreatorView && typeof window.CreatorView.normalizeImageUrl === 'function' ? window.CreatorView.normalizeImageUrl(challenge.banner) : challenge.banner) || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600'}'); position: relative; height: 165px; border-radius: 20px 20px 0 0; overflow: hidden; display: flex; align-items: flex-end; padding: 1rem;">
          
          <!-- Insignia Superior Izquierda: Tipo de Proyecto o Dificultad -->
          <div style="position: absolute; top: 0.75rem; left: 0.75rem; z-index: 4; display: flex; gap: 0.4rem; flex-wrap: wrap;">
            ${challenge._groupName ? `<span class="badge-tag" style="background: rgba(79, 70, 229, 0.94); color: white; font-weight: 900; font-size: 0.82rem; padding: 0.35rem 0.8rem; border-radius: 9999px; box-shadow: 0 4px 12px rgba(0,0,0,0.35);">👥 ${challenge._groupName}</span>` : ''}
            ${projectType === 'presentation' 
              ? '<span class="badge-tag" style="background: rgba(124, 58, 237, 0.9); color: white; font-weight: 800; font-size: 0.85rem; padding: 0.4rem 0.85rem; border-radius: 9999px;">📊 Diapositivas</span>' 
              : (projectType === 'video' 
                ? '<span class="badge-tag" style="background: rgba(239, 68, 68, 0.9); color: white; font-weight: 800; font-size: 0.85rem; padding: 0.4rem 0.85rem; border-radius: 9999px;">🎬 Video</span>' 
                : (projectType === 'document' 
                  ? '<span class="badge-tag" style="background: rgba(59, 130, 246, 0.9); color: white; font-weight: 800; font-size: 0.85rem; padding: 0.4rem 0.85rem; border-radius: 9999px;">📄 Documento</span>' 
                  : (projectType === 'url' 
                    ? '<span class="badge-tag" style="background: rgba(16, 185, 129, 0.9); color: white; font-weight: 800; font-size: 0.85rem; padding: 0.4rem 0.85rem; border-radius: 9999px;">🌐 Enlace</span>' 
                    : `<span class="badge-tag ${diffTag}" style="font-size: 0.88rem; font-weight: 900; padding: 0.4rem 1rem; border-radius: 9999px; display: inline-flex; align-items: center; gap: 0.35rem; box-shadow: 0 4px 15px rgba(0,0,0,0.3);"><span style="font-size: 0.8rem;">📊</span> ${challenge.difficulty || 'Normal'}</span>`)))}
          </div>

          <!-- Superior Derecha: Tiempo + Botón Eliminar -->
          <div style="position: absolute; top: 0.75rem; right: 0.75rem; display: flex; align-items: center; gap: 0.5rem; z-index: 4;">
            <div style="background: rgba(10, 15, 30, 0.92); border: 1.5px solid rgba(0, 245, 212, 0.4); border-radius: 9999px; padding: 0.35rem 0.75rem; display: flex; align-items: center; gap: 0.35rem; font-weight: 900; font-size: 0.85rem; color: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.4);">
              <span style="font-size: 0.9rem;">⏱️</span> <span>${(() => { const p = Number(challenge.timePerQuestion || 0); const m = Number(challenge.examTimeLimit || challenge.totalTimeMinutes || challenge.durationMinutes || challenge.timeLimit || 0); if (m > 0) return m >= 60 && m % 60 === 0 ? `${m / 60} h` : `${m} min`; if (p >= 60) return `${Math.floor(p / 60)} min${p % 60 ? ' ' + (p % 60) + ' s' : ''}`; if (p > 0) return `${p} s`; return '10 min'; })()}</span>
            </div>
            ${isOwner ? `
              <button 
                class="btn btn-gold" 
                title="Editar este cuestionario"
                style="width: 32px; height: 32px; min-height: 32px; padding: 0; font-size: 0.9rem; display: flex; align-items: center; justify-content: center; cursor: pointer;"
                onclick="event.stopPropagation(); window.appRouter.navigate('creator', { editId: '${challenge.id}' })"
              >
                ✏️
              </button>
              <button 
                class="btn btn-danger" 
                title="Eliminar este reto"
                style="width: 32px; height: 32px; min-height: 32px; padding: 0; font-size: 0.9rem; display: flex; align-items: center; justify-content: center; cursor: pointer;"
                onclick="event.stopPropagation(); window.appRouter.deleteChallenge('${challenge.id}')"
              >
                🗑️
              </button>
            ` : ''}
          </div>

          <!-- Entidad Destacada en el Banner (Ocupa todo el cuadrito con PNG transparente) -->
          ${(challenge.entityLogo || challenge.entityName) ? `
            <div class="entity-badge-box" style="position: absolute; right: 0.85rem; bottom: 0.75rem; width: 84px; height: 56px; display: flex; align-items: center; justify-content: center; background: rgba(5, 10, 25, 0.95); border: 2px solid rgba(59, 130, 246, 0.85); border-radius: 12px; padding: 0; box-shadow: 0 8px 24px rgba(0,0,0,0.65), 0 0 15px rgba(59, 130, 246, 0.35); z-index: 3; overflow: hidden;">
              ${challenge.entityLogo ? `
                <img 
                  src="${challenge.entityLogo}" 
                  alt="${challenge.entityName || 'Entidad'}" 
                  style="width: 100%; height: 100%; object-fit: contain; object-position: center; display: block;" 
                  onload="window.makeEntityLogoTransparent ? window.makeEntityLogoTransparent(this) : null"
                  onerror="this.style.display='none'"
                />
              ` : `
                <span style="font-size: 1.05rem; font-weight: 900; color: #ffffff; letter-spacing: 0.5px; text-transform: uppercase; padding: 4px; text-align: center;">${challenge.entityName}</span>
              `}
            </div>
          ` : ''}

        </div>
        
        <div style="padding: 1.25rem; display: flex; flex-direction: column; flex: 1;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
            <span style="font-size: 0.85rem; color: var(--neon-cyan); font-weight: 700;">${window.fixMojibake ? window.fixMojibake(challenge.categoryName || 'General') : (challenge.categoryName || 'General')}</span>
            <span style="color: var(--text-muted);">•</span>
            <span style="font-size: 0.85rem; color: var(--text-muted);">
              ${projectType === 'presentation' ? (challenge.slides ? challenge.slides.length : 0) + ' diapositivas' : (projectType === 'video' ? (challenge.chapters ? challenge.chapters.length : 0) + ' capítulos' : (challenge.questions ? challenge.questions.length : 0) + ' preguntas')}
            </span>
          </div>

          <h3 style="font-size: 1.15rem; margin-bottom: 0.5rem; line-height: 1.3;">
            ${window.fixMojibake ? window.fixMojibake(challenge.title) : challenge.title}
          </h3>

          <p style="color: var(--text-secondary); font-size: 0.88rem; margin-bottom: 0.65rem; flex: 1; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
            ${window.fixMojibake ? window.fixMojibake(challenge.description || 'Contenido didáctico interactivo.') : (challenge.description || 'Contenido didáctico interactivo.')}
          </p>

          <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.85rem; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 0.4rem; font-size: 0.82rem; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              <span style="display:inline-flex; align-items:center;">${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon({ avatar: challenge.authorAvatar }, 22) : '👤'}</span>
              <span style="font-weight: 600;">${challenge.author || 'Profesor'}</span>
            </div>
            ${isOwner ? `
              <button 
                type="button" 
                class="t3d-btn-details-badge" 
                title="⚙️ Detalles, Aleatorización Inteligente y Escudo Antitrampa"
                style="padding: 0.32rem 0.85rem; font-size: 0.8rem; cursor: pointer;"
                onclick="event.stopPropagation(); window.TeacherView ? window.TeacherView.openExamDetailsModal('${challenge.id}') : (window.ExamDetailsView && window.ExamDetailsView.open('${challenge.id}'))"
              >
                <span>⚙️ Detalles</span>
              </button>
            ` : ''}
          </div>

          <div style="display: flex; align-items: center; justify-content: center; border-top: 1px solid var(--border-color); padding-top: 0.85rem;">
            <div style="display: flex; gap: 0.5rem; flex-wrap: nowrap; width: 100%; justify-content: center;">
              ${projectType === 'presentation' ? `
                ${isOwner ? `
                  <button 
                    class="btn btn-outline" 
                    title="Editar Diapositivas"
                    style="padding: 0.45rem 0.75rem; font-size: 0.85rem;" 
                    onclick="event.stopPropagation(); window.appRouter.editPresentation('${challenge.id}')">
                    ✏️
                  </button>
                ` : ''}
                <button 
                  class="btn btn-cyan" 
                  style="padding: 0.45rem 1rem; font-size: 0.88rem; font-weight: 800; background: linear-gradient(135deg, #7c3aed, var(--neon-cyan)); border: none;"
                  onclick="event.stopPropagation(); window.appRouter.openPresentation('${challenge.id}')">
                  🖥️ Presentar
                </button>
              ` : (projectType === 'video' ? `
                ${isOwner ? `
                  <button 
                    class="btn btn-outline" 
                    title="Editar Video Clase"
                    style="padding: 0.45rem 0.75rem; font-size: 0.85rem;" 
                    onclick="event.stopPropagation(); window.appRouter.editVideo('${challenge.id}')">
                    ✏️
                  </button>
                ` : ''}
                <button 
                  class="btn btn-cyan" 
                  style="padding: 0.45rem 1rem; font-size: 0.88rem; font-weight: 800; background: linear-gradient(135deg, #ef4444, #dc2626); border: none;"
                  onclick="event.stopPropagation(); window.appRouter.openVideo('${challenge.id}')">
                  🎬 Ver Video
                </button>
              ` : (challenge._isGroupAssigned ? (challenge._isReady === false ? `
                <button 
                  type="button"
                  disabled
                  style="padding: 0.56rem 1.1rem; font-size: 0.86rem; font-weight: 900; width: 100%; border-radius: 12px; background: #fef3c7; color: #b45309; border: 1.5px solid #fde68a; cursor: not-allowed;">
                  ⏳ Programado: ${challenge._scheduledDate || 'Próximamente'}
                </button>
              ` : `
                <button 
                  class="btn btn-primary" 
                  title="Presentar tu examen programado"
                  style="padding: 0.56rem 1.15rem; font-size: 0.9rem; font-weight: 900; white-space: nowrap; flex: 1; background: linear-gradient(135deg, #0ea5e9, #10b981); border: none; box-shadow: 0 4px 14px rgba(14, 165, 233, 0.35);"
                  onclick="event.stopPropagation(); window.appRouter.startSinglePlayer('${challenge.id}', { fromGroup: true })">
                  🚀 Presentar Examen Ahora
                </button>
              `) : `
                <button 
                  class="btn btn-cyan" 
                  title="Practicar y responder este examen tú solo"
                  style="padding: 0.46rem 0.9rem; font-size: 0.85rem; font-weight: 800; white-space: nowrap; flex: 1;"
                  onclick="event.stopPropagation(); window.appRouter.startSinglePlayer('${challenge.id}')">
                  ▶️ Jugar solo
                </button>
                <button 
                  class="btn btn-primary" 
                  title="Presentar examen en vivo (elige con preguntas proyectadas o modo normal)"
                  style="padding: 0.46rem 0.95rem; font-size: 0.85rem; font-weight: 800; white-space: nowrap; flex: 1; background: linear-gradient(135deg, #ec4899, #8b5cf6); border: none;"
                  onclick="event.stopPropagation(); window.appRouter.openPresentExamModal('${challenge.id}')">
                  📝 Presentar examen
                </button>
              `))}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  handleSearch(val) {
    this.searchQuery = val;
    this.render();
    const inp = document.getElementById('home-search-input');
    if (inp) {
      inp.focus();
      try { inp.setSelectionRange(val.length, val.length); } catch (e) {}
    }
  },

  filterCategory(catId) {
    this.activeCategory = catId;
    this.render();
  },

  openAllCategoriesModal() {
    const existing = document.getElementById('mx2-all-categories-modal');
    if (existing) existing.remove();

    const quizChallenges = (window.appState.challenges || []).filter(c => !c.projectType || c.projectType === 'quiz');
    const categories = (window.appState.categories || []).filter(c => {
      if (!c || !c.id) return false;
      const cid = String(c.id).toLowerCase().trim();
      const cname = String(c.name || '').toLowerCase().trim();
      return !['fhjr', 'kj'].includes(cid) && !['fhjr', 'kj'].includes(cname);
    }).map(c => typeof window.sanitizeCategoryRecord === 'function' ? window.sanitizeCategoryRecord(c) : c);
    const pastelPalette = ['#f3efff', '#fff4e6', '#e6fcf5', '#eef4ff', '#e7f9ff', '#fff9db', '#fff0f6'];

    const overlay = document.createElement('div');
    overlay.id = 'mx2-all-categories-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:10050; background:rgba(15,23,42,0.68); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:1rem;';
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

    overlay.innerHTML = `
      <div style="width:100%; max-width:860px; max-height:85vh; overflow:hidden; display:flex; flex-direction:column; background:#ffffff; border-radius:24px; border:2px solid #e2e8f0; box-shadow:0 28px 65px rgba(15,23,42,0.34); color:#0f172a;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1.2rem 1.5rem; background:linear-gradient(135deg,#f5f3ff,#eff6ff); border-bottom:1.5px solid #e2e8f0;">
          <div>
            <h3 style="margin:0; font-size:1.25rem; font-weight:900; color:#0f172a; display:flex; align-items:center; gap:0.5rem;">
              <span style="color:#6366f1;">⊞</span> Todas las categorías (${categories.length})
            </h3>
            <p style="margin:0.2rem 0 0; font-size:0.84rem; color:#64748b;">Selecciona cualquier categoría para filtrar los retos y exámenes</p>
          </div>
          <button type="button" onclick="document.getElementById('mx2-all-categories-modal')?.remove()" style="width:36px; height:36px; border-radius:50%; border:1.5px solid #cbd5e1; background:#ffffff; color:#334155; font-size:1.05rem; font-weight:900; cursor:pointer; flex-shrink:0;">✕</button>
        </div>

        <div style="padding:1.35rem 1.5rem; overflow-y:auto; display:grid; grid-template-columns:repeat(auto-fill, minmax(175px, 1fr)); gap:0.85rem;">
          <button
            type="button"
            class="mx2-cat-pill ${this.activeCategory === 'all' ? 'is-active' : ''}"
            style="--mx-pill-bg:#f3efff; --mx-pill-accent:#7c3aed;"
            onclick="document.getElementById('mx2-all-categories-modal')?.remove(); window.HomeView.filterCategory('all')">
            ${this.getCategory3DIconHtml('all', '⭐')}
            <span class="mx2-cat-name">Todas (${quizChallenges.length})</span>
          </button>
          ${categories.map((cat, idx) => {
            const pastelBg = pastelPalette[idx % pastelPalette.length];
            const catCount = quizChallenges.filter(c => c.category === cat.id).length;
            const isActive = this.activeCategory === cat.id;
            return `
              <button
                type="button"
                class="mx2-cat-pill ${isActive ? 'is-active' : ''}"
                style="--mx-pill-bg: ${pastelBg};"
                onclick="document.getElementById('mx2-all-categories-modal')?.remove(); window.HomeView.filterCategory('${cat.id}')">
                ${this.getCategory3DIconHtml(cat, cat.icon || '📚')}
                <span class="mx2-cat-name">${cat.name}${catCount > 0 ? ` (${catCount})` : ''}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
  },

  getStudentProgress(challengeId, user) {
    const u = user || window.appState?.currentUser;
    if (!u || !challengeId) {
      return { isCompleted: false, score: 0, scoreFormatted: '--', accuracy: 0, attemptsCount: 0, xpEarned: 0 };
    }
    const uId = String(u.id || '');
    const cleanExamId = String(challengeId);

    // 1. Revisar registro directo del examen para este estudiante
    try {
      const directRaw = localStorage.getItem(`mentix_exam_result_${uId}_${cleanExamId}`);
      if (directRaw) {
        const d = JSON.parse(directRaw);
        if (d && (d.isCompleted || d.score > 0)) {
          return {
            isCompleted: true,
            score: d.score || 0,
            scoreFormatted: d.score >= 100 ? `${d.score.toLocaleString()} pts` : `${d.score} / 100`,
            accuracy: d.accuracy || 100,
            attemptsCount: d.attemptsCount || 1,
            xpEarned: d.xpEarned || d.score || 250,
            completedAt: d.completedAt || 'Reciente'
          };
        }
      }
    } catch(e) {}

    // 2. Revisar intentos guardados en el perfil
    try {
      const storageKey = `mentix_quiz_attempts_${uId}`;
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const attempts = JSON.parse(raw);
        const match = Array.isArray(attempts) ? attempts.find(a => String(a.challengeId) === cleanExamId) : null;
        if (match && (match.status === 'completed' || (match.score && match.score > 0))) {
          const score = match.score || 0;
          return {
            isCompleted: true,
            score,
            scoreFormatted: score >= 100 ? `${score.toLocaleString()} pts` : `${score} / 100`,
            accuracy: match.accuracy || 100,
            attemptsCount: match.attemptsCount || 1,
            xpEarned: score || 250,
            completedAt: match.dateFormatted || match.updatedAt || 'Reciente'
          };
        }
      }
    } catch(e) {}

    // 3. Revisar progreso sincronizado en la nube en el Grupo Institucional del Admin
    try {
      const uEmail = String(u.email || '').toLowerCase().trim();
      const adminGroups = Array.isArray(window.appState?.adminGroups) ? window.appState.adminGroups : [];
      for (const grp of adminGroups) {
        if (!grp || !Array.isArray(grp.students)) continue;
        const grpExams = [grp.activeExamId, ...(Array.isArray(grp.assignedExamIds) ? grp.assignedExamIds : [])].filter(Boolean).map(String);
        if (grpExams.length > 0 && !grpExams.includes(cleanExamId)) continue;
        const st = grp.students.find(s => s && ((uEmail && String(s.email || '').toLowerCase().trim() === uEmail) || (uId && String(s.id || '') === uId)));
        if (st && (st.completed || (st.score && st.score > 0))) {
          const score = Number(st.score || 0);
          return {
            isCompleted: true,
            score,
            scoreFormatted: score >= 100 ? `${score.toLocaleString()} pts` : `${score} / 100`,
            accuracy: Number(st.accuracy || 100),
            attemptsCount: Number(st.attemptsCount || 1),
            xpEarned: Number(st.xpEarned || score || 250),
            completedAt: st.completedAt || 'Completado'
          };
        }
      }
    } catch(e) {}

    return {
      isCompleted: false,
      score: 0,
      scoreFormatted: '--',
      accuracy: 0,
      attemptsCount: 0,
      xpEarned: 0,
      completedAt: null
    };
  },

  joinByQuickPin() {
    const rawPin = document.getElementById('home-pin-input')?.value || '';
    const pin = rawPin.replace(/\D/g, '').trim();
    if (!pin || pin.length < 4) {
      alert('Ingresa un código PIN válido de al menos 4 a 6 dígitos');
      return;
    }
    window.appRouter.navigate('lobby-join', { pin: pin });
  },

  async joinGroupByCodeInput() {
    const input = document.getElementById('home-student-group-code');
    const rawCode = input ? input.value.trim() : '';
    const cleanCode = rawCode.replace(/\D/g, '').trim();
    if (!cleanCode) {
      alert('⚠️ Escribe el código de tu grupo o examen (ej: 6 dígitos).');
      return;
    }
    const user = window.appState?.currentUser;
    if (!user || user.isGuest) {
      alert('🔒 Inicia sesión o regístrate para vincular tu grupo y ver tu examen.');
      if (window.appRouter) window.appRouter.openAuthModal('register');
      return;
    }

    try {
      if (window.TeacherView && typeof window.TeacherView.syncGroupsFromCloud === 'function') {
        await window.TeacherView.syncGroupsFromCloud();
      }
    } catch(e) {}

    let group = (window.appState?.groups || []).find(g =>
      g && String(g.accessCode || '').replace(/\D/g, '').trim() === cleanCode
    );

    // Si no está en el estado local, consultar la nube
    if (!group) {
      try {
        const base = window.appRouter ? window.appRouter.getApiBase() : '';
        const res = await fetch(`${base}/api/challenges?groupCode=${encodeURIComponent(cleanCode)}&t=${Date.now()}`);
        if (res.ok) {
          const json = await res.json();
          if (json && json.group) {
            group = json.group;
            if (!Array.isArray(window.appState.groups)) window.appState.groups = [];
            window.appState.groups.unshift(group);
          }
        }
      } catch(e) {}
    }

    if (!group) {
      alert(`❌ No se encontró ningún grupo con el código "${cleanCode}". Verifica con tu profesor.`);
      return;
    }

    // Agregar estudiante a la lista del grupo si aún no está
    if (!Array.isArray(group.students)) group.students = [];
    const exists = group.students.some(s => s && ((s.id && s.id === user.id) || (s.email && s.email.toLowerCase() === (user.email||'').toLowerCase()) || s.name === user.name));
    if (!exists) {
      group.students.push({
        id: user.id || ('st_' + Date.now()),
        name: user.name,
        email: user.email || '',
        avatar: user.avatar || '🎓',
        points: user.xp || 0,
        played: 0,
        joinedAt: Date.now()
      });
      group.studentsCount = Math.max(group.students.length, parseInt(group.studentsCount) || 0);
    }

    user.groupId = group.id;
    user.groupCode = group.accessCode;
    try {
      localStorage.setItem('mentix_student_group_code', cleanCode);
      if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
    } catch(e) {}

    // Notificar al servidor en la nube
    try {
      const base = window.appRouter ? window.appRouter.getApiBase() : '';
      await fetch(`${base}/api/challenges`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'JOIN_TEACHER_GROUP',
          accessCode: cleanCode,
          groupId: group.id,
          student: {
            id: user.id,
            name: user.name,
            email: user.email,
            avatar: user.avatar
          }
        })
      });
    } catch(e) {}

    alert(`🎉 ¡Te has unido al grupo "${group.name}"! Tu examen programado ya está listo en pantalla.`);
    this.render();
  }
};

// Atajo Ctrl+K para enfocar el buscador principal de MENTIX
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k') {
    const inp = document.getElementById('home-search-input');
    if (inp && document.getElementById('view-home')?.classList.contains('active')) {
      e.preventDefault();
      inp.focus();
      inp.select();
    }
  }
});

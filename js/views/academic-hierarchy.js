// ============================================
// MENTIX - GESTIÓN ACADÉMICA MULTINIVEL
// Jerarquía: Institución -> Curso -> Grupo -> Evaluaciones Compartidas
// Persistencia: Supabase (govdata_wizard_drafts) + respaldo local
// ============================================

window.AcademicHierarchyView = {
  KEY: 'mentix_academic_hierarchy_v1',
  viewMode: 'cards', // 'cards' | 'tree'
  searchQuery: '',
  selectedInstId: null,
  selectedCourseId: null,
  selectedGroupId: null,
  expandedNodes: new Set(),
  _data: { institutions: [] },
  _loaded: false,

  getOwnerKey() {
    const u = window.appState?.currentUser || {};
    return String(u.email || u.id || u.name || 'docente').toLowerCase().trim();
  },

  async loadFromSupabase() {
    const owner = this.getOwnerKey();
    const docId = `${this.KEY}_${owner}`;
    try {
      if (window.supabaseService && window.supabaseService.client) {
        const { data } = await window.supabaseService.client
          .from('govdata_wizard_drafts')
          .select('draft_data')
          .eq('id', docId)
          .maybeSingle();
        if (data && data.draft_data && Array.isArray(data.draft_data.institutions)) {
          this._data = data.draft_data;
          localStorage.setItem(docId, JSON.stringify(this._data));
          this._loaded = true;
          return this._data;
        }
      }
    } catch (e) { console.warn('AcademicHierarchy load:', e); }
    try {
      const local = JSON.parse(localStorage.getItem(docId) || 'null');
      if (local && Array.isArray(local.institutions)) this._data = local;
    } catch (e) {}
    this._loaded = true;
    return this._data;
  },

  async saveToSupabase() {
    const owner = this.getOwnerKey();
    const docId = `${this.KEY}_${owner}`;
    this._data.updatedAt = Date.now();
    try { localStorage.setItem(docId, JSON.stringify(this._data)); } catch (e) {}
    try {
      if (window.supabaseService && window.supabaseService.client) {
        await window.supabaseService.client.from('govdata_wizard_drafts').upsert({
          id: docId,
          project_id: this.KEY,
          author: owner,
          current_step: 1,
          completed_steps: [],
          draft_data: this._data,
          updated_at: new Date().toISOString()
        });
      }
    } catch (e) { console.warn('AcademicHierarchy save:', e); }
  },

  uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  },

  toggleNode(id) {
    if (this.expandedNodes.has(id)) this.expandedNodes.delete(id);
    else this.expandedNodes.add(id);
    this.refresh();
  },

  setViewMode(mode) {
    this.viewMode = mode;
    this.refresh();
  },

  setSearch(q) {
    this.searchQuery = String(q || '').trim().toLowerCase();
    this.refresh();
  },

  navigateTo(instId = null, courseId = null, groupId = null) {
    this.selectedInstId = instId;
    this.selectedCourseId = courseId;
    this.selectedGroupId = groupId;
    this.refresh();
  },

  refresh() {
    document.getElementById('ah-fullpage-overlay')?.remove();
    const host = document.getElementById('mentix-academic-hierarchy-root');
    if (host) host.innerHTML = this.renderInner();
  },

  openChoiceModal() {
    document.getElementById('ah-modal')?.remove();
    const m = document.createElement('div');
    m.id = 'ah-modal';
    m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
    m.innerHTML = `
      <div style="width:100%;max-width:640px;background:#fff;color:#0f172a;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.35);">
        <div style="padding:1rem 1.4rem;background:linear-gradient(90deg,#f8fafc,#fdf2f8);border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;">
          <div><div style="font-size:0.72rem;font-weight:900;color:#4f46e5;letter-spacing:0.6px;">🏛️ CONFIGURACIÓN ACADÉMICA</div><div style="font-weight:950;font-size:1.1rem;">Elige cómo deseas organizar tu sala</div></div>
          <button type="button" onclick="document.getElementById('ah-modal').remove()" style="width:32px;height:32px;border-radius:50%;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:900;">✕</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;">
          <div style="padding:1.4rem;background:#fff5f7;border-right:1px solid #e2e8f0;text-align:center;display:flex;flex-direction:column;align-items:center;gap:0.6rem;">
            <div style="width:62px;height:62px;border-radius:18px;background:#f3e8ff;display:flex;align-items:center;justify-content:center;font-size:2rem;">🏛️</div>
            <div style="font-weight:950;font-size:1.05rem;">Sala para Institución</div>
            <div style="font-size:0.8rem;color:#475569;line-height:1.4;">Administra diversos cursos dentro de una misma sala institucional compartida.</div>
            <button type="button" onclick="document.getElementById('ah-modal').remove();window.AdminView.openAdminGroupModal(null);" style="margin-top:auto;padding:0.55rem 1.1rem;border-radius:999px;border:none;background:linear-gradient(90deg,#ec4899,#a855f7);color:#fff;font-weight:900;font-size:0.82rem;cursor:pointer;">🏛️ Elegir Institución</button>
          </div>
          <div style="padding:1.4rem;background:#f0fdf9;text-align:center;display:flex;flex-direction:column;align-items:center;gap:0.6rem;">
            <div style="width:62px;height:62px;border-radius:18px;background:#dcfce7;display:flex;align-items:center;justify-content:center;font-size:2rem;">📚</div>
            <div style="font-weight:950;font-size:1.05rem;">Solo para un Curso</div>
            <div style="font-size:0.8rem;color:#475569;line-height:1.4;">Espacio académico independiente únicamente para este curso y sus grupos.</div>
            <button type="button" onclick="document.getElementById('ah-modal').remove();window.AcademicHierarchyView.openInstitutionModal(null);" style="margin-top:auto;padding:0.55rem 1.1rem;border-radius:999px;border:none;background:linear-gradient(90deg,#2563eb,#0d9488);color:#fff;font-weight:900;font-size:0.82rem;cursor:pointer;">📚 Elegir solo un curso</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(m);
  },

  openInstitutionModal(instId = null) {
    document.getElementById('ah-modal')?.remove();
    const inst = instId ? this._data.institutions.find(i => i.id === instId) : null;
    const m = document.createElement('div');
    m.id = 'ah-modal';
    m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
    m.innerHTML = `
      <div style="width:100%;max-width:520px;background:#fff;color:#0f172a;border-radius:22px;padding:1.5rem;border-top:4px solid #0891b2;box-shadow:0 24px 60px rgba(0,0,0,0.35);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;">
          <h3 style="margin:0;font-weight:950;">📚 ${inst ? 'Editar Curso' : 'Nuevo Curso Independiente'}</h3>
          <button type="button" onclick="document.getElementById('ah-modal').remove()" style="width:30px;height:30px;border-radius:50%;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:900;">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          <input id="ah-inst-name" value="${inst?.name || ''}" placeholder="Nombre del curso *" style="padding:0.7rem;border-radius:10px;border:1.5px solid #cbd5e1;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;">
            <input id="ah-inst-logo" value="${inst?.logo || '📚'}" placeholder="Emoji" style="padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;">
            <input id="ah-inst-period" value="${inst?.period || '2026-1'}" placeholder="Periodo (ej: 2026-1)" style="padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;">
          </div>
          <input id="ah-inst-color" type="color" value="${inst?.color || '#0891b2'}" style="width:100%;height:38px;border-radius:8px;border:1px solid #cbd5e1;">
          <textarea id="ah-inst-desc" placeholder="Descripción del curso..." rows="2" style="padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;">${inst?.description || ''}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:1rem;">
          <button type="button" onclick="document.getElementById('ah-modal').remove()" style="padding:0.5rem 1rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:700;">Cancelar</button>
          <button type="button" onclick="window.AcademicHierarchyView.saveInstitution('${instId || ''}')" style="padding:0.5rem 1.2rem;border-radius:999px;border:none;background:#0891b2;color:#fff;cursor:pointer;font-weight:900;">💾 Guardar Curso</button>
        </div>
      </div>`;
    document.body.appendChild(m);
  },

  async saveInstitution(instId) {
    const name = document.getElementById('ah-inst-name')?.value.trim();
    if (!name) return alert('Ingresa el nombre de la institución.');
    const payload = {
      name,
      logo: document.getElementById('ah-inst-logo')?.value.trim() || '🏛️',
      period: document.getElementById('ah-inst-period')?.value.trim() || '2026-1',
      color: document.getElementById('ah-inst-color')?.value || '#6366f1',
      description: document.getElementById('ah-inst-desc')?.value.trim() || ''
    };
    if (instId) {
      const idx = this._data.institutions.findIndex(i => i.id === instId);
      if (idx >= 0) this._data.institutions[idx] = { ...this._data.institutions[idx], ...payload };
    } else {
      const newInst = { id: this.uid('inst'), ...payload, courses: [] };
      this._data.institutions.push(newInst);
      this.selectedInstId = newInst.id;
      this.selectedCourseId = null;
      this.selectedGroupId = null;
    }
    this._showInstForm = false;
    document.getElementById('ah-modal')?.remove();
    await this.saveToSupabase();
    this.refresh();
  },

  async deleteInstitution(instId) {
    const inst = this._data.institutions.find(i => i.id === instId);
    if (!inst) return;
    const cCount = (inst.courses || []).length;
    if (!confirm(`⚠️ ¿Eliminar "${inst.name}"?${cCount > 0 ? ` Contiene ${cCount} curso(s) y sus grupos/asignaciones.` : ''}`)) return;
    this._data.institutions = this._data.institutions.filter(i => i.id !== instId);
    if (this.selectedInstId === instId) this.navigateTo(null, null, null);
    await this.saveToSupabase();
    this.refresh();
  },

  openCourseModal(instId, courseId = null) {
    const inst = this._data.institutions.find(i => i.id === instId);
    if (!inst) return;
    const course = courseId ? (inst.courses || []).find(c => c.id === courseId) : null;
    const m = document.createElement('div');
    m.id = 'ah-modal';
    m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
    m.innerHTML = `
      <div style="width:100%;max-width:640px;background:#fff;color:#0f172a;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.35);">
        <div style="padding:1rem 1.4rem;background:linear-gradient(90deg,#f8fafc,#fdf2f8);border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;">
          <div><div style="font-size:0.72rem;font-weight:900;color:#059669;letter-spacing:0.6px;">📚 CREAR CURSO EN ${inst.name.toUpperCase()}</div><div style="font-weight:950;font-size:1.1rem;">Elige cómo organizar este curso</div></div>
          <button type="button" onclick="document.getElementById('ah-modal').remove()" style="width:32px;height:32px;border-radius:50%;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:900;">✕</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;">
          <div style="padding:1.4rem;background:#fff5f7;border-right:1px solid #e2e8f0;text-align:center;display:flex;flex-direction:column;align-items:center;gap:0.6rem;">
            <div style="width:62px;height:62px;border-radius:18px;background:#f3e8ff;display:flex;align-items:center;justify-content:center;font-size:2rem;">🏛️</div>
            <div style="font-weight:950;font-size:1.05rem;">Sala para Institución</div>
            <div style="font-size:0.8rem;color:#475569;line-height:1.4;">Administra diversos cursos dentro de una misma sala institucional compartida.</div>
            <button type="button" onclick="document.getElementById('ah-course-mode-val').value='institution_room';document.getElementById('ah-course-form').style.display='block';" style="margin-top:auto;padding:0.55rem 1.1rem;border-radius:999px;border:none;background:linear-gradient(90deg,#ec4899,#a855f7);color:#fff;font-weight:900;font-size:0.82rem;cursor:pointer;">🏛️ Elegir Institución</button>
          </div>
          <div style="padding:1.4rem;background:#f0fdf9;text-align:center;display:flex;flex-direction:column;align-items:center;gap:0.6rem;">
            <div style="width:62px;height:62px;border-radius:18px;background:#dcfce7;display:flex;align-items:center;justify-content:center;font-size:2rem;">📚</div>
            <div style="font-weight:950;font-size:1.05rem;">Solo para un Curso</div>
            <div style="font-size:0.8rem;color:#475569;line-height:1.4;">Espacio académico independiente únicamente para este curso y sus grupos.</div>
            <button type="button" onclick="document.getElementById('ah-course-mode-val').value='single_course';document.getElementById('ah-course-form').style.display='block';" style="margin-top:auto;padding:0.55rem 1.1rem;border-radius:999px;border:none;background:linear-gradient(90deg,#2563eb,#0d9488);color:#fff;font-weight:900;font-size:0.82rem;cursor:pointer;">📚 Elegir solo un curso</button>
          </div>
        </div>
        <div id="ah-course-form" style="display:${course ? 'block' : 'none'};padding:1.1rem 1.4rem;border-top:1px solid #e2e8f0;background:#ffffff;">
          <input type="hidden" id="ah-course-mode-val" value="${course?.mode || 'single_course'}">
          <input id="ah-course-name" value="${course?.name || ''}" placeholder="Nombre del curso / asignatura *" style="width:100%;padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;margin-bottom:0.6rem;box-sizing:border-box;">
          <textarea id="ah-course-desc" placeholder="Descripción..." rows="2" style="width:100%;padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;box-sizing:border-box;">${course?.description || ''}</textarea>
          <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:0.75rem;">
            <button type="button" onclick="document.getElementById('ah-modal').remove()" style="padding:0.45rem 1rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:700;">Cancelar</button>
            <button type="button" onclick="window.AcademicHierarchyView.saveCourse('${instId}','${courseId || ''}')" style="padding:0.45rem 1.2rem;border-radius:999px;border:none;background:#0891b2;color:#fff;cursor:pointer;font-weight:900;">💾 Guardar</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(m);
  },

  async saveCourse(instId, courseId) {
    const inst = this._data.institutions.find(i => i.id === instId);
    const name = document.getElementById('ah-course-name')?.value.trim();
    if (!inst || !name) return alert('Ingresa el nombre del curso.');
    inst.courses = inst.courses || [];
    const desc = document.getElementById('ah-course-desc')?.value.trim() || '';
    const mode = document.getElementById('ah-course-mode-val')?.value || 'single_course';
    if (courseId) {
      const idx = inst.courses.findIndex(c => c.id === courseId);
      if (idx >= 0) inst.courses[idx] = { ...inst.courses[idx], name, description: desc, mode };
    } else {
      inst.courses.push({ id: this.uid('crs'), name, description: desc, mode, groups: [] });
    }
    this._showInstForm = false;
    document.getElementById('ah-modal')?.remove();
    await this.saveToSupabase();
    this.refresh();
  },

  openGroupModal(instId, courseId) {
    const inst = this._data.institutions.find(i => i.id === instId);
    const course = inst?.courses?.find(c => c.id === courseId);
    if (!course) return;
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    const m = document.createElement('div');
    m.id = 'ah-modal';
    m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
    m.innerHTML = `
      <div style="width:100%;max-width:440px;background:#fff;color:#0f172a;border-radius:20px;padding:1.4rem;border-top:4px solid #10b981;box-shadow:0 24px 60px rgba(0,0,0,0.35);">
        <h3 style="margin:0 0 1rem;font-weight:950;">👥 Nuevo Grupo en ${course.name}</h3>
        <input id="ah-grp-name" placeholder="Nombre del grupo (ej: Grupo A - Mañana) *" style="width:100%;padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;margin-bottom:0.7rem;box-sizing:border-box;">
        <input id="ah-grp-pin" value="${pin}" placeholder="PIN de acceso" style="width:100%;padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;box-sizing:border-box;">
        <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:1rem;">
          <button type="button" onclick="document.getElementById('ah-modal').remove()" style="padding:0.5rem 1rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:700;">Cancelar</button>
          <button type="button" onclick="window.AcademicHierarchyView.saveGroup('${instId}','${courseId}')" style="padding:0.5rem 1.2rem;border-radius:999px;border:none;background:#10b981;color:#fff;cursor:pointer;font-weight:900;">💾 Crear Grupo</button>
        </div>
      </div>`;
    document.body.appendChild(m);
  },

  async saveGroup(instId, courseId) {
    const inst = this._data.institutions.find(i => i.id === instId);
    const course = inst?.courses?.find(c => c.id === courseId);
    const name = document.getElementById('ah-grp-name')?.value.trim();
    if (!course || !name) return alert('Ingresa el nombre del grupo.');
    course.groups = course.groups || [];
    course.groups.push({
      id: this.uid('grp'),
      name,
      pin: document.getElementById('ah-grp-pin')?.value.trim() || String(Date.now()).slice(-6),
      assignments: []
    });
    this._showInstForm = false;
    document.getElementById('ah-modal')?.remove();
    await this.saveToSupabase();
    this.refresh();
  },

  openAssignExamModal(instId, courseId, groupId) {
    const exams = (window.appState?.challenges || []).filter(c => c && c.title);
    const m = document.createElement('div');
    m.id = 'ah-modal';
    m.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:1rem;';
    m.innerHTML = `
      <div style="width:100%;max-width:500px;background:#fff;color:#0f172a;border-radius:20px;padding:1.4rem;border-top:4px solid #a855f7;box-shadow:0 24px 60px rgba(0,0,0,0.35);">
        <h3 style="margin:0 0 0.85rem;font-weight:950;">📝 Asignar Evaluación Compartida</h3>
        <select id="ah-asg-exam" style="width:100%;padding:0.65rem;border-radius:10px;border:1.5px solid #cbd5e1;margin-bottom:0.7rem;">
          ${exams.map(e => `<option value="${e.id}">${e.title} (${(e.questions || []).length} preg.)</option>`).join('')}
        </select>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.6rem;margin-bottom:0.7rem;">
          <input id="ah-asg-mins" type="number" value="20" placeholder="Duración (min)" style="padding:0.6rem;border-radius:10px;border:1.5px solid #cbd5e1;">
          <input id="ah-asg-att" type="number" value="1" placeholder="Intentos" style="padding:0.6rem;border-radius:10px;border:1.5px solid #cbd5e1;">
        </div>
        <label style="display:flex;align-items:center;gap:0.45rem;font-size:0.86rem;font-weight:700;"><input type="checkbox" id="ah-asg-rand" checked> Aleatorizar preguntas y respuestas</label>
        <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:1rem;">
          <button type="button" onclick="document.getElementById('ah-modal').remove()" style="padding:0.5rem 1rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:700;">Cancelar</button>
          <button type="button" onclick="window.AcademicHierarchyView.saveAssignment('${instId}','${courseId}','${groupId}')" style="padding:0.5rem 1.2rem;border-radius:999px;border:none;background:#7c3aed;color:#fff;cursor:pointer;font-weight:900;">✅ Asignar</button>
        </div>
      </div>`;
    document.body.appendChild(m);
  },

  async saveAssignment(instId, courseId, groupId) {
    const inst = this._data.institutions.find(i => i.id === instId);
    const course = inst?.courses?.find(c => c.id === courseId);
    const grp = course?.groups?.find(g => g.id === groupId);
    const examId = document.getElementById('ah-asg-exam')?.value;
    const exam = (window.appState?.challenges || []).find(e => String(e.id) === String(examId));
    if (!grp || !exam) return;
    grp.assignments = grp.assignments || [];
    grp.assignments.push({
      id: this.uid('asg'),
      examId: exam.id,
      examTitle: exam.title,
      version: Number(exam.version || 1),
      durationMins: Number(document.getElementById('ah-asg-mins')?.value || 20),
      attempts: Number(document.getElementById('ah-asg-att')?.value || 1),
      randomize: !!document.getElementById('ah-asg-rand')?.checked,
      pin: grp.pin,
      assignedAt: new Date().toISOString()
    });
    this._showInstForm = false;
    document.getElementById('ah-modal')?.remove();
    await this.saveToSupabase();
    this.refresh();
  },

  renderInner() {
    if (this._showInstForm) {
      const inst = this._editingInstId ? this._data.institutions.find(i => i.id === this._editingInstId) : null;
      return `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.1rem;padding-bottom:0.85rem;border-bottom:2px solid #e2e8f0;">
          <div>
            <h2 style="margin:0;font-size:1.35rem;font-weight:950;color:#0f172a;">🏛️ ${inst ? 'Configurar Institución' : 'Panel de Nueva Institución'}</h2>
            <p style="margin:0.2rem 0 0;font-size:0.84rem;color:#64748b;">Crea tu espacio institucional para organizar cursos, grupos y evaluaciones compartidas.</p>
          </div>
          <button type="button" onclick="window.AcademicHierarchyView._showInstForm=false;window.AcademicHierarchyView.refresh()" style="padding:0.45rem 1rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;cursor:pointer;font-weight:800;">← Volver</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.9rem;max-width:760px;">
          <div style="grid-column:1/-1;"><label style="font-size:0.8rem;font-weight:800;display:block;margin-bottom:0.3rem;">Nombre de la Institución *</label><input id="ah-inst-name" value="${inst?.name || ''}" placeholder="Ej: Colegio San José, Universidad Nacional..." style="width:100%;padding:0.7rem;border-radius:12px;border:1.5px solid #cbd5e1;box-sizing:border-box;"></div>
          <div><label style="font-size:0.8rem;font-weight:800;display:block;margin-bottom:0.3rem;">Logotipo / Emoji</label><input id="ah-inst-logo" value="${inst?.logo || '🏛️'}" style="width:100%;padding:0.7rem;border-radius:12px;border:1.5px solid #cbd5e1;box-sizing:border-box;"></div>
          <div><label style="font-size:0.8rem;font-weight:800;display:block;margin-bottom:0.3rem;">Periodo Académico</label><input id="ah-inst-period" value="${inst?.period || '2026-1'}" style="width:100%;padding:0.7rem;border-radius:12px;border:1.5px solid #cbd5e1;box-sizing:border-box;"></div>
          <div><label style="font-size:0.8rem;font-weight:800;display:block;margin-bottom:0.3rem;">Color Institucional</label><input id="ah-inst-color" type="color" value="${inst?.color || '#6366f1'}" style="width:100%;height:42px;border-radius:10px;border:1px solid #cbd5e1;"></div>
          <div style="grid-column:1/-1;"><label style="font-size:0.8rem;font-weight:800;display:block;margin-bottom:0.3rem;">Descripción</label><textarea id="ah-inst-desc" placeholder="Descripción de la institución..." rows="2" style="width:100%;padding:0.7rem;border-radius:12px;border:1.5px solid #cbd5e1;box-sizing:border-box;">${inst?.description || ''}</textarea></div>
        </div>
        <div style="display:flex;gap:0.6rem;margin-top:1.15rem;">
          <button type="button" onclick="window.AcademicHierarchyView._showInstForm=false;window.AcademicHierarchyView.refresh()" style="padding:0.55rem 1.2rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:800;">Cancelar</button>
          <button type="button" onclick="window.AcademicHierarchyView.saveInstitution('${this._editingInstId || ''}')" style="padding:0.55rem 1.4rem;border-radius:999px;border:none;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#fff;cursor:pointer;font-weight:900;">💾 Guardar Institución</button>
        </div>`;
    }
    const insts = this._data.institutions || [];
    const q = this.searchQuery;
    const filteredInsts = q ? insts.filter(i => i.name.toLowerCase().includes(q) || (i.courses || []).some(c => c.name.toLowerCase().includes(q))) : insts;
    const selInst = insts.find(i => i.id === this.selectedInstId);
    const selCourse = selInst?.courses?.find(c => c.id === this.selectedCourseId);
    const selGroup = selCourse?.groups?.find(g => g.id === this.selectedGroupId);

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.9rem;">
        <div>
          <h2 style="margin:0;font-size:1.22rem;font-weight:950;">🏛️ Gestión Académica Multinivel</h2>
          <div style="font-size:0.8rem;opacity:0.78;">Instituciones → Cursos → Grupos → Evaluaciones compartidas</div>
        </div>
        <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center;">
          <input type="text" value="${this.searchQuery}" oninput="window.AcademicHierarchyView.setSearch(this.value)" placeholder="🔍 Buscar..." style="padding:0.38rem 0.75rem;border-radius:999px;border:1px solid #cbd5e1;font-size:0.8rem;">
          <button type="button" onclick="window.AcademicHierarchyView.setViewMode('${this.viewMode === 'cards' ? 'tree' : 'cards'}')" style="padding:0.38rem 0.8rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:800;font-size:0.78rem;cursor:pointer;">${this.viewMode === 'cards' ? '🌳 Vista Árbol' : '🗂️ Vista Tarjetas'}</button>
          <button type="button" onclick="window.AcademicHierarchyView.openInstitutionModal()" style="padding:0.4rem 0.9rem;border-radius:999px;border:none;background:linear-gradient(135deg,#6366f1,#4f46e5);color:#fff;font-weight:900;font-size:0.8rem;cursor:pointer;">+ Institución</button>
        </div>
      </div>

      <div style="display:flex;gap:0.4rem;align-items:center;font-size:0.8rem;margin-bottom:0.85rem;flex-wrap:wrap;">
        <button type="button" onclick="window.AcademicHierarchyView.navigateTo(null,null,null)" style="background:none;border:none;color:#4f46e5;font-weight:800;cursor:pointer;padding:0;">🏛️ Instituciones (${insts.length})</button>
        ${selInst ? `<span>/</span><button type="button" onclick="window.AcademicHierarchyView.navigateTo('${selInst.id}',null,null)" style="background:none;border:none;color:#0891b2;font-weight:800;cursor:pointer;padding:0;">${selInst.logo} ${selInst.name}</button>` : ''}
        ${selCourse ? `<span>/</span><button type="button" onclick="window.AcademicHierarchyView.navigateTo('${selInst.id}','${selCourse.id}',null)" style="background:none;border:none;color:#059669;font-weight:800;cursor:pointer;padding:0;">📚 ${selCourse.name}</button>` : ''}
        ${selGroup ? `<span>/</span><span style="font-weight:900;">👥 ${selGroup.name}</span>` : ''}
      </div>

      ${this.viewMode === 'tree' ? `
        <div style="display:flex;flex-direction:column;gap:0.45rem;">
          ${filteredInsts.map(i => `
            <div style="padding:0.65rem 0.9rem;border-radius:12px;background:#ffffff;color:#0f172a;border-left:4px solid ${i.color || '#6366f1'};border:1px solid #e2e8f0;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span onclick="window.AcademicHierarchyView.toggleNode('${i.id}')" style="font-weight:900;cursor:pointer;">${this.expandedNodes.has(i.id) ? '▾' : '▸'} ${i.logo} ${i.name} <small style="opacity:0.7;">(${(i.courses || []).length} cursos)</small></span>
                <button type="button" onclick="window.AcademicHierarchyView.openCourseModal('${i.id}')" style="padding:0.2rem 0.6rem;border-radius:999px;border:none;background:#e0f2fe;color:#0369a1;font-weight:800;font-size:0.74rem;cursor:pointer;">+ Curso</button>
              </div>
              ${this.expandedNodes.has(i.id) ? `<div style="margin:0.45rem 0 0 1.2rem;display:flex;flex-direction:column;gap:0.35rem;">
                ${(i.courses || []).map(c => `
                  <div style="padding:0.45rem 0.7rem;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <span style="font-weight:800;font-size:0.86rem;">📚 ${c.name} <small>(${(c.groups || []).length} grupos)</small></span>
                      <button type="button" onclick="window.AcademicHierarchyView.openGroupModal('${i.id}','${c.id}')" style="padding:0.15rem 0.5rem;border-radius:999px;border:none;background:#dcfce7;color:#15803d;font-weight:800;font-size:0.72rem;cursor:pointer;">+ Grupo</button>
                    </div>
                  </div>`).join('')}
              </div>` : ''}
            </div>`).join('') || '<div style="opacity:0.7;font-size:0.86rem;">Crea tu primera institución para comenzar.</div>'}
        </div>
      ` : selGroup ? `
        <div style="padding:1rem;border-radius:16px;background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;">
            <div><strong>👥 ${selGroup.name}</strong> · PIN: <code>${selGroup.pin}</code></div>
            <button type="button" onclick="window.AcademicHierarchyView.openAssignExamModal('${selInst.id}','${selCourse.id}','${selGroup.id}')" style="padding:0.4rem 0.9rem;border-radius:999px;border:none;background:#7c3aed;color:#fff;font-weight:900;font-size:0.8rem;cursor:pointer;">+ Asignar Evaluación</button>
          </div>
          ${(selGroup.assignments || []).map(a => `
            <div style="padding:0.55rem 0.8rem;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:0.4rem;display:flex;justify-content:space-between;font-size:0.84rem;">
              <span><strong>📝 ${a.examTitle}</strong> (v${a.version})</span>
              <span>⏱️ ${a.durationMins} min · 🔄 ${a.attempts} int.</span>
            </div>`).join('') || '<div style="opacity:0.7;font-size:0.84rem;">Sin evaluaciones asignadas aún.</div>'}
        </div>
      ` : selCourse ? `
        <div style="display:flex;justify-content:flex-end;margin-bottom:0.6rem;"><button type="button" onclick="window.AcademicHierarchyView.openGroupModal('${selInst.id}','${selCourse.id}')" style="padding:0.35rem 0.85rem;border-radius:999px;border:none;background:#10b981;color:#fff;font-weight:900;font-size:0.78rem;cursor:pointer;">+ Nuevo Grupo</button></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:0.75rem;">
          ${(selCourse.groups || []).map(g => `
            <div onclick="window.AcademicHierarchyView.navigateTo('${selInst.id}','${selCourse.id}','${g.id}')" style="padding:0.9rem;border-radius:14px;background:#fff;color:#0f172a;border:1.5px solid #e2e8f0;cursor:pointer;">
              <div style="font-weight:900;">👥 ${g.name}</div>
              <div style="font-size:0.78rem;color:#64748b;">PIN: ${g.pin} · ${(g.assignments || []).length} evaluaciones</div>
            </div>`).join('') || '<div style="opacity:0.7;font-size:0.84rem;">No hay grupos en este curso.</div>'}
        </div>
      ` : selInst ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem;padding-bottom:0.5rem;border-bottom:1.5px solid #e2e8f0;">
          <h3 style="margin:0;font-size:1.15rem;font-weight:950;color:#0f172a;">📚 Cursos de ${selInst.name}</h3>
          <button type="button" onclick="window.AcademicHierarchyView.openCourseModal('${selInst.id}')" style="padding:0.4rem 0.95rem;border-radius:999px;border:none;background:#0891b2;color:#fff;font-weight:900;font-size:0.8rem;cursor:pointer;">+ Nuevo Curso</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:0.75rem;">
          ${(selInst.courses || []).map(c => `
            <div onclick="window.AcademicHierarchyView.navigateTo('${selInst.id}','${c.id}',null)" style="padding:0.9rem;border-radius:14px;background:#fff;color:#0f172a;border:1.5px solid #e2e8f0;cursor:pointer;">
              <div style="font-weight:900;">📚 ${c.name}</div>
              <div style="font-size:0.78rem;color:#64748b;">${(c.groups || []).length} grupos</div>
            </div>`).join('') || '<div style="opacity:0.7;font-size:0.84rem;">No hay cursos en esta institución.</div>'}
        </div>
      ` : `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:0.75rem;">
          ${filteredInsts.map(i => `
            <div style="padding:0.95rem;border-radius:16px;background:#fff;color:#0f172a;border:1.5px solid #e2e8f0;border-top:4px solid ${i.color || '#6366f1'};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.4rem;">
                <div onclick="window.AcademicHierarchyView.navigateTo('${i.id}',null,null)" style="cursor:pointer;font-weight:950;font-size:1rem;">${i.logo} ${i.name}</div>
                <div style="display:flex;gap:0.3rem;">
                  <button type="button" onclick="window.AcademicHierarchyView.openInstitutionModal('${i.id}')" title="Editar institución" style="background:#f1f5f9;border:none;border-radius:8px;padding:0.2rem 0.45rem;cursor:pointer;font-size:0.78rem;">✏️</button>
                  <button type="button" onclick="window.AcademicHierarchyView.deleteInstitution('${i.id}')" title="Eliminar" style="background:#fee2e2;border:none;border-radius:8px;padding:0.2rem 0.45rem;cursor:pointer;font-size:0.78rem;">🗑️</button>
                </div>
              </div>
              <div style="font-size:0.76rem;color:#64748b;margin-top:0.25rem;">Periodo: ${i.period} · ${(i.courses || []).length} cursos</div>
              <div style="margin-top:0.65rem;display:flex;gap:0.4rem;">
                <button type="button" onclick="window.AcademicHierarchyView.openCourseModal('${i.id}')" style="flex:1;padding:0.35rem 0.6rem;border-radius:999px;border:none;background:#e0f2fe;color:#0369a1;font-weight:800;font-size:0.76rem;cursor:pointer;">+ Añadir Curso</button>
                <button type="button" onclick="window.AcademicHierarchyView.navigateTo('${i.id}',null,null)" style="padding:0.35rem 0.7rem;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:800;font-size:0.76rem;cursor:pointer;">Abrir →</button>
              </div>
            </div>`).join('') || '<div style="opacity:0.75;font-size:0.86rem;">Crea tu primera institución para organizar cursos, grupos y evaluaciones compartidas.</div>'}
        </div>
      `}
    `;
  },

  renderSection() {
    if (!this._loaded) {
      this.loadFromSupabase().then(() => this.refresh());
    }
    return `<section id="mentix-academic-hierarchy-root" class="t3d-section" style="margin-top:1.25rem; background:#ffffff; color:#0f172a; border-radius:20px; padding:1.35rem; border:1.5px solid #e2e8f0; box-shadow:0 8px 24px rgba(15,23,42,0.06);">${this.renderInner()}</section>`;
  }
};

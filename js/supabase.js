/**
 * 🔥 TE RETO - Módulo de Integración con Supabase
 * Conexión en la nube para sincronización en tiempo real entre múltiples dispositivos en internet.
 */

class SupabaseService {
  constructor() {
    const defaultUrl = 'https://fdgrcrimpunkqvvusnas.supabase.co';
    const defaultKey = 'sb_publishable_TGBti9j2Z84cgjzCdpfW6g_wJtM2UnF';

    this.url = defaultUrl;
    this.anonKey = defaultKey;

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

  async saveInstitution(inst) {
    if (!this.client || !inst || !inst.id) return false;
    try {
      await this.client.from('institutions').upsert({
        id: String(inst.id),
        name: inst.name || 'Institución',
        domain: inst.institutionDomain || inst.domain || '',
        logo_url: inst.logoUrl || inst.logo_url || '',
        icon_url: inst.iconUrl || inst.icon_url || '',
        period: inst.period || '2026-1',
        color: inst.color || '#6366f1',
        description: inst.description || '',
        is_active: inst.isActive !== false,
        owner_id: String(inst.ownerId || ''),
        owner_email: String(inst.ownerEmail || '').toLowerCase()
      });
      const logo = inst.logoUrl || inst.logo_url || '';
      if (logo) {
        try {
          await this.client.from('institution_logos').insert({
            institution_id: String(inst.id),
            logo_url: logo,
            is_current: true
          });
        } catch (e) {}
      }
      return true;
    } catch (e) { console.warn('Supabase saveInstitution:', e); return false; }
  }

  async getInstitutions() {
    if (!this.client) return [];
    try {
      const { data, error } = await this.client.from('institutions').select('*');
      if (error) return [];
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }

  async findGroupOrSubjectByCode(code) {
    if (!this.client || !code) return null;
    const clean = String(code).trim();
    try {
      const { data: subj } = await this.client
        .from('subjects')
        .select('*')
        .eq('access_code', clean)
        .limit(1)
        .maybeSingle();
      if (subj) {
        const { data: inst } = await this.client
          .from('institutions')
          .select('*')
          .eq('id', subj.institution_id)
          .limit(1)
          .maybeSingle();
        return {
          id: inst?.id || subj.institution_id,
          name: inst?.name || subj.name,
          institutionDomain: inst?.domain || '',
          matchedSubject: subj
        };
      }
      const { data: instByCode } = await this.client
        .from('institutions')
        .select('*')
        .eq('code', clean)
        .limit(1)
        .maybeSingle();
      if (instByCode) {
        return { id: instByCode.id, name: instByCode.name, institutionDomain: instByCode.domain || '' };
      }
      return null;
    } catch (e) { return null; }
  }

  async saveSubject(subj, institutionId) {
    if (!this.client || !subj || !subj.id) return false;
    try {
      await this.client.from('subjects').upsert({
        id: String(subj.id),
        institution_id: String(institutionId || subj.institutionId || ''),
        name: subj.name || 'Asignatura',
        level: subj.level || 'General',
        email_domain: subj.email || '',
        icon: subj.icon || '',
        access_code: String(subj.code || ''),
        exam_id: subj.examId || null,
        modality: subj.modality || 'Único',
        availability: subj.availability || 'Permanente',
        is_active: subj.isActive !== false
      });
      return true;
    } catch (e) { console.warn('Supabase saveSubject:', e); return false; }
  }

  async saveRoomReport(report) {
    if (!this.client || !report || !report.id) return false;
    try {
      await this.client.from('room_reports').upsert({
        id: String(report.id),
        pin: String(report.pin || 'SALA'),
        exam_title: report.examTitle || 'Evaluación en Sala',
        host_id: String(report.hostId || ''),
        host_email: String(report.hostEmail || '').toLowerCase(),
        host_name: report.hostName || 'Docente',
        total_questions: Number(report.totalQuestions || 0),
        players: Array.isArray(report.players) ? report.players : [],
        finished_at: report.finishedAt || new Date().toISOString()
      });
      return true;
    } catch (e) { console.warn('Supabase saveRoomReport:', e); return false; }
  }

  async saveUser(user) {
    if (!this.client || !user) return false;
    try {
      const id = String(user.id || user.username || '').trim();
      if (!id) return false;
      const displayName = user.name || user.username || id;
      const role = user.role || 'student';
      const payload = {
        id,
        name: displayName,
        full_name: displayName,
        username: user.username || id,
        email: user.email || null,
        role,
        global_role: ['superadmin', 'admin', 'teacher', 'student'].includes(role) ? role : 'student',
        avatar: user.avatar || '🦊',
        xp: Number(user.xp || 0),
        level: Number(user.level || 1),
        level_name: user.levelName || 'Principiante',
        institution: user.institution || 'Comunidad MENTIX',
        status: user.isBlocked ? 'blocked' : 'active',
        ...(user.passwordHash ? { password_hash: user.passwordHash } : {})
      };
      const { error } = await this.client.from('profiles').upsert(payload, { onConflict: 'id' });
      if (error) { console.warn('Supabase saveUser (profiles):', error.message); return false; }
      return true;
    } catch (e) { console.warn('Supabase saveUser:', e); return false; }
  }

  async saveExamAttempt(attempt) {
    if (!this.client || !attempt) return false;
    try {
      const id = String(attempt.id || `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
      const payload = {
        id,
        user_id: attempt.userId || attempt.username || null,
        challenge_id: attempt.challengeId || null,
        score: typeof attempt.score === 'number' ? attempt.score : null,
        total: typeof attempt.total === 'number' ? attempt.total : null,
        data: attempt,
        created_at: attempt.createdAt || new Date().toISOString()
      };
      const { error } = await this.client.from('exam_attempts').upsert(payload, { onConflict: 'id' });
      if (error) { console.warn('Supabase saveExamAttempt:', error.message); return false; }
      if (Array.isArray(attempt.answers) && attempt.answers.length > 0) {
        for (const ans of attempt.answers) {
          if (ans && ans.questionVersionId) {
            await this.saveStudentAnswer(id, ans.questionVersionId, ans.selectedOptionId || null, ans.openAnswerText || null);
          }
        }
        await this.gradeExamAttempt(id);
      }
      return true;
    } catch (e) { console.warn('Supabase saveExamAttempt:', e); return false; }
  }

  async saveNormalizedExam(challenge) {
    if (!this.client || !challenge || !challenge.title) return null;
    try {
      const instId = challenge.institutionId || 'mentix_default';
      const authorId = challenge.authorId || 'system_legacy';
      const { data: examRow, error: examErr } = await this.client
        .from('exams')
        .insert({
          institution_id: instId,
          created_by: authorId,
          title: String(challenge.title),
          description: challenge.description || '',
          is_public: challenge.isPublic !== false
        })
        .select('id')
        .single();
      if (examErr || !examRow) { console.warn('Supabase saveNormalizedExam:', examErr?.message); return null; }

      await this.client.from('exam_versions').insert({
        exam_id: examRow.id,
        version_number: 1,
        time_limit_seconds: (Number(challenge.timePerQuestion) || 20) * Math.max(1, (challenge.questions || []).length),
        is_published: true,
        published_at: new Date().toISOString()
      });

      const bankId = '00000000-0000-0000-0000-000000000001';
      for (const q of (challenge.questions || [])) {
        const { data: qRow } = await this.client
          .from('questions')
          .insert({ bank_id: bankId, question_type: q.type || 'multiple_choice', difficulty: 'medium', created_by: authorId })
          .select('id')
          .single();
        if (!qRow) continue;

        const { data: qvRow } = await this.client
          .from('question_versions')
          .insert({ question_id: qRow.id, version_number: 1, prompt_text: q.question || q.text || '', points: Number(q.points) || 1000 })
          .select('id')
          .single();
        if (!qvRow) continue;

        const opts = Array.isArray(q.options) ? q.options : [];
        let correctOptId = null;
        for (let i = 0; i < opts.length; i++) {
          const optText = typeof opts[i] === 'string' ? opts[i] : (opts[i]?.text || '');
          const { data: optRow } = await this.client
            .from('question_options')
            .insert({ question_version_id: qvRow.id, option_order: i, option_text: optText })
            .select('id')
            .single();
          if (optRow && Number(q.correctIndex) === i) correctOptId = optRow.id;
        }
        await this.client.from('question_answer_keys').upsert({
          question_version_id: qvRow.id,
          correct_option_id: correctOptId
        }, { onConflict: 'question_version_id' });
      }
      return examRow.id;
    } catch (e) { console.warn('Supabase saveNormalizedExam:', e); return null; }
  }

  async gradeExamAttempt(attemptId) {
    if (!this.client || !attemptId) return null;
    try {
      const { data, error } = await this.client.rpc('grade_exam_attempt', { p_attempt_id: String(attemptId) });
      if (error) { console.warn('Supabase gradeExamAttempt:', error.message); return null; }
      return Array.isArray(data) ? data[0] || null : data;
    } catch (e) { console.warn('Supabase gradeExamAttempt:', e); return null; }
  }

  async saveStudentAnswer(attemptId, questionVersionId, selectedOptionId = null, openAnswerText = null) {
    if (!this.client || !attemptId || !questionVersionId) return false;
    try {
      const payload = {
        attempt_id: String(attemptId),
        question_version_id: String(questionVersionId),
        selected_option_id: selectedOptionId ? String(selectedOptionId) : null,
        open_answer_text: openAnswerText != null ? String(openAnswerText) : null,
        answered_at: new Date().toISOString()
      };
      const { error } = await this.client
        .from('student_answers')
        .upsert(payload, { onConflict: 'attempt_id,question_version_id' });
      if (error) { console.warn('Supabase saveStudentAnswer:', error.message); return false; }
      return true;
    } catch (e) { console.warn('Supabase saveStudentAnswer:', e); return false; }
  }

  async logAuditEvent(action, entityType, entityId = null, metadata = {}, institutionId = null, actorProfileId = null) {
    if (!this.client || !action || !entityType) return false;
    try {
      const { error } = await this.client.from('audit_logs').insert({
        institution_id: institutionId,
        actor_profile_id: actorProfileId,
        action: String(action),
        entity_type: String(entityType),
        entity_id: entityId ? String(entityId) : null,
        metadata: metadata && typeof metadata === 'object' ? metadata : {}
      });
      if (error) { console.warn('Supabase logAuditEvent:', error.message); return false; }
      return true;
    } catch (e) { console.warn('Supabase logAuditEvent:', e); return false; }
  }

  async getCategories(onlyActive = false) {
    if (!this.client) return [];
    try {
      let q = this.client.from('question_categories').select('*').order('display_order', { ascending: true });
      if (onlyActive) q = q.eq('is_active', true);
      const { data, error } = await q;
      if (error) { console.warn('Supabase getCategories:', error.message); return []; }
      return Array.isArray(data) ? data : [];
    } catch (e) { console.warn('Supabase getCategories:', e); return []; }
  }

  async saveCategory(cat) {
    if (!this.client || !cat || !cat.id) return false;
    try {
      const payload = {
        id: String(cat.id),
        name: String(cat.name || cat.id),
        icon: cat.icon || '📚',
        color: cat.color || '#6366f1',
        is_active: cat.is_active !== false && cat.active !== false,
        display_order: Number(cat.display_order ?? cat.order ?? 0),
        updated_at: new Date().toISOString()
      };
      const { error } = await this.client.from('question_categories').upsert(payload, { onConflict: 'id' });
      if (error) { console.warn('Supabase saveCategory:', error.message); return false; }
      return true;
    } catch (e) { console.warn('Supabase saveCategory:', e); return false; }
  }

  async assignSubjectToGroup(groupId, subjectId) {
    if (!this.client || !groupId || !subjectId) return false;
    try {
      const { error } = await this.client
        .from('group_subjects')
        .upsert({ group_id: String(groupId), subject_id: String(subjectId) }, { onConflict: 'group_id,subject_id' });
      if (error) { console.warn('Supabase assignSubjectToGroup:', error.message); return false; }
      return true;
    } catch (e) { return false; }
  }

  async assignExamToSubject(subjectId, examId, assignedBy = null) {
    if (!this.client || !subjectId || !examId) return false;
    try {
      const { error } = await this.client
        .from('subject_exams')
        .upsert({ subject_id: String(subjectId), exam_id: String(examId), assigned_by: assignedBy }, { onConflict: 'subject_id,exam_id' });
      if (error) { console.warn('Supabase assignExamToSubject:', error.message); return false; }
      return true;
    } catch (e) { return false; }
  }

  async syncSubjectExams(subjectId, examIds = [], assignedBy = null, opts = {}) {
    if (!this.client || !subjectId) return false;
    try {
      const sid = String(subjectId);
      const keepIds = (Array.isArray(examIds) ? examIds : []).map(String).filter(Boolean);
      const { data: existing } = await this.client
        .from('subject_exams')
        .select('exam_id')
        .eq('subject_id', sid);
      const toDelete = (Array.isArray(existing) ? existing : [])
        .map(r => String(r.exam_id))
        .filter(id => id && !keepIds.includes(id));
      if (toDelete.length > 0) {
        await this.client
          .from('subject_exams')
          .delete()
          .eq('subject_id', sid)
          .in('exam_id', toDelete);
      }
      if (keepIds.length > 0) {
        const rows = keepIds.map((exId, idx) => ({
          subject_id: sid,
          exam_id: exId,
          is_published: true,
          display_order: idx,
          assigned_by: assignedBy,
          ends_at: opts.endsAt || null,
          max_attempts: Math.max(1, Number(opts.maxAttempts || 1))
        }));
        await this.client
          .from('subject_exams')
          .upsert(rows, { onConflict: 'subject_id,exam_id' });
      }
      await this.client
        .from('subjects')
        .update({ exam_id: keepIds[0] || null, active_exam_id: keepIds[0] || null, assigned_exam_ids: keepIds })
        .eq('id', sid);
      return true;
    } catch (e) {
      console.warn('Supabase syncSubjectExams:', e.message);
      return false;
    }
  }

  async enrollStudentInSubject(subjectId, user) {
    if (!this.client || !subjectId || !user || !user.email) return false;
    try {
      const email = String(user.email).toLowerCase().trim();
      const { data: subj } = await this.client
        .from('subjects')
        .select('email_domain')
        .eq('id', String(subjectId))
        .maybeSingle();
      let reqDom = String(subj?.email_domain || '').trim().toLowerCase();
      if (reqDom && !reqDom.startsWith('@')) reqDom = '@' + reqDom;
      if (reqDom && !email.endsWith(reqDom)) {
        console.warn('Supabase enrollStudentInSubject: dominio no permitido', email, reqDom);
        return false;
      }
      const { error } = await this.client
        .from('subject_enrollments')
        .upsert({
          subject_id: String(subjectId),
          student_id: String(user.id || ''),
          student_email: email,
          student_name: String(user.name || user.username || '')
        }, { onConflict: 'subject_id,student_email' });
      if (error) { console.warn('Supabase enrollStudentInSubject:', error.message); return false; }
      return true;
    } catch (e) { return false; }
  }

  async getAssignedExamsForStudentSubject(groupCode, groupId, userEmail = '') {
    if (!this.client || (!groupCode && !groupId && !userEmail)) return null;
    try {
      const subjectIds = new Set();
      const subjectMap = {};

      if (groupId && !String(groupId).startsWith('adm_grp_')) {
        const { data } = await this.client.from('subjects').select('*').eq('id', String(groupId)).maybeSingle();
        if (data && data.is_active !== false) {
          subjectIds.add(String(data.id));
          subjectMap[String(data.id)] = data;
        }
      }
      if (groupCode) {
        const code = String(groupCode).trim();
        const { data } = await this.client.from('subjects').select('*').or(`access_code.eq.${code},code.eq.${code}`).limit(1).maybeSingle();
        if (data && data.is_active !== false) {
          subjectIds.add(String(data.id));
          subjectMap[String(data.id)] = data;
        }
      }
      if (userEmail) {
        const { data: enrRows } = await this.client
          .from('subject_enrollments')
          .select('subject_id')
          .eq('student_email', String(userEmail).toLowerCase().trim());
        const enrIds = (Array.isArray(enrRows) ? enrRows : []).map(r => String(r.subject_id || '')).filter(id => id && !subjectMap[id]);
        if (enrIds.length > 0) {
          const { data: enrSubjs } = await this.client.from('subjects').select('*').in('id', enrIds);
          (Array.isArray(enrSubjs) ? enrSubjs : []).forEach(s => {
            if (s && s.is_active !== false) {
              subjectIds.add(String(s.id));
              subjectMap[String(s.id)] = s;
            }
          });
        }
      }

      const allSubjIds = Array.from(subjectIds);
      if (allSubjIds.length === 0) return { subject: null, exams: [] };

      const primarySubject = subjectMap[allSubjIds[0]];
      const { data: seRows } = await this.client
        .from('subject_exams')
        .select('subject_id, exam_id, ends_at, max_attempts')
        .in('subject_id', allSubjIds);

      const examPairs = [];
      const seenSubjWithRows = new Set();
      (Array.isArray(seRows) ? seRows : []).forEach(r => {
        if (r && r.exam_id) {
          seenSubjWithRows.add(String(r.subject_id));
          examPairs.push({ subjectId: String(r.subject_id), examId: String(r.exam_id), ends_at: r.ends_at || null, max_attempts: r.max_attempts || 1 });
        }
      });

      allSubjIds.forEach(sid => {
        if (seenSubjWithRows.has(sid)) return;
        const s = subjectMap[sid];
        if (!s) return;
        if (Array.isArray(s.assigned_exam_ids)) {
          s.assigned_exam_ids.forEach(id => { if (id) examPairs.push({ subjectId: sid, examId: String(id) }); });
        } else {
          if (s.exam_id) examPairs.push({ subjectId: sid, examId: String(s.exam_id) });
          else if (s.active_exam_id) examPairs.push({ subjectId: sid, examId: String(s.active_exam_id) });
        }
      });

      const uniqueExamIds = [...new Set(examPairs.map(p => p.examId))];
      if (uniqueExamIds.length === 0) return { subject: primarySubject, exams: [] };

      const { data: chRows } = await this.client
        .from('challenges')
        .select('*')
        .in('id', uniqueExamIds);
      const chMap = {};
      (Array.isArray(chRows) ? chRows : []).forEach(c => { if (c && c.id) chMap[String(c.id)] = c; });

      const exams = examPairs.map(p => {
        const c = chMap[p.examId];
        const s = subjectMap[p.subjectId] || primarySubject;
        if (!c) return null;
        return {
          ...c,
          expiresAt: p.ends_at || c.expiresAt || null,
          max_attempts: p.max_attempts || 1,
          _groupName: s?.name || 'Tu Asignatura',
          _institutionDomain: s?.email_domain || s?.institution_domain || '',
          _isInstitutionalAdmin: true,
          _isGroupAssigned: true
        };
      }).filter(Boolean);

      return { subject: primarySubject, exams };
    } catch (e) {
      console.warn('Supabase getAssignedExamsForStudentSubject:', e.message);
      return null;
    }
  }

  async recoverPasswordByEmail(email) {
    if (!this.client || !email) return { ok: false, message: 'Correo inválido' };
    try {
      const { error } = await this.client.auth.resetPasswordForEmail(String(email).trim(), {
        redirectTo: window.location.origin + '/#auth'
      });
      if (error) return { ok: false, message: error.message };
      return { ok: true };
    } catch (e) { return { ok: false, message: e.message }; }
  }

  async findProfileByEmail(email) {
    if (!this.client || !email) return null;
    try {
      const { data, error } = await this.client
        .from('profiles')
        .select('id, name, full_name, username, email, avatar, role')
        .ilike('email', String(email).trim())
        .limit(1)
        .maybeSingle();
      if (error || !data) return null;
      return data;
    } catch (e) { return null; }
  }

  async sendSubjectInvitation(inv) {
    if (!this.client || !inv || !inv.studentEmail || !inv.subjectId) return false;
    try {
      const { error } = await this.client.from('subject_invitations').upsert({
        institution_id: String(inv.institutionId || 'mentix_default'),
        group_id: String(inv.groupId || ''),
        subject_id: String(inv.subjectId),
        subject_name: String(inv.subjectName || 'Asignatura'),
        student_profile_id: inv.studentProfileId || null,
        student_email: String(inv.studentEmail).trim().toLowerCase(),
        status: 'pending'
      }, { onConflict: 'subject_id,student_email' });
      if (error) { console.warn('Supabase sendSubjectInvitation:', error.message); return false; }
      return true;
    } catch (e) { return false; }
  }

  async getStudentInvitations(email) {
    if (!this.client || !email) return [];
    try {
      const { data, error } = await this.client
        .from('subject_invitations')
        .select('*')
        .ilike('student_email', String(email).trim())
        .order('created_at', { ascending: false });
      if (error) return [];
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  }

  async getChallenges() {
    if (!this.client) return [];
    try {
      const { data, error } = await this.client
        .from('challenges')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: false });
      if (error) { console.warn('Supabase getChallenges:', error.message); return []; }
      return (Array.isArray(data) ? data : []).map(r => ({
        ...r,
        categoryName: r.category_name || r.categoryName || 'General',
        authorAvatar: r.author_avatar || r.authorAvatar || '👨‍🏫',
        timePerQuestion: r.time_per_question ?? r.timePerQuestion ?? 20,
        pointsStandard: r.points_standard ?? r.pointsStandard ?? 1000,
        isPublic: r.is_public !== false,
        questions: Array.isArray(r.questions) ? r.questions : []
      }));
    } catch (e) { console.warn('Supabase getChallenges:', e); return []; }
  }

  async testConnection() {
    if (!this.client) {
      this.isConnected = false;
      this.updateStatusBadge();
      return false;
    }

    this.isConnected = true;
    this.updateStatusBadge();
    this.syncChallenges(window.appState?.challenges || []);
    if (window.appRouter && typeof window.appRouter.syncCategoriesWithCloud === 'function') {
      window.appRouter.syncCategoriesWithCloud();
    }

    try {
      const { error: authError } = await this.client.auth.getSession();
      if (authError) {
        console.warn('Respuesta auth Supabase:', authError.message);
      }
    } catch (err) {
      console.warn('Error probando conexión Supabase:', err);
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
        is_public: (c.accessMode !== 'private') && (c.isPublic !== false) && pubStatus === 'published' && (c.approvalStatus ? c.approvalStatus === 'approved' : true),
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

      // Persistir también en la estructura normalizada (exams, questions, question_versions, question_options, question_answer_keys)
      if (!isGov && typeof this.saveNormalizedExam === 'function') {
        this.saveNormalizedExam(c).catch(() => {});
      }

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
  async syncChallenges(localChallenges, force = false) {
    if (!this.client || !this.isConnected) return;
    const now = Date.now();
    if (!force && this._lastChallengesSyncAt && (now - this._lastChallengesSyncAt < 180000)) return;
    this._lastChallengesSyncAt = now;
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
          const isPub = c.isPublic != null ? Boolean(c.isPublic) : (c.is_public != null ? Boolean(c.is_public) : (pubStatus === 'published'));
          return {
            ...c,
            ...approvalProps,
            isPublic: isPub,
            accessMode: c.accessMode || (isPub ? 'public' : 'private'),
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
            if (String(gp.id).startsWith('reto_') || String(gp.id).startsWith('slides_') || String(gp.id).startsWith('mentix_global_')) return;
            const existingIdx = normalizedCloud.findIndex(c => c.id === gp.id);
            if (existingIdx >= 0 && normalizedCloud[existingIdx].projectType === 'quiz') return;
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
    } finally {
      this._initialSyncDone = true;
      if (window.HomeView && (!window.appRouter || window.appRouter.currentView === 'home')) {
        window.HomeView.render();
      }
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

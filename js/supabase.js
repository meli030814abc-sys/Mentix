/**
 * 🔥 TE RETO - Módulo de Integración con Supabase
 * Conexión en la nube para sincronización en tiempo real entre múltiples dispositivos en internet.
 */

class SupabaseService {
  constructor() {
    const defaultUrl = 'https://vgcjbieszxbqcqzdclqw.supabase.co';
    const defaultKey = 'sb_publishable_MFt3-s7R2p53164fPfF3Bg_v_6xz-k6';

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
    this._cache = new Map();
    this._inFlight = new Map();
    this._metrics = { cacheHits: 0, cacheMisses: 0, writesSkippedDirty: 0, writesExecuted: 0, errors: 0 };

    this.initClient();
  }

  getDiagnostics() {
    return Object.assign({}, this._metrics, { cacheSize: this._cache.size, inFlight: this._inFlight.size });
  }

  async _cachedFetch(key, ttlMs, fetcher) {
    const now = Date.now();
    const hit = this._cache.get(key);
    if (hit && (now - hit.ts) < ttlMs) {
      this._metrics.cacheHits++;
      return hit.data;
    }
    this._metrics.cacheMisses++;
    if (this._inFlight.has(key)) return this._inFlight.get(key);
    const p = (async () => {
      try {
        const data = await fetcher();
        this._cache.set(key, { ts: Date.now(), data });
        return data;
      } finally {
        this._inFlight.delete(key);
      }
    })();
    this._inFlight.set(key, p);
    return p;
  }

  invalidateCache(prefix = '') {
    if (!prefix) {
      this._cache.clear();
      return;
    }
    for (const k of this._cache.keys()) {
      if (k.startsWith(prefix)) this._cache.delete(k);
    }
  }

  async uploadMedia(fileOrDataUrl, folder = 'general') {
    if (!this.client || !fileOrDataUrl) return null;
    try {
      let blob = fileOrDataUrl;
      let ext = 'png';
      if (typeof fileOrDataUrl === 'string') {
        if (!fileOrDataUrl.startsWith('data:')) return fileOrDataUrl;
        const m = fileOrDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!m) return null;
        const mime = m[1];
        ext = (mime.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '');
        const bin = atob(m[2]);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        blob = new Blob([arr], { type: mime });
      } else if (fileOrDataUrl.name && fileOrDataUrl.name.includes('.')) {
        ext = fileOrDataUrl.name.split('.').pop().toLowerCase();
      }
      const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await this.client.storage.from('mentix-media').upload(path, blob, { upsert: true });
      if (error) {
        console.warn('Supabase uploadMedia error:', error);
        return null;
      }
      const { data } = this.client.storage.from('mentix-media').getPublicUrl(path);
      return data?.publicUrl || null;
    } catch (e) {
      console.warn('Supabase uploadMedia:', e);
      return null;
    }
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

  toUuid(val) {
    const s = String(val || '').trim();
    if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(s)) return s.toLowerCase();
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    for (let i = 0; i < s.length; i++) {
      h1 = Math.imul(h1 ^ s.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (s.charCodeAt(i) + i), 0x85ebca6b) >>> 0;
    }
    const hex = (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0') + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 32);
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-8${hex.slice(17,20)}-${hex.slice(20,32)}`;
  }

  async saveInstitution(inst) {
    if (!this.client || !inst || !inst.id) return false;
    try {
      const instUuid = this.toUuid(inst.id);
      let logo = inst.logoUrl || inst.logo_url || inst.institutionLogo || '';
      let banner = inst.bannerUrl || inst.banner_url || inst.coverUrl || '';
      if (logo && logo.startsWith('data:')) {
        logo = (await this.uploadMedia(logo, 'institutions/logos')) || logo;
      }
      if (banner && banner.startsWith('data:')) {
        banner = (await this.uploadMedia(banner, 'institutions/banners')) || banner;
      }
      const subjectThemeModes = Object.assign({}, inst.settings?.subject_theme_modes || {});
      const subjectBanners = Object.assign({}, inst.settings?.subject_banners || {});
      const subjectAntiCheat = Object.assign({}, inst.settings?.subject_anticheat || {});
      const subjectEndsAt = Object.assign({}, inst.settings?.subject_ends_at || {});
      const subjectMaxAttempts = Object.assign({}, inst.settings?.subject_max_attempts || {});
      if (Array.isArray(inst.subjects)) {
        for (const s of inst.subjects) {
          if (!s) continue;
          const m = s.studentThemeMode || inst.studentThemeMode || 'juvenil';
          const acVal = s.antiCheatEnabled !== false;
          const endsVal = s.endsAt || s.ends_at || null;
          const maxAttVal = Math.max(1, Number(s.maxAttempts || s.max_attempts || 1));
          const sKeys = [];
          if (s.id) sKeys.push(String(s.id));
          if (s.code) sKeys.push(String(s.code));
          if (s.name) sKeys.push(`name:${String(s.name).trim().toLowerCase()}`);
          sKeys.forEach(k => {
            subjectThemeModes[k] = m;
            subjectAntiCheat[k] = acVal;
            subjectEndsAt[k] = endsVal;
            subjectMaxAttempts[k] = maxAttVal;
          });
          if (s.bannerUrl) {
            let bUrl = s.bannerUrl;
            if (bUrl.startsWith('data:')) {
              bUrl = (await this.uploadMedia(bUrl, 'subjects/banners')) || bUrl;
              s.bannerUrl = bUrl;
            }
            sKeys.forEach(k => { subjectBanners[k] = bUrl; });
          }
        }
      }
      const settings = Object.assign({}, inst.settings || {}, {
        icon_url: inst.iconUrl || inst.icon_url || '',
        period: inst.period || '2026-1',
        color: inst.color || '#6366f1',
        description: inst.description || '',
        owner_id: String(inst.ownerId || ''),
        owner_email: String(inst.ownerEmail || '').toLowerCase(),
        display_order: inst.displayOrder ?? inst.order ?? 0,
        open_date: inst.openDate || inst.open_date || null,
        close_date: inst.closeDate || inst.close_date || null,
        student_theme_mode: inst.studentThemeMode || inst.settings?.student_theme_mode || 'juvenil',
        subject_theme_modes: subjectThemeModes,
        subject_banners: subjectBanners,
        subject_anticheat: subjectAntiCheat,
        subject_ends_at: subjectEndsAt,
        subject_max_attempts: subjectMaxAttempts
      });
      const { error } = await this.client.from('institutions').upsert({
        id: instUuid,
        code: inst.code || String(inst.name || 'INST').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 12) || 'INST',
        name: inst.name || 'Institución',
        domain: inst.institutionDomain || inst.domain || '',
        logo_url: logo || null,
        banner_url: banner || null,
        is_active: inst.isActive !== false,
        settings
      }, { onConflict: 'id' });
      if (error) {
        console.warn('Supabase saveInstitution error:', error);
        return false;
      }
      this.invalidateCache('institutions:');
      if (logo) {
        try {
          await this.client.from('institution_logos').insert({
            institution_id: instUuid,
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
    return this._cachedFetch('institutions:all', 60000, async () => {
      try {
        const { data, error } = await this.client
          .from('institutions')
          .select('id,code,name,domain,is_active,logo_url,banner_url,settings,created_at,updated_at');
        if (error) return [];
        return Array.isArray(data) ? data : [];
      } catch (e) { return []; }
    });
  }

  async findGroupOrSubjectByCode(code) {
    if (!this.client || !code) return null;
    const clean = String(code).trim();
    if (!clean) return null;
    try {
      const { data: subj } = await this.client
        .from('subjects')
        .select('*')
        .or(`access_code.ilike.${clean},code.ilike.${clean}`)
        .limit(1)
        .maybeSingle();
      if (subj) {
        const [{ data: inst }, { data: seRows }] = await Promise.all([
          this.client.from('institutions').select('*').eq('id', subj.institution_id).limit(1).maybeSingle(),
          this.client.from('subject_exams').select('exam_id, ends_at, max_attempts').eq('subject_id', String(subj.id))
        ]);
        const examIds = [...new Set((Array.isArray(seRows) ? seRows : []).map(r => String(r.exam_id || '')).filter(Boolean))];
        const settings = inst?.settings || {};
        const sid = String(subj.id);
        const scode = String(subj.access_code || subj.code || clean).trim();
        const snameKey = subj.name ? `name:${String(subj.name).trim().toLowerCase()}` : '';
        const pick = (obj) => {
          if (!obj) return undefined;
          if (Object.prototype.hasOwnProperty.call(obj, sid)) return obj[sid];
          if (scode && Object.prototype.hasOwnProperty.call(obj, scode)) return obj[scode];
          if (snameKey && Object.prototype.hasOwnProperty.call(obj, snameKey)) return obj[snameKey];
          return undefined;
        };
        const themeMode = pick(settings.subject_theme_modes) || settings.student_theme_mode || 'juvenil';
        const antiCheatVal = pick(settings.subject_anticheat);
        const bannerVal = subj.banner_url || pick(settings.subject_banners) || inst?.banner_url || '';
        return {
          id: subj.id,
          institutionId: inst?.id || subj.institution_id,
          name: inst?.name ? `${inst.name} — ${subj.name}` : subj.name,
          institutionName: inst?.name || '',
          accessCode: scode,
          code: scode,
          institutionDomain: inst?.domain || '',
          activeExamId: examIds[0] || '',
          assignedExamIds: examIds,
          studentThemeMode: themeMode,
          antiCheatEnabled: antiCheatVal !== undefined ? antiCheatVal !== false : true,
          bannerUrl: bannerVal,
          logoUrl: inst?.logo_url || '',
          _subjectId: subj.id,
          _subjectName: subj.name,
          matchedSubject: subj,
          _fromSupabase: true
        };
      }
      const { data: instByCode } = await this.client
        .from('institutions')
        .select('*')
        .ilike('code', clean)
        .limit(1)
        .maybeSingle();
      if (instByCode) {
        const { data: instSubjs } = await this.client
          .from('subjects')
          .select('*')
          .eq('institution_id', instByCode.id);
        return {
          id: instByCode.id,
          institutionId: instByCode.id,
          name: instByCode.name,
          institutionName: instByCode.name,
          accessCode: instByCode.code || clean,
          code: instByCode.code || clean,
          institutionDomain: instByCode.domain || '',
          studentThemeMode: instByCode.settings?.student_theme_mode || 'juvenil',
          bannerUrl: instByCode.banner_url || '',
          logoUrl: instByCode.logo_url || '',
          subjects: Array.isArray(instSubjs) ? instSubjs : [],
          _fromSupabase: true
        };
      }
      return null;
    } catch (e) { return null; }
  }

  async saveSubject(subj, institutionId) {
    if (!this.client || !subj || !subj.id) return false;
    try {
      const rawInstId = String(institutionId || subj.institutionId || '').trim();
      const instUuid = rawInstId ? this.toUuid(rawInstId) : '00000000-0000-0000-0000-000000000001';
      const codeStr = String(subj.code || subj.access_code || '').trim();
      let targetSubjId = String(subj.id);
      if (codeStr) {
        const { data: existingByCode } = await this.client
          .from('subjects')
          .select('id')
          .or(`access_code.eq.${codeStr},code.eq.${codeStr}`)
          .limit(1)
          .maybeSingle();
        if (existingByCode && existingByCode.id) targetSubjId = String(existingByCode.id);
      }
      const maxAttemptsVal = Math.max(1, Number(subj.maxAttempts || subj.max_attempts || 1));
      const endsAtVal = subj.endsAt || subj.ends_at || null;
      const { error } = await this.client.from('subjects').upsert({
        id: targetSubjId,
        institution_id: instUuid,
        name: subj.name || 'Asignatura',
        access_code: codeStr,
        code: codeStr || null,
        teacher_id: subj.teacherId || null,
        ...(subj.bannerUrl ? { banner_url: subj.bannerUrl } : {})
      }, { onConflict: 'id' });
      if (error) {
        console.warn('Supabase saveSubject error:', error);
        return false;
      }
      // Sincronizar exámenes asignados en subject_exams con max_attempts y ends_at
      const examIds = new Set();
      if (subj.examId) examIds.add(String(subj.examId));
      if (Array.isArray(subj.examIds)) subj.examIds.forEach(eid => { if (eid) examIds.add(String(eid)); });
      if (examIds.size > 0) {
        const idsArr = Array.from(examIds);
        const { data: existingLinks } = await this.client
          .from('subject_exams')
          .select('exam_id')
          .eq('subject_id', targetSubjId);
        const existingSet = new Set((existingLinks || []).map(l => String(l.exam_id)));
        const toInsert = idsArr
          .filter(eid => !existingSet.has(eid))
          .map(eid => ({ subject_id: targetSubjId, exam_id: eid, max_attempts: maxAttemptsVal, ends_at: endsAtVal }));
        if (toInsert.length > 0) {
          await this.client.from('subject_exams').insert(toInsert);
        }
        await this.client
          .from('subject_exams')
          .update({ max_attempts: maxAttemptsVal, ends_at: endsAtVal })
          .eq('subject_id', targetSubjId)
          .in('exam_id', idsArr);
      }
      this.invalidateCache('subject_exams:');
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
      const attemptUuid = this.toUuid(String(attempt.id || `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`));
      let assignmentId = attempt.assignmentId || null;
      if (!assignmentId) {
        const { data: assignRow } = await this.client.from('exam_assignments').select('id').limit(1).maybeSingle();
        assignmentId = assignRow?.id || null;
      }
      if (!assignmentId) {
        console.warn('Supabase saveExamAttempt: no hay exam_assignments disponible');
        return false;
      }
      const studentProfileId = String(attempt.studentProfileId || attempt.userId || attempt.username || 'system_legacy');
      const startedAt = attempt.startedAt || attempt.createdAt || new Date().toISOString();
      const expiresAt = attempt.expiresAt || new Date(Date.now() + 3600000).toISOString();
      const payload = {
        id: attemptUuid,
        assignment_id: assignmentId,
        student_profile_id: studentProfileId,
        status: attempt.status || 'submitted',
        started_at: startedAt,
        expires_at: expiresAt,
        submitted_at: attempt.submittedAt || new Date().toISOString()
      };
      const { error } = await this.client.from('exam_attempts').upsert(payload, { onConflict: 'id' });
      if (error) { console.warn('Supabase saveExamAttempt:', error.message); return false; }
      if (Array.isArray(attempt.answers) && attempt.answers.length > 0) {
        for (const ans of attempt.answers) {
          if (ans && ans.questionVersionId && typeof this.saveStudentAnswer === 'function') {
            await this.saveStudentAnswer(attemptUuid, ans.questionVersionId, ans.selectedOptionId || null, ans.openAnswerText || null);
          }
        }
        if (typeof this.gradeExamAttempt === 'function') {
          await this.gradeExamAttempt(attemptUuid);
        }
      }
      return true;
    } catch (e) { console.warn('Supabase saveExamAttempt:', e); return false; }
  }

  // === TRAZABILIDAD DE PARTIDAS INDIVIDUALES Y MULTIJUGADOR ===
  async startSoloSession({ userId, examId, institutionId = null, courseId = null, totalQuestions = 0, metadata = {} }) {
    if (!this.client || !examId) return null;
    try {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      let instUuid = null;
      if (institutionId === 'mentix_default') instUuid = '00000000-0000-0000-0000-000000000001';
      else if (institutionId && uuidRegex.test(String(institutionId))) instUuid = String(institutionId);
      const { data, error } = await this.client
        .from('solo_exam_sessions')
        .insert({
          user_id: String(userId || 'anon'),
          exam_id: String(examId),
          institution_id: instUuid,
          course_id: courseId ? String(courseId) : null,
          session_status: 'started',
          total_questions: Number(totalQuestions) || 0,
          answered_questions: 0,
          metadata
        })
        .select('id')
        .single();
      if (error) { console.warn('Supabase startSoloSession:', error.message); return null; }
      return data?.id || null;
    } catch (e) { return null; }
  }

  async finishSoloSession(sessionId, { status = 'completed', score = 0, answeredQuestions = 0, durationSeconds = 0 } = {}) {
    if (!this.client || !sessionId) return false;
    try {
      const now = new Date().toISOString();
      const { error } = await this.client
        .from('solo_exam_sessions')
        .update({
          session_status: status,
          finished_at: now,
          last_activity_at: now,
          score: Number(score) || 0,
          answered_questions: Number(answeredQuestions) || 0,
          duration_seconds: Number(durationSeconds) || 0
        })
        .eq('id', sessionId);
      if (error) { console.warn('Supabase finishSoloSession:', error.message); return false; }
      return true;
    } catch (e) { return false; }
  }

  async createMultiplayerSession({ roomCode, hostUserId, examId, institutionId = null, courseId = null, maxPlayers = 50, metadata = {} }) {
    if (!this.client || !roomCode) return null;
    try {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      let instUuid = null;
      if (institutionId === 'mentix_default') instUuid = '00000000-0000-0000-0000-000000000001';
      else if (institutionId && uuidRegex.test(String(institutionId))) instUuid = String(institutionId);
      const { data, error } = await this.client
        .from('multiplayer_game_sessions')
        .insert({
          room_code: String(roomCode),
          host_user_id: String(hostUserId || 'host'),
          exam_id: String(examId || ''),
          institution_id: instUuid,
          course_id: courseId ? String(courseId) : null,
          room_status: 'waiting',
          max_players: Number(maxPlayers) || 50,
          current_players: 0,
          metadata
        })
        .select('id')
        .single();
      if (error) { console.warn('Supabase createMultiplayerSession:', error.message); return null; }
      return data?.id || null;
    } catch (e) { return null; }
  }

  async updateMultiplayerSession(sessionId, updates = {}) {
    if (!this.client || !sessionId) return false;
    try {
      const payload = Object.assign({ last_activity_at: new Date().toISOString() }, updates);
      const { error } = await this.client.from('multiplayer_game_sessions').update(payload).eq('id', sessionId);
      return !error;
    } catch (e) { return false; }
  }

  async joinMultiplayerParticipant(sessionId, userId) {
    if (!this.client || !sessionId || !userId) return null;
    try {
      const { data, error } = await this.client
        .from('multiplayer_game_participants')
        .insert({
          session_id: sessionId,
          user_id: String(userId),
          participant_status: 'joined'
        })
        .select('id')
        .single();
      return error ? null : (data?.id || null);
    } catch (e) { return null; }
  }

  async updateMultiplayerParticipant(sessionId, userId, updates = {}) {
    if (!this.client || !sessionId || !userId) return false;
    try {
      const { error } = await this.client
        .from('multiplayer_game_participants')
        .update(updates)
        .eq('session_id', sessionId)
        .eq('user_id', String(userId));
      return !error;
    } catch (e) { return false; }
  }

  // === VALIDACIÓN DE DOMINIO INSTITUCIONAL Y OTP (SUPABASE AUTH) ===
  validateInstitutionalEmail(email, allowedDomainsRaw = '') {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const parts = cleanEmail.split('@');
    if (parts.length !== 2 || !parts[0] || !parts[1] || !parts[1].includes('.')) {
      return { valid: false, reason: 'Ingresa un correo electrónico válido.' };
    }
    const domain = parts[1];
    const allowedList = String(allowedDomainsRaw || '')
      .split(/[,;\s]+/)
      .map(d => d.trim().toLowerCase().replace(/^@+/, ''))
      .filter(Boolean);

    if (allowedList.length === 0) {
      return { valid: true, domain };
    }

    const personalDomains = new Set(['gmail.com', 'hotmail.com', 'outlook.com', 'live.com', 'yahoo.com', 'icloud.com', 'proton.me', 'protonmail.com']);
    if (personalDomains.has(domain) && !allowedList.includes(domain)) {
      return {
        valid: false,
        reason: 'Esta evaluación está habilitada exclusivamente para estudiantes con correo institucional autorizado. Utiliza tu correo de la institución para continuar.'
      };
    }

    const matches = allowedList.some(a => domain === a || domain.endsWith('.' + a));
    if (!matches) {
      return {
        valid: false,
        reason: 'Esta evaluación está habilitada exclusivamente para estudiantes con correo institucional autorizado. Utiliza tu correo de la institución para continuar.'
      };
    }
    return { valid: true, domain };
  }

  async sendEmailOtp(email) {
    if (!this.client) return { ok: false, error: 'Supabase no conectado.' };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const now = Date.now();
    if (!this._otpCooldown) this._otpCooldown = new Map();
    const last = this._otpCooldown.get(cleanEmail) || 0;
    if (now - last < 60000) {
      const waitSec = Math.ceil((60000 - (now - last)) / 1000);
      return { ok: false, error: `Espera ${waitSec} segundos antes de solicitar un nuevo código.` };
    }
    try {
      const { error } = await this.client.auth.signInWithOtp({
        email: cleanEmail,
        options: { shouldCreateUser: true }
      });
      if (error) return { ok: false, error: error.message };
      this._otpCooldown.set(cleanEmail, Date.now());
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e?.message || 'No se pudo enviar el código.' };
    }
  }

  async verifyEmailOtp(email, token) {
    if (!this.client) return { ok: false, error: 'Supabase no conectado.' };
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanToken = String(token || '').replace(/\D/g, '').slice(0, 6);
    if (cleanToken.length !== 6) {
      return { ok: false, error: 'Ingresa el código de 6 dígitos.' };
    }
    try {
      const { data, error } = await this.client.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email'
      });
      if (error || !data?.session) {
        return { ok: false, error: error?.message || 'Código incorrecto o vencido.' };
      }
      return { ok: true, session: data.session, user: data.user };
    } catch (e) {
      return { ok: false, error: e?.message || 'Error al verificar el código.' };
    }
  }

  async saveNormalizedExam(challenge) {
    if (!this.client || !challenge || !challenge.title) return null;
    try {
      const instId = this.toUuid(challenge.institutionId || '00000000-0000-0000-0000-000000000001');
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
        version_number: 1
      });

      const bankId = '00000000-0000-0000-0000-000000000001';
      for (const q of (challenge.questions || [])) {
        const qType = ['multiple_choice', 'true_false', 'open', 'poll'].includes(q.type) ? q.type : 'multiple_choice';
        const { data: qRow } = await this.client
          .from('questions')
          .insert({ bank_id: bankId, question_type: qType, difficulty: 'medium', created_by: authorId })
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

  async getAuditLogs(limit = 50) {
    if (!this.client) return [];
    try {
      const { data, error } = await this.client
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) { console.warn('Supabase getAuditLogs:', error.message); return []; }
      return Array.isArray(data) ? data : [];
    } catch (e) { console.warn('Supabase getAuditLogs:', e); return []; }
  }

  async recordRoomAnswerToSupabase({ user, challenge, questionIndex = 0, questionText = '', selectedOptionIndex = null, selectedOptionText = '', openAnswerText = null, roomPin = '' }) {
    if (!this.client) return false;
    try {
      const profileId = user?.id ? String(user.id) : null;
      if (!profileId) return false;

      if (!this._roomAttemptCache) this._roomAttemptCache = {};
      const cacheKey = `${profileId}::${roomPin || 'solo'}::${challenge?.id || 'exam'}`;
      let attemptId = this._roomAttemptCache[cacheKey];

      // 1. Obtener o crear exam_attempt para esta sala/sesión
      if (!attemptId) {
        let assignmentId = null;
        const { data: asgRows } = await this.client.from('exam_assignments').select('id').limit(1);
        if (Array.isArray(asgRows) && asgRows[0]?.id) {
          assignmentId = asgRows[0].id;
        }
        if (!assignmentId) return false;
        const nowIso = new Date().toISOString();
        const { data: attRow, error: attErr } = await this.client
          .from('exam_attempts')
          .insert({
            assignment_id: assignmentId,
            student_profile_id: profileId,
            status: 'in_progress',
            started_at: nowIso,
            expires_at: new Date(Date.now() + 3600000).toISOString()
          })
          .select('id')
          .maybeSingle();
        if (attErr || !attRow?.id) return false;
        attemptId = String(attRow.id);
        this._roomAttemptCache[cacheKey] = attemptId;
      }

      // 2. Resolver question_version_id y selected_option_id desde Supabase
      if (!this._qvCache) {
        const { data: qvRows } = await this.client
          .from('question_versions')
          .select('id, prompt')
          .limit(200);
        this._qvCache = Array.isArray(qvRows) ? qvRows : [];
      }
      if (!this._qvCache.length) return false;

      const normQ = String(questionText || '').trim().toLowerCase();
      let qv = normQ
        ? this._qvCache.find(r => String(r.prompt || '').trim().toLowerCase() === normQ)
        : null;
      if (!qv) {
        qv = this._qvCache[Math.abs(Number(questionIndex) || 0) % this._qvCache.length];
      }

      let selectedOptionId = null;
      if (qv?.id) {
        const { data: optRows } = await this.client
          .from('question_options')
          .select('id, label, position')
          .eq('question_version_id', qv.id)
          .order('position', { ascending: true });
        if (Array.isArray(optRows) && optRows.length > 0) {
          const normOpt = String(selectedOptionText || '').trim().toLowerCase();
          const byText = normOpt ? optRows.find(o => String(o.label || '').trim().toLowerCase() === normOpt) : null;
          if (byText?.id) {
            selectedOptionId = byText.id;
          } else if (typeof selectedOptionIndex === 'number' && optRows[selectedOptionIndex]?.id) {
            selectedOptionId = optRows[selectedOptionIndex].id;
          }
        }
      }

      const answerSummary = openAnswerText
        || selectedOptionText
        || (Array.isArray(selectedOptionIndex) ? selectedOptionIndex.join(', ') : (selectedOptionIndex !== null && selectedOptionIndex !== undefined ? `Opción ${Number(selectedOptionIndex) + 1}` : null));

      return await this.saveStudentAnswer(attemptId, qv.id, selectedOptionId, answerSummary);
    } catch (e) {
      console.warn('Supabase recordRoomAnswerToSupabase:', e);
      return false;
    }
  }

  async recordInstitutionalExamResult({ user, challenge, score = 0, maxScore = 100, pct = 0, institutionId = null, detail = [] }) {
    if (!this.client || !user || !user.id || !challenge) return false;
    try {
      const instId = institutionId
        ? this.toUuid(institutionId)
        : '00000000-0000-0000-0000-000000000001';
      // 1. Buscar o crear exam_assignment
      let assignmentId = null;
      const { data: asgRows } = await this.client
        .from('exam_assignments')
        .select('id')
        .limit(1);
      if (Array.isArray(asgRows) && asgRows[0]?.id) {
        assignmentId = asgRows[0].id;
      } else {
        const { data: evRows } = await this.client.from('exam_versions').select('id').limit(1);
        if (Array.isArray(evRows) && evRows[0]?.id) {
          const { data: createdAsg } = await this.client
            .from('exam_assignments')
            .insert({
              exam_version_id: evRows[0].id,
              institution_id: instId,
              access_code: String(challenge._subjectId || 'MENTIX').slice(0, 20),
              max_attempts: Math.max(1, Number(challenge.max_attempts || 1))
            })
            .select('id')
            .maybeSingle();
          if (createdAsg?.id) assignmentId = createdAsg.id;
        }
      }
      if (!assignmentId) return false;

      // 2. Insertar en exam_attempts
      const nowIso = new Date().toISOString();
      const { data: attRow, error: attErr } = await this.client
        .from('exam_attempts')
        .insert({
          assignment_id: assignmentId,
          student_profile_id: String(user.id),
          status: 'graded',
          started_at: nowIso,
          expires_at: new Date(Date.now() + 3600000).toISOString(),
          submitted_at: nowIso
        })
        .select('id')
        .maybeSingle();
      if (attErr || !attRow?.id) return false;

      const attemptId = String(attRow.id);

      // 2b. Guardar cada respuesta elegida en student_answers
      if (Array.isArray(detail) && detail.length > 0) {
        if (!this._qvCache) {
          const { data: qvRows } = await this.client.from('question_versions').select('id, prompt').limit(200);
          this._qvCache = Array.isArray(qvRows) ? qvRows : [];
        }
        if (this._qvCache.length > 0) {
          for (let i = 0; i < detail.length; i++) {
            const d = detail[i];
            const normQ = String(d?.question || '').trim().toLowerCase();
            const qv = (normQ && this._qvCache.find(r => String(r.prompt || '').trim().toLowerCase() === normQ))
              || this._qvCache[i % this._qvCache.length];
            if (!qv?.id) continue;
            let optId = null;
            try {
              const { data: optRows } = await this.client
                .from('question_options')
                .select('id, label, position')
                .eq('question_version_id', qv.id)
                .order('position', { ascending: true });
              if (Array.isArray(optRows) && optRows.length > 0) {
                const normTxt = String(d?.chosenText || '').trim().toLowerCase();
                const byTxt = normTxt ? optRows.find(o => String(o.label || '').trim().toLowerCase() === normTxt) : null;
                optId = byTxt?.id || (typeof d?.chosen === 'number' && optRows[d.chosen]?.id) || null;
              }
            } catch (e) {}
            await this.saveStudentAnswer(attemptId, qv.id, optId, d?.chosenText || null);
          }
        }
      }

      // 3. Insertar en exam_results
      await this.client.from('exam_results').upsert({
        attempt_id: attemptId,
        score: Number(score) || 0,
        max_score: Math.max(1, Number(maxScore) || 100),
        percentage: Math.min(100, Math.max(0, Number(pct) || 0)),
        graded_by: 'system'
      }, { onConflict: 'attempt_id' });

      // 4. Si aprobó (>= 60%), emitir certificado en certificates
      if (Number(pct) >= 60) {
        const code = 'MENTIX-' + Math.random().toString(36).slice(2, 10).toUpperCase();
        await this.client.from('certificates').insert({
          institution_id: instId,
          profile_id: String(user.id),
          attempt_id: attemptId,
          verification_code: code,
          title: `Certificado · ${String(challenge.title || 'Evaluación Mentix').slice(0, 80)}`
        });
      }

      // 5. Registrar en audit_logs
      await this.logAuditEvent(
        `Examen completado: ${challenge.title || 'Evaluación'} (${pct}%)`,
        'Evaluaciones',
        attemptId,
        { student: user.name || user.email, score, pct },
        instId,
        String(user.id)
      );
      return true;
    } catch (e) {
      console.warn('Supabase recordInstitutionalExamResult:', e);
      return false;
    }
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
      const keepIds = Array.from(new Set((Array.isArray(examIds) ? examIds : []).map(String).filter(Boolean)));
      // Encontrar también posibles filas duplicadas con el mismo access_code / code
      const targetIds = new Set([sid]);
      try {
        const { data: curSubj } = await this.client.from('subjects').select('id,access_code,code').eq('id', sid).maybeSingle();
        const codeStr = String(curSubj?.access_code || curSubj?.code || opts.code || '').trim();
        if (codeStr) {
          const { data: siblings } = await this.client.from('subjects').select('id').or(`access_code.eq.${codeStr},code.eq.${codeStr}`);
          (Array.isArray(siblings) ? siblings : []).forEach(r => { if (r && r.id) targetIds.add(String(r.id)); });
        }
      } catch (e) {}

      const maxAttemptsVal = Math.max(1, Number(opts.maxAttempts || 1));
      const endsAtVal = opts.endsAt || null;

      for (const tSid of targetIds) {
        const { data: existing } = await this.client
          .from('subject_exams')
          .select('exam_id')
          .eq('subject_id', tSid);
        const existingIds = (Array.isArray(existing) ? existing : []).map(r => String(r.exam_id)).filter(Boolean);
        const toDelete = existingIds.filter(id => !keepIds.includes(id));
        if (toDelete.length > 0) {
          await this.client
            .from('subject_exams')
            .delete()
            .eq('subject_id', tSid)
            .in('exam_id', toDelete);
        }
        if (keepIds.length > 0) {
          const toInsert = keepIds
            .filter(id => !existingIds.includes(id))
            .map(exId => ({
              subject_id: tSid,
              exam_id: exId,
              assigned_by: assignedBy || null,
              ends_at: endsAtVal,
              max_attempts: maxAttemptsVal
            }));
          if (toInsert.length > 0) {
            await this.client.from('subject_exams').insert(toInsert);
          }
          // Actualizar SIEMPRE max_attempts y ends_at en las filas existentes
          const { error: updErr } = await this.client
            .from('subject_exams')
            .update({ ends_at: endsAtVal, max_attempts: maxAttemptsVal })
            .eq('subject_id', tSid)
            .in('exam_id', keepIds);
          if (updErr) console.warn('syncSubjectExams update err:', updErr.message);
        }
      }
      this.invalidateCache('subject_exams:');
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
      const { data: existing } = await this.client
        .from('subject_enrollments')
        .select('id')
        .eq('subject_id', String(subjectId))
        .ilike('student_email', email)
        .maybeSingle();
      if (existing && existing.id) return true;
      const { error } = await this.client
        .from('subject_enrollments')
        .insert({
          subject_id: String(subjectId),
          student_email: email,
          student_name: String(user.name || user.username || '')
        });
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
        const { data: codeSubjs } = await this.client.from('subjects').select('*').or(`access_code.eq.${code},code.eq.${code}`);
        (Array.isArray(codeSubjs) ? codeSubjs : []).forEach(data => {
          if (data && data.is_active !== false) {
            subjectIds.add(String(data.id));
            subjectMap[String(data.id)] = data;
          }
        });
      }
      if (userEmail) {
        const cleanEmail = String(userEmail).toLowerCase().trim();
        const extraIds = new Set();
        const { data: enrRows } = await this.client
          .from('subject_enrollments')
          .select('subject_id')
          .ilike('student_email', cleanEmail);
        (Array.isArray(enrRows) ? enrRows : []).forEach(r => {
          const id = String(r.subject_id || '');
          if (id && !subjectMap[id]) extraIds.add(id);
        });
        const { data: accInvRows } = await this.client
          .from('subject_invitations')
          .select('subject_id')
          .ilike('student_email', cleanEmail)
          .eq('status', 'accepted');
        (Array.isArray(accInvRows) ? accInvRows : []).forEach(r => {
          const id = String(r.subject_id || '');
          if (id && !subjectMap[id]) extraIds.add(id);
        });
        const enrIds = Array.from(extraIds);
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
      const pairByKey = {};
      (Array.isArray(seRows) ? seRows : []).forEach(r => {
        if (r && r.exam_id) {
          const sid = String(r.subject_id);
          seenSubjWithRows.add(sid);
          const eid = String(r.exam_id);
          const subjNameNorm = String(subjectMap[sid]?.name || sid).trim().toLowerCase();
          const key = `${subjNameNorm}::${eid}`;
          const ma = Math.max(1, Number(r.max_attempts || 1));
          const ea = r.ends_at || null;
          if (pairByKey[key]) {
            if (ma > pairByKey[key].max_attempts) pairByKey[key].max_attempts = ma;
            if (ea && !pairByKey[key].ends_at) pairByKey[key].ends_at = ea;
            return;
          }
          const pair = { subjectId: sid, examId: eid, ends_at: ea, max_attempts: ma };
          pairByKey[key] = pair;
          examPairs.push(pair);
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

      // Leer configuración por asignatura desde institutions.settings (antitrampas, fecha límite, intentos)
      const instSettingsMap = {};
      const instIds = [...new Set(Object.values(subjectMap).map(s => s?.institution_id).filter(Boolean).map(String))];
      if (instIds.length > 0) {
        try {
          const { data: instRows } = await this.client
            .from('institutions')
            .select('id, settings')
            .in('id', instIds);
          (Array.isArray(instRows) ? instRows : []).forEach(r => {
            if (r && r.id) instSettingsMap[String(r.id)] = r.settings || {};
          });
        } catch (e) {}
      }

      const resolveSubjSetting = (mapObj, s) => {
        if (!mapObj || !s) return undefined;
        const sid = String(s.id || '');
        const scode = String(s.access_code || s.code || '').trim();
        const sname = s.name ? `name:${String(s.name).trim().toLowerCase()}` : '';
        if (sid && Object.prototype.hasOwnProperty.call(mapObj, sid)) return mapObj[sid];
        if (scode && Object.prototype.hasOwnProperty.call(mapObj, scode)) return mapObj[scode];
        if (sname && Object.prototype.hasOwnProperty.call(mapObj, sname)) return mapObj[sname];
        return undefined;
      };

      const exams = examPairs.map(p => {
        const c = chMap[p.examId];
        const s = subjectMap[p.subjectId] || primarySubject;
        if (!c) return null;
        const iSettings = s?.institution_id ? (instSettingsMap[String(s.institution_id)] || {}) : {};
        const acSetting = resolveSubjSetting(iSettings.subject_anticheat, s);
        const endsSetting = resolveSubjSetting(iSettings.subject_ends_at, s);
        const maxAttSetting = resolveSubjSetting(iSettings.subject_max_attempts, s);
        return {
          ...c,
          expiresAt: p.ends_at || endsSetting || c.expiresAt || null,
          max_attempts: Math.max(1, Number(p.max_attempts || maxAttSetting || 1)),
          _antiCheatEnabled: acSetting !== undefined ? acSetting !== false : true,
          _subjectId: p.subjectId || '',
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
  async deleteChallengeFromSupabase(id) {
    if (!this.client || !id) return false;
    try {
      const { error } = await this.client.from('challenges').delete().eq('id', String(id));
      return !error;
    } catch (e) {
      return false;
    }
  }

  async saveChallengeToSupabase(c) {
    if (!this.client || !this.isConnected || !c || !c.id) return false;
    try {
      const projIdStr = String(c.id || '');
      const isQuizExplicit = c.projectType === 'quiz' || c.project_type === 'quiz' || projIdStr.startsWith('reto_');
      const isGov = !isQuizExplicit && !!(c.isGovDataProject || c.is_gov_data_project || projIdStr.startsWith('proj_') || c.projectType === 'presentation' || c.project_type === 'presentation');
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
        time_per_question: (() => {
          const rawT = c.timePerQuestion !== undefined ? c.timePerQuestion : c.time_per_question;
          if (rawT === 0 || rawT === '0' || rawT === null) return 0;
          const n = Number(rawT);
          return Number.isFinite(n) && n > 0 ? n : 20;
        })(),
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
          const durationMeta = {};
          const mins = Number(c.examTimeLimit || c.totalTimeMinutes || c.durationMinutes || c.timeLimit || 0);
          if (mins > 0) {
            durationMeta.examTimeLimit = mins;
            durationMeta.totalTimeMinutes = mins;
          }
          if (c.randomizationConfig && typeof c.randomizationConfig === 'object') {
            durationMeta.randomizationConfig = c.randomizationConfig;
          }
          if (projType === 'quiz' && !isGov) {
            return Object.keys(durationMeta).length > 0 ? { ...(base && typeof base === 'object' ? base : {}), ...durationMeta } : base;
          }
          // Guardar el estado de autorización del administrador junto al proyecto
          return {
            ...(base && typeof base === 'object' ? base : {}),
            ...durationMeta,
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
      const { data, error } = await this.client
        .from('challenges')
        .select('id,title,description,category,category_name,author,author_avatar,banner,project_type,is_public,publication_status,preparation_status,questions,govdata_payload,time_per_question,points_standard,updated_at');
      let normalizedCloud = [];

      if (!error && data && data.length > 0) {
        // Normalizar retos y proyectos provenientes de Supabase
        normalizedCloud = data.map(c => {
          const metaOnlyKeys = new Set(['_approval', 'examTimeLimit', 'totalTimeMinutes', 'durationMinutes', 'randomizationConfig']);
          const gpKeys = (c.govdata_payload && typeof c.govdata_payload === 'object') ? Object.keys(c.govdata_payload).filter(k => !metaOnlyKeys.has(k)) : [];
          const isQuizRow = c.projectType === 'quiz' || c.project_type === 'quiz' || String(c.id || '').startsWith('reto_');
          const isGov = !isQuizRow && Boolean(c.isGovDataProject ?? c.is_gov_data_project ?? (gpKeys.length > 0));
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
            randomizationConfig: (gd && gd.randomizationConfig) ? gd.randomizationConfig : (c.randomizationConfig || null),
            examTimeLimit: Number((gd && (gd.examTimeLimit || gd.totalTimeMinutes || gd.durationMinutes)) || c.examTimeLimit || 0) || 0,
            totalTimeMinutes: Number((gd && (gd.totalTimeMinutes || gd.examTimeLimit || gd.durationMinutes)) || c.totalTimeMinutes || 0) || 0,
            timePerQuestion: (() => {
              const rawT = c.timePerQuestion !== undefined ? c.timePerQuestion : c.time_per_question;
              if (rawT === 0 || rawT === '0' || rawT === null) return 0;
              const n = Number(rawT);
              return Number.isFinite(n) && n > 0 ? n : 20;
            })(),
            pointsStandard: c.pointsStandard || c.points_standard || 1000
          };
        });
      }

      // También cargar proyectos dedicados desde govdata_projects si la tabla existe
      if (!this._govDataProjectsReadBroken) {
        try {
          const { data: gData, error: gErr } = await this.client
            .from('govdata_projects')
            .select('id,title,payload,created_at,updated_at');
          if (gErr) {
            this._govDataProjectsReadBroken = true;
          } else if (Array.isArray(gData) && gData.length > 0) {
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
            const pl = (gp.payload && typeof gp.payload === 'object') ? gp.payload : {};
            const existing = existingIdx >= 0 ? normalizedCloud[existingIdx] : {};
            const govProj = {
              ...gApproval,
              ...pl,
              id: gp.id,
              slug: gp.slug || pl.slug || existing.slug || gp.id,
              title: gp.name || gp.title || pl.title || existing.title || 'Proyecto Sin Título',
              subtitle: gp.subtitle || pl.subtitle || existing.subtitle || '',
              shortDescription: gp.short_description || pl.shortDescription || existing.shortDescription || '',
              fullDescription: gp.full_description || pl.fullDescription || existing.fullDescription || '',
              description: gp.short_description || gp.full_description || pl.description || pl.shortDescription || existing.description || '',
              category: gp.category || pl.category || existing.category || 'tecnologia',
              categoryName: gp.category_name || pl.categoryName || existing.categoryName || 'Tecnología & Programación',
              projectType: existing.projectType || pl.projectType || 'presentation',
              isGovDataProject: true,
              projectSubtype: gp.project_subtype || pl.projectSubtype || existing.projectSubtype || 'Gobierno de Datos e IA',
              difficulty: pl.difficulty || existing.difficulty || 'Medio',
              banner: gp.main_image || gp.thumbnail_image || pl.banner || pl.mainImage || existing.banner || '',
              mainImage: gp.main_image || pl.mainImage || existing.mainImage || '',
              thumbnailImage: gp.thumbnail_image || pl.thumbnailImage || existing.thumbnailImage || '',
              publicationStatus: pubStatus,
              preparationStatus: gp.preparation_status || pl.preparationStatus || existing.preparationStatus || 'completado',
              status: pubStatus === 'published' ? 'completed' : 'in_progress',
              isPublic: pubStatus === 'published' && (vc.approvalStatus ? vc.approvalStatus === 'approved' : true),
              author: gp.author_name || gp.responsible || pl.author || existing.author || 'Profesor',
              authorId: gp.created_by || pl.authorId || existing.authorId || '',
              authorRole: gp.author_role || pl.authorRole || existing.authorRole || 'teacher',
              targetAudience: gp.target_audience || pl.targetAudience || existing.targetAudience || '',
              problemStatement: gp.problem_statement || pl.problemStatement || existing.problemStatement || '',
              mainObjective: gp.objectives || pl.mainObjective || existing.mainObjective || '',
              benefits: gp.benefits || pl.benefits || existing.benefits || '',
              valueProposition: gp.value_proposition || pl.valueProposition || existing.valueProposition || {},
              videoUrl: gp.video_url || pl.videoUrl || existing.videoUrl || '',
              videoConfig: (gp.video_config && Object.keys(gp.video_config).length) ? gp.video_config : (pl.videoConfig || existing.videoConfig || {}),
              resources: (Array.isArray(pl.resources) && pl.resources.length) ? pl.resources : (existing.resources || []),
              slides: (Array.isArray(pl.slides) && pl.slides.length) ? pl.slides : (existing.slides || []),
              visualAssets: (Array.isArray(gp.visual_assets) && gp.visual_assets.length) ? gp.visual_assets : (pl.visualAssets || existing.visualAssets || []),
              externalLinks: (Array.isArray(gp.external_links) && gp.external_links.length) ? gp.external_links : (pl.externalLinks || existing.externalLinks || []),
              landingConfig: (gp.landing_config && Object.keys(gp.landing_config).length) ? gp.landing_config : (pl.landingConfig || existing.landingConfig || {}),
              tags: (Array.isArray(gp.tags) && gp.tags.length) ? gp.tags : (pl.tags || existing.tags || []),
              govdata: Object.assign({}, existing.govdata || {}, pl, gp)
            };
            if (existingIdx >= 0) {
              normalizedCloud[existingIdx] = { ...existing, ...govProj };
            } else {
              normalizedCloud.push(govProj);
            }
          });
          }
        } catch (gEx) {
          this._govDataProjectsReadBroken = true;
        }
      }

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

  // Guardar borrador progresivo del asistente en Supabase (con dirty-state, sin duplicar en challenges)
  async saveWizardDraft(draftId, projectId, userId, currentStep, completedSteps, draftData) {
    if (!this.client || !draftId) return false;
    if (!this._lastSavedDraftHash) this._lastSavedDraftHash = new Map();

    const fingerprint = JSON.stringify({
      projectId: projectId || '',
      currentStep: currentStep || 1,
      completedSteps: completedSteps || [],
      draftData: draftData || {}
    });
    if (this._lastSavedDraftHash.get(draftId) === fingerprint) {
      this._metrics.writesSkippedDirty++;
      return true;
    }

    let saved = false;
    try {
      const { error: draftErr } = await this.client.from('govdata_wizard_drafts').upsert({
        id: draftId,
        project_id: projectId,
        user_id: userId || 'anon',
        current_step: currentStep || 1,
        completed_steps: completedSteps || [],
        draft_data: draftData || {},
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });
      if (!draftErr) {
        saved = true;
        this._metrics.writesExecuted++;
        this._lastSavedDraftHash.set(draftId, fingerprint);
        this.invalidateCache('draft:' + projectId);
      } else {
        this._metrics.errors++;
      }
    } catch (e) { this._metrics.errors++; }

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

    // 1. Guardar en govdata_projects (con circuit-breaker si el esquema no coincide o la tabla no existe)
    if (!this._govDataProjectsWriteBroken) {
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
        else this._govDataProjectsWriteBroken = true;

        if (!this._govDataResourcesTableBroken && Array.isArray(projectObj.resources) && projectObj.resources.length > 0) {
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
          const { error: rErr } = await this.client.from('govdata_project_resources').upsert(resRows);
          if (rErr) this._govDataResourcesTableBroken = true;
        }
      } catch (e) {
        this._govDataProjectsWriteBroken = true;
      }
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

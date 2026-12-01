/**
 * 🔥 TE RETO - Podio y Celebración Final (Podium View)
 * Podio 3D, animación de confeti explosivo, estadísticas detalladas y exportación.
 */

window.PodiumView = {
  // ==========================================
  // 🔗 PREGUNTAS FALLADAS POR ESTUDIANTE (solo creador de la sala)
  // ==========================================
  esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  isRoomCreator() {
    return !!(window.realtimeEngine?.isHost || window.GameView?.isHost);
  },

  getReportRoom() {
    return this.currentRoom || window.GameView?.room || window.realtimeEngine?.currentRoom || null;
  },

  // Devuelve [{ num, text, chosen, correct, status }] con las preguntas que el estudiante falló
  getFailures(player, room, upTo) {
    const qs = room?.challenge?.questions || window.GameView?.challenge?.questions || [];
    const limit = (typeof upTo === 'number') ? Math.min(upTo, qs.length) : qs.length;
    const answeredByIdx = {};

    (player.answers || []).forEach((a, pos) => {
      let idx = -1;
      if (a.questionId !== undefined && a.questionId !== null) {
        idx = qs.findIndex(q => q.id === a.questionId);
      }
      if (idx < 0 && typeof a.questionIndex === 'number') idx = a.questionIndex;
      if (idx < 0) idx = pos;
      answeredByIdx[idx] = a;
    });

    const optText = (q, v) => (typeof v === 'number' && q.options && q.options[v]) ? q.options[v].text : String(v);
    const fails = [];
    for (let i = 0; i < limit; i++) {
      const q = qs[i];
      if (!q || q.type === 'poll' || q.type === 'open') continue;
      const a = answeredByIdx[i];
      if (a && a.isCorrect) continue;

      let correct = '';
      if (q.type === 'text') {
        correct = q.correctAnswer || (q.acceptedAnswers && q.acceptedAnswers[0]) || '';
      } else if (Array.isArray(q.correctAnswer)) {
        correct = q.correctAnswer.map(ix => optText(q, ix)).join(', ');
      } else {
        correct = optText(q, q.correctAnswer);
      }

      fails.push({
        num: i + 1,
        text: q.text || '',
        chosen: a ? optText(q, a.answerIndex) : null,
        correct: correct,
        status: a ? 'wrong' : 'timeout'
      });
    }
    return fails;
  },

  // Enlace azul "N fallos" que abre el detalle (solo se muestra al creador de la sala)
  failuresLink(player, room, upTo) {
    if (!player) return '';
    const fails = this.getFailures(player, room || this.getReportRoom(), upTo);
    const pid = String(player.id || '').replace(/'/g, '');
    const upArg = (typeof upTo === 'number') ? upTo : 'undefined';
    if (fails.length === 0) {
      return '<span style="color: #06d6a0; font-weight: 700;">✓ Sin fallos</span>';
    }
    return `<a href="javascript:void(0)" onclick="window.PodiumView.showFailures('${pid}', ${upArg})" style="color: #4da3ff; text-decoration: underline; font-weight: 700; cursor: pointer;">${fails.length} ${fails.length === 1 ? 'fallo' : 'fallos'} · ver</a>`;
  },

  showFailures(playerId, upTo) {
    const room = this.getReportRoom();
    const player = (room?.players || []).find(p => String(p.id) === String(playerId));
    if (!player) return;
    const fails = this.getFailures(player, room, upTo);

    const old = document.getElementById('failures-modal-overlay');
    if (old) old.remove();

    const overlay = document.createElement('div');
    overlay.id = 'failures-modal-overlay';
    overlay.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.85); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 1rem;';
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

    overlay.innerHTML = `
      <div style="background: #0f1629; border: 1px solid rgba(77,163,255,0.5); border-radius: 18px; width: 100%; max-width: 620px; max-height: 85vh; overflow-y: auto; padding: 1.5rem; text-align: left; box-shadow: 0 20px 60px rgba(0,0,0,0.6); color: #fff;">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1rem;">
          <div style="font-size: 1.2rem; font-weight: 900;">
            <span style="font-size: 1.4rem; margin-right: 0.35rem;">${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon(player, 30) : player.avatar}</span>
            ${this.esc(player.nickname)} <span style="color: #4da3ff;">· ${fails.length} ${fails.length === 1 ? 'fallo' : 'fallos'}</span>
          </div>
          <button onclick="document.getElementById('failures-modal-overlay').remove()" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.2); color: #fff; border-radius: 8px; padding: 0.35rem 0.75rem; cursor: pointer; font-weight: 800;">✕</button>
        </div>
        ${fails.length === 0 ? `
          <div style="padding: 1.5rem; text-align: center; color: #06d6a0; font-weight: 800;">🎯 Este estudiante no falló ninguna pregunta.</div>
        ` : fails.map(f => `
          <div style="border: 1px solid rgba(247,37,133,0.35); background: rgba(247,37,133,0.07); border-radius: 12px; padding: 0.9rem 1rem; margin-bottom: 0.75rem;">
            <div style="font-size: 0.8rem; font-weight: 800; color: #4da3ff; text-transform: uppercase; margin-bottom: 0.25rem;">Pregunta ${f.num}</div>
            <div style="font-weight: 700; margin-bottom: 0.5rem; line-height: 1.35;">${this.esc(f.text)}</div>
            <div style="font-size: 0.9rem; color: #ff6b8a; font-weight: 700;">
              ${f.status === 'timeout' ? '⏱ Sin responder (tiempo agotado)' : '✗ Respondió: ' + this.esc(f.chosen)}
            </div>
            <div style="font-size: 0.9rem; color: #06d6a0; font-weight: 700;">✓ Correcta: ${this.esc(f.correct)}</div>
          </div>
        `).join('')}
      </div>
    `;
    document.body.appendChild(overlay);
  },

  getPodiumCheatMap(room, playersList) {
    const map = {};
    const pin = String(room?.pin || '').trim();
    const examId = String(room?.challenge?.id || '').trim();

    // 1. Desde el objeto en vivo de la sala
    const liveMap = room?.antiCheatByStudent || {};
    Object.values(liveMap).forEach(rec => {
      if (!rec) return;
      const k = String(rec.studentName || 'Estudiante').trim().toLowerCase();
      map[k] = {
        name: rec.studentName || 'Estudiante',
        count: Number(rec.count) || 0,
        annulled: Boolean(rec.annulled),
        spectator: Boolean(rec.spectator),
        lastReason: rec.reasons?.[0] || 'Infracción registrada'
      };
    });

    // 2. Desde propiedades en cada jugador
    (playersList || []).forEach(p => {
      if (!p) return;
      const k = String(p.nickname || 'Estudiante').trim().toLowerCase();
      const cnt = Number(p.cheatCount) || 0;
      if (cnt > 0 || p.annulled || p.isSpectator) {
        const prev = map[k] || { name: p.nickname || 'Estudiante', count: 0, annulled: false, spectator: false, lastReason: 'Infracción registrada' };
        prev.count = Math.max(prev.count, cnt);
        if (p.annulled) prev.annulled = true;
        if (p.isSpectator) prev.spectator = true;
        map[k] = prev;
      }
    });

    // 3. Desde alertas persistidas en localStorage para este examen/PIN
    try {
      const saved = JSON.parse(localStorage.getItem('mentix_anticheat_alerts') || '[]');
      if (Array.isArray(saved)) {
        const recentCutoff = Date.now() - 4 * 60 * 60 * 1000; // últimas 4 horas
        saved.forEach(a => {
          if (!a || (a.timestamp && a.timestamp < recentCutoff)) return;
          const matchPin = pin && pin !== 'SOLO' && String(a.pin || '').trim() === pin;
          const matchExam = examId && String(a.examId || '').trim() === examId;
          if (!matchPin && !matchExam) return;
          const k = String(a.studentName || 'Estudiante').trim().toLowerCase();
          const prev = map[k] || { name: a.studentName || 'Estudiante', count: 0, annulled: false, spectator: false, lastReason: '' };
          prev.count = Math.max(prev.count, Number(a.violationsCount) || 0) || (prev.count + 1);
          if (a.action === 'ANNULLED') prev.annulled = true;
          if (a.action === 'SPECTATOR') prev.spectator = true;
          if (!prev.lastReason && a.reason) prev.lastReason = a.reason;
          map[k] = prev;
        });
      }
    } catch (e) {}

    return map;
  },

  renderPodiumCheatTable(room, playersList, cheatMap) {
    const acCfg = window.AntiCheatEngine ? window.AntiCheatEngine.getConfigForChallenge(room?.challenge) : { maxViolations: 3, unlimitedViolations: false };
    const maxNum = (!acCfg.unlimitedViolations && acCfg.maxViolations) ? acCfg.maxViolations : 0;
    const limitLabel = maxNum > 0 ? `Máx. ${maxNum}` : '♾️ Ilimitado';

    const byName = new Map();
    (playersList || []).forEach(p => {
      const k = String(p.nickname || 'Estudiante').trim().toLowerCase();
      const rec = cheatMap[k];
      byName.set(k, {
        name: p.nickname || 'Estudiante',
        avatar: p.avatar || '👤',
        count: rec?.count || 0,
        annulled: Boolean(rec?.annulled),
        spectator: Boolean(rec?.spectator),
        lastReason: rec?.lastReason || 'Sin infracciones'
      });
    });
    Object.entries(cheatMap).forEach(([k, rec]) => {
      if (!byName.has(k) && rec.count > 0) {
        byName.set(k, {
          name: rec.name || 'Estudiante',
          avatar: '👤',
          count: rec.count || 0,
          annulled: Boolean(rec.annulled),
          spectator: Boolean(rec.spectator),
          lastReason: rec.lastReason || 'Infracción registrada'
        });
      }
    });

    const allRows = Array.from(byName.values()).sort((a, b) => b.count - a.count);
    const cheaters = allRows.filter(r => r.count > 0 || r.annulled);
    const rowsToShow = this.isRoomCreator() ? allRows : cheaters;
    if (rowsToShow.length === 0) return '';

    const totalWithCheats = cheaters.length;
    const totalAnnulled = cheaters.filter(r => r.annulled).length;

    return `
      <div class="t3d-live-cheat-panel" style="text-align:left; margin-top: 2rem;">
        <div class="t3d-live-cheat-header">
          <div style="display:flex; align-items:center; gap:0.8rem;">
            <div class="t3d-live-cheat-ico-box">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Police%20car%20light/3D/police_car_light_3d.png" style="width:30px; height:30px; object-fit:contain;" alt="" />
            </div>
            <div>
              <h3 class="t3d-live-cheat-title">Reporte de Trampas del Examen</h3>
              <div class="t3d-live-cheat-sub">Resumen de integridad académica del encuentro</div>
            </div>
          </div>

          <div class="t3d-live-cheat-kpis">
            <span class="t3d-live-cheat-pill is-limit">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Shield/3D/shield_3d.png" style="width:16px; height:16px;" alt="" />
              <span>Límite: <strong>${limitLabel}</strong></span>
            </span>
            <span class="t3d-live-cheat-pill is-warn">
              <span>⚠️ Con faltas: <strong>${totalWithCheats}</strong></span>
            </span>
            <span class="t3d-live-cheat-pill is-danger">
              <span>🚫 Anulados: <strong>${totalAnnulled}</strong></span>
            </span>
          </div>
        </div>

        <div class="t3d-live-cheat-table-wrap">
          <table class="t3d-live-cheat-table">
            <thead>
              <tr>
                <th>Estudiante</th>
                <th style="text-align:center;">Trampas Detectadas</th>
                <th>Última Infracción</th>
                <th style="text-align:right;">Estado</th>
              </tr>
            </thead>
            <tbody>
              ${rowsToShow.map(r => {
                const pct = maxNum > 0 ? Math.min(100, Math.round((r.count / maxNum) * 100)) : (r.count > 0 ? 100 : 0);
                const rowCls = r.annulled ? 'is-annulled' : (r.count > 0 ? 'is-warned' : 'is-clean');
                return `
                  <tr class="t3d-live-cheat-row ${rowCls}">
                    <td>
                      <div style="display:flex; align-items:center; gap:0.7rem;">
                        <span class="t3d-live-cheat-avatar">${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon({ avatar: r.avatar }, 24) : (r.avatar || '👤')}</span>
                        <div>
                          <div class="t3d-live-cheat-name">${this.esc(r.name)}</div>
                          <div class="t3d-live-cheat-role">${r.annulled ? 'Examen anulado' : (r.count > 0 ? 'Con alertas registradas' : 'Sin infracciones')}</div>
                        </div>
                      </div>
                    </td>
                    <td style="text-align:center;">
                      <div style="display:inline-flex; flex-direction:column; align-items:center; gap:0.3rem; min-width:165px;">
                        <span class="t3d-live-cheat-count-badge ${rowCls}">
                          ${r.count === 0
                            ? '✅ 0 trampas'
                            : `🚨 Hizo trampa ${r.count} ${r.count === 1 ? 'vez' : 'veces'}${maxNum > 0 ? ` (${r.count}/${maxNum})` : ''}`}
                        </span>
                        ${maxNum > 0 ? `
                          <div class="t3d-live-cheat-bar">
                            <div class="t3d-live-cheat-bar-fill ${rowCls}" style="width:${pct}%;"></div>
                          </div>
                        ` : ''}
                      </div>
                    </td>
                    <td>
                      <div class="t3d-live-cheat-reason">${this.esc(r.lastReason)}</div>
                    </td>
                    <td style="text-align:right;">
                      <span class="t3d-live-cheat-status ${r.spectator ? 'is-spec' : rowCls}">
                        ${r.spectator ? '👁️ Espectador' : (r.annulled ? '🚫 ANULADO' : (r.count > 0 ? '⚠️ Con faltas' : '✅ Limpio'))}
                      </span>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  render(room) {
    this.currentRoom = room;
    const container = document.getElementById('view-podium');
    if (!container) return;

    // Si es invitado o no ha iniciado sesión, bloquear los resultados hasta que se registre o inicie sesión
    const isGuestUser = !localStorage.getItem('te_reto_session') || (window.appRouter && window.appRouter.isGuest());
    if (isGuestUser) {
      if (window.appRouter) {
        window.appRouter._pendingGuestPodiumRoom = room;
      }
      const examTitle = room?.challenge?.title || 'la evaluación';
      container.innerHTML = `
        <div style="min-height: calc(100vh - 90px); display: flex; align-items: center; justify-content: center; padding: 2rem 1.25rem;">
          <div style="width: 100%; max-width: 540px; background: #ffffff; border-radius: 28px; border: 2px solid #dbeafe; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.16); padding: 2.5rem 2rem; text-align: center; color: #0f172a;">
            <div style="margin: 0 auto 1rem; display: flex; justify-content: center;">
              ${window.AvatarEngine ? window.AvatarEngine.renderGuestSilhouetteSVG(96, true) : '<div style="font-size:3.5rem;">👤</div>'}
            </div>
            <span style="display:inline-flex; align-items:center; gap:0.4rem; padding:0.35rem 0.95rem; border-radius:999px; background:#fef3c7; color:#b45309; font-weight:900; font-size:0.8rem; border:1px solid #fde68a; margin-bottom:0.85rem;">
              🔒 Resultados Bloqueados para Invitados
            </span>
            <h1 style="margin: 0 0 0.55rem; font-size: 1.65rem; font-weight: 950; color: #0f172a;">
              ¡Terminaste ${String(examTitle).replace(/</g, '&lt;')}!
            </h1>
            <p style="margin: 0 auto 1.6rem; max-width: 430px; font-size: 0.96rem; color: #475569; line-height: 1.55;">
              Tus respuestas están listas, pero estás en <strong>modo Invitado</strong>. Para ver tu puntaje, tus aciertos, el podio y guardar tu progreso, <strong>regístrate o inicia sesión</strong>.
            </p>
            <div style="display: flex; flex-direction: column; gap: 0.75rem; max-width: 340px; margin: 0 auto;">
              <button
                type="button"
                onclick="window.appRouter.openAuthModal('register')"
                style="padding: 0.95rem 1.5rem; border-radius: 14px; border: none; background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #ffffff; font-weight: 900; font-size: 1rem; cursor: pointer; box-shadow: 0 10px 24px rgba(79, 70, 229, 0.3);"
              >
                ✨ Registrarme para ver resultados
              </button>
              <button
                type="button"
                onclick="window.appRouter.openAuthModal('login')"
                style="padding: 0.85rem 1.5rem; border-radius: 14px; border: 2px solid #4f46e5; background: #eef2ff; color: #312e81; font-weight: 900; font-size: 0.95rem; cursor: pointer;"
              >
                🔑 Ya tengo cuenta (Iniciar sesión)
              </button>
              <button
                type="button"
                onclick="window.appRouter._pendingGuestPodiumRoom = null; window.appRouter.navigate('home');"
                style="padding: 0.65rem 1.2rem; border-radius: 12px; border: 1.5px solid #cbd5e1; background: #ffffff; color: #64748b; font-weight: 800; font-size: 0.86rem; cursor: pointer; margin-top: 0.25rem;"
              >
                🏠 Volver al inicio
              </button>
            </div>
          </div>
        </div>
      `;
      return;
    }

    window.soundEngine.playFanfare();
    this.launchConfetti();

    // Ordenar final
    // Asegurar y sincronizar jugadores
    const playersList = (room && room.players && room.players.length > 0)
      ? room.players 
      : (window.realtimeEngine?.currentRoom?.players || window.GameView?.room?.players || []);

    const totalQuestions = room?.challenge?.questions?.length || 1;

    // Calcular y garantizar aciertos y puntuaciones de cada jugador
    playersList.forEach(p => {
      let c = p.correctCount || 0;
      if (p.answers && Array.isArray(p.answers) && p.answers.length > 0) {
        const inAnswers = p.answers.filter(a => a.isCorrect).length;
        if (inAnswers > c) c = inAnswers;
      }
      p.correctCount = c;
      if ((!p.score || p.score === 0) && p.answers && Array.isArray(p.answers)) {
        p.score = p.answers.reduce((acc, a) => acc + (a.pointsEarned || 0), 0);
      }
    });

    // Ordenar final
    const sorted = [...playersList].sort((a, b) => (b.score || 0) - (a.score || 0));
    const first = sorted[0] || { nickname: 'Campeón', score: 0, avatar: '👑', correctCount: 0 };
    const second = sorted[1] || null;
    const third = sorted[2] || null;

    // Calcular estadísticas globales
    const totalCorrect = sorted.reduce((acc, p) => acc + (p.correctCount || 0), 0);
    const accuracyDivisor = sorted.length === 1 ? totalQuestions : (sorted.length * totalQuestions);
    const avgAccuracy = Math.min(100, Math.max(0, Math.round((totalCorrect / (accuracyDivisor || 1)) * 100)));
    const maxScore = first.score || 0;

    // Otorgar XP al usuario actual
    const isWinner = sorted[0]?.id === (window.realtimeEngine?.localPlayer?.id || 'solo_player');
    const xpEarned = isWinner ? 500 : 250;
    window.appRouter.addXP(xpEarned);

    if (isWinner) {
      window.appState.currentUser.victories = (window.appState.currentUser.victories || 0) + 1;
      window.appRouter.checkMedals('champion');
    }
    window.appState.currentUser.challengesPlayed = (window.appState.currentUser.challengesPlayed || 0) + 1;
    saveGlobalState(window.appState);

    if (window.ProfileView && typeof window.ProfileView.recordQuizCompletion === 'function') {
      window.ProfileView.recordQuizCompletion(room?.challenge, sorted.find(p => p.id === (window.realtimeEngine?.localPlayer?.id || 'solo_player')));
    }

    // Guardar resultado y progreso del estudiante para este examen específico
    try {
      const u = window.appState?.currentUser;
      const ch = room?.challenge;
      if (u && u.id && ch && ch.id) {
        const myPlayer = sorted.find(p => p.id === (window.realtimeEngine?.localPlayer?.id || 'solo_player')) || sorted[0];
        const myCorrect = Number(myPlayer?.correctCount || 0);
        const myAccuracy = totalQuestions > 0 ? Math.min(100, Math.max(0, Math.round((myCorrect / totalQuestions) * 100))) : avgAccuracy;
        const myScore = Number(myPlayer?.score || 0);
        const resObj = {
          isCompleted: true,
          completed: true,
          score: myScore,
          accuracy: myAccuracy,
          attemptsCount: 1,
          xpEarned: xpEarned,
          completedAt: new Date().toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })
        };
        const prev = localStorage.getItem(`mentix_exam_result_${u.id}_${ch.id}`);
        if (prev) {
          try {
            const p = JSON.parse(prev);
            resObj.attemptsCount = (p.attemptsCount || 1) + 1;
            resObj.score = Math.max(resObj.score, Number(p.score || 0));
            resObj.accuracy = Math.max(resObj.accuracy, Number(p.accuracy || 0));
          } catch(e) {}
        }
        localStorage.setItem(`mentix_exam_result_${u.id}_${ch.id}`, JSON.stringify(resObj));
        if (window.appRouter && typeof window.appRouter.reportInstitutionalExamProgress === 'function') {
          window.appRouter.reportInstitutionalExamProgress(u, ch, resObj);
        }
      }
    } catch(e) {}

    // Mapa consolidado de trampas para mostrar en el podio
    const podiumCheatMap = this.getPodiumCheatMap(room, sorted);

    container.innerHTML = `
      <div style="max-width: 900px; margin: 0 auto; padding: 2rem 1.25rem 5rem; text-align: center;">
        
        <div style="display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(255, 183, 3, 0.15); border: 1px solid var(--neon-gold); padding: 0.45rem 1.4rem; border-radius: 9999px; margin-bottom: 1.25rem; box-shadow: 0 0 20px rgba(255, 183, 3, 0.25);">
          <span style="font-size: 1.2rem;">🎉</span>
          <span style="font-weight: 900; font-size: 0.95rem; color: #ffd700; text-transform: uppercase; letter-spacing: 0.08em; text-shadow: 0 2px 8px rgba(0,0,0,0.8);">¡Fin del Encuentro!</span>
        </div>

        <h1 class="podium-title-3d">
          <span class="podium-trophy-3d">🏆</span> ¡RETO COMPLETADO!
        </h1>
        <p class="podium-subtitle-3d">
          ${room.challenge.title}
        </p>

        <!-- Podio 3D Espectacular -->
        <div class="podium-stage-3d">
          <div class="podium-floor-3d"></div>
          <div class="podium-wrapper">
            <!-- 2do Lugar (Plata) -->
            ${second ? `
              <div class="podium-step second">
                <div class="avatar-podium" style="border-color: #e0e6ed;">
                  ${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon(second, 64) : second.avatar}
                </div>
                <div style="font-weight: 800; font-size: 1rem; color: #ffffff !important; text-shadow: 0 2px 6px rgba(0,0,0,0.8); margin-bottom: 0.25rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 110px;">
                  ${second.nickname}
                </div>
                <div style="font-size: 0.85rem; color: #e2e8f0 !important; text-shadow: 0 1px 4px rgba(0,0,0,0.8); margin-bottom: 0.5rem; font-weight: 700;">
                  ${(second.score || 0).toLocaleString()} pts
                </div>
                <div class="podium-cylinder-3d">
                  <div class="podium-top-cap"></div>
                  <div class="podium-pillar">
                    <div class="podium-rank-badge-3d">2</div>
                  </div>
                </div>
              </div>
            ` : ''}

            <!-- 1er Lugar (Oro / Ganador) -->
            <div class="podium-step first">
              <div class="avatar-podium">
                <div class="crown-icon">👑</div>
                ${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon(first, 80) : first.avatar}
              </div>
              <div style="font-weight: 900; font-size: 1.25rem; color: #ffd700 !important; text-shadow: 0 2px 8px rgba(0,0,0,0.85); margin-bottom: 0.25rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px;">
                ${first.nickname}
              </div>
              <div style="font-size: 0.95rem; color: #ffffff !important; text-shadow: 0 1px 6px rgba(0,0,0,0.85); margin-bottom: 0.5rem; font-weight: 800;">
                ${(first.score || 0).toLocaleString()} pts
              </div>
              <div class="podium-cylinder-3d">
                <div class="podium-top-cap"></div>
                <div class="podium-pillar">
                  <div class="podium-rank-badge-3d">1</div>
                </div>
              </div>
            </div>

            <!-- 3er Lugar (Bronce) -->
            ${third ? `
              <div class="podium-step third">
                <div class="avatar-podium" style="border-color: #cd7f32;">
                  ${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon(third, 64) : third.avatar}
                </div>
                <div style="font-weight: 800; font-size: 1rem; color: #ffffff !important; text-shadow: 0 2px 6px rgba(0,0,0,0.8); margin-bottom: 0.25rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 110px;">
                  ${third.nickname}
                </div>
                <div style="font-size: 0.85rem; color: #e2e8f0 !important; text-shadow: 0 1px 4px rgba(0,0,0,0.8); margin-bottom: 0.5rem; font-weight: 700;">
                  ${(third.score || 0).toLocaleString()} pts
                </div>
                <div class="podium-cylinder-3d">
                  <div class="podium-top-cap"></div>
                  <div class="podium-pillar">
                    <div class="podium-rank-badge-3d">3</div>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <!-- Estadísticas Clave del Reto -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 2.5rem;">
          <div class="glass-panel" style="padding: 1.25rem; background: rgba(15, 23, 42, 0.88) !important; border: 1.5px solid rgba(0, 245, 212, 0.3) !important;">
            <div style="font-size: 0.85rem; color: #cbd5e1 !important; font-weight: 800; margin-bottom: 0.25rem;">PREMISAS DE ACIERTO</div>
            <div style="font-size: 1.8rem; font-weight: 900; color: #00f5d4 !important;">${avgAccuracy}%</div>
          </div>
          <div class="glass-panel" style="padding: 1.25rem; background: rgba(15, 23, 42, 0.88) !important; border: 1.5px solid rgba(255, 183, 3, 0.3) !important;">
            <div style="font-size: 0.85rem; color: #cbd5e1 !important; font-weight: 800; margin-bottom: 0.25rem;">PUNTAJE MÁXIMO</div>
            <div style="font-size: 1.8rem; font-weight: 900; color: #ffd700 !important;">${(maxScore || 0).toLocaleString()}</div>
          </div>
          <div class="glass-panel" style="padding: 1.25rem; background: rgba(15, 23, 42, 0.88) !important; border: 1.5px solid rgba(247, 37, 133, 0.3) !important;">
            <div style="font-size: 0.85rem; color: #cbd5e1 !important; font-weight: 800; margin-bottom: 0.25rem;">XP GANADA</div>
            <div style="font-size: 1.8rem; font-weight: 900; color: #f72585 !important;">+${xpEarned} XP</div>
          </div>
          <div class="glass-panel" style="padding: 1.25rem; background: rgba(15, 23, 42, 0.88) !important; border: 1.5px solid rgba(255, 255, 255, 0.2) !important;">
            <div style="font-size: 0.85rem; color: #cbd5e1 !important; font-weight: 800; margin-bottom: 0.25rem;">PARTICIPANTES</div>
            <div style="font-size: 1.8rem; font-weight: 900; color: #ffffff !important;">${playersList.length}</div>
          </div>
        </div>

        <!-- Botones de Acción -->
        <div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 1rem; margin-bottom: 3rem;">
          <button class="btn btn-primary btn-lg" onclick="window.appRouter.restartSameChallenge()">
            <span>🔄</span> Jugar Nuevamente
          </button>
          <button class="btn btn-cyan btn-lg" onclick="window.appRouter.navigate('home')">
            <span>🏠</span> Volver al Inicio
          </button>
          <button class="btn btn-outline" onclick="window.PodiumView.exportResults(window.PodiumView.getReportRoom())">
            <span>📊</span> Exportar Resultados
          </button>
          <button class="btn btn-outline" style="border-color: #10b981; color: #34d399; background: rgba(16, 185, 129, 0.14); font-weight: 800; box-shadow: 0 4px 16px rgba(16, 185, 129, 0.25);" onclick="window.PodiumView.exportExcel(window.PodiumView.getReportRoom())">
            <span>📗</span> Exportar en Excel
          </button>
          <button class="btn btn-outline" onclick="window.PodiumView.shareResults()">
            <span>📤</span> Compartir Victoria
          </button>
        </div>

        <!-- Tabla Completa de Calificaciones 3D -->
        <div class="podium-table-card-3d">
          <div class="podium-table-header-bar">
            <h2 class="podium-table-title" style="color: #ffffff !important; font-size: 1.35rem !important; font-weight: 900 !important; text-shadow: 0 2px 10px rgba(0,0,0,0.9) !important;">
              <span style="font-size: 1.45rem; filter: drop-shadow(0 2px 6px rgba(0,0,0,0.5));">📋</span> <span style="color: #ffffff !important;">Desglose Completo de Calificaciones</span>
            </h2>
            <button class="btn btn-outline" style="padding: 0.55rem 1.15rem; font-size: 0.88rem; border-color: #10b981; color: #34d399; background: rgba(16, 185, 129, 0.18); font-weight: 800; border-radius: 12px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.25);" onclick="window.PodiumView.exportExcel(window.PodiumView.getReportRoom())">
              <span>📗</span> Descargar Excel (.xlsx)
            </button>
          </div>

          <div style="overflow-x: auto;">
            <table class="podium-table-3d">
              <thead>
                <tr>
                  <th style="width: 70px; text-align: center;">#</th>
                  <th>Jugador</th>
                  <th style="text-align: center;">Puntos</th>
                  <th style="text-align: center;">Aciertos</th>
                  <th style="text-align: center;">Racha Máx</th>
                  ${this.isRoomCreator() ? '<th style="text-align: right; color: #38bdf8;">Detalle de Errores</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${sorted.map((p, i) => {
                  const trClass = i === 0 ? 'podium-tr-gold' : i === 1 ? 'podium-tr-silver' : i === 2 ? 'podium-tr-bronze' : '';
                  const badgeClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : 'normal';
                  const badgeContent = i === 0 ? '1' : i === 1 ? '2' : i === 2 ? '3' : (i + 1);
                  return `
                    <tr class="${trClass}">
                      <td style="text-align: center;">
                        <span class="podium-pos-badge-3d ${badgeClass}">${badgeContent}</span>
                      </td>
                      <td style="font-weight: 800; font-size: 1.05rem;">
                        <div style="display: flex; align-items: center; gap: 0.65rem;">
                          <span style="display: inline-flex; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.4));">${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon(p, 36) : p.avatar}</span>
                          <span style="color: #ffffff; text-shadow: 0 2px 6px rgba(0,0,0,0.8);">${p.nickname}</span>
                          ${(() => {
                            const rec = podiumCheatMap[String(p.nickname || '').trim().toLowerCase()];
                            if (!rec || (rec.count <= 0 && !rec.annulled)) return '';
                            return rec.annulled
                              ? `<span style="padding:0.15rem 0.5rem; border-radius:999px; font-size:0.7rem; font-weight:950; background:#dc2626; color:#fff;">🚫 ANULADO (${rec.count})</span>`
                              : `<span style="padding:0.15rem 0.5rem; border-radius:999px; font-size:0.7rem; font-weight:950; background:#d97706; color:#fff;">🚨 ${rec.count} ${rec.count === 1 ? 'trampa' : 'trampas'}</span>`;
                          })()}
                        </div>
                      </td>
                      <td style="text-align: center; font-weight: 900; font-size: 1.15rem; color: #00f5d4; text-shadow: 0 0 12px rgba(0, 245, 212, 0.6);">
                        ${(p.score || 0).toLocaleString()}
                      </td>
                      <td style="text-align: center; font-weight: 800; color: #cbd5e1;">
                        <span style="background: rgba(255,255,255,0.08); padding: 0.3rem 0.75rem; border-radius: 999px; border: 1px solid rgba(255,255,255,0.12);">
                          ${p.correctCount || 0} / ${totalQuestions}
                        </span>
                      </td>
                      <td style="text-align: center; color: #ffb703; font-weight: 900; font-size: 1.05rem; text-shadow: 0 0 10px rgba(255, 183, 3, 0.5);">
                        🔥 ${p.maxStreak || p.streak || 0}
                      </td>
                      ${this.isRoomCreator() ? `<td style="text-align: right;">${this.failuresLink(p, room)}</td>` : ''}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 🚨 Reporte 3D de Trampas en el Podio -->
        ${this.renderPodiumCheatTable(room, sorted, podiumCheatMap)}

      </div>
    `;

    // Si terminó el quiz y aún no tiene cuenta o sesión guardada, pedirle registro/acceso para guardar su progreso
    if (!localStorage.getItem('te_reto_session') || window.appState.currentUser?.isGuest) {
      setTimeout(() => {
        window.appRouter.openAuthModal('register');
      }, 1500);
    }
  },

  launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;

    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#00f5d4', '#f72585', '#7209b7', '#ffb703', '#06d6a0', '#ffffff'];
    const count = window.innerWidth < 768 ? 50 : 120;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        size: 6 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: -2 + Math.random() * 4,
        speedY: 3 + Math.random() * 6,
        rotation: Math.random() * 360,
        rotationSpeed: -5 + Math.random() * 10
      });
    }

    let frames = 0;
    const maxFrames = window.innerWidth < 768 ? 120 : 180;

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });

      frames++;
      if (frames < maxFrames) {
        requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.display = 'none';
      }
    }

    animate();
  },

  exportResults(room) {
    const activeRoom = room || this.getReportRoom();
    if (!activeRoom) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(activeRoom, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `resultados_mentix_${activeRoom.pin || 'partida'}.json`);
    dlAnchor.click();
    alert('📥 ¡Resultados exportados en formato JSON!');
  },

  exportExcel(room) {
    const activeRoom = room || this.getReportRoom();
    if (!activeRoom) {
      alert('⚠️ No se encontraron datos de la partida para exportar.');
      return;
    }

    const playersList = (activeRoom.players && activeRoom.players.length > 0)
      ? activeRoom.players
      : (window.realtimeEngine?.currentRoom?.players || window.GameView?.room?.players || []);

    const questions = activeRoom?.challenge?.questions || window.GameView?.challenge?.questions || [];
    const totalQuestions = questions.length || 1;

    playersList.forEach(p => {
      let c = p.correctCount || 0;
      if (p.answers && Array.isArray(p.answers) && p.answers.length > 0) {
        const inAnswers = p.answers.filter(a => a.isCorrect).length;
        if (inAnswers > c) c = inAnswers;
      }
      p.correctCount = c;
      if ((!p.score || p.score === 0) && p.answers && Array.isArray(p.answers)) {
        p.score = p.answers.reduce((acc, a) => acc + (a.pointsEarned || 0), 0);
      }
    });

    const sorted = [...playersList].sort((a, b) => (b.score || 0) - (a.score || 0));
    const challengeTitle = activeRoom?.challenge?.title || 'Reto MENTIX';
    const cleanTitle = challengeTitle.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_-]/g, '_').replace(/_+/g, '_').slice(0, 35);
    const pinCode = activeRoom?.pin || 'partida';

    // Construir filas de la hoja principal de Calificaciones
    const rowsCalificaciones = sorted.map((p, idx) => {
      const correct = p.correctCount || 0;
      const pct = Math.min(100, Math.max(0, Math.round((correct / totalQuestions) * 100)));
      const nota5 = Number(((correct / totalQuestions) * 4 + 1).toFixed(2));
      const fails = this.getFailures(p, activeRoom);
      const failsSummary = fails.length === 0
        ? 'Sin fallos'
        : fails.map(f => `P${f.num}: ${f.text} [Respondió: ${f.status === 'timeout' ? 'Sin responder' : f.chosen} | Correcta: ${f.correct}]`).join(' ; ');

      return {
        'Posición': idx + 1,
        'Jugador': p.nickname || `Jugador ${idx + 1}`,
        'Puntos': p.score || 0,
        'Aciertos': correct,
        'Total Preguntas': totalQuestions,
        'Porcentaje Acierto (%)': `${pct}%`,
        'Nota (1.0 a 5.0)': nota5,
        'Racha Máxima': p.maxStreak || p.streak || 0,
        'Cantidad de Fallos': fails.length,
        'Detalle de Errores': failsSummary
      };
    });

    // Construir hoja de Detalle por Pregunta
    const optText = (q, v) => (typeof v === 'number' && q.options && q.options[v]) ? q.options[v].text : String(v ?? '');
    const rowsDetallePreguntas = sorted.map((p, idx) => {
      const row = {
        'Posición': idx + 1,
        'Jugador': p.nickname || `Jugador ${idx + 1}`,
        'Puntos Totales': p.score || 0,
        'Aciertos': `${p.correctCount || 0}/${totalQuestions}`
      };

      const answeredByIdx = {};
      (p.answers || []).forEach((a, pos) => {
        let qIdx = -1;
        if (a.questionId !== undefined && a.questionId !== null) {
          qIdx = questions.findIndex(q => q.id === a.questionId);
        }
        if (qIdx < 0 && typeof a.questionIndex === 'number') qIdx = a.questionIndex;
        if (qIdx < 0) qIdx = pos;
        answeredByIdx[qIdx] = a;
      });

      questions.forEach((q, qIdx) => {
        const colName = `P${qIdx + 1}: ${(q.text || 'Pregunta').slice(0, 45)}`;
        const ans = answeredByIdx[qIdx];
        if (!ans) {
          row[colName] = '⏱ Sin responder';
        } else {
          const chosenStr = optText(q, ans.answerIndex);
          row[colName] = `${ans.isCorrect ? '✓' : '✗'} ${chosenStr} (${ans.pointsEarned || 0} pts)`;
        }
      });

      return row;
    });

    // Construir hoja de Resumen del Reto
    const totalCorrect = sorted.reduce((acc, p) => acc + (p.correctCount || 0), 0);
    const accuracyDivisor = sorted.length === 1 ? totalQuestions : (sorted.length * totalQuestions);
    const avgAccuracy = Math.min(100, Math.max(0, Math.round((totalCorrect / (accuracyDivisor || 1)) * 100)));

    const rowsResumen = [
      { 'Campo': 'Título del Reto', 'Valor': challengeTitle },
      { 'Campo': 'Categoría', 'Valor': activeRoom?.challenge?.categoryName || activeRoom?.challenge?.category || 'General' },
      { 'Campo': 'PIN de la Sala', 'Valor': String(pinCode) },
      { 'Campo': 'Fecha de Exportación', 'Valor': new Date().toLocaleString('es-CO') },
      { 'Campo': 'Total de Participantes', 'Valor': sorted.length },
      { 'Campo': 'Total de Preguntas', 'Valor': totalQuestions },
      { 'Campo': 'Promedio de Acierto Global', 'Valor': `${avgAccuracy}%` },
      { 'Campo': 'Puntaje Máximo', 'Valor': sorted[0]?.score || 0 },
      { 'Campo': 'Ganador (1er Lugar)', 'Valor': sorted[0]?.nickname || 'N/A' }
    ];

    if (window.XLSX) {
      const wb = window.XLSX.utils.book_new();

      const wsCalificaciones = window.XLSX.utils.json_to_sheet(rowsCalificaciones.length > 0 ? rowsCalificaciones : [{ 'Mensaje': 'Sin participantes registrados' }]);
      wsCalificaciones['!cols'] = [
        { wch: 10 },
        { wch: 24 },
        { wch: 12 },
        { wch: 10 },
        { wch: 16 },
        { wch: 22 },
        { wch: 16 },
        { wch: 14 },
        { wch: 18 },
        { wch: 65 }
      ];
      window.XLSX.utils.book_append_sheet(wb, wsCalificaciones, 'Calificaciones');

      if (rowsDetallePreguntas.length > 0 && questions.length > 0) {
        const wsDetalle = window.XLSX.utils.json_to_sheet(rowsDetallePreguntas);
        wsDetalle['!cols'] = [
          { wch: 10 },
          { wch: 24 },
          { wch: 15 },
          { wch: 12 },
          ...questions.map(() => ({ wch: 30 }))
        ];
        window.XLSX.utils.book_append_sheet(wb, wsDetalle, 'Detalle por Pregunta');
      }

      const wsResumen = window.XLSX.utils.json_to_sheet(rowsResumen);
      wsResumen['!cols'] = [{ wch: 28 }, { wch: 45 }];
      window.XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen del Reto');

      window.XLSX.writeFile(wb, `Resultados_MENTIX_${cleanTitle}_${pinCode}.xlsx`);
      if (window.soundEngine) window.soundEngine.playCorrect();
    } else {
      // Fallback CSV compatible con Excel (con BOM UTF-8)
      const headers = ['Posición', 'Jugador', 'Puntos', 'Aciertos', 'Total Preguntas', 'Porcentaje Acierto (%)', 'Nota (1.0 a 5.0)', 'Racha Máxima', 'Cantidad de Fallos', 'Detalle de Errores'];
      const csvLines = [
        headers.join(';'),
        ...rowsCalificaciones.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(';'))
      ];
      const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Resultados_MENTIX_${cleanTitle}_${pinCode}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  },

  shareResults() {
    const text = '¡Acabo de competir en 🧠 MENTIX! ¿Tienes lo necesario para superarme?';
    if (navigator.share) {
      navigator.share({
        title: 'MENTIX',
        text: text,
        url: window.location.href
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${text} ${window.location.href}`).then(() => {
        alert('📋 ¡Mensaje de victoria copiado al portapapeles!');
      });
    }
  }
};

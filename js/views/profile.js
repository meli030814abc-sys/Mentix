/**
 * 🔥 TE RETO - Perfil de Usuario, Niveles de XP y Medallas Desbloqueables
 */

window.ProfileView = {
  render() {
    const container = document.getElementById('view-profile');
    if (!container) return;

    const u = window.appState.currentUser;
    const levels = DEFAULT_LEVELS;
    const currentLevel = levels.find(l => l.level === u.level) || levels[0];
    const nextLevel = levels.find(l => l.level === u.level + 1);

    // Progreso de XP
    let progressPercent = 100;
    if (nextLevel) {
      const range = nextLevel.minXp - currentLevel.minXp;
      const current = u.xp - currentLevel.minXp;
      progressPercent = Math.min(100, Math.max(0, Math.round((current / range) * 100)));
    }

    const medals = DEFAULT_MEDALS.map(m => {
      return {
        ...m,
        unlocked: u.medals && u.medals.includes(m.id)
      };
    });

    container.innerHTML = `
      <div style="max-width: 900px; margin: 0 auto; padding: 2rem 1.25rem 5rem;">
        
        <!-- Tarjeta Principal del Perfil -->
        <div class="glass-panel" style="padding: 0; margin-bottom: 1.75rem; border-radius: 26px; border: 1px solid #e0e7ff; background: #ffffff; box-shadow: 0 14px 40px rgba(79,70,229,0.10), 0 2px 10px rgba(15,23,42,0.04); position: relative; overflow: hidden;">
          <div style="height: 118px; width: 100%; background: linear-gradient(120deg, #0b1026 0%, #2e1065 36%, #4f46e5 70%, #06b6d4 100%); position: relative; overflow: hidden;">
            <div style="position: absolute; inset: 0; background-image: radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px); background-size: 18px 18px; opacity: 0.45;"></div>
            <div style="position: absolute; left: 22%; top: -45px; width: 220px; height: 220px; border-radius: 50%; background: radial-gradient(circle, rgba(236,72,153,0.34) 0%, transparent 70%);"></div>
            <div style="position: absolute; right: -30px; bottom: -55px; width: 240px; height: 240px; border-radius: 50%; background: radial-gradient(circle, rgba(56,189,248,0.45) 0%, transparent 68%);"></div>
            <svg width="260" height="118" viewBox="0 0 260 118" fill="none" style="position:absolute; right:0; top:0; opacity:0.22; pointer-events:none;">
              <circle cx="210" cy="24" r="68" stroke="#ffffff" stroke-width="1.2"/>
              <circle cx="210" cy="24" r="102" stroke="#ffffff" stroke-width="1" stroke-dasharray="4 6"/>
            </svg>
            <div style="position: absolute; top: 16px; right: 20px; padding: 0.28rem 0.78rem; border-radius: 999px; background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.28); backdrop-filter: blur(8px); color: #ffffff; font-size: 0.7rem; font-weight: 850; letter-spacing: 0.09em; text-transform: uppercase;">
              ✦ Mentix · Perfil
            </div>
          </div>

          <div style="padding: 0 2rem 2rem; position: relative;">
            <div style="display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1.25rem; margin-top: -64px; margin-bottom: 1.6rem;">
              <div style="display: flex; align-items: flex-end; gap: 1.35rem; flex-wrap: wrap;">
                <div onclick="window.ProfileView.editAvatar()" title="Haz clic para cambiar tu avatar" style="position: relative; width: 132px; height: 132px; flex-shrink: 0; border-radius: 50%; padding: 4px; background: linear-gradient(135deg, #06b6d4, #6366f1, #ec4899); cursor: pointer; box-shadow: 0 14px 32px rgba(79,70,229,0.28); transition: transform 0.2s ease;">
                  <div style="width: 100%; height: 100%; border-radius: 50%; background: #ffffff; border: 4px solid #ffffff; overflow: hidden; display: flex; align-items: center; justify-content: center;">
                    ${window.AvatarEngine ? window.AvatarEngine.renderPlayerIcon(u, 118) : u.avatar}
                  </div>
                  <span style="position: absolute; right: 4px; bottom: 4px; width: 32px; height: 32px; border-radius: 50%; background: #ffffff; border: 2px solid #e0e7ff; box-shadow: 0 4px 12px rgba(15,23,42,0.18); display: flex; align-items: center; justify-content: center;">
                    <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Artist%20palette/3D/artist_palette_3d.png" alt="" width="18" height="18" style="object-fit:contain;" />
                  </span>
                </div>
                <div style="padding-bottom: 0.25rem;">
                  <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 0.6rem; margin-bottom: 0.3rem;">
                    <h1 style="font-size: 1.95rem; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.025em; line-height: 1.1;">${u.name}</h1>
                    <span style="display:inline-flex; align-items:center; gap:0.32rem; padding:0.24rem 0.78rem; border-radius:999px; background:${u.role === 'admin' ? 'linear-gradient(135deg,#fdf2f8,#fce7f3)' : (u.role === 'teacher' ? 'linear-gradient(135deg,#eef2ff,#e0e7ff)' : 'linear-gradient(135deg,#f0f9ff,#e0f2fe)')}; border:1px solid ${u.role === 'admin' ? '#f9a8d4' : (u.role === 'teacher' ? '#a5b4fc' : '#7dd3fc')}; color:${u.role === 'admin' ? '#be185d' : (u.role === 'teacher' ? '#4338ca' : '#0369a1')}; font-size:0.72rem; font-weight:850; letter-spacing:0.04em; text-transform:uppercase;">
                      ${u.role === 'teacher' ? 'Profesor' : u.role === 'admin' ? 'Administrador' : 'Estudiante'}
                    </span>
                  </div>
                  <div style="color: #64748b; font-size: 0.92rem; font-weight: 600; display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                    <span style="color:#4f46e5; font-weight:750;">@${u.username}</span>
                    <span style="color:#cbd5e1;">•</span>
                    <span>${u.institution || 'Comunidad MENTIX'}</span>
                  </div>
                </div>
              </div>

              <div style="display: flex; gap: 0.6rem; flex-wrap: wrap; padding-bottom: 0.25rem;">
                <button type="button" onclick="window.ProfileView.editAvatar()" style="display:inline-flex; align-items:center; gap:0.45rem; padding:0.6rem 1.25rem; border-radius:999px; border:none; background:linear-gradient(135deg,#7c3aed 0%,#4f46e5 100%); color:#ffffff; font-size:0.84rem; font-weight:800; cursor:pointer; box-shadow:0 8px 20px rgba(79,70,229,0.32);">
                  <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Artist%20palette/3D/artist_palette_3d.png" alt="" width="18" height="18" style="object-fit:contain;" />
                  <span>Cambiar Avatar</span>
                </button>
                <button type="button" onclick="window.appRouter.logout(${u.isGuest ? 'true' : ''})" style="display:inline-flex; align-items:center; gap:0.42rem; padding:0.58rem 1.15rem; border-radius:999px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-size:0.84rem; font-weight:750; cursor:pointer; box-shadow:0 2px 6px rgba(15,23,42,0.04);">
                  <span>${u.isGuest ? '✨ Iniciar sesión' : 'Cerrar Sesión'}</span>
                </button>
              </div>
            </div>

            <!-- Barra de Experiencia XP y Nivel -->
            <div style="background: linear-gradient(145deg, #f8fafc 0%, #eef2ff 100%); border-radius: 20px; padding: 1.25rem 1.45rem; border: 1px solid #e0e7ff;">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.85rem;">
                <div style="display: flex; align-items: center; gap: 0.7rem;">
                  <div style="width: 44px; height: 44px; border-radius: 14px; background: #ffffff; border: 1px solid #e0e7ff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(99,102,241,0.12);">
                    <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Crystal%20ball/3D/crystal_ball_3d.png" alt="" width="26" height="26" style="object-fit:contain;" />
                  </div>
                  <div>
                    <div style="font-size: 0.68rem; font-weight: 850; color: #6366f1; text-transform: uppercase; letter-spacing: 0.09em;">Rango Actual</div>
                    <div style="font-weight: 900; font-size: 1.14rem; color: #0f172a; line-height: 1.15;">
                      Nivel ${u.level} — <span style="background:linear-gradient(90deg,#4f46e5,#0ea5e9);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${currentLevel.name}</span>
                    </div>
                  </div>
                </div>
                <div style="padding: 0.36rem 0.92rem; border-radius: 999px; background: linear-gradient(135deg,#fffbeb,#fef3c7); border: 1px solid #fcd34d; font-weight: 850; font-size: 0.86rem; color: #b45309; box-shadow: 0 3px 10px rgba(245,158,11,0.14);">
                  ✦ ${u.xp.toLocaleString()} XP ${nextLevel ? ` / ${nextLevel.minXp.toLocaleString()} XP` : ' · Nivel Máximo'}
                </div>
              </div>

              <div style="position: relative; width: 100%; height: 12px; border-radius: 999px; background: #dbe4f0; overflow: visible;">
                <div style="width: ${progressPercent}%; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #06b6d4 0%, #6366f1 52%, #ec4899 100%); box-shadow: 0 2px 10px rgba(99,102,241,0.35); transition: width 0.4s ease;"></div>
                <span style="position: absolute; top: 50%; left: ${Math.min(98, Math.max(2, progressPercent))}%; transform: translate(-50%, -50%); width: 16px; height: 16px; border-radius: 50%; background: #ffffff; border: 3px solid #ec4899; box-shadow: 0 0 10px rgba(236,72,153,0.55);"></span>
              </div>

              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.4rem; font-size: 0.78rem; color: #64748b; font-weight: 650; margin-top: 0.65rem;">
                <span>Progreso actual: <strong style="color:#0f172a;">${progressPercent}%</strong></span>
                <span>${nextLevel ? `Faltan <strong style="color:#4f46e5;">${(nextLevel.minXp - u.xp).toLocaleString()} XP</strong> para ${nextLevel.name}` : '¡Eres una Leyenda viviente!'}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Métricas Rápidas de Rendimiento -->
        <style>
          .prof-kpi-grid { display: ${u.isGuest ? 'none' : 'grid'}; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; margin-bottom: 1.75rem; width: 100%; }
          .prof-kpi-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 18px; padding: 1.35rem 1rem; text-align: center; box-shadow: 0 4px 16px rgba(15,23,42,0.05); transition: transform 0.2s ease, box-shadow 0.2s ease; display: flex; flex-direction: column; align-items: center; gap: 0.35rem; }
          .prof-kpi-card:hover { transform: translateY(-3px); box-shadow: 0 10px 26px rgba(15,23,42,0.09); }
          .prof-kpi-ico { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; margin-bottom: 0.2rem; }
          .prof-kpi-val { font-size: 1.85rem; font-weight: 900; line-height: 1.08; letter-spacing: -0.02em; }
          .prof-kpi-lbl { font-size: 0.72rem; color: #64748b; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
          .prof-medal-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; width: 100%; }
          .prof-medal-grid .medal-card { border-radius: 18px !important; padding: 1.45rem 1.2rem !important; border: 1px solid #e2e8f0 !important; background: #ffffff !important; box-shadow: 0 4px 14px rgba(15,23,42,0.04) !important; transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease !important; }
          .prof-medal-grid .medal-card:hover { transform: translateY(-3px); box-shadow: 0 10px 24px rgba(99,102,241,0.12) !important; border-color: #c7d2fe !important; }
          .prof-medal-grid .medal-card.unlocked { background: linear-gradient(160deg, #ffffff 0%, #f0fdf4 100%) !important; border-color: #86efac !important; }
          @media (max-width: 760px) { .prof-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        </style>
        <div class="glass-panel" style="display: ${u.isGuest ? 'none' : 'block'}; padding: 1.5rem 2rem; margin-bottom: 1.75rem; border-radius: 22px; border: 1px solid #e2e8f0; box-shadow: 0 6px 24px rgba(15,23,42,0.05);">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:1.15rem; padding-bottom:0.8rem; border-bottom:1px solid #f1f5f9;">
            <h2 style="font-size: 1.2rem; font-weight: 900; margin: 0; color: #0f172a; display:flex; align-items:center; gap:0.55rem;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bar%20chart/3D/bar_chart_3d.png" alt="" width="24" height="24" style="object-fit:contain;" />
              <span>Resumen de Rendimiento</span>
            </h2>
            <span style="font-size:0.78rem; font-weight:700; color:#64748b;">Estadísticas globales</span>
          </div>
          <div class="prof-kpi-grid" style="margin-bottom:0;">
          <div class="prof-kpi-card" style="border-top: 3px solid #6366f1;">
            <div class="prof-kpi-ico" style="background:#eef2ff;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Video%20game/3D/video_game_3d.png" alt="" width="30" height="30" style="object-fit:contain;" />
            </div>
            <div class="prof-kpi-val" style="color: #0f172a;">${u.challengesPlayed || 0}</div>
            <div class="prof-kpi-lbl">Retos Jugados</div>
          </div>

          <div class="prof-kpi-card" style="border-top: 3px solid #f59e0b;">
            <div class="prof-kpi-ico" style="background:#fffbeb;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Trophy/3D/trophy_3d.png" alt="" width="30" height="30" style="object-fit:contain;" />
            </div>
            <div class="prof-kpi-val" style="color: #d97706;">${u.victories || 0}</div>
            <div class="prof-kpi-lbl">Victorias (1º)</div>
          </div>

          <div class="prof-kpi-card" style="border-top: 3px solid #0ea5e9;">
            <div class="prof-kpi-ico" style="background:#f0f9ff;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Pencil/3D/pencil_3d.png" alt="" width="30" height="30" style="object-fit:contain;" />
            </div>
            <div class="prof-kpi-val" style="color: #0284c7;">${u.challengesCreated || 0}</div>
            <div class="prof-kpi-lbl">Retos Creados</div>
          </div>

          <div class="prof-kpi-card" style="border-top: 3px solid #ec4899;">
            <div class="prof-kpi-ico" style="background:#fdf2f8;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Military%20medal/3D/military_medal_3d.png" alt="" width="30" height="30" style="object-fit:contain;" />
            </div>
            <div class="prof-kpi-val" style="color: #db2777;">${(u.medals || []).length} / ${DEFAULT_MEDALS.length}</div>
            <div class="prof-kpi-lbl">Medallas</div>
          </div>
          </div>
        </div>

        <!-- Vitrina de Medallas y Logros -->
        <div class="glass-panel" style="padding: 1.85rem 2rem; margin-bottom: 2rem; border-radius: 22px; border: 1px solid #e2e8f0; box-shadow: 0 6px 24px rgba(15,23,42,0.05); ${u.isGuest ? 'display: none;' : ''}">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.35rem; padding-bottom:0.9rem; border-bottom:1px solid #f1f5f9;">
            <h2 style="font-size: 1.32rem; font-weight: 900; margin: 0; display: flex; align-items: center; gap: 0.6rem; color: #0f172a;">
              <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Military%20medal/3D/military_medal_3d.png" alt="" width="28" height="28" style="object-fit:contain;" />
              <span>Vitrina de Medallas y Logros</span>
            </h2>
            <span style="padding:0.28rem 0.78rem; border-radius:999px; background:#f1f5f9; border:1px solid #e2e8f0; font-size:0.78rem; font-weight:800; color:#475569;">${(u.medals || []).length} de ${DEFAULT_MEDALS.length} desbloqueadas</span>
          </div>

          ${(() => {
            const medPerPage = 6;
            const medTotalPages = Math.max(1, Math.ceil(medals.length / medPerPage));
            const medCurPage = Math.min(medTotalPages, Math.max(1, Number(this._medalsPage || 1)));
            this._medalsPage = medCurPage;
            const pagedMedals = medals.slice((medCurPage - 1) * medPerPage, medCurPage * medPerPage);
            const medPaginationHtml = medTotalPages <= 1 ? '' : `
              <div style="display:flex;flex-direction:column;align-items:center;gap:0.75rem;margin-top:1.5rem;padding-top:1.15rem;border-top:1px solid #f1f5f9;width:100%;box-sizing:border-box;">
                <svg width="168" height="44" viewBox="0 0 180 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Mentix" style="display:block;overflow:visible;">
                  <defs>
                    <linearGradient id="mxGradMM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e40af"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
                    <linearGradient id="mxGradEM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#e11d48"/></linearGradient>
                    <linearGradient id="mxGradNM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0d9488"/></linearGradient>
                    <linearGradient id="mxGradTM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
                    <linearGradient id="mxGradIM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient>
                    <linearGradient id="mxGradXM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
                  </defs>
                  <g transform="translate(8,2) rotate(-14)">
                    <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#1e3a8a"/>
                    <path d="M6 9.5V13.5C6 13.5 8.8 15.5 12 15.5C15.2 15.5 18 13.5 18 13.5V9.5L12 12.5L6 9.5Z" fill="#1e40af"/>
                    <line x1="20" y1="8" x2="20" y2="15" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
                    <circle cx="20" cy="15.8" r="1.6" fill="#f59e0b"/>
                  </g>
                  <text x="16" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="34" font-weight="900" fill="url(#mxGradMM)">M</text>
                  <text x="48" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradEM)">e</text>
                  <text x="70" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradNM)">n</text>
                  <text x="93" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradTM)">t</text>
                  <text x="110" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradIM)">i</text>
                  <text x="123" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradXM)">x</text>
                  <g transform="translate(107,0)">
                    <circle cx="8" cy="7" r="5" fill="#fbbf24"/>
                    <rect x="6" y="11" width="4" height="3" rx="1" fill="#1e3a8a"/>
                    <line x1="8" y1="-1" x2="8" y2="1" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="1" y1="7" x2="2.5" y2="7" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="13.5" y1="7" x2="15" y2="7" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                  </g>
                </svg>
                <div style="display:flex;align-items:center;justify-content:center;gap:0.45rem;flex-wrap:wrap;">
                  <button type="button" ${medCurPage <= 1 ? 'disabled' : ''} onclick="window.ProfileView._medalsPage=${medCurPage - 1};window.ProfileView.render();" style="padding:0.44rem 0.9rem;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:${medCurPage <= 1 ? '#94a3b8' : '#0f172a'};font-size:0.82rem;font-weight:750;cursor:${medCurPage <= 1 ? 'not-allowed' : 'pointer'};white-space:nowrap;">‹ Anterior</button>
                  ${Array.from({ length: medTotalPages }, (_, i) => i + 1).map(p => {
                    const active = p === medCurPage;
                    return `<button type="button" onclick="window.ProfileView._medalsPage=${p};window.ProfileView.render();" style="min-width:36px;height:36px;padding:0 0.5rem;border-radius:10px;border:1px solid ${active ? '#0f172a' : '#cbd5e1'};background:${active ? '#0f172a' : '#ffffff'};color:${active ? '#ffffff' : '#0f172a'};font-size:0.84rem;font-weight:800;cursor:pointer;">${p}</button>`;
                  }).join('')}
                  <button type="button" ${medCurPage >= medTotalPages ? 'disabled' : ''} onclick="window.ProfileView._medalsPage=${medCurPage + 1};window.ProfileView.render();" style="padding:0.44rem 0.9rem;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:${medCurPage >= medTotalPages ? '#94a3b8' : '#0f172a'};font-size:0.82rem;font-weight:750;cursor:${medCurPage >= medTotalPages ? 'not-allowed' : 'pointer'};white-space:nowrap;">Siguiente ›</button>
                </div>
                <div style="font-size:0.74rem;color:#64748b;font-weight:600;">Página ${medCurPage} de ${medTotalPages} · ${medals.length} logros</div>
              </div>`;
            const medal3dMap = {
              streak_10: 'Fire/3D/fire_3d.png',
              speed_demon: 'High%20voltage/3D/high_voltage_3d.png',
              mastermind: 'Brain/3D/brain_3d.png',
              champion: 'Trophy/3D/trophy_3d.png',
              flawless: 'Bullseye/3D/bullseye_3d.png',
              creator: 'Rocket/3D/rocket_3d.png',
              host_5: 'Busts%20in%20silhouette/3D/busts_in_silhouette_3d.png',
              first_blood: 'Glowing%20star/3D/glowing_star_3d.png',
              scholar_5: 'Books/3D/books_3d.png',
              scholar_15: 'Graduation%20cap/3D/graduation_cap_3d.png',
              night_owl: 'Owl/3D/owl_3d.png',
              early_bird: 'Sunrise/3D/sunrise_3d.png',
              comeback_king: 'Chart%20increasing/3D/chart_increasing_3d.png',
              data_guardian: 'Shield/3D/shield_3d.png',
              team_player: 'Handshake/3D/handshake_3d.png',
              perfectionist_3: 'Gem%20stone/3D/gem_stone_3d.png',
              xp_hunter: 'Sparkles/3D/sparkles_3d.png',
              mentix_legend: 'Crown/3D/crown_3d.png',
              streak_20: 'Comet/3D/comet_3d.png',
              lightning_reflex: 'Stopwatch/3D/stopwatch_3d.png',
              strategist: 'Chess%20pawn/3D/chess_pawn_3d.png',
              weekend_warrior: 'Spiral%20calendar/3D/spiral_calendar_3d.png',
              streak_7_days: 'Tear-off%20calendar/3D/tear-off_calendar_3d.png',
              streak_30_days: 'Sports%20medal/3D/sports_medal_3d.png',
              polymath: 'Compass/3D/compass_3d.png',
              ai_pioneer: 'Robot/3D/robot_3d.png',
              code_architect: 'Laptop/3D/laptop_3d.png',
              science_explorer: 'Microscope/3D/microscope_3d.png',
              history_keeper: 'Classical%20building/3D/classical_building_3d.png',
              polyglot: 'Globe%20showing%20americas/3D/globe_showing_americas_3d.png',
              math_wizard: 'Triangular%20ruler/3D/triangular_ruler_3d.png',
              creator_pro: 'Writing%20hand/3D/writing_hand_3d.png',
              mentor_badge: 'Light%20bulb/3D/light_bulb_3d.png',
              certificate_collector: 'Scroll/3D/scroll_3d.png',
              xp_titan: 'High%20voltage/3D/high_voltage_3d.png',
              hall_of_fame: '1st%20place%20medal/3D/1st_place_medal_3d.png'
            };
            const fluentBase = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/';
            return `
              <div class="prof-medal-grid">
                ${pagedMedals.map(m => {
                  const p3d = medal3dMap[m.id];
                  const icoHtml = p3d
                    ? `<img src="${fluentBase}${p3d}" alt="" width="38" height="38" style="object-fit:contain;${m.unlocked ? '' : 'filter:grayscale(0.85) opacity(0.72);'}" />`
                    : m.icon;
                  return `
                  <div class="medal-card ${m.unlocked ? 'unlocked' : 'locked'}">
                    <div class="medal-icon-wrapper" style="width:62px; height:62px; border-radius:18px; display:flex; align-items:center; justify-content:center; margin:0 auto 0.65rem; background:${m.unlocked ? '#dcfce7' : '#f1f5f9'}; border:1.5px solid ${m.unlocked ? '#86efac' : '#e2e8f0'};">
                      ${icoHtml}
                    </div>
                    <div style="font-weight: 850; font-size: 1rem; color: #0f172a;">${m.title}</div>
                    <p style="font-size: 0.82rem; color: #64748b; margin: 0.25rem 0 0.5rem; line-height: 1.4;">${m.desc}</p>
                    <span class="badge-tag" style="display:inline-flex; align-items:center; gap:0.28rem; padding:0.22rem 0.7rem; border-radius:999px; background: ${m.unlocked ? '#dcfce7' : '#f8fafc'}; border:1px solid ${m.unlocked ? '#86efac' : '#e2e8f0'}; color: ${m.unlocked ? '#15803d' : '#64748b'}; font-size: 0.72rem; font-weight: 800;">
                      ${m.unlocked ? '✓ Desbloqueada' : '🔒 Bloqueada'}
                    </span>
                  </div>
                `;
                }).join('')}
              </div>
              ${medPaginationHtml}
            `;
          })()}
        </div>

        <!-- Sección: Mis Cuestionarios Creados -->
        <div class="glass-panel" style="padding: 1.85rem 2rem; margin-bottom: 2rem; border-radius: 22px; border: 1px solid #e2e8f0; box-shadow: 0 6px 24px rgba(15,23,42,0.05); ${u.isGuest ? 'display: none;' : ''}">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.35rem; padding-bottom: 0.9rem; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; gap: 0.75rem;">
            <div>
              <h2 style="font-size: 1.32rem; font-weight: 900; display: flex; align-items: center; gap: 0.6rem; margin: 0; color: #0f172a;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Books/3D/books_3d.png" alt="" width="28" height="28" style="object-fit:contain;" />
                <span>Mis Cuestionarios Creados</span>
              </h2>
              <p style="font-size: 0.84rem; color: #64748b; margin: 0.25rem 0 0;">
                Retos y lecciones que has publicado en la plataforma. Solo tú como autor puedes eliminarlos o modificarlos.
              </p>
            </div>
            <button class="btn btn-cyan" onclick="window.appRouter.navigate('creator')" style="border-radius: 999px; font-weight: 800;">
              <span>➕</span> Crear Nuevo Reto
            </button>
          </div>

          ${(() => {
            const curId = String(u.id || '').trim();
            const curEmail = String(u.email || '').trim().toLowerCase();
            const curName = String(u.name || u.username || '').trim().toLowerCase();
            if (!this._supaCreatedSynced && window.supabaseService?.client && curName) {
              this._supaCreatedSynced = true;
              window.supabaseService.client
                .from('challenges')
                .select('id,title,category_name,author,banner,time_per_question,plays,questions,project_type')
                .then(({ data }) => {
                  if (!Array.isArray(data)) return;
                  const liveIds = new Set(data.map(r => String(r.id)));
                  // Purgar de appState.challenges los retos viejos ya borrados de Supabase
                  if (Array.isArray(window.appState?.challenges)) {
                    window.appState.challenges = window.appState.challenges.filter(c => {
                      if (!c || !c.id) return false;
                      const cid = String(c.id);
                      if (cid.startsWith('reto_')) return liveIds.has(cid);
                      return true;
                    });
                    if (typeof saveGlobalState === 'function') saveGlobalState(window.appState);
                  }
                  this._supaLiveChallengeIds = liveIds;
                  this.render();
                }).catch(() => {});
            }
            const liveSet = this._supaLiveChallengeIds || null;
            const myChallenges = (window.appState.challenges || []).filter(c => {
              if (!c || !c.id) return false;
              const cid = String(c.id);
              if (cid.startsWith('proj_') || cid.startsWith('slides_') || cid.startsWith('mentix_')) return false;
              if (liveSet && cid.startsWith('reto_') && !liveSet.has(cid)) return false;
              const cEmail = String(c.authorEmail || c.author_email || c.ownerEmail || '').trim().toLowerCase();
              const cId = String(c.authorId || c.author_id || c.createdById || '').trim();
              const cAuthor = String(c.author || c.createdBy || '').trim().toLowerCase();
              if (cEmail && curEmail) return cEmail === curEmail;
              if (cAuthor && curName && cAuthor !== curName) return false;
              if (cId && curId) return cId === curId;
              return Boolean(cAuthor && curName && cAuthor === curName);
            });

            if (myChallenges.length === 0) {
              return `
                <div style="text-align: center; padding: 2.5rem 1.25rem; background: #f8fafc; border-radius: 16px; border: 1.5px dashed #cbd5e1;">
                  <div style="margin-bottom: 0.6rem;">
                    <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bullseye/3D/bullseye_3d.png" alt="" width="44" height="44" style="object-fit:contain;" />
                  </div>
                  <h3 style="font-size: 1.12rem; font-weight: 850; color: #0f172a; margin: 0 0 0.3rem;">Aún no has creado cuestionarios</h3>
                  <p style="color: #64748b; font-size: 0.86rem; margin: 0 auto 1.25rem; max-width: 420px;">Crea retos educativos o de entretenimiento para compartirlos con tus alumnos o amigos.</p>
                  <button class="btn btn-primary" onclick="window.appRouter.navigate('creator')" style="border-radius: 999px; font-weight: 800;">
                    🚀 ¡Crear mi primer reto ahora!
                  </button>
                </div>
              `;
            }

            const perPage = 4;
            const totalPages = Math.max(1, Math.ceil(myChallenges.length / perPage));
            const curPage = Math.min(totalPages, Math.max(1, Number(this._createdPage || 1)));
            this._createdPage = curPage;
            const pageItems = myChallenges.slice((curPage - 1) * perPage, curPage * perPage);
            const paginationHtml = totalPages <= 1 ? '' : `
              <div style="display:flex;flex-direction:column;align-items:center;gap:0.75rem;margin-top:1.5rem;padding-top:1.15rem;border-top:1px solid #f1f5f9;width:100%;box-sizing:border-box;">
                <div style="display:flex;align-items:center;justify-content:center;gap:0.35rem;background:transparent;">
                  <svg width="168" height="44" viewBox="0 0 180 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Mentix" style="display:block;overflow:visible;">
                    <defs>
                      <linearGradient id="mxGradM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e40af"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
                      <linearGradient id="mxGradE" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#e11d48"/></linearGradient>
                      <linearGradient id="mxGradN" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0d9488"/></linearGradient>
                      <linearGradient id="mxGradT" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
                      <linearGradient id="mxGradI" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient>
                      <linearGradient id="mxGradX" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
                    </defs>
                    <g transform="translate(8,2) rotate(-14)">
                      <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#1e3a8a"/>
                      <path d="M6 9.5V13.5C6 13.5 8.8 15.5 12 15.5C15.2 15.5 18 13.5 18 13.5V9.5L12 12.5L6 9.5Z" fill="#1e40af"/>
                      <line x1="20" y1="8" x2="20" y2="15" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
                      <circle cx="20" cy="15.8" r="1.6" fill="#f59e0b"/>
                    </g>
                    <text x="16" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="34" font-weight="900" fill="url(#mxGradM)">M</text>
                    <text x="48" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradE)">e</text>
                    <text x="70" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradN)">n</text>
                    <text x="93" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradT)">t</text>
                    <text x="110" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradI)">i</text>
                    <text x="123" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradX)">x</text>
                    <g transform="translate(107,0)">
                      <circle cx="8" cy="7" r="5" fill="#fbbf24"/>
                      <rect x="6" y="11" width="4" height="3" rx="1" fill="#1e3a8a"/>
                      <line x1="8" y1="-1" x2="8" y2="1" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                      <line x1="1" y1="7" x2="2.5" y2="7" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                      <line x1="13.5" y1="7" x2="15" y2="7" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                    </g>
                  </svg>
                </div>
                <div style="display:flex;align-items:center;justify-content:center;gap:0.45rem;flex-wrap:wrap;">
                  <button type="button" ${curPage <= 1 ? 'disabled' : ''} onclick="window.ProfileView._createdPage=${curPage - 1};window.ProfileView.render();" style="padding:0.44rem 0.9rem;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:${curPage <= 1 ? '#94a3b8' : '#0f172a'};font-size:0.82rem;font-weight:750;cursor:${curPage <= 1 ? 'not-allowed' : 'pointer'};white-space:nowrap;">‹ Anterior</button>
                  ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => {
                    const active = p === curPage;
                    return `<button type="button" onclick="window.ProfileView._createdPage=${p};window.ProfileView.render();" style="min-width:36px;height:36px;padding:0 0.5rem;border-radius:10px;border:1px solid ${active ? '#0f172a' : '#cbd5e1'};background:${active ? '#0f172a' : '#ffffff'};color:${active ? '#ffffff' : '#0f172a'};font-size:0.84rem;font-weight:800;cursor:pointer;">${p}</button>`;
                  }).join('')}
                  <button type="button" ${curPage >= totalPages ? 'disabled' : ''} onclick="window.ProfileView._createdPage=${curPage + 1};window.ProfileView.render();" style="padding:0.44rem 0.9rem;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:${curPage >= totalPages ? '#94a3b8' : '#0f172a'};font-size:0.82rem;font-weight:750;cursor:${curPage >= totalPages ? 'not-allowed' : 'pointer'};white-space:nowrap;">Siguiente ›</button>
                </div>
                <div style="font-size:0.74rem;color:#64748b;font-weight:600;">Página ${curPage} de ${totalPages} · ${myChallenges.length} cuestionarios</div>
              </div>`;

            return `
              <div style="display: flex; flex-direction: column; gap: 0.85rem;">
                ${pageItems.map(c => `
                  <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 1rem 1.25rem; box-shadow: 0 2px 8px rgba(15,23,42,0.03);">
                    <div style="display: flex; align-items: center; gap: 1rem; min-width: 200px;">
                      <div style="width: 54px; height: 54px; border-radius: 12px; background: url('${c.banner || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600'}') center/cover; flex-shrink: 0; border: 1px solid #cbd5e1;"></div>
                      <div>
                        <h4 style="font-size: 1.02rem; font-weight: 850; color: #0f172a; margin: 0 0 0.3rem 0;">${c.title}</h4>
                        <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 0.45rem; font-size: 0.76rem; color: #475569;">
                          <span style="padding:0.14rem 0.55rem; border-radius:999px; background:#e0f2fe; color:#0369a1; font-weight:800;">${c.categoryName || 'General'}</span>
                          <span style="padding:0.14rem 0.55rem; border-radius:999px; background:#ffffff; border:1px solid #e2e8f0; font-weight:700;">${c.questions ? c.questions.length : 0} preg.</span>
                          <span style="padding:0.14rem 0.55rem; border-radius:999px; background:#ffffff; border:1px solid #e2e8f0; font-weight:700;">⏱ ${(c.timePerQuestion || 20) + 's'}</span>
                          <span style="padding:0.14rem 0.55rem; border-radius:999px; background:#ffffff; border:1px solid #e2e8f0; font-weight:700;">${c.plays || 0} partidas</span>
                        </div>
                      </div>
                    </div>

                    <div style="display: flex; gap: 0.45rem; align-items: center; flex-wrap: wrap;">
                      <button type="button" style="padding: 0.42rem 0.85rem; font-size: 0.78rem; font-weight: 750; border-radius: 999px; border: 1px solid #c7d2fe; background: #eef2ff; color: #4338ca; cursor: pointer; box-shadow: none;" title="Configurar detalles, aleatorización y escudo antitrampa" onclick="window.TeacherView ? window.TeacherView.openExamDetailsModal('${c.id}') : (window.ExamDetailsView && window.ExamDetailsView.open('${c.id}'))">
                        🛡️ Antitrampa
                      </button>
                      <button type="button" style="padding: 0.42rem 0.85rem; font-size: 0.78rem; font-weight: 750; border-radius: 999px; border: 1px solid #cbd5e1; background: #ffffff; color: #1e293b; cursor: pointer; box-shadow: none;" onclick="window.appRouter.startSinglePlayer('${c.id}')">
                        ▶ Jugar solo
                      </button>
                      <button type="button" title="Presentar examen en vivo" style="padding: 0.42rem 0.95rem; font-size: 0.78rem; font-weight: 800; border-radius: 999px; border: none; background: linear-gradient(135deg, #6366f1, #4f46e5); color: #ffffff; cursor: pointer; box-shadow: 0 3px 10px rgba(79,70,229,0.22);" onclick="window.appRouter.openPresentExamModal('${c.id}')">
                        📝 Presentar examen
                      </button>
                      <button type="button" style="padding: 0.42rem 0.85rem; font-size: 0.78rem; font-weight: 750; border-radius: 999px; border: 1px solid #cbd5e1; background: #ffffff; color: #334155; cursor: pointer; box-shadow: none;" onclick="window.appRouter.navigate('creator', { editId: '${c.id}' })">
                        ✏️ Editar
                      </button>
                      <button type="button" style="padding: 0.42rem 0.85rem; font-size: 0.78rem; font-weight: 750; border-radius: 999px; border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; cursor: pointer; box-shadow: none;" onclick="window.appRouter.deleteChallenge('${c.id}')">
                        🗑 Borrar
                      </button>
                    </div>
                  </div>
                `).join('')}
              </div>
              ${paginationHtml}
            `;
          })()}
        </div>

        <!-- Sección: Mis Cuestionarios en Juego (En Proceso, Completados e Iniciados) -->
        <div class="glass-panel" style="padding: 1.85rem 2rem; margin-bottom: 2rem; border-radius: 22px; border: 1px solid #e2e8f0; box-shadow: 0 6px 24px rgba(15,23,42,0.05); ${u.isGuest ? 'display: none;' : ''}">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.35rem; padding-bottom: 0.9rem; border-bottom: 1px solid #f1f5f9; flex-wrap: wrap; gap: 0.75rem;">
            <div>
              <h2 style="font-size: 1.32rem; font-weight: 900; display: flex; align-items: center; gap: 0.6rem; margin: 0; color: #0f172a;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Bullseye/3D/bullseye_3d.png" alt="" width="28" height="28" style="object-fit:contain;" />
                <span>Mis Retos y Evaluaciones en Juego</span>
              </h2>
              <p style="font-size: 0.84rem; color: #64748b; margin: 0.25rem 0 0;">
                Cuestionarios en proceso, retos completados y evaluaciones que has iniciado pero no has completado.
              </p>
            </div>

            <!-- Filtros / Pestañas de Estado -->
            ${(() => {
              const allAttempts = this.getQuizAttempts();
              const currentFilter = this.activeQuizFilter || 'all';
              const counts = {
                all: allAttempts.length,
                in_progress: allAttempts.filter(a => a.status === 'in_progress').length,
                initiated: allAttempts.filter(a => a.status === 'initiated').length,
                completed: allAttempts.filter(a => a.status === 'completed').length
              };

              return `
                <div style="display: flex; gap: 0.4rem; background: rgba(0,0,0,0.4); padding: 0.3rem 0.4rem; border-radius: 12px; border: 1px solid var(--border-color); flex-wrap: wrap;">
                  <button class="btn btn-sm ${currentFilter === 'all' ? 'btn-cyan' : 'btn-outline'}" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px;"
                          onclick="window.ProfileView.setQuizFilter('all')">
                    📋 Todos (${counts.all})
                  </button>
                  <button class="btn btn-sm ${currentFilter === 'in_progress' ? 'btn-cyan' : 'btn-outline'}" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px;"
                          onclick="window.ProfileView.setQuizFilter('in_progress')">
                    ⏳ En Proceso (${counts.in_progress})
                  </button>
                  <button class="btn btn-sm ${currentFilter === 'initiated' ? 'btn-cyan' : 'btn-outline'}" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px;"
                          onclick="window.ProfileView.setQuizFilter('initiated')">
                    ⚡ Iniciados (${counts.initiated})
                  </button>
                  <button class="btn btn-sm ${currentFilter === 'completed' ? 'btn-cyan' : 'btn-outline'}" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px;"
                          onclick="window.ProfileView.setQuizFilter('completed')">
                    ✅ Completados (${counts.completed})
                  </button>
                </div>
              `;
            })()}
          </div>

          ${(() => {
            const allAttempts = this.getQuizAttempts();
            const currentFilter = this.activeQuizFilter || 'all';
            const filteredAttempts = allAttempts.filter(item => {
              if (currentFilter === 'all') return true;
              return item.status === currentFilter;
            });

            if (filteredAttempts.length === 0) {
              return `
                <div style="text-align: center; padding: 2.5rem 1rem; background: rgba(255,255,255,0.02); border-radius: var(--border-radius-md); border: 1px dashed var(--border-color);">
                  <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🎮</div>
                  <h3 style="font-size: 1.15rem; margin-bottom: 0.25rem;">No hay cuestionarios en esta sección</h3>
                  <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 1.25rem;">Explora los cuestionarios disponibles o únete a una sala para comenzar a jugar.</p>
                  <button class="btn btn-primary" onclick="window.appRouter.navigate('home')">
                    🚀 Explorar Retos
                  </button>
                </div>
              `;
            }

            const attPerPage = 4;
            const attTotalPages = Math.max(1, Math.ceil(filteredAttempts.length / attPerPage));
            const attCurPage = Math.min(attTotalPages, Math.max(1, Number(this._attemptsPage || 1)));
            this._attemptsPage = attCurPage;
            const pagedAttempts = filteredAttempts.slice((attCurPage - 1) * attPerPage, attCurPage * attPerPage);
            const attPaginationHtml = attTotalPages <= 1 ? '' : `
              <div style="display:flex;flex-direction:column;align-items:center;gap:0.75rem;margin-top:1.5rem;padding-top:1.15rem;border-top:1px solid #f1f5f9;width:100%;box-sizing:border-box;">
                <svg width="168" height="44" viewBox="0 0 180 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Mentix" style="display:block;overflow:visible;">
                  <defs>
                    <linearGradient id="mxGradM2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e40af"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
                    <linearGradient id="mxGradE2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#e11d48"/></linearGradient>
                    <linearGradient id="mxGradN2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0d9488"/></linearGradient>
                    <linearGradient id="mxGradT2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
                    <linearGradient id="mxGradI2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#6d28d9"/></linearGradient>
                    <linearGradient id="mxGradX2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
                  </defs>
                  <g transform="translate(8,2) rotate(-14)">
                    <path d="M12 2L2 7L12 12L22 7L12 2Z" fill="#1e3a8a"/>
                    <path d="M6 9.5V13.5C6 13.5 8.8 15.5 12 15.5C15.2 15.5 18 13.5 18 13.5V9.5L12 12.5L6 9.5Z" fill="#1e40af"/>
                    <line x1="20" y1="8" x2="20" y2="15" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
                    <circle cx="20" cy="15.8" r="1.6" fill="#f59e0b"/>
                  </g>
                  <text x="16" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="34" font-weight="900" fill="url(#mxGradM2)">M</text>
                  <text x="48" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradE2)">e</text>
                  <text x="70" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradN2)">n</text>
                  <text x="93" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradT2)">t</text>
                  <text x="110" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradI2)">i</text>
                  <text x="123" y="40" font-family="'Inter','Segoe UI',system-ui,sans-serif" font-size="32" font-weight="900" fill="url(#mxGradX2)">x</text>
                  <g transform="translate(107,0)">
                    <circle cx="8" cy="7" r="5" fill="#fbbf24"/>
                    <rect x="6" y="11" width="4" height="3" rx="1" fill="#1e3a8a"/>
                    <line x1="8" y1="-1" x2="8" y2="1" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="1" y1="7" x2="2.5" y2="7" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                    <line x1="13.5" y1="7" x2="15" y2="7" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>
                  </g>
                </svg>
                <div style="display:flex;align-items:center;justify-content:center;gap:0.45rem;flex-wrap:wrap;">
                  <button type="button" ${attCurPage <= 1 ? 'disabled' : ''} onclick="window.ProfileView._attemptsPage=${attCurPage - 1};window.ProfileView.render();" style="padding:0.44rem 0.9rem;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:${attCurPage <= 1 ? '#94a3b8' : '#0f172a'};font-size:0.82rem;font-weight:750;cursor:${attCurPage <= 1 ? 'not-allowed' : 'pointer'};white-space:nowrap;">‹ Anterior</button>
                  ${Array.from({ length: attTotalPages }, (_, i) => i + 1).map(p => {
                    const active = p === attCurPage;
                    return `<button type="button" onclick="window.ProfileView._attemptsPage=${p};window.ProfileView.render();" style="min-width:36px;height:36px;padding:0 0.5rem;border-radius:10px;border:1px solid ${active ? '#0f172a' : '#cbd5e1'};background:${active ? '#0f172a' : '#ffffff'};color:${active ? '#ffffff' : '#0f172a'};font-size:0.84rem;font-weight:800;cursor:pointer;">${p}</button>`;
                  }).join('')}
                  <button type="button" ${attCurPage >= attTotalPages ? 'disabled' : ''} onclick="window.ProfileView._attemptsPage=${attCurPage + 1};window.ProfileView.render();" style="padding:0.44rem 0.9rem;border-radius:10px;border:1px solid #cbd5e1;background:#ffffff;color:${attCurPage >= attTotalPages ? '#94a3b8' : '#0f172a'};font-size:0.82rem;font-weight:750;cursor:${attCurPage >= attTotalPages ? 'not-allowed' : 'pointer'};white-space:nowrap;">Siguiente ›</button>
                </div>
                <div style="font-size:0.74rem;color:#64748b;font-weight:600;">Página ${attCurPage} de ${attTotalPages} · ${filteredAttempts.length} evaluaciones</div>
              </div>`;

            return `
              <div style="display: flex; flex-direction: column; gap: 0.85rem;">
                ${pagedAttempts.map(item => {
                  const totalQ = item.totalQuestions || 5;
                  const answeredQ = item.answeredQuestions || (item.status === 'completed' ? totalQ : 1);
                  const progressPct = Math.min(100, Math.max(10, Math.round((answeredQ / totalQ) * 100)));

                  let statusBadge = '';
                  let progressGradient = '';
                  if (item.status === 'completed') {
                    statusBadge = `<span class="badge-tag" style="background: rgba(6,214,160,0.18); color: #06d6a0; border: 1px solid rgba(6,214,160,0.4); font-size: 0.72rem; font-weight: 800; padding: 0.15rem 0.5rem; border-radius: 6px;">✓ Completado</span>`;
                    progressGradient = 'linear-gradient(90deg, #06d6a0, #00f5d4)';
                  } else if (item.status === 'in_progress') {
                    statusBadge = `<span class="badge-tag" style="background: rgba(0,245,212,0.18); color: var(--neon-cyan); border: 1px solid var(--neon-cyan); font-size: 0.72rem; font-weight: 800; padding: 0.15rem 0.5rem; border-radius: 6px;">⏳ En Proceso</span>`;
                    progressGradient = 'linear-gradient(90deg, #00f5d4, #00b4d8)';
                  } else {
                    statusBadge = `<span class="badge-tag" style="background: rgba(255,183,3,0.18); color: var(--neon-gold); border: 1px solid var(--neon-gold); font-size: 0.72rem; font-weight: 800; padding: 0.15rem 0.5rem; border-radius: 6px;">⚡ Iniciado sin terminar</span>`;
                    progressGradient = 'linear-gradient(90deg, #ffb703, #fb8500)';
                  }

                  return `
                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; background: rgba(0,0,0,0.3); border: 1px solid var(--border-color); border-radius: var(--border-radius-md); padding: 1rem 1.25rem;">
                      <div style="display: flex; align-items: center; gap: 1rem; min-width: 220px; flex: 1 1 300px;">
                        <div style="width: 52px; height: 52px; border-radius: 10px; background: url('${item.banner || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600'}') center/cover; flex-shrink: 0; border: 1px solid rgba(255,255,255,0.15);"></div>
                        <div style="flex: 1;">
                          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.25rem;">
                            <h4 style="font-size: 1.05rem; margin: 0;">${item.title}</h4>
                            ${statusBadge}
                          </div>
                          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: var(--text-secondary); flex-wrap: wrap;">
                            <span style="color: var(--neon-cyan); font-weight: 700;">${item.categoryName || 'General'}</span>
                            <span>•</span>
                            <span>${item.status === 'completed' ? `Completado: ${totalQ}/${totalQ} preguntas` : `Progreso: ${answeredQ}/${totalQ} preguntas (${progressPct}%)`}</span>
                            <span>•</span>
                            <span>🏆 ${(item.score || 0).toLocaleString()} pts</span>
                            <span>•</span>
                            <span>⏱️ ${item.dateFormatted || 'Reciente'}</span>
                          </div>
                          <!-- Mini Barra de Progreso -->
                          <div style="width: 100%; max-width: 260px; height: 4px; background: rgba(255,255,255,0.08); border-radius: 9999px; margin-top: 0.45rem; overflow: hidden;">
                            <div style="width: ${progressPct}%; height: 100%; background: ${progressGradient}; border-radius: 9999px;"></div>
                          </div>
                        </div>
                      </div>

                      <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                        ${item.status === 'completed' ? `
                          <button class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="window.appRouter.startSinglePlayer('${item.challengeId}')">
                            🔄 Jugar solo
                          </button>
                          <button class="btn btn-primary" title="Presentar examen en vivo" style="padding: 0.35rem 0.75rem; font-size: 0.8rem; background: linear-gradient(135deg, #ec4899, #8b5cf6); border: none;" onclick="window.appRouter.openPresentExamModal('${item.challengeId}')">
                            📝 Presentar examen
                          </button>
                          <button class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.8rem; border-color: rgba(0,245,212,0.4); color: var(--neon-cyan);" onclick="window.ProfileView.showAttemptResults('${item.id}')">
                            📊 Resultados
                          </button>
                          <button class="btn btn-danger" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="window.ProfileView.deleteAttempt('${item.id}')">
                            🗑️ Quitar
                          </button>
                        ` : `
                          <button class="btn btn-cyan" style="padding: 0.35rem 0.85rem; font-size: 0.82rem; font-weight: 800; box-shadow: 0 0 15px rgba(0, 245, 212, 0.35);" onclick="window.ProfileView.resumeAttempt('${item.id}')">
                            ▶️ Continuar Reto
                          </button>
                          <button class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="window.ProfileView.restartAttempt('${item.id}')">
                            🔄 Reiniciar
                          </button>
                          <button class="btn btn-danger" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="window.ProfileView.deleteAttempt('${item.id}')">
                            🗑️ Descartar
                          </button>
                        `}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              ${attPaginationHtml}
            `;
          })()}
        </div>

        <!-- Sección: Mis Proyectos Didácticos (En Proceso, Vistos/Leídos e Iniciados) - Estilo Violeta Limpio -->
        <div class="glass-panel" style="padding: 1.85rem 2rem; margin-bottom: 2rem; border-radius: 22px; border: 1.5px solid #ddd6fe; border-top: 4px solid #7c3aed; box-shadow: 0 8px 28px rgba(124, 58, 237, 0.10); background: linear-gradient(160deg, #ffffff 0%, #faf5ff 100%); ${u.isGuest ? 'display: none;' : ''}">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.35rem; padding-bottom: 0.9rem; border-bottom: 1px solid #ede9fe; flex-wrap: wrap; gap: 0.75rem;">
            <div>
              <h2 style="font-size: 1.32rem; font-weight: 900; display: flex; align-items: center; gap: 0.6rem; margin: 0; color: #1e1b4b;">
                <img src="https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Open%20file%20folder/3D/open_file_folder_3d.png" alt="" width="28" height="28" style="object-fit:contain;" />
                <span>Mis Proyectos en Curso</span>
              </h2>
              <p style="font-size: 0.84rem; color: #475569; margin: 0.25rem 0 0;">
                Proyectos en proceso, iniciados y leídos — con progreso guardado en tu perfil.
              </p>
            </div>
              <p style="font-size: 0.85rem; color: #d8b4fe; margin: 0.25rem 0 0; opacity: 0.95;">
                Proyectos en proceso, proyectos iniciados y proyectos que has visto o leído.
              </p>
            </div>

            <!-- Filtros / Pestañas de Estado (Lila Neón) -->
            ${(() => {
              const allProjAttempts = this.getProjectAttempts();
              const currentProjFilter = this.activeProjectFilter || 'all';
              const counts = {
                all: allProjAttempts.length,
                in_progress: allProjAttempts.filter(a => a.status === 'in_progress').length,
                initiated: allProjAttempts.filter(a => a.status === 'initiated').length,
                viewed: allProjAttempts.filter(a => a.status === 'viewed').length
              };

              return `
                <div style="display: flex; gap: 0.4rem; background: rgba(30, 15, 60, 0.75); padding: 0.35rem 0.45rem; border-radius: 12px; border: 1.5px solid rgba(192, 132, 252, 0.5); box-shadow: 0 0 18px rgba(192, 132, 252, 0.3); flex-wrap: wrap;">
                  <button class="btn btn-sm" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px; transition: all 0.2s; ${currentProjFilter === 'all' ? 'background: linear-gradient(135deg, #7c3aed, #c084fc); color: #ffffff; border: none; box-shadow: 0 0 16px rgba(192, 132, 252, 0.7);' : 'background: transparent; color: #d8b4fe; border: 1px solid rgba(192, 132, 252, 0.25);'}"
                          onclick="window.ProfileView.setProjectFilter('all')">
                    📋 Todos (${counts.all})
                  </button>
                  <button class="btn btn-sm" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px; transition: all 0.2s; ${currentProjFilter === 'in_progress' ? 'background: linear-gradient(135deg, #7c3aed, #c084fc); color: #ffffff; border: none; box-shadow: 0 0 16px rgba(192, 132, 252, 0.7);' : 'background: transparent; color: #d8b4fe; border: 1px solid rgba(192, 132, 252, 0.25);'}"
                          onclick="window.ProfileView.setProjectFilter('in_progress')">
                    ⏳ En Proceso (${counts.in_progress})
                  </button>
                  <button class="btn btn-sm" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px; transition: all 0.2s; ${currentProjFilter === 'initiated' ? 'background: linear-gradient(135deg, #7c3aed, #c084fc); color: #ffffff; border: none; box-shadow: 0 0 16px rgba(192, 132, 252, 0.7);' : 'background: transparent; color: #d8b4fe; border: 1px solid rgba(192, 132, 252, 0.25);'}"
                          onclick="window.ProfileView.setProjectFilter('initiated')">
                    ⚡ Iniciados (${counts.initiated})
                  </button>
                  <button class="btn btn-sm" 
                          style="padding: 0.35rem 0.75rem; font-size: 0.78rem; font-weight: 700; border-radius: 8px; transition: all 0.2s; ${currentProjFilter === 'viewed' ? 'background: linear-gradient(135deg, #7c3aed, #c084fc); color: #ffffff; border: none; box-shadow: 0 0 16px rgba(192, 132, 252, 0.7);' : 'background: transparent; color: #d8b4fe; border: 1px solid rgba(192, 132, 252, 0.25);'}"
                          onclick="window.ProfileView.setProjectFilter('viewed')">
                    👁️ Proyectos Vistos / Leídos (${counts.viewed})
                  </button>
                </div>
              `;
            })()}
          </div>

          ${(() => {
            const allProjAttempts = this.getProjectAttempts();
            const currentProjFilter = this.activeProjectFilter || 'all';
            const filteredProj = allProjAttempts.filter(item => {
              if (currentProjFilter === 'all') return true;
              return item.status === currentProjFilter;
            });

            if (filteredProj.length === 0) {
              return `
                <div style="text-align: center; padding: 2.5rem 1rem; background: rgba(192, 132, 252, 0.05); border-radius: var(--border-radius-md); border: 1px dashed rgba(192, 132, 252, 0.35);">
                  <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">📂</div>
                  <h3 style="font-size: 1.15rem; margin-bottom: 0.25rem; color: #f5edff;">No hay proyectos en esta categoría</h3>
                  <p style="color: #d8b4fe; font-size: 0.85rem; margin-bottom: 1.25rem;">Explora los proyectos educativos de diapositivas, videos o documentos.</p>
                  <button class="btn" style="background: linear-gradient(135deg, #7c3aed, #c084fc); color: white; padding: 0.6rem 1.4rem; font-weight: 800; border: none; box-shadow: 0 0 18px rgba(192, 132, 252, 0.5);" onclick="window.appRouter.navigate('projects')">
                    🚀 Explorar Proyectos
                  </button>
                </div>
              `;
            }

            return `
              <div style="display: flex; flex-direction: column; gap: 0.85rem;">
                ${filteredProj.map(item => {
                  const totalP = item.totalParts || 6;
                  const viewedP = item.viewedParts || (item.status === 'viewed' ? totalP : 1);
                  const progressPct = Math.min(100, Math.max(12, Math.round((viewedP / totalP) * 100)));

                  let statusBadge = '';
                  let progressGradient = 'linear-gradient(90deg, #7c3aed, #c084fc, #e9d5ff)';
                  if (item.status === 'viewed') {
                    statusBadge = `<span class="badge-tag" style="background: rgba(192, 132, 252, 0.28); color: #f5edff; border: 1.5px solid #c084fc; font-size: 0.72rem; font-weight: 900; padding: 0.2rem 0.6rem; border-radius: 8px; box-shadow: 0 0 14px rgba(192, 132, 252, 0.55); text-transform: uppercase;">👁️ Visto / Leído</span>`;
                  } else if (item.status === 'in_progress') {
                    statusBadge = `<span class="badge-tag" style="background: rgba(168, 85, 247, 0.25); color: #d8b4fe; border: 1.5px solid rgba(168, 85, 247, 0.6); font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.6rem; border-radius: 8px; box-shadow: 0 0 10px rgba(168, 85, 247, 0.4);">⏳ En Proceso</span>`;
                  } else {
                    statusBadge = `<span class="badge-tag" style="background: rgba(216, 180, 254, 0.18); color: #e9d5ff; border: 1.5px solid rgba(216, 180, 254, 0.45); font-size: 0.72rem; font-weight: 800; padding: 0.2rem 0.6rem; border-radius: 8px;">⚡ Iniciado</span>`;
                  }

                  return `
                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; background: rgba(26, 16, 52, 0.6); border: 1.5px solid rgba(192, 132, 252, 0.38); border-radius: var(--border-radius-md); padding: 1rem 1.25rem; box-shadow: 0 4px 20px rgba(0,0,0,0.35);">
                      <div style="display: flex; align-items: center; gap: 1rem; min-width: 220px; flex: 1 1 300px;">
                        <div style="width: 52px; height: 52px; border-radius: 10px; background: url('${item.banner || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800'}') center/cover; flex-shrink: 0; border: 1.5px solid rgba(192, 132, 252, 0.65); box-shadow: 0 0 14px rgba(192, 132, 252, 0.38);"></div>
                        <div style="flex: 1;">
                          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.25rem;">
                            <h4 style="font-size: 1.05rem; margin: 0; color: #ffffff; font-weight: 800;">${item.title}</h4>
                            ${statusBadge}
                          </div>
                          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.78rem; color: #d8b4fe; flex-wrap: wrap;">
                            <span style="color: #c084fc; font-weight: 800;">${item.categoryName || 'General'}</span>
                            <span>•</span>
                            <span>${item.status === 'viewed' ? `Visto y leído completo (${totalP}/${totalP} partes)` : `Progreso de lectura: ${viewedP}/${totalP} partes (${progressPct}%)`}</span>
                            <span>•</span>
                            <span style="color: #f5edff;">${item.typeLabel || '📁 Proyecto'}</span>
                            <span>•</span>
                            <span>⏱️ ${item.dateFormatted || 'Reciente'}</span>
                          </div>
                          <!-- Mini Barra de Progreso en Lila Neón -->
                          <div style="width: 100%; max-width: 260px; height: 4px; background: rgba(255,255,255,0.08); border-radius: 9999px; margin-top: 0.45rem; overflow: hidden; box-shadow: inset 0 1px 2px rgba(0,0,0,0.5);">
                            <div style="width: ${progressPct}%; height: 100%; background: ${progressGradient}; border-radius: 9999px; box-shadow: 0 0 12px rgba(192, 132, 252, 0.8);"></div>
                          </div>
                        </div>
                      </div>

                      <div style="display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap;">
                        ${item.status === 'viewed' ? `
                          <button class="btn btn-outline" style="padding: 0.35rem 0.8rem; font-size: 0.8rem; border-color: rgba(192, 132, 252, 0.5); color: #f5edff;" onclick="window.ProfileView.openProject('${item.projectId}', '${item.projectType}')">
                            📖 Releer / Ver
                          </button>
                          <button class="btn" style="padding: 0.35rem 0.8rem; font-size: 0.8rem; background: linear-gradient(135deg, #7c3aed, #a855f7); color: white; border: none; box-shadow: 0 0 12px rgba(168, 85, 247, 0.4);" onclick="window.ProjectsView.openProjectLanding('${item.projectId}')">
                            🚀 Portada
                          </button>
                          <button class="btn btn-danger" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="window.ProfileView.deleteProjectAttempt('${item.id}')">
                            🗑️ Quitar
                          </button>
                        ` : `
                          <button class="btn" style="padding: 0.38rem 0.95rem; font-size: 0.82rem; font-weight: 800; background: linear-gradient(135deg, #7c3aed, #c084fc); color: #ffffff; border: none; box-shadow: 0 0 20px rgba(192, 132, 252, 0.65); border-radius: 8px;" onclick="window.ProfileView.openProject('${item.projectId}', '${item.projectType}')">
                            ▶️ Continuar Proyecto
                          </button>
                          <button class="btn btn-outline" style="padding: 0.35rem 0.75rem; font-size: 0.8rem; border-color: rgba(192, 132, 252, 0.4); color: #d8b4fe;" onclick="window.ProfileView.restartProjectAttempt('${item.id}')">
                            🔄 Reiniciar
                          </button>
                          <button class="btn btn-danger" style="padding: 0.35rem 0.75rem; font-size: 0.8rem;" onclick="window.ProfileView.deleteProjectAttempt('${item.id}')">
                            🗑️ Descartar
                          </button>
                        `}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `;
          })()}
        </div>

      </div>
    `;
  },

  activeQuizFilter: 'all',

  getQuizAttempts() {
    const u = window.appState?.currentUser;
    if (!u || u.isGuest) return [];
    const ownerKey = u.id || (u.email ? String(u.email).toLowerCase().trim() : '');
    if (!ownerKey) return [];
    const storageKey = `mentix_quiz_attempts_${ownerKey}`;
    let attempts = [];
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) attempts = JSON.parse(raw);
    } catch (e) {}
    if (!Array.isArray(attempts)) return [];
    // Filtrar cualquier registro demo autogenerado (_comp / _prog / _init) o retos ya borrados de Supabase
    const liveSet = this._supaLiveChallengeIds || null;
    const cleaned = attempts.filter(a => {
      if (!a || !a.id) return false;
      if (/_(comp|prog|init)$/.test(String(a.id))) return false;
      const cid = String(a.challengeId || '');
      if (liveSet && cid.startsWith('reto_') && !liveSet.has(cid)) return false;
      return true;
    });
    if (cleaned.length !== attempts.length) {
      try { localStorage.setItem(storageKey, JSON.stringify(cleaned)); } catch (e) {}
    }
    return cleaned;
  },

  saveQuizAttempts(attempts) {
    const u = window.appState?.currentUser;
    if (!u || u.isGuest) return;
    const ownerKey = u.id || (u.email ? String(u.email).toLowerCase().trim() : '');
    if (!ownerKey) return;
    const storageKey = `mentix_quiz_attempts_${ownerKey}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify(attempts));
    } catch (e) {}
  },

  setQuizFilter(filter) {
    this.activeQuizFilter = filter;
    this.render();
  },

  resumeAttempt(attemptId) {
    const attempts = this.getQuizAttempts();
    const item = attempts.find(a => a.id === attemptId);
    if (!item) return;

    const challenge = (window.appState?.challenges || []).find(c => c.id === item.challengeId);
    if (!challenge) {
      alert('⚠️ No se encontró la información del cuestionario.');
      return;
    }

    window.appRouter.startSinglePlayer(item.challengeId, {
      startIndex: item.currentQuestionIndex || 0,
      score: item.score || 0
    });
  },

  restartAttempt(attemptId) {
    const attempts = this.getQuizAttempts();
    const item = attempts.find(a => a.id === attemptId);
    if (!item) return;

    item.answeredQuestions = 0;
    item.currentQuestionIndex = 0;
    item.score = 0;
    item.status = 'initiated';
    item.updatedAt = new Date().toISOString();
    item.dateFormatted = 'Justo ahora';
    this.saveQuizAttempts(attempts);

    window.appRouter.startSinglePlayer(item.challengeId, {
      startIndex: 0,
      score: 0
    });
  },

  deleteAttempt(attemptId) {
    const ok = confirm('🗑️ ¿Deseas quitar este cuestionario de tu lista de actividades?');
    if (!ok) return;

    let attempts = this.getQuizAttempts();
    attempts = attempts.filter(a => a.id !== attemptId);
    this.saveQuizAttempts(attempts);
    this.render();
  },

  showAttemptResults(attemptId) {
    const attempts = this.getQuizAttempts();
    const item = attempts.find(a => a.id === attemptId);
    if (!item) return;

    const totalQ = item.totalQuestions || 5;
    const answeredQ = item.answeredQuestions || totalQ;
    const score = item.score || 0;
    const accuracy = item.accuracy || 100;

    const existingModal = document.getElementById('attempt-results-modal');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.id = 'attempt-results-modal';
    modal.className = 'modal-backdrop active';
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100vw';
    modal.style.height = '100vh';
    modal.style.background = 'rgba(0,0,0,0.85)';
    modal.style.backdropFilter = 'blur(10px)';
    modal.style.zIndex = '99999';
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.padding = '1.5rem';

    modal.innerHTML = `
      <div class="glass-panel" style="max-width: 500px; width: 100%; padding: 2.25rem; border-radius: 20px; text-align: center; border: 1.5px solid var(--border-color); box-shadow: 0 20px 60px rgba(0,0,0,0.8); position: relative;">
        <button onclick="document.getElementById('attempt-results-modal')?.remove()" style="position: absolute; top: 1rem; right: 1rem; background: transparent; border: none; font-size: 1.4rem; color: var(--text-muted); cursor: pointer;">✕</button>
        
        <div style="font-size: 3rem; margin-bottom: 0.5rem;">🏆</div>
        <h2 style="font-size: 1.5rem; margin-bottom: 0.25rem;" class="glow-text-gold">Resultados del Reto</h2>
        <h4 style="font-size: 1.1rem; color: var(--text-primary); margin-bottom: 1.5rem;">${item.title}</h4>

        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 1.75rem;">
          <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem;">
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Puntaje Total</div>
            <div style="font-size: 1.6rem; font-weight: 900; color: var(--neon-gold);">${score.toLocaleString()} pts</div>
          </div>
          <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem;">
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Preguntas</div>
            <div style="font-size: 1.6rem; font-weight: 900; color: #06d6a0;">${answeredQ} / ${totalQ}</div>
          </div>
          <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem;">
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Precisión</div>
            <div style="font-size: 1.6rem; font-weight: 900; color: var(--neon-cyan);">${accuracy}%</div>
          </div>
          <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem;">
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Fecha</div>
            <div style="font-size: 1.1rem; font-weight: 800; color: var(--text-primary);">${item.dateFormatted || 'Hoy'}</div>
          </div>
        </div>

        <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
          <button class="btn btn-outline" style="padding: 0.6rem 1.4rem;" onclick="document.getElementById('attempt-results-modal')?.remove(); window.appRouter.startSinglePlayer('${item.challengeId}')">
            🔄 Jugar de Nuevo
          </button>
          <button class="btn btn-primary" style="padding: 0.6rem 1.4rem;" onclick="document.getElementById('attempt-results-modal')?.remove()">
            Cerrar
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  },

  recordQuizProgress(challenge, questionIndex, player) {
    if (!challenge || !challenge.id) return;
    const totalQ = challenge.questions ? challenge.questions.length : 5;
    let attempts = this.getQuizAttempts();
    let item = attempts.find(a => a.challengeId === challenge.id);

    const isFinished = questionIndex >= totalQ - 1;
    const status = isFinished ? 'completed' : (questionIndex === 0 ? 'initiated' : 'in_progress');

    if (!item) {
      item = {
        id: 'attempt_' + challenge.id + '_' + Date.now(),
        challengeId: challenge.id,
        title: challenge.title,
        banner: challenge.banner || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600',
        categoryName: challenge.categoryName || 'General',
        status: status,
        totalQuestions: totalQ,
        answeredQuestions: questionIndex + 1,
        currentQuestionIndex: questionIndex,
        score: player?.score || 0,
        accuracy: 90,
        updatedAt: new Date().toISOString(),
        dateFormatted: 'Justo ahora'
      };
      attempts.unshift(item);
    } else {
      item.title = challenge.title || item.title;
      item.banner = challenge.banner || item.banner;
      item.totalQuestions = totalQ;
      item.answeredQuestions = Math.min(totalQ, Math.max(item.answeredQuestions || 1, questionIndex + 1));
      item.currentQuestionIndex = questionIndex;
      item.score = Math.max(item.score || 0, player?.score || 0);
      if (item.status !== 'completed' || isFinished) {
        item.status = status;
      }
      item.updatedAt = new Date().toISOString();
      item.dateFormatted = 'Justo ahora';
    }

    this.saveQuizAttempts(attempts);
  },

  recordQuizCompletion(challenge, player) {
    if (!challenge || !challenge.id) return;
    const totalQ = challenge.questions ? challenge.questions.length : 5;
    let attempts = this.getQuizAttempts();
    let item = attempts.find(a => a.challengeId === challenge.id);

    if (!item) {
      item = {
        id: 'attempt_' + challenge.id + '_' + Date.now(),
        challengeId: challenge.id,
        title: challenge.title,
        banner: challenge.banner || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600',
        categoryName: challenge.categoryName || 'General',
        status: 'completed',
        totalQuestions: totalQ,
        answeredQuestions: totalQ,
        currentQuestionIndex: totalQ - 1,
        score: player?.score || 1000,
        accuracy: 100,
        updatedAt: new Date().toISOString(),
        dateFormatted: 'Justo ahora'
      };
      attempts.unshift(item);
    } else {
      item.status = 'completed';
      item.answeredQuestions = totalQ;
      item.score = Math.max(item.score || 0, player?.score || 0);
      item.updatedAt = new Date().toISOString();
      item.dateFormatted = 'Justo ahora';
    }

    this.saveQuizAttempts(attempts);
  },

  activeProjectFilter: 'all',

  getProjectAttempts() {
    const u = window.appState?.currentUser;
    if (!u || u.isGuest) return [];
    const ownerKey = u.id || (u.email ? String(u.email).toLowerCase().trim() : '');
    if (!ownerKey) return [];
    const storageKey = `mentix_project_attempts_${ownerKey}`;
    let attempts = [];
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) attempts = JSON.parse(raw);
    } catch (e) {}
    if (!Array.isArray(attempts)) return [];
    // Filtrar cualquier registro demo autogenerado anteriormente (_viewed / _prog / _init)
    return attempts.filter(a => a && a.id && !/_(viewed|prog|init)$/.test(String(a.id)));
  },

  saveProjectAttempts(attempts) {
    const u = window.appState?.currentUser;
    if (!u || u.isGuest) return;
    const ownerKey = u.id || (u.email ? String(u.email).toLowerCase().trim() : '');
    if (!ownerKey) return;
    const storageKey = `mentix_project_attempts_${ownerKey}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify(attempts));
    } catch (e) {}
  },

  setProjectFilter(filter) {
    this.activeProjectFilter = filter;
    this.render();
  },

  openProject(projectId, projectType) {
    if (projectType === 'video') {
      window.appRouter.openVideo(projectId);
    } else if (projectType === 'document') {
      window.appRouter.openDocument(projectId);
    } else if (projectType === 'url') {
      window.appRouter.openUrl(projectId);
    } else {
      window.appRouter.openPresentation(projectId);
    }
  },

  restartProjectAttempt(attemptId) {
    const attempts = this.getProjectAttempts();
    const item = attempts.find(a => a.id === attemptId);
    if (!item) return;

    item.viewedParts = 1;
    item.status = 'initiated';
    item.updatedAt = new Date().toISOString();
    item.dateFormatted = 'Justo ahora';
    this.saveProjectAttempts(attempts);

    this.openProject(item.projectId, item.projectType);
  },

  deleteProjectAttempt(attemptId) {
    const ok = confirm('🗑️ ¿Deseas quitar este proyecto de tu lista de actividades?');
    if (!ok) return;

    let attempts = this.getProjectAttempts();
    attempts = attempts.filter(a => a.id !== attemptId);
    this.saveProjectAttempts(attempts);
    this.render();
  },

  recordProjectProgress(project, currentPart, totalParts) {
    if (!project || !project.id) return;
    const totalP = totalParts || project.slides?.length || (project.sections?.length) || 5;
    let attempts = this.getProjectAttempts();
    let item = attempts.find(a => a.projectId === project.id);

    const isFinished = currentPart >= totalP - 1;
    const status = isFinished ? 'viewed' : (currentPart <= 1 ? 'initiated' : 'in_progress');

    if (!item) {
      item = {
        id: 'proj_att_' + project.id + '_' + Date.now(),
        projectId: project.id,
        title: project.title,
        banner: project.banner || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800',
        categoryName: project.categoryName || 'General',
        projectType: project.projectType || 'presentation',
        typeLabel: project.projectType === 'video' ? '🎬 Video Clase' : (project.projectType === 'document' ? '📄 Documento' : (project.projectType === 'url' ? '🌐 Enlace Web' : '📊 Diapositivas')),
        status: status,
        totalParts: totalP,
        viewedParts: currentPart + 1,
        updatedAt: new Date().toISOString(),
        dateFormatted: 'Justo ahora'
      };
      attempts.unshift(item);
    } else {
      item.title = project.title || item.title;
      item.banner = project.banner || item.banner;
      item.totalParts = totalP;
      item.viewedParts = Math.min(totalP, Math.max(item.viewedParts || 1, currentPart + 1));
      if (item.status !== 'viewed' || isFinished) {
        item.status = status;
      }
      item.updatedAt = new Date().toISOString();
      item.dateFormatted = 'Justo ahora';
    }

    this.saveProjectAttempts(attempts);
  },

  recordProjectViewed(project) {
    if (!project || !project.id) return;
    const totalP = project.slides?.length || (project.sections?.length) || 5;
    let attempts = this.getProjectAttempts();
    let item = attempts.find(a => a.projectId === project.id);

    if (!item) {
      item = {
        id: 'proj_att_' + project.id + '_' + Date.now(),
        projectId: project.id,
        title: project.title,
        banner: project.banner || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800',
        categoryName: project.categoryName || 'General',
        projectType: project.projectType || 'presentation',
        typeLabel: project.projectType === 'video' ? '🎬 Video Clase' : (project.projectType === 'document' ? '📄 Documento' : (project.projectType === 'url' ? '🌐 Enlace Web' : '📊 Diapositivas')),
        status: 'viewed',
        totalParts: totalP,
        viewedParts: totalP,
        updatedAt: new Date().toISOString(),
        dateFormatted: 'Justo ahora'
      };
      attempts.unshift(item);
    } else {
      item.status = 'viewed';
      item.viewedParts = totalP;
      item.updatedAt = new Date().toISOString();
      item.dateFormatted = 'Justo ahora';
    }

    this.saveProjectAttempts(attempts);
  },

  editAvatar() {
    const AE = window.AvatarEngine;
    if (!AE || !AE.animals) return;
    const existing = document.getElementById('profile-avatar-picker-modal');
    if (existing) existing.remove();

    const cur = window.appState?.currentUser?.avatarConfig || AE.getSavedAvatar();
    const overlay = document.createElement('div');
    overlay.id = 'profile-avatar-picker-modal';
    overlay.style.cssText = 'position:fixed; inset:0; z-index:10070; background:rgba(15,23,42,0.75); backdrop-filter:blur(8px); display:flex; align-items:center; justify-content:center; padding:1rem;';
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

    const chars = Object.keys(AE.animals).filter(k => !String(k).startsWith('uni_'));
    overlay.innerHTML = `
      <div style="width:100%; max-width:620px; max-height:88vh; overflow-y:auto; background:#ffffff; border-radius:24px; border:2px solid #e2e8f0; box-shadow:0 28px 70px rgba(15,23,42,0.38); padding:1.4rem; color:#0f172a;">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:1rem;">
          <h3 style="margin:0; font-size:1.2rem; font-weight:950;">🎨 Elige tu Personaje</h3>
          <button type="button" onclick="document.getElementById('profile-avatar-picker-modal')?.remove()" style="width:32px; height:32px; border-radius:50%; border:1.5px solid #cbd5e1; background:#fff; font-weight:900; cursor:pointer;">✕</button>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(124px, 1fr)); gap:0.8rem;">
          ${chars.map(k => {
            const ch = AE.animals[k];
            const isSel = AE.normalizeCharacterKey(cur?.animal || window.appState?.currentUser?.avatar) === k;
            return `
              <button type="button" onclick="window.ProfileView.selectHumanAvatar('${k}')" style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding:0.75rem 0.5rem; border-radius:18px; border:2.5px solid ${isSel ? '#6366f1' : '#e2e8f0'}; background:${isSel ? '#eef2ff' : '#f8fafc'}; cursor:pointer;">
                ${AE.renderIconSVG({ ...(ch.defaults || {}), animal: k }, 88)}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  },

  selectHumanAvatar(charKey) {
    const AE = window.AvatarEngine;
    const ch = AE?.animals?.[charKey];
    const u = window.appState?.currentUser;
    const nextCfg = AE ? AE.saveAvatar({ ...(ch?.defaults || {}), animal: charKey, alias: u?.name || 'Eimy' }) : { animal: charKey };
    if (u) {
      u.avatar = charKey;
      u.avatarConfig = nextCfg;

      const uId = String(u.id || '').trim();
      const uEmail = String(u.email || '').trim().toLowerCase();
      const uName = String(u.name || '').trim().toLowerCase();
      const sameUser = (item) => item && (
        (uId && String(item.id || '').trim() === uId) ||
        (uEmail && String(item.email || '').trim().toLowerCase() === uEmail) ||
        (!uId && !uEmail && uName && String(item.name || '').trim().toLowerCase() === uName)
      );

      // Propagar el nuevo avatar a la lista global de usuarios local (Admin, Docente, Ranking)
      if (Array.isArray(window.appState.users)) {
        window.appState.users.forEach(item => {
          if (sameUser(item)) {
            item.avatar = charKey;
            item.avatarConfig = nextCfg;
          }
        });
        try { localStorage.setItem('mentix_users', JSON.stringify(window.appState.users)); } catch (e) {}
        try { localStorage.setItem('te_reto_users', JSON.stringify(window.appState.users)); } catch (e) {}
      }

      // Propagar también a miembros dentro de grupos institucionales y de docentes
      ['adminGroups', 'teacherGroups'].forEach(gKey => {
        if (Array.isArray(window.appState[gKey])) {
          window.appState[gKey].forEach(g => {
            if (g && Array.isArray(g.members)) {
              g.members.forEach(m => {
                if (sameUser(m)) {
                  m.avatar = charKey;
                  m.avatarConfig = nextCfg;
                }
              });
            }
          });
        }
      });

      saveGlobalState(window.appState);
      if (window.appRouter && typeof window.appRouter.pushUserToRegistry === 'function') {
        window.appRouter.pushUserToRegistry(u);
      }
    }
    document.getElementById('profile-avatar-picker-modal')?.remove();
    this.render();
    if (window.appRouter) window.appRouter.updateNavbar();
  },

  switchRoleModal() {
    const role = prompt("Selecciona rol:\n1. student (Estudiante)\n2. teacher (Profesor)\n3. admin (Administrador)");
    if (role === '1' || role === 'student') window.appState.currentUser.role = 'student';
    else if (role === '2' || role === 'teacher') window.appState.currentUser.role = 'teacher';
    else if (role === '3' || role === 'admin') window.appState.currentUser.role = 'admin';
    saveGlobalState(window.appState);
    this.render();
    window.appRouter.updateNavbar();
    alert('Rol actualizado a: ' + window.appState.currentUser.role);
  }
};

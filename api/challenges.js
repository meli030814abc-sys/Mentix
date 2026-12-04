// API Serverless de Retos y Proyectos Globales para MENTIX en Vercel
import nodeCryptoMod from 'crypto';
const GITHUB_REPO = 'meli030814abc-sys/Mentix';
const TOKEN_FRAGMENTS = [];
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const FILE_PATH = 'data/challenges.json';
const DATA_BRANCH = 'mentix-data';

let inMemoryChallenges = null;

const DELETED_PATH = 'data/deleted_challenges.json';
let inMemoryDeleted = [];

const CODES_PATH = 'data/custom_project_codes.json';
let inMemoryCodes = null;

const HERO_BANNER_PATH = 'data/hero_banner.json';
let inMemoryHeroBanner = null;

const HUBS_PATH = 'data/project_hubs.json';
let inMemoryHubs = null;

const CODE_PARTICIPANTS_PATH = 'data/code_participants.json';
let inMemoryCodeParticipants = null;

const inMemoryImages = new Map();

const USERS_PATH = 'data/users_registry.json';
let inMemoryUsers = null;
const DELETED_USERS_PATH = 'data/deleted_users.json';
let inMemoryDeletedUsers = null;
const TEACHER_GROUPS_PATH = 'data/teacher_groups.json';
let inMemoryTeacherGroups = null;
const ADMIN_GROUPS_PATH = 'data/admin_groups.json';
let inMemoryAdminGroups = null;
const ANTICHEAT_PATH = 'data/anticheat_alerts.json';
let inMemoryAntiCheatAlerts = null;
const nodeCrypto = { createHmac: (...a) => nodeCryptoMod.createHmac(...a) };
// La contraseña (ya hasheada en el cliente) se vuelve a firmar con un secreto del servidor antes de guardarse; nunca se devuelve por la API
function sealPwd(clientHash) {
  const pepper = process.env.USERS_PEPPER || GITHUB_TOKEN || 'mentix-pepper';
  return nodeCrypto.createHmac('sha256', pepper).update(String(clientHash || '')).digest('hex');
}
function publicUser(x) { const c = { ...x, hasPwd: !!x.pwd }; delete c.pwd; delete c.passwordHash; return c; }

// 🔐 Helpers de seguridad de sesión y control de acceso institucional por dominio verificado
function getSessionSecret() {
  return process.env.USERS_PEPPER || GITHUB_TOKEN || 'mentix-pepper';
}

function signSessionToken(userObj) {
  if (!userObj || !userObj.email) return '';
  const payload = {
    id: String(userObj.id || ''),
    email: String(userObj.email || '').trim().toLowerCase(),
    role: String(userObj.role || 'student').trim().toLowerCase(),
    iat: Date.now()
  };
  const dataB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = nodeCrypto.createHmac('sha256', getSessionSecret()).update(dataB64).digest('base64url');
  return `${dataB64}.${sig}`;
}

function parseSessionToken(req) {
  try {
    const rawHeader = (req.headers && (req.headers['x-mentix-token'] || req.headers['X-Mentix-Token'])) || '';
    let token = String(rawHeader || '').trim();
    if (!token && req.headers && req.headers.authorization && String(req.headers.authorization).startsWith('Bearer ')) {
      token = String(req.headers.authorization).slice(7).trim();
    }
    if (!token && req.query && req.query.sessionToken) {
      token = String(req.query.sessionToken).trim();
    }
    if (!token || !token.includes('.')) return null;
    const [dataB64, sig] = token.split('.');
    if (!dataB64 || !sig) return null;
    const expected = nodeCrypto.createHmac('sha256', getSessionSecret()).update(dataB64).digest('base64url');
    if (sig.length !== expected.length) return null;
    const bufA = Buffer.from(sig, 'utf8');
    const bufB = Buffer.from(expected, 'utf8');
    if (!nodeCryptoMod.timingSafeEqual(bufA, bufB)) return null;
    const payload = JSON.parse(Buffer.from(dataB64, 'base64url').toString('utf8'));
    if (!payload || !payload.email) return null;
    return {
      id: String(payload.id || ''),
      email: String(payload.email || '').trim().toLowerCase(),
      role: String(payload.role || 'student').trim().toLowerCase(),
      verified: true
    };
  } catch (e) {
    return null;
  }
}

async function resolveVerifiedViewer(req) {
  const tokenUser = parseSessionToken(req);
  if (!tokenUser) {
    return { verified: false, id: '', email: '', role: 'guest', isAdmin: false };
  }
  // Cross-verificar rol y bloqueo contra el registro del servidor (no confiar ciegamente en rol del cliente)
  try {
    const { data: usersNow } = await readGitHubJsonFile(USERS_PATH, inMemoryUsers || []);
    if (Array.isArray(usersNow)) inMemoryUsers = usersNow;
    const list = Array.isArray(inMemoryUsers) ? inMemoryUsers : [];
    const found = list.find(u => u && String(u.email || '').trim().toLowerCase() === tokenUser.email);
    if (found) {
      const serverRole = String(found.role || 'student').trim().toLowerCase();
      return {
        verified: true,
        id: String(found.id || tokenUser.id),
        email: tokenUser.email,
        role: serverRole,
        isAdmin: serverRole === 'admin',
        isBlocked: !!found.isBlocked
      };
    }
  } catch (e) {}
  return {
    verified: true,
    id: tokenUser.id,
    email: tokenUser.email,
    role: tokenUser.role,
    isAdmin: tokenUser.role === 'admin',
    isBlocked: false
  };
}

function serverMatchDomain(email, domain) {
  const uEmail = String(email || '').toLowerCase().trim();
  const rawDomain = String(domain || '').toLowerCase().trim();
  if (!uEmail || !rawDomain) return false;
  const cleanDomain = rawDomain.replace(/^@/, '');
  if (!cleanDomain) return false;
  const atIdx = uEmail.lastIndexOf('@');
  if (atIdx < 0) return false;
  const userHost = uEmail.slice(atIdx + 1);
  return userHost === cleanDomain || userHost.startsWith(cleanDomain + '.') || uEmail.endsWith('@' + cleanDomain);
}

function isQuizChallengeServer(c) {
  if (!c || typeof c !== 'object') return false;
  const pType = String(c.projectType || c.project_type || '').toLowerCase().trim();
  if (pType === 'quiz') return true;
  if (pType === 'presentation' || pType === 'video' || pType === 'document' || pType === 'url') return false;
  if (c.isGovDataProject || c.is_gov_data_project) return false;
  return Array.isArray(c.questions) && c.questions.length > 0;
}

function getInstitutionalExclusiveExamIds(rules) {
  const set = new Set();
  (Array.isArray(rules) ? rules : []).forEach(r => {
    if (!r) return;
    if (r.activeExamId) set.add(String(r.activeExamId).trim());
    if (Array.isArray(r.assignedExamIds)) {
      r.assignedExamIds.forEach(id => { if (id) set.add(String(id).trim()); });
    }
  });
  return set;
}

function getActiveRuleForEmail(email, rules) {
  if (!email || !Array.isArray(rules)) return null;
  return rules.find(r => r && r.isActive !== false && serverMatchDomain(email, r.institutionDomain)) || null;
}

function filterChallengesForViewer(challenges, rules, viewer) {
  const list = Array.isArray(challenges) ? challenges : [];
  if (viewer && viewer.verified && viewer.isAdmin) {
    return list;
  }
  const exclusiveIds = getInstitutionalExclusiveExamIds(rules);
  const activeRule = (viewer && viewer.verified && viewer.email && !viewer.isAdmin && viewer.role !== 'teacher')
    ? getActiveRuleForEmail(viewer.email, rules)
    : null;

  if (activeRule) {
    const allowedExamId = String(activeRule.activeExamId || (Array.isArray(activeRule.assignedExamIds) ? activeRule.assignedExamIds[0] : '') || '').trim();
    // Usuario institucional con regla activa:
    // Solo puede recibir su único cuestionario institucional asignado; todos los cuestionarios públicos y demás evaluaciones se ocultan desde el backend.
    return list.filter(c => {
      if (!c) return false;
      if (isQuizChallengeServer(c)) {
        return allowedExamId && String(c.id || '').trim() === allowedExamId;
      }
      return true;
    });
  }

  // Usuario general / invitado / docente no-admin / regla desactivada:
  // Ocultar completamente cualquier cuestionario marcado como institucional exclusivo.
  return list.filter(c => {
    if (!c) return false;
    const cid = String(c.id || '').trim();
    const isExcl = Boolean(c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive' || exclusiveIds.has(cid));
    if (isExcl && isQuizChallengeServer(c)) {
      // Permitir únicamente al autor docente ver su propio cuestionario si fue quien lo creó
      if (viewer && viewer.verified && viewer.role === 'teacher' && c.authorEmail && String(c.authorEmail).toLowerCase() === viewer.email) {
        return true;
      }
      return false;
    }
    return true;
  });
}

async function syncChallengesInstitutionalMetadata(rules) {
  try {
    const { data: current } = await readGitHubJsonFile(FILE_PATH, inMemoryChallenges || []);
    const list = Array.isArray(current) ? [...current] : (Array.isArray(inMemoryChallenges) ? [...inMemoryChallenges] : []);
    if (list.length === 0) return;

    const examToRule = new Map();
    (Array.isArray(rules) ? rules : []).forEach(r => {
      if (!r || !r.activeExamId) return;
      examToRule.set(String(r.activeExamId).trim(), r);
    });

    let changed = false;
    const updated = list.map(c => {
      if (!c || !isQuizChallengeServer(c)) return c;
      const cid = String(c.id || '').trim();
      const matchedRule = examToRule.get(cid);
      if (matchedRule) {
        const nextDomain = String(matchedRule.institutionDomain || '').toLowerCase().trim();
        const nextActive = matchedRule.isActive !== false;
        if (!c.isInstitutionalExclusive || c.institutionalDomain !== nextDomain || c.institutionalActive !== nextActive) {
          changed = true;
          return {
            ...c,
            isInstitutionalExclusive: true,
            accessMode: 'institutional_exclusive',
            institutionalDomain: nextDomain,
            institutionalGroupName: matchedRule.name || '',
            institutionalActive: nextActive
          };
        }
      } else if (c.isInstitutionalExclusive || c.accessMode === 'institutional_exclusive') {
        changed = true;
        return {
          ...c,
          isInstitutionalExclusive: false,
          accessMode: c.accessMode === 'institutional_exclusive' ? 'public' : (c.accessMode || 'public'),
          institutionalDomain: '',
          institutionalGroupName: '',
          institutionalActive: false
        };
      }
      return c;
    });

    if (changed) {
      inMemoryChallenges = updated;
      await writeGitHubJsonFile(FILE_PATH, updated, 'chore(institutional): sincronizar visibilidad institucional de cuestionarios');
    }
  } catch (e) {}
}

function ghHeaders() {
  const h = { 'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'Mentix-App' };
  if (GITHUB_TOKEN) h['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
  return h;
}

async function readGitHubFileContent(ghData) {
  if (!ghData) return '';
  if (ghData.content && String(ghData.content).trim()) {
    return Buffer.from(String(ghData.content), 'base64').toString('utf8');
  }
  if (ghData.sha) {
    try {
      const blobRes = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/git/blobs/${ghData.sha}`, {
        headers: ghHeaders(),
        cache: 'no-store'
      });
      if (blobRes.ok) {
        const blob = await blobRes.json();
        if (blob && blob.content) {
          return Buffer.from(String(blob.content), 'base64').toString('utf8');
        }
      }
    } catch (e) {}
  }
  if (ghData.download_url) {
    try {
      const sep = ghData.download_url.includes('?') ? '&' : '?';
      const rawRes = await fetch(`${ghData.download_url}${sep}t=${Date.now()}`, { headers: ghHeaders(), cache: 'no-store' });
      if (rawRes.ok) return await rawRes.text();
    } catch (e) {}
  }
  return '';
}

async function readGitHubJsonFile(filePath, fallbackVal) {
  try {
    const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}?ref=${DATA_BRANCH}&t=${Date.now()}`, { headers: ghHeaders(), cache: 'no-store' });
    if (r.ok) {
      const d = await r.json();
      const str = await readGitHubFileContent(d);
      if (str) {
        return { data: JSON.parse(str), sha: d.sha };
      }
    }
  } catch (e) {}
  return { data: fallbackVal, sha: null };
}

async function writeGitHubJsonFile(filePath, dataObj, commitMessage) {
  if (!GITHUB_TOKEN) return false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { sha } = await readGitHubJsonFile(filePath, null);
    const payload = {
      message: `${commitMessage} [skip ci]`,
      content: Buffer.from(JSON.stringify(dataObj, null, 2), 'utf8').toString('base64'),
      branch: DATA_BRANCH
    };
    if (sha) payload.sha = sha;
    try {
      const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}`, {
        method: 'PUT',
        headers: { ...ghHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (r.ok) return true;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 500));
  }
  return false;
}

async function readCustomProjectCodes(forceGitHub = false) {
  if (!forceGitHub && !GITHUB_TOKEN && Array.isArray(inMemoryCodes)) {
    return { codes: inMemoryCodes, sha: null };
  }
  try {
    const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${CODES_PATH}?ref=${DATA_BRANCH}`, { headers: ghHeaders(), cache: 'no-store' });
    if (r.ok) {
      const d = await r.json();
      const str = Buffer.from(d.content, 'base64').toString('utf8');
      const arr = JSON.parse(str);
      if (Array.isArray(arr)) {
        inMemoryCodes = arr;
        return { codes: arr, sha: d.sha };
      }
    }
  } catch (e) {}
  if (Array.isArray(inMemoryCodes)) {
    return { codes: inMemoryCodes, sha: null };
  }
  try {
    const fs = await import('fs');
    const path = await import('path');
    const localPath = path.join(process.cwd(), CODES_PATH);
    if (fs.existsSync(localPath)) {
      const parsed = JSON.parse(fs.readFileSync(localPath, 'utf8'));
      if (Array.isArray(parsed)) {
        inMemoryCodes = parsed;
        return { codes: parsed, sha: null };
      }
    }
  } catch (e) {}
  return { codes: inMemoryCodes || [], sha: null };
}

async function saveCustomProjectCodes(newCodes) {
  const cleanList = Array.isArray(newCodes) ? newCodes : [];
  inMemoryCodes = cleanList;
  if (!GITHUB_TOKEN) return false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { sha } = await readCustomProjectCodes(true);
    const payload = {
      message: `chore(data): sincronizar codigos de proyectos [skip ci]`,
      content: Buffer.from(JSON.stringify(cleanList, null, 2), 'utf8').toString('base64'),
      branch: DATA_BRANCH
    };
    if (sha) payload.sha = sha;
    try {
      const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${CODES_PATH}`, {
        method: 'PUT',
        headers: { ...ghHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (r.ok) return true;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 600));
  }
  return false;
}

async function readDeletedIds() {
  try {
    const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${DELETED_PATH}?ref=${DATA_BRANCH}`, { headers: ghHeaders(), cache: 'no-store' });
    if (r.ok) {
      const d = await r.json();
      const arr = JSON.parse(Buffer.from(d.content, 'base64').toString('utf8'));
      if (Array.isArray(arr)) {
        inMemoryDeleted = Array.from(new Set([...arr, ...inMemoryDeleted]));
        return { ids: arr, sha: d.sha };
      }
    }
  } catch (e) {}
  return { ids: [...inMemoryDeleted], sha: null };
}

async function addDeletedId(id) {
  if (!inMemoryDeleted.includes(id)) inMemoryDeleted.push(id);
  for (let attempt = 0; attempt < 3; attempt++) {
    const { ids, sha } = await readDeletedIds();
    const next = Array.from(new Set([...ids, id]));
    const payload = {
      message: `chore(data): registrar reto eliminado "${id}" [skip ci]`,
      content: Buffer.from(JSON.stringify(next, null, 2), 'utf8').toString('base64'),
      branch: DATA_BRANCH
    };
    if (sha) payload.sha = sha;
    try {
      const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${DELETED_PATH}`, {
        method: 'PUT',
        headers: { ...ghHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (r.ok) return true;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 600));
  }
  return false;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Mentix-Token');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 0. Diagnóstico de la conexión con GitHub (no expone el token)
  if (req.method === 'GET' && req.query && req.query.status) {
    const info = { hasToken: !!GITHUB_TOKEN, tokenLength: GITHUB_TOKEN ? GITHUB_TOKEN.length : 0, tokenValid: false, canWrite: false };
    if (GITHUB_TOKEN) {
      try {
        const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}`, { headers: ghHeaders(), cache: 'no-store' });
        info.githubStatus = r.status;
        if (r.ok) {
          const d = await r.json();
          info.tokenValid = true;
          info.canWrite = !!(d.permissions && d.permissions.push);
        }
      } catch (e) { info.error = String(e.message || e); }
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(info);
  }

  // 0b. GET ?img=data/uploads/... : Servir imagen real guardada en el repositorio/BD (rama mentix-data)
  if (req.method === 'GET' && req.query && req.query.img) {
    const rawPath = String(req.query.img || '').trim().replace(/^\/+/, '');
    if (!rawPath.startsWith('data/uploads/') || rawPath.includes('..') || !/^data\/uploads\/[a-zA-Z0-9_\-\/\.]+$/.test(rawPath)) {
      return res.status(400).json({ error: 'Ruta de imagen inválida' });
    }
    const ext = rawPath.split('.').pop().toLowerCase();
    const mimeMap = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
    const contentType = mimeMap[ext] || 'image/jpeg';

    if (inMemoryImages.has(rawPath)) {
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.status(200).send(inMemoryImages.get(rawPath));
    }

    try {
      const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${rawPath}?ref=${DATA_BRANCH}`, {
        headers: ghHeaders(),
        cache: 'no-store'
      });
      if (r.ok) {
        const d = await r.json();
        let buf = null;
        if (d.content) {
          buf = Buffer.from(d.content.replace(/\s+/g, ''), 'base64');
        } else if (d.download_url) {
          const rawRes = await fetch(d.download_url, { headers: ghHeaders(), cache: 'no-store' });
          if (rawRes.ok) buf = Buffer.from(await rawRes.arrayBuffer());
        }
        if (buf && buf.length > 0) {
          if (inMemoryImages.size > 40) {
            const firstKey = inMemoryImages.keys().next().value;
            inMemoryImages.delete(firstKey);
          }
          inMemoryImages.set(rawPath, buf);
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return res.status(200).send(buf);
        }
      }
    } catch (e) {}
    return res.status(404).json({ error: 'Imagen no encontrada' });
  }

  // 0c. GET ?file=data/uploads/... : Servir PDF o documento guardado permanentemente en el repositorio/BD (rama mentix-data)
  if (req.method === 'GET' && req.query && req.query.file) {
    const rawPath = String(req.query.file || '').trim().replace(/^\/+/, '');
    if (!rawPath.startsWith('data/uploads/') || rawPath.includes('..') || !/^data\/uploads\/[a-zA-Z0-9_\-\/\.]+$/.test(rawPath)) {
      return res.status(400).json({ error: 'Ruta de archivo inválida' });
    }
    const ext = rawPath.split('.').pop().toLowerCase();
    const mimeMap = {
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ppt: 'application/vnd.ms-powerpoint',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      txt: 'text/plain; charset=utf-8',
      csv: 'text/csv; charset=utf-8',
      md: 'text/markdown; charset=utf-8',
      zip: 'application/zip',
      rar: 'application/vnd.rar',
      '7z': 'application/x-7z-compressed',
      mp4: 'video/mp4',
      webm: 'video/webm',
      ogg: 'video/ogg',
      mov: 'video/quicktime',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      svg: 'image/svg+xml',
      json: 'application/json; charset=utf-8',
      html: 'text/html; charset=utf-8',
      bin: 'application/octet-stream',
      jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif'
    };
    const contentType = mimeMap[ext] || 'application/octet-stream';
    const fileName = rawPath.split('/').pop() || `documento.${ext || 'pdf'}`;

    // Soporte para archivos pesados guardados por partes (manifiesto JSON .parts.json)
    if (rawPath.endsWith('.parts.json')) {
      try {
        const manRes = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${rawPath}?ref=${DATA_BRANCH}`, {
          headers: ghHeaders(),
          cache: 'no-store'
        });
        if (manRes.ok) {
          const manData = await manRes.json();
          const manStr = manData.content
            ? Buffer.from(manData.content.replace(/\s+/g, ''), 'base64').toString('utf8')
            : (manData.download_url ? await (await fetch(manData.download_url, { headers: ghHeaders(), cache: 'no-store' })).text() : '');
          const manifest = JSON.parse(manStr || '{}');
          const parts = Array.isArray(manifest.parts) ? manifest.parts : [];
          const realName = manifest.fileName || fileName.replace(/\.parts\.json$/i, '');
          const realExt = (manifest.ext || realName.split('.').pop() || 'pdf').toLowerCase();
          const realContentType = mimeMap[realExt] || manifest.mime || 'application/octet-stream';

          // Si el cliente solicita solo el manifiesto para ensamblar las partes en el navegador (evita el límite de 4.5 MB de Vercel)
          if (req.query.manifest === '1' || req.query.manifest === 'true') {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=3600');
            return res.status(200).json({
              fileName: realName,
              ext: realExt,
              mime: realContentType,
              totalParts: parts.length,
              totalBytes: Number(manifest.totalBytes) || 0,
              parts
            });
          }

          // Si pesa > 4 MB (> 2 partes), servir un visor/ensamblador ligero en el navegador para nunca chocar con el límite 4.5 MB de Vercel
          const isTooLargeForSingleResponse = parts.length > 2 || (Number(manifest.totalBytes) || 0) > 4 * 1024 * 1024;
          if (isTooLargeForSingleResponse) {
            const safeTitle = String(realName).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
            const manifestApiUrl = `/api/challenges?file=${encodeURIComponent(rawPath)}&manifest=1`;
            const htmlViewer = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle} — MENTIX</title>
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #071224; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; overflow: hidden; display: flex; flex-direction: column; }
  .loader-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2rem; text-align: center; }
  .card { background: rgba(15, 23, 42, 0.9); border: 2px solid #38bdf8; border-radius: 20px; padding: 2rem 2.5rem; max-width: 480px; width: 100%; box-shadow: 0 20px 60px rgba(0,0,0,0.6); }
  .bar-bg { width: 100%; height: 12px; background: rgba(255,255,255,0.1); border-radius: 999px; overflow: hidden; margin: 1.2rem 0 0.6rem; }
  .bar-fill { width: 0%; height: 100%; background: linear-gradient(90deg, #00f5d4, #3b82f6); transition: width 0.25s ease; }
  .btn { display: inline-flex; align-items: center; gap: 0.5rem; background: linear-gradient(135deg, #00f5d4, #0284c7); color: #071739; font-weight: 800; padding: 0.75rem 1.4rem; border-radius: 12px; text-decoration: none; border: none; cursor: pointer; font-size: 0.95rem; margin-top: 1rem; }
  iframe, img, video { width: 100%; height: 100%; border: none; flex: 1; background: #fff; }
  .topbar { height: 44px; background: #061122; border-bottom: 1px solid rgba(255,255,255,0.12); display: none; align-items: center; justify-content: space-between; padding: 0 1rem; font-size: 0.85rem; }
</style>
</head>
<body>
  <div id="topbar" class="topbar">
    <span style="font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">📄 ${safeTitle}</span>
    <a id="dl-top" class="btn" style="margin:0; padding:0.3rem 0.9rem; font-size:0.78rem;" download="${safeTitle}">⬇ Descargar</a>
  </div>
  <div id="stage" class="loader-wrap">
    <div class="card">
      <div style="font-size:2.4rem; margin-bottom:0.5rem;">📦</div>
      <h2 style="margin:0 0 0.4rem; font-size:1.15rem;">Cargando recurso grande...</h2>
      <div id="fname" style="font-size:0.85rem; color:#94a3b8; word-break:break-word;">${safeTitle}</div>
      <div class="bar-bg"><div id="bar" class="bar-fill"></div></div>
      <div id="status" style="font-size:0.82rem; color:#38bdf8; font-weight:600;">Conectando con Mentix Cloud...</div>
    </div>
  </div>
<script>
(async function() {
  const statusEl = document.getElementById('status');
  const barEl = document.getElementById('bar');
  const stageEl = document.getElementById('stage');
  const topbarEl = document.getElementById('topbar');
  const dlTopEl = document.getElementById('dl-top');
  try {
    const manRes = await fetch(${JSON.stringify(manifestApiUrl)});
    if (!manRes.ok) throw new Error('No se pudo leer el manifiesto');
    const man = await manRes.json();
    const parts = man.parts || [];
    const results = new Array(parts.length);
    let done = 0;
    const concurrency = 3;
    let nextIdx = 0;
    async function worker() {
      while (nextIdx < parts.length) {
        const i = nextIdx++;
        const pr = await fetch('/api/challenges?file=' + encodeURIComponent(parts[i]));
        if (!pr.ok) throw new Error('Error al descargar parte ' + (i + 1));
        results[i] = await pr.arrayBuffer();
        done++;
        const pct = Math.round((done / parts.length) * 100);
        barEl.style.width = pct + '%';
        statusEl.textContent = 'Descargando parte ' + done + ' de ' + parts.length + ' (' + pct + '%)...';
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, parts.length) }, worker));
    const mime = man.mime || 'application/octet-stream';
    const blob = new Blob(results, { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    dlTopEl.href = blobUrl;
    if (mime.includes('pdf') || mime.startsWith('text/')) {
      topbarEl.style.display = 'flex';
      stageEl.className = '';
      stageEl.style.cssText = 'flex:1; display:flex; width:100%; height:calc(100% - 44px);';
      stageEl.innerHTML = '<iframe src="' + blobUrl + '#toolbar=1&navpanes=1"></iframe>';
    } else if (mime.startsWith('image/')) {
      topbarEl.style.display = 'flex';
      stageEl.innerHTML = '<img src="' + blobUrl + '" style="max-width:95%; max-height:85vh; object-fit:contain; background:transparent;" />';
    } else if (mime.startsWith('video/')) {
      topbarEl.style.display = 'flex';
      stageEl.innerHTML = '<video controls autoplay style="max-width:95%; max-height:85vh; background:#000;"><source src="' + blobUrl + '" type="' + mime + '"></video>';
    } else if (mime.startsWith('audio/')) {
      topbarEl.style.display = 'flex';
      stageEl.innerHTML = '<audio controls autoplay src="' + blobUrl + '"></audio>';
    } else {
      stageEl.innerHTML = '<div class="card"><div style="font-size:2.6rem;">✅</div><h2 style="margin:0.4rem 0;">Recurso Listo</h2><p style="font-size:0.86rem;color:#94a3b8;">' + ${JSON.stringify(safeTitle)} + '</p><a class="btn" href="' + blobUrl + '" download="' + ${JSON.stringify(safeTitle)} + '">⬇ Descargar / Abrir Archivo</a></div>';
    }
  } catch (err) {
    statusEl.style.color = '#f87171';
    statusEl.textContent = 'No se pudo cargar el recurso: ' + (err && err.message ? err.message : 'Error de red');
  }
})();
</script>
</body>
</html>`;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            return res.status(200).send(htmlViewer);
          }

          const buffers = [];
          for (const partPath of parts) {
            const pr = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${partPath}?ref=${DATA_BRANCH}`, {
              headers: ghHeaders(),
              cache: 'no-store'
            });
            if (!pr.ok) return res.status(404).json({ error: 'Parte de archivo no encontrada' });
            const pd = await pr.json();
            let pbuf = null;
            if (pd.content) {
              pbuf = Buffer.from(pd.content.replace(/\s+/g, ''), 'base64');
            } else if (pd.download_url) {
              const rawPr = await fetch(pd.download_url, { headers: ghHeaders(), cache: 'no-store' });
              if (rawPr.ok) pbuf = Buffer.from(await rawPr.arrayBuffer());
            }
            if (pbuf) buffers.push(pbuf);
          }
          const fullBuf = Buffer.concat(buffers);
          res.setHeader('Content-Type', realContentType);
          res.setHeader('Content-Disposition', `inline; filename="${realName}"`);
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return res.status(200).send(fullBuf);
        }
      } catch (e) {}
      return res.status(404).json({ error: 'Archivo multiparte no encontrado' });
    }

    if (inMemoryImages.has(rawPath)) {
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.status(200).send(inMemoryImages.get(rawPath));
    }

    try {
      const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${rawPath}?ref=${DATA_BRANCH}`, {
        headers: ghHeaders(),
        cache: 'no-store'
      });
      if (r.ok) {
        const d = await r.json();
        let buf = null;
        if (d.content) {
          buf = Buffer.from(d.content.replace(/\s+/g, ''), 'base64');
        } else if (d.download_url) {
          const rawRes = await fetch(d.download_url, { headers: ghHeaders(), cache: 'no-store' });
          if (rawRes.ok) buf = Buffer.from(await rawRes.arrayBuffer());
        }
        if (buf && buf.length > 0) {
          if (inMemoryImages.size > 40) {
            const firstKey = inMemoryImages.keys().next().value;
            inMemoryImages.delete(firstKey);
          }
          inMemoryImages.set(rawPath, buf);
          res.setHeader('Content-Type', contentType);
          res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return res.status(200).send(buf);
        }
      }
    } catch (e) {}
    return res.status(404).json({ error: 'Archivo no encontrado' });
  }

  // 1. GET: Consultar banner global, hubs, participantes de códigos, códigos o retos
  if (req.method === 'GET' && req.query && (req.query.heroBanner || req.query.banner)) {
    const { data } = await readGitHubJsonFile(HERO_BANNER_PATH, inMemoryHeroBanner);
    if (data && data.bannerUrl) inMemoryHeroBanner = data;
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(inMemoryHeroBanner || { bannerUrl: '', style: null, updatedAt: 0 });
  }

  if (req.method === 'GET' && req.query && req.query.anticheat) {
    const { data } = await readGitHubJsonFile(ANTICHEAT_PATH, inMemoryAntiCheatAlerts || []);
    if (Array.isArray(data)) inMemoryAntiCheatAlerts = data;
    const all = Array.isArray(inMemoryAntiCheatAlerts) ? inMemoryAntiCheatAlerts : [];
    res.setHeader('Cache-Control', 'no-store');
    if (req.query.examId) {
      const targetId = String(req.query.examId).trim();
      return res.status(200).json(all.filter(a => a && String(a.examId).trim() === targetId));
    }
    return res.status(200).json(all);
  }

  if (req.method === 'GET' && req.query && req.query.users) {
    const { data } = await readGitHubJsonFile(USERS_PATH, inMemoryUsers || []);
    if (Array.isArray(data)) inMemoryUsers = data;
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json((inMemoryUsers || []).map(publicUser));
  }

  if (req.method === 'GET' && req.query && req.query.deletedUsers) {
    const { data } = await readGitHubJsonFile(DELETED_USERS_PATH, inMemoryDeletedUsers || []);
    if (Array.isArray(data)) inMemoryDeletedUsers = data;
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(inMemoryDeletedUsers || []);
  }

  if (req.method === 'GET' && req.query && (req.query.hubs || req.query.hubId)) {
    const { data } = await readGitHubJsonFile(HUBS_PATH, inMemoryHubs || {});
    if (data && typeof data === 'object') inMemoryHubs = data;
    const hubsMap = inMemoryHubs || {};
    res.setHeader('Cache-Control', 'no-store');
    if (req.query.hubId) {
      return res.status(200).json(hubsMap[String(req.query.hubId)] || null);
    }
    return res.status(200).json(hubsMap);
  }

  if (req.method === 'GET' && req.query && req.query.codeParticipants) {
    const { data } = await readGitHubJsonFile(CODE_PARTICIPANTS_PATH, inMemoryCodeParticipants || {});
    if (data && typeof data === 'object') inMemoryCodeParticipants = data;
    const map = inMemoryCodeParticipants || {};
    res.setHeader('Cache-Control', 'no-store');
    if (req.query.code) {
      const k = String(req.query.code).trim().toLowerCase().replace(/[\s\-_]/g, '');
      return res.status(200).json(Array.isArray(map[k]) ? map[k] : []);
    }
    return res.status(200).json(map);
  }

  if (req.method === 'GET' && req.query && (req.query.customCodes || req.query.codes)) {
    const { codes } = await readCustomProjectCodes(true);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(codes);
  }

  if (req.method === 'GET' && req.query && req.query.adminGroups) {
    const { data } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
    if (Array.isArray(data)) inMemoryAdminGroups = data;
    const list = Array.isArray(inMemoryAdminGroups) ? inMemoryAdminGroups : [];
    const viewer = await resolveVerifiedViewer(req);
    res.setHeader('Cache-Control', 'no-store');

    // Seguridad: Solo el Admin recibe la lista completa de configuraciones y estudiantes.
    if (viewer.verified && viewer.isAdmin) {
      return res.status(200).json({ adminGroups: list, viewerRole: 'admin' });
    }
    // Un estudiante autenticado cuyo dominio coincide con una regla ACTIVA recibe SOLO su regla y su propio registro de progreso (nunca datos de otros estudiantes ni otras instituciones).
    const fallbackAdminEmail = String(req.headers['x-mentix-email'] || '').trim().toLowerCase();
    const effectiveAdminEmail = (viewer.verified && viewer.email && viewer.role !== 'teacher') ? viewer.email : fallbackAdminEmail;
    if (effectiveAdminEmail && viewer.role !== 'teacher') {
      const matched = list.filter(g => g && g.isActive !== false && serverMatchDomain(effectiveAdminEmail, g.institutionDomain));
      const sanitized = matched.map(g => {
        const ownStudent = (Array.isArray(g.students) ? g.students : []).filter(
          s => s && String(s.email || '').trim().toLowerCase() === effectiveAdminEmail
        );
        return {
          id: g.id,
          type: 'institutional_admin',
          name: g.name,
          institutionDomain: g.institutionDomain,
          activeExamId: g.activeExamId || null,
          assignedExamIds: g.activeExamId ? [g.activeExamId] : [],
          isActive: g.isActive !== false,
          permanentAvailability: true,
          students: ownStudent,
          updatedAt: g.updatedAt || Date.now()
        };
      });
      return res.status(200).json({ adminGroups: sanitized, viewerRole: viewer.role });
    }
    // Usuarios generales / invitados: sin referencias a configuraciones institucionales
    return res.status(200).json({ adminGroups: [] });
  }

  // 🔐 Validación de acceso por backend antes de abrir o presentar cualquier cuestionario
  if (req.method === 'GET' && req.query && req.query.checkExamAccess) {
    const targetId = String(req.query.checkExamAccess || '').trim();
    const viewer = await resolveVerifiedViewer(req);
    const { data: rulesData } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
    if (Array.isArray(rulesData)) inMemoryAdminGroups = rulesData;
    const rules = Array.isArray(inMemoryAdminGroups) ? inMemoryAdminGroups : [];
    const { data: chData } = await readGitHubJsonFile(FILE_PATH, inMemoryChallenges || []);
    if (Array.isArray(chData)) inMemoryChallenges = chData;
    const allChallenges = Array.isArray(inMemoryChallenges) ? inMemoryChallenges : [];
    const exam = allChallenges.find(c => c && String(c.id || '').trim() === targetId);
    res.setHeader('Cache-Control', 'no-store');

    if (!exam) {
      return res.status(404).json({ allowed: false, error: 'Cuestionario no encontrado' });
    }
    if (viewer.verified && viewer.isAdmin) {
      return res.status(200).json({ allowed: true, challenge: exam });
    }
    const exclusiveIds = getInstitutionalExclusiveExamIds(rules);
    const isExcl = Boolean(exam.isInstitutionalExclusive || exam.accessMode === 'institutional_exclusive' || exclusiveIds.has(targetId));
    const fallbackEmail = String(req.headers['x-mentix-email'] || '').trim().toLowerCase();
    const effectiveEmail = (viewer.verified && viewer.email && viewer.role !== 'teacher') ? viewer.email : fallbackEmail;
    const activeRule = effectiveEmail
      ? getActiveRuleForEmail(effectiveEmail, rules)
      : null;

    if (isExcl) {
      if (activeRule && String(activeRule.activeExamId || '').trim() === targetId) {
        return res.status(200).json({ allowed: true, challenge: exam, rule: { id: activeRule.id, name: activeRule.name, institutionDomain: activeRule.institutionDomain } });
      }
      return res.status(403).json({ allowed: false, error: 'Acceso no autorizado: este cuestionario es de uso institucional exclusivo.' });
    }

    if (activeRule && isQuizChallengeServer(exam)) {
      return res.status(403).json({ allowed: false, error: 'Acceso restringido: tu cuenta institucional solo tiene acceso a su evaluación asignada.' });
    }

    return res.status(200).json({ allowed: true, challenge: exam });
  }

  if (req.method === 'GET' && req.query && (req.query.teacherGroups || req.query.groupCode)) {
    const { data } = await readGitHubJsonFile(TEACHER_GROUPS_PATH, inMemoryTeacherGroups || []);
    if (Array.isArray(data)) inMemoryTeacherGroups = data;
    const list = Array.isArray(inMemoryTeacherGroups) ? inMemoryTeacherGroups : [];
    res.setHeader('Cache-Control', 'no-store');
    if (req.query.groupCode) {
      const cleanCode = String(req.query.groupCode).replace(/\D/g, '').trim();
      const found = list.find(g => g && String(g.accessCode || '').replace(/\D/g, '').trim() === cleanCode) || null;
      return res.status(200).json({ group: found });
    }
    return res.status(200).json({ groups: list });
  }

  if (req.method === 'GET' && req.query && req.query.deleted) {
    const { ids } = await readDeletedIds();
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(ids);
  }

  if (req.method === 'GET') {
    const deletedNow = (await readDeletedIds()).ids;
    const viewer = await resolveVerifiedViewer(req);
    const { data: rulesData } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
    if (Array.isArray(rulesData)) inMemoryAdminGroups = rulesData;
    const rulesList = Array.isArray(inMemoryAdminGroups) ? inMemoryAdminGroups : [];
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    // A. Consultar GitHub con el token de persistencia
    try {
      const headers = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'Mentix-App'
      };
      if (GITHUB_TOKEN) {
        headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
      }

      const ghRes = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}?ref=${DATA_BRANCH}&t=${Date.now()}`, {
        headers: { ...headers, 'Cache-Control': 'no-cache' },
        cache: 'no-store'
      });

      if (ghRes.ok) {
        const ghData = await ghRes.json();
        const contentStr = await readGitHubFileContent(ghData);
        if (contentStr) {
          const challenges = JSON.parse(contentStr);
          if (Array.isArray(challenges)) {
            const visible = challenges.filter(c => !deletedNow.includes(c.id));
            inMemoryChallenges = visible;
            const filtered = filterChallengesForViewer(visible, rulesList, viewer);
            return res.status(200).json(filtered);
          }
        }
      }
    } catch (e) {
      console.warn('Error leyendo retos desde GitHub API:', e);
    }

    // B. Fallback a caché en memoria
    if (Array.isArray(inMemoryChallenges) && inMemoryChallenges.length > 0) {
      return res.status(200).json(filterChallengesForViewer(inMemoryChallenges, rulesList, viewer));
    }

    // C. Fallback a lectura local de archivo con fs si está disponible
    try {
      const fs = await import('fs');
      const path = await import('path');
      const localPath = path.join(process.cwd(), FILE_PATH);
      if (fs.existsSync(localPath)) {
        const raw = fs.readFileSync(localPath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          inMemoryChallenges = parsed;
          return res.status(200).json(filterChallengesForViewer(parsed, rulesList, viewer));
        }
      }
    } catch (errFs) {
      console.warn('Error leyendo archivo local de retos:', errFs);
    }

    return res.status(200).json([]);
  }

  // 2. POST: Guardar o actualizar un reto / proyecto público
  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

      // A00. Gestión de Alertas Antitrampa (aviso inmediato al Admin y Docente)
      if (body && body.type === 'ANTICHEAT_EVENT' && body.alert) {
        const { data } = await readGitHubJsonFile(ANTICHEAT_PATH, inMemoryAntiCheatAlerts || []);
        const list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryAntiCheatAlerts) ? [...inMemoryAntiCheatAlerts] : []);
        const a = body.alert;
        const entry = {
          id: a.id || ('ac_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
          examId: String(a.examId || ''),
          examTitle: String(a.examTitle || 'Examen'),
          studentName: String(a.studentName || 'Estudiante'),
          studentId: String(a.studentId || ''),
          reason: String(a.reason || 'Cambio de pestaña / ventana detectado'),
          action: String(a.action || 'ANNULLED'),
          violationsCount: Number(a.violationsCount) || 1,
          maxViolations: Number(a.maxViolations) || 1,
          pin: String(a.pin || 'SOLO'),
          timestamp: a.timestamp || Date.now()
        };
        list.unshift(entry);
        const trimmed = list.slice(0, 250);
        inMemoryAntiCheatAlerts = trimmed;
        await writeGitHubJsonFile(ANTICHEAT_PATH, trimmed, `chore(anticheat): alerta en "${entry.examTitle.slice(0, 32)}" [skip ci]`);
        return res.status(200).json({ success: true, alert: entry, total: trimmed.length });
      }

      if (body && body.type === 'CLEAR_ANTICHEAT') {
        const { data } = await readGitHubJsonFile(ANTICHEAT_PATH, inMemoryAntiCheatAlerts || []);
        const list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryAntiCheatAlerts) ? [...inMemoryAntiCheatAlerts] : []);
        const targetExamId = body.examId ? String(body.examId).trim() : '';
        const remaining = targetExamId ? list.filter(a => a && String(a.examId).trim() !== targetExamId) : [];
        inMemoryAntiCheatAlerts = remaining;
        await writeGitHubJsonFile(ANTICHEAT_PATH, remaining, `chore(anticheat): limpiar alertas [skip ci]`);
        return res.status(200).json({ success: true, total: remaining.length });
      }

      // A00-ADMIN. Gestión de Acceso Institucional por Dominio (exclusivo de Administrador)
      if (body && body.type === 'SAVE_ADMIN_GROUP' && body.group && body.group.id) {
        const viewer = await resolveVerifiedViewer(req);
        let isAllowedAdmin = Boolean(viewer.verified && viewer.isAdmin);
        if (!isAllowedAdmin) {
          const fallbackEmail = String(req.headers['x-mentix-email'] || '').trim().toLowerCase();
          if (fallbackEmail) {
            const { data: usersData } = await readGitHubJsonFile(USERS_PATH, inMemoryUsers || []);
            const uList = Array.isArray(usersData) ? usersData : (Array.isArray(inMemoryUsers) ? inMemoryUsers : []);
            const foundAdmin = uList.find(u => u && String(u.email || '').trim().toLowerCase() === fallbackEmail);
            if (foundAdmin && ['admin', 'administrador'].includes(String(foundAdmin.role || '').toLowerCase().trim())) {
              isAllowedAdmin = true;
            }
          }
        }
        if (!isAllowedAdmin) {
          return res.status(403).json({ error: 'Acceso denegado: solo el administrador puede configurar dominios institucionales.' });
        }
        const { data } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
        const list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryAdminGroups) ? [...inMemoryAdminGroups] : []);
        const rawG = body.group;
        const cleanDomain = String(rawG.institutionDomain || '').trim().toLowerCase();
        const normalizedDomain = cleanDomain ? (cleanDomain.startsWith('@') ? cleanDomain : '@' + cleanDomain) : '';
        const singleExamId = rawG.activeExamId ? String(rawG.activeExamId).trim() : null;
        const g = {
          ...rawG,
          type: 'institutional_admin',
          institutionDomain: normalizedDomain,
          activeExamId: singleExamId,
          assignedExamIds: singleExamId ? [singleExamId] : [],
          isActive: rawG.isActive !== false,
          permanentAvailability: true,
          scheduledAt: ''
        };
        const idx = list.findIndex(x => x && x.id === g.id);
        if (idx >= 0) {
          const existingStudents = Array.isArray(list[idx].students) ? list[idx].students : [];
          const incomingStudents = Array.isArray(g.students) ? g.students : [];
          const mergedMap = new Map();
          existingStudents.forEach(s => { if (s) mergedMap.set((s.email || s.id || s.name || '').toLowerCase(), s); });
          incomingStudents.forEach(s => {
            if (!s) return;
            const k = (s.email || s.id || s.name || '').toLowerCase();
            const prev = mergedMap.get(k);
            mergedMap.set(k, prev ? {
              ...prev,
              ...s,
              completed: Boolean(prev.completed || s.completed),
              score: Math.max(Number(prev.score || 0), Number(s.score || 0)),
              accuracy: Math.max(Number(prev.accuracy || 0), Number(s.accuracy || 0)),
              attemptsCount: Math.max(Number(prev.attemptsCount || 0), Number(s.attemptsCount || 0)),
              xpEarned: Math.max(Number(prev.xpEarned || 0), Number(s.xpEarned || 0)),
              completedAt: s.completedAt || prev.completedAt || ''
            } : s);
          });
          list[idx] = { ...list[idx], ...g, students: Array.from(mergedMap.values()), updatedAt: Date.now() };
        } else {
          list.unshift({ ...g, updatedAt: Date.now() });
        }
        inMemoryAdminGroups = list;
        await writeGitHubJsonFile(ADMIN_GROUPS_PATH, list, `chore(admin-groups): guardar acceso institucional "${g.name || g.id}"`);
        await syncChallengesInstitutionalMetadata(list);
        return res.status(200).json({ success: true, group: idx >= 0 ? list[idx] : list[0], adminGroups: list });
      }

      if (body && body.type === 'TOGGLE_ADMIN_GROUP' && body.groupId) {
        const viewer = await resolveVerifiedViewer(req);
        if (!viewer.verified || !viewer.isAdmin) {
          return res.status(403).json({ error: 'Acceso denegado: solo el administrador puede activar o desactivar accesos institucionales.' });
        }
        const { data } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
        const list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryAdminGroups) ? [...inMemoryAdminGroups] : []);
        const idx = list.findIndex(g => g && String(g.id) === String(body.groupId));
        if (idx < 0) return res.status(404).json({ error: 'Configuración institucional no encontrada' });
        const nextActive = typeof body.isActive === 'boolean' ? body.isActive : (list[idx].isActive === false);
        list[idx] = { ...list[idx], isActive: nextActive, updatedAt: Date.now() };
        inMemoryAdminGroups = list;
        await writeGitHubJsonFile(ADMIN_GROUPS_PATH, list, `chore(admin-groups): ${nextActive ? 'activar' : 'desactivar'} "${list[idx].name || body.groupId}"`);
        await syncChallengesInstitutionalMetadata(list);
        return res.status(200).json({ success: true, group: list[idx], adminGroups: list });
      }

      if (body && body.type === 'SET_EXAM_VISIBILITY' && body.examId) {
        const viewer = await resolveVerifiedViewer(req);
        if (!viewer.verified || !viewer.isAdmin) {
          return res.status(403).json({ error: 'Acceso denegado: solo el administrador puede cambiar la visibilidad del cuestionario.' });
        }
        const targetExamId = String(body.examId).trim();
        const isExcl = Boolean(body.isInstitutionalExclusive);
        let domain = String(body.institutionDomain || '').trim().toLowerCase();
        if (domain && !domain.startsWith('@')) domain = '@' + domain;
        const groupName = String(body.groupName || '').trim();

        const { data } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
        let list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryAdminGroups) ? [...inMemoryAdminGroups] : []);

        if (isExcl) {
          if (!domain) return res.status(400).json({ error: 'Debes indicar un dominio institucional autorizado (ej: @outlook.com).' });
          // Quitar este examen de cualquier otra regla previa y asociarlo únicamente a este dominio
          list = list.map(r => (r && String(r.activeExamId || '') === targetExamId && String(r.institutionDomain || '').toLowerCase() !== domain)
            ? { ...r, activeExamId: null, assignedExamIds: [], updatedAt: Date.now() }
            : r);
          const existingIdx = list.findIndex(r => r && String(r.institutionDomain || '').toLowerCase() === domain);
          if (existingIdx >= 0) {
            list[existingIdx] = {
              ...list[existingIdx],
              name: groupName || list[existingIdx].name || domain.replace(/^@/, '').toUpperCase(),
              activeExamId: targetExamId,
              assignedExamIds: [targetExamId],
              isActive: true,
              permanentAvailability: true,
              updatedAt: Date.now()
            };
          } else {
            list.unshift({
              id: 'adm_grp_' + Date.now(),
              type: 'institutional_admin',
              name: groupName || domain.replace(/^@/, '').toUpperCase(),
              institutionDomain: domain,
              activeExamId: targetExamId,
              assignedExamIds: [targetExamId],
              isActive: true,
              permanentAvailability: true,
              scheduledAt: '',
              students: [],
              createdBy: viewer.email || 'Admin',
              createdAt: Date.now(),
              updatedAt: Date.now()
            });
          }
        } else {
          // Volver público: desasociar este cuestionario de reglas institucionales
          list = list.map(r => (r && String(r.activeExamId || '') === targetExamId)
            ? { ...r, activeExamId: null, assignedExamIds: [], updatedAt: Date.now() }
            : r);
        }

        inMemoryAdminGroups = list;
        await writeGitHubJsonFile(ADMIN_GROUPS_PATH, list, `chore(institutional): visibilidad de examen ${targetExamId}`);
        await syncChallengesInstitutionalMetadata(list);
        return res.status(200).json({ success: true, adminGroups: list });
      }

      if (body && body.type === 'DELETE_ADMIN_GROUP' && body.groupId) {
        const viewer = await resolveVerifiedViewer(req);
        if (!viewer.verified || !viewer.isAdmin) {
          return res.status(403).json({ error: 'Acceso denegado: solo el administrador puede eliminar configuraciones institucionales.' });
        }
        const { data } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
        const list = (Array.isArray(data) ? data : (Array.isArray(inMemoryAdminGroups) ? inMemoryAdminGroups : [])).filter(g => g && g.id !== body.groupId);
        inMemoryAdminGroups = list;
        await writeGitHubJsonFile(ADMIN_GROUPS_PATH, list, `chore(admin-groups): eliminar acceso institucional "${body.groupId}"`);
        await syncChallengesInstitutionalMetadata(list);
        return res.status(200).json({ success: true, adminGroups: list });
      }

      if (body && body.type === 'SYNC_ADMIN_GROUP_STUDENT' && body.groupId && body.student) {
        const viewer = await resolveVerifiedViewer(req);
        if (!viewer.verified || !viewer.email) {
          return res.status(401).json({ error: 'Sesión no verificada.' });
        }
        const { data } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
        const list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryAdminGroups) ? [...inMemoryAdminGroups] : []);
        const idx = list.findIndex(g => g && String(g.id) === String(body.groupId));
        if (idx < 0) return res.status(404).json({ error: 'Configuración institucional no encontrada' });
        const grp = { ...list[idx] };

        // Seguridad: Verificar que el correo verificado del usuario corresponde al dominio autorizado y la regla está activa
        if (!viewer.isAdmin) {
          if (grp.isActive === false) {
            return res.status(403).json({ error: 'Este acceso institucional se encuentra desactivado.' });
          }
          if (!serverMatchDomain(viewer.email, grp.institutionDomain)) {
            return res.status(403).json({ error: 'Acceso no autorizado: tu correo electrónico no pertenece al dominio institucional autorizado.' });
          }
        }

        const students = Array.isArray(grp.students) ? [...grp.students] : [];
        const stEmail = viewer.isAdmin ? String(body.student.email || viewer.email).toLowerCase().trim() : viewer.email;
        const stId = viewer.isAdmin ? String(body.student.id || viewer.id).trim() : (viewer.id || String(body.student.id || '').trim());
        const existingIdx = students.findIndex(s => s && ((stEmail && String(s.email || '').toLowerCase().trim() === stEmail) || (stId && String(s.id || '').trim() === stId)));
        const prev = existingIdx >= 0 ? students[existingIdx] : {};
        const merged = {
          ...prev,
          ...body.student,
          id: prev.id || stId || ('st_' + Date.now()),
          email: stEmail,
          name: body.student.name || prev.name || 'Estudiante',
          avatar: body.student.avatar || prev.avatar || '🎓',
          completed: Boolean(body.student.completed || prev.completed),
          score: Math.max(Number(prev.score || 0), Number(body.student.score || 0)),
          accuracy: Math.max(Number(prev.accuracy || 0), Number(body.student.accuracy || 0)),
          attemptsCount: Math.max(Number(prev.attemptsCount || 0), Number(body.student.attemptsCount || 0)),
          xpEarned: Math.max(Number(prev.xpEarned || 0), Number(body.student.xpEarned || 0)),
          completedAt: body.student.completedAt || prev.completedAt || '',
          lastSeenAt: Date.now()
        };
        if (existingIdx >= 0) students[existingIdx] = merged;
        else students.push(merged);
        grp.students = students;
        grp.updatedAt = Date.now();
        list[idx] = grp;
        inMemoryAdminGroups = list;
        await writeGitHubJsonFile(ADMIN_GROUPS_PATH, list, `chore(admin-groups): progreso alumno "${merged.name}" en "${grp.name}"`);
        return res.status(200).json({ success: true, student: merged });
      }

      // A00. Gestión de Grupos Docentes 3D (creación, edición, borrado e inscripción por código)
      if (body && body.type === 'SAVE_TEACHER_GROUP' && body.group && body.group.id) {
        const { data } = await readGitHubJsonFile(TEACHER_GROUPS_PATH, inMemoryTeacherGroups || []);
        const list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryTeacherGroups) ? [...inMemoryTeacherGroups] : []);
        const g = body.group;
        const idx = list.findIndex(x => x && x.id === g.id);
        if (idx >= 0) {
          // Conservar estudiantes que ya se unieron desde otros dispositivos si no vienen completos
          const existingStudents = Array.isArray(list[idx].students) ? list[idx].students : [];
          const incomingStudents = Array.isArray(g.students) ? g.students : [];
          const mergedMap = new Map();
          existingStudents.forEach(s => { if (s && (s.id || s.name)) mergedMap.set(String(s.id || s.name).toLowerCase(), s); });
          incomingStudents.forEach(s => { if (s && (s.id || s.name)) mergedMap.set(String(s.id || s.name).toLowerCase(), s); });
          list[idx] = { ...list[idx], ...g, students: Array.from(mergedMap.values()), updatedAt: Date.now() };
        } else {
          list.unshift({ ...g, updatedAt: Date.now() });
        }
        inMemoryTeacherGroups = list;
        await writeGitHubJsonFile(TEACHER_GROUPS_PATH, list, `chore(groups): guardar grupo "${g.name || g.id}" [skip ci]`);
        return res.status(200).json({ success: true, group: idx >= 0 ? list[idx] : list[0], groups: list });
      }

      if (body && body.type === 'DELETE_TEACHER_GROUP' && body.groupId) {
        const { data } = await readGitHubJsonFile(TEACHER_GROUPS_PATH, inMemoryTeacherGroups || []);
        const list = (Array.isArray(data) ? data : (Array.isArray(inMemoryTeacherGroups) ? inMemoryTeacherGroups : [])).filter(g => g && g.id !== body.groupId);
        inMemoryTeacherGroups = list;
        await writeGitHubJsonFile(TEACHER_GROUPS_PATH, list, `chore(groups): eliminar grupo "${body.groupId}" [skip ci]`);
        return res.status(200).json({ success: true, groups: list });
      }

      if (body && body.type === 'JOIN_TEACHER_GROUP' && (body.groupId || body.accessCode) && body.student) {
        const { data } = await readGitHubJsonFile(TEACHER_GROUPS_PATH, inMemoryTeacherGroups || []);
        const list = Array.isArray(data) ? [...data] : (Array.isArray(inMemoryTeacherGroups) ? [...inMemoryTeacherGroups] : []);
        const cleanCode = String(body.accessCode || '').replace(/\D/g, '').trim();
        const idx = list.findIndex(g => g && ((body.groupId && g.id === body.groupId) || (cleanCode && String(g.accessCode || '').replace(/\D/g, '').trim() === cleanCode)));
        if (idx < 0) {
          return res.status(404).json({ error: 'Grupo no encontrado' });
        }
        const grp = { ...list[idx] };
        const students = Array.isArray(grp.students) ? [...grp.students] : [];
        const stName = String(body.student.name || 'Estudiante').trim();
        const stId = body.student.id || ('st_' + Date.now());
        const existingIdx = students.findIndex(s => s && ((s.id && s.id === stId) || String(s.name || '').toLowerCase() === stName.toLowerCase()));
        const stObj = {
          id: existingIdx >= 0 ? students[existingIdx].id : stId,
          name: stName,
          avatar: body.student.avatar || '🦊',
          points: existingIdx >= 0 ? (students[existingIdx].points || 0) : (parseInt(body.student.points) || 0),
          played: existingIdx >= 0 ? (students[existingIdx].played || 0) : 0,
          joinedAt: Date.now()
        };
        if (existingIdx >= 0) {
          students[existingIdx] = { ...students[existingIdx], ...stObj };
        } else {
          students.push(stObj);
        }
        grp.students = students;
        grp.studentsCount = Math.max(parseInt(grp.studentsCount) || 0, students.length);
        list[idx] = grp;
        inMemoryTeacherGroups = list;
        await writeGitHubJsonFile(TEACHER_GROUPS_PATH, list, `chore(groups): alumno "${stName}" unido al grupo "${grp.name}" [skip ci]`);
        return res.status(200).json({ success: true, group: grp, student: stObj });
      }

      // A0. Subida y almacenamiento permanente de imágenes dentro del mismo proyecto y BD (data/uploads/<projectId>/...)
      if (body && body.type === 'UPLOAD_PROJECT_IMAGE' && body.dataUrl) {
        const dataUrl = String(body.dataUrl || '').trim();
        const m = dataUrl.match(/^data:(image\/(jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
        if (!m) {
          return res.status(400).json({ error: 'Formato de imagen no válido (se requiere data:image/...;base64,...)' });
        }
        const rawExt = m[2].toLowerCase() === 'jpeg' ? 'jpg' : m[2].toLowerCase();
        const b64Clean = m[3].replace(/\s+/g, '');
        const safeProj = String(body.projectId || 'general').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64) || 'general';
        const safeSlot = String(body.slot || 'img').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 32) || 'img';
        const filePath = `data/uploads/${safeProj}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${safeSlot}.${rawExt}`;

        const buf = Buffer.from(b64Clean, 'base64');
        if (buf.length > 3500000) {
          return res.status(413).json({ error: 'Imagen demasiado grande (máx 3.5 MB)' });
        }

        let persisted = false;
        if (GITHUB_TOKEN) {
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const ghPut = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}`, {
                method: 'PUT',
                headers: { ...ghHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  message: `chore(media): subir imagen ${safeProj}/${safeSlot} [skip ci]`,
                  content: b64Clean,
                  branch: DATA_BRANCH
                })
              });
              if (ghPut.ok) { persisted = true; break; }
            } catch (e) {}
            await new Promise(r => setTimeout(r, 400));
          }
        }

        if (persisted) {
          if (inMemoryImages.size > 40) {
            const firstKey = inMemoryImages.keys().next().value;
            inMemoryImages.delete(firstKey);
          }
          inMemoryImages.set(filePath, buf);
          const encodedSegments = filePath.split('/').map(s => encodeURIComponent(s)).join('/');
          const publicUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${DATA_BRANCH}/${encodedSegments}`;
          return res.status(200).json({ success: true, persisted: true, path: filePath, url: publicUrl });
        }
        return res.status(200).json({ success: false, persisted: false });
      }

      // A0b. Subida y almacenamiento permanente de documentos (PDF, Word, Excel, PPT, TXT, CSV, ZIP) en la BD (data/uploads/<projectId>/...)
      if (body && body.type === 'UPLOAD_PROJECT_FILE' && body.dataUrl) {
        const dataUrl = String(body.dataUrl || '').trim();
        const m = dataUrl.match(/^data:([a-zA-Z0-9.+\-\/]+);base64,([A-Za-z0-9+/=\s]+)$/i);
        if (!m) {
          return res.status(400).json({ error: 'Formato de archivo no válido (se requiere data:...;base64,...)' });
        }
        const mime = m[1].toLowerCase();
        const b64Clean = m[2].replace(/\s+/g, '');
        const rawFileName = String(body.fileName || 'documento.pdf').trim();
        const extFromName = (rawFileName.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        const mimeToExt = {
          'application/pdf': 'pdf',
          'application/msword': 'doc',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
          'application/vnd.ms-excel': 'xls',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
          'application/vnd.ms-powerpoint': 'ppt',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
          'text/plain': 'txt',
          'text/csv': 'csv',
          'text/markdown': 'md',
          'application/zip': 'zip',
          'application/x-zip-compressed': 'zip',
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
          'image/gif': 'gif'
        };
        const allowedExts = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'md', 'zip', 'rar', '7z', 'mp4', 'webm', 'ogg', 'mov', 'mp3', 'wav', 'svg', 'json', 'html', 'jpg', 'jpeg', 'png', 'webp', 'gif']);
        let ext = mimeToExt[mime] || extFromName || 'pdf';
        if (ext === 'jpeg') ext = 'jpg';
        if (!allowedExts.has(ext)) {
          return res.status(400).json({ error: 'Extensión de documento no permitida' });
        }
        const safeProj = String(body.projectId || 'general').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64) || 'general';
        const baseName = rawFileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 40) || 'doc';
        const filePath = `data/uploads/${safeProj}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${baseName}.${ext}`;

        const buf = Buffer.from(b64Clean, 'base64');
        if (buf.length > 4200000) {
          return res.status(413).json({ error: 'Archivo demasiado grande para subida directa (máx 4.2 MB)' });
        }

        let persisted = false;
        if (GITHUB_TOKEN) {
          for (let attempt = 0; attempt < 5; attempt++) {
            try {
              const ghPut = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${filePath}`, {
                method: 'PUT',
                headers: { ...ghHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  message: `chore(docs): subir documento ${safeProj}/${baseName}.${ext} [skip ci]`,
                  content: b64Clean,
                  branch: DATA_BRANCH
                })
              });
              if (ghPut.ok) { persisted = true; break; }
            } catch (e) {}
            await new Promise(r => setTimeout(r, 600 + attempt * 500));
          }
        }

        if (persisted) {
          if (inMemoryImages.size > 40) {
            const firstKey = inMemoryImages.keys().next().value;
            inMemoryImages.delete(firstKey);
          }
          inMemoryImages.set(filePath, buf);
          const encodedSegments = filePath.split('/').map(s => encodeURIComponent(s)).join('/');
          const publicUrl = `https://raw.githubusercontent.com/${GITHUB_REPO}/${DATA_BRANCH}/${encodedSegments}`;
          return res.status(200).json({ success: true, persisted: true, path: filePath, url: publicUrl });
        }
        return res.status(200).json({ success: false, persisted: false });
      }

      // A0c. Subida por partes (chunks) para documentos pesados/muy largos (> 3 MB, sin límite práctico)
      if (body && body.type === 'UPLOAD_PROJECT_FILE_CHUNK' && body.uploadId && body.chunkBase64) {
        const safeProj = String(body.projectId || 'general').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64) || 'general';
        const safeUploadId = String(body.uploadId || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64);
        const partIndex = Math.max(0, parseInt(body.partIndex, 10) || 0);
        const totalParts = Math.max(1, parseInt(body.totalParts, 10) || 1);
        const rawFileName = String(body.fileName || 'documento.pdf').trim();
        const ext = (rawFileName.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '') || 'pdf';
        const allowedExts = new Set(['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'md', 'zip', 'rar', '7z', 'mp4', 'webm', 'ogg', 'mov', 'mp3', 'wav', 'svg', 'json', 'html', 'jpg', 'jpeg', 'png', 'webp', 'gif']);
        if (!allowedExts.has(ext)) {
          return res.status(400).json({ error: 'Extensión de documento no permitida' });
        }
        const b64Clean = String(body.chunkBase64 || '').replace(/\s+/g, '');
        const partPath = `data/uploads/${safeProj}/chunks/${safeUploadId}_part_${String(partIndex).padStart(4, '0')}.bin`;

        let partSaved = false;
        if (GITHUB_TOKEN) {
          for (let attempt = 0; attempt < 5; attempt++) {
            try {
              const ghPut = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${partPath}`, {
                method: 'PUT',
                headers: { ...ghHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  message: `chore(docs): subir parte ${partIndex + 1}/${totalParts} de ${rawFileName} [skip ci]`,
                  content: b64Clean,
                  branch: DATA_BRANCH
                })
              });
              if (ghPut.ok) { partSaved = true; break; }
            } catch (e) {}
            await new Promise(r => setTimeout(r, 500 + attempt * 400));
          }
        }
        if (!partSaved) {
          return res.status(500).json({ success: false, error: 'No se pudo guardar parte del documento' });
        }

        // Si es la última parte, crear el manifiesto .parts.json con todas las rutas
        if (partIndex === totalParts - 1) {
          const baseName = rawFileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 40) || 'doc';
          const manifestPath = `data/uploads/${safeProj}/${safeUploadId}_${baseName}.${ext}.parts.json`;
          const parts = [];
          for (let p = 0; p < totalParts; p++) {
            parts.push(`data/uploads/${safeProj}/chunks/${safeUploadId}_part_${String(p).padStart(4, '0')}.bin`);
          }
          const manifestObj = {
            fileName: rawFileName,
            ext,
            mime: String(body.mime || ''),
            totalParts,
            totalBytes: Number(body.totalBytes) || 0,
            parts,
            createdAt: new Date().toISOString()
          };
          const manSaved = await writeGitHubJsonFile(manifestPath, manifestObj, `chore(docs): finalizar documento multiparte ${rawFileName}`);
          if (manSaved) {
            const publicUrl = `https://mentix-beta.vercel.app/api/challenges?file=${encodeURIComponent(manifestPath)}`;
            return res.status(200).json({ success: true, completed: true, persisted: true, path: manifestPath, url: publicUrl });
          }
          return res.status(500).json({ success: false, error: 'No se pudo guardar el manifiesto del documento' });
        }

        return res.status(200).json({ success: true, completed: false, partIndex, totalParts });
      }

      // A. Soporte para actualización y persistencia mundial del banner principal (Hero de Proyectos) + encuadre
      if (body && (body.type === 'GLOBAL_HERO_BANNER' || body.target === 'hero') && (body.bannerUrl || body.style)) {
        const { data: prevBanner } = await readGitHubJsonFile(HERO_BANNER_PATH, inMemoryHeroBanner || {});
        const prevTs = Number((prevBanner && prevBanner.updatedAt) || 0);
        const incomingTs = Number(body.updatedAt || 0);
        // Si llega un timestamp antiguo por un reintento retardado, no sobrescribir el banner más reciente
        if (prevTs > 0 && incomingTs > 0 && incomingTs < prevTs) {
          return res.status(200).json({ success: true, ignoredStale: true, target: 'hero', bannerUrl: prevBanner.bannerUrl, style: prevBanner.style, updatedAt: prevTs, persisted: true });
        }
        const cleanBanner = body.bannerUrl ? String(body.bannerUrl).trim() : (prevBanner && prevBanner.bannerUrl ? String(prevBanner.bannerUrl).trim() : '');
        const cleanStyle = (body.style && typeof body.style === 'object') ? body.style : (prevBanner && prevBanner.style ? prevBanner.style : null);
        const nowTs = Math.max(incomingTs || 0, Date.now(), prevTs + 1);
        const bannerPayload = {
          bannerUrl: cleanBanner,
          style: cleanStyle,
          updatedAt: nowTs
        };
        inMemoryHeroBanner = bannerPayload;
        const savedDedicated = await writeGitHubJsonFile(HERO_BANNER_PATH, bannerPayload, 'chore(data): actualizar banner principal global');

        return res.status(200).json({ success: true, target: 'hero', bannerUrl: cleanBanner, style: cleanStyle, updatedAt: nowTs, persisted: savedDedicated });
      }

      // A1d. Eliminacion definitiva de una cuenta por el Administrador
      if (body && body.type === 'USER_DELETE' && (body.userId || body.email)) {
        const idKey = String(body.userId || '').trim();
        const emailKey = String(body.email || '').trim().toLowerCase();
        const { data: prevUsers } = await readGitHubJsonFile(USERS_PATH, inMemoryUsers || []);
        const list = Array.isArray(prevUsers) ? [...prevUsers] : [];
        const filtered = list.filter(x => {
          if (!x) return false;
          if (idKey && String(x.id || '') === idKey) return false;
          if (emailKey && String(x.email || '').toLowerCase() === emailKey) return false;
          return true;
        });
        inMemoryUsers = filtered;
        const persistedUsers = await writeGitHubJsonFile(USERS_PATH, filtered, `chore(data): eliminar cuenta ${emailKey || idKey}`);

        const { data: prevDel } = await readGitHubJsonFile(DELETED_USERS_PATH, inMemoryDeletedUsers || []);
        const delList = Array.isArray(prevDel) ? [...prevDel] : [];
        const nowIso = new Date().toISOString();
        const delIdx = delList.findIndex(d => d && ((idKey && d.id === idKey) || (emailKey && String(d.email || '').toLowerCase() === emailKey)));
        const delRec = { id: idKey, email: emailKey, deletedAt: nowIso };
        if (delIdx >= 0) delList[delIdx] = delRec;
        else delList.push(delRec);
        inMemoryDeletedUsers = delList;
        await writeGitHubJsonFile(DELETED_USERS_PATH, delList, `chore(data): registrar cuenta eliminada ${emailKey || idKey}`);
        return res.status(200).json({ success: true, persisted: persistedUsers, deleted: delRec });
      }

      // A1c. Inicio de sesion desde cualquier dispositivo con una cuenta del registro global
      if (body && body.type === 'USER_LOGIN' && (body.email || body.identifier) && body.hash) {
        const { data: usersNow } = await readGitHubJsonFile(USERS_PATH, inMemoryUsers || []);
        const arr = Array.isArray(usersNow) ? usersNow : [];
        const em = String(body.email || body.identifier || '').trim().toLowerCase();
        const found = arr.find(x => x && (
          String(x.email || '').trim().toLowerCase() === em ||
          String(x.username || '').trim().toLowerCase() === em
        ));
        if (!found || !found.pwd) return res.status(404).json({ success: false, error: 'not_found' });
        if (found.pwd !== sealPwd(body.hash)) return res.status(401).json({ success: false, error: 'bad_password' });
        // Si esta bloqueada, devolvemos el usuario con isBlocked: true para que siga "presente" pero sin poder hacer nada
        return res.status(200).json({ success: true, user: publicUser(found), authToken: signSessionToken(found) });
      }

      // A1b. Registro global de cuentas de Mentix (para que el Admin vea a TODAS las personas registradas con su animal)
      if (body && body.type === 'USER_SYNC' && body.user && typeof body.user === 'object') {
        const u = body.user;
        const emailKey = String(u.email || '').trim().toLowerCase();
        const idKey = String(u.id || '').trim();
        if (!emailKey && !idKey) return res.status(400).json({ error: 'Usuario sin id ni correo' });
        if (u.isGuest || /^guest_/.test(idKey)) return res.status(200).json({ success: true, skipped: true });
        const { data: prevUsers } = await readGitHubJsonFile(USERS_PATH, inMemoryUsers || []);
        const list = Array.isArray(prevUsers) ? [...prevUsers] : [];
        const idx = list.findIndex(x => x && ((emailKey && String(x.email || '').toLowerCase() === emailKey) || (idKey && x.id === idKey)));

        // Evitar que un navegador desactualizado resucite una cuenta eliminada por el Admin
        const { data: prevDel } = await readGitHubJsonFile(DELETED_USERS_PATH, inMemoryDeletedUsers || []);
        const delList = Array.isArray(prevDel) ? [...prevDel] : [];
        const delMatch = delList.find(d => d && ((idKey && d.id === idKey) || (emailKey && String(d.email || '').toLowerCase() === emailKey)));
        if (delMatch && idx < 0) {
          if (body.isNewRegistration) {
            // El usuario está creando una cuenta nueva tras ser eliminado -> quitarlo de eliminados
            const nextDel = delList.filter(d => d && !( (idKey && d.id === idKey) || (emailKey && String(d.email || '').toLowerCase() === emailKey) ));
            inMemoryDeletedUsers = nextDel;
            await writeGitHubJsonFile(DELETED_USERS_PATH, nextDel, `chore(data): re-registro de ${emailKey || idKey}`);
          } else {
            return res.status(200).json({ success: false, deleted: true });
          }
        }
        const nowIso = new Date().toISOString();
        const clean = {
          id: idKey || ('user_' + Date.now()),
          name: String(u.name || '').slice(0, 80),
          username: String(u.username || '').slice(0, 60),
          email: emailKey,
          avatar: String(u.avatar || '').slice(0, 2000),
          role: ['admin', 'teacher', 'student'].includes(u.role) ? u.role : 'student',
          xp: Number(u.xp) || 0,
          level: Number(u.level) || 1,
          levelName: String(u.levelName || '').slice(0, 40),
          institution: String(u.institution || '').slice(0, 80),
          provider: u.provider ? String(u.provider).slice(0, 20) : undefined,
          isBlocked: !!u.isBlocked,
          lastLoginAt: nowIso
        };
        const sealed = body.passwordHash ? sealPwd(body.passwordHash) : '';
        const existingToken = parseSessionToken(req);
        let issueTokenFor = null;
        if (idx >= 0) {
          const prev = list[idx];
          if (sealed && !prev.pwd) clean.pwd = sealed;
          const verifiedProof = !prev.pwd || (sealed && prev.pwd === sealed) || (existingToken && existingToken.email === emailKey);
          if (verifiedProof) issueTokenFor = { ...prev, ...clean, role: body.adminUpdate ? clean.role : (prev.role || clean.role) };
          // Solo el Admin puede cambiar rol / bloqueo de una cuenta ya registrada
          if (!body.adminUpdate) {
            clean.role = prev.role || clean.role;
            clean.isBlocked = !!prev.isBlocked;
          }
          // Evitar commits repetitivos a GitHub si no cambiaron los datos reales del usuario
          const sameData =
            prev.name === clean.name &&
            prev.username === clean.username &&
            prev.email === clean.email &&
            prev.avatar === clean.avatar &&
            prev.role === clean.role &&
            Number(prev.xp || 0) === clean.xp &&
            Number(prev.level || 1) === clean.level &&
            !!prev.isBlocked === clean.isBlocked &&
            (!clean.pwd || prev.pwd === clean.pwd);
          if (sameData) {
            return res.status(200).json({
              success: true,
              persisted: true,
              unchanged: true,
              ...(issueTokenFor ? { authToken: signSessionToken(issueTokenFor) } : {})
            });
          }
          list[idx] = { ...prev, ...clean, createdAt: prev.createdAt || nowIso };
        } else {
          if (sealed) clean.pwd = sealed;
          list.push({ ...clean, createdAt: nowIso });
          issueTokenFor = clean;
        }
        inMemoryUsers = list;
        const persisted = await writeGitHubJsonFile(USERS_PATH, list, `chore(data): cuenta ${clean.username || clean.email}`);

        // Si el avatar cambió, propagar también a miembros en grupos institucionales para que todos vean el nuevo avatar
        if (clean.avatar) {
          try {
            const { data: prevGroups } = await readGitHubJsonFile(ADMIN_GROUPS_PATH, inMemoryAdminGroups || []);
            if (Array.isArray(prevGroups) && prevGroups.length > 0) {
              let groupsChanged = false;
              const nextGroups = prevGroups.map(g => {
                if (!g || !Array.isArray(g.members)) return g;
                let memChanged = false;
                const nextMembers = g.members.map(m => {
                  if (!m) return m;
                  const match = (idKey && String(m.id || '').trim() === idKey) || (emailKey && String(m.email || '').trim().toLowerCase() === emailKey);
                  if (match && m.avatar !== clean.avatar) {
                    memChanged = true;
                    groupsChanged = true;
                    return { ...m, avatar: clean.avatar };
                  }
                  return m;
                });
                return memChanged ? { ...g, members: nextMembers } : g;
              });
              if (groupsChanged) {
                inMemoryAdminGroups = nextGroups;
                await writeGitHubJsonFile(ADMIN_GROUPS_PATH, nextGroups, `chore(data): avatar actualizado para ${clean.username || clean.email}`);
              }
            }
          } catch (e) {}
        }

        return res.status(200).json({
          success: true,
          persisted,
          ...(issueTokenFor ? { authToken: signSessionToken(issueTokenFor) } : {})
        });
      }

      // A2. Sincronización global de miembros y solicitudes de ProjectHub (Detalles)
      if (body && body.type === 'PROJECT_HUB_SYNC' && body.projectId) {
        const pid = String(body.projectId).trim();
        const { data: prevMap } = await readGitHubJsonFile(HUBS_PATH, inMemoryHubs || {});
        const hubsMap = (prevMap && typeof prevMap === 'object') ? { ...prevMap } : {};
        hubsMap[pid] = {
          projectId: pid,
          members: Array.isArray(body.members) ? body.members : [],
          joinRequests: Array.isArray(body.joinRequests) ? body.joinRequests : [],
          ratings: Array.isArray(body.ratings) ? body.ratings : [],
          updatedAt: Number(body.updatedAt || Date.now())
        };
        inMemoryHubs = hubsMap;
        const persisted = await writeGitHubJsonFile(HUBS_PATH, hubsMap, `chore(data): sincronizar miembros del proyecto ${pid}`);
        return res.status(200).json({ success: true, persisted, hub: hubsMap[pid] });
      }

      // A3. Sincronización global de participantes y progreso en códigos de proyecto (📊 Detalles)
      if (body && body.type === 'CODE_PARTICIPANTS_SYNC' && body.normCode && body.entry) {
        const normCode = String(body.normCode).trim().toLowerCase().replace(/[\s\-_]/g, '');
        const entry = body.entry;
        const { data: prevMap } = await readGitHubJsonFile(CODE_PARTICIPANTS_PATH, inMemoryCodeParticipants || {});
        const map = (prevMap && typeof prevMap === 'object') ? { ...prevMap } : {};
        const list = Array.isArray(map[normCode]) ? [...map[normCode]] : [];
        const idx = list.findIndex(x => x && (x.userKey === entry.userKey || (entry.projectId && x.projectId === entry.projectId)));
        if (idx >= 0) list[idx] = { ...list[idx], ...entry, joinedAt: list[idx].joinedAt || entry.joinedAt };
        else list.unshift(entry);
        map[normCode] = list;
        inMemoryCodeParticipants = map;
        const persisted = await writeGitHubJsonFile(CODE_PARTICIPANTS_PATH, map, `chore(data): progreso codigo ${normCode}`);
        return res.status(200).json({ success: true, persisted, participants: list });
      }

      // B. Soporte para sincronización y persistencia mundial de códigos de proyectos
      if (body && (body.type === 'CUSTOM_PROJECT_CODES' || body.customProjectCodes)) {
        const newCodes = Array.isArray(body.customProjectCodes) ? body.customProjectCodes : [];
        const savedDedicated = await saveCustomProjectCodes(newCodes);

        let currentChallenges = [];
        let currentSha = null;
        const headers = { 'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'Mentix-App' };
        if (GITHUB_TOKEN) headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
        let savedInGitHub = savedDedicated;

        for (let attempt = 0; attempt < 3 && !savedInGitHub; attempt++) {
          try {
            const ghGet = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}?ref=${DATA_BRANCH}`, { headers, cache: 'no-store' });
            if (ghGet.ok) {
              const ghData = await ghGet.json();
              currentSha = ghData.sha;
              let contentStr = '';
              if (ghData.content) contentStr = Buffer.from(ghData.content, 'base64').toString('utf8');
              else if (ghData.download_url) {
                const rawRes = await fetch(ghData.download_url, { cache: 'no-store' });
                if (rawRes.ok) contentStr = await rawRes.text();
              }
              if (contentStr) currentChallenges = JSON.parse(contentStr);
            }
          } catch (err) {}
          if (!Array.isArray(currentChallenges)) currentChallenges = [];
          if (currentChallenges.length > 0) {
            currentChallenges.forEach((ch, idx) => {
              if (!ch) return;
              if (idx === 0) ch.customProjectCodes = newCodes;
              else if (ch.customProjectCodes) delete ch.customProjectCodes;
            });
          }
          if (GITHUB_TOKEN) {
            const updatedBuffer = Buffer.from(JSON.stringify(currentChallenges, null, 2), 'utf8').toString('base64');
            const putPayload = {
              message: `chore(data): sincronizar codigos de proyectos [skip ci]`,
              content: updatedBuffer,
              branch: DATA_BRANCH
            };
            if (currentSha) putPayload.sha = currentSha;
            const ghPut = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}`, {
              method: 'PUT',
              headers: { ...headers, 'Content-Type': 'application/json' },
              body: JSON.stringify(putPayload)
            });
            if (ghPut.ok) { savedInGitHub = true; break; }
            await new Promise(r => setTimeout(r, 600));
          } else {
            break;
          }
        }
        if (currentChallenges.length > 0) inMemoryChallenges = currentChallenges;
        return res.status(200).json({ success: true, customProjectCodes: newCodes, persisted: savedInGitHub });
      }

      const challenge = body.challenge || body;

      if (!challenge || !challenge.id || !challenge.title) {
        return res.status(400).json({ error: 'Reto inválido o incompleto' });
      }

      // Asegurar visibilidad según estado de publicación (borradores y archivados no se exponen públicamente)
      if (challenge.publicationStatus) {
        challenge.isPublic = (challenge.publicationStatus === 'published');
      } else if (challenge.isPublic === undefined) {
        challenge.isPublic = true;
      }
      challenge.projectType = challenge.projectType || 'quiz';
      // Validación del lado del servidor para recursos adjuntos (seguridad de extensiones)
      if (Array.isArray(challenge.resources)) {
        const FORBIDDEN_EXT = /\.(exe|bat|cmd|sh|vbs|scr|msi|com|pif|ps1|jar)$/i;
        challenge.resources = challenge.resources.filter(r => !r || !FORBIDDEN_EXT.test(String(r.fileName || r.url || '')));
      }
      challenge.updatedAt = new Date().toISOString();
      if (!challenge.createdAt) challenge.createdAt = new Date().toISOString();

      // Normalizar símbolos canónicos en las opciones (✦, ⬢, ⚡, 🛡️)
      const CANONICAL_SHAPES = ['✦', '⬢', '⚡', '🛡️', '⬟', '💎'];
      if (Array.isArray(challenge.questions)) {
        challenge.questions.forEach(q => {
          if (Array.isArray(q.options)) {
            q.options.forEach((opt, idx) => {
              if (opt && typeof opt === 'object') {
                const s = opt.shape;
                if (!s || typeof s !== 'string' || !['✦', '⬢', '⚡', '🛡️', '▲', '◆', '⬟', '💎'].includes(s.trim())) {
                  opt.shape = CANONICAL_SHAPES[idx % CANONICAL_SHAPES.length];
                }
              }
            });
          }
        });
      }

      let currentChallenges = [];
      let currentSha = null;

      const headers = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'Mentix-App'
      };
      if (GITHUB_TOKEN) {
        headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
      }

      let savedInGitHub = false;
      let lastGhError = null;

      // Reintentar hasta 3 veces para garantizar escritura concurrente sin fallos de SHA
      for (let attempt = 0; attempt < 3 && !savedInGitHub; attempt++) {
        try {
          const ghGet = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}?ref=${DATA_BRANCH}`, {
            headers,
            cache: 'no-store'
          });
          if (ghGet.ok) {
            const ghData = await ghGet.json();
            currentSha = ghData.sha;
            const contentStr = await readGitHubFileContent(ghData);
            if (!contentStr && currentSha) {
              // Nunca sobrescribir el archivo completo si falló la lectura del contenido existente
              await new Promise(r => setTimeout(r, 500));
              continue;
            }
            if (contentStr) {
              currentChallenges = JSON.parse(contentStr);
            }
            if (!Array.isArray(currentChallenges)) currentChallenges = [];
          }
        } catch (err) {
          console.warn('No se pudo obtener SHA de GitHub:', err);
        }

        // Fusionar o agregar nuevo reto preservando siempre imágenes, galería, diapositivas y recursos del proyecto
        const existingIdx = currentChallenges.findIndex(c => c.id === challenge.id);
        if (existingIdx >= 0) {
          const prev = currentChallenges[existingIdx] || {};
          const mergedProj = { ...prev, ...challenge };
          const pickImg = (incoming, oldVal) => {
            const a = typeof incoming === 'string' ? incoming.trim() : '';
            const b = typeof oldVal === 'string' ? oldVal.trim() : '';
            const isDef = (u) => !u || u.includes('photo-1451187580459-43490279c0fa') || u.includes('card_data_gov.png') || u.includes('hero_banner.png');
            if (!isDef(a)) return a;
            if (!isDef(b)) return b;
            return a || b;
          };
          mergedProj.heroBanner = pickImg(challenge.heroBanner, prev.heroBanner);
          mergedProj.banner = pickImg(challenge.banner, prev.banner);
          mergedProj.mainImage = pickImg(challenge.mainImage, prev.mainImage);
          mergedProj.thumbnailImage = pickImg(challenge.thumbnailImage, prev.thumbnailImage);
          mergedProj.image = pickImg(challenge.image, prev.image);
          if ((!Array.isArray(mergedProj.visualAssets) || mergedProj.visualAssets.length === 0) && Array.isArray(prev.visualAssets) && prev.visualAssets.length > 0) {
            mergedProj.visualAssets = prev.visualAssets;
          }
          if ((!Array.isArray(mergedProj.slides) || mergedProj.slides.length === 0) && Array.isArray(prev.slides) && prev.slides.length > 0) {
            mergedProj.slides = prev.slides;
          }
          if ((!Array.isArray(mergedProj.resources) || mergedProj.resources.length === 0) && Array.isArray(prev.resources) && prev.resources.length > 0) {
            mergedProj.resources = prev.resources;
          } else if (Array.isArray(mergedProj.resources) && Array.isArray(prev.resources) && prev.resources.length > 0) {
            // Preservar cualquier URL https:// válida del servidor si el cliente envió url vacía
            const prevById = new Map();
            const prevByName = new Map();
            prev.resources.forEach(pr => {
              if (!pr || !pr.url) return;
              if (pr.id) prevById.set(String(pr.id), pr.url);
              const fn = String(pr.fileName || pr.name || '').toLowerCase().trim();
              if (fn && /^https?:\/\//i.test(pr.url)) prevByName.set(fn, pr.url);
            });
            mergedProj.resources = mergedProj.resources.map(nr => {
              if (!nr) return nr;
              const cur = String(nr.url || '').trim();
              if (!cur || cur.startsWith('blob:')) {
                const byId = nr.id ? prevById.get(String(nr.id)) : '';
                const byNm = prevByName.get(String(nr.fileName || nr.name || '').toLowerCase().trim()) || '';
                const recovered = byId || byNm;
                if (recovered) return { ...nr, url: recovered };
              }
              return nr;
            });
          }
          if (prev.designConfig || challenge.designConfig) {
            mergedProj.designConfig = { ...(prev.designConfig || {}), ...(challenge.designConfig || {}) };
            mergedProj.designConfig.bannerUrl = pickImg(challenge.designConfig?.bannerUrl, prev.designConfig?.bannerUrl);
          }
          currentChallenges[existingIdx] = mergedProj;
        } else {
          currentChallenges.unshift(challenge);
        }
        if (challenge._globalHeroBanner) {
          currentChallenges.forEach(c => { if (c) c._globalHeroBanner = challenge._globalHeroBanner; });
        }

        if (GITHUB_TOKEN) {
          const updatedBuffer = Buffer.from(JSON.stringify(currentChallenges, null, 2), 'utf8').toString('base64');
          const putPayload = {
            message: `chore(data): guardar reto "${challenge.title.slice(0, 40)}" [skip ci]`,
            content: updatedBuffer,
            branch: DATA_BRANCH
          };
          if (currentSha) {
            putPayload.sha = currentSha;
          }

          const ghPut = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}`, {
            method: 'PUT',
            headers: {
              ...headers,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(putPayload)
          });

          if (ghPut.ok) {
            savedInGitHub = true;
            break;
          } else {
            lastGhError = await ghPut.text();
            console.warn(`Intento ${attempt + 1} de guardar en GitHub falló:`, lastGhError);
            await new Promise(r => setTimeout(r, 600));
          }
        } else {
          savedInGitHub = false; // sin GITHUB_TOKEN valido no se puede persistir
          break;
        }
      }

      inMemoryChallenges = currentChallenges;

      return res.status(200).json({
        success: true,
        challenge,
        persisted: savedInGitHub,
        total: currentChallenges.length
      });
    } catch (err) {
      console.error('Error procesando POST /api/challenges:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  // 3. DELETE: Eliminar un reto por ID
  if (req.method === 'DELETE') {
    try {
      const challengeId = req.query?.id || (typeof req.body === 'object' ? req.body?.id : null);
      if (!challengeId) {
        return res.status(400).json({ error: 'ID de reto requerido' });
      }

      let currentChallenges = [];
      let currentSha = null;

      const headers = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'Mentix-App'
      };
      if (GITHUB_TOKEN) {
        headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
      }

      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const ghGet = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}?ref=${DATA_BRANCH}`, {
            headers,
            cache: 'no-store'
          });
          if (ghGet.ok) {
            const ghData = await ghGet.json();
            currentSha = ghData.sha;
            const contentStr = Buffer.from(ghData.content, 'base64').toString('utf8');
            currentChallenges = JSON.parse(contentStr);
            if (!Array.isArray(currentChallenges)) currentChallenges = [];
          }
        } catch (err) {
          console.warn('No se pudo leer GitHub para DELETE:', err);
        }

        currentChallenges = currentChallenges.filter(c => c.id !== challengeId);

        if (GITHUB_TOKEN && currentSha) {
          const updatedBuffer = Buffer.from(JSON.stringify(currentChallenges, null, 2), 'utf8').toString('base64');
          const putPayload = {
            message: `chore(data): eliminar reto "${challengeId}" [skip ci]`,
            content: updatedBuffer,
            sha: currentSha,
            branch: DATA_BRANCH
          };

          const ghPut = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}`, {
            method: 'PUT',
            headers: {
              ...headers,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(putPayload)
          });

          if (ghPut.ok) break;
          await new Promise(r => setTimeout(r, 600));
        } else {
          break;
        }
      }

      inMemoryChallenges = currentChallenges;
      await addDeletedId(challengeId);

      return res.status(200).json({ success: true, id: challengeId });
    } catch (err) {
      console.error('Error en DELETE /api/challenges:', err);
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: 'Método no permitido' });
}

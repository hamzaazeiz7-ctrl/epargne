'use strict';
/* SGC Épargne Pilotée — noyau : données, calculs, chiffrement, synchronisation */
const APP_NAME = 'SGC Épargne Pilotée', APP_ID = 'sgc-epargne', SCHEMA = 3;
const KEYS = { vault: 'sgc.epargne.vault', bak: 'sgc.epargne.bak', cfg: 'sgc.epargne.cfg', pref: 'sgc.epargne.pref' };
const EPS = 0.0005;
const te = new TextEncoder(), td = new TextDecoder();
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 0) => { const n = typeof v === 'string' ? parseFloat(v.replace(/\s/g, '').replace(',', '.')) : Number(v); return Number.isFinite(n) ? n : d; };
const r3 = v => Math.round((Number(v) || 0) * 1000 + (Number(v) >= 0 ? 1e-9 : -1e-9)) / 1000;
const str = (v, d = '', max = 200) => typeof v === 'string' ? v.slice(0, max) : (v == null ? d : String(v).slice(0, max));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = (p = 'i') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const sid = v => typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : uid();
const isMonth = s => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const b64 = u => { let s = ''; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/* ---------- stockage local : IndexedDB (quota large, propre à cette app) avec repli localStorage ---------- */
const STO = {
  m: {}, idb: null, ready: false,
  _open() { return new Promise((res, rej) => { const r = indexedDB.open('sgc-epargne-v4', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  _tx(mode, fn) { return new Promise((res, rej) => { const t = this.idb.transaction('kv', mode), s = t.objectStore('kv'); const rq = fn(s); t.oncomplete = () => res(rq && rq.result); t.onerror = t.onabort = () => rej(t.error || new Error('IndexedDB')); }); },
  async init() {
    if (this.ready) return; const K = [KEYS.vault, KEYS.bak, KEYS.cfg];
    try {
      this.idb = await this._open();
      for (const k of K) { const v = await this._tx('readonly', s => s.get(k)); if (v != null) this.m[k] = v; }
      for (const k of K) { // migration depuis l'ancien stockage (localStorage) puis libération de la place
        if (this.m[k] == null) { const old = localStorage.getItem(k); if (old != null) { this.m[k] = old; await this._tx('readwrite', s => s.put(old, k)); } }
        if (this.m[k] != null) { try { localStorage.removeItem(k); } catch { } }
      }
    } catch (e) { this.idb = null; for (const k of K) { const v = localStorage.getItem(k); if (v != null) this.m[k] = v; } }
    this.ready = true;
  },
  get(k) { return k in this.m ? this.m[k] : null; },
  async set(k, v) { this.m[k] = v; if (this.idb) await this._tx('readwrite', s => s.put(v, k)); else localStorage.setItem(k, v); },
  async remove(k) { delete this.m[k]; try { localStorage.removeItem(k); } catch { } if (this.idb) await this._tx('readwrite', s => s.delete(k)); }
};
/* ---------- mémorisation du mot de passe sur cet appareil (facultatif) ----------
   Le mot de passe est chiffré avec une clé non exportable gardée par le navigateur (IndexedDB), valable 30 jours. */
const REM = {
  K: 'sgc.epargne.rem', DAYS: 30,
  ok() { return !!STO.idb; },
  async save(pass) {
    if (!this.ok()) return false;
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(pass));
    await STO._tx('readwrite', s => s.put({ key, iv, ct, exp: Date.now() + this.DAYS * 864e5 }, this.K)); return true;
  },
  async load() {
    if (!this.ok()) return null;
    try { const o = await STO._tx('readonly', s => s.get(this.K)); if (!o) return null; if (o.exp < Date.now()) { await this.clear(); return null; } return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: o.iv }, o.key, o.ct)); } catch { return null; }
  },
  async clear() { try { if (STO.idb) await STO._tx('readwrite', s => s.delete(this.K)); } catch { } }
};
const LS = {
  _s: k => k === KEYS.bak || k === KEYS.cfg,
  get(k, d = null) { try { const v = this._s(k) ? STO.get(k) : localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { const j = JSON.stringify(v); if (this._s(k)) { STO.set(k, j).catch(() => { }); } else localStorage.setItem(k, j); return true; } catch { return false; } }
};

/* ---------- état global ---------- */
let db = null;                       // base déchiffrée (en mémoire uniquement)
const S = { pass: null };            // session : mot de passe de l'espace (jamais enregistré)
let CFG = { gh: null, last: 0, dirty: false };   // synchronisation (chiffrée localement)
const PREF = Object.assign({ theme: 'light', discreet: false }, LS.get(KEYS.pref, {}));
const savePref = () => LS.set(KEYS.pref, PREF);

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
const localMonth = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
const localDay = (d = new Date()) => localMonth(d) + '-' + pad(d.getDate());
const monthDiff = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
const addMonths = (m, n) => { const t = (+m.slice(0, 4)) * 12 + (+m.slice(5, 7) - 1) + n; return Math.floor(t / 12) + '-' + pad((t % 12) + 1); };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const monthLabel = m => m && isMonth(m) ? cap(new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })) : '';
const monthShort = m => m && isMonth(m) ? new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, 1).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }).replace('.', '') : '';
const fmtDate = iso => iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const fmtDT = t => { const d = new Date(t); return fmtDate(localDay(d)) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const durationLabel = n => { if (n == null) return '—'; n = Math.max(0, Math.ceil(n)); if (n === 0) return 'Atteint'; const y = Math.floor(n / 12), r = n % 12; return [y ? y + ' an' + (y > 1 ? 's' : '') : '', r ? r + ' mois' : ''].filter(Boolean).join(' et '); };

/* ---------- formats ---------- */
function fmt(v, opt = {}) {
  if (PREF.discreet && !opt.force) return '••••' + (opt.nocur ? '' : ' ' + (db?.settings.currency || 'DT'));
  const d = db?.settings.decimals ?? 3;
  const s = Number(v || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
  return opt.nocur ? s : s + ' ' + (db?.settings.currency || 'DT');
}
const pct = (v, d = 1) => (Number(v) || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %';

/* ---------- chiffrement (AES-GCM, clé PBKDF2-SHA256 200 000 itérations) ---------- */
const keyCache = new Map();
async function getKey(pass, saltB64) {
  const id = saltB64 + '|' + pass; if (keyCache.has(id)) return keyCache.get(id);
  const km = await crypto.subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: 200000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  keyCache.set(id, k); return k;
}
async function seal(obj, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(obj)));
  return { iv: b64(iv), data: b64(ct) };
}
async function unseal(box, key) { return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data)))); }
async function encryptDB(obj, pass) {
  const salt = obj.meta.salt, key = await getKey(pass, salt), box = await seal(obj, key);
  return JSON.stringify({ app: APP_ID, v: SCHEMA, salt, iv: box.iv, data: box.data });
}
async function decryptDB(text, pass) {
  let f; try { f = JSON.parse(text); } catch { throw new Error('Fichier de données illisible'); }
  if (!f || !f.salt || !f.iv || !f.data) throw new Error('Fichier de données illisible');
  const key = await getKey(pass, f.salt);
  try { const o = await unseal(f, key); o.meta = Object.assign({}, o.meta, { salt: f.salt }); return normalize(o); }
  catch { throw new Error("Mot de passe de l'espace incorrect"); }
}
async function saveCfg() { if (!S.pass || !db) return; const key = await getKey(S.pass, db.meta.salt); LS.set(KEYS.cfg, await seal(CFG, key)); }
async function loadCfg(pass, salt) {
  const box = LS.get(KEYS.cfg); CFG = { gh: null, last: 0, dirty: false };
  if (!box) return;
  try { Object.assign(CFG, await unseal(box, await getKey(pass, salt))); } catch { /* configuration illisible : ignorée */ }
}

/* ---------- données : valeurs de départ et normalisation ---------- */
function mkObj(o = {}) {
  return {
    id: o.id || uid('obj'), u: o.u || Date.now(), d: false, name: str(o.name, 'Objectif', 80), target: Math.max(0, r3(num(o.target))), targetMonths: Math.max(0, num(o.targetMonths)),
    initial: Math.max(0, r3(num(o.initial))), minimum: Math.max(0, r3(num(o.minimum))), priority: clamp(Math.round(num(o.priority, 3)), 1, 5), order: Math.max(1, Math.round(num(o.order, 1))),
    required: !!o.required, active: o.active !== false, archived: !!o.archived, date: isDate(o.date) ? o.date : '', rate: clamp(num(o.rate), 0, 50), note: str(o.note, '', 500)
  };
}
function defaultObjectives() {
  return [
    { id: 'obj-apartment', name: 'Appartement', target: 200000, minimum: 1000, priority: 1, required: true },
    { id: 'obj-security', name: 'Fonds de sécurité', target: 15000, minimum: 500, priority: 1, required: true },
    { id: 'obj-marriage', name: 'Mariage', target: 50000, minimum: 300, priority: 2, required: true },
    { id: 'obj-car', name: 'Voiture', target: 8000, minimum: 200, priority: 3, required: false },
    { id: 'obj-unplanned', name: 'Imprévus', target: 5000, minimum: 200, priority: 2, required: true }
  ].map((o, i) => mkObj({ ...o, order: i + 1 }));
}
const RULE_TYPES = { nonzero: 'Montant supérieur à zéro', minimum: 'Montant minimum (valeur)', percentage: 'Pourcentage minimal du disponible' };
const SEVERITIES = { critical: 'Critique', warning: 'Avertissement', info: 'Information' };
function normRule(r, idMap = {}, objIds = null) {
  if (!r || typeof r !== 'object') return null;
  const oid = idMap[r.objectiveId] || r.objectiveId;
  if (objIds && !objIds.has(oid)) return null;
  return { id: sid(r.id), u: num(r.u, Date.now()), d: !!r.d, name: str(r.name, 'Règle', 80), objectiveId: str(oid, '', 64), type: RULE_TYPES[r.type] ? r.type : 'nonzero', value: Math.max(0, num(r.value)), severity: SEVERITIES[r.severity] ? r.severity : 'warning', active: r.active !== false, message: str(r.message, '', 300) };
}
function currentSnap(src = db) {
  const objs = src.objectives.filter(o => !o.d && o.active && !o.archived);
  return { t: Date.now(), objectives: objs.map(o => ({ id: o.id, name: o.name, minimum: o.minimum, required: o.required, priority: o.priority, target: effTarget(o, src) })), rules: src.rules.filter(r => !r.d && r.active).map(r => ({ ...r })) };
}
let LAST_REPORT = { dropped: [], fixed: 0 };
function normalize(raw) {
  const rep = { dropped: [], fixed: 0 }; LAST_REPORT = rep;
  const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const s = d.settings && typeof d.settings === 'object' ? d.settings : {};
  const settings = {
    u: num(s.u), userName: str(s.userName, 'Hamza', 40) || 'Hamza', currency: str(s.currency, 'DT', 8) || 'DT', decimals: [0, 2, 3].includes(+s.decimals) ? +s.decimals : 3,
    monthlyRef: Math.max(0, num(s.monthlyRef ?? s.monthlyReference, 2500)), basis: ['planned', 'actual', 'mixed'].includes(s.basis) ? s.basis : 'mixed',
    lockMin: clamp(Math.round(num(s.lockMin, 5)), 0, 120), logo: s.logo !== false, lastBackup: num(s.lastBackup)
  };
  const idMap = {}, seen = new Set();
  const objectives = (Array.isArray(d.objectives) ? d.objectives : defaultObjectives()).filter(o => o && typeof o === 'object').map(o => {
    let id = sid(o.id); if (seen.has(id)) id = uid('obj'); seen.add(id);
    if (id !== o.id && o.id != null) { idMap[o.id] = id; rep.fixed++; }
    return { ...mkObj({ ...o, id }), u: num(o.u, Date.now()), d: !!o.d, cm: isMonth(o.cm) ? o.cm : '' };
  });
  const objIds = new Set(objectives.map(o => o.id));
  const rules = (Array.isArray(d.rules) ? d.rules : (Array.isArray(d.objectives) ? [] : [{ id: 'rule-marriage', name: 'Ne pas oublier le mariage', objectiveId: 'obj-marriage', type: 'nonzero', value: 0, severity: 'warning', active: true, message: 'Aucun montant n’a été affecté au mariage pour ce mois.' }]))
    .map(r => normRule(r, idMap, objIds)).filter(Boolean);
  const rseen = new Set(); rules.forEach(r => { if (rseen.has(r.id)) r.id = uid('rule'); rseen.add(r.id); });
  const months = [], mseen = new Set();
  for (const m of (Array.isArray(d.months) ? d.months : [])) {
    if (!m || typeof m !== 'object' || !isMonth(m.month)) { rep.dropped.push('mois invalide ignoré'); continue; }
    const al = {};
    for (const [k, v] of Object.entries(m.allocations && typeof m.allocations === 'object' ? m.allocations : {})) {
      const id = idMap[k] || k, n = r3(Math.max(0, num(v)));
      if (objIds.has(id)) { if (n > 0) al[id] = n; } else if (n > 0) rep.dropped.push(m.month + ' : affectation de ' + n + ' sur un objectif inconnu ignorée');
    }
    let ac = null;
    if (m.actual && typeof m.actual === 'object') { ac = {}; for (const [k, v] of Object.entries(m.actual)) { const id = idMap[k] || k; if (objIds.has(id) && v !== null && v !== '' && Number.isFinite(+v) && +v >= 0) ac[id] = r3(+v); } if (!Object.keys(ac).length) ac = null; }
    let id = sid(m.id); if (mseen.has(id)) id = uid('month'); mseen.add(id);
    const nz = v => (v === null || v === undefined || v === '' || !Number.isFinite(+v) || +v < 0) ? null : r3(+v);
    let snap = null;
    if (m.snap && Array.isArray(m.snap.objectives)) {
      snap = { t: num(m.snap.t), objectives: m.snap.objectives.filter(o => o && typeof o.id === 'string').map(o => ({ id: idMap[o.id] || o.id, name: str(o.name, '', 80), minimum: Math.max(0, num(o.minimum)), required: !!o.required, priority: clamp(Math.round(num(o.priority, 3)), 1, 5), target: Math.max(0, num(o.target)) })), rules: (Array.isArray(m.snap.rules) ? m.snap.rules : []).map(r => normRule(r, idMap, null)).filter(Boolean) };
    }
    months.push({ id, u: num(m.u ?? Date.parse(m.updatedAt), Date.now()), d: !!m.d, month: m.month, income: nz(m.income), expenses: nz(m.expenses), available: r3(Math.max(0, num(m.available))), allocations: al, actual: ac, note: str(m.note, '', 500), closed: !!m.closed, closedAt: num(m.closedAt), snap });
  }
  const log = (Array.isArray(d.log) ? d.log : []).filter(l => l && typeof l === 'object').map(l => ({ id: sid(l.id), t: num(l.t, Date.now()), a: str(l.a, 'modification', 24), m: str(l.m, '', 24), txt: str(l.txt, '', 400) })).sort((a, b) => b.t - a.t).slice(0, 1500);
  const salt = typeof d.meta?.salt === 'string' && /^[A-Za-z0-9+/=]{20,32}$/.test(d.meta.salt) ? d.meta.salt : b64(crypto.getRandomValues(new Uint8Array(16)));
  const out = { meta: { id: sid(d.meta?.id) === d.meta?.id ? d.meta.id : uid('sp'), salt, v: SCHEMA }, settings, objectives, months, rules, log };
  // photographie des règles pour les mois qui n'en ont pas encore (l'historique ne bouge plus ensuite)
  const frozen = currentSnap(out);
  months.forEach(m => { if (!m.snap) m.snap = { t: Date.now(), objectives: frozen.objectives.map(o => ({ ...o })), rules: frozen.rules.map(r => ({ ...r })) }; });
  return out;
}
async function newDB(settingsInit = {}) {
  const d = normalize({ settings: settingsInit });
  d.settings.u = Date.now(); return d;
}

/* ---------- accès aux données ---------- */
const live = a => a.filter(x => !x.d);
const byOrder = (a, b) => a.order - b.order || a.name.localeCompare(b.name, 'fr');
const objectives = (src = db) => live(src.objectives).sort(byOrder);
const activeObjs = (src = db) => objectives(src).filter(o => o.active && !o.archived);
const objById = id => db.objectives.find(o => o.id === id && !o.d);
const monthsAsc = (src = db) => live(src.months).sort((a, b) => a.month.localeCompare(b.month) || a.u - b.u);
const monthByKey = (key, exceptId = '') => live(db.months).find(m => m.month === key && m.id !== exceptId);
function touch(rec) { rec.u = Date.now(); return rec; }
function amt(m, id) {
  const p = num(m.allocations[id]), a = m.actual && m.actual[id];
  switch (db.settings.basis) { case 'planned': return p; case 'actual': return typeof a === 'number' ? a : 0; default: return typeof a === 'number' ? a : p; }
}
const planned = (m, id) => num(m.allocations[id]);
const monthTotals = m => { const total = r3(Object.values(m.allocations).reduce((s, v) => s + num(v), 0)); return { total, remaining: r3(m.available - total) }; };
const hasActual = m => !!(m.actual && Object.keys(m.actual).length);
const actualTotal = m => r3(Object.values(m.actual || {}).reduce((s, v) => s + num(v), 0));
function monthStatus(m) {
  if (m.closed) return { k: 'closed', label: 'Clôturé', cls: 'b-gray' };
  if (hasActual(m)) { const need = Object.keys(m.allocations).filter(id => planned(m, id) > 0 && !(m.actual && typeof m.actual[id] === 'number')); return need.length ? { k: 'partial', label: 'Réalisé partiel', cls: 'b-org' } : { k: 'done', label: 'Réalisé', cls: 'b-grn' }; }
  return { k: 'plan', label: 'Planifié', cls: 'b-blu' };
}
function avgExpenses() {
  const ms = monthsAsc().filter(m => m.expenses > 0).slice(-12);
  return ms.length ? ms.reduce((s, m) => s + m.expenses, 0) / ms.length : 0;
}
function effTarget(o, src = db) {
  if (o.targetMonths > 0) {
    const ms = live(src.months).sort((a, b) => a.month.localeCompare(b.month)).filter(m => m.expenses > 0).slice(-12);
    const av = ms.length ? ms.reduce((s, m) => s + m.expenses, 0) / ms.length : 0;
    if (av > 0) return r3(o.targetMonths * av);
  }
  return o.target;
}
function balanceBefore(o, monthKey) { return r3(o.initial + monthsAsc().filter(m => m.month < monthKey).reduce((s, m) => s + amt(m, o.id), 0)); }
function balance(o) { return r3(o.initial + monthsAsc().reduce((s, m) => s + amt(m, o.id), 0)); }
function totalSaved() { return r3(objectives().reduce((s, o) => s + balance(o), 0)); }

/* ---------- contrôles d'un mois (une seule alerte par objectif, règles figées par mois) ---------- */
const SEV = { critical: 3, warning: 2, info: 1 };
function evaluateMonth(m, opts = {}) {
  const A = [], t = monthTotals(m);
  const P = (!opts.live && m.snap) ? m.snap : currentSnap();
  if (t.remaining < -EPS) A.push({ sev: 'critical', msg: `La répartition dépasse le disponible de ${fmt(-t.remaining)}.` });
  else if (t.remaining > EPS) A.push({ sev: 'warning', msg: `Il reste ${fmt(t.remaining)} non affecté.` });
  const reached = {}, inf = {};
  P.objectives.forEach(po => { const o = db.objectives.find(x => x.id === po.id); const tgt = po.target || (o ? effTarget(o) : 0); const bb = o ? balanceBefore(o, m.month) : 0; reached[po.id] = tgt > 0 && bb >= tgt - EPS; inf[po.id] = { bb, tgt }; });
  const sumMin = r3(P.objectives.filter(o => o.required && !reached[o.id]).reduce((s, o) => s + o.minimum, 0));
  if (m.available > 0 && sumMin > m.available + EPS) A.push({ sev: 'warning', msg: `Les minimums obligatoires (${fmt(sumMin)}) dépassent le disponible (${fmt(m.available)}).` });
  P.objectives.forEach(po => {
    const val = planned(m, po.id), c = [];
    const rs = P.rules.filter(r => r.objectiveId === po.id);
    if (reached[po.id]) { if (val > EPS) c.push({ sev: 'info', rank: 1, msg: `Objectif « ${po.name} » atteint : ce montant peut être réaffecté.` }); }
    else {
      rs.forEach(r => { let f = false; if (r.type === 'nonzero') f = val <= EPS; if (r.type === 'minimum') f = val < r.value - EPS; if (r.type === 'percentage') f = m.available > 0 && (val / m.available * 100) < r.value - EPS; if (f) c.push({ sev: r.severity, rank: 3, msg: r.message || `Règle non respectée : ${r.name}` }); });
      if (po.required && val <= EPS) c.push({ sev: 'warning', rank: 2, msg: `Aucune affectation pour l’objectif obligatoire « ${po.name} ».` });
      if (po.minimum > 0 && val > EPS && val < po.minimum - EPS) c.push({ sev: po.required ? 'warning' : 'info', rank: 1, msg: `« ${po.name} » est inférieur de ${fmt(po.minimum - val)} à son minimum mensuel${po.required ? '' : ' (recommandé)'}.` });
      const iv = inf[po.id]; if (iv.tgt > 0 && iv.bb + val > iv.tgt + EPS) c.push({ sev: 'info', rank: 0, msg: `« ${po.name} » dépasse la cible de ${fmt(iv.bb + val - iv.tgt)}.` });
    }
    if (c.length) { c.sort((a, b) => SEV[b.sev] - SEV[a.sev] || b.rank - a.rank); A.push({ sev: c[0].sev, msg: c[0].msg, objId: po.id }); }
  });
  if (hasActual(m)) {
    const gap = r3(Object.keys(m.actual).reduce((s, id) => s + m.actual[id] - planned(m, id), 0));
    if (gap < -EPS) A.push({ sev: 'warning', msg: `Réalisé inférieur au prévu de ${fmt(-gap)} (écart plan / réel).` });
    else if (gap > EPS) A.push({ sev: 'info', msg: `Réalisé supérieur au prévu de ${fmt(gap)}.` });
  }
  return A.sort((a, b) => SEV[b.sev] - SEV[a.sev]);
}
const issues = A => A.filter(a => a.sev !== 'info');
const monthScore = m => { const A = evaluateMonth(m); return Math.max(0, 100 - A.filter(a => a.sev === 'critical').length * 40 - A.filter(a => a.sev === 'warning').length * 20); };

/* ---------- projections et pilotage ---------- */
function monthsToReach(bal, tgt, monthly, ratePct) {
  if (tgt <= 0 || bal >= tgt - EPS) return 0;
  const rm = (ratePct || 0) / 100 / 12; if (monthly <= 0 && (rm <= 0 || bal <= 0)) return null;
  let b = bal;
  for (let k = 1; k <= 1200; k++) { b = b * (1 + rm) + monthly; if (b >= tgt - EPS) return k; }
  return null;
}
function pmtRequired(bal, tgt, n, ratePct) {
  if (tgt <= bal) return 0; if (n <= 0) return tgt - bal;
  const rm = (ratePct || 0) / 100 / 12; if (rm <= 0) return (tgt - bal) / n;
  const g = Math.pow(1 + rm, n); return Math.max(0, (tgt - bal * g) * rm / (g - 1));
}
const currentRecorded = () => !!monthByKey(localMonth());
const payCount = dateIso => { if (!isDate(dateIso)) return null; return monthDiff(localMonth(), dateIso.slice(0, 7)) + (currentRecorded() ? 0 : 1); };
const completionMonth = k => k == null ? null : (k === 0 ? null : addMonths(localMonth(), (k - 1) + (currentRecorded() ? 1 : 0)));
function spanAverages(o) {
  const ms = monthsAsc(), pos = ms.filter(m => amt(m, o.id) > EPS);
  if (!pos.length || !ms.length) return { avgAll: 0, avg3: 0, count: 0 };
  const first = pos[0].month, last = ms[ms.length - 1].month, count = Math.max(1, monthDiff(first, last) + 1);
  const total = ms.filter(m => m.month >= first).reduce((s, m) => s + amt(m, o.id), 0);
  const n3 = Math.min(3, count), from = addMonths(last, -(n3 - 1));
  const t3 = ms.filter(m => m.month >= from).reduce((s, m) => s + amt(m, o.id), 0);
  return { avgAll: total / count, avg3: t3 / n3, count };
}
function objStats(o) {
  const tgt = effTarget(o), bal = balance(o), rem = Math.max(0, r3(tgt - bal)), rate = o.rate || 0, sp = spanAverages(o);
  const ref = sp.avg3 > EPS ? sp.avg3 : (sp.avgAll > EPS ? sp.avgAll : o.minimum);
  const kMin = rem <= 0 ? 0 : monthsToReach(bal, tgt, o.minimum, rate), kRef = rem <= 0 ? 0 : monthsToReach(bal, tgt, ref, rate);
  const n = o.date ? payCount(o.date) : null;
  const req = rem <= 0 ? 0 : (n == null ? null : r3(pmtRequired(bal, tgt, n, rate)));
  let status = { k: 'none', label: 'Sans échéance', cls: 'b-gray' };
  if (rem <= 0) status = { k: 'done', label: 'Atteint', cls: 'b-grn' };
  else if (n != null) {
    if (kRef == null) status = { k: 'late', label: 'Sans versement', cls: 'b-red' };
    else if (n <= 0 || kRef > n) status = { k: 'late', label: 'En retard', cls: 'b-red' };
    else if (kRef <= n - 3) status = { k: 'early', label: 'En avance', cls: 'b-grn' };
    else status = { k: 'ontrack', label: 'Dans les temps', cls: 'b-blu' };
  }
  return { tgt, bal, rem, sp, ref, kMin, kRef, n, req, status, pct: tgt > 0 ? Math.min(100, bal / tgt * 100) : 0, gap: req != null && rem > 0 ? Math.max(0, r3(req - ref)) : 0, doneMonth: completionMonth(kRef), minMonth: completionMonth(kMin) };
}

/* ---------- audit / journal ---------- */
function logAct(txt, a = 'modification', m = '', silent = false) {
  if (!db) return;
  db.log.unshift({ id: uid('l'), t: Date.now(), a, m, txt: str(txt, '', 400) });
  if (db.log.length > 1500) db.log.length = 1200;
  if (!silent) commit();
}
const ACTIONS = { 'création': 'Création', modification: 'Modification', suppression: 'Suppression', 'clôture': 'Clôture', export: 'Export', import: 'Import', connexion: 'Connexion', 'sécurité': 'Sécurité', synchro: 'Synchronisation', sauvegarde: 'Sauvegarde' };
function diffText(a, b, fields) {
  const out = [];
  for (const [k, lab, f] of fields) { const x = a[k], y = b[k]; if (JSON.stringify(x) !== JSON.stringify(y)) out.push(`${lab} ${f ? f(x) : (x === '' || x == null ? '∅' : x)} → ${f ? f(y) : (y === '' || y == null ? '∅' : y)}`); }
  return out.join(' ; ');
}

/* ---------- enregistrement local chiffré ---------- */
let saveT = null, saving = Promise.resolve();
function commit() { if (!db) return; CFG.dirty = true; clearTimeout(saveT); saveT = setTimeout(() => persistNow(), 150); schedSync(); }
function persistNow() {
  saving = saving.then(async () => {
    if (!db || !S.pass) return;
    try {
      const t = await encryptDB(db, S.pass);
      await STO.set(KEYS.vault, t);
      await saveCfg();
    }
    catch (e) { toast('Enregistrement local impossible : ' + (e.name === 'QuotaExceededError' ? 'espace du navigateur plein (libérez de la place : effacez les données de sites inutiles)' : e.message), true); }
  });
  return saving;
}
function backupList() { return LS.get(KEYS.bak, []); }
function addBackup(why) {
  const blob = STO.get(KEYS.vault); if (!blob) return;
  let L = backupList(); const d = localDay();
  if (why === 'quotidienne' && L.some(b => b.d === d && b.why === 'quotidienne')) return;
  L.unshift({ d, t: Date.now(), why, blob });
  const daily = L.filter(b => b.why === 'quotidienne').slice(0, 3), other = L.filter(b => b.why !== 'quotidienne').slice(0, 2);
  L = [...daily, ...other].sort((a, b) => b.t - a.t);
  while (L.length && !LS.set(KEYS.bak, L)) L.pop();
}
async function backupBefore(why) { await persistNow(); addBackup(why); }

/* ---------- synchronisation GitHub (dépôt privé, fichier chiffré) ---------- */
const GH = {
  base: c => `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path.split('/').map(encodeURIComponent).join('/')}`,
  hdr: (c, raw) => ({ Authorization: 'Bearer ' + c.token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }),
  fail(r) { return new Error(r.status === 401 ? 'Jeton GitHub refusé (expiré ou incorrect)' : r.status === 403 ? 'Accès GitHub refusé (droits du jeton ou limite atteinte)' : 'Erreur GitHub ' + r.status); },
  async get(c) {
    const url = `${this.base(c)}?ref=${encodeURIComponent(c.branch || 'main')}&t=${Date.now()}`;
    const r = await fetch(url, { headers: this.hdr(c), cache: 'no-store' });
    if (r.status === 404) { const p = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`, { headers: this.hdr(c), cache: 'no-store' }); if (p.status === 404) throw new Error('Dépôt introuvable (nom incorrect, ou jeton sans accès à ce dépôt)'); return null; }
    if (!r.ok) throw this.fail(r);
    const j = await r.json(); let text;
    if (j.content) text = new TextDecoder().decode(unb64(j.content.replace(/\n/g, ''))); else text = await (await fetch(url, { headers: this.hdr(c, true), cache: 'no-store' })).text();
    return { sha: j.sha, text };
  },
  async put(c, text, sha) {
    const body = { message: 'sync ' + new Date().toISOString(), content: b64(te.encode(text)), branch: c.branch || 'main' }; if (sha) body.sha = sha;
    const r = await fetch(this.base(c), { method: 'PUT', headers: { ...this.hdr(c), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) throw Object.assign(new Error('conflit'), { conflict: true });
    if (!r.ok) throw this.fail(r); return (await r.json()).content.sha;
  }
};
const SY = { state: 'off', err: '', busy: false, timer: null, last: 0 };
function mergeDB(local, remote) {
  let localNewer = false, remoteNewer = false; const out = { ...remote, meta: remote.meta || local.meta };
  const ls = local.settings.u || 0, rs = remote.settings.u || 0;
  if (ls > rs) { out.settings = local.settings; localNewer = true; } else { out.settings = remote.settings; if (rs > ls) remoteNewer = true; }
  for (const c of ['objectives', 'months', 'rules']) {
    const map = new Map((remote[c] || []).map(r => [r.id, r])), seen = new Set();
    for (const r of local[c] || []) { seen.add(r.id); const o = map.get(r.id); if (!o || (r.u || 0) > (o.u || 0)) { map.set(r.id, r); localNewer = true; } else if ((o.u || 0) > (r.u || 0)) remoteNewer = true; }
    for (const id of map.keys()) if (!seen.has(id)) remoteNewer = true;
    out[c] = [...map.values()];
  }
  const L = new Map(); [...(remote.log || []), ...(local.log || [])].forEach(l => L.set(l.id, l));
  const rl = new Set((remote.log || []).map(l => l.id)), ll = new Set((local.log || []).map(l => l.id));
  if ([...ll].some(i => !rl.has(i))) localNewer = true; if ([...rl].some(i => !ll.has(i))) remoteNewer = true;
  out.log = [...L.values()].sort((a, b) => b.t - a.t).slice(0, 1200);
  return { db: normalize(out), localNewer, remoteNewer };
}
function schedSync() { if (!CFG.gh) return; clearTimeout(SY.timer); SY.timer = setTimeout(() => syncNow(), 2500); }
async function syncNow(manual = false) {
  if (!CFG.gh || !db || !S.pass || SY.busy) return;
  if (!navigator.onLine) { SY.state = 'err'; SY.err = 'Hors ligne'; refreshSyncUI(); return; }
  SY.busy = true; SY.state = 'busy'; refreshSyncUI();
  try {
    let remoteNewer = false;
    for (let i = 0; i < 3; i++) {
      const remote = await GH.get(CFG.gh), blank = !!remote && !remote.text.trim(); let push = !remote || blank;
      if (remote && !blank) {
        const rdb = await decryptDB(remote.text, S.pass);
        if (rdb.meta.id !== db.meta.id) throw new Error('Ce dépôt contient un autre espace de travail');
        const m = mergeDB(db, rdb); db = m.db; push = m.localNewer; remoteNewer = remoteNewer || m.remoteNewer;
        if (m.remoteNewer) await STO.set(KEYS.vault, await encryptDB(db, S.pass));
      }
      if (push) { try { await GH.put(CFG.gh, await encryptDB(db, S.pass), remote && remote.sha); } catch (e) { if (e.conflict && i < 2) continue; throw e; } }
      CFG.dirty = false; CFG.last = Date.now(); break;
    }
    SY.state = 'ok'; SY.err = ''; SY.last = Date.now(); await saveCfg();
    if (remoteNewer && typeof canRerender === 'function' && canRerender()) render();
  } catch (e) { SY.state = 'err'; SY.err = e.message || String(e); }
  finally { SY.busy = false; refreshSyncUI(); }
}
async function joinFromGithub(gh, pass) {
  const remote = await GH.get(gh);
  if (!remote || !remote.text.trim()) throw new Error('Aucun fichier de données dans ce dépôt (créez d’abord l’espace sur le premier appareil)');
  return decryptDB(remote.text, pass);
}
const linkCode = () => btoa(unescape(encodeURIComponent(JSON.stringify({ o: CFG.gh.owner, r: CFG.gh.repo, b: CFG.gh.branch, p: CFG.gh.path, t: CFG.gh.token, k: S.pass }))));
function parseLinkCode(code) {
  try { const j = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!j.o || !j.r || !j.t) throw 0; return { gh: { owner: j.o, repo: j.r, branch: j.b || 'main', path: j.p || 'epargne.enc.json', token: j.t }, pass: j.k || '' }; }
  catch { throw new Error('Code de liaison invalide'); }
}

/* ---------- sauvegarde (objet complet) ---------- */
const backupObject = () => JSON.parse(JSON.stringify(db));
function downloadBlob(content, type, name) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const logo = (kind, cls = '') => `<img class="lg-l ${cls}" src="logos/sgc-${kind}-couleur.svg" alt="Sterling Gate Consulting"><img class="lg-d ${cls}" src="logos/sgc-${kind}-blanc.svg" alt="">`;

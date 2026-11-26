'use strict';
/* SGC Épargne Pilotée — interface : icônes, graphiques SVG, coque et pages */
const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>', cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', trend: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-8M2 20h20"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', check: '<path d="M5 12l5 5L20 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', cloud: '<path d="M7 18a4 4 0 010-8 5.5 5.5 0 0110.5 1.5A3.5 3.5 0 0117 18z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>', upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 6.2A9.8 9.8 0 0112 6c6 0 10 6 10 6a17 17 0 01-3 3.7M6.6 6.6A17 17 0 002 12s4 7 10 7c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 004.2 4.2"/>',
  moon: '<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M10 13h4"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', refresh: '<path d="M20 11a8 8 0 00-14-4M4 4v4h4M4 13a8 8 0 0014 4M20 20v-4h-4"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const UI = { page: 'home', hist: [], chip: { months: 'all', obj: 'act' }, horizon: 6, filter: { from: '', to: '', obj: '' }, jr: { a: '', m: '', q: '', from: '', to: '' }, sc: { obj: '', extra: 100, rate: 0 }, plus: false, authTab: 'new' };
const PAGES_MAIN = [['home', 'Accueil', 'home'], ['months', 'Affectation', 'cal'], ['objectives', 'Objectifs', 'target'], ['pilot', 'Pilotage', 'trend'], ['plus', 'Plus', 'more']];
const PAGES_PLUS = [['analytics', 'Analyses et rapports', 'chart', 'Graphiques, plan / réel, exports Excel · Word · PDF'], ['rules', 'Règles et alertes', 'shield', 'Règles personnalisées et contrôles automatiques'],
['coherence', 'Contrôle de cohérence', 'check', 'Mois manquants, doublons, écarts, montants invalides'], ['journal', 'Journal d’audit', 'clock', 'Qui a modifié quoi, et quand'],
['sync', 'Synchronisation', 'cloud', 'PC, téléphone, tablette via un dépôt GitHub privé chiffré'], ['data', 'Sauvegarde et données', 'download', 'Sauvegardes, import, copies locales, réinitialisation'], ['settings', 'Paramètres et sécurité', 'gear', 'Devise, verrouillage, mot de passe, présentation']];
const TITLES = Object.fromEntries([...PAGES_MAIN, ...PAGES_PLUS].map(p => [p[0], p[1]]));
const greet = (d = new Date()) => (d.getHours() >= 5 && d.getHours() < 17 ? 'Bonjour' : 'Bonsoir');
const longDate = () => cap(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));

/* ---------- graphiques SVG (sans bibliothèque) ---------- */
const PAL_UI = { a: 'var(--navy2)', b: 'var(--gold)', c: 'var(--grn)', d: 'var(--red)', grid: 'var(--bd)', txt: 'var(--mut)', bar: 'var(--navy2)', bar2: 'var(--bd2)' };
const PAL_EXP = { a: '#24489A', b: '#B08A2E', c: '#15804A', d: '#C42A3D', grid: '#E6DFCF', txt: '#5A6480', bar: '#24489A', bar2: '#CBD5E1' };
const axisFmt = v => PREF.discreet ? '' : Math.round(v).toLocaleString('fr-FR', { useGrouping: 'always' });
function svgWrap(inner, w, h, exp, label, leg, pal) {
  if (exp && leg && leg.length) { let lx = 20; inner += leg.map(([n, k]) => { const r = `<rect x="${lx}" y="${h + 8}" width="12" height="12" rx="3" fill="${pal[k]}"/><text x="${lx + 18}" y="${h + 19}" font-size="13" fill="${pal.txt}">${esc(n)}</text>`; lx += 44 + n.length * 8; return r; }).join(''); h += 30; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" ${exp ? `width="${w}" height="${h}" font-family="Book Antiqua, Georgia, serif"` : 'class="chart"'} role="img" aria-label="${esc(label || 'Graphique')}">${exp ? `<rect width="${w}" height="${h}" fill="#fff"/>` : ''}${inner}</svg>`;
}
const legend = (items, pal) => `<div class="lgd">${items.map(([n, k]) => `<span><i style="background:${pal[k]}"></i>${esc(n)}</span>`).join('')}</div>`;
function chartEmpty() { return '<div class="empty">Aucune donnée pour la période sélectionnée.</div>'; }
function svgLine(labels, series, pal = PAL_UI, exp = false, title = '') {
  if (!labels.length) return chartEmpty();
  const w = 720, h = 320, p = { l: 86, r: 22, t: 18, b: 50 }, vals = series.flatMap(s => s.values.filter(v => v != null)), max = Math.max(1, ...vals), min = Math.min(0, ...vals);
  const x = i => p.l + (labels.length === 1 ? (w - p.l - p.r) / 2 : i * (w - p.l - p.r) / (labels.length - 1)), y = v => h - p.b - ((v - min) / (max - min || 1)) * (h - p.t - p.b);
  let g = '';
  for (let i = 0; i <= 5; i++) { const yy = p.t + i * (h - p.t - p.b) / 5, val = max - (max - min) * i / 5; g += `<line x1="${p.l}" y1="${yy}" x2="${w - p.r}" y2="${yy}" stroke="${pal.grid}"/><text x="${p.l - 8}" y="${yy + 4}" text-anchor="end" font-size="13" fill="${pal.txt}">${axisFmt(val)}</text>`; }
  const step = Math.ceil(labels.length / 8);
  labels.forEach((l, i) => { if (i % step === 0 || i === labels.length - 1) g += `<text x="${x(i)}" y="${h - 22}" text-anchor="middle" font-size="13" fill="${pal.txt}">${esc(monthShort(l))}</text>`; });
  const keys = ['a', 'b', 'c', 'd'];
  series.forEach((s, si) => {
    const col = pal[s.color || keys[si % 4]], pts = s.values.map((v, i) => v == null ? null : `${x(i)},${y(v)}`).filter(Boolean);
    if (pts.length > 1) g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="3" ${s.dash ? 'stroke-dasharray="7 5"' : ''} stroke-linejoin="round"/>`;
    s.values.forEach((v, i) => { if (v != null) g += `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${col}"><title>${esc(monthLabel(labels[i]))} — ${esc(s.name)} : ${fmt(v)}</title></circle>`; });
  });
  { const L = series.map((s, i) => [s.name, s.color || keys[i % 4]]); return svgWrap(g, w, h, exp, title, L, pal) + (exp ? '' : legend(L, pal)); }
}
function svgCols(labels, series, pal = PAL_UI, exp = false, title = '') {
  if (!labels.length) return chartEmpty();
  const w = 720, h = 300, p = { l: 86, r: 20, t: 16, b: 48 }, max = Math.max(1, ...series.flatMap(s => s.values.map(v => v || 0))), gw = (w - p.l - p.r) / labels.length, bw = Math.min(34, gw / (series.length + 1));
  let g = ''; for (let i = 0; i <= 4; i++) { const yy = p.t + i * (h - p.t - p.b) / 4; g += `<line x1="${p.l}" y1="${yy}" x2="${w - p.r}" y2="${yy}" stroke="${pal.grid}"/><text x="${p.l - 8}" y="${yy + 4}" text-anchor="end" font-size="13" fill="${pal.txt}">${axisFmt(max * (1 - i / 4))}</text>`; }
  const keys = ['a', 'b', 'c', 'd'];
  labels.forEach((l, i) => {
    const cx = p.l + gw * i + gw / 2; g += `<text x="${cx}" y="${h - 20}" text-anchor="middle" font-size="13" fill="${pal.txt}">${esc(monthShort(l))}</text>`;
    series.forEach((s, si) => { const v = s.values[i] || 0, bh = (v / max) * (h - p.t - p.b), bx = cx - (series.length * bw) / 2 + si * bw; g += `<rect x="${bx}" y="${h - p.b - bh}" width="${bw - 3}" height="${bh}" rx="4" fill="${pal[s.color || keys[si % 4]]}"><title>${esc(monthLabel(l))} — ${esc(s.name)} : ${fmt(v)}</title></rect>`; });
  });
  { const L = series.map((s, i) => [s.name, s.color || keys[i % 4]]); return svgWrap(g, w, h, exp, title, L, pal) + (exp ? '' : legend(L, pal)); }
}
function svgBars(items, pal = PAL_UI, exp = false, title = '') {
  if (!items.length) return chartEmpty();
  const w = 720, row = 42, p = { l: 200, r: 150, t: 12, b: 12 }, h = p.t + p.b + items.length * row, max = Math.max(1, ...items.map(i => i.value));
  let g = '';
  items.forEach((it, i) => {
    const yy = p.t + i * row, bw = Math.max(2, (it.value / max) * (w - p.l - p.r));
    g += `<text x="${p.l - 10}" y="${yy + 24}" text-anchor="end" font-size="14" fill="${pal.txt}">${esc(it.name.length > 24 ? it.name.slice(0, 23) + '…' : it.name)}</text><rect x="${p.l}" y="${yy + 7}" width="${bw}" height="22" rx="6" fill="${it.color ? pal[it.color] : pal.bar}"><title>${esc(it.name)} : ${esc(it.label)}</title></rect><text x="${p.l + bw + 8}" y="${yy + 24}" font-size="13" fill="${pal.txt}">${esc(it.label)}</text>`;
  });
  return svgWrap(g, w, h, exp, title);
}
function svgGrouped(items, pal = PAL_UI, exp = false, title = '') {
  if (!items.length) return chartEmpty();
  const w = 720, row = 58, p = { l: 190, r: 150, t: 12, b: 12 }, h = p.t + p.b + items.length * row, max = Math.max(1, ...items.flatMap(i => [i.target, i.actual]));
  let g = '';
  items.forEach((it, i) => {
    const yy = p.t + i * row, tw = (it.target / max) * (w - p.l - p.r), aw = (it.actual / max) * (w - p.l - p.r);
    g += `<text x="${p.l - 10}" y="${yy + 30}" text-anchor="end" font-size="14" fill="${pal.txt}">${esc(it.name.length > 22 ? it.name.slice(0, 21) + '…' : it.name)}</text><rect x="${p.l}" y="${yy + 6}" width="${Math.max(1, tw)}" height="18" rx="5" fill="${pal.bar2}"><title>Cible : ${fmt(it.target)}</title></rect><rect x="${p.l}" y="${yy + 28}" width="${Math.max(1, aw)}" height="18" rx="5" fill="${pal.bar}"><title>Réalisé : ${fmt(it.actual)}</title></rect><text x="${p.l + Math.max(tw, aw) + 8}" y="${yy + 40}" font-size="13" fill="${pal.txt}">${pct(it.target ? it.actual / it.target * 100 : 0, 0)}</text>`;
  });
  { const L = [['Cible', 'bar2'], ['Solde', 'bar']]; return svgWrap(g, w, h, exp, title, L, pal) + (exp ? '' : legend(L, pal)); }
}

/* ---------- analyses (données communes aux écrans et aux exports) ---------- */
function analysis(f = UI.filter) {
  let ms = monthsAsc().filter(m => (!f.from || m.month >= f.from) && (!f.to || m.month <= f.to)); const oid = f.obj;
  const planV = ms.map(m => oid ? planned(m, oid) : monthTotals(m).total), basisV = ms.map(m => oid ? amt(m, oid) : objectives().reduce((s, o) => s + amt(m, o.id), 0));
  const realV = ms.map(m => oid ? (m.actual && typeof m.actual[oid] === 'number' ? m.actual[oid] : null) : (hasActual(m) ? actualTotal(m) : null));
  const availV = ms.map(m => m.available);
  const base = (oid ? (objById(oid)?.initial || 0) : objectives().reduce((s, o) => s + o.initial, 0)) + (ms.length ? monthsAsc().filter(m => m.month < ms[0].month).reduce((s, m) => s + (oid ? amt(m, oid) : objectives().reduce((a, o) => a + amt(m, o.id), 0)), 0) : 0);
  let cum = base; const cumV = basisV.map(v => (cum += v));
  const dist = objectives().map(o => ({ name: o.name, value: ms.reduce((s, m) => s + amt(m, o.id), 0) })).filter(x => x.value > EPS && (!oid || objById(oid)?.name === x.name)).sort((a, b) => b.value - a.value);
  const alertsOf = m => { const A = issues(evaluateMonth(m)); return oid ? A.filter(a => a.objId === oid) : A; };
  const scores = ms.map(m => { const A = alertsOf(m); return Math.max(0, 100 - A.filter(a => a.sev === 'critical').length * 40 - A.filter(a => a.sev === 'warning').length * 20); });
  const unalloc = r3(ms.reduce((s, m) => s + Math.max(0, monthTotals(m).remaining), 0)), over = r3(ms.reduce((s, m) => s + Math.max(0, -monthTotals(m).remaining), 0));
  const income = ms.filter(m => m.income > 0), rate = income.length ? income.reduce((s, m) => s + monthTotals(m).total, 0) / income.reduce((s, m) => s + m.income, 0) * 100 : null;
  const withReal = ms.filter(m => hasActual(m)), gap = r3(withReal.reduce((s, m) => s + Object.keys(m.actual).reduce((a, id) => a + m.actual[id] - planned(m, id), 0), 0));
  return { ms, labels: ms.map(m => m.month), planV, basisV, realV, availV, cumV, dist, scores, unalloc, over, rate, gap, withReal, oid, compliant: scores.filter(s => s === 100).length, allocated: basisV.reduce((s, v) => s + v, 0), available: availV.reduce((s, v) => s + v, 0) };
}
function chartSet(A, pal = PAL_UI, exp = false) {
  const tot = A.dist.reduce((s, d) => s + d.value, 0) || 1;
  return {
    monthly: svgLine(A.labels, [{ name: 'Disponible', values: A.availV }, { name: 'Prévu', values: A.planV, color: 'b' }, { name: 'Réalisé', values: A.realV, color: 'c', dash: true }], pal, exp, 'Évolution mensuelle'),
    cumul: svgLine(A.labels, [{ name: 'Épargne cumulée', values: A.cumV }], pal, exp, 'Épargne cumulée'),
    dist: svgBars(A.dist.map(d => ({ name: d.name, value: d.value, label: fmt(d.value) + ' · ' + pct(d.value / tot * 100, 0) })), pal, exp, 'Répartition par objectif'),
    targets: svgGrouped(objectives().filter(o => !o.archived).map(o => ({ name: o.name, target: effTarget(o), actual: balance(o) })), pal, exp, 'Objectifs : cible et solde'),
    comp: svgBars(A.ms.map((m, i) => ({ name: monthLabel(m.month), value: A.scores[i], label: pct(A.scores[i], 0), color: A.scores[i] >= 80 ? 'c' : A.scores[i] >= 60 ? 'b' : 'd' })), pal, exp, 'Respect du plan mensuel'),
    pr: svgCols(A.withReal.map(m => m.month), [{ name: 'Prévu', values: A.withReal.map(m => Object.keys(m.actual).reduce((s, id) => s + planned(m, id), 0)), color: 'b' }, { name: 'Réalisé', values: A.withReal.map(m => actualTotal(m)), color: 'a' }], pal, exp, 'Plan et réel')
  };
}

/* ---------- coque ---------- */
function canRerender() { return !MODALS.length && !document.activeElement?.closest?.('input,textarea,select'); }
function syncDot() { return SY.state === 'err' ? '<i class="dot"></i>' : (CFG.gh && CFG.dirty ? '<i class="dot o"></i>' : (CFG.gh && SY.state === 'ok' ? '<i class="dot g"></i>' : '')); }
function refreshSyncUI() { const b = $('#syncBtn'); if (b) { b.innerHTML = ic('cloud') + syncDot(); } const s = $('#syncStatus'); if (s && UI.page === 'sync') s.innerHTML = syncStatusHtml(); }
function render() {
  const app = $('#app'); if (!db) { renderAuth(); return; }
  document.documentElement.dataset.theme = PREF.theme;
  const cur = UI.page, inPlus = PAGES_PLUS.some(p => p[0] === cur);
  const nav = PAGES_MAIN.map(([k, t, i]) => `<button data-act="go" data-v="${k}" class="${(k === cur || (k === 'plus' && (inPlus || cur === 'plus'))) ? 'on' : ''}">${ic(i)}<span>${t}</span></button>`).join('');
  const side = [['home', 'Accueil', 'home'], ['months', 'Affectation', 'cal'], ['objectives', 'Objectifs', 'target'], ['pilot', 'Pilotage', 'trend'], ...PAGES_PLUS.map(p => [p[0], p[1].replace(' et rapports', '').replace('Contrôle de cohérence', 'Cohérence').replace('Sauvegarde et données', 'Données').replace('Paramètres et sécurité', 'Paramètres').replace('Journal d’audit', 'Journal'), p[2]])]
    .map(([k, t, i]) => `<button data-act="go" data-v="${k}" class="${k === cur ? 'on' : ''}">${ic(i)}<span>${t}</span></button>`).join('');
  app.innerHTML = `<div class="shell"><aside class="side"><div class="brand-s">${logo('horizontal')}<span>${APP_NAME}</span></div>${side}<div class="sp"></div><button data-act="lock">${ic('lock')}<span>Verrouiller</span></button></aside>
  <div class="main"><header class="top">${logo('monogramme', 'top-logo')}<div class="ttl">${esc(TITLES[cur] || '')}</div><button class="ib" data-act="discreet" aria-label="Masquer les montants" title="Mode discret">${ic(PREF.discreet ? 'eyeoff' : 'eye')}</button><button class="ib" id="syncBtn" data-act="go" data-v="sync" aria-label="Synchronisation">${ic('cloud')}${syncDot()}</button><button class="ib" data-act="theme" aria-label="Thème clair ou sombre">${ic(PREF.theme === 'dark' ? 'sun' : 'moon')}</button><button class="ib" data-act="lock" aria-label="Verrouiller">${ic('lock')}</button></header>
  <main class="page" id="view"></main></div></div><nav class="bottom">${nav}</nav>`;
  renderView();
}
function renderView() {
  const v = $('#view'); if (!v) return; const f = PAGE_FN[UI.page] || pHome;
  v.innerHTML = (PAGES_PLUS.some(p => p[0] === UI.page) ? `<button class="back" data-act="go" data-v="plus">${ic('back')} Plus</button>` : '') + f();
  if (UI.page === 'pilot') scenarioUpdate();
}
const head = (eye, title, lead = '') => `<div class="eyebrow">${eye}</div><h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}`;
const badge = (cls, t) => `<span class="badge ${cls}">${t}</span>`;
const msgHtml = a => `<div class="msg ${a.sev}">${ic(a.sev === 'info' ? 'info' : 'alert')}<span>${esc(a.msg)}</span></div>`;

/* ---------- accueil ---------- */
function toDo() {
  const L = [], ms = monthsAsc(), last = ms[ms.length - 1], cur = localMonth();
  if (last) { const is = issues(evaluateMonth(last)); if (is.length) L.push({ c: is.some(a => a.sev === 'critical') ? 'red' : '', t: `${is.length} alerte${is.length > 1 ? 's' : ''} sur ${monthLabel(last.month)}`, s: is[0].msg, act: 'openMonth', id: last.id }); }
  if (!monthByKey(cur)) L.push({ c: 'blu', t: 'Mois en cours non saisi', s: `Affectez ${monthLabel(cur)} pour garder le plan à jour.`, act: 'newMonth', v: cur });
  const miss = missingMonths(); if (miss.length) L.push({ c: '', t: `${miss.length} mois manquant${miss.length > 1 ? 's' : ''} dans l’historique`, s: miss.slice(0, 3).map(monthLabel).join(', ') + (miss.length > 3 ? '…' : ''), act: 'go', v: 'coherence' });
  const toConfirm = ms.filter(m => m.month < cur && !m.closed && !hasActual(m)).length; if (toConfirm) L.push({ c: 'blu', t: `${toConfirm} mois passé${toConfirm > 1 ? 's' : ''} sans « réalisé »`, s: 'Confirmez les virements réels, puis clôturez le mois.', act: 'chipMonths', v: 'confirm' });
  const late = objectives().filter(o => o.active && !o.archived && objStats(o).status.k === 'late'); if (late.length) L.push({ c: 'red', t: `${late.length} objectif${late.length > 1 ? 's' : ''} en retard sur la date cible`, s: late.map(o => o.name).join(', '), act: 'go', v: 'pilot' });
  const done = objectives().filter(o => o.active && !o.archived && o.target > 0 && objStats(o).status.k === 'done'); if (done.length) L.push({ c: 'grn', t: `Objectif atteint : ${done.map(o => o.name).join(', ')}`, s: 'Désactivez-le ou réaffectez les versements.', act: 'go', v: 'objectives' });
  const days = db.settings.lastBackup ? Math.floor((Date.now() - db.settings.lastBackup) / 864e5) : null;
  if (days === null || days >= 7) L.push({ c: 'blu', t: days === null ? 'Aucune sauvegarde téléchargée' : `Dernière sauvegarde il y a ${days} jours`, s: 'Téléchargez une copie (la copie locale automatique ne remplace pas un fichier).', act: 'go', v: 'data' });
  if (SY.state === 'err') L.push({ c: 'red', t: 'Synchronisation en erreur', s: SY.err, act: 'go', v: 'sync' });
  return L;
}
function missingMonths() { const ms = monthsAsc(); if (ms.length < 2) return []; const have = new Set(ms.map(m => m.month)), out = []; for (let k = ms[0].month; k < ms[ms.length - 1].month; k = addMonths(k, 1)) if (!have.has(k)) out.push(k); return out; }
function monthRow(m) {
  const t = monthTotals(m), st = monthStatus(m), A = issues(evaluateMonth(m)), crit = A.some(a => a.sev === 'critical');
  return `<button class="row ${crit ? 's-late' : A.length ? 's-soon' : (m.closed ? 's-paid' : 's-ok')}" data-act="openMonth" data-id="${esc(m.id)}"><div><div class="t">${esc(monthLabel(m.month))}</div><small>Disponible ${fmt(m.available)} · Affecté ${fmt(t.total)}${hasActual(m) ? ' · Réalisé ' + fmt(actualTotal(m)) : ''}</small></div><div class="amt">${fmt(t.total)}</div><div class="meta">${badge(st.cls, st.label)}${A.length ? badge(crit ? 'b-red' : 'b-org', A.length + ' alerte' + (A.length > 1 ? 's' : '')) : badge('b-grn', 'Conforme')}${m.income > 0 ? `<span class="tag">Épargne ${pct(t.total / m.income * 100, 0)}</span>` : ''}</div></button>`;
}
function pHome() {
  const ms = monthsAsc(), last = ms[ms.length - 1], objs = objectives().filter(o => o.active && !o.archived), td = toDo();
  const A = analysis({ from: '', to: '', obj: '' }), rate = (() => { const r = ms.slice(-12).filter(m => m.income > 0); return r.length ? r.reduce((s, m) => s + monthTotals(m).total, 0) / r.reduce((s, m) => s + m.income, 0) * 100 : null; })();
  const al = last ? issues(evaluateMonth(last)).length : 0, late = objs.filter(o => objStats(o).status.k === 'late').length, tgtSum = objectives().filter(o => !o.archived).reduce((s, o) => s + effTarget(o), 0);
  const hz = ms.slice(-UI.horizon);
  return `<div class="eyebrow">${esc(longDate())}</div><h1>${greet()} ${esc(db.settings.userName.trim().split(/\s+/)[0])}</h1><p class="lead">Voici où en est votre épargne pilotée.</p>
  <div class="kpis"><div class="kpi" data-act="go" data-v="objectives"><small>Épargne cumulée</small><b>${fmt(totalSaved())}</b><span>sur ${fmt(tgtSum)} de cibles</span></div>
  <div class="kpi" data-act="go" data-v="analytics"><small>Taux d’épargne</small><b>${rate == null ? '—' : pct(rate, 1)}</b><span>${rate == null ? 'Saisissez vos revenus' : '12 derniers mois'}</span></div>
  <div class="kpi ${al ? 'org' : 'grn'}" data-act="${last ? 'openMonth' : 'newMonth'}" data-id="${last ? esc(last.id) : ''}"><small>Alertes du dernier mois</small><b>${last ? al : '—'}</b><span>${last ? esc(monthLabel(last.month)) : 'Aucun mois saisi'}</span></div>
  <div class="kpi ${late ? 'red' : ''}" data-act="go" data-v="pilot"><small>Objectifs en retard</small><b>${late}</b><span>sur ${objs.length} actif${objs.length > 1 ? 's' : ''}</span></div></div>
  <div class="acts"><button class="btn pri" data-act="newMonth">${ic('plus')} Nouvelle affectation</button><button class="btn" data-act="go" data-v="pilot">${ic('trend')} Pilotage</button></div>
  <div class="card"><h3>À traiter</h3>${td.length ? td.map(t => `<button class="alertrow ${t.c}" data-act="${t.act}" ${t.id ? `data-id="${esc(t.id)}"` : ''} ${t.v ? `data-v="${esc(t.v)}"` : ''}>${ic(t.c === 'grn' ? 'check' : t.c === 'blu' ? 'info' : 'alert')}<div class="g"><b>${esc(t.t)}</b><small>${esc(t.s)}</small></div></button>`).join('') : `<div class="msg ok">${ic('check')}<span>Tout est en ordre.</span></div>`}</div>
  <div class="card"><h3>Progression des objectifs</h3>${objs.map(o => { const s = objStats(o); return `<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(o.name)}</b><span>${fmt(s.bal)} / ${fmt(s.tgt)}</span></div><div class="prog ${s.status.k === 'done' ? 'ok' : s.status.k === 'late' ? 'late' : ''}"><i style="width:${s.pct.toFixed(1)}%"></i></div><small style="color:var(--mut)">${pct(s.pct)} · reste ${fmt(s.rem)} ${badge(s.status.cls, s.status.label)}</small></div>`; }).join('') || '<div class="empty">Aucun objectif actif.</div>'}</div>
  <div class="card"><h3>Disponible et affecté</h3><div class="chips">${[3, 6, 12].map(n => `<button class="chip ${UI.horizon === n ? 'on' : ''}" data-act="horizon" data-v="${n}">${n} mois</button>`).join('')}</div><div class="chart-wrap">${svgCols(hz.map(m => m.month), [{ name: 'Disponible', values: hz.map(m => m.available), color: 'b' }, { name: 'Affecté', values: hz.map(m => monthTotals(m).total), color: 'a' }])}</div></div>
  <div class="card"><h3>Derniers mois</h3>${ms.slice(-4).reverse().map(monthRow).join('') || '<div class="empty">Aucune affectation enregistrée.</div>'}</div>`;
}

/* ---------- affectation mensuelle ---------- */
function pMonths() {
  const ms = monthsAsc().reverse(), cur = localMonth(), c = UI.chip.months;
  const cnt = { all: ms.length, confirm: ms.filter(m => m.month < cur && !m.closed && !hasActual(m)).length, alert: ms.filter(m => issues(evaluateMonth(m)).length).length, closed: ms.filter(m => m.closed).length };
  const list = ms.filter(m => c === 'all' || (c === 'confirm' && m.month < cur && !m.closed && !hasActual(m)) || (c === 'alert' && issues(evaluateMonth(m)).length) || (c === 'closed' && m.closed));
  const miss = c === 'all' ? missingMonths().reverse() : [];
  return head('Affectation mensuelle', 'Mois', 'Prévu, réalisé et clôture de chaque mois. Les règles de chaque mois sont figées à l’enregistrement.') +
    `<div class="acts"><button class="btn pri" data-act="newMonth">${ic('plus')} Nouvelle affectation</button></div>
  <div class="chips">${[['all', 'Tous'], ['confirm', 'À confirmer'], ['alert', 'Avec alertes'], ['closed', 'Clôturés']].map(([k, t]) => `<button class="chip ${c === k ? 'on' : ''}" data-act="chipMonths" data-v="${k}">${t}<small>${cnt[k]}</small></button>`).join('')}</div>
  ${miss.length ? `<div class="note">Mois manquants : ${miss.map(k => `<button class="btn sm" data-act="newMonth" data-v="${k}" style="margin:2px">${esc(monthShort(k))}</button>`).join('')}</div>` : ''}
  ${list.map(monthRow).join('') || '<div class="empty">Aucun mois dans cette vue.</div>'}`;
}

/* ---------- objectifs ---------- */
function objRow(o) {
  const s = objStats(o);
  return `<button class="row ${o.archived || !o.active ? 's-off' : ''} ${s.status.k === 'late' ? 's-late' : s.status.k === 'done' ? 's-paid' : 's-ok'}" data-act="openObj" data-id="${esc(o.id)}"><div><div class="t">${esc(o.name)}</div><small>${fmt(s.bal)} / ${fmt(s.tgt)}${o.targetMonths > 0 ? ` (${o.targetMonths} mois de charges)` : ''}${o.date ? ' · cible ' + fmtDate(o.date) : ''}</small></div><div class="amt">${pct(s.pct, 0)}</div><div style="grid-column:1/-1"><div class="prog ${s.status.k === 'done' ? 'ok' : ''}"><i style="width:${s.pct.toFixed(1)}%"></i></div></div><div class="meta">${badge(s.status.cls, s.status.label)}<span class="tag">Priorité ${o.priority}</span>${o.required ? '<span class="tag">Obligatoire</span>' : ''}${!o.active ? '<span class="tag">Inactif</span>' : ''}${o.archived ? '<span class="tag">Archivé</span>' : ''}<span class="tag">Minimum ${fmt(o.minimum)}</span><span data-act="moveObj" data-id="${esc(o.id)}" data-v="-1" class="tag" role="button" aria-label="Monter">${ic('up')}</span><span data-act="moveObj" data-id="${esc(o.id)}" data-v="1" class="tag" role="button" aria-label="Descendre">${ic('down')}</span></div></button>`;
}
function pObjectives() {
  const all = objectives(), c = UI.chip.obj, f = { act: o => o.active && !o.archived, off: o => !o.active && !o.archived, arc: o => o.archived, all: () => true };
  return head('Objectifs et enveloppes', 'Objectifs', 'Cible, solde de départ, minimum, date cible et priorité. Un objectif avec historique s’archive au lieu de se supprimer.') +
    `<div class="acts"><button class="btn pri" data-act="newObj">${ic('plus')} Ajouter un objectif</button></div>
  <div class="chips">${[['act', 'Actifs'], ['off', 'Inactifs'], ['arc', 'Archivés'], ['all', 'Tous']].map(([k, t]) => `<button class="chip ${c === k ? 'on' : ''}" data-act="chipObj" data-v="${k}">${t}<small>${all.filter(f[k]).length}</small></button>`).join('')}</div>
  ${all.filter(f[c]).map(objRow).join('') || '<div class="empty">Aucun objectif dans cette vue.</div>'}
  <p class="total">Cumul des soldes : ${fmt(totalSaved())} · inclut les objectifs inactifs et archivés</p>`;
}

/* ---------- pilotage ---------- */
function pPilot() {
  const objs = objectives().filter(o => o.active && !o.archived).sort((a, b) => a.priority - b.priority || a.order - b.order), ms = monthsAsc();
  const reqSum = objs.reduce((s, o) => s + (objStats(o).req || 0), 0), av3 = ms.length ? ms.slice(-3).reduce((s, m) => s + m.available, 0) / Math.min(3, ms.length) : db.settings.monthlyRef;
  const withDate = objs.filter(o => o.date && objStats(o).rem > 0).length;
  const cap = !withDate ? '<div class="msg info">' + ic('info') + '<span>Renseignez une date cible sur vos objectifs pour calculer le versement mensuel requis.</span></div>'
    : reqSum > av3 + EPS ? `<div class="msg warning">${ic('alert')}<span>Versements requis : ${fmt(reqSum)} / mois pour un disponible moyen de ${fmt(av3)} — il manque ${fmt(reqSum - av3)} / mois. Revoyez des dates ou des cibles.</span></div>`
      : `<div class="msg ok">${ic('check')}<span>Versements requis : ${fmt(reqSum)} / mois pour un disponible moyen de ${fmt(av3)} — marge de ${fmt(av3 - reqSum)} / mois.</span></div>`;
  return head('Pilotage', 'Projections', 'Échéances estimées, versement requis pour tenir les dates cibles, et scénarios.') +
    `<div class="card"><h3>Capacité mensuelle</h3>${cap}</div>
  <div class="card"><h3>Scénario « et si… »</h3><p class="sub">Simulez un versement supplémentaire et un rendement annuel sur un objectif.</p>
  <div class="grid2"><label class="f"><span>Objectif</span><select data-bind="sc.obj">${objs.map(o => `<option value="${esc(o.id)}" ${UI.sc.obj === o.id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>
  <label class="f"><span>Versement supplémentaire par mois</span><input type="number" step="0.001" min="0" data-bind="sc.extra" value="${UI.sc.extra}"></label>
  <label class="f"><span>Rendement annuel (%)</span><input type="number" step="0.1" min="0" max="50" data-bind="sc.rate" value="${UI.sc.rate}"></label></div><div id="scres"></div></div>
  ${objs.map(o => { const s = objStats(o); return `<div class="card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">${esc(o.name)}</h3>${badge(s.status.cls, s.status.label)}</div>
  <div class="prog ${s.status.k === 'done' ? 'ok' : ''}"><i style="width:${s.pct.toFixed(1)}%"></i></div><small style="color:var(--mut)">${fmt(s.bal)} / ${fmt(s.tgt)} · ${pct(s.pct)}</small>
  <div class="mgrid"><div><small>Montant restant</small><b>${fmt(s.rem)}</b></div>
  <div><small>Date cible</small><b>${o.date ? fmtDate(o.date) : '—'}</b><span class="sub2">${o.date ? (s.n > 0 ? s.n + ' versement' + (s.n > 1 ? 's' : '') + ' restant' + (s.n > 1 ? 's' : '') : 'Date dépassée') : 'Non définie'}</span></div>
  <div><small>Versement requis</small><b>${s.req == null ? '—' : fmt(s.req)}</b><span class="sub2">${s.req == null ? 'Ajoutez une date cible' : (s.gap > EPS ? 'Manque ' + fmt(s.gap) + ' / mois' : 'Rythme suffisant')}</span></div>
  <div><small>Rythme réel (3 mois)</small><b>${fmt(s.sp.avg3)}</b><span class="sub2">Moyenne depuis le début : ${fmt(s.sp.avgAll)}</span></div>
  <div><small>Échéance au rythme réel</small><b>${s.rem <= 0 ? 'Atteint' : s.kRef == null ? 'Non calculable' : esc(durationLabel(s.kRef))}</b><span class="sub2">${s.doneMonth ? esc(monthLabel(s.doneMonth)) : (s.ref > 0 ? '' : 'Aucun versement enregistré')}</span></div>
  <div><small>Échéance au minimum</small><b>${s.rem <= 0 ? 'Atteint' : s.kMin == null ? 'Non calculable' : esc(durationLabel(s.kMin))}</b><span class="sub2">${s.rem > 0 && s.kMin == null ? 'Minimum mensuel nul' : (s.minMonth ? esc(monthLabel(s.minMonth)) : '')}</span></div></div></div>`; }).join('') || '<div class="empty">Aucun objectif actif.</div>'}`;
}
function scenarioUpdate() {
  const box = $('#scres'); if (!box) return; const o = objById(UI.sc.obj) || activeObjs()[0]; if (!o) { box.innerHTML = ''; return; }
  if (!UI.sc.obj) UI.sc.obj = o.id;
  const s = objStats(o), extra = Math.max(0, num(UI.sc.extra)), rate = clamp(num(UI.sc.rate), 0, 50);
  const base = monthsToReach(s.bal, s.tgt, s.ref, o.rate || 0), scn = monthsToReach(s.bal, s.tgt, s.ref + extra, rate);
  const lab = k => k == null ? 'Non calculable' : (k === 0 ? 'Atteint' : durationLabel(k) + ' (' + monthLabel(completionMonth(k)) + ')');
  const diff = base != null && scn != null ? base - scn : null;
  box.innerHTML = `<div class="mgrid"><div><small>Au rythme actuel (${fmt(s.ref)})</small><b>${esc(lab(base))}</b></div><div><small>Avec ${fmt(extra)} en plus${rate ? ' et ' + pct(rate, 1) : ''}</small><b>${esc(lab(scn))}</b></div><div><small>Gain</small><b>${diff == null ? '—' : diff > 0 ? esc(durationLabel(diff)) + ' plus tôt' : 'Aucun'}</b></div></div>`;
}

/* ---------- analyses ---------- */
function xbar(k) { return `<div class="acts" data-xbar="${k}"><span class="tag" style="align-self:center">Exporter</span><button class="btn sm" data-act="exp" data-k="${k}" data-f="xlsx">${ic('download')} Excel</button><button class="btn sm" data-act="exp" data-k="${k}" data-f="docx">${ic('file')} Word</button><button class="btn sm" data-act="exp" data-k="${k}" data-f="pdf">${ic('file')} PDF</button><button class="btn sm" data-act="exp" data-k="${k}" data-f="csv">${ic('list')} CSV</button></div>`; }
function pAnalytics() {
  const f = UI.filter;
  return head('Analyses et rapports', 'Analyses', 'Évolution, répartition, respect du plan et écart plan / réel sur la période choisie.') +
    `<div class="tools t3"><label>Du mois<input type="month" data-bind="filter.from" value="${esc(f.from)}"></label><label>Au mois<input type="month" data-bind="filter.to" value="${esc(f.to)}"></label><label>Objectif<select data-bind="filter.obj"><option value="">Tous les objectifs</option>${objectives().map(o => `<option value="${esc(o.id)}" ${f.obj === o.id ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label></div>
  <div class="chips"><button class="chip" data-act="period" data-v="cur">Mois en cours</button><button class="chip" data-act="period" data-v="prev">Mois précédent</button><button class="chip" data-act="period" data-v="q">Trimestre</button><button class="chip" data-act="period" data-v="year">12 derniers mois</button><button class="chip" data-act="period" data-v="all">Toutes les périodes</button><button class="chip" data-act="period" data-v="clear">Effacer</button></div>
  ${xbar('report')}<div id="xres">${analyticsBody()}</div>`;
}
function analyticsBody() {
  const A = analysis(), C = chartSet(A), tot = A.dist.reduce((s, d) => s + d.value, 0), best = A.dist[0], last = A.ms[A.ms.length - 1];
  const wrap = (t, c, sub = '') => `<div class="card"><h3>${t}</h3>${sub ? `<p class="sub">${sub}</p>` : ''}<div class="chart-wrap">${c}</div></div>`;
  return `<div class="kpis"><div class="kpi"><small>Disponible analysé</small><b>${fmt(A.available)}</b><span>${A.ms.length} mois</span></div><div class="kpi"><small>Affecté (base de calcul)</small><b>${fmt(A.allocated)}</b><span>${A.available ? pct(A.allocated / A.available * 100) + ' du disponible' : ''}</span></div>
  <div class="kpi ${A.unalloc > EPS ? 'org' : ''}"><small>Non affecté</small><b>${fmt(A.unalloc)}</b><span>${A.over > EPS ? 'Sur-affecté : ' + fmt(A.over) : 'Aucune sur-affectation'}</span></div><div class="kpi"><small>Mois conformes</small><b>${A.ms.length ? pct(A.compliant / A.ms.length * 100, 0) : '—'}</b><span>${A.rate == null ? 'Taux d’épargne : revenus non saisis' : 'Taux d’épargne ' + pct(A.rate)}</span></div></div>
  <div class="charts">${wrap('Évolution mensuelle', C.monthly)}${wrap('Épargne cumulée', C.cumul, 'Soldes de départ inclus.')}${wrap('Répartition par objectif', C.dist)}${wrap('Objectifs : cible et solde', C.targets)}${wrap('Respect du plan mensuel', C.comp, 'Score = 100 % − 20 points par avertissement − 40 par alerte critique.')}${wrap('Plan et réel', C.pr, 'Mois où le réalisé est saisi.')}</div>
  <div class="card"><h3>Lecture automatique</h3>${[A.ms.length ? `<div class="msg info">${ic('info')}<span>Moyenne mensuelle affectée : ${fmt(A.allocated / A.ms.length)}.</span></div>` : '', best ? `<div class="msg info">${ic('info')}<span>Objectif le plus financé : ${esc(best.name)} avec ${fmt(best.value)} (${pct(best.value / (tot || 1) * 100, 0)} de l’épargne de la période).</span></div>` : '', last ? `<div class="msg info">${ic('info')}<span>Dernier mois (${esc(monthLabel(last.month))}) : ${fmt(monthTotals(last).total)} affectés sur ${fmt(last.available)} disponibles.</span></div>` : '',
    A.unalloc > EPS ? `<div class="msg warning">${ic('alert')}<span>${fmt(A.unalloc)} sont restés non affectés sur la période.</span></div>` : (A.ms.length ? `<div class="msg ok">${ic('check')}<span>Tout le disponible a été affecté sur la période.</span></div>` : ''),
    A.over > EPS ? `<div class="msg critical">${ic('alert')}<span>Sur-affectation détectée : ${fmt(A.over)}.</span></div>` : '', A.withReal.length ? `<div class="msg ${A.gap < -EPS ? 'warning' : 'info'}">${ic(A.gap < -EPS ? 'alert' : 'info')}<span>Écart plan / réel cumulé : ${A.gap >= 0 ? '+' : '−'}${fmt(Math.abs(A.gap))} sur ${A.withReal.length} mois.</span></div>` : ''].join('') || '<div class="empty">Pas encore de données.</div>'}</div>`;
}

/* ---------- règles ---------- */
function pRules() {
  const R = live(db.rules);
  return head('Règles et alertes', 'Règles', 'Vos règles s’ajoutent aux contrôles automatiques. Chaque mois est évalué avec les règles en vigueur à son enregistrement.') +
    `<div class="acts"><button class="btn pri" data-act="newRule">${ic('plus')} Ajouter une règle</button></div>
  ${R.map(r => { const o = objById(r.objectiveId); return `<button class="row ${r.active ? '' : 's-off'}" data-act="openRule" data-id="${esc(r.id)}"><div><div class="t">${esc(r.name)}</div><small>${esc(o ? o.name : 'Objectif supprimé')} · ${esc(RULE_TYPES[r.type])}${r.type !== 'nonzero' ? ' (' + r.value + (r.type === 'percentage' ? ' %' : '') + ')' : ''}</small></div><div class="amt">${badge(r.severity === 'critical' ? 'b-red' : r.severity === 'info' ? 'b-blu' : 'b-org', SEVERITIES[r.severity])}</div><div class="meta">${r.active ? badge('b-grn', 'Active') : badge('b-gray', 'Inactive')}<small>${esc(r.message)}</small></div></button>`; }).join('') || '<div class="empty">Aucune règle personnalisée.</div>'}
  <div class="card"><h3>Contrôles automatiques</h3>${['Le total affecté ne peut jamais dépasser le disponible (enregistrement bloqué).', 'Le reste non affecté est signalé en avertissement.', 'Un objectif obligatoire à zéro déclenche une alerte ; le minimum mensuel s’applique aux objectifs obligatoires (simple recommandation pour les autres).', 'Un objectif déjà atteint n’est plus contrôlé ; un versement dessus est signalé pour réaffectation.', 'Une seule alerte par objectif et par mois : les doublons sont évités.', 'La somme des minimums obligatoires est comparée au disponible.', 'L’écart entre le prévu et le réalisé est contrôlé dès que le réalisé est saisi.'].map(t => `<div class="msg info">${ic('info')}<span>${t}</span></div>`).join('')}</div>`;
}

/* ---------- menu « Plus » ---------- */
function pPlus() {
  return head('Menu', 'Plus', 'Analyses, contrôles, sauvegarde et paramètres.') + `<div class="menu">${PAGES_PLUS.map(([k, t, i, s]) => `<button data-act="go" data-v="${k}">${ic(i)}<span><b>${t}</b><small>${s}</small></span></button>`).join('')}<button data-act="lock">${ic('lock')}<span><b>Verrouiller</b><small>Retour à l’écran du mot de passe</small></span></button></div>`;
}
const PAGE_FN = { home: pHome, months: pMonths, objectives: pObjectives, pilot: pPilot, analytics: pAnalytics, rules: pRules, plus: pPlus };

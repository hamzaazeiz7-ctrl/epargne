'use strict';
/* SGC Épargne Pilotée — import Excel / CSV (aperçu avant import) et modèle Excel */

async function unzip(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf); let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Fichier Excel invalide (.xlsx attendu)');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true), total = 0; const ent = {};
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), us = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    total += us; if (total > 60e6) throw new Error('Fichier trop volumineux');
    ent[td.decode(u8.subarray(p + 46, p + 46 + nl))] = { method, cs, lo }; p += 46 + nl + el + cl;
  }
  return {
    has: n => !!ent[n],
    async text(name) {
      const x = ent[name]; if (!x) return null; const nl = dv.getUint16(x.lo + 26, true), el = dv.getUint16(x.lo + 28, true), s = x.lo + 30 + nl + el, data = u8.subarray(s, s + x.cs);
      if (x.method === 0) return td.decode(data);
      if (x.method === 8) return td.decode(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      throw new Error('Compression non prise en charge');
    }
  };
}
const dom = t => new DOMParser().parseFromString(t, 'application/xml');
const colIdx = ref => { const m = /^([A-Z]+)/.exec(ref); let n = 0; for (const ch of m[1]) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
async function readXlsx(buf) {
  const z = await unzip(buf), wb = dom(await z.text('xl/workbook.xml') || ''), rels = dom(await z.text('xl/_rels/workbook.xml.rels') || '');
  const sheets = [...wb.getElementsByTagName('sheet')].map(s => ({ name: s.getAttribute('name'), rid: s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') }));
  if (!sheets.length) throw new Error('Aucune feuille dans ce fichier');
  const pick = sheets.find(s => /saisie|import|d[ée]tail|donn/i.test(s.name)) || sheets[0], rel = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === pick.rid);
  let target = rel ? rel.getAttribute('Target') : 'worksheets/sheet1.xml'; target = target.startsWith('/') ? target.slice(1) : 'xl/' + target;
  const shared = []; const ss = await z.text('xl/sharedStrings.xml'); if (ss) [...dom(ss).getElementsByTagName('si')].forEach(si => shared.push([...si.getElementsByTagName('t')].map(t => t.textContent).join('')));
  const dateXf = new Set(), st = await z.text('xl/styles.xml');
  if (st) { const sd = dom(st), cf = {}; [...sd.getElementsByTagName('numFmt')].forEach(n => cf[n.getAttribute('numFmtId')] = n.getAttribute('formatCode')); const xfs = sd.getElementsByTagName('cellXfs')[0]; if (xfs) [...xfs.getElementsByTagName('xf')].forEach((xf, i) => { const id = +xf.getAttribute('numFmtId'), code = cf[id] || ''; if ((id >= 14 && id <= 22) || (id >= 27 && id <= 36) || (id >= 45 && id <= 47) || (id >= 50 && id <= 58) || (/[dy]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]/g, '')) && !/^0|#/.test(code))) dateXf.add(i); }); }
  const sh = dom(await z.text(target) || ''), rows = [];
  [...sh.getElementsByTagName('row')].forEach(r => {
    const arr = [], rn = +r.getAttribute('r') || rows.length + 1;
    [...r.getElementsByTagName('c')].forEach(c => {
      const ref = c.getAttribute('r'), t = c.getAttribute('t'), s = +c.getAttribute('s') || 0, v = c.getElementsByTagName('v')[0]?.textContent; let val = null;
      if (t === 's') val = shared[+v]; else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join(''); else if (t === 'str' || t === 'b') val = v; else if (v != null && v !== '') { val = Number(v); if (dateXf.has(s) && val > 0) { const d = new Date(Math.round((val - 25569) * 864e5)); val = d.toISOString().slice(0, 10); } }
      arr[colIdx(ref)] = val;
    }); arr._n = rn; rows.push(arr);
  });
  return rows;
}
function parseCsv(text) {
  text = text.replace(/^﻿/, ''); const first = text.split(/\r?\n/)[0] || '', d = [';', '\t', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0], rows = []; let row = [], cur = '', q = false, n = 1;
  const push = () => { row.push(cur); cur = ''; }, end = () => { push(); if (row.some(c => c !== '')) { row._n = n; rows.push(row); } row = []; n++; };
  for (let i = 0; i < text.length; i++) { const ch = text[i]; if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === d) push(); else if (ch === '\n') end(); else if (ch !== '\r') cur += ch; }
  if (cur !== '' || row.length) end(); return rows;
}
const nk = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const HEAD = { month: ['mois', 'month', 'periode'], available: ['disponible', 'montantdisponible'], income: ['revenu', 'revenus', 'revenunet'], expenses: ['charges', 'depenses'], obj: ['objectif', 'enveloppe', 'objectifs'], planned: ['prevu', 'affectation', 'affecte', 'montant', 'montantprevu'], real: ['realise', 'reel', 'vire', 'montantrealise'], note: ['observation', 'note', 'commentaire'] };
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
function parseMonthCell(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') { if (v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 7); return null; }
  const s = String(v).trim(); let m;
  if ((m = /^(\d{4})-(\d{2})(-\d{2})?/.exec(s))) return isMonth(m[1] + '-' + m[2]) ? m[1] + '-' + m[2] : null;
  if ((m = /^(\d{1,2})\/(\d{4})$/.exec(s))) return m[2] + '-' + pad(+m[1]);
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) return m[3] + '-' + pad(+m[2]);
  const t = nk(s).replace(/\d+$/, ''), y = /(\d{4})/.exec(s), i = MOIS.indexOf(t); if (i >= 0 && y) return y[1] + '-' + pad(i + 1);
  return null;
}
function parseAmt(v) {
  if (v == null || v === '') return null; if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  let s = String(v).replace(/[\s  ]/g, '').replace(/[A-Za-z]+$/, ''); if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.'); else s = s.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}
function parseImport(rows) {
  const res = { errors: [], months: new Map(), lines: 0, unknown: new Set() };
  let hi = -1, map = {};
  for (let i = 0; i < Math.min(rows.length, 15); i++) { const m = {}; (rows[i] || []).forEach((c, j) => { const k = nk(c).replace(/^\*|\*$/g, ''); for (const [f, al] of Object.entries(HEAD)) if (al.includes(k) && m[f] === undefined) m[f] = j; }); if (m.month !== undefined && m.obj !== undefined && Object.keys(m).length >= 3) { hi = i; map = m; break; } }
  if (hi < 0) throw new Error('En-têtes introuvables : il faut au minimum les colonnes Mois, Objectif et Prévu (voir le modèle Excel).');
  const names = new Map(objectives().map(o => [nk(o.name), o]));
  for (let i = hi + 1; i < rows.length; i++) {
    const r = rows[i] || [], ln = r._n || i + 1; if (!r.some(c => c != null && c !== '')) continue; res.lines++;
    const mk = parseMonthCell(r[map.month]); if (!mk) { res.errors.push(`Ligne ${ln} : mois illisible (« ${r[map.month] ?? ''} »)`); continue; }
    const get = f => map[f] === undefined ? null : parseAmt(r[map[f]]);
    const bad = ['available', 'income', 'expenses', 'planned', 'real'].filter(f => { const v = get(f); return v !== null && (Number.isNaN(v) || v < 0); });
    if (bad.length) { res.errors.push(`Ligne ${ln} : montant invalide (${bad.join(', ')})`); continue; }
    let M = res.months.get(mk); if (!M) { M = { month: mk, available: null, income: null, expenses: null, note: '', al: {}, ac: {}, names: {}, lines: [] }; res.months.set(mk, M); }
    M.lines.push(ln);
    for (const f of ['available', 'income', 'expenses']) { const v = get(f); if (v !== null) { if (M[f] !== null && Math.abs(M[f] - v) > EPS) res.errors.push(`Ligne ${ln} : ${f === 'available' ? 'disponible' : f === 'income' ? 'revenu' : 'charges'} différent de la ligne précédente pour ${mk} (la première valeur est conservée)`); else M[f] = v; } }
    if (map.note !== undefined && r[map.note]) M.note = String(r[map.note]).slice(0, 500);
    const on = String(r[map.obj] ?? '').trim(), p = get('planned'), a = get('real');
    if (!on) { if (p || a) res.errors.push(`Ligne ${ln} : montant sans objectif`); continue; }
    if (p === null && a === null) continue;
    const o = names.get(nk(on)); if (!o) { res.unknown.add(on); M.names[on] = { p: p || 0, a, ln }; continue; }
    if (M.al[o.id] !== undefined) { res.errors.push(`Ligne ${ln} : objectif « ${o.name} » en double pour ${mk}`); continue; }
    M.al[o.id] = r3(p || 0); if (a !== null) M.ac[o.id] = r3(a);
  }
  return res;
}
function showImportPreview(res, fname) {
  const ms = [...res.months.values()].sort((a, b) => a.month.localeCompare(b.month)), exist = ms.filter(m => monthByKey(m.month));
  const unk = [...res.unknown];
  openModal('Aperçu de l’import', `<div class="hist"><div class="l"><span>Fichier</span><b>${esc(fname)}</b></div><div class="l"><span>Lignes lues</span><b>${res.lines}</b></div><div class="l"><span>Mois détectés</span><b>${ms.length}</b></div><div class="l"><span>Déjà enregistrés</span><b>${exist.length}</b></div><div class="l"><span>Erreurs</span><b class="${res.errors.length ? 'late-t' : ''}">${res.errors.length}</b></div></div>
  ${res.errors.length ? `<div class="msg warning">${ic('alert')}<span>${res.errors.slice(0, 8).map(esc).join('<br>')}${res.errors.length > 8 ? '<br>… ' + (res.errors.length - 8) + ' autre(s)' : ''}</span></div>` : ''}
  ${unk.length ? `<div class="msg warning">${ic('alert')}<span>Objectifs inconnus : ${unk.map(esc).join(', ')}</span></div>${F.s('mkobj', 'Objectifs inconnus', [['no', 'Ignorer ces lignes'], ['yes', 'Les créer (cible 0 à compléter)']], 'no')}` : ''}
  ${exist.length ? F.s('dup', `${exist.length} mois existent déjà (${exist.slice(0, 4).map(m => m.month).join(', ')}${exist.length > 4 ? '…' : ''})`, [['skip', 'Les ignorer'], ['replace', 'Les remplacer (mois clôturés exclus)']], 'skip') : ''}
  <div class="tscroll"><table class="t"><thead><tr><th>Mois</th><th class="r">Disponible</th><th class="r">Prévu</th><th>Statut</th></tr></thead><tbody>${ms.slice(0, 40).map(m => { const t = r3(Object.values(m.al).reduce((s, v) => s + v, 0)); return `<tr><td>${esc(monthLabel(m.month))}</td><td class="r">${fmt(m.available ?? t)}</td><td class="r">${fmt(t)}</td><td>${monthByKey(m.month) ? 'Existant' : 'Nouveau'}</td></tr>`; }).join('')}</tbody></table></div>`, {
    saveLabel: 'Importer', cls: 'wide', sticky: true, onSave: async f => {
      const mk = f.elements.mkobj?.value === 'yes', dup = f.elements.dup?.value || 'skip'; let added = 0, repl = 0, skipped = 0, errs = 0;
      if (!ms.length) { toast('Rien à importer.', true); return false; }
      await backupBefore('avant import Excel');
      for (const M of ms) {
        const al = { ...M.al }, ac = { ...M.ac };
        for (const [n, v] of Object.entries(M.names)) { if (!mk) continue; let o = objectives().find(x => nk(x.name) === nk(n)); if (!o) { o = mkObj({ name: n, order: objectives().length + 1, priority: 3, target: 0 }); o.cm = localMonth(); db.objectives.push(o); logAct(`Objectif « ${n} » créé par import`, 'création', 'objectif', true); } al[o.id] = r3(v.p); if (v.a != null) ac[o.id] = r3(v.a); }
        const total = r3(Object.values(al).reduce((s, v) => s + v, 0)), avail = M.available ?? total;
        if (total > avail + EPS) { res.errors.push(`${M.month} : affectations (${fmt(total)}) > disponible (${fmt(avail)}) — mois ignoré`); errs++; continue; }
        const ex = monthByKey(M.month);
        const rec = { month: M.month, available: r3(avail), income: M.income, expenses: M.expenses, allocations: Object.fromEntries(Object.entries(al).filter(([, v]) => v > 0)), actual: Object.keys(ac).length ? ac : null, note: M.note };
        if (ex) { if (dup === 'skip') { skipped++; continue; } if (ex.closed) { skipped++; res.errors.push(`${M.month} : mois clôturé, non remplacé`); continue; } Object.assign(ex, rec); ex.snap = currentSnap(); touch(ex); repl++; }
        else { db.months.push({ id: uid('month'), u: Date.now(), d: false, ...rec, closed: false, closedAt: 0, snap: currentSnap() }); added++; }
      }
      logAct(`Import ${fname} : ${added} mois ajoutés, ${repl} remplacés, ${skipped} ignorés, ${errs} en erreur`, 'import', 'mois', true); commit(); render();
      toast(`Import terminé : ${added} ajouté(s), ${repl} remplacé(s)${skipped ? ', ' + skipped + ' ignoré(s)' : ''}${errs ? ', ' + errs + ' en erreur' : ''}.`, errs > 0); return true;
    }
  });
}
async function importSheetFile(file) {
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error('Fichier trop volumineux (10 Mo maximum)');
    const rows = /\.xlsx$/i.test(file.name) ? await readXlsx(await file.arrayBuffer()) : parseCsv(await file.text());
    showImportPreview(parseImport(rows), file.name);
  } catch (e) { toast('Import impossible : ' + e.message, true); }
}
function downloadTemplate() {
  const T = (h, k, t, w) => ({ h, k, t, w }), mk = nextMonthKey(), objs = activeObjs();
  const doc = {
    title: APP_NAME + ' — Modèle d’import', subtitle: 'Une ligne par mois et par objectif. Renseignez au minimum Mois, Disponible, Objectif et Prévu.', filename: 'SGC_Epargne_Modele_import', kpis: [], charts: [],
    sections: [
      { title: 'Saisie', sheet: 'Saisie', cols: [T('Mois*', 'month', 'text', 14), T('Disponible*', 'avail', 'money', 16), T('Revenu', 'inc', 'money', 14), T('Charges', 'exp', 'money', 14), T('Objectif*', 'obj', 'text', 26), T('Prévu*', 'p', 'money', 14), T('Réalisé', 'a', 'money', 14), T('Observation', 'note', 'text', 30)], rows: objs.map((o, i) => ({ month: mk, avail: i === 0 ? db.settings.monthlyRef : null, inc: null, exp: null, obj: o.name, p: null, a: null, note: '' })) },
      { title: 'Mode d’emploi', sheet: 'Mode d’emploi', cols: [T('Colonne', 'c', 'text', 18), T('Obligatoire', 'o', 'text', 13), T('Description', 'd', 'text', 70), T('Exemple', 'e', 'text', 22)], rows: [{ c: 'Mois', o: 'Oui', d: 'Mois concerné : AAAA-MM, MM/AAAA ou « novembre 2026 ».', e: '2026-11' }, { c: 'Disponible', o: 'Oui', d: 'Montant net disponible du mois (une seule fois par mois suffit).', e: '2500' }, { c: 'Revenu / Charges', o: 'Non', d: 'Pour calculer le taux d’épargne et la cible en mois de charges.', e: '3200 / 700' }, { c: 'Objectif', o: 'Oui', d: 'Nom exact d’un objectif existant (voir la feuille Listes).', e: 'Appartement' }, { c: 'Prévu', o: 'Oui', d: 'Montant affecté à l’objectif ce mois-ci.', e: '1000' }, { c: 'Réalisé', o: 'Non', d: 'Montant réellement viré (laisser vide si non confirmé).', e: '1000' }, { c: 'Séparateurs', o: '', d: 'Les montants sont acceptés avec point ou virgule décimale. Les mois déjà présents sont signalés dans l’aperçu avant import.', e: '1 234,500' }] },
      { title: 'Listes', sheet: 'Listes', cols: [T('Objectifs existants', 'n', 'text', 30)], rows: objectives().map(o => ({ n: o.name })) }
    ]
  };
  downloadBlob(xlsxBuild(doc), '', doc.filename + '.xlsx'); logAct('Modèle d’import Excel téléchargé', 'export', 'import', true); commit();
}

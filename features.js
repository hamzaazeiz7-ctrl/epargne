'use strict';
/* SGC Épargne Pilotée — fenêtres, formulaires, actions, contrôles, journal, synchronisation, paramètres */
const MODALS = [];
function toast(msg, opt) {
  const err = opt === true || opt?.err, box = $('#toast'); if (!box) return;
  const d = document.createElement('div'); if (err) d.className = 'err';
  const s = document.createElement('span'); s.textContent = msg; d.appendChild(s);
  if (opt?.action) { const b = document.createElement('button'); b.textContent = opt.action.label; b.onclick = () => { opt.action.fn(); d.remove(); }; d.appendChild(b); }
  box.appendChild(d); setTimeout(() => d.remove(), opt?.action ? 9000 : 4200);
}
function openModal(title, body, o = {}) {
  const ov = document.createElement('div'); ov.className = 'ov' + (o.top ? ' topm' : '');
  const foot = o.foot !== undefined ? o.foot : `<button type="button" class="btn" data-act="closeModal">Annuler</button>${o.save === false ? '' : `<button class="btn pri" type="submit">${esc(o.saveLabel || 'Enregistrer')}</button>`}`;
  ov.innerHTML = `<div class="sheet ${o.cls || ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><form class="sform" autocomplete="off"><div class="sh-h"><h3>${esc(title)}</h3><button type="button" class="x" data-act="closeModal" aria-label="Fermer">×</button></div><div class="sh-b">${body}</div><div class="sh-f">${foot}</div></form></div>`;
  document.body.appendChild(ov); document.body.classList.add('noscroll'); MODALS.push(ov);
  const form = $('form', ov), ctl = { el: ov, form, close: () => closeModal(ov) };
  ov.addEventListener('mousedown', e => { if (e.target === ov && !o.sticky) ctl.close(); });
  form.addEventListener('submit', async e => { e.preventDefault(); if (o.onSave) { let r; try { r = await o.onSave(form, ctl); } catch (er) { toast(er.message || 'Erreur', true); return; } if (r === false) return; } ctl.close(); });
  if (o.onInput) form.addEventListener('input', () => o.onInput(form));
  if (o.onOpen) o.onOpen(form, ctl);
  return ctl;
}
function closeModal(ov) { ov = ov || MODALS[MODALS.length - 1]; if (!ov) return; ov.remove(); const i = MODALS.indexOf(ov); if (i >= 0) MODALS.splice(i, 1); if (!MODALS.length) document.body.classList.remove('noscroll'); }
function ask(msg, ok = 'Confirmer', danger = false) {
  return new Promise(res => {
    const ov = document.createElement('div'); ov.className = 'ov topm';
    ov.innerHTML = `<div class="sheet sm" role="alertdialog" aria-modal="true"><div class="sh-h"><h3>Confirmation</h3></div><div class="sh-b"><p>${esc(msg).replace(/\n/g, '<br>')}</p></div><div class="sh-f"><button class="btn" data-r="0">Annuler</button><button class="btn ${danger ? 'dng' : 'pri'}" data-r="1">${esc(ok)}</button></div></div>`;
    document.body.appendChild(ov); document.body.classList.add('noscroll'); MODALS.push(ov);
    const done = v => { closeModal(ov); res(v); };
    ov.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
    ov._cancel = () => done(false); $('[data-r="1"]', ov).focus();
  });
}
const F = {
  t: (n, l, v = '', a = '') => `<label class="f"><span>${l}</span><input name="${n}" value="${esc(v)}" ${a}></label>`,
  n: (n, l, v = '', a = '') => `<label class="f"><span>${l}</span><input name="${n}" type="number" inputmode="decimal" step="0.001" min="0" value="${v === null || v === undefined ? '' : esc(v)}" ${a}></label>`,
  d: (n, l, v = '', a = '') => `<label class="f"><span>${l}</span><input name="${n}" type="date" value="${esc(v)}" ${a}></label>`,
  mo: (n, l, v = '', a = '') => `<label class="f"><span>${l}</span><input name="${n}" type="month" value="${esc(v)}" ${a}></label>`,
  p: (n, l, a = '') => `<label class="f"><span>${l}</span><div class="pw"><input type="password" name="${n}" ${a.includes('autocomplete') ? '' : 'autocomplete="new-password"'} ${a}><button type="button" class="eye" data-act="eye" aria-label="Afficher ou masquer le mot de passe">${ic('eye')}</button></div></label>`,
  s: (n, l, opts, v = '', a = '') => `<label class="f"><span>${l}</span><select name="${n}" ${a}>${opts.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`,
  a: (n, l, v = '', a = '') => `<label class="f"><span>${l}</span><textarea name="${n}" rows="3" ${a}>${esc(v)}</textarea></label>`
};
const YN = [['yes', 'Oui'], ['no', 'Non']];

/* ---------- navigation ---------- */
function go(p) { if (UI.page === p) { renderView(); return; } UI.page = p; try { history.pushState({ p }, ''); } catch { } window.scrollTo(0, 0); render(); }
window.addEventListener('popstate', e => { if (MODALS.length) { closeModal(); history.pushState({ p: UI.page }, ''); return; } UI.page = e.state?.p || 'home'; render(); });

/* ---------- affectation d'un mois ---------- */
function nextMonthKey() { const cur = localMonth(); if (!monthByKey(cur)) return cur; const ms = monthsAsc(); return addMonths(ms[ms.length - 1].month, 1); }
function suggestAlloc(available, month, exMonth) {
  const objs = activeObjs().slice().sort((a, b) => a.priority - b.priority || a.order - b.order), A = {}; let left = r3(available);
  const bal = o => r3(balance(o) - (exMonth ? amt(exMonth, o.id) : 0)), room = o => Math.max(0, r3(effTarget(o) - bal(o) - (A[o.id] || 0)));
  const give = (o, v) => { v = r3(Math.min(v, left, room(o))); if (v > EPS) { A[o.id] = r3((A[o.id] || 0) + v); left = r3(left - v); } };
  objs.filter(o => o.required).forEach(o => give(o, o.minimum));
  objs.forEach(o => { if (o.date) { const n = payCount(o.date); if (n > 0) give(o, Math.max(0, r3(pmtRequired(bal(o), effTarget(o), n, o.rate)) - (A[o.id] || 0))); } });
  objs.filter(o => !o.required).forEach(o => give(o, Math.max(0, o.minimum - (A[o.id] || 0))));
  for (const o of objs) { if (left <= EPS) break; give(o, left); }
  return { A, left };
}
function monthFormBody(m, key, ro) {
  const rows = objectives().filter(o => (o.active && !o.archived) || (m && (planned(m, o.id) > 0 || (m.actual && typeof m.actual[o.id] === 'number'))));
  return `<fieldset ${ro ? 'disabled' : ''}>${ro ? `<div class="note">${ic('lock')} Mois clôturé le ${fmtDT(m.closedAt || m.u)} : lecture seule. Rouvrez-le pour le modifier (l’opération est journalisée).</div>` : ''}
  <div class="grid2">${F.mo('month', 'Mois', m ? m.month : key, 'required')}${F.n('available', 'Montant disponible', m ? m.available : db.settings.monthlyRef, 'required')}${F.n('income', 'Revenu net (facultatif)', m?.income ?? '')}${F.n('expenses', 'Charges du mois (facultatif)', m?.expenses ?? '')}</div>
  <div class="acts"><button type="button" class="btn sm" data-act="calcAvail">Disponible = revenu − charges</button><button type="button" class="btn sm" data-act="suggest">Proposer une répartition</button><button type="button" class="btn sm" data-act="copyPrev">Copier le mois précédent</button><button type="button" class="btn sm" data-act="fillActual">Réalisé = prévu</button></div>
  ${F.a('note', 'Observation', m?.note || '')}
  <div class="alloc h"><div>Objectif</div><div style="text-align:right">Prévu</div><div style="text-align:right">Réalisé</div></div>
  ${rows.map(o => { const p = m ? planned(m, o.id) : 0, a = m?.actual && typeof m.actual[o.id] === 'number' ? m.actual[o.id] : ''; return `<div class="alloc"><div><b>${esc(o.name)}</b><small>Min. ${fmt(o.minimum)} · cumulé ${fmt(r3(balance(o) - (m ? amt(m, o.id) : 0)))}${o.required ? ' · obligatoire' : ''}${!o.active || o.archived ? ' · inactif' : ''}</small></div><input name="p_${esc(o.id)}" type="number" step="0.001" min="0" inputmode="decimal" placeholder="0" value="${p > 0 ? p : ''}" aria-label="Prévu ${esc(o.name)}"><input name="a_${esc(o.id)}" type="number" step="0.001" min="0" inputmode="decimal" placeholder="—" value="${a}" aria-label="Réalisé ${esc(o.name)}"></div>`; }).join('')}</fieldset>
  <div id="mctl" style="margin-top:12px"></div>`;
}
function readMonth(form, ex) {
  const g = n => form.elements[n]?.value ?? '', nz = n => g(n) === '' ? null : r3(Math.max(0, num(g(n))));
  const al = { ...(ex?.allocations || {}) }, ac = { ...(ex?.actual || {}) };
  $$('input[name^="p_"]', form).forEach(i => { const id = i.name.slice(2), v = r3(Math.max(0, num(i.value))); if (v > 0) al[id] = v; else delete al[id]; });
  $$('input[name^="a_"]', form).forEach(i => { const id = i.name.slice(2); if (i.value === '') delete ac[id]; else ac[id] = r3(Math.max(0, num(i.value))); });
  return { month: g('month'), available: r3(Math.max(0, num(g('available')))), income: nz('income'), expenses: nz('expenses'), allocations: al, actual: Object.keys(ac).length ? ac : null, note: g('note').slice(0, 500) };
}
function updateMonthCtl(form, ex) {
  const t = readMonth(form, ex), tot = monthTotals(t), A = evaluateMonth({ ...t, id: ex?.id || 'tmp', snap: null }, { live: true }), box = $('#mctl', form); if (!box) return;
  box.innerHTML = `<div class="card" style="margin:0"><div class="hist"><div class="l"><span>Montant disponible</span><b>${fmt(t.available)}</b></div><div class="l"><span>Total prévu</span><b>${fmt(tot.total)}</b></div><div class="l"><span>Reste à affecter</span><b class="${tot.remaining < -EPS ? 'late-t' : ''}">${fmt(tot.remaining)}</b></div>${t.income > 0 ? `<div class="l"><span>Taux d’épargne</span><b>${pct(tot.total / t.income * 100)}</b></div>` : ''}</div>${A.map(msgHtml).join('') || `<div class="msg ok">${ic('check')}<span>Répartition conforme.</span></div>`}</div>`;
}
function openMonth(id, key, closeAfter) {
  const m = id ? db.months.find(x => x.id === id && !x.d) : null; if (id && !m) return;
  const ro = !!(m && m.closed), rec = () => m;
  const foot = ro ? `<button type="button" class="btn" data-act="closeModal">Fermer</button><button type="button" class="btn" data-act="reopen" data-id="${esc(m.id)}">Rouvrir le mois</button>` :
    `${m ? `<button type="button" class="btn dng l" data-act="delMonth" data-id="${esc(m.id)}">${ic('trash')} Supprimer</button>` : ''}<button type="button" class="btn" data-act="closeModal">Annuler</button><button type="button" class="btn" data-act="saveClose">Enregistrer et clôturer</button><button class="btn pri" type="submit">Enregistrer</button>`;
  const ctl = openModal(m ? 'Affectation — ' + monthLabel(m.month) : 'Nouvelle affectation', monthFormBody(m, key || nextMonthKey(), ro), {
    cls: 'wide', foot, sticky: true, onInput: f => updateMonthCtl(f, m), onOpen: f => updateMonthCtl(f, m),
    onSave: f => saveMonth(f, m, false)
  });
  ctl.form._rec = m;
}
function saveMonth(form, ex, close) {
  const d = readMonth(form, ex), tot = monthTotals(d);
  if (!isMonth(d.month)) { toast('Choisissez un mois valide.', true); return false; }
  const dup = monthByKey(d.month, ex?.id); if (dup) { toast('Ce mois est déjà enregistré.', { err: true, action: { label: 'Ouvrir', fn: () => { closeModal(); openMonth(dup.id); } } }); return false; }
  if (tot.remaining < -EPS) { toast(`La répartition dépasse le disponible de ${fmt(-tot.remaining)} : enregistrement impossible.`, true); return false; }
  if (close && !hasActual({ actual: d.actual }) && !confirm('Aucun montant réalisé n’est saisi : clôturer avec le prévu ?')) return false;
  if (ex) {
    const before = { month: ex.month, available: ex.available, income: ex.income, expenses: ex.expenses, tot: monthTotals(ex).total, real: hasActual(ex) ? actualTotal(ex) : null };
    Object.assign(ex, d); ex.snap = currentSnap(); touch(ex);
    const after = { month: ex.month, available: ex.available, income: ex.income, expenses: ex.expenses, tot: monthTotals(ex).total, real: hasActual(ex) ? actualTotal(ex) : null };
    logAct(`Mois ${ex.month} modifié : ` + (diffText(before, after, [['month', 'mois'], ['available', 'disponible', fmtN], ['income', 'revenu', fmtN], ['expenses', 'charges', fmtN], ['tot', 'prévu', fmtN], ['real', 'réalisé', fmtN]]) || 'aucun changement de montant'), 'modification', 'mois', true);
    if (close) { ex.closed = true; ex.closedAt = Date.now(); touch(ex); logAct(`Mois ${ex.month} clôturé`, 'clôture', 'mois', true); }
  } else {
    const m = { id: uid('month'), u: Date.now(), d: false, ...d, closed: !!close, closedAt: close ? Date.now() : 0, snap: currentSnap() };
    db.months.push(m); logAct(`Mois ${m.month} créé : disponible ${fmtN(m.available)}, prévu ${fmtN(tot.total)}`, 'création', 'mois', true);
    if (close) logAct(`Mois ${m.month} clôturé`, 'clôture', 'mois', true);
  }
  commit(); render(); return true;
}
const fmtN = v => v == null ? '∅' : fmt(v, { force: true, nocur: false });

/* ---------- objectifs ---------- */
function openObj(id) {
  const o = id ? objById(id) : null; if (id && !o) return; const n = o || mkObj({ order: objectives().length + 1, priority: 3, target: 0 });
  const used = o && db.months.some(m => !m.d && (planned(m, o.id) > 0 || (m.actual && m.actual[o.id] != null)));
  const foot = `${o ? `<button type="button" class="btn dng l" data-act="delObj" data-id="${esc(o.id)}" ${used ? 'disabled title="Des affectations existent : archivez l’objectif"' : ''}>${ic('trash')} Supprimer</button><button type="button" class="btn" data-act="archObj" data-id="${esc(o.id)}">${ic('archive')} ${o.archived ? 'Désarchiver' : 'Archiver'}</button>` : ''}<button type="button" class="btn" data-act="closeModal">Annuler</button><button class="btn pri" type="submit">Enregistrer</button>`;
  openModal(o ? 'Modifier l’objectif' : 'Nouvel objectif', `<div class="grid2">${F.t('name', 'Nom', n.name, 'required maxlength="80"')}${F.n('target', 'Montant cible', n.target, 'required')}${F.n('targetMonths', 'Ou cible en mois de charges (facultatif)', n.targetMonths || '', 'step="0.5"')}${F.n('initial', 'Solde initial', n.initial)}${F.n('minimum', 'Minimum mensuel', n.minimum)}${F.s('priority', 'Priorité', [[1, '1 - Très haute'], [2, '2 - Haute'], [3, '3 - Moyenne'], [4, '4 - Faible'], [5, '5 - Très faible']], n.priority)}${F.d('date', 'Date cible', n.date)}${F.n('rate', 'Rendement annuel estimé (%)', n.rate || '', 'step="0.1" max="50"')}${F.n('order', 'Ordre d’affichage', n.order, 'step="1" min="1"')}${F.s('required', 'Obligatoire chaque mois', YN, n.required ? 'yes' : 'no')}${F.s('active', 'Active', YN, n.active ? 'yes' : 'no')}</div>${F.a('note', 'Observation', n.note)}
  <div class="note">« Cible en mois de charges » : si vous saisissez des charges mensuelles, la cible devient charges moyennes (12 derniers mois) × ce nombre — utile pour le fonds de sécurité.${used ? '<br>Cet objectif a un historique : il ne peut qu’être archivé.' : ''}</div>`, {
    foot, onSave: f => {
      const g = k => f.elements[k].value, name = g('name').trim(); if (!name) { toast('Le nom est obligatoire.', true); return false; }
      if (objectives().some(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== (o?.id))) { toast('Un objectif porte déjà ce nom.', true); return false; }
      const nw = mkObj({ id: o?.id, name, target: g('target'), targetMonths: g('targetMonths'), initial: g('initial'), minimum: g('minimum'), priority: g('priority'), date: g('date'), rate: g('rate'), order: g('order'), required: g('required') === 'yes', active: g('active') === 'yes', archived: o?.archived, note: g('note') });
      nw.cm = o?.cm || localMonth();
      if (o) { const txt = diffText(o, nw, [['name', 'nom'], ['target', 'cible', fmtN], ['initial', 'solde initial', fmtN], ['minimum', 'minimum', fmtN], ['priority', 'priorité'], ['date', 'date cible', fmtDate], ['required', 'obligatoire', v => v ? 'oui' : 'non'], ['active', 'actif', v => v ? 'oui' : 'non']]); Object.assign(o, nw); touch(o); logAct(`Objectif « ${o.name} » modifié : ${txt || 'détails'}`, 'modification', 'objectif', true); }
      else { db.objectives.push(nw); logAct(`Objectif « ${name} » créé (cible ${fmtN(nw.target)})`, 'création', 'objectif', true); }
      commit(); render(); return true;
    }
  });
}
function moveObj(id, dir) {
  const L = objectives(), i = L.findIndex(o => o.id === id), j = i + dir; if (i < 0 || j < 0 || j >= L.length) return;
  [L[i], L[j]] = [L[j], L[i]]; L.forEach((o, k) => { if (o.order !== k + 1) { o.order = k + 1; touch(o); } }); logAct('Ordre des objectifs modifié', 'modification', 'objectif', true); commit(); render();
}

/* ---------- règles ---------- */
function openRule(id) {
  const r = id ? db.rules.find(x => x.id === id && !x.d) : null, objs = objectives(); if (!objs.length) { toast('Créez d’abord un objectif.', true); return; }
  const n = r || { name: '', objectiveId: objs[0].id, type: 'nonzero', value: 0, severity: 'warning', active: true, message: '' };
  openModal(r ? 'Modifier la règle' : 'Nouvelle règle', `<div class="grid2">${F.t('name', 'Nom de la règle', n.name, 'required maxlength="80"')}${F.s('objectiveId', 'Objectif concerné', objs.map(o => [o.id, o.name]), n.objectiveId)}${F.s('type', 'Type de contrôle', Object.entries(RULE_TYPES), n.type)}${F.n('value', 'Valeur / pourcentage', n.value)}${F.s('severity', 'Niveau', Object.entries(SEVERITIES), n.severity)}${F.s('active', 'Active', YN, n.active ? 'yes' : 'no')}</div>${F.a('message', 'Message affiché', n.message)}`, {
    foot: `${r ? `<button type="button" class="btn dng l" data-act="delRule" data-id="${esc(r.id)}">${ic('trash')} Supprimer</button>` : ''}<button type="button" class="btn" data-act="closeModal">Annuler</button><button class="btn pri" type="submit">Enregistrer</button>`,
    onSave: f => { const g = k => f.elements[k].value, nr = normRule({ id: r?.id, name: g('name').trim(), objectiveId: g('objectiveId'), type: g('type'), value: g('value'), severity: g('severity'), active: g('active') === 'yes', message: g('message') }); if (!nr.name) { toast('Le nom est obligatoire.', true); return false; } if (r) { Object.assign(r, nr); touch(r); } else db.rules.push(nr); logAct(`Règle « ${nr.name} » ${r ? 'modifiée' : 'créée'}`, r ? 'modification' : 'création', 'règle', true); commit(); render(); return true; }
  });
}

/* ---------- contrôle de cohérence ---------- */
function runChecks() {
  const C = [], ms = monthsAsc(), add = (t, s, items, hint = '') => C.push({ t, s: s || (items.length ? 'warn' : 'ok'), items, hint });
  const cnt = {}; ms.forEach(m => cnt[m.month] = (cnt[m.month] || 0) + 1);
  add('Mois en double', 0, Object.entries(cnt).filter(([, n]) => n > 1).map(([k, n]) => `${monthLabel(k)} : ${n} enregistrements`), 'Fusionnez-les : un même mois ne doit exister qu’une fois.');
  add('Mois manquants dans l’historique', 0, missingMonths().map(monthLabel), 'Les mois non saisis comptent comme zéro dans les moyennes et projections.');
  add('Sur-affectation', 'err', ms.filter(m => monthTotals(m).remaining < -EPS).map(m => `${monthLabel(m.month)} : dépasse de ${fmt(-monthTotals(m).remaining)}`));
  add('Montant non affecté', 0, ms.filter(m => monthTotals(m).remaining > EPS).map(m => `${monthLabel(m.month)} : ${fmt(monthTotals(m).remaining)} non affectés`));
  add('Affectations sur objectifs inactifs ou archivés', 'warn', ms.flatMap(m => objectives().filter(o => (!o.active || o.archived) && planned(m, o.id) > 0).map(o => `${monthLabel(m.month)} : ${o.name} (${fmt(planned(m, o.id))})`)));
  const sumB = totalSaved(), sumC = r3(objectives().reduce((s, o) => s + o.initial, 0) + ms.reduce((s, m) => s + Object.keys(m.allocations).reduce((a, id) => a + (objById(id) ? amt(m, id) : 0), 0), 0));
  add('Réconciliation des soldes', Math.abs(sumB - sumC) > EPS ? 'err' : 'ok', Math.abs(sumB - sumC) > EPS ? [`Soldes ${fmt(sumB)} ≠ départ + versements ${fmt(sumC)}`] : [`Total des soldes ${fmt(sumB)} = soldes de départ + versements`]);
  add('Objectifs actifs sans cible', 0, objectives().filter(o => o.active && !o.archived && !(o.target > 0) && !(o.targetMonths > 0)).map(o => o.name), 'Sans cible, la progression et les projections ne sont pas calculables.');
  const av = ms.length ? ms.slice(-3).reduce((s, m) => s + m.available, 0) / Math.min(3, ms.length) : db.settings.monthlyRef, sm = activeObjs().filter(o => o.required).reduce((s, o) => s + o.minimum, 0);
  add('Minimums obligatoires et disponible', 0, sm > av + EPS ? [`Minimums ${fmt(sm)} > disponible moyen ${fmt(av)}`] : []);
  add('Dates cibles dépassées', 0, activeObjs().filter(o => o.date && o.date < localDay() && objStats(o).rem > 0).map(o => `${o.name} : cible ${fmtDate(o.date)}, reste ${fmt(objStats(o).rem)}`));
  const cur = localMonth(); add('Mois anciens non clôturés', 0, ms.filter(m => !m.closed && monthDiff(m.month, cur) > 2).map(m => monthLabel(m.month)), 'Clôturez-les pour figer les chiffres et les règles.');
  add('Écarts plan / réel', 0, ms.filter(m => hasActual(m)).map(m => [m, r3(Object.keys(m.actual).reduce((s, id) => s + m.actual[id] - planned(m, id), 0))]).filter(([, g]) => Math.abs(g) > EPS).map(([m, g]) => `${monthLabel(m.month)} : ${g > 0 ? '+' : '−'}${fmt(Math.abs(g))}`));
  add('Règles sans objectif', 0, live(db.rules).filter(r => !objById(r.objectiveId)).map(r => r.name));
  const days = db.settings.lastBackup ? Math.floor((Date.now() - db.settings.lastBackup) / 864e5) : null;
  add('Sauvegarde téléchargée', days === null || days >= 30 ? 'warn' : 'ok', days === null ? ['Aucune sauvegarde téléchargée'] : [`Dernière sauvegarde il y a ${days} jour${days > 1 ? 's' : ''}`]);
  return C;
}
function pCoherence() {
  const C = runChecks(), bad = C.filter(c => c.s !== 'ok').length;
  return head('Contrôle de cohérence', 'Cohérence', 'Contrôles automatiques de l’historique : à lancer avant une clôture ou une présentation.') +
    `<div class="msg ${bad ? 'warning' : 'ok'}">${ic(bad ? 'alert' : 'check')}<span>${bad ? bad + ' point' + (bad > 1 ? 's' : '') + ' à examiner sur ' + C.length + ' contrôles.' : 'Les ' + C.length + ' contrôles sont conformes.'}</span></div><br>` +
    C.map(c => `<div class="chk ${c.s}"><h4>${ic(c.s === 'ok' ? 'check' : 'alert')}${esc(c.t)}</h4>${c.items.length ? `<ul>${c.items.slice(0, 12).map(i => `<li>${esc(i)}</li>`).join('')}${c.items.length > 12 ? `<li>… et ${c.items.length - 12} autre(s)</li>` : ''}</ul>` : '<small style="color:var(--mut)">Aucune anomalie.</small>'}${c.items.length && c.hint ? `<small style="color:var(--mut)">${esc(c.hint)}</small>` : ''}</div>`).join('');
}

/* ---------- journal ---------- */
function journalRows() {
  const f = UI.jr, q = f.q.trim().toLowerCase();
  return db.log.filter(l => (!f.a || l.a === f.a) && (!f.m || l.m === f.m) && (!f.from || localDay(new Date(l.t)) >= f.from) && (!f.to || localDay(new Date(l.t)) <= f.to) && (!q || l.txt.toLowerCase().includes(q)));
}
function journalBody() { const R = journalRows(); return `<p class="total">${R.length} entrée${R.length > 1 ? 's' : ''}</p>` + (R.slice(0, 200).map(l => `<div class="logline"><b>${esc(ACTIONS[l.a] || l.a)}</b>${l.m ? ' · <span class="tag">' + esc(l.m) + '</span>' : ''}<small>${fmtDT(l.t)} — ${esc(l.txt)}</small></div>`).join('') || '<div class="empty">Aucune entrée.</div>') + (R.length > 200 ? '<p class="total">200 premières entrées affichées : exportez pour tout voir.</p>' : ''); }
function pJournal() {
  const f = UI.jr, mods = [...new Set(db.log.map(l => l.m).filter(Boolean))];
  return head('Journal d’audit', 'Journal', 'Toute création, modification, suppression, clôture, export, import et connexion est tracée.') + xbar('journal') +
    `<div class="tools"><label>Action<select data-bind="jr.a"><option value="">Toutes</option>${Object.entries(ACTIONS).map(([k, t]) => `<option value="${k}" ${f.a === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Module<select data-bind="jr.m"><option value="">Tous</option>${mods.map(m => `<option ${f.m === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label><label>Du<input type="date" data-bind="jr.from" value="${esc(f.from)}"></label><label>Au<input type="date" data-bind="jr.to" value="${esc(f.to)}"></label></div><div class="tools t2"><label>Recherche<input type="search" data-bind="jr.q" value="${esc(f.q)}" placeholder="Mot-clé"></label></div><div class="card" id="jres">${journalBody()}</div>`;
}

/* ---------- synchronisation ---------- */
function syncStatusHtml() {
  if (!CFG.gh) return `<div class="msg info">${ic('info')}<span>Synchronisation désactivée : les données restent chiffrées sur cet appareil uniquement.</span></div>`;
  const m = { busy: ['info', 'Synchronisation en cours…'], ok: ['ok', 'Synchronisé' + (SY.last || CFG.last ? ' le ' + fmtDT(SY.last || CFG.last) : '')], err: ['critical', 'Erreur : ' + SY.err], off: ['info', CFG.last ? 'Dernière synchro le ' + fmtDT(CFG.last) : 'Pas encore synchronisé'] }[SY.state] || ['info', ''];
  return `<div class="msg ${m[0]}">${ic(m[0] === 'ok' ? 'check' : m[0] === 'critical' ? 'alert' : 'info')}<span>${esc(m[1])}${CFG.dirty && SY.state !== 'busy' ? ' · modifications en attente' : ''}</span></div>`;
}
function pSync() {
  const g = CFG.gh || { owner: '', repo: '', branch: 'main', path: 'epargne.enc.json', token: '' };
  return head('Synchronisation', 'PC · Téléphone · Tablette', 'Vos données sont chiffrées dans votre navigateur avant d’être envoyées dans un dépôt GitHub privé.') +
    `<div class="card" id="syncStatus">${syncStatusHtml()}</div>
  <div class="card"><h3>Dépôt de données</h3><p class="sub">Créez un dépôt <b>privé</b> (distinct du dépôt du site), puis un jeton « fine-grained » limité à ce seul dépôt avec <b>Contents : Read and write</b>.</p>
  <form data-form="sync"><div class="grid2">${F.t('owner', 'Compte GitHub', g.owner, 'required autocomplete="off"')}${F.t('repo', 'Nom du dépôt privé', g.repo, 'required autocomplete="off"')}${F.t('branch', 'Branche', g.branch || 'main', 'autocomplete="off"')}${F.t('path', 'Fichier de données', g.path, 'autocomplete="off"')}</div>${F.p('token', 'Jeton GitHub', 'autocomplete="off" ' + (CFG.gh ? 'placeholder="Laisser vide pour conserver le jeton"' : 'required'))}
  <div class="acts"><button class="btn pri" type="submit">${ic('cloud')} Enregistrer et synchroniser</button>${CFG.gh ? `<button type="button" class="btn" data-act="syncNow">${ic('refresh')} Synchroniser maintenant</button><button type="button" class="btn" data-act="diag">${ic('refresh')} Comparer avec GitHub</button><button type="button" class="btn" data-act="linkCode">${ic('key')} Code de liaison</button><button type="button" class="btn dng" data-act="syncOff">Désactiver</button>` : ''}</div></form></div>
  <div class="card"><h3>Comment ça marche</h3><div class="msg info">${ic('info')}<span>Le mot de passe de l’espace chiffre le fichier sur GitHub et vos données sur cet appareil. Il n’est jamais enregistré : si vous l’oubliez, les données sont irrécupérables (gardez une sauvegarde JSON).</span></div><div class="msg info">${ic('info')}<span>Sur le téléphone : ouvrez le site, onglet « Rejoindre », collez le code de liaison. Supprimez ensuite ce code de vos messageries : il contient le jeton et le mot de passe.</span></div><div class="msg info">${ic('info')}<span>Fusion automatique : pour chaque mois, objectif ou règle, la version la plus récente l’emporte.</span></div></div>`;
}
async function saveSync(form) {
  const g = n => form.elements[n].value.trim(), tok = g('token') || CFG.gh?.token || '';
  if (!tok) { toast('Le jeton est obligatoire.', true); return; }
  const gh = { owner: g('owner'), repo: g('repo'), branch: g('branch') || 'main', path: (g('path') || 'epargne.enc.json').replace(/^\/+/, ''), token: tok };
  if (!/^[\w.-]+$/.test(gh.owner) || !/^[\w.-]+$/.test(gh.repo) || !/^[\w.\-\/]+$/.test(gh.path) || gh.path.includes('..')) { toast('Nom de compte, dépôt ou fichier invalide.', true); return; }
  CFG.gh = gh; CFG.dirty = true; await saveCfg(); logAct('Synchronisation GitHub configurée (' + gh.owner + '/' + gh.repo + ')', 'synchro', 'sync'); SY.state = 'off'; toast('Synchronisation en cours…'); await syncNow(true); render();
}

/* ---------- diagnostic et réparation de la synchronisation ---------- */
const cntDB = d => `${live(d.months).length} mois · ${live(d.objectives).length} objectifs · ${live(d.rules).length} règles`;
const lastMod = d => { const u = Math.max(0, ...live(d.months).map(m => m.u || 0), ...live(d.objectives).map(m => m.u || 0)); return u ? fmtDT(u) : '—'; };
async function syncDiag() {
  if (!CFG.gh) { toast('Synchronisation non configurée.', true); return; }
  try {
    const r = await GH.get(CFG.gh);
    if (!r || !r.text.trim()) { openModal('Comparaison avec GitHub', `<div class="msg info">${ic('info')}<span>Le fichier GitHub est vide ou absent (${esc(CFG.gh.owner + '/' + CFG.gh.repo + '/' + CFG.gh.path)}).</span></div><p>Cet appareil : ${cntDB(db)}.</p>`, { save: false, foot: '<button type="button" class="btn" data-act="closeModal">Fermer</button><button type="button" class="btn pri" data-act="pushLocal">Envoyer cet appareil vers GitHub</button>' }); return; }
    const rd = await decryptDB(r.text, S.pass), same = rd.meta.id === db.meta.id;
    openModal('Comparaison avec GitHub', `<p class="sub">Dépôt : ${esc(CFG.gh.owner + '/' + CFG.gh.repo + '/' + CFG.gh.path)} · branche ${esc(CFG.gh.branch)}</p>
    <div class="hist"><div><span>Cet appareil</span><b>${cntDB(db)}</b></div><div><span>Dernière modification locale</span><b>${lastMod(db)}</b></div><div><span>GitHub</span><b>${cntDB(rd)}</b></div><div><span>Dernière modification GitHub</span><b>${lastMod(rd)}</b></div></div>
    ${same ? '' : `<div class="msg critical">${ic('alert')}<span>Ce ne sont pas le même espace de travail : les deux appareils ne partagent pas la même base. Choisissez laquelle conserver.</span></div>`}
    <div class="note">Normalement, après « Synchroniser maintenant », les deux colonnes sont identiques. Sinon, choisissez le côté à conserver : une copie de sécurité locale est faite avant.</div>`,
      { save: false, foot: '<button type="button" class="btn" data-act="closeModal">Fermer</button><button type="button" class="btn" data-act="pullRemote">Garder GitHub (remplacer cet appareil)</button><button type="button" class="btn pri" data-act="pushLocal">Garder cet appareil (remplacer GitHub)</button>' });
  } catch (e) { toast('Comparaison impossible : ' + e.message, true); }
}
async function pullRemote() {
  if (!(await ask('Remplacer les données de cet appareil par celles de GitHub ? Une copie locale est faite avant.', 'Remplacer', true))) return;
  try {
    const r = await GH.get(CFG.gh); if (!r || !r.text.trim()) throw new Error('Fichier GitHub vide');
    const rd = await decryptDB(r.text, S.pass); await backupBefore('avant récupération GitHub');
    db = rd; logAct('Données remplacées par la version GitHub', 'synchro', 'sync', true); CFG.dirty = false; CFG.last = Date.now(); await persistNow(); await saveCfg();
    while (MODALS.length) closeModal(); SY.state = 'ok'; render(); toast('Cet appareil est maintenant identique à GitHub.');
  } catch (e) { toast('Échec : ' + e.message, true); }
}
async function pushLocal() {
  if (!(await ask('Remplacer le fichier GitHub par les données de cet appareil ? L’autre appareil reprendra ces données à sa prochaine synchro.', 'Remplacer', true))) return;
  try {
    await backupBefore('avant envoi vers GitHub'); const r = await GH.get(CFG.gh);
    db.settings.u = Date.now(); db.objectives.forEach(touch); db.months.forEach(touch); db.rules.forEach(touch);
    await GH.put(CFG.gh, await encryptDB(db, S.pass), r && r.sha); logAct('Fichier GitHub remplacé par cet appareil', 'synchro', 'sync', true); CFG.dirty = false; CFG.last = Date.now(); await persistNow(); await saveCfg();
    while (MODALS.length) closeModal(); SY.state = 'ok'; render(); toast('GitHub est maintenant identique à cet appareil.');
  } catch (e) { toast('Échec : ' + e.message, true); }
}
function linkCodeModal() {
  const code = linkCode();
  openModal('Code de liaison', `<div class="note">${ic('alert')} Ce code contient votre jeton GitHub et le mot de passe de l’espace. Collez-le sur le téléphone, puis supprimez-le de la messagerie.</div><label class="f"><span>Code</span><textarea readonly rows="5" id="lcode">${esc(code)}</textarea></label>`, { foot: `<button type="button" class="btn" data-act="closeModal">Fermer</button><button type="button" class="btn pri" data-act="copyCode">${ic('copy')} Copier</button>` });
  logAct('Code de liaison affiché', 'sécurité', 'sync');
}

/* ---------- données et sauvegardes ---------- */
function pData() {
  const B = backupList(), kb = Math.round((STO.get(KEYS.vault) || '').length / 1024), days = db.settings.lastBackup ? Math.floor((Date.now() - db.settings.lastBackup) / 864e5) : null;
  return head('Sauvegarde et données', 'Données', 'Sauvegardez, importez et exportez vos données.') +
    `<div class="card"><h3>Sauvegarde complète</h3><p class="sub">${days === null ? 'Aucune sauvegarde téléchargée.' : 'Dernière sauvegarde téléchargée il y a ' + days + ' jour' + (days > 1 ? 's' : '') + '.'} Espace utilisé : ${kb} Ko.</p><div class="acts"><button class="btn pri" data-act="dlEnc">${ic('lock')} Sauvegarde chiffrée</button><button class="btn" data-act="dlJson">${ic('download')} Sauvegarde JSON lisible</button><button class="btn" data-act="impBackup">${ic('upload')} Importer une sauvegarde</button></div><div class="note">Le JSON lisible n’est pas chiffré : conservez-le dans un endroit sûr. La sauvegarde chiffrée se rouvre avec le mot de passe de l’espace.</div><input type="file" id="fBackup" accept=".json,application/json" hidden></div>
  <div class="card"><h3>Importer un historique Excel / CSV</h3><p class="sub">Une ligne par mois et par objectif (Mois, Disponible, Objectif, Prévu, Réalisé…). Un aperçu est présenté avant tout import.</p><div class="acts"><button class="btn" data-act="impSheet">${ic('upload')} Importer Excel / CSV</button><button class="btn" data-act="tplSheet">${ic('file')} Modèle Excel</button></div><input type="file" id="fSheet" accept=".xlsx,.csv,.txt" hidden></div>
  <div class="card"><h3>Exports</h3><p class="sub">Rapport complet : synthèse mensuelle, objectifs, détail, alertes.</p>${xbar('report')}</div>
  <div class="card"><h3>Copies locales automatiques</h3><p class="sub">Une copie chiffrée par jour (3 jours) et une avant chaque opération sensible (2 dernières). Elles restent dans ce navigateur.</p>${B.map((b, i) => `<div class="logline" style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span><b>${fmtDate(b.d)}</b> · ${esc(b.why)}<small>${fmtDT(b.t)}</small></span><button class="btn sm" data-act="restoreBak" data-v="${i}">Restaurer</button></div>`).join('') || '<div class="empty">Aucune copie pour le moment.</div>'}</div>
  <div class="card"><h3>Réinitialisation</h3><p class="sub">Efface toutes les données de cet appareil (une sauvegarde est téléchargée avant).</p><button class="btn dng" data-act="reset">Réinitialiser cet appareil</button></div>`;
}
async function importBackupFile(file) {
  const text = await file.text(); let d;
  try { d = JSON.parse(text); } catch { toast('Fichier illisible (JSON attendu).', true); return; }
  try {
    if (d && d.salt && d.iv && d.data) { d = await decryptDB(text, S.pass); }
    else if (!d || typeof d !== 'object' || !Array.isArray(d.objectives) || !Array.isArray(d.months)) throw new Error('Ce fichier ne ressemble pas à une sauvegarde SGC Épargne.');
  } catch (e) { toast(e.message, true); return; }
  const nd = normalize({ ...d, meta: db.meta }), rep = LAST_REPORT;
  const nm = live(nd.months).length, no = live(nd.objectives).length;
  const mode = await new Promise(res => {
    const ctl = openModal('Importer une sauvegarde', `<p>Le fichier contient <b>${no}</b> objectif(s) et <b>${nm}</b> mois.</p>${rep.dropped.length ? `<div class="note">${rep.dropped.length} élément(s) invalide(s) ignoré(s) :<br>${rep.dropped.slice(0, 5).map(esc).join('<br>')}</div>` : ''}<p>Choisissez le mode d’import. Une copie locale de l’état actuel est faite avant.</p>`, { foot: `<button type="button" class="btn" data-m="x">Annuler</button><button type="button" class="btn" data-m="merge">Fusionner</button><button type="button" class="btn dng" data-m="replace">Remplacer</button>`, sticky: true });
    ctl.el.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { ctl.close(); res(b.dataset.m); } });
  });
  if (mode === 'x') return;
  await backupBefore('avant import');
  if (mode === 'replace') { db = nd; db.settings.u = Date.now(); db.objectives.forEach(touch); db.months.forEach(touch); db.rules.forEach(touch); }
  else { const mg = mergeDB(db, { ...nd, settings: { ...nd.settings, u: 0 } }); db = mg.db; }
  logAct(`Sauvegarde importée (${mode === 'replace' ? 'remplacement' : 'fusion'}) : ${no} objectifs, ${nm} mois`, 'import', 'données', true); commit(); render(); toast('Sauvegarde importée.');
}
async function downloadBackupFile(enc) {
  await persistNow(); db.settings.lastBackup = Date.now(); db.settings.u = Date.now();
  const stamp = localDay();
  if (enc) downloadBlob(await encryptDB(db, S.pass), 'application/json', `SGC_Epargne_Sauvegarde_chiffree_${stamp}.enc.json`);
  else downloadBlob(JSON.stringify(backupObject(), null, 2), 'application/json', `SGC_Epargne_Sauvegarde_${stamp}.json`);
  logAct(`Sauvegarde ${enc ? 'chiffrée' : 'JSON'} téléchargée`, 'sauvegarde', 'données', true); commit(); render();
}
async function resetAll() {
  const ctl = await new Promise(res => { const c = openModal('Réinitialiser cet appareil', `<div class="note">${ic('alert')} Toutes les données de cet appareil seront effacées. Une sauvegarde JSON est téléchargée automatiquement avant.</div>${F.t('word', 'Tapez REINITIALISER pour confirmer', '', 'autocomplete="off"')}`, { saveLabel: 'Effacer', sticky: true, onSave: f => { if (f.elements.word.value.trim().toUpperCase() !== 'REINITIALISER') { toast('Mot de confirmation incorrect.', true); return false; } res(true); return true; } }); c.el.addEventListener('click', e => { if (e.target.closest('[data-act="closeModal"]')) res(false); }); });
  if (!ctl) return;
  downloadBlob(JSON.stringify(backupObject(), null, 2), 'application/json', `SGC_Epargne_Avant_reinitialisation_${localDay()}.json`);
  Promise.all([REM.clear(), ...Object.values(KEYS).map(k => STO.remove(k))]).then(() => { lockNow(true); location.reload(); });
}

/* ---------- paramètres et sécurité ---------- */
function pSettings() {
  const s = db.settings;
  return head('Paramètres et sécurité', 'Paramètres', 'Présentation, calculs et protection de vos données.') +
    `<form data-form="settings" class="card"><h3>Général</h3><div class="grid2">${F.t('userName', 'Prénom (salutation)', s.userName, 'maxlength="40"')}${F.t('currency', 'Devise', s.currency, 'maxlength="8"')}${F.s('decimals', 'Décimales', [[0, '0'], [2, '2'], [3, '3 (millimes)']], s.decimals)}${F.n('monthlyRef', 'Montant mensuel de référence', s.monthlyRef)}${F.s('basis', 'Base de calcul des soldes', [['mixed', 'Réalisé si saisi, sinon prévu'], ['planned', 'Prévu uniquement'], ['actual', 'Réalisé uniquement']], s.basis)}${F.s('logo', 'Logo SGC dans les exports', YN, s.logo ? 'yes' : 'no')}</div>
    <h3 style="margin-top:12px">Sécurité</h3><div class="grid2">${F.n('lockMin', 'Verrouillage automatique (minutes, 0 = jamais)', s.lockMin, 'step="1" max="120"')}</div><div class="acts"><button class="btn pri" type="submit">Enregistrer</button><button type="button" class="btn" data-act="chgPass">${ic('key')} Changer le mot de passe</button><button type="button" class="btn" data-act="lock">${ic('lock')} Verrouiller maintenant</button></div></form>
  <div class="card"><h3>Mémoriser le mot de passe sur cet appareil</h3><p class="sub">${S.remember ? 'Activé : l’application se rouvre sans mot de passe pendant 30 jours, et le verrouillage automatique est suspendu. « Verrouiller » ou « Désactiver » redemande le mot de passe.' : 'Désactivé : le mot de passe est demandé à chaque ouverture ou actualisation.'}</p>${REM.ok() ? `<div class="acts"><button class="btn ${S.remember ? '' : 'pri'}" data-act="${S.remember ? 'remOff' : 'remOn'}">${S.remember ? 'Désactiver' : 'Activer sur cet appareil'}</button></div><div class="note">À n’activer que sur vos appareils personnels protégés par un code ou une empreinte. Quiconque ouvre votre session peut alors ouvrir l’application.</div>` : '<div class="note">Indisponible dans ce navigateur.</div>'}</div>
  <div class="card"><h3>Protection des données</h3>${['Les données sont chiffrées (AES-256-GCM) dans ce navigateur ; le mot de passe n’est jamais enregistré.', 'Aucun serveur, aucun suivi, aucune ressource externe : l’application fonctionne hors ligne.', 'Les chiffres masqués en « mode discret » (icône œil) le sont uniquement à l’écran.', 'Limite : quelqu’un qui connaît votre mot de passe ET accède à cet appareil ou à votre jeton GitHub peut lire les données.'].map(t => `<div class="msg info">${ic('shield')}<span>${t}</span></div>`).join('')}</div>
  <div class="card"><h3>À propos</h3><p class="sub">${APP_NAME} · version 4.0 · schéma de données ${SCHEMA}</p></div>`;
}
function saveSettings(form) {
  const g = n => form.elements[n].value, s = db.settings, old = JSON.stringify(s);
  s.userName = g('userName').trim() || 'Hamza'; s.currency = g('currency').trim() || 'DT'; s.decimals = [0, 2, 3].includes(+g('decimals')) ? +g('decimals') : 3; s.monthlyRef = r3(Math.max(0, num(g('monthlyRef')))); s.basis = g('basis'); s.logo = g('logo') === 'yes'; s.lockMin = clamp(Math.round(num(g('lockMin'))), 0, 120); s.u = Date.now();
  if (JSON.stringify(s) !== old) logAct('Paramètres modifiés', 'modification', 'paramètres', true); commit(); render(); toast('Paramètres enregistrés.'); armIdle();
}
function chgPassModal() {
  openModal('Changer le mot de passe', `<div class="note">Le nouveau mot de passe chiffre aussi le fichier GitHub : les autres appareils devront le ressaisir. Une copie locale est faite avant.</div>${F.p('old', 'Mot de passe actuel', 'autocomplete="current-password" required')}${F.p('n1', 'Nouveau mot de passe (8 caractères minimum)', 'required')}${F.p('n2', 'Confirmer le nouveau mot de passe', 'required')}`, {
    onSave: async f => {
      const g = n => f.elements[n].value; if (g('old') !== S.pass) { toast('Mot de passe actuel incorrect.', true); return false; } if (g('n1').length < 8) { toast('8 caractères minimum.', true); return false; } if (g('n1') !== g('n2')) { toast('Les deux mots de passe diffèrent.', true); return false; }
      await backupBefore('avant changement de mot de passe');
      db.meta.salt = b64(crypto.getRandomValues(new Uint8Array(16))); keyCache.clear(); S.pass = g('n1'); await persistNow(); LS.set(KEYS.bak, []); logAct('Mot de passe de l’espace modifié', 'sécurité', 'sécurité', true); commit();
      if (CFG.gh) { try { const r = await GH.get(CFG.gh); await GH.put(CFG.gh, await encryptDB(db, S.pass), r && r.sha); } catch (e) { toast('Mot de passe changé ici, mais GitHub non mis à jour : ' + e.message, true); } }
      toast('Mot de passe modifié.'); return true;
    }
  });
}

/* ---------- actions et événements ---------- */
const ACT = {
  go: el => go(el.dataset.v), closeModal: () => { const t = MODALS[MODALS.length - 1]; if (t?._cancel) t._cancel(); else closeModal(); },
  theme: () => { PREF.theme = PREF.theme === 'dark' ? 'light' : 'dark'; savePref(); render(); },
  remOn: async () => { S.remember = await REM.save(S.pass).catch(() => false); toast(S.remember ? 'Mot de passe mémorisé sur cet appareil (30 jours).' : 'Impossible de mémoriser ici.', !S.remember); logAct('Mot de passe mémorisé sur cet appareil', 'sécurité', 'sécurité'); commit(); render(); },
  remOff: async () => { await REM.clear(); S.remember = false; armIdle(); toast('Mot de passe oublié par cet appareil.'); render(); },
  diag: () => syncDiag(), pullRemote: () => pullRemote(), pushLocal: () => pushLocal(),
  discreet: () => { PREF.discreet = !PREF.discreet; savePref(); render(); }, lock: async () => { await REM.clear(); lockNow(); },
  newMonth: el => openMonth(null, el.dataset.v), openMonth: el => openMonth(el.dataset.id), horizon: el => { UI.horizon = +el.dataset.v; renderView(); },
  chipMonths: el => { UI.chip.months = el.dataset.v; go('months'); renderView(); }, chipObj: el => { UI.chip.obj = el.dataset.v; renderView(); },
  newObj: () => openObj(), openObj: el => openObj(el.dataset.id), moveObj: el => moveObj(el.dataset.id, +el.dataset.v), newRule: () => openRule(), openRule: el => openRule(el.dataset.id),
  eye: el => { const i = el.parentElement.querySelector('input'), s = i.type === 'password'; i.type = s ? 'text' : 'password'; el.innerHTML = ic(s ? 'eyeoff' : 'eye'); },
  calcAvail: el => { const f = el.closest('form'), inc = num(f.elements.income.value, NaN), ex = num(f.elements.expenses.value); if (!Number.isFinite(inc)) { toast('Saisissez d’abord le revenu net.', true); return; } f.elements.available.value = r3(Math.max(0, inc - ex)); f.dispatchEvent(new Event('input')); },
  suggest: el => { const f = el.closest('form'), ex = f._rec, { A, left } = suggestAlloc(num(f.elements.available.value), f.elements.month.value, ex); $$('input[name^="p_"]', f).forEach(i => i.value = A[i.name.slice(2)] || ''); f.dispatchEvent(new Event('input')); toast(left > EPS ? `Proposition faite : ${fmt(left)} restent non affectés (objectifs au plafond).` : 'Répartition proposée : à ajuster si besoin.'); },
  copyPrev: el => { const f = el.closest('form'), k = f.elements.month.value, prev = monthsAsc().filter(m => m.month < k).pop(); if (!prev) { toast('Aucun mois précédent.', true); return; } $$('input[name^="p_"]', f).forEach(i => i.value = prev.allocations[i.name.slice(2)] || ''); f.elements.available.value = prev.available; f.dispatchEvent(new Event('input')); },
  fillActual: el => { const f = el.closest('form'); $$('input[name^="p_"]', f).forEach(i => { const a = f.elements['a_' + i.name.slice(2)]; if (a) a.value = i.value || ''; }); f.dispatchEvent(new Event('input')); },
  saveClose: el => { const f = el.closest('form'); if (!f.reportValidity()) return; const ok = saveMonth(f, f._rec, true); if (ok) closeModal(f.closest('.ov')); },
  reopen: async el => { const m = db.months.find(x => x.id === el.dataset.id); if (!m || !(await ask(`Rouvrir ${monthLabel(m.month)} ? L’opération est journalisée.`, 'Rouvrir'))) return; m.closed = false; touch(m); logAct(`Mois ${m.month} rouvert`, 'modification', 'mois', true); commit(); closeModal(); render(); },
  delMonth: async el => { const m = db.months.find(x => x.id === el.dataset.id); if (!m || !(await ask(`Supprimer l’affectation de ${monthLabel(m.month)} ?`, 'Supprimer', true))) return; await backupBefore('avant suppression de mois'); m.d = true; touch(m); logAct(`Mois ${m.month} supprimé`, 'suppression', 'mois', true); commit(); closeModal(); render(); toast('Mois supprimé.', { action: { label: 'Annuler', fn: () => { m.d = false; touch(m); logAct(`Suppression du mois ${m.month} annulée`, 'modification', 'mois', true); commit(); render(); } } }); },
  archObj: el => { const o = objById(el.dataset.id); if (!o) return; o.archived = !o.archived; if (o.archived) o.active = false; touch(o); logAct(`Objectif « ${o.name} » ${o.archived ? 'archivé' : 'désarchivé'}`, 'modification', 'objectif', true); commit(); closeModal(); render(); },
  delObj: async el => { const o = objById(el.dataset.id); if (!o || !(await ask(`Supprimer l’objectif « ${o.name} » et ses règles ?`, 'Supprimer', true))) return; await backupBefore('avant suppression d’objectif'); o.d = true; touch(o); db.rules.forEach(r => { if (r.objectiveId === o.id && !r.d) { r.d = true; touch(r); } }); logAct(`Objectif « ${o.name} » supprimé`, 'suppression', 'objectif', true); commit(); closeModal(); render(); },
  delRule: async el => { const r = db.rules.find(x => x.id === el.dataset.id); if (!r || !(await ask(`Supprimer la règle « ${r.name} » ?`, 'Supprimer', true))) return; r.d = true; touch(r); logAct(`Règle « ${r.name} » supprimée`, 'suppression', 'règle', true); commit(); closeModal(); render(); },
  period: el => { const v = el.dataset.v, cur = localMonth(), f = UI.filter; if (v === 'cur') { f.from = f.to = cur; } else if (v === 'prev') { f.from = f.to = addMonths(cur, -1); } else if (v === 'q') { f.from = addMonths(cur, -2); f.to = cur; } else if (v === 'year') { f.from = addMonths(cur, -11); f.to = cur; } else { f.from = f.to = ''; } renderView(); },
  exp: el => runExport(el.dataset.k, el.dataset.f), syncNow: () => syncNow(true), syncOff: async () => { if (!(await ask('Désactiver la synchronisation ? Le fichier GitHub n’est pas supprimé.', 'Désactiver', true))) return; CFG.gh = null; await saveCfg(); logAct('Synchronisation désactivée', 'synchro', 'sync'); SY.state = 'off'; render(); },
  linkCode: () => linkCodeModal(), copyCode: async () => { const t = $('#lcode'); try { await navigator.clipboard.writeText(t.value); toast('Code copié.'); } catch { t.select(); document.execCommand('copy'); toast('Code copié.'); } },
  dlEnc: () => downloadBackupFile(true), dlJson: () => downloadBackupFile(false), impBackup: () => $('#fBackup').click(), impSheet: () => $('#fSheet').click(), tplSheet: () => downloadTemplate(),
  restoreBak: async el => { const b = backupList()[+el.dataset.v]; if (!b || !(await ask(`Restaurer la copie du ${fmtDT(b.t)} ? L’état actuel est sauvegardé avant.`, 'Restaurer', true))) return; try { const nd = await decryptDB(b.blob, S.pass); await backupBefore('avant restauration'); db = nd; db.settings.u = Date.now(); db.objectives.forEach(touch); db.months.forEach(touch); db.rules.forEach(touch); logAct('Copie locale du ' + fmtDT(b.t) + ' restaurée', 'import', 'données', true); commit(); render(); toast('Copie restaurée.'); } catch (e) { toast('Copie illisible : ' + e.message, true); } },
  reset: () => resetAll(), chgPass: () => chgPassModal()
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && MODALS.length) { ACT.closeModal(); } });
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  if (f.dataset.form === 'sync') await saveSync(f); else if (f.dataset.form === 'settings') saveSettings(f);
});
document.addEventListener('change', e => {
  if (e.target.id === 'fBackup' && e.target.files[0]) { importBackupFile(e.target.files[0]); e.target.value = ''; }
  if (e.target.id === 'fSheet' && e.target.files[0]) { importSheetFile(e.target.files[0]); e.target.value = ''; }
});
function bindHandler(e) {
  const t = e.target.closest('[data-bind]'); if (!t) return; const [a, b] = t.dataset.bind.split('.'); UI[a][b] = t.value;
  if (a === 'filter') { const x = $('#xres'); if (x) x.innerHTML = analyticsBody(); }
  else if (a === 'sc') scenarioUpdate();
  else if (a === 'jr') { const x = $('#jres'); if (x) x.innerHTML = journalBody(); }
}
document.addEventListener('input', bindHandler); document.addEventListener('change', bindHandler);

PAGE_FN.coherence = pCoherence; PAGE_FN.journal = pJournal; PAGE_FN.sync = pSync; PAGE_FN.data = pData; PAGE_FN.settings = pSettings;

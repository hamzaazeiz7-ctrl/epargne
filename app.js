'use strict';
/* SGC Épargne Pilotée — démarrage, écran de verrouillage, verrouillage automatique */
let failCount = 0, idleT = null, hiddenAt = 0, syncIv = null;

function authShell(inner, sub) {
  return `<div class="auth"><div class="auth-card"><div class="brand"><img class="lg-l lg-v" src="logos/sgc-vertical-couleur.svg" alt="Sterling Gate Consulting"><img class="lg-d lg-v" src="logos/sgc-horizontal-blanc.svg" alt=""><h1>${APP_NAME}</h1><p>${sub}</p></div>${inner}</div></div>`;
}
function renderAuth() {
  document.documentElement.dataset.theme = PREF.theme;
  const app = $('#app'), hasVault = !!STO.get(KEYS.vault);
  if (!window.crypto || !crypto.subtle) { app.innerHTML = authShell(`<div class="msg critical">${ic('alert')}<span>Ce navigateur n’autorise pas le chiffrement ici. Ouvrez l’application depuis son adresse https (ou localhost).</span></div>`, 'Chiffrement indisponible'); return; }
  if (hasVault && UI.authTab !== 'join') {
    app.innerHTML = authShell(`<form data-auth="unlock">${F.p('pass', 'Mot de passe de l’espace', 'autocomplete="current-password" required')}${REM.ok() ? '<label class="chk"><input type="checkbox" name="remember"> <span>Mémoriser sur cet appareil (30 jours)</span></label>' : ''}<button class="btn pri" type="submit">${ic('lock')} Déverrouiller</button></form><button class="link" data-act="forgot">Mot de passe oublié ?</button>`, 'Espace verrouillé');
    return;
  }
  const join = UI.authTab === 'join';
  app.innerHTML = authShell(`<div class="tabs"><button data-act="authTab" data-v="new" class="${join ? '' : 'on'}">Nouvel espace</button><button data-act="authTab" data-v="join" class="${join ? 'on' : ''}">Rejoindre</button></div>` + (join ? `
  <form data-auth="join"><p class="sub" style="color:var(--mut)">Reliez cet appareil à votre espace existant (dépôt GitHub privé chiffré).</p><label class="f"><span>Code de liaison (généré sur votre PC)</span><textarea name="code" rows="3" autocomplete="off"></textarea></label><p style="text-align:center;color:var(--mut);margin:0 0 8px">ou saisissez les champs</p>
  <div class="grid2">${F.t('owner', 'Compte GitHub', '', 'autocomplete="off"')}${F.t('repo', 'Dépôt privé', '', 'autocomplete="off"')}${F.t('branch', 'Branche', 'main', 'autocomplete="off"')}${F.t('path', 'Fichier', 'epargne.enc.json', 'autocomplete="off"')}</div>${F.p('token', 'Jeton GitHub', 'autocomplete="off"')}${F.p('pass', 'Mot de passe de l’espace', 'autocomplete="off"')}<button class="btn pri" type="submit">${ic('cloud')} Rejoindre l’espace</button></form>` : `
  <form data-auth="new">${F.t('name', 'Prénom (salutation)', 'Hamza', 'maxlength="40" required')}${F.p('p1', 'Mot de passe de l’espace (8 caractères minimum)', 'required')}${F.p('p2', 'Confirmer le mot de passe', 'required')}
  <label class="f"><span>Reprendre une ancienne sauvegarde (facultatif, JSON V1 à V3)</span><input type="file" name="old" accept=".json,application/json"></label>
  <div class="note">Ce mot de passe chiffre vos données sur cet appareil. Il n’est jamais enregistré : en cas d’oubli, seule une sauvegarde permet de récupérer vos données.</div><button class="btn pri" type="submit">${ic('shield')} Créer l’espace</button></form>`) + (hasVault ? `<button class="link" data-act="authTab" data-v="unlock">Retour au déverrouillage</button>` : ''), join ? 'Relier un nouvel appareil' : 'Créer votre espace sécurisé');
}
async function afterUnlock(first) {
  const days = localDay();
  try { addBackup('quotidienne'); } catch { }
  logAct(first ? 'Espace créé ou relié sur cet appareil' : 'Connexion', 'connexion', 'sécurité', true);
  if (db.settings.lastBackup === undefined) db.settings.lastBackup = 0;
  commit(); armIdle(); UI.page = UI.page || 'home'; history.replaceState({ p: UI.page }, ''); render();
  if (CFG.gh) setTimeout(() => syncNow(), 800);
  clearInterval(syncIv); syncIv = setInterval(() => { if (CFG.gh && !document.hidden) syncNow(); }, 180000);
}
async function unlock(form) {
  const pass = form.elements.pass.value; if (!pass) return;
  const btn = $('button[type=submit]', form); btn.disabled = true;
  await new Promise(r => setTimeout(r, 900 + Math.min(failCount, 6) * 800));
  try {
    const d = await decryptDB(STO.get(KEYS.vault), pass); db = d; S.pass = pass; failCount = 0;
    await loadCfg(pass, db.meta.salt);
    if (form.elements.remember) { if (form.elements.remember.checked) S.remember = await REM.save(pass).catch(() => false); else await REM.clear(); }
    await afterUnlock(false);
  } catch (e) { failCount++; btn.disabled = false; toast(e.message, true); form.elements.pass.select(); }
}
async function createSpace(form) {
  const g = n => form.elements[n].value, p1 = g('p1');
  if (p1.length < 8) { toast('8 caractères minimum pour le mot de passe.', true); return; } if (p1 !== g('p2')) { toast('Les deux mots de passe diffèrent.', true); return; }
  let src = null; const f = form.elements.old.files[0];
  if (f) { try { src = JSON.parse(await f.text()); if (!src || !Array.isArray(src.objectives) || !Array.isArray(src.months)) throw 0; } catch { toast('Cette sauvegarde est illisible ou invalide.', true); return; } }
  const btn = $('button[type=submit]', form); btn.disabled = true;
  try {
    if (src) { delete src.meta; db = normalize({ ...src, settings: { ...(src.settings || {}), userName: g('name').trim() || 'Hamza' } }); if (LAST_REPORT.dropped.length) toast(LAST_REPORT.dropped.length + ' élément(s) invalide(s) ignoré(s) à l’import.'); }
    else { db = await newDB({ userName: g('name').trim() || 'Hamza' }); }
    db.settings.u = Date.now(); db.objectives.forEach(touch); db.months.forEach(touch); db.rules.forEach(touch);
    S.pass = p1; CFG = { gh: null, last: 0, dirty: false }; await persistNow(); await afterUnlock(true);
  } catch (e) { btn.disabled = false; db = null; S.pass = null; toast('Création impossible : ' + e.message, true); }
}
async function joinSpace(form) {
  const g = n => form.elements[n].value.trim(), btn = $('button[type=submit]', form); btn.disabled = true;
  try {
    let gh, pass = form.elements.pass.value;
    if (g('code')) { const p = parseLinkCode(g('code')); gh = p.gh; pass = pass || p.pass; } else gh = { owner: g('owner'), repo: g('repo'), branch: g('branch') || 'main', path: (g('path') || 'epargne.enc.json').replace(/^\/+/, ''), token: form.elements.token.value.trim() };
    if (!gh.owner || !gh.repo || !gh.token || !pass) throw new Error('Renseignez le code de liaison, ou tous les champs et le mot de passe.');
    if (!/^[\w.-]+$/.test(gh.owner) || !/^[\w.-]+$/.test(gh.repo) || !/^[\w.\-\/]+$/.test(gh.path) || gh.path.includes('..')) throw new Error('Nom de compte, dépôt ou fichier invalide.');
    const rdb = await joinFromGithub(gh, pass); db = rdb; S.pass = pass; CFG = { gh, last: Date.now(), dirty: false }; await persistNow(); UI.authTab = 'new'; await afterUnlock(true);
  } catch (e) { btn.disabled = false; db = null; S.pass = null; toast(e.message, true); }
}
async function lockNow(skipSave) {
  if (db && !skipSave) { try { await persistNow(); } catch { } }
  while (MODALS.length) closeModal(); db = null; S.pass = null; keyCache.clear(); S.remember = false; CFG = { gh: null, last: 0, dirty: false }; SY.state = 'off'; clearTimeout(idleT); clearInterval(syncIv); UI.authTab = 'unlock'; render();
}
function armIdle() { clearTimeout(idleT); const m = db?.settings.lockMin; if (db && m > 0 && !S.remember) idleT = setTimeout(() => lockNow(), m * 60000); }
['click', 'keydown', 'touchstart', 'mousemove'].forEach(ev => document.addEventListener(ev, () => { if (db) armIdle(); }, { passive: true }));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); if (db) persistNow(); return; }
  if (db && !S.remember && db.settings.lockMin > 0 && hiddenAt && Date.now() - hiddenAt > db.settings.lockMin * 60000) { lockNow(); return; }
  if (db) { if (UI.page === 'home' && canRerender()) renderView(); if (CFG.gh && Date.now() - (SY.last || CFG.last || 0) > 20000) syncNow(); }
});
window.addEventListener('pagehide', () => { if (db) persistNow(); });
window.addEventListener('online', () => { if (db && CFG.gh) syncNow(); });
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-auth]'); if (!f) return; e.preventDefault();
  ({ unlock, new: createSpace, join: joinSpace })[f.dataset.auth](f);
});
Object.assign(ACT, {
  authTab: el => { UI.authTab = el.dataset.v; renderAuth(); },
  forgot: () => openModal('Mot de passe oublié', `<div class="note">${ic('alert')} Le mot de passe n’est stocké nulle part : il n’existe aucun moyen de le réinitialiser, c’est ce qui protège vos données.</div><p>Vous pouvez : (1) réessayer, (2) restaurer une sauvegarde JSON lisible dans un nouvel espace (« Reprendre une ancienne sauvegarde »), (3) relier cet appareil à l’espace GitHub depuis un autre appareil déjà déverrouillé.</p>`, { save: false, foot: `<button type="button" class="btn" data-act="closeModal">Fermer</button><button type="button" class="btn dng" data-act="wipeLocal">Effacer cet appareil</button>` }),
  wipeLocal: async () => { if (!(await ask('Effacer toutes les données chiffrées de cet appareil ? Sans sauvegarde, elles seront perdues.', 'Effacer', true))) return; await REM.clear(); for (const k of Object.values(KEYS)) await STO.remove(k); UI.authTab = 'new'; while (MODALS.length) closeModal(); renderAuth(); }
});
/* ---------- démarrage ---------- */
(async function boot() {
  await STO.init();
  if (STO.get(KEYS.vault)) { // reconnexion automatique si le mot de passe est mémorisé sur cet appareil
    const pass = await REM.load();
    if (pass) { try { db = await decryptDB(STO.get(KEYS.vault), pass); S.pass = pass; S.remember = true; await loadCfg(pass, db.meta.salt); await afterUnlock(false); } catch (err) { console.error("auto-unlock", err); db = null; S.pass = null; S.remember = false; await REM.clear(); } }
  }
  if (!localStorage.getItem(KEYS.pref) && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) { PREF.theme = 'dark'; savePref(); }
  document.documentElement.dataset.theme = PREF.theme;
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  if (!db) renderAuth();
})();

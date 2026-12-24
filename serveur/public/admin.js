let token = localStorage.tokenAdmin || '';
const $ = i => document.getElementById(i);
const safe = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const B = (t, f, c = '') => `<button type="button" class="${c}" onclick="${f}">${t}</button>`;
const tete = '<header><a href="/">‹ Jeux</a><h1><span class="logo">E<i>@</i><small>r</small></span> Admin</h1></header>';
const message = t => { $('msg').textContent = t; setTimeout(() => $('msg').textContent = '', 3500); };
async function api(a, d = {}) {
  try {
    const r = await fetch('/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, token }) });
    const x = await r.json();
    if (r.status === 401) sortir();
    if (x.erreur && x.erreur.startsWith('Admin bloqué')) { verrou(); return null; }
    if (x.erreur) message(x.erreur);
    return r.ok ? x : null;
  } catch { message('Pas de connexion'); return null; }
}
function login() {
  $('zone').innerHTML = tete + '<form class="carte" onsubmit="entrer(event)"><input id="email" type="email" placeholder="Email admin"><input id="mdp" type="password" placeholder="Mot de passe"><button>Se connecter</button></form>';
}
async function entrer(e) {
  e.preventDefault();
  const x = await api('connexion', { email: $('email').value, mdp: $('mdp').value });
  if (x) { token = localStorage.tokenAdmin = x.token; page(); }
}
function sortir() { token = ''; delete localStorage.tokenAdmin; login(); }
async function page() {
  if (!token) return login();
  const e = await api('etat');
  if (!e) return;
  if (!e.admin) { sortir(); return message('Ce compte n’est pas admin'); }
  const x = await api('a_liste');
  if (!x) return;
  $('zone').innerHTML = tete +
    `<div class="carte"><h2>Abonnés : ${x.joueurs.length}</h2>${B('Actualiser', 'page()')}${B('Déconnexion', 'sortir()', 's')}</div>` +
    x.joueurs.map(j => `<div class="carte"><p style="overflow-wrap:anywhere">${[j.prenom, j.nom, j.pays, j.email, j.tel].map(safe).join(' · ')}<br>Victoires : ${j.gains}</p>${B(j.bloque ? 'Débloquer' : 'Bloquer', `adm('a_bloquer',{id:${j.id}})`, 's')}${B('Changer le mot de passe', `mdpNeuf(${j.id})`, 's')}${B('Supprimer', `confirm('Supprimer ?')&&adm('a_supprimer',{id:${j.id}})`, 's')}</div>`).join('') +
    `<div class="carte"><h2>Championnats</h2><input id="tn" placeholder="Nom du championnat">${B('Créer', "adm('a_tournoi',{nom:$('tn').value})")}</div>` +
    e.t.map(t => `<div class="carte"><p><b>${safe(t.nom)}</b> · ${t.n} inscrit(s)</p>${t.lance ? '' : B('Lancer', `adm('a_lancer',{id:'${t.id}'})`)}${B('Supprimer', `adm('a_suppt',{id:'${t.id}'})`, 's')}</div>`).join('') +
    x.parties.map(p => `<div class="carte">${B(safe(p.b) + ' gagne', `adm('a_trancher',{code:'${p.code}',c:'b'})`)}${B(safe(p.n) + ' gagne', `adm('a_trancher',{code:'${p.code}',c:'n'})`)}${B('Annuler', `adm('a_annuler',{code:'${p.code}'})`, 's')}</div>`).join('');
}
function mdpNeuf(id) { const mdp = prompt('Nouveau mot de passe'); if (mdp) adm('a_mdp', { id, mdp }); }
async function adm(a, d) { await api(a, d); page(); }
page();
function verrou() {
  $('zone').innerHTML = tete + '<form class="carte" onsubmit="ouvrir(event)"><h2>🔒 Admin bloqué</h2><input id="code" type="password" placeholder="Mot de passe de déverrouillage"><button>Déverrouiller</button></form>';
}
async function ouvrir(e) {
  e.preventDefault();
  if (await api('deverrouiller', { code: $('code').value })) { login(); message('Déverrouillé'); }
}

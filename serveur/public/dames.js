let token = localStorage.token || '', S, vue = '', sig = '', sel = null, avant = null, pieces = {};
let son = true, ac, occupe = false, onglet = 'connexion', minuterie;
const $ = i => document.getElementById(i);
const safe = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const B = (t, f, c = '') => `<button type="button" class="${c}" onclick="${f}">${t}</button>`;
const champ = (i, texte, type = 'text', auto = 'off') => `<input id="${i}" type="${type}" placeholder="${texte}" aria-label="${texte}" autocomplete="${auto}">`;
const entete = (titre, droite = '') => `<header><a href="/">‹ Jeux</a><h1>${titre}</h1><div class="ligne">${droite}</div></header>`;
const boutonSon = () => B(son ? '🔊' : '🔇', 'basculerSon(this)', 's petit');
function ecran(html, plateau) { document.body.classList.toggle('plateau', !!plateau); $('ecran').innerHTML = html; scrollTo(0, 0); }
function message(t) { $('msg').textContent = t; clearTimeout(minuterie); minuterie = setTimeout(() => $('msg').textContent = '', 3500); }
function basculerSon(b) { son = !son; b.textContent = son ? '🔊' : '🔇'; }
function note(...f) {
  if (!son) return;
  ac ||= new AudioContext(); ac.resume();
  f.forEach((x, i) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = x; v.gain.setValueAtTime(.4, t); v.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + .2); });
}
async function api(a, d = {}) {
  try {
    const r = await fetch('/api/' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, token }) });
    const x = await r.json();
    if (r.status === 401) { token = ''; delete localStorage.token; vue = ''; login(); }
    if (x.erreur) message(x.erreur);
    return r.ok ? x : null;
  } catch { if (a !== 'etat') message('Pas de connexion'); return null; }
}
async function act(a, d) { note(500); await api(a, d); sig = ''; voir(); }

function login() {
  if (vue === 'login') return;
  vue = 'login';
  const neuf = onglet === 'inscription';
  const o = (nom, texte) => B(texte, `onglet='${nom}';vue='';login()`, onglet === nom ? '' : 's');
  ecran(entete('Dames') + `<div class="ligne">${o('connexion', 'Connexion')}${o('inscription', 'Inscription')}</div>
<form class="carte" onsubmit="entrer(event)">
${neuf ? champ('nom', 'Nom', 'text', 'family-name') + champ('prenom', 'Prénom', 'text', 'given-name') + champ('pays', 'Pays', 'text', 'country-name') + champ('tel', 'Téléphone', 'tel', 'tel') : ''}
${champ('email', 'Email', 'email', 'email')}
${champ('mdp', neuf ? 'Mot de passe (6 caractères min)' : 'Mot de passe', 'password', neuf ? 'new-password' : 'current-password')}
<button>${neuf ? 'Créer mon compte' : 'Se connecter'}</button>
${neuf ? '<p class="doux">Tes informations servent à gérer ton compte et les championnats.</p><p><b>⚠️ N’oublie pas ton mot de passe : tu le crées une seule fois.</b></p>' : ''}
</form>`);
}
async function entrer(e) {
  e.preventDefault();
  const d = {}; e.target.querySelectorAll('input').forEach(i => d[i.id] = i.value);
  const x = await api(onglet, d);
  if (x) { token = localStorage.token = x.token; vue = sig = ''; voir(); }
}
function sortir() { token = ''; delete localStorage.token; vue = ''; login(); }
async function voir() {
  if (!token) return login();
  if (vue === 'admin' || occupe) return;
  occupe = true;
  const x = await api('etat');
  occupe = false;
  if (!x || vue === 'admin' || !token) return;
  S = x;
  x.g ? partie(x.g) : menu(x);
}
function menu(x) {
  const s = JSON.stringify([x.t, x.top, x.admin]);
  if (vue === 'menu' && s === sig) return;
  const code = $('code')?.value || '', actif = document.activeElement?.id;
  vue = 'menu'; sig = s; avant = null;
  ecran(entete('Dames', (x.admin ? B('⚙️', 'admin()', 's petit') : '') + boutonSon()) + `
<div class="carte"><h2>Contre l’ordinateur</h2><div class="trois">${['Facile', 'Moyen', 'Difficile'].map((t, i) => B(t, `act('ordi',{n:${i + 1}})`)).join('')}</div></div>
<div class="carte"><h2>Avec un joueur</h2>${B('🌍 Jouer en ligne', "act('hasard')")}${B('✉️ Inviter un ami', "act('creer')", 's')}
<div class="ligne">${champ('code', 'Code reçu')}${B('Rejoindre', "act('rejoindre',{code:$('code').value})", 'petit')}</div></div>
<div class="carte"><h2>🏆 Championnats</h2>${x.t.map(t => `<p><b>${safe(t.nom)}</b> · ${t.n} inscrit(s) ${t.champion !== null ? '· 🏆 ' + safe(t.champion) : t.lance ? '· en cours' : t.inscrit ? '· inscrit ✔' : ''}</p>` + (!t.lance && !t.inscrit ? B('Participer', `act('participer',{id:'${t.id}'})`) : '')).join('') || '<p class="doux">Aucun pour le moment</p>'}</div>
<div class="carte"><h2>Classement</h2>${x.top.map((j, i) => `<p>${i + 1}. ${safe(j.prenom)} · <b>${j.gains}</b></p>`).join('') || '<p class="doux">Aucune victoire pour le moment</p>'}</div>
${B('Déconnexion', 'sortir()', 's')}${x.admin ? '' : B('Supprimer mon compte', "confirm('Supprimer ton compte ?')&&act('supprimer')", 's')}`);
  $('code').value = code;
  if (actif === 'code') $('code').focus();
}
const pos = (e, i) => { const k = S.g.moi === 'n' ? 63 - i : i; e.style.left = (k % 8) * 12.5 + '%'; e.style.top = (k >> 3) * 12.5 + '%'; };
function partie(g) {
  if (vue !== 'jeu' || $('pl').dataset.code !== g.code) {
    vue = 'jeu'; sel = null; avant = null; pieces = {};
    ecran(entete('Dames', boutonSon()) + '<div class="joueur" id="h"></div><div id="pl"></div><div class="joueur" id="m"></div><p id="info" aria-live="polite"></p><div id="act"></div>', true);
    $('pl').dataset.code = g.code;
    for (let i = 0; i < 64; i++) {
      const c = document.createElement('button');
      c.type = 'button'; c.id = 'k' + i; c.className = 'case' + (((i >> 3) + i % 8) % 2 ? ' noire' : '');
      pos(c, i); c.onclick = () => toucher(i); $('pl').append(c);
    }
  }
  if (avant !== g.p.join()) {
    const old = avant;
    const partis = Object.keys(pieces).map(Number).filter(i => !g.p[i] || g.p[i].toLowerCase() !== pieces[i].c);
    let pris = 0;
    g.p.forEach((p, i) => {
      if (!p) return;
      const c = p.toLowerCase();
      if (!pieces[i] || pieces[i].c !== c) {
        const a = partis.find(j => pieces[j] && pieces[j].c === c);
        let e;
        if (a !== undefined) { e = pieces[a].e; delete pieces[a]; }
        else { e = document.createElement('div'); $('pl').append(e); }
        pieces[i] = { e, c }; pos(e, i);
      }
      pieces[i].e.className = 'pion ' + c + (p !== c ? ' d' : '');
    });
    partis.forEach(i => { const o = pieces[i]; if (o && (!g.p[i] || g.p[i].toLowerCase() !== o.c)) { o.e.classList.add('parti'); setTimeout(() => o.e.remove(), 300); delete pieces[i]; pris++; } });
    if (old !== null) { pris ? note(300, 180) : note(420); navigator.vibrate?.(30); }
    avant = g.p.join();
  }
  const adv = g.moi === 'b' ? 'n' : 'b', nb = c => g.p.filter(p => p.toLowerCase() === c).length;
  const barre = (id, nom, couleur, pts, actif) => { $(id).classList.toggle('actif', actif); $(id).innerHTML = `<span>${couleur === 'b' ? '⚪' : '🔴'} ${nom}</span><span>${pts} pts</span>`; };
  barre('h', safe(g.adv || 'En attente…'), adv, 12 - nb(g.moi), !g.gagnant && g.tour === adv);
  barre('m', 'Toi', g.moi, 12 - nb(adv), !g.gagnant && g.tour === g.moi);
  $('info').textContent = g.gagnant ? (g.gagnant === g.moi ? '🏆 Victoire !' : 'Défaite') : g.adv === null ? 'Code à partager : ' + g.code : (g.tour === g.moi ? 'À toi de jouer' : 'Adversaire…') + (g.reste !== null ? '  ⏱ ' + g.reste : '');
  if (g.gagnant && sig !== g.code) { sig = g.code; g.gagnant === g.moi ? note(523, 659, 784, 1046) : note(300, 220, 150); }
  const fin = g.gagnant ? 'menu' : 'abandon';
  if ($('act').dataset.f !== fin) { $('act').dataset.f = fin; $('act').innerHTML = g.gagnant ? B('Retour au menu', "act('quitter')") : B('Abandonner', "confirm('Abandonner ?')&&act('quitter')", 's'); }
}
async function toucher(i) {
  const g = S.g;
  if (g.gagnant || g.tour !== g.moi) return;
  document.querySelector('.sel')?.classList.remove('sel');
  if (g.p[i].toLowerCase() === g.moi) { sel = i; $('k' + i).classList.add('sel'); note(650); }
  else if (sel !== null) { const de = sel; sel = null; await api('jouer', { de, vers: i }); voir(); }
}
async function admin() {
  vue = 'admin';
  const x = await api('a_liste');
  if (!x) return;
  ecran(entete('Admin') + B('← Retour', "vue=sig='';voir()", 's') +
    `<div class="carte"><h2>Championnats</h2>${champ('tn', 'Nom du championnat')}${B('Créer', "adm('a_tournoi',{nom:$('tn').value})")}</div>` +
    S.t.map(t => `<div class="carte"><p><b>${safe(t.nom)}</b> · ${t.n} inscrit(s)</p>${t.lance ? '' : B('Lancer', `adm('a_lancer',{id:'${t.id}'})`)}${B('Supprimer', `adm('a_suppt',{id:'${t.id}'})`, 's')}</div>`).join('') +
    '<h2>Matchs en cours</h2>' +
    x.parties.map(p => `<div class="carte">${B(safe(p.b) + ' gagne', `adm('a_trancher',{code:'${p.code}',c:'b'})`)}${B(safe(p.n) + ' gagne', `adm('a_trancher',{code:'${p.code}',c:'n'})`)}${B('Annuler', `adm('a_annuler',{code:'${p.code}'})`, 's')}</div>`).join('') +
    `<h2>Joueurs : ${x.joueurs.length}</h2>` +
    x.joueurs.map(j => `<div class="carte"><p style="overflow-wrap:anywhere">${[j.prenom, j.nom, j.pays, j.email, j.tel].map(safe).join(' · ')}</p>${B(j.bloque ? 'Débloquer' : 'Bloquer', `adm('a_bloquer',{id:${j.id}})`, 's')}${B('Changer le mot de passe', `nouveauMdp(${j.id})`, 's')}${B('Supprimer', `confirm('Supprimer ?')&&adm('a_supprimer',{id:${j.id}})`, 's')}</div>`).join(''));
}
function nouveauMdp(id) { const mdp = prompt('Nouveau mot de passe'); if (mdp) adm('a_mdp', { id, mdp }); }
async function adm(a, d) { await api(a, d); const x = await api('etat'); if (x) S = x; admin(); }
setInterval(() => { if (token) voir(); }, 900);
voir();

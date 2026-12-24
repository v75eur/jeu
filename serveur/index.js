const express = require('express'), crypto = require('crypto'), fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('jeu.db');
db.exec('CREATE TABLE IF NOT EXISTS joueurs(id INTEGER PRIMARY KEY, nom TEXT, prenom TEXT, pays TEXT, email TEXT UNIQUE, tel TEXT, mdp TEXT)');
for (const c of ['bloque', 'gains']) try { db.exec(`ALTER TABLE joueurs ADD COLUMN ${c} INTEGER DEFAULT 0`); } catch {}
const run = (s, ...v) => db.prepare(s).run(...v), all = (s, ...v) => db.prepare(s).all(...v);
let E = { s: {}, cur: {}, t: [] };
try { E = JSON.parse(fs.readFileSync('etat.json')); } catch {}
const sessions = new Map(), essais = new Map();
const hasard = n => crypto.randomBytes(n).toString('hex');
const hache = (m, sel = hasard(16)) => sel + ':' + crypto.scryptSync(m, sel, 64).toString('hex');
const nom = id => id === -1 ? 'Ordinateur' : id === 0 ? 'Admin' : all('SELECT prenom FROM joueurs WHERE id=?', id)[0]?.prenom || '?';
const conf = () => { try { return JSON.parse(fs.readFileSync('admin.json')); } catch { return {}; } };
const verifie = (m, h) => !!h && hache(m, h.split(':')[0]) === h;
const echecs = () => { try { return JSON.parse(fs.readFileSync('verrou.json')).n; } catch { return 0; } };
const noter = n => fs.writeFileSync('verrou.json', JSON.stringify({ n }));
const BLOQUE = 'Admin bloqué : déverrouille sur /admin.html';

function coups(g, i) {
  const p = g.p[i], c = p.toLowerCase(), dame = p !== c, l = [];
  for (const [dr, dc] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
    let r = (i >> 3) + dr, k = i % 8 + dc, pris = null, pas = 1;
    while (r >= 0 && r < 8 && k >= 0 && k < 8) {
      const j = r * 8 + k, q = g.p[j];
      if (q) { if (pris !== null || q.toLowerCase() === c) break; pris = j; }
      else {
        if (pris !== null || (pas === 1 && (dame || dr === (c === 'b' ? -1 : 1)))) l.push({ a: i, b: j, pris });
        if (!dame) break;
      }
      if (!dame && pas === 2) break;
      r += dr; k += dc; pas++;
    }
  }
  return l;
}
function legaux(g) {
  const l = g.p.flatMap((p, i) => p.toLowerCase() === g.tour && (g.seul === null || g.seul === i) ? coups(g, i) : []);
  const prises = l.filter(m => m.pris !== null);
  return prises.length ? prises : l;
}
function partie(b, n, tid) {
  const code = hasard(3);
  const p = Array.from({ length: 64 }, (_, i) => ((i >> 3) + i % 8) % 2 ? (i < 24 ? 'n' : i >= 40 ? 'b' : '') : '');
  E.s[code] = { code, p, tour: 'b', seul: null, gagnant: null, j: { b, n }, tid, vus: [], fin: 0 };
  E.cur[b] = code; if (n !== null) E.cur[n] = code;
  return E.s[code];
}
function ronde(t, ids) {
  if (ids.length === 1) { t.champion = ids[0]; t.matchs = []; return; }
  t.exempt = ids.length % 2 ? ids.pop() : null;
  t.matchs = [];
  for (let i = 0; i < ids.length; i += 2) t.matchs.push(partie(ids[i], ids[i + 1], t.id).code);
}
function finir(g, c) {
  if (g.gagnant) return;
  g.gagnant = c;
  if (g.j.n !== -1) run('UPDATE joueurs SET gains=gains+1 WHERE id=?', g.j[c]);
  const t = E.t.find(x => x.id === g.tid);
  if (t && t.matchs.every(m => E.s[m].gagnant)) {
    const ids = t.matchs.map(m => E.s[m].j[E.s[m].gagnant]);
    if (t.exempt !== null) ids.unshift(t.exempt);
    ronde(t, ids);
  }
}
function quitter(u) {
  const g = E.s[E.cur[u]];
  if (g && !g.gagnant) {
    if (g.j.n === null) delete E.s[g.code];
    else finir(g, g.j.b === u ? 'n' : 'b');
  }
  if (g && E.cur[u] === g.code) delete E.cur[u];
}

function simuler(g, m) {
  const p = [...g.p]; p[m.b] = p[m.a]; p[m.a] = '';
  if (m.pris !== null) p[m.pris] = '';
  const h = { p, tour: g.tour, seul: null };
  if (m.pris !== null && coups(h, m.b).some(x => x.pris !== null)) { h.seul = m.b; return h; }
  if (m.b >> 3 === (g.tour === 'b' ? 0 : 7)) p[m.b] = g.tour.toUpperCase();
  h.tour = g.tour === 'b' ? 'n' : 'b'; return h;
}
function valeur(h, n, a, b) {
  const l = legaux(h), max = h.tour === 'n';
  if (!l.length) return max ? -100 - n : 100 + n;
  if (n <= 0) return h.p.reduce((s, p) => s + ({ n: 1, N: 3, b: -1, B: -3 }[p] || 0), 0);
  for (const m of l) {
    const v = valeur(simuler(h, m), n - 1, a, b);
    if (max) a = Math.max(a, v); else b = Math.min(b, v);
    if (a >= b) break;
  }
  return max ? a : b;
}
function ordinateur(g) {
  const l = legaux(g).sort(() => Math.random() - 0.5);
  let m = l[0], top = -1e9;
  if (g.niveau > 1) for (const x of l) {
    const v = valeur(simuler(g, x), g.niveau === 2 ? 1 : 5, -1e9, 1e9);
    if (v > top) { top = v; m = x; }
  }
  if (m) { E.cur[-1] = g.code; A.jouer({ de: m.a, vers: m.b }, -1); }
}
const A = {
  ordi(d, u) { A.libre(u); partie(u, -1).niveau = [1, 2, 3].includes(d.n) ? d.n : 1; },
  a_supprimer(d) { A.supprimer({}, d.id); },
  a_suppt(d) { E.t = E.t.filter(t => t.id !== d.id); },
  a_annuler(d) { const g = E.s[d.code]; if (g?.tid) throw 'Championnat : désigne un gagnant'; delete E.s[d.code]; },
  inscription(d) {
    const v = ['nom','prenom','pays','email','tel'].map(c => String(d[c] || '').trim().slice(0, 80));
    v[3] = v[3].toLowerCase();
    if (v.some(x => !x) || String(d.mdp || '').length < 6) throw 'Remplis tout (mot de passe : 6 caractères min)';
    if (v[3] === conf().email || all('SELECT 1 FROM joueurs WHERE lower(email)=?', v[3]).length) throw 'Email déjà utilisé';
    run('INSERT INTO joueurs(nom,prenom,pays,email,tel,mdp) VALUES(?,?,?,?,?,?)', ...v, hache(String(d.mdp)));
    return A.connexion(d);
  },
  connexion(d) {
    const email = String(d.email || '').trim().toLowerCase(), mdp = String(d.mdp || '');
    let id;
    const c = conf();
    if (email === c.email) {
      if (echecs() >= 2) throw BLOQUE;
      if (verifie(mdp, c.mdp)) { noter(0); id = 0; }
      else { noter(echecs() + 1); if (echecs() >= 2) throw BLOQUE; }
    } else {
      const j = all('SELECT * FROM joueurs WHERE lower(email)=?', email)[0];
      if (j && !j.bloque && hache(mdp, j.mdp.split(':')[0]) === j.mdp) id = j.id;
    }
    if (id === undefined) throw 'Email ou mot de passe incorrect';
    const token = hasard(24); sessions.set(token, id); return { token };
  },
  deverrouiller(d) { if (!verifie(String(d.code || ''), conf().deverrou)) throw 'Code incorrect'; noter(0); },
  etat(d, u) {
    let g = E.s[E.cur[u]], partieVue = null;
    if (g) {
      if (!g.vus.includes(u)) g.vus.push(u);
      if (!g.fin && g.vus.length === 2) g.fin = Date.now() + 60000;
      if (g.j.n === -1 && g.tour === 'n' && !g.gagnant && Date.now() > g.fin - 59300) ordinateur(g);
      if (!g.gagnant && g.fin && Date.now() > g.fin) finir(g, g.tour === 'b' ? 'n' : 'b');
      g = E.s[E.cur[u]];
      const moi = g.j.b === u ? 'b' : 'n';
      partieVue = { code: g.code, p: g.p, tour: g.tour, gagnant: g.gagnant, moi, adv: g.j.n === null ? null : nom(g.j[moi === 'b' ? 'n' : 'b']), reste: g.fin ? Math.max(0, Math.ceil((g.fin - Date.now()) / 1000)) : null };
    }
    return { admin: u === 0, g: partieVue,
      t: E.t.map(t => ({ id: t.id, nom: t.nom, n: t.inscrits.length, inscrit: t.inscrits.includes(u), lance: t.lance, champion: t.champion === null ? null : nom(t.champion) })),
      top: all('SELECT prenom, gains FROM joueurs WHERE gains>0 ORDER BY gains DESC LIMIT 5') };
  },
  libre(u) { const g = E.s[E.cur[u]]; if (g && !g.gagnant && g.tid) throw 'Termine ton match de championnat'; quitter(u); },
  creer(d, u) { A.libre(u); partie(u, null).prive = true; },
  hasard(d, u) {
    A.libre(u);
    const g = Object.values(E.s).find(x => x.j.n === null && !x.prive);
    if (g) { g.j.n = u; E.cur[u] = g.code; } else partie(u, null);
  },
  rejoindre(d, u) {
    const g = E.s[String(d.code || '').trim().toLowerCase()];
    if (!g || g.j.n !== null || g.j.b === u) throw 'Code invalide';
    A.libre(u); g.j.n = u; E.cur[u] = g.code;
  },
  jouer(d, u) {
    const g = E.s[E.cur[u]];
    if (!g || g.j.n === null || g.gagnant || g.j[g.tour] !== u) return;
    const m = legaux(g).find(x => x.a === d.de && x.b === d.vers);
    if (!m) throw 'Coup interdit (la prise est obligatoire)';
    g.p[m.b] = g.p[m.a]; g.p[m.a] = '';
    if (m.pris !== null) g.p[m.pris] = '';
    g.fin = Date.now() + 60000;
    if (m.pris !== null && coups(g, m.b).some(x => x.pris !== null)) { g.seul = m.b; return; }
    if (m.b >> 3 === (g.tour === 'b' ? 0 : 7)) g.p[m.b] = g.tour.toUpperCase();
    const moi = g.tour; g.tour = moi === 'b' ? 'n' : 'b'; g.seul = null;
    if (!legaux(g).length) finir(g, moi);
  },
  quitter(d, u) { quitter(u); },
  participer(d, u) { const t = E.t.find(x => x.id === d.id); if (u && t && !t.lance && !t.inscrits.includes(u)) t.inscrits.push(u); },
  supprimer(d, u) { if (!u) return; quitter(u); run('DELETE FROM joueurs WHERE id=?', u); E.t.forEach(t => { if (!t.lance) t.inscrits = t.inscrits.filter(x => x !== u); }); for (const [k, v] of sessions) if (v === u) sessions.delete(k); },
  a_liste() { return { joueurs: all('SELECT id,nom,prenom,pays,email,tel,bloque,gains FROM joueurs'), parties: Object.values(E.s).filter(g => !g.gagnant && g.j.n !== null && g.j.n !== -1).map(g => ({ code: g.code, b: nom(g.j.b), n: nom(g.j.n) })) }; },
  a_bloquer(d) { run('UPDATE joueurs SET bloque=1-bloque WHERE id=?', d.id); for (const [k, v] of sessions) if (v === d.id) sessions.delete(k); },
  a_mdp(d) { if (String(d.mdp || '').length < 6) throw '6 caractères min'; run('UPDATE joueurs SET mdp=? WHERE id=?', hache(String(d.mdp)), d.id); },
  a_tournoi(d) { E.t.push({ id: hasard(4), nom: String(d.nom || 'Championnat').slice(0, 40), inscrits: [], lance: false, champion: null, matchs: [] }); },
  a_lancer(d) {
    const t = E.t.find(x => x.id === d.id);
    if (!t || t.lance || t.inscrits.length < 2) throw 'Il faut au moins 2 inscrits';
    t.lance = true;
    ronde(t, t.inscrits.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]));
  },
  a_trancher(d) { const g = E.s[d.code]; if (g && g.j.n !== null) finir(g, d.c === 'b' ? 'b' : 'n'); }
};
const app = express();
app.set('trust proxy', 'loopback');
app.use(express.json(), express.static('public'));
app.post('/api/:a', (q, r) => {
  const a = q.params.a, d = q.body || {};
  try {
    if (!Object.hasOwn(A, a) || a === 'libre') throw 'Action inconnue';
    let u;
    if (a === 'connexion' || a === 'inscription' || a === 'deverrouiller') {
      let x = essais.get(q.ip);
      if (!x || Date.now() - x.d > 600000) essais.set(q.ip, x = { n: 0, d: Date.now() });
      if (++x.n > 20) throw 'Trop d’essais, attends 10 minutes';
    } else {
      u = sessions.get(d.token);
      if (u === undefined) return r.status(401).json({});
      if (a.startsWith('a_') && u !== 0) throw 'Interdit';
    }
    const res = A[a](d, u) || {};
    fs.writeFileSync('etat.json', JSON.stringify(E));
    r.json(res);
  } catch (e) { r.status(400).json({ erreur: typeof e === 'string' ? e : 'Erreur' }); }
});
app.listen(3100, '127.0.0.1');

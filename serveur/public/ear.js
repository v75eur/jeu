(() => {
  const L = document.getElementById('ear');
  const LOGO = '<span class="logo">E<i>@</i><small>r</small></span> ';
  let n = 0, jusqu = 0, attente, lent;
  const cacher = () => {
    clearTimeout(attente);
    const reste = jusqu - Date.now();
    if (reste > 0) attente = setTimeout(cacher, reste);
    else if (!n) L.className = 'off';
  };
  const montrer = ms => { jusqu = Date.now() + ms; L.className = ''; cacher(); };
  montrer(1200);
  addEventListener('pageshow', e => { if (e.persisted) { jusqu = 0; cacher(); } });

  // Changement de page
  addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.origin !== location.origin) return;
    e.preventDefault();
    montrer(3000);
    setTimeout(() => location.href = a.href, 600);
  });

  // Changement d'écran dans le jeu + logo dans l'en-tête
  addEventListener('DOMContentLoaded', () => {
    if (typeof ecran !== 'function') return;
    const afficher = ecran;
    const signer = () => {
      const h = document.querySelector('#ecran h1');
      if (h && !h.querySelector('.logo')) h.insertAdjacentHTML('afterbegin', LOGO);
    };
    let derniere = vue;
    signer();
    window.ecran = (...args) => {
      afficher(...args);
      signer();
      if (vue !== derniere) { derniere = vue; montrer(700); }
    };
  });

  // Actions : pas de double clic
  const envoyer = window.fetch.bind(window);
  window.fetch = async (u, o) => {
    if (/\/(etat|jouer)$/.test(u)) return envoyer(u, o);
    n++;
    if (L.className === 'off') L.className = 'bloc';
    clearTimeout(lent);
    lent = setTimeout(() => { if (n) L.className = ''; }, 200);
    try { return await envoyer(u, { ...o, signal: AbortSignal.timeout(10000) }); }
    finally { if (!--n) { clearTimeout(lent); cacher(); } }
  };
})();

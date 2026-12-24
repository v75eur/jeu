(() => {
  const L = document.getElementById('ear');
  const cacher = () => L.className = 'off';
  addEventListener('pageshow', e => setTimeout(cacher, e.persisted ? 0 : 1000));
  // Changement de page : logo animé
  addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.origin !== location.origin) return;
    e.preventDefault();
    L.className = '';
    setTimeout(() => location.href = a.href, 500);
  });
  // Actions : écran bloqué pendant l'envoi (pas de double clic)
  const envoyer = window.fetch.bind(window);
  let n = 0, t;
  window.fetch = async (u, o) => {
    if (/\/(etat|jouer)$/.test(u)) return envoyer(u, o);
    n++;
    L.className = 'bloc';
    clearTimeout(t);
    t = setTimeout(() => { if (n) L.className = ''; }, 200);
    try { return await envoyer(u, { ...o, signal: AbortSignal.timeout(10000) }); }
    finally { if (!--n) { clearTimeout(t); cacher(); } }
  };
})();

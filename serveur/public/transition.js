(() => {
  const css = document.createElement('style');
  css.textContent = `
#tr{position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#0d0b1f;color:#ffd76a;font:800 18px system-ui;transition:opacity .4s}
#tr.off{opacity:0;pointer-events:none}
.ear{position:relative;width:130px;height:130px;display:grid;place-items:center;font:900 34px system-ui;color:#ffd76a}
.ear:before{content:"";position:absolute;inset:0;border-radius:50%;border:7px solid #ffffff22;border-top-color:#ffd76a;border-right-color:#ff9f43;animation:tourne .8s linear infinite}
.ear span{animation:bat .8s ease-in-out infinite alternate}
#sp{display:none!important}
@keyframes tourne{to{transform:rotate(1turn)}}
@keyframes bat{to{transform:scale(1.25)}}`;
  document.head.append(css);
  const logo = '<div class="ear"><span>E@R</span></div>';
  const t = document.createElement('div');
  t.id = 'tr'; t.innerHTML = logo + 'Chargement…';
  document.body.append(t);
  const cacher = () => setTimeout(() => t.classList.add('off'), 900);
  cacher();
  addEventListener('pageshow', cacher);
  addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    e.preventDefault();
    t.classList.remove('off');
    setTimeout(() => location.href = a.href, 700);
  });
  const ld = document.getElementById('ld');
  if (ld) ld.innerHTML = logo;
})();

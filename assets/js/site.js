/* Lev Soul · páginas do visual novo (home, Nosso nome, Empresas, Escolas).
   Usa o LEV (lev.js) para a conexão, os eventos de medição e o WhatsApp da equipe; se o LEV não carregar, a página segue funcionando. */
(function () {
  var d = document, tp = d.getElementById('tp');
  function sombra() { tp.classList.toggle('on', window.scrollY > 8); }
  window.addEventListener('scroll', sombra, { passive: true }); sombra();
  d.querySelectorAll('.fq-b').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  });
  // números que rolam uma vez, ao abrir
  var calmo = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.querySelectorAll('.od').forEach(function (el) {
    if (calmo) return;
    var t = el.getAttribute('data-n'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', t); el.textContent = '';
    t.split('').forEach(function (ch) {
      var s = d.createElement('span'); s.setAttribute('aria-hidden', 'true');
      if (/\d/.test(ch)) {
        s.className = 'od-c'; var f = d.createElement('span'); f.className = 'od-s';
        for (var i = 0; i <= 9; i++) { var x = d.createElement('span'); x.textContent = i; f.appendChild(x); }
        s.appendChild(f); s.setAttribute('data-d', ch);
      } else { s.textContent = ch; }
      el.appendChild(s);
    });
    setTimeout(function () { el.textContent = t; el.removeAttribute('role'); el.removeAttribute('aria-label'); }, 1900);
  });
  requestAnimationFrame(function () { requestAnimationFrame(function () {
    d.querySelectorAll('.od-c').forEach(function (c, i) { c.firstChild.style.transitionDelay = (300 + (i % 5) * 70) + 'ms'; c.firstChild.style.transform = 'translateY(-' + (c.getAttribute('data-d') * 10) + '%)'; });
  }); });
  var els = d.querySelectorAll('.ph, .gv, .nm-d, .vis');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in-v'); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in-v'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (e, i) { if (e.classList.contains('ph')) e.style.transitionDelay = ((i % 6) * 60) + 'ms'; io.observe(e); });
})();

(function () {
  var d = document, L = window.LEV || null;
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }

  /* menu do celular */
  var mnu = d.getElementById('mnu');
  if (mnu) {
    $$('.tp .mn').forEach(function (b) { b.addEventListener('click', function () { mnu.hidden = false; var x = mnu.querySelector('button'); if (x) x.focus(); }); });
    $$('[data-menu-fecha], #mnu a').forEach(function (b) { b.addEventListener('click', function () { mnu.hidden = true; }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnu.hidden) mnu.hidden = true; });
  }

  /* WhatsApp da equipe de acolhimento: o número vem da configuração do site, como nas páginas antigas */
  if (L && L.linkWhats) {
    L.linkWhats('Oi! Vim pelo site do Lev Soul e queria conversar com a equipe de acolhimento.').then(function (u) {
      $$('[data-zap]').forEach(function (a) { a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.addEventListener('click', function () { L.evento('clique_whatsapp'); }); });
    }).catch(function () { });
  }

  /* pedido de conversa de empresas e escolas: abre o WhatsApp de quem atende as parcerias, com a mensagem pronta */
  var PARCERIAS = '5562991228325';
  $$('.ops[data-varios] .op').forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); }); });
  $$('[data-emp-envia]').forEach(function (bt) {
    bt.addEventListener('click', function () {
      var fm = bt.closest('.fm'), cp = fm.querySelectorAll('input'), nome = cp[0].value.trim(), org = cp[1].value.trim();
      var quer = $$('.op[aria-pressed="true"]', fm).map(function (b) { return b.textContent.toLowerCase(); });
      var msg = 'Olá! ' + (nome ? 'Sou ' + nome + (org ? ', ' + fm.getAttribute('data-de') + ' ' + org : '') + '. ' : '') + 'Quero a conversa de 20 minutos sobre a parceria ' + fm.getAttribute('data-marca') + '.' + (quer.length ? ' Interesse: ' + quer.join(', ') + '.' : '');
      var url = 'https://wa.me/' + PARCERIAS + '?text=' + encodeURIComponent(msg);
      fm.querySelector('.js-emp-msg').textContent = msg; fm.querySelector('.js-emp-link').href = url;
      fm.querySelector('.js-emp-form').hidden = true; fm.querySelector('.js-emp-ok').hidden = false;
      if (L && L.evento) L.evento('clique_whatsapp', location.pathname, null, { parceria: fm.getAttribute('data-marca') });
      var w = window.open(url, '_blank'); if (w) { try { w.opener = null; } catch (e) { } } else { location.href = url; }
    });
  });

  /* Nosso nome: a lua maior abraça a menor uma vez, quando o símbolo aparece */
  var sim = $$('.nn-sim');
  if (sim.length) {
    if (!('IntersectionObserver' in window)) sim.forEach(function (e) { e.classList.add('in-v'); });
    else { var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in-v'); io.unobserve(en.target); } }); }, { threshold: .35 }); sim.forEach(function (e) { io.observe(e); }); }
  }

  /* medição: os mesmos nomes de evento do site de hoje */
  if (L && L.evento) {
    L.evento('visita');
    $$('a[href="/assinar/"]').forEach(function (a) { a.addEventListener('click', function () { L.evento('clique_ativar'); }); });
  }
})();

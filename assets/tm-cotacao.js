/* LP Trasmontano: formulário de cotação, links de WhatsApp, botão flutuante e animações.
   O envio segue o mesmo caminho das outras LPs: SITE.formEndpoint (se houver) e depois obrigado.html. */
(function () {
  var S = window.SITE || {};
  var MSG = 'Olá! Vim pelo site e quero uma cotação do plano de saúde Trasmontano.';
  var waLink = function (msg) { return 'https://wa.me/' + (S.whatsapp || '') + '?text=' + encodeURIComponent(msg); };
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = waLink(MSG); a.target = '_blank'; a.rel = 'noopener';
  });
  var tel = document.getElementById('rod-tel'), telSP = document.getElementById('rod-tel-sp');
  if (tel && S.telefone) tel.href = 'tel:+55' + S.telefone.replace(/\D/g, '');
  if (telSP && S.telefoneSP) telSP.href = 'tel:+55' + S.telefoneSP.replace(/\D/g, '');
  var telST = document.getElementById('rod-tel-st');
  if (telST && S.telefoneSantos) telST.href = 'tel:+55' + S.telefoneSantos.replace(/\D/g, '');
  var mail = document.getElementById('rod-mail'), ano = document.getElementById('ano');
  if (mail && S.email) mail.href = 'mailto:' + S.email;
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---- formulário ---- */
  function mascara(inp) {
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, '').slice(0, 11), o = d;
      if (d.length > 2) o = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 7) o = '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
      inp.value = o;
    });
  }

  document.querySelectorAll('form.tm-form').forEach(function (f) {
    var q = function (n) { return f.querySelector('[name="' + n + '"]'); };
    var v = function (n) { return (q(n).value || '').trim(); };
    var tipo = function () { var c = f.querySelector('[name="tipo"]:checked'); return c ? c.value : (f.getAttribute('data-tipo') || ''); };
    mascara(q('telefone'));

    function marca(n, ok) {
      var el = q(n), campo = el.closest('.campo');
      campo.classList.toggle('bad', !ok);
      (n === 'tipo' ? campo.querySelector('fieldset') : el).setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    }
    var tem = function (n) { return !!q(n); };
    ['nome', 'telefone', 'email', 'cidade', 'idades'].filter(tem).forEach(function (n) {
      q(n).addEventListener('input', function () { if (q(n).closest('.bad')) marca(n, true); });
    });
    q('vidas').addEventListener('change', function () { marca('vidas', !!v('vidas')); });
    f.querySelectorAll('[name="tipo"]').forEach(function (r) { r.addEventListener('change', function () { marca('tipo', true); }); });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ok = marca('nome', v('nome').length >= 2) && ok;
      ok = marca('telefone', v('telefone').replace(/\D/g, '').length >= 10) && ok;
      if (tem('email')) ok = marca('email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) && ok;
      if (tem('tipo')) ok = marca('tipo', !!tipo()) && ok;
      ok = marca('vidas', !!v('vidas')) && ok;
      ok = marca('cidade', v('cidade').length >= 2) && ok;
      if (tem('idades')) ok = marca('idades', /\d/.test(v('idades'))) && ok;
      var lg = q('lgpd'), lgErr = f.querySelector('.err-lgpd');
      lgErr.hidden = lg.checked;
      if (!ok || !lg.checked) {
        var b = f.querySelector('.bad input, .bad select') || lg;
        b.focus();
        return;
      }

      var dados = {
        operadora: 'Trasmontano Saúde',
        campanha: f.getAttribute('data-campanha') || '',
        nome: v('nome'), telefone: v('telefone'), email: tem('email') ? v('email') : '', tipo: tipo(),
        vidas: v('vidas'), idades: tem('idades') ? v('idades') : '', cidade: v('cidade'),
        origem: location.href, utm: location.search, data: new Date().toISOString()
      };
      try { sessionStorage.setItem('lead', JSON.stringify(dados)); } catch (_) {}

      var btn = f.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = 'Enviando...';
      var go = function () { location.href = 'obrigado.html'; };
      if (S.formEndpoint) {
        fetch(S.formEndpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(dados)
        }).then(go, go);
      } else { go(); }
    });
  });

  /* ---- botões "Quero minha cotação": rolam até o formulário e põem o cursor no nome ---- */
  document.querySelectorAll('[data-ir-form]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var alvo = document.getElementById('cotacao');
      if (!alvo) return;
      e.preventDefault();
      var t = a.getAttribute('data-tipo');
      if (t) { var r = alvo.querySelector('[name="tipo"][value="' + t + '"]'); if (r) { r.checked = true; r.dispatchEvent(new Event('change')); } else { var fm = alvo.querySelector('form'); if (fm) fm.setAttribute('data-tipo', t); } }
      alvo.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' });
      var nome = alvo.querySelector('input');
      setTimeout(function () { nome.focus({ preventScroll: true }); }, 450);
    });
  });

  /* ---- WhatsApp flutuante no celular: aparece quando o formulário do topo ficou para trás ---- */
  var topoForm = document.getElementById('cotacao'), flutua = null;
  if (topoForm) {
    var passou = function () {
      var p = topoForm.getBoundingClientRect().bottom < 0;
      document.body.classList.toggle('passou', p);
      if (flutua) { flutua.tabIndex = p ? 0 : -1; flutua.setAttribute('aria-hidden', p ? 'false' : 'true'); }
    };
    window.addEventListener('scroll', passou, { passive: true });
    passou();
  }

  /* ---- surgir ao rolar ---- */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !calmo) {
    var obsRv = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); obsRv.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    rv.forEach(function (el) { obsRv.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }
})();

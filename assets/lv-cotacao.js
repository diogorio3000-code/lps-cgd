/* LP Leve Saúde: formulários de cotação, links de WhatsApp, barra fixa e animações.
   O envio segue o mesmo caminho de form.js: SITE.formEndpoint (se houver) e depois obrigado.html. */
(function () {
  var S = window.SITE || {};
  var MSG = 'Olá! Vim pelo site e quero uma cotação do plano Leve Saúde.';
  var waLink = function (msg) { return 'https://wa.me/' + (S.whatsapp || '') + '?text=' + encodeURIComponent(msg); };

  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = waLink(MSG); a.target = '_blank'; a.rel = 'noopener';
  });
  var tel = document.getElementById('rod-tel'), mail = document.getElementById('rod-mail'), ano = document.getElementById('ano');
  if (tel && S.telefone) tel.href = 'tel:' + S.telefone.replace(/\D/g, '');
  if (mail && S.email) mail.href = 'mailto:' + S.email;
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---- formulários ---- */
  function mascara(inp) {
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, '').slice(0, 11), o = d;
      if (d.length > 2) o = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 7) o = '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
      inp.value = o;
    });
  }

  document.querySelectorAll('form.ms-form').forEach(function (f) {
    var q = function (n) { return f.querySelector('[name="' + n + '"]'); };
    var v = function (n) { return q(n).value.trim(); };
    mascara(q('telefone'));

    function marca(n, ok) {
      q(n).closest('.campo').classList.toggle('bad', !ok);
      q(n).setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    }
    ['nome', 'telefone', 'cidade', 'idades'].forEach(function (n) {
      q(n).addEventListener('input', function () { if (q(n).closest('.bad')) marca(n, true); });
    });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ok = marca('nome', v('nome').length >= 2) && ok;
      ok = marca('telefone', v('telefone').replace(/\D/g, '').length >= 10) && ok;
      ok = marca('cidade', v('cidade').length >= 2) && ok;
      ok = marca('idades', /\d/.test(v('idades'))) && ok;
      var lg = q('lgpd'), lgErr = f.querySelector('.err-lgpd');
      lgErr.hidden = lg.checked;
      if (!ok || !lg.checked) {
        var b = f.querySelector('.bad input') || lg;
        b.focus();
        return;
      }

      var qtd = (v('idades').match(/\d+/g) || []).length;
      var dados = {
        operadora: 'Leve Saúde',
        nome: v('nome'), telefone: v('telefone'), vidas: qtd ? String(qtd) : '',
        idades: v('idades'), cidade: v('cidade'), origem: location.href,
        utm: location.search, data: new Date().toISOString()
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

  /* ---- botões "Fazer cotação": rolam até o formulário e põem o cursor no nome ---- */
  document.querySelectorAll('[data-ir-form]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var alvo = document.getElementById('cotacao');
      if (!alvo) return;
      e.preventDefault();
      alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      var nome = alvo.querySelector('input');
      setTimeout(function () { nome.focus({ preventScroll: true }); }, 450);
    });
  });

  /* ---- barra fixa quando nenhum formulário está na tela ---- */
  var barra = document.getElementById('barra');
  var forms = document.querySelectorAll('.cartao');
  if (barra && 'IntersectionObserver' in window) {
    var vis = new Map();
    var obsBarra = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { vis.set(en.target, en.isIntersecting); });
      var algum = false; vis.forEach(function (x) { if (x) algum = true; });
      var mostra = !algum && window.scrollY > 200;
      barra.classList.toggle('on', mostra);
      barra.setAttribute('aria-hidden', mostra ? 'false' : 'true');
      barra.querySelectorAll('a').forEach(function (a) { a.tabIndex = mostra ? 0 : -1; });
      document.body.classList.toggle('barra-on', mostra);
    }, { threshold: 0 });
    forms.forEach(function (c) { obsBarra.observe(c); });
  }

  /* ---- marca quando o formulário do topo já ficou para trás ---- */
  var topoForm = document.getElementById('cotacao');
  if (topoForm) {
    var passou = function () { document.body.classList.toggle('passou', topoForm.getBoundingClientRect().bottom < 0); };
    window.addEventListener('scroll', passou, { passive: true });
    passou();
  }

  /* ---- "Saiba mais" que abre a pergunta certa ---- */
  document.querySelectorAll('[data-abre]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var d = document.getElementById('faq-' + a.getAttribute('data-abre'));
      if (!d) return;
      e.preventDefault();
      d.open = true;
      d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      d.querySelector('summary').focus({ preventScroll: true });
    });
  });

  /* ---- surgir ao rolar ---- */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var obsRv = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); obsRv.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    rv.forEach(function (el) { obsRv.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }
})();

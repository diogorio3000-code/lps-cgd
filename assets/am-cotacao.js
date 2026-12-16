/* LP Amil: formulários de cotação, links de WhatsApp, barra fixa e animações.
   O envio segue o mesmo caminho de form.js: SITE.formEndpoint (se houver) e depois obrigado.html. */
(function () {
  var S = window.SITE || {};
  var MSG = 'Olá! Vim pelo site e quero uma cotação do plano Amil com a promoção de dezembro.';
  var waLink = function (msg) { return 'https://wa.me/' + (S.whatsapp || '') + '?text=' + encodeURIComponent(msg); };

  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = waLink(MSG); a.target = '_blank'; a.rel = 'noopener';
  });
  var tel = document.getElementById('rod-tel'), mail = document.getElementById('rod-mail'), ano = document.getElementById('ano');
  if (tel && S.telefone) tel.href = 'tel:+55' + S.telefone.replace(/\D/g, '');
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

  document.querySelectorAll('form.am-form').forEach(function (f) {
    var q = function (n) { return f.querySelector('[name="' + n + '"]'); };
    var v = function (n) { return q(n).value.trim(); };
    mascara(q('telefone'));

    /* Etapa 1: Pessoa física ou Empresa (PJ). Os campos só aparecem depois da escolha. */
    var tipo = '';
    var et2 = document.createElement('div'); et2.className = 'am-et2'; et2.hidden = true;
    while (f.firstChild) et2.appendChild(f.firstChild);
    var et1 = document.createElement('div'); et1.className = 'am-et1';
    et1.innerHTML = '<p class="am-et-tit" id="am-tipo-t">Para quem é o plano?</p>' +
      '<div class="am-tipos" role="group" aria-labelledby="am-tipo-t">' +
      '<button type="button" class="am-tipo" data-v="Pessoa física"><b>Pessoa física</b><span>Para você e sua família</span></button>' +
      '<button type="button" class="am-tipo" data-v="Empresa (PJ)"><b>Empresa (PJ)</b><span>CNPJ ou MEI</span></button>' +
      '</div>';
    var volta = document.createElement('p'); volta.className = 'am-escolha';
    volta.innerHTML = '<span></span> <button type="button" class="am-trocar">Trocar</button>';
    et2.insertBefore(volta, et2.firstChild);
    f.appendChild(et1); f.appendChild(et2);
    et1.querySelectorAll('.am-tipo').forEach(function (b) {
      b.addEventListener('click', function () {
        tipo = b.getAttribute('data-v');
        volta.querySelector('span').textContent = tipo;
        et1.hidden = true; et2.hidden = false;
        q('nome').focus();
      });
    });
    volta.querySelector('.am-trocar').addEventListener('click', function () {
      et2.hidden = true; et1.hidden = false; et1.querySelector('.am-tipo').focus();
    });

    function marca(n, ok) {
      q(n).closest('.campo').classList.toggle('bad', !ok);
      q(n).setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    }
    ['nome', 'telefone', 'cidade', 'idades'].forEach(function (n) {
      q(n).addEventListener('input', function () { if (q(n).closest('.bad')) marca(n, true); });
    });
    q('vidas').addEventListener('change', function () { marca('vidas', !!v('vidas')); });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ok = marca('nome', v('nome').length >= 2) && ok;
      ok = marca('telefone', v('telefone').replace(/\D/g, '').length >= 10) && ok;
      ok = marca('cidade', v('cidade').length >= 2) && ok;
      ok = marca('vidas', !!v('vidas')) && ok;
      ok = marca('idades', /\d/.test(v('idades'))) && ok;
      var lg = q('lgpd'), lgErr = f.querySelector('.err-lgpd');
      lgErr.hidden = lg.checked;
      if (!ok || !lg.checked) {
        var b = f.querySelector('.bad input, .bad select') || lg;
        b.focus();
        return;
      }

      var dados = {
        operadora: 'Amil', campanha: 'Dezembro 50% nas 2 primeiras mensalidades', tipo: tipo,
        nome: v('nome'), telefone: v('telefone'), vidas: v('vidas'),
        idades: v('idades'), cidade: v('cidade'), origem: location.href,
        utm: location.search, data: new Date().toISOString()
      };
      try { sessionStorage.setItem('lead', JSON.stringify(dados)); } catch (_) {}

      var btn = f.querySelector('button[type="submit"]');
      btn.disabled = true; btn.textContent = 'Enviando...';
      var go = function () { location.href = 'obrigado.html'; };
      enviarLead(dados, go);
    });
  });

  /* ---- botões "Fazer cotação": rolam até o formulário e põem o cursor no nome ---- */
  document.querySelectorAll('[data-ir-form]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var alvo = document.getElementById('cotacao');
      if (!alvo) return;
      e.preventDefault();
      alvo.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function () {
        var alvoFoco = alvo.querySelector('.am-et2:not([hidden]) input') || alvo.querySelector('.am-tipo');
        if (alvoFoco) alvoFoco.focus({ preventScroll: true });
      }, 450);
    });
  });

  /* ---- barra fixa quando nenhum formulário está na tela ---- */
  var barra = document.getElementById('barra');
  var forms = document.querySelectorAll('.hero-form .cartao, .final');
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

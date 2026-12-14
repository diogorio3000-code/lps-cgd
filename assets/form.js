(function () {
  var $ = function (id) { return document.getElementById(id); };
  var f = $('leadForm'), tel = $('telefone');
  if (!f) return;

  tel.addEventListener('input', function () {
    var d = tel.value.replace(/\D/g, '').slice(0, 11), o = d;
    if (d.length > 2) o = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 7) o = '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    tel.value = o;
  });

  // carteirinha ao vivo
  function liga(inputId, alvoId, vazio, fmt) {
    var inp = $(inputId), alvo = $(alvoId);
    if (!inp || !alvo) return;
    inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', function () {
      var v = inp.value.trim();
      alvo.textContent = v ? (fmt ? fmt(v) : v) : vazio;
      alvo.classList.toggle('vazio', !v);
      alvo.classList.remove('pulse'); void alvo.offsetWidth; alvo.classList.add('pulse');
    });
  }
  liga('nome', 'cNome', 'Seu nome aqui');
  liga('vidas', 'cVidas', '—');
  liga('cidade', 'cCidade', '—', function (v) { return v.split('/')[0]; });

  function check(id, ok) { $(id).closest('.field').classList.toggle('bad', !ok); return ok; }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (id) { return $(id).value.trim(); };
    var ok = true;
    ok = check('nome', v('nome').length >= 2) && ok;
    ok = check('telefone', v('telefone').replace(/\D/g, '').length >= 10) && ok;
    ok = check('vidas', !!v('vidas')) && ok;
    ok = check('idades', !!v('idades')) && ok;
    ok = check('cidade', !!v('cidade')) && ok;
    var lg = $('lgpd').checked;
    $('lgpdErr').style.display = lg ? 'none' : 'block';
    if (!ok || !lg) { var b = f.querySelector('.bad input, .bad select'); if (b) b.focus(); return; }

    var dados = {
      operadora: document.querySelector('.c-dados span').textContent,
      nome: v('nome'), telefone: v('telefone'), vidas: v('vidas'),
      idades: v('idades'), cidade: v('cidade'), origem: location.href,
      utm: location.search, data: new Date().toISOString()
    };
    try { sessionStorage.setItem('lead', JSON.stringify(dados)); } catch (_) {}

    var btn = $('enviar'); btn.disabled = true; btn.textContent = 'Enviando...';
    var go = function () { location.href = 'obrigado.html'; };
    if (window.SITE.formEndpoint) {
      fetch(window.SITE.formEndpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(dados)
      }).then(go, go);
    } else { go(); }
  });
})();

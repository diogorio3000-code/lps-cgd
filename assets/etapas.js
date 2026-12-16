/* Formulário em etapas das LPs (mesma estrutura do faleconoscosaude.com.br):
   1) região, cidade e bairro  2) pessoas, idades e CNPJ  3) plano atual  4) nome e WhatsApp.
   Cada <form data-etapas> mantém o visual da sua LP: campos .campo, botões .btn e as cores da página.
   Configuração no próprio <form>:
     data-operadora   nome da operadora no lead
     data-campanha    campanha (opcional)
     data-tipo        tipo fixo do lead (opcional, ex.: "Individual 44+")
     data-regioes     "RJ,GSP,BS" (uma só = região fixa, sem botões)
     data-ph-cidade   exemplo do campo cidade;  data-ph-tel  exemplo do WhatsApp
     data-cnpj="sim"  só CNPJ (não pergunta, mostra o campo CNPJ)
     data-pfpj        etapa inicial Pessoa física / Empresa (PJ)
     data-email       pede e-mail na última etapa
     data-vidas-min   menor número de pessoas (padrão 1)
     data-lgpd        caixa de autorização na última etapa
   O botão de envio e as notas abaixo dele são os que já estavam no formulário. */
(function () {
  var REG = { RJ: 'Rio de Janeiro', GSP: 'Grande São Paulo', BS: 'Litoral SP' };
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;
  // rola só na vertical, descontando o cabeçalho fixo (scrollIntoView também rolava a página para o lado)
  function rolaAte(alvo) {
    var topo = document.querySelector('.topo'), h = 0;
    if (topo && /fixed|sticky/.test(getComputedStyle(topo).position)) h = topo.getBoundingClientRect().bottom;
    window.scrollTo({ top: Math.max(0, alvo.getBoundingClientRect().top + scrollY - h - 12), left: 0, behavior: calmo ? 'auto' : 'smooth' });
  }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mascaraTel(inp) {
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, '').slice(0, 11), o = d;
      if (d.length > 2) o = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 7) o = '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
      inp.value = o;
    });
  }
  function mascaraCnpj(inp) {
    inp.addEventListener('input', function () {
      var d = inp.value.replace(/\D/g, '').slice(0, 14), o = d;
      if (d.length > 2) o = d.slice(0, 2) + '.' + d.slice(2);
      if (d.length > 5) o = o.slice(0, 6) + '.' + d.slice(5);
      if (d.length > 8) o = o.slice(0, 10) + '/' + d.slice(8);
      if (d.length > 12) o = o.slice(0, 15) + '-' + d.slice(12);
      inp.value = o;
    });
  }
  function campo(id, label, attrs, extra) {
    return '<div class="campo"><label for="' + id + '">' + label + (extra || '') + '</label><input id="' + id + '" ' + attrs + '></div>';
  }
  function opcoes(nome, lista, cols) {
    return '<div class="et-ops" role="group" style="--cols:' + (cols || lista.length) + '">' + lista.map(function (o) {
      return '<button type="button" class="et-op" data-g="' + nome + '" data-v="' + esc(o[0]) + '" aria-pressed="false">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  document.querySelectorAll('form[data-etapas]').forEach(function (f) {
    var n = ++uid, P = 'et' + n + '-';
    var ds = f.dataset;
    var regioes = (ds.regioes || 'RJ,GSP,BS').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var fixa = regioes.length === 1 ? regioes[0] : '';
    var cnpjFixo = ds.cnpj === 'sim';
    var pfpj = f.hasAttribute('data-pfpj');
    var vMin = parseInt(ds.vidasMin || '1', 10);

    // guarda o botão de envio e as notas que vinham depois dele
    var envio = f.querySelector('button[type="submit"]');
    var notas = [];
    if (envio) { var s = envio.nextElementSibling; while (s) { notas.push(s); s = s.nextElementSibling; } }
    var textoEnvio = envio ? envio.textContent.trim() : 'Obter meu preço';
    var classeEnvio = envio ? envio.className.replace(/\bbtn-full\b/, '').trim() : 'btn';
    var classeBtn = classeEnvio.split(/\s+/).filter(function (c) { return /^btn/.test(c); }).join(' ') || 'btn';
    while (f.firstChild) f.removeChild(f.firstChild);
    f.classList.add('et-form');
    f.setAttribute('novalidate', '');

    var etapas = [];
    if (pfpj) etapas.push('tipo');
    etapas.push('regiao', 'pessoas', 'plano', 'dados');
    var total = etapas.length;

    var html = '<div class="et-prog" aria-live="polite"><div class="et-meta"><span class="et-lbl">Etapa 1 de ' + total + '</span><span class="et-pct">' + Math.round(100 / total) + '%</span></div>' +
      '<div class="et-barra"><i></i></div></div>';

    if (pfpj) html += '<div class="et-step" data-e="tipo"><h3 class="et-tit">Para quem é o plano?</h3><p class="et-sub">Escolha uma opção para começar.</p>' +
      '<div class="et-ops et-ops-grande" role="group" style="--cols:2">' +
      '<button type="button" class="et-op" data-g="tipo" data-v="Pessoa física" aria-pressed="false"><b>Pessoa física</b><span>Para você e sua família</span></button>' +
      '<button type="button" class="et-op" data-g="tipo" data-v="Empresa (PJ)" aria-pressed="false"><b>Empresa (PJ)</b><span>CNPJ ou MEI</span></button></div>' +
      '<p class="et-erro" hidden>Escolha uma das opções.</p></div>';

    html += '<div class="et-step" data-e="regiao">' +
      (fixa ? '<h3 class="et-tit">Onde você mora?</h3><p class="et-sub">Informe sua cidade e seu bairro em ' + REG[fixa] + '.</p>'
            : '<h3 class="et-tit">Onde você deseja atendimento?</h3><p class="et-sub">Selecione a região e informe sua localização.</p>' +
              opcoes('regiao', regioes.map(function (r) { return [r, REG[r] || r]; }), regioes.length)) +
      '<div class="duas">' + campo(P + 'cidade', 'Cidade', 'name="cidade" autocomplete="address-level2" placeholder="' + esc(ds.phCidade || '') + '"') +
      campo(P + 'bairro', 'Bairro', 'name="bairro" autocomplete="address-level3"') + '</div>' +
      '<p class="et-erro" hidden>' + (fixa ? 'Informe cidade e bairro.' : 'Selecione a região e informe cidade e bairro.') + '</p></div>';

    var vOpts = '<option value="">Selecione</option>';
    for (var i = vMin; i <= 4; i++) vOpts += '<option value="' + i + '">' + i + (i === 1 ? ' pessoa' : ' pessoas') + '</option>';
    vOpts += '<option value="5+">5 ou mais</option>';
    html += '<div class="et-step" data-e="pessoas"><h3 class="et-tit">Quem vai entrar no plano?</h3><p class="et-sub">Informe a quantidade de pessoas e a idade de cada uma.</p>' +
      '<div class="duas"><div class="campo"><label for="' + P + 'vidas">Quantas pessoas?</label><select id="' + P + 'vidas" name="vidas">' + vOpts + '</select></div>' +
      '<div class="campo et-exato" hidden><label for="' + P + 'exato">Quantidade exata</label><input id="' + P + 'exato" type="number" inputmode="numeric" min="5" max="99"></div></div>' +
      '<div class="et-idades" hidden><p class="et-rot">Informe a idade de cada pessoa</p><div class="et-idades-grid"></div></div>' +
      (cnpjFixo || pfpj ? '' : '<div class="et-bloco"><p class="et-rot">Possui CNPJ?</p>' + opcoes('cnpj', [['Sim', 'Sim'], ['Não', 'Não']], 2) + '</div>') +
      '<div class="et-cnpj"' + (cnpjFixo ? '' : ' hidden') + '>' + campo(P + 'cnpj', 'CNPJ', 'name="cnpj" inputmode="numeric" placeholder="00.000.000/0000-00"', ' <small>(opcional)</small>') + '</div>' +
      '<p class="et-erro" hidden>Informe a quantidade de pessoas e todas as idades' + (cnpjFixo || pfpj ? '' : ', e se possui CNPJ') + '.</p></div>';

    html += '<div class="et-step" data-e="plano"><h3 class="et-tit">Você já possui plano de saúde?</h3><p class="et-sub">Se já possui, informe também sua operadora atual.</p>' +
      opcoes('plano', [['Sim', 'Sim, já tenho'], ['Não', 'Não tenho']], 2) +
      '<div class="et-operadora" hidden>' + campo(P + 'operadora', 'Operadora atual', 'name="operadoraAtual"') + '</div>' +
      '<p class="et-erro" hidden>Informe se você já possui plano.</p></div>';

    html += '<div class="et-step" data-e="dados"><h3 class="et-tit">Para finalizar</h3><p class="et-sub">Informe seus dados para receber sua cotação pelo WhatsApp.</p>' +
      campo(P + 'nome', 'Nome', 'name="nome" autocomplete="name"') +
      campo(P + 'tel', 'WhatsApp com DDD', 'name="telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="' + esc(ds.phTel || '(21) 98765-4321') + '"') +
      (f.hasAttribute('data-email') ? campo(P + 'email', 'E-mail', 'name="email" type="email" inputmode="email" autocomplete="email" placeholder="voce@email.com"') : '') +
      (f.hasAttribute('data-lgpd') ? '<label class="consent"><input type="checkbox" name="lgpd"><span>Aceito receber contato da CGD Corretora por WhatsApp ou telefone e concordo com a <a href="politica-de-privacidade.html" target="_blank">Política de Privacidade</a> (LGPD).</span></label>' : '') +
      '<p class="et-erro" hidden>Informe seu nome e WhatsApp' + (f.hasAttribute('data-email') ? ' e e-mail' : '') + (f.hasAttribute('data-lgpd') ? ', e marque a autorização' : '') + '.</p></div>';

    html += '<div class="et-acoes"><button type="button" class="et-voltar" hidden>← Voltar</button>' +
      '<button type="button" class="' + classeBtn + ' et-seguir">Continuar →</button>' +
      '<button type="submit" class="' + classeEnvio + ' et-enviar" hidden>' + esc(textoEnvio) + '</button></div>';
    f.innerHTML = html;
    notas.forEach(function (x) { f.appendChild(x); });

    var seguir = f.querySelector('.et-seguir'), enviar = f.querySelector('.et-enviar'), voltar = f.querySelector('.et-voltar');

    var q = function (s) { return f.querySelector(s); };
    var val = function (nm) { var e = q('[name="' + nm + '"]'); return e ? e.value.trim() : ''; };
    var esc_ = {}; // escolhas dos botões
    if (fixa) esc_.regiao = fixa;
    if (cnpjFixo) esc_.cnpj = 'Sim';
    mascaraTel(q('[name="telefone"]'));
    if (q('[name="cnpj"]')) mascaraCnpj(q('[name="cnpj"]'));

    // botões de escolha
    f.querySelectorAll('.et-op').forEach(function (b) {
      b.addEventListener('click', function () {
        var g = b.getAttribute('data-g');
        f.querySelectorAll('.et-op[data-g="' + g + '"]').forEach(function (o) { var on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        esc_[g] = b.getAttribute('data-v');
        if (g === 'cnpj') q('.et-cnpj').hidden = esc_.cnpj !== 'Sim';
        if (g === 'plano') q('.et-operadora').hidden = esc_.plano !== 'Sim';
        if (g === 'tipo') { q('.et-cnpj').hidden = esc_.tipo !== 'Empresa (PJ)'; setTimeout(function () { ir(atual + 1); }, 150); }
        var step = b.closest('.et-step'); step.querySelector('.et-erro').hidden = true;
      });
    });

    // pessoas e idades
    var selV = q('[name="vidas"]'), exato = q('.et-exato'), exatoIn = exato.querySelector('input');
    var idadesBox = q('.et-idades'), grid = q('.et-idades-grid');
    function qtd() { return selV.value === '5+' ? Math.min(99, parseInt(exatoIn.value, 10) || 0) : parseInt(selV.value, 10) || 0; }
    function montaIdades() {
      var k = qtd(), atuais = [].map.call(grid.querySelectorAll('input'), function (x) { return x.value; });
      grid.innerHTML = '';
      for (var j = 0; j < k; j++) {
        var id = P + 'idade' + j;
        var c = el('div', 'campo', '<label for="' + id + '">Pessoa ' + (j + 1) + '</label><input id="' + id + '" class="et-idade" inputmode="numeric" maxlength="3" placeholder="Idade">');
        var inp = c.querySelector('input'); inp.value = atuais[j] || '';
        inp.addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 3); });
        grid.appendChild(c);
      }
      idadesBox.hidden = k === 0;
    }
    selV.addEventListener('change', function () { exato.hidden = selV.value !== '5+'; if (selV.value === '5+' && !exatoIn.value) exatoIn.value = 5; montaIdades(); });
    exatoIn.addEventListener('input', montaIdades);

    var atual = 0, steps = f.querySelectorAll('.et-step'), lbl = q('.et-lbl'), pct = q('.et-pct'), barra = q('.et-barra i');
    function mostra(i, rolar) {
      atual = i;
      steps.forEach(function (s, k) { s.hidden = k !== i; s.classList.toggle('on', k === i); });
      var ult = i === total - 1, nome = etapas[i];
      voltar.hidden = i === 0;
      seguir.hidden = ult || nome === 'tipo';
      enviar.hidden = !ult;
      var p = Math.round((i + 1) / total * 100);
      lbl.textContent = 'Etapa ' + (i + 1) + ' de ' + total; pct.textContent = p + '%'; barra.style.width = p + '%';
      if (rolar) {
        var top = f.getBoundingClientRect().top;
        if (top < 70 || top > innerHeight * 0.6) rolaAte(f);
        var foco = steps[i].querySelector('.et-op, input:not([type=checkbox]), select');
        if (foco) setTimeout(function () { foco.focus({ preventScroll: true }); }, calmo ? 0 : 250);
      }
    }
    function valida(i) {
      var nome = etapas[i], ok = true;
      if (nome === 'tipo') ok = !!esc_.tipo;
      if (nome === 'regiao') ok = !!esc_.regiao && val('cidade').length >= 2 && val('bairro').length >= 2;
      if (nome === 'pessoas') {
        var ids = grid.querySelectorAll('input');
        ok = qtd() >= vMin && ids.length === qtd() && [].every.call(ids, function (x) { var a = parseInt(x.value, 10); return a >= 0 && a <= 120 && x.value !== ''; });
        if (!cnpjFixo && !pfpj) ok = ok && !!esc_.cnpj;
      }
      if (nome === 'plano') ok = !!esc_.plano;
      if (nome === 'dados') {
        ok = val('nome').length >= 2 && val('telefone').replace(/\D/g, '').length >= 10;
        if (q('[name="email"]')) ok = ok && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'));
        if (q('[name="lgpd"]')) ok = ok && q('[name="lgpd"]').checked;
      }
      steps[i].querySelector('.et-erro').hidden = ok;
      return ok;
    }
    function ir(i) { if (i > atual && !valida(atual)) return; mostra(i, true); }
    seguir.addEventListener('click', function () { ir(atual + 1); });
    voltar.addEventListener('click', function () { mostra(atual - 1, true); });
    f.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && atual < total - 1) { e.preventDefault(); ir(atual + 1); }
    });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valida(atual)) return;
      var idades = [].map.call(grid.querySelectorAll('input'), function (x) { return x.value; });
      var tipo = esc_.tipo || ds.tipo || (cnpjFixo ? 'Empresa ou MEI (CNPJ)' : (esc_.cnpj === 'Sim' ? 'Com CNPJ' : 'Sem CNPJ'));
      var regiao = REG[esc_.regiao] || esc_.regiao || '';
      var dados = {
        operadora: ds.operadora || '', campanha: ds.campanha || '',
        nome: val('nome'), telefone: val('telefone'), email: val('email'), tipo: tipo,
        vidas: String(qtd()), idades: idades.join(', '),
        cidade: val('cidade') + (val('bairro') ? ' - ' + val('bairro') : ''),
        regiao: regiao, bairro: val('bairro'),
        possuiCnpj: esc_.cnpj || (esc_.tipo === 'Empresa (PJ)' ? 'Sim' : esc_.tipo ? 'Não' : ''), cnpj: val('cnpj'),
        possuiPlano: esc_.plano || '', operadoraAtual: val('operadoraAtual'),
        origem: location.href, utm: location.search, data: new Date().toISOString()
      };
      dados.resumo = 'Região: ' + regiao + ' | Cidade: ' + dados.cidade + ' | Pessoas: ' + dados.vidas + ' | Idades: ' + dados.idades +
        ' | ' + tipo + (dados.cnpj ? ' ' + dados.cnpj : '') + ' | Plano atual: ' + (dados.possuiPlano === 'Sim' ? (dados.operadoraAtual || 'Sim') : 'Não');
      try { sessionStorage.setItem('lead', JSON.stringify(dados)); } catch (_) {}
      enviar.disabled = true; enviar.textContent = 'Enviando...';
      var go = function () { location.href = 'obrigado.html'; };
      if (window.enviarLead) window.enviarLead(dados, go); else go();
    });

    mostra(0, false);
  });

  // Botões "Quero minha cotação": rolam até o formulário e põem o foco na etapa aberta
  document.querySelectorAll('[data-ir-form]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var alvo = document.getElementById('cotacao');
      if (!alvo || !alvo.querySelector('form[data-etapas]')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      rolaAte(alvo);
      var foco = alvo.querySelector('.et-step.on .et-op, .et-step.on input:not([type=checkbox]), .et-step.on select');
      if (foco) setTimeout(function () { foco.focus({ preventScroll: true }); }, 450);
    }, true);
  });
})();

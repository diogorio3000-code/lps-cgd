/* Formulário das LPs com cara de simulador (mesmo passo a passo do faleconoscosaude.com.br):
   Etapa 1 · Seu perfil (idades e bairro) → "Montando sua simulação" → Etapa 2 · Receber valores (nome e celular).
   Cada <form data-etapas> mantém o visual da sua LP: campos .campo, botões .btn e a cor da página (--et-cor).
   Configuração no próprio <form>:
     data-operadora   nome da operadora (lead e resumo)
     data-campanha    campanha (opcional)
     data-tipo        tipo fixo do lead (opcional, ex.: "Individual 44+")
     data-regioes     "RJ,GSP,BS": regiões da LP, vão no lead
     data-ph-bairro   exemplo do bairro;  data-ph-tel  exemplo do celular
     data-cnpj="sim"  só CNPJ: pede o CNPJ (opcional) no perfil
     data-pfpj        antes do perfil, escolha Pessoa física / Empresa (PJ)
     data-email       pede e-mail junto com nome e celular
     data-vidas-min   começa com esse número de pessoas (padrão 1) */
(function () {
  var REG = { RJ: 'Rio de Janeiro', GSP: 'Grande São Paulo', BS: 'Litoral SP' };
  var UF = { RJ: 'RJ', GSP: 'SP', BS: 'SP' };
  // WhatsApp de cada região (os mesmos do faleconoscosaude.com.br)
  var FONES = { RJ: '552139270750', GSP: '551152360322', BS: '551320120350' };
  var calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;

  function regiaoPeloDDD(tel) {
    var ddd = Number(String(tel || '').replace(/\D/g, '').slice(0, 2));
    if (ddd === 13) return 'BS';
    if (ddd >= 11 && ddd <= 19) return 'GSP';
    return 'RJ';
  }

  // Lead no BrokOne: os mesmos endereços e campos do faleconoscosaude.com.br.
  // As LPs ficam em outro domínio, então o envio vai sem esperar resposta (no-cors, texto simples).
  var BROKONE = 'https://athflfspmujsenqeqexc.supabase.co/functions/v1/';
  function salvaBrokOne(d, reg, campanha) {
    var p = new URLSearchParams(location.search), g = function (k) { return p.get(k) || ''; };
    var lead = {
      campanha: campanha, operadora_desejada: d.operadora, nome: d.nome, whatsapp: d.telefone,
      estado: UF[reg], cidade: { RJ: 'Rio de Janeiro', GSP: 'São Paulo', BS: 'Litoral SP' }[reg], bairro: d.bairro,
      idades: d.idades.split(', ').join(' | '), quantidade_pessoas: d.vidas,
      possui_cnpj: d.cnpj ? 'Sim' : (/PJ|CNPJ/.test(d.tipo) ? 'Sim' : ''), cnpj: d.cnpj, profissao_formacao: '',
      possui_plano: '', operadora_atual: '', email: d.email,
      autoriza_mensagens: 'nao', autorizacao_texto: '', autorizacao_versao: '',
      origem: 'faleconoscosaude.com.br', utm_source: g('utm_source'), utm_medium: g('utm_medium'), utm_campaign: g('utm_campaign'),
      utm_content: g('utm_content'), utm_term: g('utm_term'), gclid: g('gclid'), gbraid: g('gbraid'), wbraid: g('wbraid'),
      fbclid: g('fbclid'), landing_page: location.href
    };
    var fn = d.operadora === 'Prevent Senior' ? 'prevent-lead-ingest' : (d.operadora === 'MedSênior' ? 'website-lead-ingest' : 'faleconosco-lead-ingest');
    try {
      fetch(BROKONE + fn, { method: 'POST', mode: 'no-cors', keepalive: true, cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(lead) });
    } catch (_) {}
  }

  // rola só na vertical, descontando o cabeçalho fixo
  function rolaAte(alvo) {
    var topo = document.querySelector('.topo'), h = 0;
    if (topo && /fixed|sticky/.test(getComputedStyle(topo).position)) h = topo.getBoundingClientRect().bottom;
    window.scrollTo({ top: Math.max(0, alvo.getBoundingClientRect().top + scrollY - h - 12), left: 0, behavior: calmo ? 'auto' : 'smooth' });
  }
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
  function juntaIdades(a) { return a.length === 1 ? a[0] + ' anos' : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] + ' anos'; }

  document.querySelectorAll('form[data-etapas]').forEach(function (f) {
    var P = 'et' + (++uid) + '-', ds = f.dataset;
    var regCodigos = (ds.regioes || 'RJ').split(',').map(function (s) { return s.trim(); }).filter(function (s) { return REG[s]; });
    if (!regCodigos.length) regCodigos = ['RJ'];
    var cnpjFixo = ds.cnpj === 'sim', pfpj = f.hasAttribute('data-pfpj'), comEmail = f.hasAttribute('data-email');
    var vMin = Math.max(1, parseInt(ds.vidasMin || '1', 10));
    var operadora = ds.operadora || '';

    // guarda o botão de envio (classes da LP) e as notas que vinham depois dele
    var envio = f.querySelector('button[type="submit"]'), notas = [];
    if (envio) { var s = envio.nextElementSibling; while (s) { notas.push(s); s = s.nextElementSibling; } }
    var classeEnvio = envio ? envio.className : 'btn btn-full';
    while (f.firstChild) f.removeChild(f.firstChild);
    f.classList.add('et-form');
    f.setAttribute('novalidate', '');

    var html = '<div class="et-prog" aria-live="polite"><div class="et-meta"><span class="et-lbl"></span><span class="et-pct"></span></div><div class="et-barra"><i></i></div></div>';

    if (pfpj) html += '<div class="et-step" data-e="tipo"><h3 class="et-tit">Para quem é o plano?</h3><p class="et-sub">Escolha uma opção para começar a simulação.</p>' +
      '<div class="et-ops et-ops-grande" role="group">' +
      '<button type="button" class="et-op" data-v="Pessoa física"><b>Pessoa física</b><span>Para você e sua família</span></button>' +
      '<button type="button" class="et-op" data-v="Empresa (PJ)"><b>Empresa (PJ)</b><span>CNPJ ou MEI</span></button></div></div>';

    html += '<div class="et-step" data-e="perfil"><h3 class="et-tit">Quem vai entrar no plano?</h3><p class="et-sub">Informe a idade de cada pessoa e o bairro onde mora.</p>' +
      '<p class="et-rot" id="' + P + 'idades-t">Idade de cada pessoa</p><div class="et-idades" role="group" aria-labelledby="' + P + 'idades-t"></div>' +
      '<button type="button" class="et-add">+ Adicionar pessoa</button>' +
      campo(P + 'bairro', 'Bairro onde você mora', 'name="bairro" autocomplete="address-level3" placeholder="Ex.: ' + esc(ds.phBairro || 'Barra da Tijuca') + '"') +
      '<div class="et-cnpj"' + (cnpjFixo ? '' : ' hidden') + '>' + campo(P + 'cnpj', 'CNPJ', 'name="cnpj" inputmode="numeric" placeholder="00.000.000/0000-00"', ' <small>(opcional)</small>') + '</div>' +
      '<p class="et-erro" hidden>Informe a idade de cada pessoa e o seu bairro.</p>' +
      '<div class="et-acoes"><button type="button" class="' + esc(classeEnvio) + ' et-simular">Simular agora →</button></div></div>';

    html += '<div class="et-step" data-e="montando"><div class="et-load" role="status" aria-live="polite"><div class="et-spin"></div><strong>Montando sua simulação…</strong><ul class="et-checks"></ul></div></div>';

    html += '<div class="et-step" data-e="contato"><p class="et-pronta">Simulação pronta para envio</p><h3 class="et-tit">Para onde enviamos os valores?</h3>' +
      '<p class="et-sub">Os preços da sua simulação chegam pelo WhatsApp, e um consultor fica à disposição para tirar dúvidas.</p>' +
      '<div class="et-resumo"><div><small>Sua simulação</small><span class="et-resumo-txt"></span></div><button type="button" class="et-alterar">Alterar</button></div>' +
      campo(P + 'nome', 'Nome', 'name="nome" autocomplete="name" placeholder="Seu nome"') +
      campo(P + 'tel', 'Celular', 'name="telefone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="' + esc(ds.phTel || '(21) 99999-9999') + '"') +
      (comEmail ? campo(P + 'email', 'E-mail', 'name="email" type="email" inputmode="email" autocomplete="email" placeholder="voce@email.com"') : '') +
      '<p class="et-erro" hidden>Informe seu nome e um celular com DDD' + (comEmail ? ', e um e-mail válido' : '') + '.</p>' +
      '<button type="submit" class="' + esc(classeEnvio) + ' et-enviar">Obter meu preço</button>' +
      '<p class="et-aviso">Seus dados são tratados pela CGD Corretora para preparar sua cotação e continuar o atendimento pelo WhatsApp, podendo ser compartilhados com operadoras para esse fim. <a href="politica-de-privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.</p></div>';

    f.innerHTML = html;
    notas.forEach(function (x) { if (!x.matches('.consent, .err-lgpd')) f.querySelector('[data-e="contato"]').appendChild(x); });
    f.querySelectorAll('[data-e="contato"] .lgpd').forEach(function (x) { x.remove(); }); // o aviso de dados já vai abaixo do botão

    var q = function (s) { return f.querySelector(s); };
    var val = function (nm) { var e = q('[name="' + nm + '"]'); return e ? e.value.trim() : ''; };
    var lbl = q('.et-lbl'), pct = q('.et-pct'), barra = q('.et-barra i');
    var passos = {}; f.querySelectorAll('.et-step').forEach(function (st) { passos[st.getAttribute('data-e')] = st; });
    var tipo = '', simulando = false, atual = null;
    var nEt = pfpj ? 3 : 2;
    mascaraTel(q('[name="telefone"]'));
    if (q('[name="cnpj"]')) mascaraCnpj(q('[name="cnpj"]'));

    function mostra(nome, p, texto, rolar) {
      atual = nome;
      Object.keys(passos).forEach(function (k) { passos[k].hidden = k !== nome; passos[k].classList.toggle('on', k === nome); });
      barra.style.width = p + '%'; pct.textContent = p + '%'; lbl.textContent = texto;
      if (rolar !== false && innerWidth <= 900) {
        var t = f.getBoundingClientRect().top;
        if (t < 60 || t > innerHeight * 0.5) rolaAte(f);
      }
    }
    var etPerfil = function () { return 'Etapa ' + (pfpj ? 2 : 1) + ' de ' + nEt + ' · Seu perfil'; };
    var pctPerfil = pfpj ? 67 : 50;

    // idades: uma linha por pessoa, com "+ Adicionar pessoa" e remover
    var lista = q('.et-idades');
    function renumera() {
      var linhas = lista.querySelectorAll('.et-idade');
      linhas.forEach(function (l, i) {
        var inp = l.querySelector('input'); inp.setAttribute('aria-label', 'Idade da pessoa ' + (i + 1));
        var rm = l.querySelector('.et-rm'); rm.hidden = linhas.length <= vMin; rm.setAttribute('aria-label', 'Remover pessoa ' + (i + 1));
      });
    }
    function addIdade(foco) {
      var l = document.createElement('div'); l.className = 'et-idade campo';
      l.innerHTML = '<input type="text" inputmode="numeric" maxlength="3" placeholder="Ex.: ' + (lista.children.length ? '58' : '62') + '"><button type="button" class="et-rm">×</button>';
      var inp = l.querySelector('input');
      inp.addEventListener('input', function () { inp.value = inp.value.replace(/\D/g, '').slice(0, 3); });
      l.querySelector('.et-rm').addEventListener('click', function () { l.remove(); renumera(); });
      lista.appendChild(l); renumera();
      if (foco) inp.focus();
    }
    for (var i = 0; i < vMin; i++) addIdade(false);
    q('.et-add').addEventListener('click', function () { addIdade(true); });
    var idades = function () { return [].map.call(lista.querySelectorAll('input'), function (x) { return x.value.trim(); }).filter(Boolean); };

    function validaPerfil() {
      var a = idades(), todas = lista.querySelectorAll('input').length;
      var ok = a.length >= vMin && a.length === todas && a.every(function (x) { return +x >= 0 && +x <= 120; }) && val('bairro').length >= 2;
      passos.perfil.querySelector('.et-erro').hidden = ok;
      return ok;
    }

    function simular() {
      if (simulando || !validaPerfil()) return;
      simulando = true;
      var a = idades(), n = a.length, pessoas = n === 1 ? '1 pessoa' : n + ' pessoas';
      q('.et-resumo-txt').textContent = [operadora, pessoas + ' (' + juntaIdades(a) + ')', val('bairro')].filter(Boolean).join(' · ');
      var checks = q('.et-checks'); checks.innerHTML = '';
      var itens = ['Perfil: ' + pessoas, 'Faixas etárias: ' + juntaIdades(a), 'Região: ' + val('bairro')].map(function (t) {
        var li = document.createElement('li'); li.textContent = t; checks.appendChild(li); return li;
      });
      mostra('montando', pfpj ? 83 : 75, 'Montando sua simulação');
      var tick = calmo ? 200 : 550;
      itens.forEach(function (li, k) { setTimeout(function () { li.classList.add('ok'); }, tick * (k + 1)); });
      setTimeout(function () {
        simulando = false;
        mostra('contato', 100, 'Etapa ' + nEt + ' de ' + nEt + ' · Receber valores');
        if (innerWidth > 900) q('[name="nome"]').focus();
      }, tick * (itens.length + 1));
    }
    q('.et-simular').addEventListener('click', simular);
    q('.et-alterar').addEventListener('click', function () { mostra(pfpj ? 'tipo' : 'perfil', pfpj ? 33 : pctPerfil, pfpj ? 'Etapa 1 de ' + nEt + ' · Para quem é' : etPerfil()); });
    f.querySelectorAll('.et-op').forEach(function (b) {
      b.addEventListener('click', function () {
        f.querySelectorAll('.et-op').forEach(function (o) { o.classList.toggle('on', o === b); });
        tipo = b.getAttribute('data-v');
        q('.et-cnpj').hidden = !(cnpjFixo || tipo === 'Empresa (PJ)');
        setTimeout(function () { mostra('perfil', pctPerfil, etPerfil()); }, 150);
      });
    });
    f.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && atual === 'perfil') { e.preventDefault(); simular(); }
    });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (atual !== 'contato') return;
      var ok = val('nome').length >= 2 && val('telefone').replace(/\D/g, '').length >= 10;
      if (comEmail) ok = ok && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email'));
      passos.contato.querySelector('.et-erro').hidden = ok;
      if (!ok) return;
      var a = idades();
      // Região: a da página, se for uma só; senão, pelo DDD do celular (igual ao faleconoscosaude).
      var reg = regCodigos.length === 1 ? regCodigos[0] : regiaoPeloDDD(val('telefone'));
      var regiao = REG[reg] || '';
      var t = tipo || ds.tipo || (cnpjFixo ? 'Empresa ou MEI (CNPJ)' : '');
      var campanha = ds.campanha || '';
      if (tipo) campanha += (campanha ? ' ' : '') + (tipo === 'Empresa (PJ)' ? 'PJ' : 'PF');
      var dados = {
        operadora: operadora, campanha: campanha,
        nome: val('nome'), telefone: val('telefone'), email: val('email'), tipo: t,
        vidas: String(a.length), idades: a.join(', '),
        cidade: val('bairro') + (regiao ? ' (' + regiao + ')' : ''),
        bairro: val('bairro'), regiao: regiao, cnpj: val('cnpj'),
        origem: location.href, utm: location.search, data: new Date().toISOString()
      };
      dados.resumo = q('.et-resumo-txt').textContent + (t ? ' · ' + t : '') + (dados.cnpj ? ' · CNPJ ' + dados.cnpj : '');
      try { sessionStorage.setItem('lead', JSON.stringify(dados)); } catch (_) {}

      // Mensagem do WhatsApp no padrão que já chega hoje
      var msg = 'Meu nome é ' + dados.nome + '. Quero saber mais do plano da ' + operadora + ' (' + UF[reg] + ').\n\n' +
        'Abaixo, os meus dados:\n' +
        '- Bairro: ' + dados.bairro + '\n' +
        '- Qt. de pessoas: ' + dados.vidas + '\n' +
        '- Idades: ' + a.join(', ') + '\n' +
        '- Telefones e Wpp: ' + dados.telefone.replace(/\D/g, '') +
        (dados.email ? '\n- E-mail: ' + dados.email : '') +
        (t ? '\n- Tipo: ' + t : '') + (dados.cnpj ? '\n- CNPJ: ' + dados.cnpj : '') +
        (campanha ? '\n- Campanha: ' + campanha : '');
      var wa = 'https://wa.me/' + FONES[reg] + '?text=' + encodeURIComponent(msg);

      var btn = q('.et-enviar'); btn.disabled = true; btn.textContent = 'Salvando seus dados...';
      salvaBrokOne(dados, reg, campanha);
      if (window.fbq) {
        try {
          fbq('track', 'Lead', {}, { eventID: 'lead-' + dados.data });
          fbq('trackCustom', 'CadastroConcluido', {}, { eventID: 'lead-' + dados.data + '_cc' });
          sessionStorage.setItem('leadPixel', dados.data);
        } catch (_) {}
      }
      var foi = false, abre = function () {
        if (foi) return; foi = true;
        btn.textContent = 'Abrindo WhatsApp...';
        setTimeout(function () { location.href = wa; }, 500);
      };
      if (window.enviarLead) window.enviarLead(dados, abre); else abre();
    });

    if (pfpj) mostra('tipo', 33, 'Etapa 1 de ' + nEt + ' · Para quem é', false);
    else mostra('perfil', pctPerfil, etPerfil(), false);
  });

  // Botões "Quero minha cotação": rolam até o formulário e põem o foco na etapa aberta
  document.querySelectorAll('[data-ir-form]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var alvo = document.getElementById('cotacao');
      if (!alvo || !alvo.querySelector('form[data-etapas]')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      rolaAte(alvo);
      var foco = alvo.querySelector('.et-step.on .et-op, .et-step.on input');
      if (foco) setTimeout(function () { foco.focus({ preventScroll: true }); }, 450);
    }, true);
  });
})();

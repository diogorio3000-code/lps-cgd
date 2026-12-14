/* ============ DADOS DA CGD CORRETORA — PREENCHA AQUI (vale para todas as LPs) ============ */
window.SITE = {
  marca: "CGD Corretora",
  razaoSocial: "CGD Corretora de Seguros Ltda.",
  cnpj: "01.654.471/0001-85",
  susep: "202031791",
  endereco: "Av. Ayrton Senna, 2500, Loja SS109 — Barra da Tijuca — Rio de Janeiro/RJ — CEP 22775-003",
  telefone: "(21) 2240-7503",
  telefoneSP: "(11) 5236-0322",
  telefoneSantos: "(13) 2012-0350",   // Baixada Santista
  whatsapp: "5521993780279",            // WhatsApp de Planos de Saúde. Só números: 55 + DDD + número
  whatsappSeguros: "5521999202882",     // WhatsApp de Seguros e Consórcio (não usado nas LPs de saúde)
  email: "saude@cgdcorretora.com.br",
  instagram: "@cgdcorretora",
  desde: "1997",
  horario: "Segunda a sexta, das 8h30 às 17h30",
  // Para onde o lead vai (Formspree, Make, Zapier, Apps Script, CRM...). Vazio = só WhatsApp.
  formEndpoint: "https://script.google.com/macros/s/AKfycbzQ2LO3SwlZoM1gmCDuXLtEIOjPbnaKtMdOjo3JVbumTaJp_O9fb3W_MaoX3qtV2lwm/exec",  // Planilha "Leads LPs CGD"
  // ID do Pixel do Meta (Gerenciador de Eventos > Fontes de dados). Só números. Vazio = pixel desligado.
  // Vale para as 7 LPs: PageView em todas as páginas e Lead para quem envia o formulário.
  metaPixel: "2516226575430713"   // Pixel Fale Com Seu Plano (CGD)
};
/* ========================================================================================== */

(function () {
  var S = window.SITE;
  var me = document.currentScript.getAttribute('src');
  var A = me.replace(/site\.js.*$/, '');               // caminho até /assets/
  var ano = new Date().getFullYear();

  var header =
    '<div class="wrap"><a class="logo" href="index.html">' +
    '<img class="marca" src="' + A + 'marca.svg" alt=""><img class="texto" src="' + A + 'logo-texto.png" alt="CGD Corretora — Seguros e Saúde"></a>' +
    '<nav><a href="index.html#como-funciona">Como funciona</a><a href="index.html#quem-somos">Quem somos</a>' +
    '<a href="index.html#duvidas">Dúvidas</a></nav></div>';

  var footer =
    '<div class="wrap"><div class="cols">' +
      '<div><h4>' + S.marca + '</h4>' +
        '<p>Corretora de seguros e planos de saúde. Não somos operadora de plano de saúde: ' +
        'intermediamos a contratação junto às operadoras registradas na ANS.</p></div>' +
      '<div><h4>Institucional</h4>' +
        '<a href="index.html#quem-somos">Quem somos</a><a href="index.html#duvidas">Dúvidas</a>' +
        '<a href="politica-de-privacidade.html">Política de Privacidade</a></div>' +
      '<div><h4>Atendimento</h4>' +
        '<a href="tel:' + S.telefone.replace(/\D/g, '') + '">' + S.telefone + '</a>' +
        '<a href="mailto:' + S.email + '">' + S.email + '</a>' +
        '<span>' + S.horario + '</span></div>' +
    '</div><div class="legal">© ' + ano + ' ' + S.razaoSocial + ' — CNPJ ' + S.cnpj +
    ' — Registro SUSEP ' + S.susep + ' — ' + S.endereco + '<br>' +
    'Site de corretora independente. Marcas de operadoras pertencem aos seus titulares. ' +
    'Valores, coberturas, carências e rede credenciada variam conforme a operadora, o plano, a idade e a região, ' +
    'e estão sujeitos à análise e às regras da operadora e da ANS.</div></div>';

  var h = document.querySelector('header.top'); if (h && !h.hasAttribute('data-proprio')) h.innerHTML = header;
  var f = document.querySelector('footer'); if (f && !f.hasAttribute('data-proprio')) f.innerHTML = footer;

  document.querySelectorAll('[data-s]').forEach(function (el) {
    var k = el.getAttribute('data-s'); if (S[k] !== undefined) el.textContent = S[k];
  });

  /* ---------- Envio do lead para SITE.formEndpoint ---------- */
  // Planilha Google (Apps Script) recebe texto simples sem CORS; outros destinos recebem JSON.
  // Se o destino demorar mais de 4 segundos, segue para a página de obrigado mesmo assim.
  window.enviarLead = function (dados, depois) {
    var url = S.formEndpoint, feito = false;
    var fim = function () { if (!feito) { feito = true; depois(); } };
    if (!url) return fim();
    setTimeout(fim, 4000);
    var gs = /script\.google(usercontent)?\.com/.test(url);
    fetch(url, gs
      ? { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(dados) }
      : { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(dados) }
    ).then(fim, fim);
  };

  /* ---------- Pixel do Meta ---------- */
  // Não roda na página de revisão (hub). Nenhum dado do formulário é enviado ao Meta.
  var pixel = String(S.metaPixel || '').replace(/\D/g, '');
  if (pixel && !document.querySelector('.hub')) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', pixel);
    fbq('track', 'PageView');

    // Lead: só na página de obrigado, só se o formulário foi enviado nesta sessão,
    // e uma vez por envio (recarregar a página não conta de novo).
    if (/obrigado\.html$/.test(location.pathname)) {
      var lead = {}, ja = '';
      try { lead = JSON.parse(sessionStorage.getItem('lead') || '{}'); ja = sessionStorage.getItem('leadPixel') || ''; } catch (_) {}
      if (lead.data && ja !== lead.data) {
        fbq('track', 'Lead', {}, { eventID: 'lead-' + lead.data });
        try { sessionStorage.setItem('leadPixel', lead.data); } catch (_) {}
      }
    }
  }
})();

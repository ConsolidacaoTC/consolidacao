/* ==========================================================
   Ficha do visitante — primeira visita
   Agenda de cultos da Lagoinha Três Corações:
     DOM 09h   -> Família Manhã
     DOM 18h30 -> Família Noite
     QUA 19h30 -> Culto Fé
     SEX 19h30 -> Culto Temático
     SÁB 19h30 -> Legacy
     TER       -> Lagoinha Gerações
   O culto é deduzido do momento do envio; o visitante não escolhe.
   ========================================================== */

var API = 'https://script.google.com/macros/s/AKfycbwwD9rsVYTLNQBD9KdJTDbooKCROIVOpkkBNONGhMoYr8HTUNe2NddvTHUkIKSFN28-/exec';

var app = document.getElementById('app');
var seq = 0;
var VISITANTE = '';   /* nome de quem acabou de preencher, usado nos links */

/* ---------- conversa com o motor ---------- */
/* A resposta do motor vem embrulhada numa chamada de função:  cb({...});
   É preciso tirar esse embrulho antes de ler o JSON, senão a leitura falha. */
function desembrulhar(t) {
  t = String(t).trim();

  if (t.charAt(0) === '{' || t.charAt(0) === '[') return JSON.parse(t);

  var i = t.indexOf('(');
  var j = t.lastIndexOf(')');
  if (i >= 0 && j > i) {
    var dentro = t.substring(i + 1, j).trim();
    if (dentro.charAt(0) === '{' || dentro.charAt(0) === '[') return JSON.parse(dentro);
  }

  throw new Error('resposta inesperada');
}

function chamar(acao, dados) {
  var qs = 'api=' + encodeURIComponent(acao);
  if (dados) {
    Object.keys(dados).forEach(function (k) {
      qs += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(dados[k] == null ? '' : dados[k]);
    });
  }
  qs += '&t=' + Date.now();

  var respondeu = false;   /* o servidor chegou a responder? */

  return fetch(API + '?' + qs, { method: 'GET', cache: 'no-store' })
    .then(function (r) { respondeu = true; return r.text(); })
    .then(function (t) {
      var o = desembrulhar(t);
      if (o && o.erro) throw new Error(o.erro);
      return o;
    })
    .catch(function (e) {
      /* Se o servidor respondeu, a gravação pode ter acontecido.
         Repetir por outro caminho duplicaria a ficha — então não repetir. */
      if (respondeu) throw e;

      return chamarJsonp(acao, dados).catch(function () {
        throw new Error('Sem conexão. Verifique a internet e tente de novo.');
      });
    });
}

function chamarJsonp(acao, dados) {
  return new Promise(function (resolve, reject) {
    var nomeCb = 'cb' + (++seq);
    var s = document.createElement('script');
    var limite = setTimeout(function () { limpar(); reject(new Error('demorou')); }, 20000);

    function limpar() {
      clearTimeout(limite);
      try { delete window[nomeCb]; } catch (x) { window[nomeCb] = undefined; }
      if (s.parentNode) s.parentNode.removeChild(s);
    }

    window[nomeCb] = function (r) { limpar(); r && r.erro ? reject(new Error(r.erro)) : resolve(r); };

    var qs = 'api=' + encodeURIComponent(acao) + '&callback=' + nomeCb;
    if (dados) Object.keys(dados).forEach(function (k) {
      qs += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(dados[k] == null ? '' : dados[k]);
    });

    s.src = API + '?' + qs;
    s.onerror = function () { limpar(); reject(new Error('sem conexao')); };
    document.body.appendChild(s);
  });
}

function esc(t) {
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function dois(n) { return String(n).padStart(2, '0'); }

function hojeISO(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
}

/* ---------- deduz o culto pelo dia e horário ---------- */
function deduzirCulto(d) {
  d = d || new Date();
  var dia = d.getDay();      /* 0=dom 1=seg 2=ter 3=qua 4=qui 5=sex 6=sab */
  var h = d.getHours() + d.getMinutes() / 60;

  if (dia === 0) {
    return h < 13
      ? { culto: 'Família Manhã', nota: '' }
      : { culto: 'Família Noite', nota: '' };
  }
  if (dia === 3) return { culto: 'Culto Fé', nota: '' };
  if (dia === 6) return { culto: 'Legacy', nota: '' };
  if (dia === 5) return { culto: 'Outro', nota: 'Culto original: Culto Temático (sex)' };
  if (dia === 2) return { culto: 'Outro', nota: 'Culto original: Lagoinha Gerações (ter)' };

  return { culto: 'Outro', nota: '' };
}

/* ---------- a ficha ---------- */
function telaFicha() {
  var h = '';

  h += '<div class="ficha-visita">';

  h += '<div class="boas-vindas">';
  h += '<div class="rotulo">Primeira visita</div>';
  h += '<h1>Que alegria ter você aqui!</h1>';
  h += '<p>Que bom receber você! Ficamos felizes por fazer parte desse momento. ' +
       'Preencha seus dados e fique à vontade.</p>';
  h += '</div>';

  h += '<div id="msg"></div>';

  h += '<label for="nome">Seu nome</label>' +
       '<input id="nome" placeholder="Nome e sobrenome" autocomplete="name" autofocus>';

  h += '<label for="telefone">Seu WhatsApp</label>' +
       '<input id="telefone" type="tel" inputmode="numeric" placeholder="(35) 99999-0000" autocomplete="tel">';

  h += '<div class="grupo-pedidos">';
  h += '<div class="grupo-titulo">O que você deseja hoje?</div>';
  h += '<div class="grupo-dica">Pode marcar mais de uma opção.</div>';

  h += '<label class="pedido" data-pedido="conhecer">' +
       '<input type="checkbox" id="p-conhecer">' +
       '<span class="pedido-texto"><b>Quero conhecer mais a Jesus</b>' +
       '<small>Alguém pode conversar com você sobre isso</small></span></label>';

  h += '<label class="pedido" data-pedido="orar">' +
       '<input type="checkbox" id="p-orar">' +
       '<span class="pedido-texto"><b>Desejo que orem por mim</b>' +
       '<small>Se desejar, conte o motivo na mensagem abaixo</small></span></label>';

  h += '<label class="pedido" data-pedido="membro">' +
       '<input type="checkbox" id="p-membro">' +
       '<span class="pedido-texto"><b>Quero ser membro da igreja</b>' +
       '<small>Igreja Batista da Lagoinha em Três Corações</small></span></label>';

  h += '</div>';

  h += '<label for="observacao">Deixe uma mensagem para a gente <span class="opc">(opcional)</span></label>' +
       '<textarea id="observacao" placeholder="Um pedido de oração, uma dúvida, como nos conheceu… fique à vontade."></textarea>';

  h += '<button class="btn btn-laranja btn-enviar" id="enviar">Enviar</button>';
  h += '<div class="rodape-form">Fique tranquilo: seus dados ficam só com a nossa equipe.</div>';

  h += '</div>';

  app.innerHTML = h;

  document.querySelectorAll('.pedido').forEach(function (el) {
    var cb = el.querySelector('input');
    cb.addEventListener('change', function () {
      el.classList.toggle('marcado', cb.checked);
    });
  });

  document.getElementById('enviar').onclick = enviar;
}

function enviar() {
  var b = document.getElementById('enviar');
  var nome = document.getElementById('nome').value.trim();
  var telefone = document.getElementById('telefone').value.trim();

  var pedidos = [];
  if (document.getElementById('p-conhecer').checked) pedidos.push('Quero conhecer mais a Jesus');
  if (document.getElementById('p-orar').checked) pedidos.push('Desejo que orem por mim');
  if (document.getElementById('p-membro').checked) pedidos.push('Quero ser membro da Igreja');

  if (!nome) return aviso('Falta o seu nome.', true);
  if (!telefone) return aviso('Falta o seu WhatsApp.', true);
  if (!telCompleto(telefone)) return aviso('Confira o seu WhatsApp: coloque o DDD e o número completo.', true);
  if (!pedidos.length) return aviso('Marque pelo menos uma opção.', true);

  var agora = new Date();

  /* quem preenche esta ficha veio pelo link do QR — fica marcado como tal */
  var querConhecer = document.getElementById('p-conhecer').checked;
  var querMembro   = document.getElementById('p-membro').checked;
  var querOracao   = document.getElementById('p-orar').checked;

  /* Grava o que a pessoa PEDIU. Decisão (Aceitou Jesus) e Reconciliação
   * só a equipe registra, no painel, depois de conversar com ela.
   * Se marcou mais de uma opção, todas ficam escritas na observação. */
  var oQue = 'Só visitou';
  if (querConhecer)      oQue = 'Quer conhecer mais a Jesus';
  else if (querMembro)   oQue = 'Quer ser membro';
  else if (querOracao)   oQue = 'Só pediu oração';

  var ded = deduzirCulto(agora);

  var obs = 'Pediu: ' + pedidos.join(' · ');
  var extra = document.getElementById('observacao').value.trim();
  if (extra) obs += ' — ' + extra;
  if (ded.nota) obs += ' — ' + ded.nota;

  b.disabled = true;
  b.textContent = 'Enviando…';

  chamar('chegada', {
    nome: nome,
    telefone: telefone,
    culto: ded.culto,
    dataCulto: hojeISO(agora),
    oQue: oQue,
    observacao: obs,
    comoChegou: 'Formulário do visitante',
    quem: ''
  }).then(function () {
    telaObrigado(nome);
  }).catch(function (e) {
    aviso(e.message, true);
    b.disabled = false;
    b.textContent = 'Enviar';
  });
}

/* ---------- ícones (SVG em linha, sem arquivos externos) ---------- */
var ICONES = {
  agenda:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3" y="5" width="18" height="16" rx="3"/>' +
    '<path d="M3 10h18M8 3v4M16 3v4"/>' +
    '<circle cx="8.5" cy="14.5" r="1.2" fill="#1D1D1B" stroke="none"/>' +
    '<circle cx="12" cy="14.5" r="1.2" fill="#1D1D1B" stroke="none"/>' +
    '<circle cx="8.5" cy="18" r="1.2" fill="#1D1D1B" stroke="none"/>' +
    '</svg>',

  gcs:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3 10.5 12 3l9 7.5"/>' +
    '<path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/>' +
    '<path d="M10 21v-6h4v6"/>' +
    '</svg>',

  redes:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/>' +
    '<circle cx="18" cy="19" r="2.6"/>' +
    '<path d="M8.3 10.7 15.7 6.3M8.3 13.3l7.4 4.4"/>' +
    '</svg>',

  instagram:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3" y="3" width="18" height="18" rx="5.2"/>' +
    '<circle cx="12" cy="12" r="4"/>' +
    '<circle cx="17.2" cy="6.8" r="1.15" fill="#1D1D1B" stroke="none"/>' +
    '</svg>',

  youtube:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.9" ' +
    'stroke-linejoin="round">' +
    '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/>' +
    '<path d="M10.3 9.4v5.2l4.5-2.6z" fill="#1D1D1B" stroke="none"/>' +
    '</svg>',

  facebook:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="3" y="3" width="18" height="18" rx="5.2"/>' +
    '<path d="M15.4 8.2h-1.6c-1.2 0-2 .8-2 2v1.5h-2v2.3h2V21"/>' +
    '<path d="M9.8 11.7h4"/>' +
    '</svg>',

  whatsapp:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M20.5 11.7a8.4 8.4 0 0 1-12.6 7.4L3.5 20.5l1.4-4.3a8.4 8.4 0 1 1 15.6-4.5z"/>' +
    '<path d="M8.9 8.6c.3-.6 1.1-.6 1.4-.1l.7 1.2c.2.3.1.7-.1.9l-.4.4c.5 1 1.3 1.7 2.3 2.2l.4-.4c.2-.2.6-.3.9-.1l1.2.7c.5.3.5 1.1-.1 1.4-1.5.8-3.4-.1-4.9-1.6-1.5-1.5-2.4-3.4-1.6-4.9z" ' +
    'fill="#1D1D1B" stroke="none"/>' +
    '</svg>',

  pastores:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4.5 4.5h4l2 5-2.4 1.6a13 13 0 0 0 4.8 4.8l1.6-2.4 5 2v4a1.5 1.5 0 0 1-1.7 1.5C11 20.4 3.6 13 3 5.9A1.5 1.5 0 0 1 4.5 4.5z"/>' +
    '</svg>',

  site:
    '<svg viewBox="0 0 24 24" fill="none" stroke="#1D1D1B" stroke-width="1.8" ' +
    'stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="12" cy="12" r="9"/>' +
    '<path d="M3 12h18"/>' +
    '<path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"/>' +
    '</svg>'
};

function cartao(alvo, titulo, sub) {
  return '<button class="cartao" data-alvo="' + alvo + '">' +
           '<span class="cartao-icone">' + ICONES[alvo] + '</span>' +
           '<span class="cartao-txt"><b>' + titulo + '</b><small>' + sub + '</small></span>' +
           '<span class="cartao-seta">›</span>' +
         '</button>';
}

/* ---------- depois de enviar: as quatro opções ---------- */
function telaObrigado(nome) {
  var primeiro = String(nome).trim().split(/\s+/)[0];
  VISITANTE = primeiro;

  var h = '';

  h += '<div class="ficha-visita obrigado">' +
         '<div class="check">✓</div>' +
         '<h1>Recebemos, ' + esc(primeiro) + '!</h1>' +
         '<p>Ficamos muito felizes em receber você em nossa igreja. Esperamos que tenha ' +
         'vivido um momento especial na presença de Deus e se sentido acolhido entre nós.</p>' +
         '<p class="serio">Sua presença foi muito especial. Que Deus abençoe sua vida!</p>' +
       '</div>';

  h += '<div class="opcoes">';
  h += '<div class="opcoes-titulo">Quer conhecer mais?</div>';

  h += cartao('redes', 'Redes sociais', 'Instagram, Facebook, site e mais');
  h += cartao('agenda', 'Agenda semanal', 'Os cultos da semana e os horários');
  h += cartao('gcs', 'GCs', 'Os grupos que se encontram nas casas');
  h += cartao('pastores', 'Contato dos pastores', 'Fale direto com os pastores da nossa igreja');

  h += '<div id="painel"></div>';
  h += '</div>';

  app.innerHTML = h;

  document.querySelectorAll('.cartao').forEach(function (el) {
    el.onclick = function () { abrir(el.dataset.alvo, el); };
  });

  window.scrollTo(0, 0);
}

function abrir(alvo, el) {
  var painel = document.getElementById('painel');
  var jaAberto = el.classList.contains('ativo');

  document.querySelectorAll('.cartao').forEach(function (c) { c.classList.remove('ativo'); });

  if (jaAberto) {
    painel.innerHTML = '';
    return;
  }

  el.classList.add('ativo');

  if (alvo === 'agenda') painel.innerHTML = conteudoAgenda();
  if (alvo === 'gcs') painel.innerHTML = conteudoGCs();
  if (alvo === 'redes') painel.innerHTML = conteudoRedes();
  if (alvo === 'pastores') painel.innerHTML = conteudoPastores();

  painel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function conteudoAgenda() {
  var linhas = [
    ['Segunda', 'Reunião de Oração', '19h30'],
    ['Terça', 'Lagoinha Gerações', '—'],
    ['Quarta', 'Culto Fé', '19h30'],
    ['Quinta', 'GC nas Casas', '19h30'],
    ['Sexta', 'Culto Temático', '19h30'],
    ['Sábado', 'Culto Legacy Jovens', '19h30'],
    ['Domingo', 'EBD', '08h'],
    ['Domingo', 'Culto da Família', '9h e 18h30']
  ];

  var h = '<div class="bloco"><div class="bloco-titulo">Agenda da semana</div><ul class="lista-agenda">';
  linhas.forEach(function (l) {
    h += '<li><span class="dia">' + l[0] + '</span>' +
         '<span class="oque">' + l[1] + '</span>' +
         '<span class="hora">' + l[2] + '</span></li>';
  });
  h += '</ul>';
  h += '<div class="bloco-nota">Todos os cultos acontecem na igreja, em Três Corações.</div>';
  h += '</div>';
  return h;
}

function conteudoGCs() {
  var gcs = {
    'Terça-feira': [
      ['Shine Jd. Europa', 'R. Escócia, 31 — Jardim Europa', '15h', 'exclusivo p/ mulheres'],
      ['Casais', 'R. Edgar C. Albuquerque, 94 — Chác. das Rosas', '20h', 'a cada 15 dias']
    ],
    'Quinta-feira': [
      ['Novo Horizonte', 'R. Manoel Borba Gato, 131 — Pero 2', '19h30', ''],
      ['Morada do Sol', 'R. Romano, 447 — São Conrado', '19h30', ''],
      ['Planalto', 'Av. Orlando Rezende Andrade, 960 — Vila Melo', '19h30', ''],
      ['Vista Alegre', 'R. Pedro Domingos Novais, 88 — Vista Alegre', '19h30', ''],
      ['Alterosa', 'R. Subipuranas, 221 — Alterosa', '19h30', ''],
      ['Hero', 'R. Domingos J. H. Velho, 360 — Bandeirantes', '19h30', 'exclusivo p/ homens'],
      ['Santa Tereza', 'R. Dr. José da Fonseca, 48 — Santa Tereza', '19h30', ''],
      ['Jardim Paraíso', 'R. Antônio Damas, 135 — Jardim Paraíso', '19h30', ''],
      ['Pq. São José', 'Av. Nhã Chica, 447 — Pq. São José', '19h30', ''],
      ['Santo Afonso', 'Av. Valter Borges, 450 — Santo Afonso', '19h30', ''],
      ['Shine Santana', 'R. Tapuias, 59 — Santana', '19h30', 'exclusivo p/ mulheres'],
      ['ESA', 'Av. Sete Setembro, 628 — Centro', '19h30', 'exclusivo p/ militares']
    ],
    'Sábado': [
      ['Rocket na Igreja', 'Av. Rei Pelé, 372', '17h30', '']
    ]
  };

  var h = '<div class="bloco"><div class="bloco-titulo">Onde os GCs se encontram</div>';

  Object.keys(gcs).forEach(function (dia) {
    h += '<div class="dia-grupo">' + dia + '</div>';
    gcs[dia].forEach(function (g) {
      h += '<div class="gc">' +
             '<div class="gc-topo"><b>' + g[0] + '</b><span class="gc-hora">' + g[2] + '</span></div>' +
             '<div class="gc-end">' + g[1] + '</div>' +
             (g[3] ? '<div class="gc-tag">' + g[3] + '</div>' : '') +
           '</div>';
    });
  });

  h += '<div class="bloco-nota">Qualquer pessoa pode chegar. Se ficar em dúvida, fale com a gente.</div>';
  h += '</div>';
  return h;
}

function conteudoRedes() {
  var redes = [
    ['instagram', 'Instagram', '@lagoinhatrescoracoes', 'https://www.instagram.com/lagoinhatrescoracoes/'],
    ['facebook', 'Facebook', 'facebook.com/lagoinhatrescoracoes', 'https://www.facebook.com/lagoinhatrescoracoes'],
    ['youtube', 'YouTube', 'Lagoinha Três Corações', 'https://www.youtube.com/@lagoinhatrescoracoes'],
    ['site', 'Site da igreja', 'lagoinhatrescoracoes.com.br', 'https://lagoinhatrescoracoes.com.br'],
    ['whatsapp', 'WhatsApp', '(35) 99839-5228', 'https://wa.me/5535998395228']
  ];

  var h = '<div class="bloco"><div class="bloco-titulo">Nos acompanhe</div>';
  redes.forEach(function (r) {
    h += '<a class="rede" href="' + r[3] + '" target="_blank" rel="noopener">' +
           '<span class="rede-icone">' + ICONES[r[0]] + '</span>' +
           '<span class="rede-txt"><b>' + r[1] + '</b><small>' + r[2] + '</small></span>' +
           '<span class="cartao-seta">›</span>' +
         '</a>';
  });
  h += '</div>';
  return h;
}

function mensagemPastor(nomePastor) {
  var quem = VISITANTE ? ' Meu nome é ' + VISITANTE + '.' : '';
  return 'Olá, ' + nomePastor + '!' + quem +
         ' Estive hoje pela primeira vez na Igreja Batista da Lagoinha em Três Corações' +
         ' e gostaria de falar com você.';
}

function conteudoPastores() {
  var pastores = [
    ['Pr. Rafael', '5535992441739'],
    ['Prª Andrea', '5535998242643'],
    ['Pr. Robson', '5535991393572'],
    ['Prª Roberta', '5535991052388'],
    ['Pr. Jociel', '5535988465642'],
    ['Prª Isabella', '5535991898834']
  ];

  var h = '<div class="bloco"><div class="bloco-titulo">Fale com os pastores</div>';

  h += '<div class="bloco-nota" style="margin-top:0;padding-top:0;border-top:0;margin-bottom:14px">' +
       'Ao tocar no nome, o WhatsApp já abre com a mensagem escrita. É só enviar.</div>';

  pastores.forEach(function (p) {
    var msg = mensagemPastor(p[0]);
    h += '<a class="rede" href="https://wa.me/' + p[1] + '?text=' + encodeURIComponent(msg) + '"' +
           ' target="_blank" rel="noopener">' +
           '<span class="rede-icone">' + ICONES.whatsapp + '</span>' +
           '<span class="rede-txt"><b>' + p[0] + '</b>' +
           '<small>Toque para chamar no WhatsApp</small></span>' +
           '<span class="cartao-seta">›</span>' +
         '</a>';
  });

  h += '<div class="bloco-nota">Se preferir, fale com a secretaria da igreja: (35) 99839-5228.</div>';
  h += '</div>';
  return h;
}

function aviso(texto, ehErro) {
  var el = document.getElementById('msg');
  if (!el) return;
  el.innerHTML = '<div class="msg ' + (ehErro ? 'erro' : 'ok') + '">' + esc(texto) + '</div>';
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  clearTimeout(aviso.t);
  if (!ehErro) {
    var caixa = el.firstChild;
    aviso.t = setTimeout(function () {
      if (caixa && caixa.parentNode) {
        caixa.classList.add('sumindo');
        setTimeout(function () { if (caixa.parentNode) caixa.parentNode.removeChild(caixa); }, 400);
      }
    }, 5000);
  }
}

/* WhatsApp: vai formatando enquanto a pessoa digita */
function mascaraTel(t) {
  var d = String(t || '').replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? '(' + d : '';
  if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
  if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
  return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
}
document.addEventListener('input', function (ev) {
  var el = ev.target;
  if (el && el.type === 'tel') el.value = mascaraTel(el.value);
});
function telCompleto(t) { return String(t || '').replace(/\D/g, '').length >= 10; }

telaFicha();

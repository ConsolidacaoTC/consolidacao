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

/* ---------- conversa com o motor ---------- */
function chamar(acao, dados) {
  var qs = 'api=' + encodeURIComponent(acao);
  if (dados) {
    Object.keys(dados).forEach(function (k) {
      qs += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(dados[k] == null ? '' : dados[k]);
    });
  }
  qs += '&t=' + Date.now();

  return fetch(API + '?' + qs, { method: 'GET', cache: 'no-store' })
    .then(function (r) { return r.text(); })
    .then(function (t) {
      t = String(t).trim();
      if (t.charAt(0) === '(') t = t.substring(t.indexOf('(') + 1, t.lastIndexOf(')'));
      var o = JSON.parse(t);
      if (o && o.erro) throw new Error(o.erro);
      return o;
    })
    .catch(function () {
      return chamarJsonp(acao, dados).catch(function () {
        throw new Error('Sem conexão. Tente de novo.');
      });
    });
}

function chamarJsonp(acao, dados) {
  return new Promise(function (resolve, reject) {
    var nomeCb = 'cb' + (++seq);
    var s = document.createElement('script');
    var limite = setTimeout(function () { limpar(); reject(new Error('demorou')); }, 15000);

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
/* Culto fora da lista oficial vira 'Outro' e o nome real vai na nota,
   como já se fez na importação do formulário antigo.                 */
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
  h += '<h1>Que bom ter você aqui</h1>';
  h += '<p>Preencha rapidinho. É só para a gente poder falar com você depois — nada de spam, prometido.</p>';
  h += '</div>';

  h += '<div id="msg"></div>';

  h += '<label for="nome">Seu nome</label>' +
       '<input id="nome" placeholder="Nome e sobrenome" autocomplete="name" autofocus>';

  h += '<label for="telefone">Seu WhatsApp</label>' +
       '<input id="telefone" type="tel" inputmode="tel" placeholder="(35) 99999-0000" autocomplete="tel">';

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
       '<small>Conta o motivo se quiser, no fim da ficha</small></span></label>';

  h += '<label class="pedido" data-pedido="membro">' +
       '<input type="checkbox" id="p-membro">' +
       '<span class="pedido-texto"><b>Quero ser membro da igreja</b>' +
       '<small>Igreja Batista da Lagoinha em Três Corações</small></span></label>';

  h += '</div>';

  h += '<label for="observacao">Quer contar mais alguma coisa? (opcional)</label>' +
       '<textarea id="observacao" placeholder="Um pedido de oração, como nos conheceu, o que você está vivendo…"></textarea>';

  h += '<button class="btn btn-laranja btn-enviar" id="enviar">Enviar</button>';
  h += '<div class="rodape-form">Seus dados ficam só com a equipe de acolhimento.</div>';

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
  if (!pedidos.length) return aviso('Marque pelo menos uma opção.', true);

  var agora = new Date();

  /* a primeira opção marcada define o tipo da ficha no sistema */
  var oQue = 'Só visitou';
  if (document.getElementById('p-conhecer').checked) oQue = 'Aceitou Jesus';
  else if (document.getElementById('p-membro').checked) oQue = 'Transferência de outra igreja';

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
    quem: ''
  }).then(function () {
    telaObrigado(nome);
  }).catch(function (e) {
    aviso(e.message, true);
    b.disabled = false;
    b.textContent = 'Enviar';
  });
}

function telaObrigado(nome) {
  var primeiro = String(nome).trim().split(/\s+/)[0];

  app.innerHTML =
    '<div class="ficha-visita obrigado">' +
      '<div class="check">✓</div>' +
      '<h1>Recebemos, ' + esc(primeiro) + '!</h1>' +
      '<p>Alguém da nossa equipe vai falar com você no WhatsApp nos próximos dias.</p>' +
      '<p class="serio">Que bom que você veio. Volte sempre.</p>' +
    '</div>';

  window.scrollTo(0, 0);
}

function aviso(texto, ehErro) {
  var el = document.getElementById('msg');
  if (!el) return;
  el.innerHTML = '<div class="msg ' + (ehErro ? 'erro' : 'ok') + '">' + esc(texto) + '</div>';
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

telaFicha();

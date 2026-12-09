/* ==========================================================
   Consolidação — Lagoinha Três Corações
   ========================================================== */

var API = 'https://script.google.com/macros/s/AKfycbwwD9rsVYTLNQBD9KdJTDbooKCROIVOpkkBNONGhMoYr8HTUNe2NddvTHUkIKSFN28-/exec';

var app = document.getElementById('app');
var seq = 0;
var contatoPara = '';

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

function primeiroNome(n) {
  return String(n || '').trim().split(/\s+/)[0] || '';
}

function soDigitos(t) { return String(t || '').replace(/\D/g, ''); }

function linkZap(telefone, msg) {
  var d = soDigitos(telefone);
  if (d.length <= 11) d = '55' + d;
  return 'https://wa.me/' + d + (msg ? '?text=' + encodeURIComponent(msg) : '');
}

/* ---------- quem é você ---------- */
function quemSalvo() {
  try { return localStorage.getItem('consolidacao.quem') || ''; } catch (e) { return ''; }
}
function gravarQuem(nome) {
  try { localStorage.setItem('consolidacao.quem', nome); } catch (e) {}
}
function limparQuem() {
  try { localStorage.removeItem('consolidacao.quem'); } catch (e) {}
}

function tagClasse(s) {
  var m = {
    'Atrasado': 't5', '2ª tentativa': 't4', 'Ligar hoje': 't3',
    'Novo': 't2', 'Em acompanhamento': 't1', 'Arquivado': 't0'
  };
  return m[s] || 't0';
}

/* ================= telas ================= */

function telaInicio() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('listas').then(function (d) {
    var nomes = (d && d.equipe && d.equipe.length) ? d.equipe : (d && d.nomes ? d.nomes : []);

    var h = '<h1>Quem é você?</h1>' +
            '<div class="sub">Escolha seu nome para registrar no seu perfil.</div>';

    if (!nomes.length) {
      h += '<div class="vazio">Ninguém cadastrado ainda na aba <b>Equipe</b>.</div>';
      app.innerHTML = h;
      return;
    }

    h += '<div class="cards">';
    nomes.forEach(function (n) {
      h += '<button class="btn btn-claro" data-quem="' + esc(n) + '"' +
           ' style="text-align:left;justify-content:flex-start">' + esc(n) + '</button>';
    });
    h += '</div>';

    h += '<a class="voltar" href="#" data-ir="geral">Ver painel geral →</a>';

    app.innerHTML = h;

    document.querySelectorAll('[data-quem]').forEach(function (b) {
      b.onclick = function () {
        gravarQuem(b.getAttribute('data-quem'));
        irPara('meu');
      };
    });
    ligarNavegacao();
  }).catch(function (e) {
    app.innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>';
  });
}

function telaMeu() {
  var quem = quemSalvo();
  if (!quem) { irPara('inicio'); return; }

  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('painel').then(function (d) {
    var minhas = (d.pessoas || []).filter(function (p) {
      return String(p.consolidador || '').toLowerCase() === quem.toLowerCase();
    });

    var h = '';

    h += '<div class="cabeca-meu">' +
           '<div>' +
             '<div class="sub" style="margin-bottom:2px">Registrando como</div>' +
             '<h1 style="font-size:52px;text-transform:uppercase;letter-spacing:-.03em;line-height:1">' +
               'OLÁ, ' + esc(quem).toUpperCase() + '</h1>' +
           '</div>' +
           '<button class="btn btn-claro btn-trocar" id="trocar">Trocar</button>' +
         '</div>';

    h += '<div class="aviso-meu" style="margin-top:14px">' +
           '<b>Registrando no seu nome</b>' +
           'Só as fichas do seu nome aparecem aqui. Se quiser trocar, toque em <b>Trocar</b>.' +
         '</div>';

    h += '<div class="cards" style="margin-top:16px">' +
           '<div class="card"><div class="n">' + minhas.length + '</div>' +
             '<div class="l">Sob seu cuidado</div></div>' +
           '<div class="card alerta"><div class="n">' +
             minhas.filter(function (p) { return p.situacao === 'Atrasado'; }).length +
             '</div><div class="l">Atrasados</div></div>' +
         '</div>';

    h += '<div class="acoes-form" style="margin-bottom:22px">' +
           '<button class="btn btn-laranja" data-ir="chegada">+ Quem chegou</button>' +
           '<button class="btn btn-escuro" data-ir="contato">Registrar contato</button>' +
         '</div>';

    if (!minhas.length) {
      h += '<div class="vazio">Nenhuma ficha no seu nome ainda.<br>' +
           'Toque em <b>+ Quem chegou</b> quando receber alguém.</div>';
    } else {
      h += '<h2>Suas fichas (' + minhas.length + ')</h2>';
      h += '<div class="cards" style="grid-template-columns:1fr">';

      minhas.forEach(function (p) {
        var msg = 'Olá, ' + primeiroNome(p.nome) + '! Aqui é ' + primeiroNome(quem) +
                  ', da Igreja Batista da Lagoinha Três Corações. Tudo bem?';

        h += '<div class="card" style="text-align:left">';

        h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">' +
               '<div>' +
                 '<div class="nome" style="font-size:16px">' + esc(p.nome) + '</div>' +
                 '<div class="tel" style="font-size:15px;font-weight:800;color:var(--laranja-escuro)">' +
                   esc(p.telefone || 'sem telefone') + '</div>' +
               '</div>' +
               '<span class="tag ' + tagClasse(p.situacao) + '">' + esc(p.situacao || '') + '</span>' +
             '</div>';

        h += '<div class="tel" style="margin-top:8px">' +
               esc(p.dias === 0 ? 'Chegou hoje' : 'Há ' + p.dias + ' dia(s)') +
               ' · ' + esc(p.culto || '') + (p.dataCulto ? ' · ' + esc(p.dataCulto) : '') +
             '</div>';

        h += '<div class="tel" style="margin-top:4px">' +
               (p.contatos || 0) + ' contato(s)' +
               (p.ultimoResultado ? ' · último: ' + esc(p.ultimoResultado) : '') +
             '</div>';

        if (p.observacao) {
          h += '<div class="tel" style="margin-top:6px;line-height:1.4">' + esc(p.observacao) + '</div>';
        }

        h += '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' +
               '<a class="btn btn-laranja" style="flex:1;text-align:center;text-decoration:none" ' +
                 'href="' + linkZap(p.telefone, msg) + '" target="_blank" rel="noopener">Abrir WhatsApp</a>' +
               '<button class="btn btn-claro" data-contato="' + esc(p.nome) + '">Registrar contato</button>' +
             '</div>';

        h += '</div>';
      });

      h += '</div>';
    }

    h += '<a class="voltar" href="#" data-ir="geral">Ver painel geral →</a>';

    app.innerHTML = h;

    document.getElementById('trocar').onclick = function () {
      limparQuem();
      irPara('inicio');
    };

    document.querySelectorAll('[data-contato]').forEach(function (b) {
      b.onclick = function () {
        contatoPara = b.getAttribute('data-contato');
        irPara('contato');
      };
    });

    ligarNavegacao();
  }).catch(function (e) {
    app.innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>';
  });
}

function telaGeral() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('painel').then(function (d) {
    var h = '';

    h += '<div class="aviso-meu" style="background:#EDEDEA;border-color:#D9D6D1;color:#4A4A45">' +
           '<b>Somente visualização</b>' +
           'Aqui não se registra nada. Use o seu painel para registrar.' +
         '</div>';

    h += '<h1 style="margin-top:16px">Painel geral</h1>';
    h += '<div class="sub">Atualizado em ' + esc(d.hoje || '') + '</div>';

    h += '<div class="cards">' +
           '<div class="card"><div class="n">' + (d.total || 0) + '</div><div class="l">Ativos</div></div>' +
           '<div class="card"><div class="n">' + (d.chegaramMes || 0) + '</div><div class="l">Chegaram no mês</div></div>' +
           '<div class="card alerta"><div class="n">' + (d.atrasados || 0) + '</div><div class="l">Atrasados</div></div>' +
           '<div class="card"><div class="n">' + (d.acompanhamento || 0) + '</div><div class="l">Em acompanhamento</div></div>' +
         '</div>';

    if ((d.pessoas || []).length) {
      h += '<div class="tabela"><table><thead><tr>' +
             '<th>Pessoa</th><th class="oculto-mob">Culto</th><th>Situação</th>' +
             '<th class="oculto-mob">Último contato</th></tr></thead><tbody>';

      d.pessoas.forEach(function (p) {
        h += '<tr>' +
               '<td><div class="nome">' + esc(p.nome) + '</div>' +
                 '<div class="tel">' + esc(p.telefone || '') + '</div></td>' +
               '<td class="oculto-mob">' + esc(p.culto || '') + '<div class="tel">' + esc(p.dataCulto || '') + '</div></td>' +
               '<td><span class="tag ' + tagClasse(p.situacao) + '">' + esc(p.situacao || '') + '</span></td>' +
               '<td class="oculto-mob">' + (p.ultimoContato ? esc(p.ultimoContato) : '—') + '</td>' +
             '</tr>';
      });

      h += '</tbody></table></div>';
    } else {
      h += '<div class="vazio">Nenhuma ficha ativa.</div>';
    }

    h += '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';

    app.innerHTML = h;
    ligarNavegacao();
  }).catch(function (e) {
    app.innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>';
  });
}

function telaChegada() {
  var quem = quemSalvo();

  chamar('listas').then(function (d) {
    var h = '';

    h += '<h1>Quem chegou</h1>';
    h += '<div class="sub">Preencha no fim do culto. Leva menos de um minuto.</div>';

    h += '<div id="msg"></div>';
    h += '<div class="painel-form">';

    h += '<label for="nome">Nome completo</label>' +
         '<input id="nome" placeholder="Nome e sobrenome" autocomplete="name">';

    h += '<label for="telefone">Telefone / WhatsApp</label>' +
         '<input id="telefone" type="tel" inputmode="tel" placeholder="(35) 99999-0000">';

    h += '<label for="culto">Culto</label><select id="culto">' + opcoes(d.cultos) + '</select>';
    h += '<label for="dataCulto">Data do culto</label><input id="dataCulto" type="date">';
    h += '<label for="oQue">O que aconteceu</label><select id="oQue">' + opcoes(d.ocorreu) + '</select>';
    h += '<label for="observacao">Observação (opcional)</label>' +
         '<textarea id="observacao" placeholder="Ex.: veio com a família, pediu oração"></textarea>';

    h += '<div class="acoes-form"><button class="btn btn-laranja" id="enviar">Salvar</button></div>';

    h += '</div>';
    h += '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';

    app.innerHTML = h;
    ligarNavegacao();

    document.getElementById('enviar').onclick = function () {
      var b = document.getElementById('enviar');
      b.disabled = true;
      b.textContent = 'Salvando…';

      chamar('chegada', {
        nome: document.getElementById('nome').value.trim(),
        telefone: document.getElementById('telefone').value.trim(),
        culto: document.getElementById('culto').value,
        dataCulto: document.getElementById('dataCulto').value,
        oQue: document.getElementById('oQue').value,
        observacao: document.getElementById('observacao').value.trim(),
        quem: quem
      }).then(function () {
        app.innerHTML = '<div class="msg ok">Ficha salva.</div>' +
          '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';
        ligarNavegacao();
      }).catch(function (e) {
        document.getElementById('msg').innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>';
        b.disabled = false;
        b.textContent = 'Salvar';
      });
    };
  }).catch(function (e) {
    app.innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>';
  });
}

function telaContato() {
  var quem = quemSalvo();

  chamar('listas').then(function (d) {
    var nomes = (d && d.nomes) ? d.nomes : [];
    var h = '';

    h += '<h1>Registrar contato</h1>';
    h += '<div class="sub">Anote o resultado do contato com a pessoa.</div>';

    h += '<div id="msg"></div>';
    h += '<div class="painel-form">';

    h += '<label for="nome">Pessoa</label><select id="nome">' + opcoes(nomes) + '</select>';
    h += '<label for="resultado">Resultado</label><select id="resultado">' + opcoes(d.resultados) + '</select>';
    h += '<label for="observacao">Observação (opcional)</label>' +
         '<textarea id="observacao" placeholder="Ex.: pediu para ligar à noite"></textarea>';

    h += '<div class="acoes-form"><button class="btn btn-laranja" id="enviar">Salvar</button></div>';
    h += '</div>';
    h += '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';

    app.innerHTML = h;
    ligarNavegacao();

    if (contatoPara) {
      try { document.getElementById('nome').value = contatoPara; } catch (e) {}
    }

    /* bloco do WhatsApp: mensagem escrita + link pronto */
    var pessoa = contatoPara || '';
    if (pessoa) {
      var alvo = null;
      (d.nomes || []).forEach(function (n) { if (n === pessoa) alvo = n; });

      var msg = 'Olá, ' + primeiroNome(pessoa) + '! Aqui é ' + primeiroNome(quem) +
                ', da Igreja Batista da Lagoinha Três Corações. Tudo bem?';

      var zap = document.createElement('div');
      zap.className = 'aviso-meu';
      zap.style.marginTop = '18px';
      zap.innerHTML = '<b>Mensagem para enviar</b>' + esc(msg) +
        '<div style="margin-top:10px">' +
          '<a class="btn btn-laranja" style="text-decoration:none;display:inline-block" ' +
          'href="' + linkZap('', msg) + '" target="_blank" rel="noopener">Abrir no WhatsApp</a>' +
        '</div>';
      document.querySelector('main .wrap') || app.appendChild(zap);
    }

    document.getElementById('enviar').onclick = function () {
      var b = document.getElementById('enviar');
      b.disabled = true;
      b.textContent = 'Salvando…';

      chamar('contato', {
        nome: document.getElementById('nome').value,
        resultado: document.getElementById('resultado').value,
        observacao: document.getElementById('observacao').value.trim(),
        quem: quem
      }).then(function () {
        app.innerHTML = '<div class="msg ok">Contato registrado.</div>' +
          '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';
        ligarNavegacao();
      }).catch(function (e) {
        document.getElementById('msg').innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>';
        b.disabled = false;
        b.textContent = 'Salvar';
      });
    };
  }).catch(function (e) {
    app.innerHTML = '<div class="msg erro">' + esc(e.message) + '</div>';
  });
}

function opcoes(lista) {
  var h = '';
  (lista || []).forEach(function (o) {
    h += '<option value="' + esc(o) + '">' + esc(o) + '</option>';
  });
  return h;
}

/* ================= navegação ================= */

var TELAS = {
  inicio: telaInicio,
  meu: telaMeu,
  geral: telaGeral,
  chegada: telaChegada,
  contato: telaContato
};

function irPara(tela) {
  var fn = TELAS[tela] || telaInicio;
  fn();
}

function ligarNavegacao() {
  document.querySelectorAll('[data-ir]').forEach(function (el) {
    el.onclick = function (ev) {
      ev.preventDefault();
      irPara(el.getAttribute('data-ir'));
    };
  });
}

/* ================= começo ================= */
if (quemSalvo()) irPara('meu');
else irPara('inicio');

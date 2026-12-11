/* ==========================================================
   Consolidação — Lagoinha Três Corações
   ========================================================== */

var API = 'https://script.google.com/macros/s/AKfycbwwD9rsVYTLNQBD9KdJTDbooKCROIVOpkkBNONGhMoYr8HTUNe2NddvTHUkIKSFN28-/exec';

var app = document.getElementById('app');
var seq = 0;
var CHAVE_QUEM = 'consolidacao.quem';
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
    .then(function (texto) {
      var t = String(texto).trim();
      if (t.charAt(0) === '{') {
        var o = JSON.parse(t);
        if (o && o.erro) throw new Error(o.erro);
        return o;
      }
      var i = t.indexOf('{'), j = t.lastIndexOf('}');
      if (i >= 0 && j > i) {
        var o2 = JSON.parse(t.substring(i, j + 1));
        if (o2 && o2.erro) throw new Error(o2.erro);
        return o2;
      }
      throw new Error('O servidor respondeu num formato inesperado.');
    })
    .catch(function (e) {
      return chamarJsonp(acao, dados).catch(function () {
        throw new Error('Não consegui falar com a planilha. Verifique a internet.');
      });
    });
}

function chamarJsonp(acao, dados) {
  return new Promise(function (resolve, reject) {
    var nomeCb = 'cb' + (++seq) + '_' + Date.now();
    var s = document.createElement('script');
    var limite = setTimeout(function () { limpar(); reject(new Error('demorou')); }, 15000);

    function limpar() {
      clearTimeout(limite);
      try { delete window[nomeCb]; } catch (x) { window[nomeCb] = undefined; }
      if (s.parentNode) s.parentNode.removeChild(s);
    }

    window[nomeCb] = function (resp) {
      limpar();
      if (resp && resp.erro) reject(new Error(resp.erro));
      else resolve(resp);
    };

    var qs = 'api=' + encodeURIComponent(acao) + '&callback=' + nomeCb;
    if (dados) {
      Object.keys(dados).forEach(function (k) {
        qs += '&' + encodeURIComponent(k) + '=' + encodeURIComponent(dados[k] == null ? '' : dados[k]);
      });
    }

    s.src = API + '?' + qs;
    s.onerror = function () { limpar(); reject(new Error('sem conexao')); };
    document.body.appendChild(s);
  });
}

/* ---------- utilidades ---------- */
function esc(t) {
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function norm(t) {
  return String(t || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function soDigitos(t) { return String(t || '').replace(/\D/g, ''); }

function linkTel(tel) {
  var d = soDigitos(tel);
  if (!d) return esc(tel);
  if (d.length <= 11) d = '55' + d;
  return '<a href="https://wa.me/' + d + '" target="_blank" rel="noopener">' + esc(tel) + '</a>';
}

/* a mensagem que vai escrita na conversa */
function textoMensagem(nomePessoa, quem) {
  var primeiro = String(nomePessoa || '').trim().split(/\s+/)[0] || '';
  var meuPrimeiro = String(quem || '').trim().split(/\s+/)[0] || '';
  return 'Olá, ' + primeiro + '! Aqui é ' + meuPrimeiro +
         ', da Igreja Batista da Lagoinha Três Corações. Tudo bem?';
}

/* link do WhatsApp já com a primeira mensagem escrita */
function linkWhats(tel, nomePessoa, quem) {
  var d = soDigitos(tel);
  if (!d) return '';
  if (d.length <= 11) d = '55' + d;
  return 'https://wa.me/' + d + '?text=' + encodeURIComponent(textoMensagem(nomePessoa, quem));
}

function opcoes(lista, selecionado) {
  return lista.map(function (v) {
    return '<option value="' + esc(v) + '"' +
      (selecionado === v ? ' selected' : '') + '>' + esc(v) + '</option>';
  }).join('');
}

function hojeISO() {
  var d = new Date();
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function quemSou() {
  try { return localStorage.getItem(CHAVE_QUEM) || ''; } catch (e) { return ''; }
}

function guardarQuem(v) {
  try { if (v) localStorage.setItem(CHAVE_QUEM, v); else localStorage.removeItem(CHAVE_QUEM); } catch (e) {}
}

/* ---------- navegação ---------- */
function irPara(tela) {
  if (tela === 'meu' && !quemSou()) tela = 'inicio';

  if (!tela) tela = quemSou() ? 'meu' : 'inicio';

  if (tela !== 'contato') contatoPara = '';

  history.replaceState(null, '', tela === 'meu' ? '#' : '#' + tela);
  document.body.setAttribute('data-tela', tela);

  if (tela === 'inicio') telaInicio();
  else if (tela === 'geral') telaGeral();
  else if (tela === 'chegada') telaChegada();
  else if (tela === 'contato') telaContato();
  else telaMeu();
}

/* ---------- tela: quem é você (entrada) ---------- */
function telaInicio() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('listas').then(function (l) {
    var nomes = (l.equipe || []).slice();

    var h = '';
    h += '<div class="entrada">';
    h += '<h1>Quem é você?</h1>';
    h += '<div class="sub">Toque no seu nome para abrir o seu painel. Fica guardado neste aparelho.</div>';

    if (nomes.length) {
      h += '<div class="nomes">';
      nomes.forEach(function (n) {
        h += '<button class="nome-btn" data-quem="' + esc(n) + '">' + esc(n) + '</button>';
      });
      h += '</div>';
    } else {
      h += '<div class="vazio">Não consegui carregar a lista da equipe.</div>';
    }

    h += '<div class="separador"><span>ou</span></div>';
    h += '<button class="btn btn-claro largo" id="soVer">Só visualizar o painel</button>';
    h += '<div class="dica">O painel de visualização mostra os dados, sem registrar nada.</div>';
    h += '</div>';

    app.innerHTML = h;

    var sv = document.getElementById('soVer');
    if (sv) sv.onclick = function () { irPara('geral'); };
  }).catch(erro);
}

/* ---------- tela: painel do voluntário ---------- */
function telaMeu() {
  var quem = quemSou();
  if (!quem) { telaInicio(); return; }

  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('painel').then(function (d) {
    var todos = d.pessoas || [];
    var minhas = todos.filter(function (p) { return norm(p.consolidador) === norm(quem); });

    var conta = { atrasadas: 0, semContato: 0, acompanhando: 0 };
    minhas.forEach(function (p) {
      if (p.situacao === 'Atrasado') conta.atrasadas++;
      else if (p.situacao === 'Em acompanhamento') conta.acompanhando++;
      else conta.semContato++;
    });

    var primeiro = esc(String(quem).trim().split(/\s+/)[0]).toUpperCase();

    var h = '<div class="ola-bloco">';
    h += '<div class="ola-rotulo">Seu painel</div>';
    h += '<h1 class="ola">Olá, ' + primeiro + '</h1>';
    h += '<div class="identidade">Registrando como <b>' + esc(quem) + '</b>' +
         ' <button class="link-trocar" data-trocar="1">não sou eu</button></div>';
    h += '</div>';

    h += '<div class="acoes-meu">';
    h += '<button class="btn btn-laranja" data-ir="chegada">+ Quem chegou</button>';
    h += '<button class="btn btn-escuro" data-ir="contato">Registrar contato</button>';
    h += '</div>';

    if (!minhas.length) {
      h += '<div class="vazio">Nenhuma pessoa está com você no momento.<br><br>' +
           'Quando uma ficha for registrada com seu nome, ela aparece aqui.</div>';
    } else {
      h += '<div class="cards">';
      h += cartao(minhas.length, 'Com você', false);
      h += cartao(conta.semContato, 'Sem contato ainda', conta.semContato > 0);
      h += cartao(conta.atrasadas, 'Passaram de 21 dias', conta.atrasadas > 0);
      h += cartao(conta.acompanhando, 'Em acompanhamento', false);
      h += '</div>';

      var urgentes = minhas.filter(function (p) { return p.urgencia >= 4; });
      if (urgentes.length) {
        h += '<div class="aviso-meu"><b>Comece por estas ' + urgentes.length + '</b>' +
              '<div>Estão sem contato ou passaram do prazo do protocolo.</div></div>';
      }

      h += fichasDoVoluntario(minhas.slice().sort(porMaisRecente), quem);
    }

    h += '<a class="voltar" href="#" data-ir="geral">Ver painel geral →</a>';

    app.innerHTML = h;
    var el = document.getElementById('atualizado');
    if (el) el.textContent = 'Atualizado em ' + d.hoje;

    var bt = document.querySelector('[data-trocar]');
    if (bt) bt.onclick = function () {
      guardarQuem('');
      irPara('inicio');
    };
  }).catch(erro);
}

/* ---------- tela: painel geral (somente leitura) ---------- */
function telaGeral() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('painel').then(function (d) {
    var quem = quemSou();
    var h = '';

    if (quem) {
      h += '<a class="voltar no-topo" href="#" data-ir="meu">← Voltar ao meu painel</a>';
    }

    h += '<h1>Painel geral</h1>';
    h += '<div class="sub">Visão geral do acompanhamento</div>';
    h += '<div class="aviso-leitura">Somente visualização — aqui não se registra nada.</div>';

    h += '<div class="cards">';
    h += cartao(d.total, 'Pessoas na lista', false);
    h += cartao(d.semContato, 'Aguardando contato', d.semContato > 0);
    h += cartao(d.atrasados, 'Passaram de 21 dias', d.atrasados > 0);
    h += cartao(d.acompanhamento, 'Em acompanhamento', false);
    h += cartao(d.retomar, 'Parados, retomar', d.retomar > 0);
    h += cartao(d.chegaramMes, 'Chegaram neste mês', false);
    h += '</div>';

    if (!d.pessoas || !d.pessoas.length) {
      h += '<div class="vazio">Ninguém na lista ainda.</div>';
    } else {
      h += tabelaPessoas(d.pessoas.slice().sort(porMaisRecente), true);
      if (d.arquivados > 0) {
        h += '<div class="sub" style="margin-top:14px">' + d.arquivados +
             ' ficha(s) arquivada(s) após 90 dias — continuam na planilha.</div>';
      }
    }

    h += quem
      ? ''
      : '<a class="voltar" href="#" data-ir="inicio">← Escolher meu nome</a>';

    app.innerHTML = h;
    var el = document.getElementById('atualizado');
    if (el) el.textContent = 'Atualizado em ' + d.hoje;
  }).catch(erro);
}

/* ---------- peças comuns ---------- */

/* Mais recente primeiro. A data do culto manda; o carimbo desempata
   duas fichas do mesmo culto. */
function porMaisRecente(a, b) {
  var da = Date.parse(a.dataCultoObj || '') || 0;
  var db = Date.parse(b.dataCultoObj || '') || 0;
  if (db !== da) return db - da;
  return String(a.nome).localeCompare(String(b.nome), 'pt-BR');
}
/* cor da etiqueta pela situação (telefone inválido não é "verde") */
function classeSituacao(p) {
  var s = norm(p.situacao);
  if (s.indexOf('telefone') >= 0) return 'tx';
  if (s.indexOf('acompanhamento') >= 0) return 't1';
  return 't' + p.urgencia;
}

function cartao(n, rotulo, alerta) {
  return '<div class="card' + (alerta ? ' alerta' : '') + '">' +
         '<div class="n">' + n + '</div>' +
         '<div class="l">' + rotulo + '</div></div>';
}

/* ---------- fichas do painel do voluntário ---------- */
function fichasDoVoluntario(lista, quem) {
  var h = '<div class="fichas">';

  lista.forEach(function (p) {
    var w = linkWhats(p.telefone, p.nome, quem);

    h += '<div class="ficha">';

    h += '<div class="ficha-topo">';
    h += '<div class="ficha-nome">' + esc(p.nome) + '</div>';
    h += '<span class="tag ' + classeSituacao(p) + '">' + esc(p.situacao) + '</span>';
    h += '</div>';

    h += '<div class="ficha-tel">' + (p.telefone ? esc(p.telefone) : 'sem telefone') + '</div>';

    h += '<div class="ficha-info">';
    h += '<span><b>' + p.dias + '</b> dia' + (p.dias === 1 ? '' : 's') + ' desde o culto</span>';
    h += '<span>·</span>';
    h += '<span>' + esc(p.culto) + ', ' + esc(p.dataCulto) + '</span>';
    h += '</div>';

    h += '<div class="ficha-hist">';
    if (p.contatos > 0) {
      h += '<span class="hist-ok">' + p.contatos + ' contato' + (p.contatos === 1 ? '' : 's') + '</span>';
      h += '<span class="hist-det">último em ' + esc(p.ultimoContato) + ' — ' + esc(p.ultimoResultado) + '</span>';
    } else {
      h += '<span class="hist-sem">Nenhum contato ainda</span>';
    }
    h += '</div>';

    if (p.observacao) {
      h += '<div class="ficha-obs">' + esc(p.observacao) + '</div>';
    }

    h += '<div class="ficha-acoes">';
    if (w) {
      h += '<a class="btn btn-laranja btn-wa" href="' + w + '" target="_blank" rel="noopener">' +
           'Abrir WhatsApp</a>';
    } else {
      h += '<span class="btn btn-claro btn-wa off">sem telefone</span>';
    }
    h += '<button class="btn btn-claro btn-wa" data-contato="' + esc(p.nome) + '">Registrar contato</button>';
    h += '</div>';

    h += '</div>';
  });

  return h + '</div>';
}

function tabelaPessoas(lista, comCulto) {
  var h = '<div class="tabela"><table><thead><tr>' +
          '<th>Pessoa</th>' +
          (comCulto ? '<th class="oculto-mob">Culto</th>' : '') +
          '<th>Situação</th><th class="oculto-mob">Último contato</th>' +
          '</tr></thead><tbody>';

  lista.forEach(function (p) {
    h += '<tr>';
    /* painel geral é só leitura: nome apenas, sem telefone e sem link */
    h += '<td><div class="nome">' + esc(p.nome) + '</div></td>';
    if (comCulto) {
      h += '<td class="oculto-mob">' + esc(p.culto) +
           '<div class="tel">' + esc(p.dataCulto) + '</div></td>';
    }
    h += '<td><span class="tag ' + classeSituacao(p) + '">' + esc(p.situacao) + '</span>' +
         '<div class="tel">' + p.dias + ' dia' + (p.dias === 1 ? '' : 's') + '</div></td>';
    h += '<td class="oculto-mob">' + (p.ultimoContato
         ? esc(p.ultimoResultado) + '<div class="tel">' + esc(p.ultimoContato) + '</div>'
         : '<span class="tel">nenhum</span>') + '</td>';
    h += '</tr>';
  });

  return h + '</tbody></table></div>';
}

/* ---------- tela: chegada ---------- */
function telaChegada() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('listas').then(function (l) {
    var quemSalvo = quemSou();

    var h = '';
    h += '<h1>Quem chegou</h1>';
    h += '<div class="sub">Preencha no fim do culto. Leva menos de um minuto.</div>';
    if (quemSalvo) {
      h += '<div class="tarja">Registrando como <b>' + esc(quemSalvo).toUpperCase() + '</b>' +
           ' <button class="link-trocar" data-trocar="1">trocar</button></div>';
    }
    h += '<div id="msg"></div>';
    h += '<div class="painel-form">';

    h += '<label for="nome">Nome completo</label>' +
         '<input id="nome" placeholder="Nome e sobrenome" autocomplete="name">';

    h += '<label for="comoChegou">Como chegou</label>' +
         '<select id="comoChegou">' +
         opcoes(['Decisão no culto', 'Procurou a igreja', 'Outro']) +
         '</select>';

    h += '<label for="telefone">Telefone / WhatsApp</label>' +
         '<input id="telefone" type="tel" inputmode="numeric" placeholder="(35) 99999-0000" autocomplete="tel">';

    h += '<label for="culto">Culto</label><select id="culto">' +
         opcoes(['Família Noite', 'Família Manhã', 'Culto Fé', 'Legacy', 'Outro']) + '</select>';

    h += '<label for="dataCulto">Data do culto</label>' +
         '<input id="dataCulto" type="date" value="' + hojeISO() + '">';

    h += '<label for="oQue">O que aconteceu</label><select id="oQue">' +
         opcoes(['Aceitou Jesus', 'Reconciliação', 'Transferência de outra igreja', 'Só visitou', 'Outro']) +
         '</select>';

    h += '<label for="observacao">Observação (opcional)</label>' +
         '<textarea id="observacao" placeholder="Ex.: veio com a família, pediu oração, mora no bairro X"></textarea>';

    h += '<label for="quem">Quem preencheu</label><select id="quem">' +
         '<option value="">selecione...</option>' + opcoes(l.equipe) + '</select>';

    h += '<div class="acoes-form">' +
         '<button class="btn btn-laranja" id="enviar">Registrar</button>' +
         '<button class="btn btn-claro" data-ir="meu">Cancelar</button>' +
         '</div>';

    h += '</div>';
    h += '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';

    app.innerHTML = h;
    if (quemSalvo) { try { document.getElementById('quem').value = quemSalvo; } catch (e) {} }

    document.getElementById('enviar').onclick = function () {
      var b = this;
      var nome = document.getElementById('nome').value.trim();
      var telefone = document.getElementById('telefone').value.trim();
      var quem = document.getElementById('quem').value;

      if (!nome) return aviso('Informe o nome.', true);
      if (!telefone) return aviso('Informe o telefone.', true);
      if (!telCompleto(telefone)) return aviso('Confira o telefone: DDD e número completo.', true);

      b.disabled = true; b.textContent = 'Salvando…';

      chamar('chegada', {
        nome: nome,
        telefone: telefone,
        culto: document.getElementById('culto').value,
        dataCulto: document.getElementById('dataCulto').value,
        oQue: document.getElementById('oQue').value,
        observacao: document.getElementById('observacao').value,
        comoChegou: document.getElementById('comoChegou').value,
        quem: quem
      }).then(function () {
        if (quem) guardarQuem(quem);
        aviso('Registrado. Obrigado!', false);
        document.getElementById('nome').value = '';
        document.getElementById('telefone').value = '';
        document.getElementById('observacao').value = '';
        b.disabled = false; b.textContent = 'Registrar';
        window.scrollTo(0, 0);
      }).catch(function (e) {
        aviso(e.message, true);
        b.disabled = false; b.textContent = 'Registrar';
      });
    };
  }).catch(erro);
}

/* ---------- tela: contato ---------- */
function telaContato() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  var euSou = quemSou();
  Promise.all([chamar('listas', euSou ? { quem: euSou } : null), chamar('painel')]).then(function (r) {
    var l = r[0], d = r[1];
    var quemSalvo = quemSou();

    /* telefone de cada pessoa, para montar o link do WhatsApp */
    var telPorNome = {};
    semDonoAgora = {};
    (d.pessoas || []).forEach(function (p) {
      telPorNome[norm(p.nome)] = p.telefone || '';
      semDonoAgora[norm(p.nome)] = !norm(p.consolidador);
    });

    /* O consolidador só enxerga as pessoas que ELE consolida.
       Quem não tem nome escolhido vê a lista inteira (painel geral). */
    var meusNomes = null;
    if (euSou) {
      var chaveEu = norm(euSou);
      meusNomes = (d.pessoas || [])
        .filter(function (p) {
          var dono = norm(p.consolidador);
          // sem dono = aberta para todos, até alguém fazer o primeiro contato
          return !dono || dono === chaveEu;
        })
        .map(function (p) { return p.nome; });
      meusNomes.sort(function (a, b) { return a.localeCompare(b, 'pt-BR'); });
    }
    var listaPessoas = meusNomes || l.nomes;

    var h = '';
    h += '<h1>Registrar contato</h1>';
    h += '<div class="sub">Escolha a pessoa e marque o que aconteceu.</div>';
    if (quemSalvo) {
      h += '<div class="tarja">Registrando como <b>' + esc(quemSalvo).toUpperCase() + '</b>' +
           ' <button class="link-trocar" data-trocar="1">trocar</button></div>';
    }
    if (contatoPara) {
      h += '<div class="alvo">Contato de <b>' + esc(contatoPara) + '</b>' +
           ' <button class="link-trocar" data-limpar="1">escolher outra pessoa</button></div>';
    }

    if (!listaPessoas.length) {
      app.innerHTML = h + '<div class="vazio">' +
        (euSou ? 'Nenhuma pessoa está no seu nome ainda.'
               : 'Ninguém na lista ainda.') + '</div>' +
        '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';
      return;
    }

    h += '<div id="msg"></div>';
    h += '<div class="painel-form">';

    if (contatoPara) {
      /* veio de uma ficha: a pessoa já está decidida, não se escolhe outra */
      /* o aviso verde acima já nomeia a pessoa; aqui fica só o valor */
      h += '<select id="nome" class="oculto"><option value="' + esc(contatoPara) + '" selected>' +
           esc(contatoPara) + '</option></select>';
    } else {
      h += '<label for="nome">Pessoa</label><select id="nome">' +
           '<option value="">selecione...</option>' + opcoes(listaPessoas, contatoPara) + '</select>';
    }

    h += '<div id="zap"></div>';

    h += '<label for="resultado">O que aconteceu</label><select id="resultado">' +
         '<option value="">selecione...</option>' + opcoes(l.resultados) + '</select>';

    h += '<label for="observacao">Observação (opcional)</label>' +
         '<textarea id="observacao" placeholder="Ex.: pediu oração, está viajando, volta no próximo culto"></textarea>';

    h += '<label for="quem">Quem registrou</label><select id="quem">' +
         '<option value="">selecione...</option>' + opcoes(l.equipe) + '</select>';

    h += '<div class="acoes-form">' +
         '<button class="btn btn-laranja" id="enviar">Registrar</button>' +
         '<button class="btn btn-claro" data-ir="meu">Cancelar</button>' +
         '</div>';

    h += '</div>';
    h += '<a class="voltar" href="#" data-ir="meu">← Voltar ao meu painel</a>';

    app.innerHTML = h;
    if (quemSalvo) { try { document.getElementById('quem').value = quemSalvo; } catch (e) {} }

    /* bloco do WhatsApp: mensagem escrita + link pronto */
    function pintarZap() {
      var caixa = document.getElementById('zap');
      if (!caixa) return;

      var pessoa = document.getElementById('nome').value;
      if (!pessoa) { caixa.innerHTML = ''; return; }

      var tel = telPorNome[norm(pessoa)] || '';
      var w = linkWhats(tel, pessoa, quemSalvo);

      if (!w) {
        caixa.innerHTML = '<div class="zap-bloco">' +
          '<div class="zap-titulo">WhatsApp</div>' +
          '<div class="zap-sem">Esta pessoa está sem telefone na ficha.</div></div>';
        return;
      }

      caixa.innerHTML = '<div class="zap-bloco">' +
        '<div class="zap-titulo">Mensagem pronta para enviar</div>' +
        '<div class="zap-texto">' + esc(textoMensagem(pessoa, quemSalvo)) + '</div>' +
        '<div class="zap-tel">' + esc(tel) + '</div>' +
        '<a class="btn btn-laranja zap-btn" href="' + w + '" target="_blank" rel="noopener">' +
        'Abrir WhatsApp com esta mensagem</a>' +
        '<div class="zap-dica">Fale com a pessoa e depois registre aqui o que aconteceu.</div>' +
        '</div>';
    }

    document.getElementById('nome').onchange = pintarZap;
    pintarZap();

    document.getElementById('enviar').onclick = function () {
      var b = this;
      var nome = document.getElementById('nome').value;
      var resultado = document.getElementById('resultado').value;
      var quem = document.getElementById('quem').value;

      if (!nome) return aviso('Escolha a pessoa.', true);
      if (!resultado) return aviso('Escolha o que aconteceu.', true);

      b.disabled = true; b.textContent = 'Salvando…';

      chamar('contato', {
        nome: nome,
        resultado: resultado,
        observacao: document.getElementById('observacao').value,
        quem: quem
      }).then(function () {
        if (quem) guardarQuem(quem);
        aviso('Contato registrado.' +
              (fichaSemDono(nome) ? ' A ficha agora é sua.' : ''), false);
        document.getElementById('nome').value = '';
        document.getElementById('resultado').value = '';
        document.getElementById('observacao').value = '';
        pintarZap();
        b.disabled = false; b.textContent = 'Registrar';
        window.scrollTo(0, 0);
      }).catch(function (e) {
        aviso(e.message, true);
        b.disabled = false; b.textContent = 'Registrar';
      });
    };
  }).catch(erro);
}

/* ---------- auxiliares ---------- */

/* A pessoa estava sem consolidador antes deste contato?
   Usado só para avisar "a ficha agora é sua". */
var semDonoAgora = {};
function fichaSemDono(nome) {
  return !!semDonoAgora[norm(nome)];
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

function erro(e) {
  app.innerHTML = '<div class="vazio"><b>Não consegui carregar.</b><br><br>' +
    esc(e && e.message ? e.message : e) +
    '<br><br><a href="#" data-ir="inicio">tentar de novo</a></div>';
}

/* ---------- cliques ---------- */
document.addEventListener('click', function (ev) {
  var nome = ev.target.closest('[data-quem]');
  if (nome) {
    ev.preventDefault();
    guardarQuem(nome.getAttribute('data-quem'));
    irPara('meu');
    return;
  }
  var alvo = ev.target.closest('[data-ir]');
  if (alvo) {
    ev.preventDefault();
    irPara(alvo.getAttribute('data-ir'));
    return;
  }
  var troca = ev.target.closest('[data-trocar]');
  if (troca) {
    ev.preventDefault();
    guardarQuem('');
    irPara('inicio');
    return;
  }
  var alvoContato = ev.target.closest('[data-contato]');
  if (alvoContato) {
    ev.preventDefault();
    contatoPara = alvoContato.getAttribute('data-contato');
    irPara('contato');
    return;
  }
  var limpar = ev.target.closest('[data-limpar]');
  if (limpar) {
    ev.preventDefault();
    contatoPara = '';
    telaContato();
    return;
  }
  var link = ev.target.closest('a[href="#"]');
  if (link) { ev.preventDefault(); irPara(''); }
});

/* ---------- início ---------- */
(function iniciar() {
  var tela = (location.hash || '').replace('#', '');
  if (!tela) tela = quemSou() ? 'meu' : 'inicio';
  irPara(tela);
})();

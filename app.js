/* ==========================================================
   Consolidação — Lagoinha Três Corações
   ---------------------------------------------------------
   O site é só a tela. Todos os dados vivem na planilha do
   Google, e a conversa com ela é feita pelo Apps Script.
   ========================================================== */

/* endereço do Apps Script, terminado em /exec */
var API = 'https://script.google.com/macros/s/AKfycbwwD9rsVYTLNQBD9KdJTDbooKCROIVOpkkBNONGhMoYr8HTUNe2NddvTHUkIKSFN28-/exec';

var app = document.getElementById('app');
var seq = 0;

/* ---------- conversa com o Apps Script ----------
 * Usa fetch. A tag <script> (JSONP) é recusada em alguns
 * celulares porque o Google responde com um tipo de arquivo
 * que o Chrome bloqueia por segurança (nosniff).
 * O Apps Script libera CORS, então fetch funciona.
 * Se o fetch falhar, tenta JSONP como reserva.
 */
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
        throw new Error('Não consegui falar com a planilha. Verifique a internet. (' + (e && e.message ? e.message : 'erro') + ')');
      });
    });
}

/* reserva: JSONP, para navegador que recuse o fetch */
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

function soDigitos(t) { return String(t || '').replace(/\D/g, ''); }

function linkTel(tel) {
  var d = soDigitos(tel);
  if (!d) return esc(tel);
  if (d.length <= 11) d = '55' + d;
  return '<a href="https://wa.me/' + d + '" target="_blank" rel="noopener">' + esc(tel) + '</a>';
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

function irPara(tela) {
  if (!tela) { history.replaceState(null, '', location.pathname); telaPainel(); return; }
  history.replaceState(null, '', '#' + tela);
  if (tela === 'chegada') telaChegada();
  else if (tela === 'contato') telaContato();
  else telaPainel();
}

/* ---------- tela: painel ---------- */
function telaPainel() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('painel').then(function (d) {
    var h = '';

    h += '<h1>Painel</h1>';
    h += '<div class="sub">Visão geral do acompanhamento</div>';

    h += '<div class="cards">';
    h += cartao(d.total, 'Pessoas na lista', false);
    h += cartao(d.semContato, 'Aguardando contato', d.semContato > 0);
    h += cartao(d.atrasados, 'Passaram de 21 dias', d.atrasados > 0);
    h += cartao(d.acompanhamento, 'Em acompanhamento', false);
    h += cartao(d.retomar, 'Parados, retomar', d.retomar > 0);
    h += cartao(d.chegaramMes, 'Chegaram neste mês', false);
    h += '</div>';

    if (!d.pessoas || !d.pessoas.length) {
      h += '<div class="vazio">Ninguém na lista ainda.<br><br>' +
           'Toque em <b>+ Quem chegou</b> para incluir a primeira pessoa.</div>';
    } else {
      h += '<div class="tabela"><table><thead><tr>' +
           '<th>Pessoa</th><th class="oculto-mob">Culto</th>' +
           '<th>Situação</th><th class="oculto-mob">Último contato</th>' +
           '</tr></thead><tbody>';

      d.pessoas.forEach(function (p) {
        h += '<tr>';
        h += '<td><div class="nome">' + esc(p.nome) + '</div>' +
             (p.telefone ? '<div class="tel">' + linkTel(p.telefone) + '</div>' : '') + '</td>';
        h += '<td class="oculto-mob">' + esc(p.culto) +
             '<div class="tel">' + esc(p.dataCulto) + '</div></td>';
        h += '<td><span class="tag t' + p.urgencia + '">' + esc(p.situacao) + '</span>' +
             '<div class="tel">' + p.dias + ' dia' + (p.dias === 1 ? '' : 's') + '</div></td>';
        h += '<td class="oculto-mob">' + (p.ultimoContato
             ? esc(p.ultimoResultado) + '<div class="tel">' + esc(p.ultimoContato) + '</div>'
             : '<span class="tel">nenhum</span>') + '</td>';
        h += '</tr>';
      });

      h += '</tbody></table></div>';

      if (d.arquivados > 0) {
        h += '<div class="sub" style="margin-top:14px">' + d.arquivados +
             ' ficha(s) arquivada(s) após 90 dias — continuam na planilha.</div>';
      }
    }

    app.innerHTML = h;
    var el = document.getElementById('atualizado');
    if (el) el.textContent = 'Atualizado em ' + d.hoje;
  }).catch(erro);
}

function cartao(n, rotulo, alerta) {
  return '<div class="card' + (alerta ? ' alerta' : '') + '">' +
         '<div class="n">' + n + '</div>' +
         '<div class="l">' + rotulo + '</div></div>';
}

/* ---------- tela: chegada ---------- */
function telaChegada() {
  app.innerHTML = '<div class="carregando">Carregando…</div>';

  chamar('listas').then(function (l) {
    var h = '';
    h += '<h1>Quem chegou</h1>';
    h += '<div class="sub">Preencha no fim do culto. Leva menos de um minuto.</div>';
    h += '<div id="msg"></div>';
    h += '<div class="painel-form">';

    h += '<label for="nome">Nome completo</label>' +
         '<input id="nome" placeholder="Nome e sobrenome" autocomplete="name">';

    h += '<label for="telefone">Telefone / WhatsApp</label>' +
         '<input id="telefone" type="tel" inputmode="tel" placeholder="(35) 99999-0000" autocomplete="tel">';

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
         '<button class="btn btn-claro" data-ir="">Cancelar</button>' +
         '</div>';

    h += '</div>';
    h += '<a class="voltar" href="#">← voltar ao painel</a>';

    app.innerHTML = h;

    document.getElementById('enviar').onclick = function () {
      var b = this;
      var nome = document.getElementById('nome').value.trim();
      var telefone = document.getElementById('telefone').value.trim();

      if (!nome) return aviso('Informe o nome.', true);
      if (!telefone) return aviso('Informe o telefone.', true);

      b.disabled = true; b.textContent = 'Salvando…';

      chamar('chegada', {
        nome: nome,
        telefone: telefone,
        culto: document.getElementById('culto').value,
        dataCulto: document.getElementById('dataCulto').value,
        oQue: document.getElementById('oQue').value,
        observacao: document.getElementById('observacao').value,
        quem: document.getElementById('quem').value
      }).then(function () {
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

  chamar('listas').then(function (l) {
    var h = '';
    h += '<h1>Registrar contato</h1>';
    h += '<div class="sub">Escolha a pessoa e marque o que aconteceu.</div>';

    if (!l.nomes.length) {
      app.innerHTML = h + '<div class="vazio">Ninguém na lista ainda.</div>' +
        '<a class="voltar" href="#">← voltar ao painel</a>';
      return;
    }

    h += '<div id="msg"></div>';
    h += '<div class="painel-form">';

    h += '<label for="nome">Pessoa</label><select id="nome">' +
         '<option value="">selecione...</option>' + opcoes(l.nomes) + '</select>';

    h += '<label for="resultado">O que aconteceu</label><select id="resultado">' +
         '<option value="">selecione...</option>' + opcoes(l.resultados) + '</select>';

    h += '<label for="observacao">Observação (opcional)</label>' +
         '<textarea id="observacao" placeholder="Ex.: pediu oração, está viajando, volta no próximo culto"></textarea>';

    h += '<label for="quem">Quem registrou</label><select id="quem">' +
         '<option value="">selecione...</option>' + opcoes(l.equipe) + '</select>';

    h += '<div class="acoes-form">' +
         '<button class="btn btn-laranja" id="enviar">Registrar</button>' +
         '<button class="btn btn-claro" data-ir="">Cancelar</button>' +
         '</div>';

    h += '</div>';
    h += '<a class="voltar" href="#">← voltar ao painel</a>';

    app.innerHTML = h;

    document.getElementById('enviar').onclick = function () {
      var b = this;
      var nome = document.getElementById('nome').value;
      var resultado = document.getElementById('resultado').value;

      if (!nome) return aviso('Escolha a pessoa.', true);
      if (!resultado) return aviso('Escolha o que aconteceu.', true);

      b.disabled = true; b.textContent = 'Salvando…';

      chamar('contato', {
        nome: nome,
        resultado: resultado,
        observacao: document.getElementById('observacao').value,
        quem: document.getElementById('quem').value
      }).then(function () {
        aviso('Contato registrado.', false);
        document.getElementById('nome').value = '';
        document.getElementById('resultado').value = '';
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

/* ---------- auxiliares de tela ---------- */
function aviso(texto, ehErro) {
  var el = document.getElementById('msg');
  if (!el) return;
  el.innerHTML = '<div class="msg ' + (ehErro ? 'erro' : 'ok') + '">' + esc(texto) + '</div>';
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function erro(e) {
  app.innerHTML = '<div class="vazio"><b>Não consegui carregar.</b><br><br>' +
    esc(e && e.message ? e.message : e) +
    '<br><br><a href="#" onclick="location.reload();return false;">tentar de novo</a></div>';
}

/* ---------- navegação ---------- */
document.addEventListener('click', function (ev) {
  var alvo = ev.target.closest('[data-ir]');
  if (alvo) {
    ev.preventDefault();
    irPara(alvo.getAttribute('data-ir'));
    return;
  }
  var link = ev.target.closest('a[href="#"]');
  if (link) { ev.preventDefault(); irPara(''); }
});

/* ---------- início ---------- */
(function iniciar() {
  var tela = (location.hash || '').replace('#', '');
  if (tela === 'chegada' || tela === 'contato') irPara(tela);
  else telaPainel();
})();

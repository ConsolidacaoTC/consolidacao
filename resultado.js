/* ==========================================================
   Ajustes de formulário — carregado depois de app.js
   NÃO move elementos do DOM: só troca opções e rótulos.
   1) Contato: lista oficial de Resultado + campo livre no "Outro"
   2) Quem chegou: inclui a opção "Só pediu oração"
   ========================================================== */

var RESULTADOS_CONTATO = [
  'Falei com a pessoa — segue o percurso',
  'Já está em acompanhamento',
  'Chamei e ainda não respondeu',
  'Liguei e não atendeu',
  'Não tem telefone na ficha',
  'Telefone inválido',
  'Pediu para não ser contatado',
  'Outro'
];

var O_QUE_ACONTECEU = [
  'Aceitou Jesus',
  'Reconciliação',
  'Transferência de outra igreja',
  'Só visitou',
  'Só pediu oração',
  'Outro'
];

(function () {
  function opcoesHtml(lista, selecionado) {
    var h = '<option value="">selecione...</option>';
    lista.forEach(function (r) {
      h += '<option value="' + r.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"' +
           (r === selecionado ? ' selected' : '') + '>' + r + '</option>';
    });
    return h;
  }

  function trocarOpcoes(sel, lista) {
    var atual = sel.value;
    sel.innerHTML = opcoesHtml(lista, atual);
    if (atual) sel.value = atual;
  }

  /* ---------- 1. tela de contato ---------- */
  function mostrarCampo(mostrar) {
    var obs = document.getElementById('observacao');
    var rot = document.querySelector('label[for="observacao"]');
    var d = mostrar ? '' : 'none';
    if (rot) rot.style.display = d;
    if (obs) obs.style.display = d;
  }

  function ajustarContato() {
    var sel = document.getElementById('resultado');
    if (!sel) return;

    if (sel.getAttribute('data-ok') !== '1') {
      sel.setAttribute('data-ok', '1');
      trocarOpcoes(sel, RESULTADOS_CONTATO);

      var rotRes = document.querySelector('label[for="resultado"]');
      if (rotRes) rotRes.textContent = 'Resultado';

      var rotObs = document.querySelector('label[for="observacao"]');
      if (rotObs) rotObs.textContent = 'Descreva o que aconteceu';

      var obs = document.getElementById('observacao');
      if (obs) obs.setAttribute('placeholder', 'Escreva com suas palavras o que aconteceu');

      sel.addEventListener('change', function () {
        mostrarCampo(sel.value === 'Outro');
      });
    }

    mostrarCampo(sel.value === 'Outro');
  }

  /* ---------- 2. tela quem chegou ---------- */
  function ajustarChegada() {
    var sel = document.getElementById('oQue');
    if (!sel || sel.getAttribute('data-ok') === '1') return;
    sel.setAttribute('data-ok', '1');
    trocarOpcoes(sel, O_QUE_ACONTECEU);
  }

  function ajustar() {
    ajustarContato();
    ajustarChegada();
  }

  var alvo = document.getElementById('app') || document.body;
  new MutationObserver(ajustar).observe(alvo, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', ajustar);
  ajustar();
})();

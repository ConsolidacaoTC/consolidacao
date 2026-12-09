/* ==========================================================
   Resultado do contato — lista oficial + campo livre no "Outro"
   Carregado depois de app.js. NÃO move elementos do DOM:
   apenas troca as opções, o rótulo e mostra/esconde o campo
   de descrição que o app.js já criou.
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

(function () {
  function montarOpcoes(sel) {
    var atual = sel.value;
    var h = '<option value="">selecione...</option>';
    RESULTADOS_CONTATO.forEach(function (r) {
      h += '<option value="' + r.replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '">' + r + '</option>';
    });
    sel.innerHTML = h;
    if (atual) sel.value = atual;
  }

  function mostrarCampo(mostrar) {
    var obs = document.getElementById('observacao');
    var rot = document.querySelector('label[for="observacao"]');
    var d = mostrar ? '' : 'none';
    if (rot) rot.style.display = d;
    if (obs) obs.style.display = d;
  }

  function ajustar() {
    var sel = document.getElementById('resultado');
    if (!sel) return;

    if (sel.getAttribute('data-ok') !== '1') {
      sel.setAttribute('data-ok', '1');
      montarOpcoes(sel);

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

  var alvo = document.getElementById('app') || document.body;
  new MutationObserver(ajustar).observe(alvo, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', ajustar);
  ajustar();
})();

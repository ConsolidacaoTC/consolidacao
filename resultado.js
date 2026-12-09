/* ==========================================================
   Resultado do contato — lista oficial + campo livre no "Outro"
   Carregado depois de app.js. Ajusta apenas a tela de contato.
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

  /* esconde o campo de observação até escolher "Outro" */
  function prepararBloco(sel) {
    var obs = document.getElementById('observacao');
    if (!obs) return;
    var bloco = document.getElementById('bloco-obs');
    if (!bloco) {
      bloco = document.createElement('div');
      bloco.id = 'bloco-obs';
      obs.parentNode.insertBefore(bloco, obs);
      var rotulo = obs.previousElementSibling;
      if (rotulo && rotulo.tagName === 'LABEL') bloco.appendChild(rotulo);
      bloco.appendChild(obs);
      obs.setAttribute('placeholder', 'Escreva com suas palavras o que aconteceu');
      if (rotulo) rotulo.textContent = 'Descreva o que aconteceu';
    }
    bloco.style.display = (sel.value === 'Outro') ? 'block' : 'none';
  }

  function ajustar() {
    var sel = document.getElementById('resultado');
    if (!sel || sel.getAttribute('data-ok') === '1') {
      if (sel) prepararBloco(sel);
      return;
    }
    sel.setAttribute('data-ok', '1');
    montarOpcoes(sel);
    prepararBloco(sel);
    sel.addEventListener('change', function () { prepararBloco(sel); });
    /* o rotulo do campo passa a ser o mesmo da planilha: Resultado */
    var rot = document.querySelector('label[for="resultado"]');
    if (rot) rot.textContent = 'Resultado';
  }

  /* a tela é redesenhada a cada navegação: observa o container */
  var alvo = document.getElementById('app') || document.body;
  new MutationObserver(ajustar).observe(alvo, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', ajustar);
  ajustar();

  /* ao enviar: só manda texto livre quando for "Outro" */
  document.addEventListener('click', function (ev) {
    var b = ev.target;
    if (!b || b.id !== 'enviar') return;
    var sel = document.getElementById('resultado');
    var obs = document.getElementById('observacao');
    if (!sel) return;
    if (sel.value === 'Outro') {
      if (obs && !obs.value.trim()) {
        ev.stopPropagation();
        ev.preventDefault();
        var msg = document.getElementById('msg');
        if (msg) msg.innerHTML = '<div class="msg erro">Escreva o que aconteceu no campo de descrição.</div>';
        return;
      }
    } else if (obs) {
      obs.value = '';
    }
  }, true);
})();

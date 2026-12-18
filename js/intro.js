/* Intro de portada: tres bandas de ondas (amarillo, rojo, marino) suben, el sello de la academia cae y vuela al logo de la cabecera. Se ve una vez por visita y se salta con un clic o una tecla. */
(function () {
  var raiz = document.documentElement;
  var intro = document.getElementById('intro');
  if (!intro || !raiz.classList.contains('con-intro')) return;
  clearTimeout(window.__introSeguro);

  var bandas = [].slice.call(intro.querySelectorAll('.banda'));
  var sello = intro.querySelector('.intro-sello');
  var anillo = intro.querySelector('.intro-anillo');
  var logo = document.querySelector('.cabecera .marca img');
  var acabado = false, anims = [];

  function anima(el, kf, op) { var a = el.animate(kf, op); anims.push(a); return a; }

  function fin() {
    if (acabado) return;
    acabado = true;
    anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    raiz.classList.remove('con-intro');
    intro.remove();
    document.removeEventListener('keydown', fin);
  }
  intro.addEventListener('click', fin);
  window.addEventListener('pageshow', function (e) { if (e.persisted) fin(); });
  document.addEventListener('keydown', fin);

  var subir = 'cubic-bezier(.7,0,.2,1)';
  // 1. Las bandas suben una tras otra
  bandas.forEach(function (b, i) {
    anima(b, [{ transform: 'translateY(calc(100% + 80px))' }, { transform: 'translateY(0)' }],
      { duration: 480, delay: i * 620, easing: subir, fill: 'both' });
  });
  var tSello = (bandas.length - 1) * 620 + 280;

  // 2. El sello cae y estampa
  anima(sello, [
    { transform: 'translate(-50%,-50%) scale(1.8) rotate(-60deg)', opacity: 0 },
    { transform: 'translate(-50%,-50%) scale(.92) rotate(4deg)', opacity: 1, offset: .8 },
    { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 }
  ], { duration: 520, delay: tSello, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
  anima(anillo, [
    { transform: 'translate(-50%,-50%) scale(.9)', opacity: .5 },
    { transform: 'translate(-50%,-50%) scale(1.6)', opacity: 0 }
  ], { duration: 700, delay: tSello + 280, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' });


  // 3. Salida: el sello vuela al logo y las bandas se van hacia arriba
  var tSalida = tSello + 950;
  setTimeout(function () {
    if (acabado) return;
    intro.classList.add('saliendo');
    if (logo) {
      // Se mide el icono (no el círculo crema) para que aterrice con el tamaño exacto del logo de la cabecera
      var img = sello.querySelector('img');
      var r = logo.getBoundingClientRect(), s = img.getBoundingClientRect();
      var dx = r.left + r.width / 2 - (s.left + s.width / 2);
      var dy = r.top + r.height / 2 - (s.top + s.height / 2);
      var k = r.width / s.width;
      anima(sello, [
        { transform: 'translate(-50%,-50%) scale(1) rotate(0)', backgroundColor: 'rgba(251,245,234,1)' },
        { backgroundColor: 'rgba(251,245,234,0)', offset: .45 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(' + k + ') rotate(360deg)', backgroundColor: 'rgba(251,245,234,0)' }
      ], { duration: 760, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
    }
    bandas.slice().reverse().forEach(function (b, i) {
      anima(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(calc(-100% - 80px))' }],
        { duration: 620, delay: i * 120, easing: subir, fill: 'both' });
    });
    setTimeout(fin, 800);
  }, tSalida);
})();

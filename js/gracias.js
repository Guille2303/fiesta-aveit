/* Página de inscripción confirmada: arma el texto con los datos guardados al enviar el formulario. */
(function(){
  'use strict';
  var $ = function(s){ return document.querySelector(s); };
  var ya = location.hash === '#ya';
  var d = null;
  try{ d = JSON.parse(sessionStorage.getItem('aveit-inscripcion') || 'null'); }catch(e){}
  if(!ya && !d){ location.replace('index.html'); return; }

  var reducir = false;
  try{ reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  // Texto según el caso
  var primerNombre = d && d.nombre ? String(d.nombre).trim().split(/\s+/)[0] : '';
  if(ya){
    $('#g-eyebrow').textContent = 'Ya estabas anotado/a';
    $('#g-t1').textContent = 'Tu lugar ya está';
    $('#g-t2').textContent = 'reservado';
    $('#g-sub').textContent = 'El formulario se puede enviar una sola vez por socio. Si algo cambió, avisanos por WhatsApp.';
    var cv = $('#confetti'); if(cv) cv.remove();          // sin festejo: ya lo vivió
  } else {
    $('#g-sub').textContent = (primerNombre ? 'Gracias, ' + primerNombre + '. ' : '') + 'Te esperamos el viernes 4 de diciembre en la sede.';
  }
  document.title = (ya ? 'Tu lugar está reservado' : 'Ya estás adentro') + ' · Fiesta AVEIT';

  // Título letra por letra
  function letras(el, offset){
    var texto = el.textContent; el.textContent = '';
    for(var i = 0; i < texto.length; i++){
      var s = document.createElement('span');
      if(texto[i] === ' '){ s.className = 'esp'; }
      else { s.className = 'l'; s.style.setProperty('--i', offset + i); s.textContent = texto[i]; }
      s.setAttribute('aria-hidden', 'true');
      el.appendChild(s);
    }
    return texto.length;
  }
  var h1 = $('#g-titulo');
  h1.setAttribute('aria-label', $('#g-t1').textContent + ' ' + $('#g-t2').textContent);
  var n1 = letras($('#g-t1'), 0); letras($('#g-t2'), n1 + 2);

  // Cuenta regresiva hasta el 4 de diciembre de 2026
  var hoy = new Date(); hoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  var dias = Math.round((new Date(2026, 11, 4) - hoy) / 864e5);
  var cuenta = $('#cuenta'), num = $('#dias'), txt = $('#dias-txt');
  if(dias >= 0){
    cuenta.hidden = false;
    if(dias === 0){ num.textContent = '¡Hoy!'; txt.textContent = 'es la fiesta'; }
    else {
      txt.textContent = dias === 1 ? 'día para la fiesta' : 'días para la fiesta';
      if(reducir){ num.textContent = dias; }
      else {
        var ini = null, dur = 1400, espera = 1900;
        num.textContent = '0';
        var paso = function(t){
          if(ini === null) ini = t;
          var p = Math.min(1, Math.max(0, (t - ini - espera) / dur));
          num.textContent = Math.round(dias * (1 - Math.pow(1 - p, 3)));
          if(p < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      }
    }
  }

  // Resumen
  if(d){
    var filas = [['Nombre', d.nombre], ['Grupo viajero', d.grupo], ['Entrada', d.entrada], ['Alimentación', d.comida]];
    if(d.acompanante === 'Sí' && d.acompanantes && d.acompanantes.length){
      filas.push(['Acompañantes', d.acompanantes.map(function(g){ return g.nombre + ' (' + g.comida + ')'; }).join(', ')]);
      $('#paso-acomp').hidden = false;
    } else {
      filas.push(['Acompañante', d.acompanante === 'No' ? 'No' : 'Lo confirma más adelante']);
    }
    filas.push(['Primera cuota', 'Comprobante cargado']);
    var dl = $('#datos');
    filas.forEach(function(f){
      var dt = document.createElement('dt'); dt.textContent = f[0];
      var dd = document.createElement('dd'); dd.textContent = f[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
    $('#resumen').hidden = false;
    var copiar = $('#copiar');
    copiar.addEventListener('click', function(){
      var texto = 'Inscripción Fiesta AVEIT · 4 de diciembre\n' + filas.map(function(f){ return f[0] + ': ' + f[1]; }).join('\n');
      var listo = function(ok){ copiar.textContent = ok ? 'Copiado' : 'Copiá manualmente'; setTimeout(function(){ copiar.textContent = 'Copiar resumen'; }, 2000); };
      try{ navigator.clipboard.writeText(texto).then(function(){ listo(true); }, function(){ listo(false); }); }catch(e){ listo(false); }
    });
  }
})();

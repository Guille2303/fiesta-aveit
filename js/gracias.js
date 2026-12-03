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
  if(ya){
    $('#g-eyebrow').textContent = 'Ya estabas anotado/a';
    $('#g-t1').textContent = 'Tu lugar ya está';
    $('#g-t2').textContent = 'reservado';
    $('#g-sub').textContent = 'El formulario se puede enviar una sola vez por persona. Si querés sumar a tu acompañante, se puede anotar con el botón de abajo. Para otro cambio, avisanos por WhatsApp.';
    $('#link-acomp').hidden = false;
    $('#g-titulo').style.whiteSpace = 'normal';
    var cv = $('#confetti'); if(cv) cv.remove();          // sin festejo: ya lo vivió
  } else {
    $('#g-sub').textContent = 'Empezá a preparar el outfit, avisale a tus amigos y nos vemos en diciembre.';
  }
  document.title = (ya ? 'Tu lugar está reservado' : 'Ya sos parte') + ' · Fiesta AVEIT';

  // Título letra por letra
  function letras(el, offset){
    var texto = Array.from(el.textContent); el.textContent = '';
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

  // Cuenta regresiva hasta las 21:00 (hora de Argentina) del 5 de diciembre de 2026
  var META = Date.UTC(2026, 11, 6, 0, 0, 0);
  var cuenta = $('#cuenta');
  function dos(n){ return n < 10 ? '0' + n : String(n); }
  function partes(ms){
    var s = Math.floor(ms / 1000);
    return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  }
  function pintar(p){
    $('#c-d').textContent = dos(p.d); $('#c-h').textContent = dos(p.h);
    $('#c-m').textContent = dos(p.m); $('#c-s').textContent = dos(p.s);
  }
  function marcha(){
    var resto = META - Date.now();
    if(resto <= 0){ hoy(resto); return; }
    pintar(partes(resto));
    setTimeout(marcha, 1000 - (Date.now() % 1000));   // sigue el reloj, sin acumular atraso
  }
  function hoy(resto){
    if(resto < -864e5){ cuenta.hidden = true; return; }
    cuenta.textContent = '';
    var p = document.createElement('p'); p.className = 'cuenta-hoy'; p.textContent = '¡Hoy es la fiesta!';
    cuenta.appendChild(p);
  }
  var restoInicial = META - Date.now();
  if(restoInicial <= -864e5){ cuenta.hidden = true; }
  else if(restoInicial <= 0){ cuenta.hidden = false; hoy(restoInicial); }
  else {
    cuenta.hidden = false;
    if(reducir){ marcha(); }
    else {
      // Los números suben desde cero hasta el tiempo que falta y después siguen en vivo
      pintar({ d: 0, h: 0, m: 0, s: 0 });
      var ini = null, espera = 1900, dur = 1500;
      var subir = function(t){
        if(ini === null) ini = t;
        var p = Math.min(1, Math.max(0, (t - ini - espera) / dur));
        var f = 1 - Math.pow(1 - p, 3), r = partes(META - Date.now());
        pintar({ d: Math.round(r.d * f), h: Math.round(r.h * f), m: Math.round(r.m * f), s: Math.round(r.s * f) });
        if(p < 1) requestAnimationFrame(subir); else marcha();
      };
      requestAnimationFrame(subir);
    }
  }

  // Resumen
  if(d){
    var esAcomp = d.tipo === 'Acompañante';
    var filas = [['Nombre', d.nombre], esAcomp ? ['Acompañás a', d.socio] : ['Grupo viajero', d.grupo], ['Horario de entrada', d.plan === 'Desde las 00:00' ? '00h' : '21h'], ['Alimentación', d.comida]];
    if(esAcomp){
      // el acompañante se anotó solo: no hay más datos de acompañantes
    } else if(d.acompanante === 'Sí' && d.acompanantes && d.acompanantes.length){
      filas.push(['Acompañantes', d.acompanantes.map(function(g){ return g.nombre + ' (' + g.comida + (g.plan ? ', ' + g.plan : '') + ')'; }).join(', ')]);
    } else {
      filas.push(['Acompañante', d.acompanante === 'No' ? 'No' : 'Lo confirma más adelante']);
      if(d.acompanante === 'Más adelante') $('#link-acomp').hidden = false;
    }
    var HOY = { 'Pago único': 60000, 'Desde las 00:00': 35000, '3 cuotas': 20000, '2 cuotas': 30000 };
    var plata = function(n){ return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
    if(d.plan && HOY[d.plan]){
      var pagado = HOY[d.plan];
      (d.acompanantes || []).forEach(function(g){ pagado += HOY[g.plan] || 0; });
      filas.splice(4, 0, ['Tu pago', d.plan]);
      if(d.formaPago === 'Sede'){
        filas.push(['Forma de pago', 'Pago en la sede']);
        filas.push(['A pagar en la sede', plata(pagado)]);
        var paso = $('#paso-pago');
        if(paso){ paso.textContent = ''; var b = document.createElement('b'); b.textContent = 'Lo abonás el día de la fiesta, en la sede.'; paso.appendChild(b); paso.appendChild(document.createTextNode(' Cualquier cosa te escribimos por WhatsApp.')); }
      } else {
        filas.push(['Transferido hoy', plata(pagado) + ' · comprobante cargado']);
      }
    } else {
      filas.push(['Pago', 'Comprobante cargado']);
    }
    var dl = $('#datos');
    filas.forEach(function(f){
      var dt = document.createElement('dt'); dt.textContent = f[0];
      var dd = document.createElement('dd'); dd.textContent = f[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
    $('#resumen').hidden = false;
    var copiar = $('#copiar');
    copiar.addEventListener('click', function(){
      var texto = 'Inscripción Fiesta AVEIT · 5 de diciembre\n' + filas.map(function(f){ return f[0] + ': ' + f[1]; }).join('\n');
      var listo = function(ok){ copiar.textContent = ok ? 'Copiado' : 'Copiá manualmente'; setTimeout(function(){ copiar.textContent = 'Copiar resumen'; }, 2000); };
      try{ navigator.clipboard.writeText(texto).then(function(){ listo(true); }, function(){ listo(false); }); }catch(e){ listo(false); }
    });
  }
})();

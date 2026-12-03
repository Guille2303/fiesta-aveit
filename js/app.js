// Fechas límite: se tachan solas cuando pasa el día (hora de Argentina)
(function(){
  var hoy;
  try{ hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Cordoba' }); }catch(e){ return; }
  Array.prototype.forEach.call(document.querySelectorAll('.limites li[data-hasta]'), function(li){
    if(hoy > li.getAttribute('data-hasta')) li.classList.add('pasada');
  });
})();

// Humor escondido: al tocar Video, Diploma o DJ aparece una frase debajo (vuelve a tocar para ocultarla)
(function(){
  Array.prototype.forEach.call(document.querySelectorAll('.prep .tap'), function(li){
    function alternar(){
      var txt = li.querySelector('.txt'), cur = txt.querySelector('.gracia');
      if(cur){ cur.remove(); li.setAttribute('aria-expanded', 'false'); return; }
      var s = document.createElement('small'); s.className = 'gracia'; s.textContent = li.getAttribute('data-gracia');
      txt.appendChild(s); li.setAttribute('aria-expanded', 'true');
    }
    li.addEventListener('click', alternar);
    li.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); alternar(); } });
  });
})();

(function(){
  var b = document.getElementById('verMas'); if(!b) return;
  b.addEventListener('click', function(){
    var open = b.getAttribute('aria-expanded') === 'true';
    Array.prototype.forEach.call(document.querySelectorAll('.prep .extra'), function(li){ li.hidden = open; });
    b.setAttribute('aria-expanded', open ? 'false' : 'true');
    b.textContent = open ? 'Ver más' : 'Ver menos';
  });
})();

(function(){
  'use strict';
  var MAX_ACOMPANANTES = 1; // un solo acompañante por socio
  // Total de la entrada y lo que se paga hoy (primera cuota). El servidor recalcula con la misma tabla.
  var PLANES = {
    'Pago único': { total: 60000, hoy: 60000, resto: [], nota: 'Pago único hasta el 03/12' },
    'Desde las 00:00': { total: 35000, hoy: 35000, resto: [], nota: 'Pago único hasta el 03/12' }, // entra después de las 00
    '3 cuotas': { total: 60000, hoy: 20000, resto: [[20000, '30/11'], [20000, '03/12']] },
    '2 cuotas': { total: 60000, hoy: 30000, resto: [[30000, '03/12']] } // la 1ª cuota de este plan equivale a la 2ª fecha límite y la 2ª a la 3ª
  };
  var plata = function(n){ return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var $ = function(s, r){ return (r||document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };
  var f = $('#f');
  var guests = [{nombre:'', whatsapp:'', comida:'', otra:'', plan:''}];
  var compData = '';

  function copyText(text, btn, label){
    var done = function(ok){ if(btn){ btn.textContent = ok ? 'Copiado' : 'Copiá manualmente'; setTimeout(function(){ btn.textContent = label; }, 2000); } };
    try{ navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ done(false); }); }catch(e){ done(false); }
  }
  var copyTimer = null;
  $('#copyAlias').addEventListener('click', function(){
    copyText('aveit.utn', this, 'Copiar');
    var m = $('#copyMsg'); m.textContent = 'Copiado. Ahora viene la parte en la que tu banco te pregunta si estás seguro.'; m.classList.add('on');
    clearTimeout(copyTimer); copyTimer = setTimeout(function(){ m.classList.remove('on'); }, 5000);
  });

  function val(name){ var c = $('input[name="'+name+'"]:checked', f); return c ? c.value : ''; }
  function setErr(key, msg){
    var w = $('[data-f="'+key+'"]'); if(!w) return;
    w.classList.toggle('invalid', !!msg);
    var e = $('.err', w); if(e) e.textContent = msg || '';
    var inp = $('input[type=text],input[type=tel],select', w);
    if(inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  // ¿Quién se inscribe? Socio (con su acompañante opcional) o acompañante que se anota solo
  function esAcomp(){ return val('tipo') === 'Acompañante'; }
  function aplicarTipo(){
    var t = val('tipo'), ac = t === 'Acompañante';
    $('#resto').hidden = !t;
    $$('.solo-socio').forEach(function(el){ el.hidden = ac; });
    $$('.solo-acomp').forEach(function(el){ el.hidden = !ac; });
    $('#guestsWrap').hidden = ac || val('acomp') !== 'Sí';
    $('#t-form').textContent = ac ? 'Sumate como acompañante' : 'Reservá tu lugar';
    resumenPago();
  }
  $$('input[name="tipo"]').forEach(function(i){
    i.addEventListener('change', function(){ setErr('tipo',''); aplicarTipo(); });
  });

  $('#whatsapp').addEventListener('input', function(){ setErr('whatsapp',''); });
  $('#socio').addEventListener('input', function(){ setErr('socio',''); });
  $('#grupo').addEventListener('input', function(){ this.value = this.value.replace(/\D/g,'').slice(0,2); });
  $$('input[name="comida"]').forEach(function(i){
    i.addEventListener('change', function(){ $('#comidaOtraWrap').hidden = val('comida') !== 'Otra'; });
  });

  // Comprobante: se reduce a imagen liviana antes de guardarlo
  $('#comp').addEventListener('change', function(){
    var file = this.files && this.files[0]; if(!file) return;
    setErr('comp','');
    if(!/^image\//.test(file.type)){ compData=''; setErr('comp','Subí una captura o foto (imagen) del comprobante.'); return; }
    var fr = new FileReader();
    fr.onload = function(){
      var img = new Image();
      img.onload = function(){
        var max = 1400, sc = Math.min(1, max/Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width*sc); c.height = Math.round(img.height*sc);
        var ctx = c.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,c.width,c.height); ctx.drawImage(img,0,0,c.width,c.height);
        var q = 0.8, out = c.toDataURL('image/jpeg', q);
        while(out.length > 190000 && q > 0.3){ q -= 0.1; out = c.toDataURL('image/jpeg', q); }
        if(out.length > 190000){ compData=''; setErr('comp','La imagen es muy pesada. Probá con una captura de pantalla.'); return; }
        compData = out;
        $('#compPrev').src = out; $('#compPrev').hidden = false;
        $('#compName').textContent = file.name; $('#compBtn').textContent = 'Cambiar';
      };
      img.onerror = function(){ compData=''; setErr('comp','No pudimos leer la imagen. Probá con otra.'); };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });

  // Acompañantes
  var OPCIONES = ['Sin restricciones','Vegetariano/a','Vegano/a','Celíaco/a','Otra'];
  function renderGuests(){
    var box = $('#guests'); box.innerHTML = '';
    guests.forEach(function(g, idx){
      var d = document.createElement('div'); d.className = 'guest'; d.dataset.i = idx;
      d.innerHTML =
        '<h3>Tu acompañante</h3>' +
        '<button type="button" class="rm" data-rm="'+idx+'">Quitar</button>' +
        '<div class="field" data-g="nombre"><label for="gn'+idx+'" class="req">Nombre y apellido</label>' +
        '<input type="text" id="gn'+idx+'" data-k="nombre" maxlength="80" autocomplete="off" placeholder="Nombre de tu acompañante"><p class="err" aria-live="polite"></p></div>' +
        '<div class="field" data-g="whatsapp"><label for="gw'+idx+'" class="req">WhatsApp</label>' +
        '<input type="tel" id="gw'+idx+'" data-k="whatsapp" maxlength="20" inputmode="tel" autocomplete="off" placeholder="351 123 4567"><p class="err" aria-live="polite"></p></div>' +
        '<div class="field" data-g="comida"><label for="gc'+idx+'" class="req">Alimentación</label>' +
        '<select id="gc'+idx+'" data-k="comida"><option value="">Elegí una opción</option>' +
        OPCIONES.map(function(o){ return '<option>'+o+'</option>'; }).join('') +
        '</select><p class="err" aria-live="polite"></p></div>' +
        '<div class="field" data-g="otra" '+(g.comida==='Otra'?'':'hidden')+'><label for="go'+idx+'" class="req">Contanos cuál</label>' +
        '<input type="text" id="go'+idx+'" data-k="otra" maxlength="120" autocomplete="off" placeholder="Alergia, intolerancia u otra"><p class="err" aria-live="polite"></p></div>' +
        '<div class="field" data-g="plan"><label for="gp'+idx+'" class="req">¿Cómo paga?</label>' +
        '<select id="gp'+idx+'" data-k="plan"><option value="">Elegí una opción</option>' +
        '<option value="Pago único">Pago único · $60.000</option><option value="Desde las 00:00">Desde las 00:00 · $35.000</option>' +
        '</select><p class="err" aria-live="polite"></p></div>';
      box.appendChild(d);
      ['nombre','whatsapp','comida','otra','plan'].forEach(function(k){ $('[data-k="'+k+'"]', d).value = g[k]; });
    });
  }
  $('#guests').addEventListener('input', function(e){
    var d = e.target.closest('.guest'); if(!d) return;
    var g = guests[+d.dataset.i], k = e.target.dataset.k; if(!k) return;
    g[k] = e.target.value;
    if(k === 'comida'){ $('[data-g="otra"]', d).hidden = g.comida !== 'Otra'; }
    if(k === 'plan'){ resumenPago(); var w = $('[data-g="plan"]', d); w.classList.remove('invalid'); $('.err', w).textContent = ''; }
  });
  $('#guests').addEventListener('click', function(e){
    var rm = e.target.closest('[data-rm]'); if(!rm) return;
    guests.splice(+rm.dataset.rm, 1);
    if(!guests.length){
      guests = [{nombre:'', whatsapp:'', comida:'', otra:'', plan:''}];
      var no = $('input[name="acomp"][value="No"]'); if(no) no.checked = true;
      $('#guestsWrap').hidden = true;
    }
    renderGuests(); resumenPago();
  });
  $$('input[name="acomp"]').forEach(function(i){
    i.addEventListener('change', function(){
      var yes = val('acomp') === 'Sí';
      $('#guestsWrap').hidden = !yes;
      if(yes && !$('#guests').children.length) renderGuests();
      resumenPago();
    });
  });

  // Arma el resumen de lo que se transfiere hoy: socio + cada acompañante
  function resumenPago(){
    var ul = $('#payLista'), total = 0, items = [];
    var ps = $('#plan').value;
    if(ps) items.push(['Vos · ' + ps, PLANES[ps].hoy, PLANES[ps].total, PLANES[ps].resto, PLANES[ps].nota]);
    if(!esAcomp() && val('acomp') === 'Sí'){
      guests.forEach(function(g, i){
        // Apenas elige las cuotas ya figura (con "Acompañante N"); cuando carga el nombre, se reemplaza por ese nombre
        if(g.plan) items.push([(g.nombre.trim() || 'Acompañante') + ' · ' + g.plan, PLANES[g.plan].hoy, PLANES[g.plan].total, PLANES[g.plan].resto, PLANES[g.plan].nota]);
      });
    }
    ul.textContent = '';
    if(!items.length){
      var v = document.createElement('li'); v.className = 'vacio'; v.textContent = 'Elegí cómo vas a pagar para ver el total.'; ul.appendChild(v);
    }
    items.forEach(function(it){
      total += it[1];
      var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'), sm = document.createElement('small');
      a.textContent = it[0]; b.textContent = plata(it[1]);
      var rest = it[3], nota = it[4];
      if($('#forma').value === 'Sede') nota = 'Lo abonás el día de la fiesta, en la sede'; // sin fecha límite
      if(nota && !(rest && rest.length)){ sm.textContent = nota; a.appendChild(sm); }
      if(rest && rest.length){
        sm.textContent = (rest.length === 1 ? 'Queda 1 cuota: ' : 'Quedan ' + rest.length + ' cuotas: ') +
          rest.map(function(r){ return plata(r[0]) + ' hasta el ' + r[1]; }).join(' · ');
        a.appendChild(sm);
      }
      li.appendChild(a); li.appendChild(b); ul.appendChild(li);
    });
    $('#payTotal').textContent = plata(total);
  }

  // Forma de pago: transferencia (con comprobante) o pago en la sede (sin comprobante, vale también para el acompañante)
  function aplicarForma(){
    var sede = $('#forma').value === 'Sede';
    $('#payTitulo').textContent = sede ? 'Resumen de lo que pagás en la sede' : 'Resumen de lo que transferís hoy';
    $('#payHint').textContent = sede ? 'Lo abonás el día de la fiesta, en la sede: no hace falta transferir ni subir comprobante. Esto vale también para tu acompañante.' : 'Hacé una sola transferencia por el total y subí el comprobante abajo.';
    $('#payAliasBox').hidden = sede; $('#copyMsg').hidden = sede;
    $('[data-f="comp"]').hidden = sede;
    resumenPago();
  }
  $('#forma').addEventListener('change', function(){ setErr('forma',''); aplicarForma(); });
  aplicarForma();
  $('#plan').addEventListener('change', function(){ setErr('plan',''); resumenPago(); });
  $('#guests').addEventListener('input', function(){ resumenPago(); });

  function validate(){
    var first = null, bad = function(key, msg){ setErr(key, msg); if(!first) first = $('[data-f="'+key+'"]'); };
    ['tipo','socio','nombre','grupo','whatsapp','comida','comidaOtra','acomp','plan','forma','comp'].forEach(function(k){ setErr(k,''); });
    if(!val('tipo')){ bad('tipo','Elegí una opción.'); first.scrollIntoView({behavior:'smooth', block:'center'}); return false; }
    var ac = esAcomp();
    if(ac && $('#socio').value.trim().length < 2) bad('socio','Escribí el nombre del socio al que acompañás.');
    if(!$('#nombre').value.trim()) bad('nombre','Escribí tu nombre y apellido.');
    if(!ac && !/^\d{1,2}$/.test($('#grupo').value)) bad('grupo','Escribí tu número de grupo (hasta 2 dígitos).');
    if(ac && $('#whatsapp').value.replace(/\D/g,'').length < 8) bad('whatsapp','Escribí un WhatsApp válido.');
    if(!val('comida')) bad('comida','Elegí una opción.');
    if(val('comida') === 'Otra' && !$('#comidaOtra').value.trim()) bad('comidaOtra','Contanos cuál es tu restricción.');
    if(!ac && !val('acomp')) bad('acomp','Elegí una opción.');
    if(!$('#plan').value) bad('plan','Elegí cómo vas a pagar.');
    if(!ac && val('acomp') === 'Sí'){
      $$('.guest').forEach(function(d, idx){
        var g = guests[idx];
        $$('[data-g]', d).forEach(function(w){ w.classList.remove('invalid'); $('.err', w).textContent=''; });
        var mark = function(k, msg){ var w = $('[data-g="'+k+'"]', d); w.classList.add('invalid'); $('.err', w).textContent = msg; if(!first) first = w; };
        if(!g.nombre.trim()) mark('nombre','Escribí el nombre de tu acompañante.');
        if(g.whatsapp.replace(/\D/g,'').length < 8) mark('whatsapp','Escribí un WhatsApp válido.');
        if(!g.comida) mark('comida','Elegí la alimentación.');
        if(!g.plan) mark('plan','Elegí cómo paga.');
        if(g.comida === 'Otra' && !g.otra.trim()) mark('otra','Contanos cuál.');
      });
    }
    if(!$('#forma').value) bad('forma','Elegí cómo vas a pagar.');
    if($('#forma').value === 'Transferencia' && !compData) bad('comp', $('#comp').files && $('#comp').files[0] ? 'La imagen no se pudo procesar. Probá con otra.' : 'Subí el comprobante de pago.');
    if(first){ first.scrollIntoView({behavior:'smooth', block:'center'}); return false; }
    return true;
  }

  function foodOf(c, otra){ return c === 'Otra' ? 'Otra: ' + otra.trim() : c; }
  function collect(){
    if(esAcomp()){
      return {
        tipo: 'Acompañante',
        nombre: $('#nombre').value.trim(),
        whatsapp: $('#whatsapp').value.trim(),
        socio: $('#socio').value.trim(),
        entrada: $('#plan').value === 'Desde las 00:00' ? 'Desde las 00:00' : 'Desde el inicio',
        comida: foodOf(val('comida'), $('#comidaOtra').value),
        plan: $('#plan').value,
        formaPago: $('#forma').value
      };
    }
    var ac = val('acomp');
    return {
      tipo: 'Socio',
      nombre: $('#nombre').value.trim(),
      grupo: $('#grupo').value,
      entrada: $('#plan').value === 'Desde las 00:00' ? 'Desde las 00:00' : 'Desde el inicio', // 21:00 salvo el plan que entra después de las 00
      comida: foodOf(val('comida'), $('#comidaOtra').value),
      plan: $('#plan').value,
      formaPago: $('#forma').value,
      acompanante: ac,
      acompanantes: ac === 'Sí' ? guests.map(function(g){ return { nombre: g.nombre.trim(), whatsapp: g.whatsapp.trim(), comida: foodOf(g.comida, g.otra), plan: g.plan }; }) : []
    };
  }
  var GRACIAS = 'gracias.html';
  function irAGracias(d){ try{ sessionStorage.setItem('aveit-inscripcion', JSON.stringify(d)); }catch(e){} location.assign(GRACIAS); }
  function irAYa(){ location.assign(GRACIAS + '#ya'); }

  /* Configuración */
  var ENDPOINT = "https://script.google.com/macros/s/AKfycbyOAKIp26MJLThm6QOxUFtVD_gnrvGnN8DNfIbqSHbXUK5o1LQQoglWv6ANs1Wx_PIl/exec";
  /* MODO_PRUEBA = true permite enviar muchas veces. Poner false antes de compartir el enlace. */
  var MODO_PRUEBA = false;
  var KEY = 'aveit-inscripto';
  var TIMEOUT_MS = 30000;

  function remember(){ if(MODO_PRUEBA) return; try{ localStorage.setItem(KEY,'1'); }catch(e){} }

  async function send(payload){
    var ctrl = new AbortController(), t = setTimeout(function(){ ctrl.abort(); }, TIMEOUT_MS);
    try{
      var res = await fetch(ENDPOINT, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload), signal: ctrl.signal });
      return await res.json();
    } finally { clearTimeout(t); }
  }

  var sending = false;
  f.addEventListener('submit', async function(e){
    e.preventDefault();
    if(sending) return;
    $('#sendError').hidden = true;
    if(!validate()) return;
    var btn = $('#send'); sending = true; btn.disabled = true; btn.textContent = 'Enviando…';
    var data = collect(), result = null;
    try{
      result = await send(Object.assign({}, data, { comprobante: data.formaPago === 'Sede' ? '' : compData, modoPrueba: MODO_PRUEBA, web: $('#web').value }));
    }catch(err){ result = null; }
    if(result && result.duplicate){ remember(); irAYa(); return; }
    if(result && result.ok){ if(result.socio) data.socio = result.socio; remember(); irAGracias(data); return; }
    sending = false; btn.disabled = false; btn.textContent = 'Confirmar inscripción';
    if(result && (result.error === 'socio' || result.error === 'cupo')){
      setErr('socio', result.error === 'socio'
        ? 'No encontramos a ese socio entre los inscriptos. Revisá que esté escrito como se anotó (nombre y apellido) o pedile que se inscriba primero.'
        : 'Ese socio ya tiene un acompañante anotado. Si es un error, avisanos por WhatsApp.');
      $('[data-f="socio"]').scrollIntoView({behavior:'smooth', block:'center'});
      return;
    }
    var msg = $('#sendError'); msg.hidden = false; msg.scrollIntoView({behavior:'smooth', block:'center'});
  });

  if(location.hash === '#acompanante'){
    var r = $('input[name="tipo"][value="Acompañante"]'); if(r){ r.checked = true; }
  } else {
    try{ if(!MODO_PRUEBA && localStorage.getItem(KEY)){ irAYa(); return; } }catch(e){}
  }
  aplicarTipo();
})();

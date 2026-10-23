/*
 * Aplausos al confirmar la inscripción, generados con Web Audio (sin archivos de sonido).
 * Cada persona aplaude con su propio ritmo; cada palma es un golpe corto y "hueco" (resonancia de manos),
 * repartido entre izquierda y derecha y con eco de salón.
 * Si el navegador bloquea el audio hasta que la persona toque la pantalla, suena con el primer toque (hasta 15 s).
 */
(function(){
  'use strict';
  if(location.hash === '#ya') return;
  var AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return;
  var ctx;
  try{ ctx = new AC(); }catch(e){ return; }
  var sono = false;

  function azar(a, b){ return a + Math.random() * (b - a); }

  // Una palma: ruido filtrado por una resonancia (como el aire atrapado entre las manos) + un golpe grave suave.
  function palma(izq, der, t0, amp, sr){
    var n = izq.length, ini = Math.floor(t0 * sr);
    var f0 = azar(900, 2600), q = azar(1.6, 3.2);
    var w = 2 * Math.PI * f0 / sr, alfa = Math.sin(w) / (2 * q);
    var a0 = 1 + alfa, b0 = alfa / a0, b2 = -alfa / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - alfa) / a0;
    var len = Math.floor(sr * azar(0.035, 0.085));
    var pan = Math.random(), gl = Math.cos(pan * Math.PI / 2), gr = Math.sin(pan * Math.PI / 2);
    var x1 = 0, x2 = 0, y1 = 0, y2 = 0, fb = azar(120, 220) * 2 * Math.PI / sr;
    for(var i = 0; i < len && ini + i < n; i++){
      var x = Math.random() * 2 - 1;
      var y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      var env = Math.exp(-i / (len * 0.22));
      var v = (y * 3.2 + Math.sin(fb * i) * 0.35 * Math.exp(-i / (len * 0.12))) * env * amp;
      izq[ini + i] += v * gl; der[ini + i] += v * gr;
    }
  }

  function armar(){
    var sr = ctx.sampleRate, dur = 6.5, n = Math.floor(sr * dur);
    var buf = ctx.createBuffer(2, n, sr), izq = buf.getChannelData(0), der = buf.getChannelData(1);
    // 36 personas, cada una con su ritmo (3 a 5 palmas por segundo), entrando de a poco y yéndose al final
    for(var p = 0; p < 36; p++){
      var entra = azar(0, 1.4), sale = azar(4.2, 6.0), paso = 1 / azar(3, 5), t = entra + azar(0, paso);
      var fuerza = azar(0.5, 1);
      while(t < sale){
        var fade = t < entra + 0.4 ? (t - entra) / 0.4 : (t > sale - 1.2 ? Math.max(0, (sale - t) / 1.2) : 1);
        palma(izq, der, t, fuerza * fade * azar(0.6, 1), sr);
        t += paso * azar(0.88, 1.12);
      }
    }
    var pico = 0, i;
    for(i = 0; i < n; i++){ var a = Math.max(Math.abs(izq[i]), Math.abs(der[i])); if(a > pico) pico = a; }
    if(pico > 0){ for(i = 0; i < n; i++){ izq[i] = izq[i] / pico * 0.85; der[i] = der[i] / pico * 0.85; } }
    return buf;
  }

  // Eco de salón: ruido que se apaga solo
  function eco(){
    var sr = ctx.sampleRate, len = Math.floor(sr * 1.3), ir = ctx.createBuffer(2, len, sr);
    for(var c = 0; c < 2; c++){
      var d = ir.getChannelData(c);
      for(var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return ir;
  }

  function aplaudir(){
    if(sono || ctx.state !== 'running') return;
    sono = true;
    var src = ctx.createBufferSource(), seco = ctx.createGain(), mojado = ctx.createGain(), conv = ctx.createConvolver();
    var pasaAltos = ctx.createBiquadFilter(), pasaBajos = ctx.createBiquadFilter(), vol = ctx.createGain();
    src.buffer = armar(); conv.buffer = eco();
    pasaAltos.type = 'highpass'; pasaAltos.frequency.value = 180;
    pasaBajos.type = 'lowpass'; pasaBajos.frequency.value = 7000;
    seco.gain.value = 0.8; mojado.gain.value = 0.35; vol.gain.value = 0.5;
    src.connect(seco); src.connect(conv); conv.connect(mojado);
    seco.connect(pasaAltos); mojado.connect(pasaAltos);
    pasaAltos.connect(pasaBajos); pasaBajos.connect(vol); vol.connect(ctx.destination);
    src.start();
    document.documentElement.setAttribute('data-aplausos', 'sonando');
  }

  var gestos = ['pointerdown', 'touchstart', 'keydown'];
  function alToque(){
    gestos.forEach(function(g){ document.removeEventListener(g, alToque, true); });
    ctx.resume().then(aplaudir, function(){});
  }
  gestos.forEach(function(g){ document.addEventListener(g, alToque, true); });
  setTimeout(function(){ gestos.forEach(function(g){ document.removeEventListener(g, alToque, true); }); }, 15000);

  // Intento directo (funciona si el navegador ya permite audio en este sitio)
  ctx.resume().then(aplaudir, function(){});
  if(ctx.state === 'running') aplaudir();
})();

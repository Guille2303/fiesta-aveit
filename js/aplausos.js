/*
 * Aplausos al confirmar la inscripción. Se generan con Web Audio (sin archivos de sonido).
 * Si el navegador bloquea el audio hasta que la persona toque la pantalla, suena con el primer toque (hasta 15 s).
 */
(function(){
  'use strict';
  if(location.hash === '#ya') return;
  var AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return;
  var ctx;
  try{ ctx = new AC(); }catch(e){ return; }
  var sonó = false;

  function armar(){
    var sr = ctx.sampleRate, dur = 6, n = Math.floor(sr * dur);
    var buf = ctx.createBuffer(1, n, sr), data = buf.getChannelData(0);
    function palma(t0, amp){
      var len = Math.floor(sr * (0.018 + Math.random() * 0.03)), ini = Math.floor(t0 * sr), lp = 0;
      for(var i = 0; i < len && ini + i < n; i++){
        var x = Math.random() * 2 - 1;
        lp += 0.5 * (x - lp);
        data[ini + i] += (x - lp * 0.35) * Math.pow(1 - i / len, 3) * amp;
      }
    }
    // Cuántas palmas por segundo según el momento: sube rápido, se sostiene y se apaga
    function ritmo(t){
      if(t < 0.8) return 70 * (t / 0.8);
      if(t < 3.6) return 70 + Math.sin(t * 7) * 12;
      return Math.max(0, 70 * (1 - (t - 3.6) / 2.4));
    }
    for(var t = 0; t < dur - 0.1; t += 0.001){
      if(Math.random() < ritmo(t) * 0.001) palma(t, 0.18 + Math.random() * 0.45);
    }
    var pico = 0, i;
    for(i = 0; i < n; i++){ var a = Math.abs(data[i]); if(a > pico) pico = a; }
    if(pico > 0){ for(i = 0; i < n; i++) data[i] = data[i] / pico * 0.8; }
    return buf;
  }

  function aplaudir(){
    if(sonó || ctx.state !== 'running') return;
    sonó = true;
    var src = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), vol = ctx.createGain();
    src.buffer = armar();
    filtro.type = 'lowpass'; filtro.frequency.value = 5200;
    vol.gain.value = 0.55;
    src.connect(filtro); filtro.connect(vol); vol.connect(ctx.destination);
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

/*
 * Confeti dorado y marfil. Dos efectos:
 *  - lluvia: papelitos que caen despacio (entrada de la página)
 *  - fiesta: cañones desde las dos esquinas de abajo y después lluvia (inscripción confirmada)
 * Se activa solo según data-auto del canvas (#confetti). Se desactiva con "reducir movimiento".
 */
(function(){
  'use strict';
  var cv = document.getElementById('confetti');
  if(!cv) return;
  try{ if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ cv.remove(); return; } }catch(e){}

  var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var COLORES = ['#dcc391','#f5ede1','#c9a96a','#e9d9b5','#a8936a','#7a2a42'];
  var piezas = [], corriendo = false, ultimo = 0, pendientes = 0;

  function medir(){ W = window.innerWidth; H = window.innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  medir(); window.addEventListener('resize', medir);

  function azar(a, b){ return a + Math.random() * (b - a); }

  function nueva(o){
    var forma = Math.random();
    piezas.push({
      x: o.x, y: o.y, vx: o.vx, vy: o.vy, g: o.g || 0, roce: o.roce || 1, tope: o.tope || 99,
      w: azar(4, 9), h: azar(7, 15), forma: forma < .25 ? 'c' : forma < .4 ? 'd' : 'r',
      r: azar(0, 6.28), vr: azar(-.12, .12), sw: azar(0, 6.28), vs: azar(.03, .07), vaiven: o.vaiven || 0,
      c: COLORES[(Math.random() * COLORES.length) | 0], a: 1, edad: 0, vida: o.vida
    });
  }

  function lluvia(n){
    n = n || Math.round(Math.min(110, Math.max(60, W / 10)));
    for(var i = 0; i < n; i++){
      nueva({ x: azar(0, W), y: azar(-H * .35, -20), vx: azar(-.45, .45), vy: azar(1.5, 3), vaiven: 1, vida: 3200 });
    }
    arrancar();
  }

  function canon(lado, n){
    var escala = Math.min(1.35, Math.max(.75, H / 800));
    for(var i = 0; i < n; i++){
      var desvio = azar(8, 38) * Math.PI / 180;               // apertura respecto de la vertical
      var ang = lado === 'i' ? desvio : -desvio;               // izquierda dispara hacia la derecha
      var v = azar(13, 24) * escala;
      nueva({ x: lado === 'i' ? W * .03 : W * .97, y: H + 8, vx: Math.sin(ang) * v, vy: -Math.cos(ang) * v,
              g: .3, roce: .985, tope: 4.2, vaiven: .8, vida: 3800 });
    }
    arrancar();
  }

  function fiesta(){
    var n = Math.round(Math.min(70, Math.max(40, W / 7)));
    canon('i', n); canon('d', n);
    programar(650, function(){ canon('i', n * .6 | 0); canon('d', n * .6 | 0); });
    programar(1500, function(){ lluvia(Math.round(n * 1.2)); });
    programar(3200, function(){ lluvia(Math.round(n * .8)); });
  }

  function programar(ms, fn){ pendientes++; setTimeout(function(){ pendientes--; fn(); }, ms); }

  function arrancar(){ if(corriendo) return; corriendo = true; ultimo = performance.now(); requestAnimationFrame(cuadro); }

  function cuadro(ahora){
    var dt = ahora - ultimo, k = Math.min(2.5, dt / 16.67); ultimo = ahora;
    ctx.clearRect(0, 0, W, H);
    for(var i = piezas.length - 1; i >= 0; i--){
      var p = piezas[i];
      p.edad += dt;
      p.vx *= Math.pow(p.roce, k); p.vy = p.vy * Math.pow(p.roce, k) + p.g * k;
      if(p.vy > p.tope) p.vy = p.tope;
      p.sw += p.vs * k; p.r += p.vr * k;
      p.x += (p.vx + Math.sin(p.sw) * p.vaiven) * k; p.y += p.vy * k;
      if(p.edad > p.vida) p.a -= .016 * k;
      if(p.a <= 0 || p.y > H + 30){ piezas.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = Math.max(0, p.a); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.scale(1, Math.cos(p.sw * 1.3)); ctx.fillStyle = p.c;
      if(p.forma === 'c'){ ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 6.283); ctx.fill(); }
      else if(p.forma === 'd'){ ctx.beginPath(); ctx.moveTo(0, -p.h / 2); ctx.lineTo(p.w / 1.6, 0); ctx.lineTo(0, p.h / 2); ctx.lineTo(-p.w / 1.6, 0); ctx.closePath(); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if(piezas.length || pendientes){ requestAnimationFrame(cuadro); }
    else { corriendo = false; ctx.clearRect(0, 0, W, H); cv.remove(); }
  }

  window.Confeti = { lluvia: lluvia, fiesta: fiesta };
  var modo = cv.getAttribute('data-auto');
  if(modo === 'lluvia') lluvia();
  else if(modo === 'fiesta') fiesta();
})();

/* Confeti fino al entrar: papelitos dorados y marfil que caen despacio. */
(function(){
  var cv = document.getElementById('confetti');
  if(!cv) return;
  try{ if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ cv.remove(); return; } }catch(e){}
  var ctx = cv.getContext('2d'), W, H, dpr = Math.min(window.devicePixelRatio || 1, 2);
  function size(){ W = window.innerWidth; H = window.innerHeight; cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); }
  size(); window.addEventListener('resize', size);
  var cols = ['#dcc391','#f5ede1','#c9a96a','#e9d9b5','#a8936a','#7a2a42'];
  var n = Math.round(Math.min(110, Math.max(60, W/10))), p = [];
  for(var i=0;i<n;i++){
    var fromLeft = i % 2 === 0;
    p.push({
      x: Math.random()*W, y: -20 - Math.random()*H*0.35,
      vx: (Math.random()-.5)*0.9, vy: 1.5 + Math.random()*1.5,
      w: 4 + Math.random()*5, h: 7 + Math.random()*8, circle: Math.random() < .25,
      r: Math.random()*6.28, vr: (Math.random()-.5)*0.1,
      sw: Math.random()*6.28, vs: 0.03 + Math.random()*0.03,
      c: cols[(Math.random()*cols.length)|0], a: 0.9
    });
  }
  var t0 = performance.now(), last = t0, DUR = 4600;
  function frame(now){
    var el = now - t0, k = Math.min(2.5, (now - last) / 16.67); last = now;
    ctx.clearRect(0,0,W,H);
    var alive = false;
    p.forEach(function(q){
      q.sw += q.vs*k; q.x += (q.vx + Math.sin(q.sw)*1.1)*k; q.y += q.vy*k; q.r += q.vr*k;
      if(el > DUR - 1400) q.a = Math.max(0, q.a - 0.014*k);
      if(q.y < H + 20 && q.a > 0){ alive = true;
        ctx.save(); ctx.globalAlpha = q.a; ctx.translate(q.x, q.y); ctx.rotate(q.r);
        ctx.scale(1, Math.cos(q.sw*1.3)); ctx.fillStyle = q.c;
        if(q.circle){ ctx.beginPath(); ctx.arc(0,0,q.w/2,0,6.28); ctx.fill(); }
        else ctx.fillRect(-q.w/2, -q.h/2, q.w, q.h);
        ctx.restore();
      }
    });
    if(alive && el < DUR + 1500) requestAnimationFrame(frame); else cv.remove();
  }
  requestAnimationFrame(frame);
})();

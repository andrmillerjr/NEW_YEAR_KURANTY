"use strict";

(() => {
  const canvas = $("sky");
  const ctx = canvas.getContext("2d");
  const control = $("snow");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let moving = !motion.matches && getPref("snow","yes") !== "no";
  let w, h, flakes, frame = 0, last = 0, nextBurst = 0;
  let sparks = [];
  function size() {
    const dpr = tvBrowser ? .5 : Math.min(1.7, window.devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    flakes = Array.from({length: Math.min(tvBrowser ? 50 : 230, Math.round(w * h / 6600))}, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: .4 + Math.random() ** 3 * 1.65,
      phase: Math.random() * 6.28, speed: .5 + Math.random()
    }));
  }
  function burst(now) {
    const x = w * (.12 + Math.random() * .76);
    const y = h * (.12 + Math.random() * .45);
    const power = Math.min(w,h) * (.17 + Math.random() * .13);
    const color = ["#ffd583", "#ffae6e", "#fff4d8"][Math.floor(Math.random() * 3)];
    for (let i=0; i<54; i++) {
      const angle = Math.PI * 2 * i / 54;
      const speed = (.3 + Math.random() * .7) * power;
      sparks.push({x,y,vx: Math.cos(angle)*speed,vy: Math.sin(angle)*speed,color,life: 1});
    }
    nextBurst = now + 800 + Math.random()*850;
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < (tvBrowser ? 60 : 32)) return;
    const dt = Math.min(.075, (now - last) / 1000);
    last = now;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = "#eef8ff";
    for (const f of flakes) {
      f.y += dt * (8 + 10 * f.r) * f.speed;
      f.x += dt * (3 + 9 * Math.sin(now * .0006 + f.phase));
      if (f.y > h + 5 || f.x > w + 5) { f.y = -4; f.x = Math.random() * w; }
      ctx.globalAlpha = .25 + .16 * Math.cos(f.phase + now * .001) + f.r * .1;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage !== "greeting" && stage !== "anthem") { sparks = []; return; }
    if (now > nextBurst) burst(now);
    ctx.lineWidth = 1.6;
    for (const dot of sparks) {
      ctx.globalAlpha = Math.max(0, dot.life) * .85;
      ctx.strokeStyle = dot.color;
      ctx.beginPath();
      ctx.moveTo(dot.x, dot.y);
      dot.vx *= 1 - dt;
      dot.vy += (60 - dot.vy) * dt;
      dot.x += dot.vx * dt;
      dot.y += dot.vy * dt;
      dot.life -= dt * .64;
      ctx.lineTo(dot.x, dot.y);
      ctx.stroke();
    }
    sparks = sparks.filter(s => s.life > 0);
  }
  function update() {
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,w,h);
    control.setAttribute("aria-pressed", moving);
    label(control, moving ? copy.snowOff : copy.snowOn);
    if (moving && stage !== "film" && !(tvBrowser && stage === "last") && !document.hidden) frame = requestAnimationFrame(draw);
  }
  control.onclick = () => {
    moving = !moving;
    remember("snow", moving ? "yes" : "no");
    update();
  };
  window.addEventListener("resize", size);
  document.addEventListener("visibilitychange",update);
  new MutationObserver(update).observe(root,{attributes:true,attributeFilter:["data-stage"]});
  size();
  update();
})();

'use strict';
/* ==========================================================================
   BACKGROUND — a quiet star field in a few styles. One canvas, ~30 frames a
   second, paused when the window is hidden. The mist behind it is pure CSS.
   ========================================================================== */
const BG = (() => {
  const c = $('#stars'), x = c.getContext('2d');
  let W = 0, H = 0, dpr = 1, P = [], mode = 'drift', live = true, last = 0, shoot = null, nextShoot = performance.now() + 9000, raf = 0, px = 0, py = 0, tx = 0, ty = 0;
  const spread = () => {
    const n = Math.round(innerWidth * innerHeight / (mode === 'web' ? 15000 : 6000)), R = Math.hypot(W, H) / 2;
    P = [...Array(n)].map(() => {
      const deep = Math.random(), big = deep > .93;
      return { r: Math.sqrt(Math.random()) * R * 1.05, a: Math.random() * 6.283, z: .15 + Math.random() * .85, d: deep, s: (big ? 1.1 + Math.random() * .8 : .45 + deep * .6) * dpr, ph: Math.random() * 6.3, sp: .4 + Math.random() * 1.3, x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .12 * dpr, vy: (Math.random() - .5) * .12 * dpr };
    });
  };
  const dot = (X, Y, s, al) => { x.globalAlpha = al; if (s < 1.3 * dpr) x.fillRect(X - s, Y - s, s * 2, s * 2); else { x.beginPath(); x.arc(X, Y, s, 0, 6.283); x.fill(); } };
  function draw(t, dt) {
    x.clearRect(0, 0, W, H); if (mode === 'none') return;
    x.fillStyle = '#e9edff'; px += (tx - px) * .05; py += (ty - py) * .05;
    const cx = W / 2, cy = H / 2;
    if (mode === 'web') {
      for (const p of P) { p.x = (p.x + p.vx * dt + W) % W; p.y = (p.y + p.vy * dt + H) % H; }
      const D = 130 * dpr; x.strokeStyle = '#cdd8ff'; x.lineWidth = .6 * dpr;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dx = a.x - b.x, dy = a.y - b.y, q = dx * dx + dy * dy; if (q < D * D) { x.globalAlpha = (1 - Math.sqrt(q) / D) * .16; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }
      for (const p of P) dot(p.x, p.y, p.s, .35 + p.d * .45);
    } else if (mode === 'warp') {
      const R = Math.hypot(W, H) / 2;
      for (const p of P) { p.z -= .00045 * dt; if (p.z < .06) { p.z = 1; p.a = Math.random() * 6.283; p.r = Math.sqrt(Math.random()) * R; } const k = .28 / p.z, X = cx + Math.cos(p.a) * p.r * k + px * k, Y = cy + Math.sin(p.a) * p.r * k + py * k; if (X < 0 || Y < 0 || X > W || Y > H) continue; dot(X, Y, p.s * Math.min(2, .6 + k * .35), clamp((1 - p.z) * 1.4, 0, .8)); }
    } else {
      for (const p of P) {
        if (mode === 'drift') p.a += (.000018 + p.d * .00003) * dt;
        const tw = .45 + .55 * (.5 + .5 * Math.sin(p.ph + t * .001 * p.sp)), m = p.d * .9;
        dot(cx + Math.cos(p.a) * p.r + px * m, cy + Math.sin(p.a) * p.r + py * m, p.s, tw * (.3 + p.d * .55));
      }
    }
    if (shoot) { const k = (t - shoot.t0) / 850; if (k > 1) shoot = null; else { const hx = shoot.x + shoot.dx * k, hy = shoot.y + shoot.dy * k, g = x.createLinearGradient(hx, hy, hx - shoot.dx * .3, hy - shoot.dy * .3); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = Math.sin(Math.PI * k); x.strokeStyle = g; x.lineWidth = 1.2 * dpr; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - shoot.dx * .3, hy - shoot.dy * .3); x.stroke(); } }
    x.globalAlpha = 1;
  }
  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (document.hidden || t - last < 32) return;
    const dt = Math.min(80, t - last); last = t;
    if (!shoot && t > nextShoot) { const s = Math.random() < .5 ? 1 : -1; shoot = { t0: t, x: W * (.5 - s * (.1 + Math.random() * .35)), y: Math.random() * H * .4, dx: s * W * .25, dy: H * .13 }; nextShoot = t + 12000 + Math.random() * 18000; }
    draw(t, dt / 16);
  }
  function size() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr; spread(); draw(0, 0); }
  function set(m, on) {
    if (m === mode && on === live && W) return;
    mode = m; live = on && m !== 'still' && m !== 'none'; cancelAnimationFrame(raf); size(); if (live) raf = requestAnimationFrame(loop);
    live = on;
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 120); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = (.5 - e.clientX / innerWidth) * 22 * dpr; ty = (.5 - e.clientY / innerHeight) * 16 * dpr; } }, { passive: true });
  return { set };
})();

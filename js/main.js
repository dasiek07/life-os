'use strict';
/* ==========================================================================
   MAIN — first-run content, header, keyboard, starfield, clock, boot
   ========================================================================== */
function seed() {
  if (DEMO) { demoSeed(); return; }
  if (Object.keys(S.recs).length || L.seeded) return;
  const k = today(), now = Date.now();
  // fixed ids + u=1: if two devices both create the starter content, sync keeps one copy,
  // and any real edit or delete always wins over it
  const r = (id, type, f) => { S.recs[id] = { ...f, id, type, created: now, u: 1 }; };
  [['Finish the robot arm assembly in SolidWorks', 1, 'robot'], ['Write the physics lab report', 1, 'physics'], ['Solder the nRF24 module to the remote', 2, 'robot'], ['Review definite integrals', 3, 'calculus']]
    .forEach(([title, pri, tag], i) => r('seed-t' + i, 'task', { title, notes: '', pri, due: k, s: '', e: '', tag, subs: [], done: false, doneAt: 0 }));
  [['08:15', '09:45', 'Calculus lecture'], ['10:00', '11:30', 'Physics lab'], ['15:00', '16:30', 'C++ programming'], ['17:30', '18:45', 'Workout'], ['21:00', '21:30', 'Reading']]
    .forEach(([s, e, n], i) => r('seed-p' + i, 'plan', { s, e, n, date: k, rep: 'once', skip: [] }));
  [['Physics lab report', 3], ['Calculus midterm', 6], ['C++ project hand-in', 20]].forEach(([n, d], i) => r('seed-d' + i, 'dl', { n, d: addDays(k, d), notes: '', done: false, doneAt: 0 }));
  r('seed-g0', 'goal', { n: 'Semester GPA of 4.5+', cat: 'Study', due: '', why: '', p: 60, ms: [], done: false, doneAt: 0 });
  r('seed-g1', 'goal', { n: 'Finish the RC remote', cat: 'Projects', due: '', why: '', p: 0, ms: [{ id: 'm1', t: 'Pin plan', d: true, at: 0 }, { id: 'm2', t: 'Solder the nRF24', d: false, at: 0 }, { id: 'm3', t: 'First radio link', d: false, at: 0 }, { id: 'm4', t: 'Drive the robot', d: false, at: 0 }], done: false, doneAt: 0 });
  r('seed-g2', 'goal', { n: 'Run 10 km non-stop', cat: 'Health', due: '', why: '', p: 30, ms: [], done: false, doneAt: 0 });
  r('seed-g3', 'goal', { n: 'Read 12 books this year', cat: 'Personal', due: '', why: '', p: 70, ms: [], done: false, doneAt: 0 });
  [['Workout', 4], ['Read 20 minutes', 7], ['Study 2 hours', 6], ['No screens before bed', 7]].forEach(([n, target], i) => r('seed-h' + i, 'habit', { n, target, days: {}, order: i }));
  [['Food', 900], ['Transport', 200], ['Fun', 250], ['Learning', 150], ['Other', 300]].forEach(([n, limit], i) => r('seed-c' + i, 'cat', { n, limit, order: i }));
  L.seeded = true; saveL(); persist();
}

/* ---------- header ---------- */
function buildChrome() {
  $('#tabs').innerHTML = TABS.map(([id, label], i) => `<button data-act="go" data-v="${id}" title="${label} (${i + 1})">${label}</button>`).join('');
  const db = $('#demoBtn'); db.classList.toggle('on', DEMO); db.setAttribute('aria-checked', DEMO);
  const nm = $('#name');
  nm.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nm.blur(); } });
  nm.addEventListener('focus', () => { const r = document.createRange(); r.selectNodeContents(nm); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  nm.addEventListener('blur', () => { const v = nm.textContent.replace(/\s+/g, ' ').trim().slice(0, 40); if (v && v !== 'Wanderer' && v !== SET().name) setSet({ name: v }); paintHeader(); });
}

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (drawer) { closeDrawer(); return; } if (isTyping()) document.activeElement.blur(); return; }
  if (isTyping() || e.ctrlKey || e.metaKey || e.altKey || drawer) return;
  const i = '12345678'.indexOf(e.key);
  if (i >= 0) { go(TABS[i][0]); e.preventDefault(); return; }
  if (e.key === 'n' || e.key === 'N') { const q = $('#view [data-quick]'); if (q) { q.focus(); e.preventDefault(); } return; }
  if (e.key === ' ' && route === 'focus') { e.preventDefault(); tmToggle(); render(false); }
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== route && TABS.some(t => t[0] === h)) go(h); });

/* ---------- starfield ---------- */
(function stars() {
  const c = $('#stars'), x = c.getContext('2d'); if (!x) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, dpr, P = [], shoot = null, last = 0, nextShoot = performance.now() + 6000;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = c.width = innerWidth * dpr; H = c.height = innerHeight * dpr;
    P = [...Array(Math.round(innerWidth * innerHeight / 7000))].map(() => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() < .92 ? .5 + Math.random() * .7 : 1.2 + Math.random() * .9) * dpr, a: Math.random() * 6.3, s: .4 + Math.random() * 1.6 }));
    draw(0);
  };
  function draw(t) {
    x.clearRect(0, 0, W, H);
    for (const p of P) { const tw = .35 + .65 * (.5 + .5 * Math.sin(p.a + t * .001 * p.s)); x.globalAlpha = tw * (p.r > 1.5 * dpr ? .95 : .6); x.fillStyle = '#fff'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill(); }
    if (shoot) {
      const k = (t - shoot.t0) / 900;
      if (k > 1) shoot = null;
      else { const hx = shoot.x + shoot.dx * k, hy = shoot.y + shoot.dy * k, g = x.createLinearGradient(hx, hy, hx - shoot.dx * .25, hy - shoot.dy * .25); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.globalAlpha = 1 - k; x.strokeStyle = g; x.lineWidth = 1.2 * dpr; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - shoot.dx * .25, hy - shoot.dy * .25); x.stroke(); }
    }
    x.globalAlpha = 1;
  }
  function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden || t - last < 50) return; last = t;
    if (!shoot && t > nextShoot) { shoot = { t0: t, x: Math.random() * W * .7, y: Math.random() * H * .4, dx: W * .25, dy: H * .12 }; nextShoot = t + 9000 + Math.random() * 14000; }
    draw(t);
  }
  addEventListener('resize', resize); resize(); if (!reduce) requestAnimationFrame(loop);
})();

/* ---------- app updates (same as Listo: check version.json, reload when idle) ---------- */
const VER = document.querySelector('meta[name=lo-version]').content;
async function checkVersion() {
  if (VER === 'dev' || !navigator.onLine) return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = (await r.json()).v;
    if (v && v !== VER) { if (isTyping() || drawer) { setTimeout(checkVersion, 30000); return; } persist(); saveL(); location.reload(); }
  } catch (e) {}
}

/* ---------- boot ---------- */
seed();
buildChrome();
tmCatchUp();
render(true);
Sync.init();
let lastMin = nowMin(), lastDay = today();
setInterval(() => {
  tmTick();
  const m = nowMin();
  if (today() !== lastDay) { lastDay = today(); lastMin = m; softRender(); }
  else if (m !== lastMin) { lastMin = m; if (route === 'today' || route === 'focus') softRender(); else paintHeader(); }
}, 250);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
setInterval(checkVersion, 5 * 60000); setTimeout(checkVersion, 8000);
addEventListener('pagehide', () => { flushLater(); persist(); saveLNow(); });
if (DEMO) setTimeout(() => toast('Demo mode Â· nine months of sample data'), 700);

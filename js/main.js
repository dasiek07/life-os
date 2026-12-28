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
  const r = (id, type, f) => { S.recs[id] = plRec({ ...f, id, type, created: now, u: 1 }); };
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
  const db = $('#demoBtn'); db.classList.toggle('on', DEMO); db.setAttribute('aria-checked', DEMO);
  const nm = $('#name');
  nm.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nm.blur(); } });
  nm.addEventListener('focus', () => { const r = document.createRange(); r.selectNodeContents(nm); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  nm.addEventListener('blur', () => { const v = nm.textContent.replace(/\s+/g, ' ').trim().slice(0, 40); if (v && v !== tr('Wanderer') && v !== SET().name) setSet({ name: v }); paintHeader(); });
}

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!tour) qbOpen(); return; }
  if (tour) { if (e.key === 'Escape') tourEnd(); else if (e.key === 'ArrowRight') tourGo(1); else if (e.key === 'ArrowLeft' && tour.i) tourGo(-1); return; }
  if (e.key === 'Escape') { if (dyPop) { dyPop = 0; render(false); return; } if (dg) { dragEnd(e, false); return; } if (drawer) { closeDrawer(); return; } if (isTyping()) document.activeElement.blur(); return; }
  if (isTyping() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (drawer) { if (e.key.startsWith('Arrow') && walk(e.key)) e.preventDefault(); return; }
  const i = '123456789'.indexOf(e.key);
  if (i >= 0) { const t = visTabs()[i]; if (t) go(t[0]); e.preventDefault(); return; }
  if (e.key === '/') { e.preventDefault(); qbOpen(); return; }
  if (route === 'tasks' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); tkStep(e.key === 'ArrowLeft' ? -1 : 1); return; }
  if (route === 'vault' && e.key.startsWith('Arrow') && vaultArrow(e.key)) { e.preventDefault(); return; }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const b = $(`#view [data-act$="-day"][data-v="${e.key === 'ArrowLeft' ? -1 : 1}"],#view [data-act=m-month][data-v="${e.key === 'ArrowLeft' ? -1 : 1}"]`); if (b) { e.preventDefault(); if (!b.disabled) b.click(); return; } }
  if (e.key.startsWith('Arrow')) { if (walk(e.key)) e.preventDefault(); return; }
  if (e.key === 'n' || e.key === 'N') { const q = $('#view [data-quick]'); if (q) { q.focus(); e.preventDefault(); } return; }
  if (e.key === ' ' && route === 'focus') { e.preventDefault(); tmToggle(); render(false); }
});
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== route && (isVis(h) || h === 'settings')) go(h); });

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
autoTx();
tmCatchUp();
// the start animation plays once per opened window, never after an update or a demo switch
const firstOpen = (() => { try { const f = !sessionStorage.getItem('lifeos.open'); sessionStorage.setItem('lifeos.open', '1'); return f; } catch (e) { return false; } })();
const doIntro = firstOpen && SET().intro && SET().motion === 'full' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!doIntro) $('#intro').classList.add('off');
render(true);
if (doIntro) introPlay();
if (doIntro) setTimeout(() => Sync.init(), 9400); else Sync.init();
let lastMin = nowMin(), lastDay = today();
setInterval(() => {
  tmTick();
  const m = nowMin();
  if (today() !== lastDay) { lastDay = today(); lastMin = m; autoTx(); softRender(); }
  else if (m !== lastMin) { lastMin = m; if (document.body.classList.contains('booting') || introOn) { /* the page is on its way in */ } else if (route === 'today' || route === 'focus' || route === 'tasks') softRender(); else paintHeader(); }
}, 250);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
setInterval(checkVersion, 5 * 60000); setTimeout(checkVersion, 8000);
addEventListener('pagehide', () => { flushLater(); persist(); saveLNow(); });
if (PL) trDom(document.body);
if (DEMO) setTimeout(() => toast('Demo mode: nine months of sample data'), 700);

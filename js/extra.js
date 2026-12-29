'use strict';
/* ==========================================================================
   EXTRAS — quick bar (Ctrl+K), guided tour, start animation, written guide
   ========================================================================== */
const GUIDE = PL ? GUIDE_PL : [
  ['Today', ['The ring is your 24 hours. The outer band is your plan, with the names around it. The inner band is what you really focused on, one colour per type of work.', 'Add a block with <b>14:00–15:30 Gym</b>. End it with <b>daily</b>, <b>weekdays</b> or <b>weekly</b> to repeat it.', 'Drag a task from the left onto the ring to give it a time.', 'Mood, energy and habits under the ring are one tap each.', '<b>Timetable</b> under the ring imports your classes from an .ics file, for example from USOSweb. Import a newer file to update them.', 'Click any block, task or deadline to change it.']],
  ['Tasks', ['Type naturally: <b>lab report fri 14:00 !1 #physics</b>. !1 is high priority, # is a tag.', '<b>every day</b>, <b>every mon</b> or <b>every month</b> makes it come back after you finish it.', 'Four columns: Today, Tomorrow, Later, Someday. Write into the column where the task belongs, or drag a card to another one.', '<b>By subject</b> gives every tag its own card, <b>Done</b> is your history. <b>← →</b> switches between them.', 'Steps are open under every task. Click the small bars to fold them away, or <b>Steps</b> on top for all of them. Open a task to rewrite a step, move it, or give it <b>sub-steps</b>.', '<b>essay by 18:00</b> gives a task only an end. After that hour it is late.', 'On a phone swipe a task right to finish it and left to move it to tomorrow.', 'Click a task to change its date, time, steps and notes.']],
  ['Focus', ['Tap a type of work and it starts. Tap it again to pause.', 'Doing something else now? Tap that. The last block is saved with its times and the next one starts.', 'Forgot to track? Type <b>9-10:30 study integrals</b>, drag around the ring, or fill a gap in the log.', 'Forgot to press Start? Drag from when you began up to now, or press <b>Started earlier?</b>. The timer runs on from that time as one block. While it runs, tap <b>since 14:05</b> to move the start.', 'A block that runs past midnight is one block. Its minutes count for the day it began, and the calendar shows the rest on the next day.', '<b>Week</b> shows seven days side by side. Copy gives you the week as text.', 'Click a block to change its type, times or note.', 'While a session runs, <b>Full focus</b> or <b>Z</b> leaves only the timer, the music and the dark. <b>Esc</b> brings you back.']],
  ['Journal', ['Pick a moon, tap your energy and what the day was about, then write one sentence. The four small lines at the top light up as you go.', 'The row above the moons is the last week. A dashed circle is a day you skipped: tap it to fill it in.', 'Click any day in the year to open it in the Vault.', 'Every month of the year is a range of hills, higher means better. Point at a hill to read the day. <b>Month by month</b> gives every month its own picture. A ring and a grid are in Settings.', 'Mood and energy draw two lines. Switch between 30 days, 90 days and the year.']],
  ['Vault', ['The Diary reads like a book: a sentence for every day and what you did. Click a day and its whole story is on the right.', 'In Month and Year, brighter days had more in them. The colours tell you what.', 'The search field looks through everything you ever wrote.', '<b>What to show</b> leaves out what you do not want to see here, like money or body. Nothing is deleted.', '<b>← → ↑ ↓</b> walks through the days. Year and Galaxy show the bigger picture.', 'In the Galaxy the wheel comes closer, hold and move to look around, double click to go back.']],
  ['Money', ['Add an expense in two steps: amount, category. Known notes pick the category for you.', 'Open a transaction and press <b>Repeat every month</b> for rent or subscriptions.', 'Tap the balance to match it with your bank.']],
  ['Calendar', ['<b>Day</b> is the ring of any day, with the plan on its left and the focus log on its right. Click the date to pick from a whole month.', 'The same ring for any day. Scroll the mouse wheel over it, <b>grab and turn it</b>, or press <b>← →</b>, to move through the past and the future.', '<b>Draw a block</b>: press on an empty part of the outer ring and pull. The inner ring writes down focus. Pull the end of a block to make it longer.', 'The row at the bottom holds the days: click one, scroll it, or jump a week with <b>« »</b>. The month button opens a whole month to pick from.', 'Grab an event on the ring and move it to another time. With a finger, hold still for a moment first.', 'The plan is on the left and what you focused on is on the right. Point at a row and it lights up on the ring.', 'Events at the same time sit next to each other. Filled means planned, outlined means a task with a time.', 'Every event keeps its own colour. Click it to choose another one.', 'Day, Week circle, Week and Month show your time. Connect with someone and you see both: the colour belongs to the event, the texture to the person. Yours is solid, the other one is striped, together is half and half.', 'On a tablet the week circle is a half circle: scroll the days or turn the ring, both move together. Settings, Look turns it on for the computer too.', 'Pull over an empty place to draw a new block. The white arcs are hours in which both of you are free.', 'Open a block and turn on <b>Together</b>: it appears in the other calendar, where it can be accepted or not.', '<b>Focus</b> next to the names shows or hides focus sessions, yours and theirs.', 'Only times are shared, and you choose in <b>Sharing</b> what the other person sees.']],
  ['Phone & notifications', ['Swipe a card to change the day, pull a sheet down to close it, find the rest under <b>More</b>.', 'Put a finger on the moons, the energy or the bar at the bottom and <b>slide</b>: it counts where you let go. Hold a habit to open its details.', 'The <b>back</b> gesture closes what is open, then goes to the tab before.', 'Settings, Notifications: every device has its own switch and its own topics.']],
  ['Goals & Habits', ['<b>Done</b> is what you really did, <b>Time</b> is how much of the time is gone. They are two separate bars, because waiting is not progress.', 'Habits have their own tab. One tap for today, and you can still fill in a day you forgot.', 'Move a habit up or down by the dots in front of it. Click its name to choose the <b>days</b> it belongs to; on the others it rests.', 'Body and Money are hidden at first. Turn them on in Settings, Tabs.', 'Every goal is a line from its start to its end. The colour is what is done, the <b>white line is today</b>: when the colour reaches it, you are on time. Tap a goal to see its steps. <b>Trails</b> shows the hills from before.', 'Days in a row grow into one band that gets brighter. The number is how many days it has.', 'The percentage of a goal can follow the <b>time</b> between its start and end, your <b>steps</b>, <b>a number</b> like 22 of 24 books, or <b>your hand</b>.', 'The thin white line on a trail is where the calendar says you should be. The arrow next to a step makes it a task for today.']],
  ['Weekly review', ['On Sunday and Monday a line above your tasks invites you to look back: what you finished, where your focus went and what is still open.', 'Move open tasks to the next week with one press, and choose <b>one thing</b> for it. It waits above your tasks all week.', 'You can open it any day from the week views of the Calendar or with <b>Ctrl K</b>, “review”.']],
  ['Keyboard & mouse', ['<b>Ctrl K</b> quick bar: add, jump, start, search', '<b>1–8</b> or <b>Q E</b> switch tabs, <b>N</b> new item, <b>Esc</b> close', '<b>W A S D</b> or arrows walk around the page, <b>Enter</b> opens, <b>Space</b> completes', '<b>Space</b> start or pause on Focus', '<b>M</b> music, <b>F</b> full screen, <b>Z</b> full focus', 'The wheel changes tabs, days, months and the volume. Grab an empty place in a list to move it.']],
];

/* ---------- quick bar ---------- */
let qb = null;
function qbItems(q) {
  const o = [], s = q.trim(), l = s.toLowerCase();
  const it = (k, t, sub, run) => o.push({ k, t, sub, run });
  const tabs = [...visTabs(), ['settings', 'Settings']].filter(t => !l || t[1].toLowerCase().startsWith(l) || tr(t[1]).toLowerCase().startsWith(l));
  if (l) if ('timetable'.startsWith(l) || 'import timetable'.startsWith(l)) it('Open', 'Timetable', 'import your classes', () => ACT['tt-open']());
  if (l.length > 1 && ('weekly review'.startsWith(l) || 'review'.startsWith(l) || tr('Weekly review').toLowerCase().startsWith(l))) it('Open', 'Weekly review', 'what you finished and what moves on', () => ACT['review-open']());
  if (s) {
    const p = parseTask(s), mny = s.match(/^(\d+(?:[.,]\d{1,2})?)\s+(.+)$/);
    if (mny) it('Expense', `${mny[1]} ${cur()} · ${mny[2]}`, catFor(mny[2]), () => { add('tx', { date: today(), amt: Math.round(parseFloat(mny[1].replace(',', '.')) * 100) / 100, kind: 'out', cat: catFor(mny[2]), note: mny[2] }); toast('Expense added'); });
    if (l.length < 2 || !tabs.length) { /* words first */ } else tabs.forEach(t => it('Go to', t[1], '', () => { go(t[0]); return false; }));
    if (p.title) {
      it('New task', p.title, [p.due ? relDay(p.due) : 'no date', p.s, p.rep ? REPT[p.rep] : '', p.tag && '#' + p.tag, p.pri && PRI[p.pri]].filter(Boolean).join(' · '), () => { newTask(p); toast('Task added'); });
      it('Start now', s, 'focus · ' + typeOf(typeFor(s) || T.cat || (ftypes()[0] || {}).id).n, () => { if (active()) tmFinish(Date.now(), true); T.label = s; T.taskId = ''; T.cat = typeFor(s) || T.cat; tmStart(); toast('Started'); });
    }
    openTasks().filter(t => t.title.toLowerCase().includes(l)).slice(0, 4).forEach(t => it('Open', t.title, t.due ? relDay(t.due) : 'no date', () => { openDrawer('task', t.id); return false; }));
    if (l.length > 1 && isVis('vault')) it('Search', PL ? `„${s}” wszędzie` : `“${s}” in everything`, 'vault', () => { L.vKind = ''; L.vq = s; saveL(); go('vault'); return false; });
  } else {
    if (zenCan()) it('Open', 'Full focus', 'only the timer and the music', () => { zenEnter(); return false; });
    it(T.run ? 'Pause' : 'Start', T.run ? typeOf(T.cat).n : 'Focus', '', () => { tmToggle(); });
    tabs.forEach(t => it('Go to', t[1], '', () => { go(t[0]); return false; }));
  }
  return o.slice(0, 9);
}
function qbPaint() {
  const l = qb.items = qbItems($('#qbIn').value); qb.i = clamp(qb.i, 0, Math.max(0, l.length - 1));
  $('#qbList').innerHTML = l.map((x, i) => `<button class="qi ${i === qb.i ? 'on' : ''}" data-i="${i}"><small>${x.k}</small><b>${esc(/^(Go to|Start|Pause)$/.test(x.k) || x.t === 'Timetable' || x.t === 'Weekly review' || x.t === 'Full focus' ? tr(x.t) : x.t)}</b><span>${esc(tr(x.sub || ''))}</span></button>`).join('');
}
function qbOpen() {
  if (qb) return; hideTip(); const e = $('#qb'); qb = { i: 0, items: [], from: document.activeElement };
  e.innerHTML = '<div class="qbox"><input id="qbIn" placeholder="Add a task, “12.50 lunch”, jump to a tab, search…" autocomplete="off" aria-label="Quick bar"><div id="qbList"></div><p>↑ ↓ choose · Enter do it · Esc close</p></div>';
  e.classList.add('on'); $('#qbIn').focus(); qbPaint();
}
function qbClose() { if (!qb) return; qb = null; $('#qb').classList.remove('on'); if (document.activeElement) document.activeElement.blur(); }
function qbRun(i) { const x = qb && qb.items[i]; if (!x) return; qbClose(); if (x.run() !== false) render(false); }
ACT['qb-open'] = () => { qbOpen(); return false; };
$('#qb').addEventListener('input', () => { qb.i = 0; qbPaint(); });
$('#qb').addEventListener('click', e => { const b = e.target.closest('.qi'); if (b) qbRun(+b.dataset.i); else if (!e.target.closest('.qbox')) qbClose(); });
$('#qb').addEventListener('keydown', e => {
  e.stopPropagation(); if (!qb) return;
  if (e.key === 'Escape') qbClose();
  else if (e.key === 'Enter') { e.preventDefault(); qbRun(qb.i); }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = qb.items.length || 1; qb.i = (qb.i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; qbPaint(); }
});

/* ---------- guided tour ---------- */
const TOUR = PL ? TOUR_PL : [
  ['today', '.h-orbit', 'Your day', 'The ring is 24 hours. Outer band: your plan. Inner band: what you really focused on. Mood, energy and habits are one tap below it. Add a block at the bottom, like “14:00–15:30 Gym”.'],
  ['today', '.h-tasks', 'Tasks for today', 'Type “lab report fri 14:00 !1” and the date, time and priority are understood. Drag a task onto the ring to plan it.'],
  ['calendar', '.dy-c', 'Any day, past or future', 'Scroll to move through the days. Press on an empty part of the ring and pull to draw a new block. The plan is on the left, your focus log on the right.'],
  ['calendar', '#view .segs:has([data-act="c-view"])', 'One calendar for two', 'A day, a week or a month as a circle or a grid. Connect someone close and you see both of your days at once.'],
  ['tasks', '.kbb', 'Everything on one board', 'Write a task into the column where it belongs, or drag it there. Words like “14:00 !1 #lab” are understood.'],
  ['tasks', '.ktop', 'Start here', 'The one task worth doing now. On the left you switch between days, subjects and what is done.'],
  ['goals', '.gp-g', 'Goals on one calendar', 'The colour is what is done, the white line is today. When the colour reaches it, you are on time. Tap a goal to see its steps.'],
  ['habits', '.gp-t', 'Habits', 'One tap for today. The pieces around a button are your week, and below you can fill in a day you forgot or move a habit up and down.'],
  ['focus', '.fx-l', 'One tap to track', 'Tap what you are doing and it starts. Tap something else and the last block is saved for you.'],
  ['focus', '.fx-c', 'From when to when', 'The thick ring is what you did, the thin one is your plan. Drag around it to add something you forgot.'],
  ['focus', '.fx-r', 'The log', 'Every block with its start and end. Type “9-10:30 study integrals” to add one by hand.'],
  ['money', '.m-add', 'Money', 'An amount, a category, done. Open a transaction to make it repeat every month.'],
  ['journal', '.j-today', 'One line a day', 'Pick a moon for your mood and write one honest sentence.'],
  ['journal', '.j-year', 'Your year as hills', 'Every range is a month, higher means better. Point at a hill to read the day.'],
  ['vault', '.vp-m', 'Every day you lived', 'Read it like a book. Click a day to see all of it on the right.'],
  ['vault', '.vp-s', 'Find anything', 'Tasks, sentences, purchases, sessions: one search looks through all of it.'],
  [null, '#qkBtn', 'Quick bar', 'Press Ctrl K anywhere to add a task, log an expense, jump to a tab or search.'],
  [null, '#musBtn', 'Music and sounds', 'Click to turn the music on or off. Point at it to choose the style and the volume.'],
  [null, '.gear', 'Make it yours', 'Tabs, colours, language, sound, types of work and more are in Settings. This tour lives there too.'],
];
let tour = null;
ACT.tour = () => { tour = { i: 0, l: TOUR.filter(s => !s[0] || isVis(s[0])), back: route }; tourShow(); return false; };
function tourShow() {
  const s = tour.l[tour.i], box = $('#tour');
  if (s[0] && route !== s[0]) go(s[0]);
  setTimeout(() => {
    if (!tour) return;
    const el = $(s[1]); if (!el) { tourGo(1); return; }
    const r = el.getBoundingClientRect(), p = 8, last = tour.i === tour.l.length - 1;
    if (!box.firstChild) box.innerHTML = '<div class="hole"></div><div class="tcard" role="dialog"></div>';
    box.classList.add('on');
    Object.assign($('.hole', box).style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
    const c = $('.tcard', box);
    c.innerHTML = `<small>${tour.i + 1} of ${tour.l.length}</small><h3>${s[2]}</h3><p>${s[3]}</p><div><button class="btn ghost" data-act="tour-end">Skip</button>${tour.i ? '<button class="btn" data-act="tour-go" data-v="-1">Back</button>' : ''}<button class="btn primary" data-act="tour-go" data-v="1">${last ? 'Finish' : 'Next'}</button></div>`;
    const w = 340, h = c.offsetHeight, right = r.right + p + 16 + w < innerWidth, left = r.left - p - 16 - w > 0;
    const x = right ? r.right + p + 16 : left ? r.left - p - 16 - w : clamp(r.left + r.width / 2 - w / 2, 16, innerWidth - w - 16);
    const y = right || left ? clamp(r.top + r.height / 2 - h / 2, 16, innerHeight - h - 16) : r.bottom + p + 16 + h < innerHeight ? r.bottom + p + 16 : Math.max(16, r.bottom - h - 24);
    c.style.left = x + 'px'; c.style.top = y + 'px';
    $('.primary', c).focus({ preventScroll: true });
  }, 60);
}
function tourGo(d) { if (!tour) return; tour.i += d; if (tour.i >= tour.l.length || tour.i < 0) tourEnd(); else tourShow(); }
function tourEnd() { if (!tour) return; const b = tour.back; tour = null; $('#tour').classList.remove('on'); go(b); }
ACT['tour-go'] = el => { tourGo(+el.dataset.v); return false; };
ACT['tour-end'] = () => { tourEnd(); return false; };
addEventListener('resize', () => { if (tour) tourShow(); });

/* ---------- start animation ----------
   The music starts with the first frame and everything moves with it.
   1 a string of light is struck  2 it opens into a canyon of sound waves  3 the canyon
   rolls up into a black hole  4 that turns towards you and becomes a record with your
   greeting  5 the record flies to its place and becomes the ring of the page.
   "Record" and "Short" in Settings are the two earlier, quieter versions.
   All light is drawn by the graphics chip in bg.js. The page itself is laid out before
   the first frame and only fades in as a handful of finished layers, so nothing stutters. */
let introOn = false;
function introPlay() {
  const e = $('#intro'); if (!e || introOn) return; introOn = true;
  const B = document.body, word = $('.i-word', e), hello = $('.i-hello', e), A = [], ez = 'cubic-bezier(.16,1,.3,1)', slow = SET().intro === 2 ? .62 : 1, song = SET().intro === 1;
  const an = (el, kf, o) => { if (!el) return null; const x = el.animate(kf, { fill: 'both', easing: ez, ...o }); A.push(x); return x; };
  hello.textContent = $('#greet').textContent + (SET().name ? ', ' + SET().name : '');
  e.className = 'intro go' + (song ? ' song' : ''); B.classList.add('booting'); if (AU.P.music) AU.start(true);
  const parts = [$('.top'), $('.bar'), ...($$('#view .card').slice(0, 5))];
  let step = 0, tm = 0;
  const land = () => {
    if (step !== 1) return; step = 2; clearTimeout(tm);
    const dial = $('#view .dial'), d = dial && dial.getBoundingClientRect(), z = d ? Math.min(d.width, d.height) : 0, ms = 1150;
    BG.land(d ? d.left + d.width / 2 : innerWidth / 2, d ? d.top + d.height / 2 : innerHeight / 2, z ? z * (route === 'focus' ? .375 : .42) : innerHeight * 1.2, ms);
    [word, hello].forEach(x => an(x, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.06)' }], { duration: 380, easing: 'ease-in' }));
    parts.forEach((c, i) => an(c, [{ opacity: 0, transform: 'translateY(16px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 760, delay: 330 + i * 70 }));
    B.classList.remove('booting'); $('.i-snd', e).classList.remove('on');
    setTimeout(() => { e.className = 'intro off'; A.forEach(x => x.cancel()); introOn = false; removeEventListener('keydown', land); warm(500); }, 1650);
  };
  const start = () => {
    if (step) return; step = 1; const n = nowMin(), noon = SET().ringt === 'noon' ? .5 : 0;
    const rec = slow === 1; snd('intro'); BG.intro({ R: rec ? .25 : .2, a0: (n / 1440 + noon) % 1, kind: song ? 'song' : rec ? 'rec' : 'ring' });
    if (AU.P.music) setTimeout(() => { if (step === 1 && !AU.on) $('.i-snd', e).classList.add('on'); }, 900);
    if (song) {
      [[1250, 1.1, 1700], [2900, 1.9, 2400], [4950, 1.5, 2000]].forEach(([at, a, ms]) => setTimeout(() => { if (step === 1) { BG.warp(a, ms); if (at > 4000) snd('land'); } }, at));
      $$('span', word).forEach((s, i) => an(s, [{ opacity: 0, transform: `translateX(${(i - 3) * 22}px) scale(.9)`, filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 1300, delay: 5500 + Math.abs(i - 3) * 80 }));
      an(hello, [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 1000, delay: 6050 }); tm = setTimeout(land, 7500); return;
    }
    setTimeout(() => { if (step === 1) BG.warp(rec ? .7 : 1.5, 1900); }, 620 * slow); if (rec) setTimeout(() => { if (step === 1) { BG.warp(1.7, 2300); snd('land'); } }, 3150);
    $$('span', word).forEach((s, i) => an(s, [{ opacity: 0, transform: `translateX(${(i - 3) * 13}px)` }, { opacity: 1, transform: 'none' }], { duration: 1150, delay: (rec ? 3200 : 1180 * slow) + Math.abs(i - 3) * 70 }));
    an(hello, [{ opacity: 0, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 1000, delay: rec ? 3800 : 1700 * slow });
    tm = setTimeout(land, rec ? 5300 : 1750);
  };
  // wait for the letters to be loaded, and two calm frames, before the clock starts
  Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 500))]).then(() => requestAnimationFrame(() => requestAnimationFrame(start)));
  // where sound has to wait for a click, the first click brings the sound and only the next one skips
  e.onclick = () => { if ($('.i-snd', e).classList.contains('on')) { $('.i-snd', e).classList.remove('on'); return; } land(); }; addEventListener('keydown', land);
}
ACT['intro-play'] = () => { if (route === 'settings') go('today'); setTimeout(introPlay, 60); return false; };
'use strict';
/* ==========================================================================
   DEMO MODE — nine months of believable sample data, built in memory.
   Nothing here is ever saved or synced: core.js skips every write while DEMO
   is on, and sync.js stands still. Turning it off reads the real data again.
   ========================================================================== */
ACT['demo-toggle'] = () => {
  flushLater(); persist(); saveLNow();
  try { DEMO ? localStorage.removeItem(DEMO_KEY) : localStorage.setItem(DEMO_KEY, '1'); } catch (e) { toast('Could not switch demo mode on this device'); return false; }
  document.body.classList.add('leaving');
  setTimeout(() => { demoSwap(!DEMO); requestAnimationFrame(() => document.body.classList.remove('leaving')); }, 190);
  return false;
};
// Change the data under the page without loading the page again, so the music plays on.
// Your own data is already saved at this point; the demo is thrown away when it ends.
const swapIn = (o, f) => { Object.keys(o).forEach(k => Reflect.deleteProperty(o, k)); return Object.assign(o, f); };
function demoSwap(on) {
  flushLater(); persist(); saveLNow(); // anything typed in the last moment still belongs to the side being left
  if (zenOn) zenExit(); if (drawer) closeDrawer(); if (tour) tourEnd();
  [Sync.t, stT, lsT].forEach(clearTimeout); toastUndo = null; $('#toast').classList.remove('on'); DEMO = on;
  let s = null, l = null; if (!on) try { s = JSON.parse(localStorage.getItem(KEY)); l = JSON.parse(localStorage.getItem(LKEY)); } catch (e) {}
  S = s && s.v === 5 && s.recs ? s : { v: 5, recs: {} }; idx = null; if (on) demoLook();
  swapIn(L, l || {}); if (!L.dev) L.dev = uid();
  L.timer = swapIn(T, L.timer && L.timer.segs ? { ...L.timer } : { mode: 'up', m: 25, run: false, seg: 0, segs: [], brk: false, label: '', cat: '', taskId: '' });
  yCache = { sig: '', grid: '' }; galSig = []; gz = { s: 1, x: 0, y: 0 }; hoverEv = null; dyK = ''; dyA = ''; dyPop = 0; tkSub = ''; ywK = ''; lookSig = '';
  seed(); idx = null; ver++; autoTx(); if (!on) tmCatchUp(); Object.values(panes).forEach(p => { p.at = ''; p.v = -1; });
  const db = $('#demoBtn'); db.classList.toggle('on', on); db.setAttribute('aria-checked', on);
  if (route !== 'settings' && !isVis(route)) route = 'today'; if (location.hash !== '#' + route) history.replaceState(null, '', '#' + route);
  render(true);
  if (on) Sync.status = 'demo'; else if (!Sync.client) { Sync.status = 'local'; Sync.init(); } else { Sync.status = Sync.user ? 'synced' : 'local'; Sync.pull(); }
  Sync.paint(); setRefresh(); lastSec = -1; paintTimer(); toast(on ? 'Demo mode: nine months of sample data' : 'Your own data is back');
}

function demoSeed() {
  let sd = 20260;
  const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), chance = p => rnd() < p, pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // an endless deck: every card once before any repeats
  const deck = a => { let d = []; return () => { if (!d.length) d = shuffle(a); return d.pop(); }; };
  const now = Date.now(), t0 = today(), N = 275, first = addDays(t0, -N);
  const at = (k, h, m = 0) => { const d = parseKey(k); d.setHours(h, m, 0, 0); return d.getTime(); };
  let n = 0;
  const rec = (type, f, created = now, id = 'demo-' + type + (++n)) => (S.recs[id] = plRec({ ...f, id, type, created, u: created }));

  rec('set', { ...(S.recs.settings || {}), name: 'Alex', waterGoal: 2000, sleepGoal: 8, stepsGoal: 8000, currency: 'PLN', opening: 1850 }, at(first, 9), 'settings');

  /* ---- weekly timetable + routines ---- */
  const wkday = i => addDays(weekStart(first), 7 + i); // 0 = Monday
  [[0, '08:15', '09:45', 'Calculus lecture'], [0, '10:00', '11:30', 'Physics lab'], [0, '17:30', '18:45', 'Gym · push'],
    [1, '09:00', '10:30', 'C++ programming'], [1, '12:00', '13:30', 'Electronics'], [1, '16:00', '18:00', 'Robotics club'],
    [2, '08:15', '09:45', 'Mechanics lecture'], [2, '11:00', '12:30', 'CAD workshop'], [2, '17:30', '18:45', 'Gym · pull'],
    [3, '10:00', '11:30', 'Calculus tutorial'], [3, '13:00', '15:00', 'Tutoring'], [3, '18:00', '19:00', 'Run with Kuba'],
    [4, '09:00', '10:30', 'Control theory'], [4, '12:00', '14:00', 'Robot arm build'], [4, '17:00', '18:15', 'Gym · legs'],
    [5, '09:30', '10:45', 'Long run'], [5, '12:00', '14:30', 'Deep work: robot'], [5, '19:00', '22:00', 'Friends'],
    [6, '10:00', '11:30', 'Weekly review'], [6, '13:00', '15:00', 'Call home, lunch'], [6, '17:00', '18:30', 'Guitar']]
    .forEach(([d, s, e, nm]) => rec('plan', { n: nm, s, e, date: wkday(d), rep: 'weekly', skip: [] }, at(first, 9)));
  rec('plan', { n: 'Morning routine', s: '07:00', e: '07:30', date: first, rep: 'daily', skip: [] }, at(first, 9));
  rec('plan', { n: 'Reading', s: '21:30', e: '22:10', date: first, rep: 'daily', skip: [] }, at(first, 9));

  /* ---- day records ---- */
  const L0 = [
    'First time the arm moved exactly where I told it to. I laughed out loud.', 'Understood pointers today. Actually understood them.', 'Slow day, but I showed up anyway.',
    'Ran along the river in the rain and did not want to stop.', 'Physics lab went well, the graph was almost suspiciously straight.', 'Too much coffee, too little sleep. Fix that tomorrow.',
    'Called grandma. She told the train story again, it got longer.', 'Deleted two hundred lines and the program got better.', 'Three hours on a bug that was one missing semicolon.',
    'Cooked for everyone and nothing burned.', 'Said no to something and felt lighter.', 'Quiet Sunday. Needed it more than I thought.',
    'The professor remembered my question from last week.', 'Finished the chapter I had been avoiding for a month.', 'Bad mood until the gym, then fine. It works every time.',
    'Watched the sunset from the roof of the faculty building.', 'Helped Kuba with integrals and learned them properly myself.', 'Phone in the other room. Best study session in weeks.',
    'New personal best on the 5 km and I still had something left.', 'Printed the gripper for the fourth time. Fourth time was the one.', 'Got a rejection today. It stung for an hour, then it did not.',
    'Everything took longer than planned and that is okay.', 'Learned one whole song on the guitar, badly, but whole.', 'Snowball effect: one small task, then ten more.',
    'Coffee with an old friend, three hours felt like twenty minutes.', 'Nothing went wrong today. Writing that down.', 'Exam is over. I walked home the long way.',
    'Woke up before the alarm and the city was silent.', 'I explained my project to a stranger and it made sense.', 'Skipped the gym, slept instead, right decision.',
    'The radio link works through two walls.', 'Finally cleaned my desk. My head feels cleaner too.', 'Argued, apologised, better than before.',
    'Read forty pages without checking anything.', 'A stranger returned my wallet with everything in it.', 'Today was mostly spreadsheets and rain.',
    'Solved it in the shower, of course.', 'Tutoring paid off, he passed his test.', 'First frost. Bike hands were a mistake.',
    'Wrote down what I actually want from next year.', 'Overslept, caught up, forgave myself.', 'Team meeting where everyone was actually prepared.',
    'Burned a motor driver. Smelled expensive.', 'Board games until two, no regrets.', 'Said thank you to someone who did not expect it.',
    'Small steps, but five of them.', 'Tried swimming again after a year. Lungs disagreed.', 'The simulation matched reality to two percent.',
    'I am more patient than I was in spring.', 'Mum visited, we walked everywhere.', 'Stayed off the news all day and missed nothing.',
    'Finished a book on the train and just sat there.', 'Got the internship interview!', 'Interview went better than I feared.',
    'Did the boring thing first. Everything after felt easy.', 'Rest day that was truly a rest day.', 'Found an old photo and sent it to everyone in it.',
    'Hard conversation, good outcome.', 'The new soldering iron is a joy.', 'My code compiled the first time. I do not trust it.',
    'Laughed so hard at lunch I cried.', 'Felt behind all day until I looked at the list of what is done.', 'Perfect pancakes. That is the entry.',
    'Learned to say “I do not know yet”.', 'Long queue, good podcast.', 'Midterm: 5.0. Worth every early morning.',
    'Tired in the good way.', 'Fixed the neighbour’s bike, got cake.', 'Watched the stars properly for the first time this year.',
    'Kept the streak alive with ten honest minutes.', 'Ten kilometres. Non-stop. Me.', 'Turned a no into a maybe.'];
  const line = deck(L0), extra = { sport: .5, friends: .3, family: .15, creative: .22, outside: .28, rest: .2, stress: .16 };
  const days = {};
  const KIND = { 'Robot arm firmware': 'build', 'Calculus problems': 'study', 'C++ game': 'code', 'Physics report': 'study', 'Control theory notes': 'study', 'Reading papers': 'read', 'Portfolio website': 'code', 'SolidWorks assembly': 'build' };
  let weight = 82.3, wave = 0;
  for (let i = 0; i <= N; i++) {
    const k = addDays(first, i), wd = parseKey(k).getDay(), wkend = wd === 0 || wd === 6, prog = i / N, last = k === t0;
    wave = wave * .6 + (rnd() - .5) * 2.5;
    const mood = clamp(Math.round(2.2 + prog * .5 + wave + (wkend ? .25 : 0)), 0, 4);
    const d = { date: k };
    const nh = new Date().getHours(), miss = !last && chance(.05 - prog * .04);
    const bm = ri(-45, 60) + (wkend ? 40 : 0), sl = clamp(6.7 + prog * .75 + (mood - 2) * .22 + (rnd() - .5) * 1.7 + (wkend ? .6 : 0), 4.6, 9.6);
    const bed = (23 * 60 + bm + 1440) % 1440, wake = (bed + Math.round(sl * 60)) % 1440;
    if (!miss) Object.assign(d, { bed: fromMin(bed), wake: fromMin(wake), sleepH: Math.round(sl * 10) / 10, sleepQ: clamp(Math.round(sl - 4 + (rnd() - .5)), 1, 5) });
    const part = last ? clamp((nh - 6) / 15, .1, 1) : 1;
    if (!miss) d.water = Math.max(250, Math.round((1050 + prog * 550 + rnd() * 1250) * part / 250) * 250);
    if (!miss) d.steps = Math.round((5200 + prog * 2400 + rnd() * 5200 + (wd === 6 ? 2600 : 0)) * part);
    weight += -.024 + (rnd() - .5) * .22;
    if (i % 3 === 0 || last) d.weight = Math.round(weight * 10) / 10;
    if (!miss) {
      d.mood = last ? 3 : mood; d.moodAt = at(k, 21, ri(0, 50)); d.energy = clamp(mood + 1 + (chance(.3) ? pick([-1, 1]) : 0), 1, 5);
      const tg = wkend ? [] : ['study'];
      for (const t in extra) if (chance(extra[t] * (t === 'stress' ? (mood < 2 ? 3 : .6) : mood > 2 ? 1.2 : .7))) tg.push(t);
      d.tags = tg.slice(0, 4);
      if (!last && chance(i > N - 75 ? .92 : .6)) { d.line = line(); d.lineAt = d.moodAt + 60000; }
    }
    if (last) { delete d.moodAt; d.line = nh >= 18 ? 'Looked back at nine months of this. It adds up.' : ''; }
    days[k] = d;
    S.recs['day:' + k] = plRec({ ...d, id: 'day:' + k, type: 'day', u: at(k, 22) });

    /* ---- focus sessions ---- */
    const works = [['Robot arm firmware', 3 + prog * 3], ['Calculus problems', 3], ['C++ game', 2 + prog], ['Physics report', 1.6], ['Control theory notes', 1.4], ['Reading papers', 1], ['Portfolio website', prog > .5 ? 2 : .3], ['SolidWorks assembly', 1.8]];
    const wPick = () => { let r = rnd() * works.reduce((a, w) => a + w[1], 0); for (const w of works) if ((r -= w[1]) <= 0) return w[0]; return works[0][0]; };
    const slots = shuffle([[8, 5], [10, 40], [13, 45], [15, 40], [18, 50], [20, 10]]).slice(0, clamp((wkend ? 1 : 2) + ri(0, 2) - (i > N - 40 ? 0 : chance(.14) ? 3 : 0) + (prog > .6 ? 1 : 0), i > N - 40 ? 1 : 0, 5));
    if (last && !slots.some(s => s[0] === 8)) slots.push([8, 5]);
    slots.forEach(([h, m]) => {
      const full = chance(.86), base = pick([25, 25, 50, 50, 50, 90]), min = full ? base : ri(9, base - 3), s = at(k, h, m + ri(0, 12));
      const lb = wPick();
      if (s + min * 60000 < now) rec('sess', { start: s, end: s + min * 60000, min, label: lb, cat: KIND[lb] || 'other', taskId: '', full, note: chance(.12) ? pick(['Left off at the last example', 'Went well, phone away', 'Needs one more pass', 'Finally clicked']) : '' }, s);
    });

    /* ---- workouts ---- */
    const wo = { 1: ['Gym', 60, ['Push day, bench 70 × 5', 'Push, felt strong', 'Shoulders and chest']], 3: ['Gym', 60, ['Pull day, 8 clean pull-ups', 'Rows and deadlifts', 'Pull, short rests']], 4: ['Run', 38, ['Easy 6 km with Kuba', 'Intervals 6 × 400 m', 'Tempo, 5 km']], 5: ['Gym', 55, ['Legs, squat 90 × 5', 'Legs, lighter week']], 6: ['Run', 58, ['Long run by the river', '10 km, steady', 'Forest loop']], 0: ['Yoga', 25, ['Slow stretch', 'Hips and back']] }[wd];
    if (wo && !miss && chance(wd === 0 ? .4 : .7 + prog * .2)) { const c = at(k, wd === 6 ? 10 : 18, ri(20, 55)); if (c < now) rec('wo', { date: k, kind: wo[0], min: wo[1] + ri(-2, 3) * 5, note: pick(wo[2]) }, c); }

    /* ---- money ---- */
    const dom = parseKey(k).getDate();
    const tx = (kind, cat, amt, note, h) => { const c = at(k, h, ri(0, 55)); if (c < now) rec('tx', { date: k, amt: Math.round(amt * 100) / 100, kind, cat, note }, c); };
    if (dom === 1) tx('in', 'Income', 900, 'Scholarship', 9);
    if (dom === 10) tx('in', 'Income', 1450 + ri(-4, 6) * 25, 'Part-time job', 10);
    if (wd === 4 && chance(.85)) tx('in', 'Income', 90, 'Tutoring', 15);
    if (dom === 2) { tx('out', 'Home', 620, 'Dorm room', 8); tx('out', 'Transport', 55, 'Monthly ticket', 8); }
    if (dom === 5) { tx('out', 'Subscriptions', 23.99, 'Music', 7); tx('out', 'Subscriptions', 29, 'Cloud storage', 7); }
    if (dom === 3) tx('out', 'Health', 119, 'Gym pass', 17);
    if (chance(.55)) tx('out', 'Food', 18 + rnd() * 48, pick(['Groceries', 'Groceries', 'Market', 'Bakery and fruit']), 17);
    if (chance(.42)) tx('out', 'Food', 14 + rnd() * 16, pick(['Lunch', 'Canteen', 'Coffee and a sandwich', 'Pierogi']), 13);
    if (wkend && chance(.65)) tx('out', 'Fun', 22 + rnd() * 48, pick(['Cinema', 'Board game café', 'Pizza with friends', 'Concert ticket', 'Bowling']), 20);
    if (chance(.05)) tx('out', 'Learning', 25 + rnd() * 85, pick(['Used textbook', 'Online course', 'Electronics parts', 'Filament', 'Sensors']), 12);
    if (chance(.05)) tx('out', 'Transport', 12 + rnd() * 34, pick(['Train home', 'Bike repair', 'Taxi']), 16);
  }
  [['Food', 900], ['Home', 650], ['Fun', 300], ['Transport', 150], ['Health', 150], ['Learning', 150], ['Subscriptions', 60]].forEach(([nm, limit], i) => rec('cat', { n: nm, limit, order: i }, at(first, 9)));

  /* ---- habits ---- */
  const hour = { Workout: 18, 'Read 20 minutes': 22, 'Study 2 hours': 16, 'No screens before bed': 22, 'Morning stretch': 7, 'Practice guitar': 20 };
  [['Morning stretch', 7, .6, 34], ['Study 2 hours', 6, .74, 0], ['Workout', 4, .56, 0], ['Read 20 minutes', 7, .66, 61], ['Practice guitar', 3, .36, 0], ['No screens before bed', 7, .45, 9]].forEach(([nm, target, p, run], i) => {
    const h = {};
    for (let j = 0; j <= N; j++) {
      const k = addDays(first, j), c = at(k, hour[nm], ri(0, 50));
      if (c < now && k !== t0 ? (j >= N - run || (j !== N - run - 1 && chance(p + j / N * .22))) : c < now) h[k] = c;
    }
    rec('habit', { n: nm, target, days: h, order: i }, at(first, 9));
  });

  /* ---- tasks: a long done list + a living open list ---- */
  const T0 = [['Solve calculus set {n}', 'calculus'], ['Read mechanics chapter {n}', 'mechanics'], ['Physics lab report {n}', 'physics'], ['Rewrite lecture notes', 'study'], ['Prepare questions for the tutorial', 'calculus'], ['Test motor driver', 'robot'], ['Calibrate joint {n}', 'robot'], ['Print gripper v{n}', 'robot'], ['Order bearings and screws', 'robot'], ['Fix the radio dropouts', 'robot'], ['Refactor the collision code', 'code'], ['Write unit tests', 'code'], ['Push the week’s code to GitHub', 'code'], ['Review pull request from Ola', 'code'], ['Clean the kitchen', 'home'], ['Laundry', 'home'], ['Pay the dorm', 'home'], ['Buy groceries for the week', 'home'], ['Call grandma', 'family'], ['Birthday present for mum', 'family'], ['Book the dentist', 'health'], ['Meal prep', 'health'], ['Plan next week', 'review'], ['Empty the inbox', 'review'], ['Back up the laptop', 'review'], ['Prepare tutoring material', 'work'], ['Send invoice for tutoring', 'work'], ['Update the CV', 'career'], ['Write to the internship coordinator', 'career']];
  const td = deck(T0), nums = {};
  for (let i = 0; i < N; i++) {
    const k = addDays(first, i), wd = parseKey(k).getDay();
    for (let j = ri(0, 3) + (wd > 0 && wd < 6 ? 1 : 0); j > 0; j--) {
      const [t, tag] = td(); nums[t] = (nums[t] || 0) + 1;
      rec('task', { title: t.replace('{n}', nums[t]), notes: '', pri: pick([0, 0, 0, 1, 2, 3]), due: k, s: '', e: '', tag, subs: [], done: true, doneAt: at(k, ri(8, 21), ri(0, 59)) }, at(k, 7, ri(0, 59)) - ri(0, 4) * 864e5);
    }
  }
  const open = (title, due, pri, tag, f = {}, ago = ri(1, 9)) => rec('task', { title, notes: '', pri, due: due == null ? '' : addDays(t0, due), s: '', e: '', tag, subs: [], done: false, doneAt: 0, ...f }, now - ago * 864e5);
  const st = (...a) => a.map(([t, d], i) => ({ id: 's' + i, t, d }));
  open('Return library books', -1, 0, 'home');
  open('Finish inverse kinematics for the arm', 0, 1, 'robot', { notes: 'Two-link solution first, then add the wrist. Check the singularity near full stretch.', subs: st(['Derive the equations', true], ['Implement solve()', true], ['Limit joint speeds', false], ['Test on the real arm', false]) });
  open('Calculus set 27', 0, 2, 'calculus', { subs: st(['Problems 1–5', true], ['Problems 6–10', false]) });
  open('Meeting with thesis supervisor', 0, 2, 'study', { s: '14:30', e: '15:00' });
  open('Reply to the internship offer', 0, 0, 'career');
  open('Buy filament', 0, 3, 'home');
  open('Water the plants', 1, 0, 'home', { rep: 'd3' }); open('Weekly review', 4, 2, 'review', { rep: 'weekly' });
  open('Slides for the robotics club', 1, 2, 'robot', { subs: st(['Outline', true], ['Photos', false], ['Rehearse once', false]) });
  open('Mechanics chapter 12', 1, 0, 'mechanics'); open('Tune the PID on joint 2', 2, 2, 'robot'); open('Write the save system', 3, 0, 'code', { notes: 'Plain text file first. Versioned header.' });
  open('Physics lab report 14', 4, 1, 'physics', { subs: st(['Plots', false], ['Uncertainties', false], ['Conclusion', false]) });
  open('Dentist', 6, 0, 'health', { s: '09:30', e: '10:00' }); open('Plan the mountain weekend', 9, 0, 'friends'); open('Register for spring courses', 13, 1, 'study');
  open('Sort photos from summer', null, 0, 'home', {}, 60); open('Learn Blender basics', null, 3, 'creative', {}, 40); open('Try the new climbing wall', null, 0, 'health', {}, 25);
  ['Plan the day', 'Calculus set 26', 'Clean the workbench'].forEach((t, i) => { const c = at(t0, 7 + i, 20); if (c < now) rec('task', { title: t, notes: '', pri: 0, due: t0, s: '', e: '', tag: ['review', 'calculus', 'robot'][i], subs: [], done: true, doneAt: c }, c - 864e5); });

  /* ---- deadlines ---- */
  ['Physics lab 1', 'Mechanics project', 'Calculus midterm', 'C++ milestone 1', 'Scholarship form', 'Electronics test', 'CAD assignment', 'Summer school application', 'C++ milestone 2', 'Physics exam', 'Robotics club demo', 'Tax form', 'Control theory quiz', 'Portfolio review']
    .forEach((nm, i) => { const d = addDays(first, 12 + i * 18), dn = addDays(d, -ri(0, 3)); rec('dl', { n: nm, d, notes: '', done: true, doneAt: at(dn, ri(12, 21), 10) }, at(addDays(d, -ri(10, 25)), 10)); });
  [['Physics lab report', 2, 12], ['Control theory midterm', 5, 20], ['Robot arm demo day', 9, 45], ['C++ project hand-in', 16, 40], ['Internship contract', 24, 10], ['Thesis topic', 41, 14]]
    .forEach(([nm, d, ago]) => rec('dl', { n: nm, d: addDays(t0, d), notes: '', done: false, doneAt: 0 }, now - ago * 864e5));

  /* ---- goals ---- */
  const goal = (nm, cat, startAgo, due, why, ms, doneAgo) => rec('goal', { n: nm, cat, due: due == null ? '' : addDays(t0, due), why, p: 0, done: doneAgo != null, doneAt: doneAgo != null ? at(addDays(t0, -doneAgo), 19) : 0,
    ms: ms.map(([t, ago], i) => ({ id: 'm' + i, t, d: ago != null, at: ago != null ? at(addDays(t0, -ago), 17, 30) : 0 })) }, at(addDays(t0, -startAgo), 10));
  goal('Build a 3-axis robot arm', 'Projects', 230, 9, 'Proof that I can take an idea all the way.', [['CAD model', 190], ['Print all parts', 141], ['Motors and drivers', 97], ['Firmware v1', 52], ['Inverse kinematics', null], ['Demo day', null]]);
  Object.assign(goal('Semester GPA of 4.8', 'Study', 85, 45, 'Keeps the scholarship.', [['Calculus midterm', 38], ['Electronics test', 24], ['Control midterm', null], ['Final exams', null]]), { by: 'time', from: addDays(t0, -85) });
  goal('Run a half marathon', 'Health', 160, 110, '', [['5 km', 142], ['10 km', 71], ['15 km', 12], ['21.1 km', null]]);
  goal('Save 8 000 PLN', 'Money', 270, 90, 'Six months of calm.', [['2 000 saved', 201], ['4 000 saved', 117], ['6 000 saved', 20], ['8 000 saved', null]]);
  goal('Ship my C++ game', 'Skills', 120, 60, '', [['Movement', 104], ['Enemies', 77], ['Inventory', 41], ['Save system', null], ['Release build', null]]);
  Object.assign(goal('Read 24 books this year', 'Personal', 270, 8, '', []), { by: 'num', cur: 22, tot: 24, unit: PL ? 'książek' : 'books' });
  goal('Play five songs on guitar', 'Personal', 150, null, '', [['Wonderwall', 121], ['Blackbird', 66], ['Dust in the Wind', 18], ['Fourth song', null], ['Fifth song', null]]);
  goal('Land a summer internship', 'Career', 180, null, '', [['CV', 160], ['Ten applications', 88], ['Offer', 6]], 6);
  goal('Run 10 km non-stop', 'Health', 265, null, '', [['5 km', 210], ['8 km', 112], ['10 km', 71]], 71);
  goal('Build the RC remote', 'Projects', 260, null, '', [['Pin plan', 244], ['Solder', 214], ['Radio link', 186]], 183);
  goal('Pass the B2 English exam', 'Skills', 250, null, '', [['Vocabulary', 170], ['Mock exam', 112], ['Exam', 98]], 98);
  goal('Ten pull-ups', 'Health', 220, null, '', [['Five', 160], ['Ten', 33]], 33);
  /* ---- studies ---- */
  const sj = (n, tag, also, gs, want, i) => { const s = rec('subj', { n, tag, also: PL ? also[1] : also[0], goal: want, order: i }, at(first, 9)); gs.forEach(([v, w, t, ago]) => rec('grade', { sid: s.id, v, w, t, date: addDays(t0, -ago) }, at(addDays(t0, -ago), 12))); return s; };
  const S1 = sj('Calculus', 'calculus', ['', 'analiz'], [[5, 2, 'Midterm', 38], [4.5, 1, 'Quiz', 61], [4, 1, 'Homework', 20]], '4.5', 0), S2 = sj('Control theory', 'control', ['', 'automatyk'], [[4, 1, 'Quiz', 30]], '4.5', 1), S3 = sj('Physics', 'physics', ['', 'fizyk'], [[4.5, 1, 'Lab', 47], [5, 1, 'Lab', 19], [3.5, 2, 'Test', 33]], '4', 2); sj('Mechanics', 'mechanics', ['', 'mechanik'], [[4, 2, 'Project', 26]], '4', 3); sj('Electronics', 'electronics', ['', 'elektronik'], [[4.5, 2, 'Test', 24]], '4.5', 4);
  Object.values(S.recs).filter(r => r.type === 'dl' && !r.done).forEach(r => { if (diffDays(r.d) === 5) Object.assign(r, { sid: S2.id, hrs: 14, prep: addDays(t0, -12) }); });
  rec('dl', { n: 'Physics exam', d: addDays(t0, 18), notes: '', done: false, doneAt: 0, sid: S3.id, hrs: 24, prep: addDays(t0, -10) }, now - 10 * 864e5); rec('dl', { n: 'Calculus exam', d: addDays(t0, 25), notes: '', done: false, doneAt: 0, sid: S1.id, hrs: 30, prep: addDays(t0, -14) }, now - 14 * 864e5);
  const gl = Object.values(S.recs).filter(r => r.type === 'goal' && !r.done), arm = gl.find(g => g.cat === 'Projects'), game = gl.find(g => g.cat === 'Skills'); Object.values(S.recs).forEach(r => { if (r.type === 'sess') { if (r.cat === 'build' && arm) r.gid = arm.id; else if (/C\+\+/.test(r.label) && game) r.gid = game.id; } });
  L.seeded = true;
  if (typeof T !== 'undefined') { T.label = dn('Finish inverse kinematics for the arm'); T.cat = 'build'; }
}

'use strict';
/* ==========================================================================
   SETTINGS — account & sync, targets, money, data (export / import / reset)
   ========================================================================== */
ACT['settings-open'] = () => openDrawer('settings', '');
let authBusy = false, authMsg = '';
DRAWERS.settings = () => {
  const st = SET(), u = Sync.user, hasCfg = !!Sync.client;
  const acct = DEMO ? `<p class="hint">Demo mode is on, so nothing here is saved or synced. Your own data is untouched.</p><div class="dr-foot left"><button class="btn primary" data-act="demo-toggle">Turn demo off</button></div>` : !CFG.supabaseUrl ? `<p class="hint">Sync is not configured in config.js.</p>`
    : !hasCfg ? `<p class="hint">Connecting to the sync server… (you may be offline)</p>`
    : u ? `<div class="acct"><div><b>${esc(u.email)}</b><small>${{ synced: 'Everything is synced', syncing: 'Syncing…', pending: 'Saving…', offline: 'Offline — will sync when back online', error: 'Sync problem: ' + esc(Sync.err) }[Sync.status] || ''}</small></div></div>
        <div class="dr-foot left"><button class="btn" data-act="sync-now">Sync now</button><button class="btn ghost" data-act="sign-out">Sign out</button></div>`
    : `<p class="hint">Sign in with the same account you use for Listo. Your data then syncs between this computer and your phone.</p>
      <form class="authf" data-form="sign-in"><input id="aEmail" type="email" placeholder="Email" autocomplete="email" required><input id="aPass" type="password" placeholder="Password" autocomplete="current-password" required minlength="6">
      <div class="frow"><button class="btn primary" ${authBusy ? 'disabled' : ''}>Sign in</button><button type="button" class="btn ghost" data-act="sign-up" ${authBusy ? 'disabled' : ''}>Create account</button></div></form>
      ${authMsg ? `<p class="hint warn">${esc(authMsg)}</p>` : ''}`;
  return drHead('Settings', 'Life OS') + `
  <div class="sec"><h4>Account &amp; sync</h4>${acct}</div>
  <div class="sec"><h4>You</h4><label class="fl">Your name<input data-in="set-f" data-f="name" value="${esc(st.name)}" placeholder="Wanderer" autocomplete="off"></label></div>
  <div class="sec"><h4>Daily targets</h4><div class="frow">
    <label class="fl sm">Water (ml)<input type="number" min="250" step="250" data-ch="set-num" data-f="waterGoal" value="${st.waterGoal}"></label>
    <label class="fl sm">Sleep (h)<input type="number" min="4" max="12" step="0.5" data-ch="set-num" data-f="sleepGoal" value="${st.sleepGoal}"></label>
    <label class="fl sm">Steps<input type="number" min="1000" step="500" data-ch="set-num" data-f="stepsGoal" value="${st.stepsGoal}"></label></div></div>
  <div class="sec"><h4>Money</h4><div class="frow"><label class="fl sm">Currency<input data-in="set-f" data-f="currency" value="${esc(st.currency)}" maxlength="4" autocomplete="off"></label></div></div>
  ${DEMO ? '' : `<div class="sec"><h4>Your data</h4>
    <p class="hint">Everything lives on this device${u ? ' and in your private sync row' : ''}. Export a copy any time — the file also imports the old Life OS dashboard export.</p>
    <div class="dr-foot left"><button class="btn" data-act="export">Export (JSON)</button><label class="btn">Import…<input type="file" accept="application/json,.json" data-ch="import" hidden></label><button class="btn danger" data-act="reset-local">Erase this device</button></div></div>`}
  <div class="sec"><h4>Install</h4><p class="hint"><b>Windows:</b> install Life OS from the GitHub Releases page (see GUIDE.md), or in Edge/Chrome use the install icon in the address bar.<br><b>Android:</b> Chrome → ⋮ → Install app. <b>iPhone:</b> Safari → Share → Add to Home Screen.</p></div>
  <div class="sec"><h4>Keyboard</h4><p class="hint"><b>1–8</b> switch tabs · <b>N</b> new task · <b>Space</b> start/pause on Focus · <b>Esc</b> close</p></div>
  <p class="hint ver">Version ${esc(document.querySelector('meta[name=lo-version]').content)}</p>`;
};
INPUT['set-f'] = el => { later('set' + el.dataset.f, () => setSet({ [el.dataset.f]: el.value.trim().slice(0, 40) })); };
CHANGE['set-num'] = el => { const v = parseFloat(el.value); if (!(v > 0)) return false; setSet({ [el.dataset.f]: v }); };
FORM['sign-in'] = f => {
  const e = $('#aEmail', f).value.trim(), p = $('#aPass', f).value;
  authBusy = true; authMsg = ''; renderDrawer();
  Sync.signIn(e, p).then(() => { authMsg = ''; toast('Signed in — syncing'); })
    .catch(err => { authMsg = /invalid/i.test(err.message) ? 'Wrong email or password.' : /confirm/i.test(err.message) ? 'Confirm your email first (check your inbox).' : err.message; })
    .finally(() => { authBusy = false; renderDrawer(); });
  return false;
};
ACT['sign-up'] = () => {
  const e = $('#aEmail').value.trim(), p = $('#aPass').value;
  if (!e || p.length < 6) { authMsg = 'Enter an email and a password of at least 6 characters.'; return; }
  authBusy = true; authMsg = ''; renderDrawer();
  Sync.signUp(e, p).then(d => { authMsg = d && d.session ? '' : 'Account created — confirm it from the email, then sign in.'; })
    .catch(err => { authMsg = err.message; })
    .finally(() => { authBusy = false; renderDrawer(); });
  return false;
};
ACT['sign-out'] = () => { if (!confirm('Sign out? Your data stays on this device.')) return false; Sync.signOut(); return false; };
ACT['sync-now'] = () => { Sync.pull(); return false; };
ACT.export = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
  a.download = `life-os-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return false;
};
ACT['reset-local'] = () => {
  if (DEMO) return false;
  if (!confirm(Sync.user ? 'Erase Life OS data on this device? Your synced copy stays on the server and comes back when you sign in.' : 'Erase ALL Life OS data on this device? This cannot be undone — export first if unsure.')) return false;
  WIPE = true; localStorage.removeItem(KEY); localStorage.removeItem(LKEY); location.reload(); return false;
};
CHANGE.import = el => {
  const file = el.files && el.files[0]; if (!file) return false;
  file.text().then(txt => {
    let data; try { data = JSON.parse(txt); } catch (e) { toast('That file is not valid JSON'); return; }
    let incoming;
    if (data && data.v === 5 && data.recs) incoming = data;
    else if (data && (data.v === 4 || data.v === 3) && data.tasks) incoming = fromV4(data);
    else { toast('Unknown file — export from Life OS first'); return; }
    const n = Object.keys(incoming.recs).length;
    if (!confirm(`Import ${n} items? They are merged with what you have.`)) return;
    S = mergeStates(S, incoming); persist(); touched(); render(false); toast(`Imported ${n} items`);
  });
  el.value = '';
  return false;
};
// convert the older single-page dashboard export (lifeos.v3 / v4)
function fromV4(o) {
  const recs = {}, now = Date.now(), r = (type, f) => { const id = uid(); recs[id] = { ...f, id, type, created: now, u: now }; };
  (o.tasks || []).forEach(t => r('task', { title: t.t || 'Task', notes: '', pri: 0, due: '', s: '', e: '', tag: '', subs: [], done: !!t.done, doneAt: t.done ? now : 0 }));
  (o.plan || []).forEach(p => r('plan', { n: p.n, s: p.s, e: p.e, date: today(), rep: 'once', skip: [] }));
  (o.deadlines || []).forEach(d => r('dl', { n: d.n, d: d.d, notes: '', done: false, doneAt: 0 }));
  Object.entries(o.focus || {}).forEach(([k, m]) => { if (m > 0) { const s = parseKey(k).setHours(12, 0, 0, 0); r('sess', { start: s, end: s + m * 60000, min: m, label: 'Imported', taskId: '', full: true, manual: true }); } });
  (o.goals || []).forEach(g => r('goal', { n: g.n, cat: 'Personal', due: '', why: '', p: g.p || 0, ms: [], done: false, doneAt: 0 }));
  (o.habits || []).forEach(h => { const days = {}; Object.keys(h.days || {}).forEach(k => { days[k] = parseKey(k).getTime(); }); r('habit', { n: h.n, target: 7, days, order: now }); });
  const days = {};
  Object.entries(o.body || {}).forEach(([k, b]) => { days[k] = { ...(days[k] || {}), water: b.water || 0, steps: b.steps || null, sleepH: b.sleep || null }; });
  Object.entries(o.journal || {}).forEach(([k, t]) => { if (t) days[k] = { ...(days[k] || {}), line: t }; });
  Object.entries(o.mood || {}).forEach(([k, m]) => { days[k] = { ...(days[k] || {}), mood: m }; });
  Object.entries(days).forEach(([k, f]) => { recs['day:' + k] = { ...f, id: 'day:' + k, type: 'day', date: k, u: now }; });
  if (o.money) {
    (o.money.budget || []).forEach((b, i) => r('cat', { n: b.n, limit: b.l || 0, order: i }));
    (o.money.tx || []).forEach(t => r('tx', { date: t.d, amt: t.a, kind: 'out', cat: t.c, note: '' }));
  }
  const set = { ...SET() };
  if (o.name) set.name = o.name;
  if (o.money && o.money.balance) set.opening = Math.round(((o.money.balance || 0) + (o.money.tx || []).reduce((a, t) => a + (t.a || 0), 0)) * 100) / 100;
  if (o.name || (o.money && o.money.balance)) recs.settings = { ...set, id: 'settings', type: 'set', u: now };
  return { v: 5, recs };
}

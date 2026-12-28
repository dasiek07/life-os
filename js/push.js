'use strict';
/* ==========================================================================
   NOTIFICATIONS — every device decides for itself: on or off, and about what.
   The app writes the messages of the next two weeks to lifeos_due; the server
   sends them, so they come even when the app is closed. Where the server cannot
   reach (the Windows app, or not set up yet) the open app shows them itself.
   ========================================================================== */
const NK = [['plan', 'Planned blocks', 'a few minutes before they start'], ['task', 'Tasks with a time', 'when it is time'], ['dl', 'Deadlines', 'the day before and on the day, at 9:00'], ['timer', 'Focus timer', 'when a timer or a break is over'], ['habit', 'Habits', 'at 20:00, if some are still open'], ['journal', 'Journal', 'at 21:30, if the day has no line yet, and on Sunday at 18:00 for the weekly review'], ['partner', 'Your person', 'a hello, a plan together, an answer']];
const Ntf = {
  key: '', sub: null, list: [], srv: '', err: '', t: 0, t2: 0, busy: false, last: '',
  get me() { return L.ntf || (L.ntf = { on: 0, kinds: NK.map(x => x[0]), name: devName(), shown: {} }); },
  can: () => 'Notification' in window, ios: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,
  home: () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true,
  granted() { return this.can() && Notification.permission === 'granted'; },
  async init() { if (DEMO || !Sync.user) return; await this.pull(); if (this.me.on) await this.join(true); this.dirty(); },
  async pull() { if (DEMO || !Sync.user) return; const { data, error } = await Sync.client.from('lifeos_devices').select('endpoint,dev,name,active,kinds').order('seen_at', { ascending: false }); if (error) { this.srv = 'none'; } else { this.srv = 'ok'; this.list = data || []; const m = this.list.find(d => d.dev === L.dev); if (m && !!this.me.on !== m.active) { this.me.on = m.active ? 1 : 0; saveL(true); } if (m) this.me.kinds = m.kinds; } setRefresh(); },
  // let the server reach this device
  async join(quiet) {
    if (DEMO || !Sync.user || !('serviceWorker' in navigator) || !('PushManager' in window) || !this.granted() || this.srv === 'none') return false;
    try {
      if (!this.key) { const r = await fetch(CFG.supabaseUrl + '/functions/v1/lifeos-push?vapid', { headers: { apikey: CFG.supabaseKey } }); if (!r.ok) throw new Error('no key'); this.key = (await r.json()).publicKey; } if (!this.key) throw new Error('no key');
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((o, n) => setTimeout(() => n(new Error('no worker')), 8000))]), raw = atob(this.key.replace(/-/g, '+').replace(/_/g, '/')), k = Uint8Array.from(raw, c => c.charCodeAt(0)); let s = await reg.pushManager.getSubscription();
      const same = s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) === String(k); if (s && !same) { await s.unsubscribe(); s = null; } if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
      const j = s.toJSON(); this.sub = s; const have = this.list.find(d => d.endpoint === j.endpoint);
      if (!have || !have.active) { const { error } = await Sync.client.rpc('lifeos_device_save', { p_endpoint: j.endpoint, p_dev: L.dev, p_name: this.me.name, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_kinds: this.me.kinds, p_lang: LANG }); if (error) throw error; await this.pull(); } this.err = ''; return true;
    } catch (e) { this.sub = null; this.err = String(e && e.message || e); if (!quiet) console.warn('Life OS push:', this.err); return false; }
  },
  async on() {
    if (this.can() && !window.__TAURI_INTERNALS__ && Notification.permission === 'default') await Notification.requestPermission().catch(() => {});
    this.me.on = 1; saveL(); if (this.can() && !window.__TAURI_INTERNALS__ && Notification.permission === 'denied') toast('Notifications are blocked for this app in the system settings'); else { const ok = await this.join(); toast(ok ? 'Notifications are on for this device' : 'On, while the app is open on this device'); } this.dirty(); setRefresh();
  },
  async off() { this.me.on = 0; saveL(); const m = this.list.find(d => d.dev === L.dev); if (m) await this.edit(m.endpoint, { active: false }); setRefresh(); },
  async edit(ep, f) { const m = this.list.find(d => d.endpoint === ep); if (m) Object.assign(m, f); setRefresh(); const { error } = await Sync.client.from('lifeos_devices').update(f).eq('endpoint', ep); if (error) { toast('Could not reach the server'); this.pull(); } },
  async drop(ep) { this.list = this.list.filter(d => d.endpoint !== ep); setRefresh(); await Sync.client.from('lifeos_devices').delete().eq('endpoint', ep); },
  // everything worth saying in the next days: [id, time, kind, title, text, page]
  due(days = 14) {
    const o = [], now = Date.now(), t = today(), before = SET().ntfMin == null ? 10 : SET().ntfMin, at = (k, m) => parseKey(k).setHours(0, m, 0, 0), u = unmk, add1 = (id, ms, kind, a, b, url) => { if (ms > now - 60000) o.push([id + '-' + Math.round(ms / 60000).toString(36) + '-' + ttHash(a + b).slice(0, 5), ms, kind, u(a).slice(0, 200), u(b).slice(0, 400), './#' + url]); };
    for (let i = 0; i < days; i++) {
      const k = addDays(t, i); blocksFor(k).forEach(b => { if (b.kind === 'task') { if (!b.done) add1('t' + b.id, at(k, b.a), 'task', b.n, `${b.s}${b.e ? '–' + b.e : ''}`, 'tasks'); } else add1('b' + b.id, at(k, b.a - before), 'plan', b.n, `${b.s}–${b.e}${b.more ? ' · ' + b.more : ''}`, 'today'); });
      if (i < 7) { const hs = habits(), left = hs.filter(h => !(h.days && h.days[k])); if (hs.length && left.length) add1('h', at(k, 1200), 'habit', PL ? 'Nawyki na dziś' : 'Habits for today', i ? hs.slice(0, 5).map(h => h.n).join(', ') : left.slice(0, 5).map(h => h.n).join(', '), isVis('habits') ? 'habits' : 'today'); if (!(R('day:' + k) || {}).line) add1('j', at(k, 1290), 'journal', PL ? 'Jak minął dzień?' : 'How was your day?', PL ? 'Jedno zdanie wystarczy.' : 'One sentence is enough.', 'journal'); }
    }
    { const su = addDays(weekStart(t), 6), ws = weekStart(t); if (!rvRec(ws).doneAt && L.rvNo !== ws) add1('rv', at(su, 1080), 'journal', PL ? 'Tydzień się kończy' : 'The week is ending', PL ? 'Pięć minut na przegląd: co się udało i co dalej.' : 'Five minutes to look back: what you finished and what comes next.', 'review'); }
    all('dl').filter(d => !d.done && d.d >= t && diffDays(d.d) <= days).forEach(d => { add1('d1' + d.id, at(addDays(d.d, -1), 540), 'dl', (PL ? 'Jutro: ' : 'Tomorrow: ') + d.n, PL ? 'Termin' : 'Deadline', 'today'); add1('d0' + d.id, at(d.d, 540), 'dl', (PL ? 'Dziś: ' : 'Today: ') + d.n, PL ? 'Termin' : 'Deadline', 'today'); });
    if (T.run && isDown()) add1('tm' + L.dev, doneAtMs(), 'timer', T.brk ? (PL ? 'Koniec przerwy' : 'Break is over') : PL ? 'Czas minął' : 'Time is up', T.brk ? '' : typeOf(T.cat).n + (T.label ? ': ' + T.label : ''), 'focus'); return o.sort((a, b) => a[1] - b[1]).slice(0, 240);
  },
  dirty() { this.q = null; if (DEMO) return; clearTimeout(this.t); this.t = setTimeout(() => this.push(), 3000); },
  async push() {
    if (DEMO || !Sync.user || this.srv !== 'ok' || !this.list.some(d => d.active)) return; if (this.busy) { this.dirty(); return; } const l = this.due(), s = l.map(x => x[0]).join(); if (s === this.last) return; this.busy = true;
    try {
      const { data, error } = await Sync.client.from('lifeos_due').select('id').eq('sent', false).gt('fire_at', new Date().toISOString()).limit(1000); if (error) throw error; const want = new Set(l.map(x => x[0])), have = new Set((data || []).map(x => x.id));
      // the running timer belongs to one device only, so the others leave it alone
      const gone = [...have].filter(i => !want.has(i) && !(i.startsWith('tm') && !i.startsWith('tm' + L.dev))), add2 = l.filter(x => !have.has(x[0])).map(x => ({ user_id: Sync.user.id, id: x[0], fire_at: new Date(x[1]).toISOString(), kind: x[2], title: x[3] || '·', body: x[4], url: x[5] }));
      for (let i = 0; i < gone.length; i += 80) { const r = await Sync.client.from('lifeos_due').delete().in('id', gone.slice(i, i + 80)); if (r.error) throw r.error; }
      if (add2.length) { const r = await Sync.client.from('lifeos_due').upsert(add2, { onConflict: 'user_id,id', ignoreDuplicates: true }); if (r.error) throw r.error; } this.last = s;
    } catch (e) { this.err = String(e && e.message || e); } finally { this.busy = false; }
  },
  // the open app speaks for itself where the server does not
  tick() {
    if (DEMO || !this.me.on || this.sub) return; const n = Date.now(); if (!this.q || this.qAt !== nowMin()) { this.q = this.due(1); this.qAt = nowMin(); }
    this.q.filter(x => x[1] <= n && x[1] > n - 60000 && !this.me.shown[x[0]] && this.me.kinds.includes(x[2])).forEach(x => { this.me.shown[x[0]] = n; for (const i in this.me.shown) if (n - this.me.shown[i] > 1728e5) delete this.me.shown[i]; saveL(true); if (x[2] !== 'timer' || document.hidden) this.show(x); });
  },
  show(x) {
    if (!this.granted() || !document.hidden && document.hasFocus()) { toast(mk(x[3] + (x[4] ? ' · ' + x[4] : ''))); AU.play('add'); return; } const o = { body: x[4], tag: x[0], icon: 'icon-192.png', badge: 'icon-192.png', data: { url: x[5] } };
    try { const w = new Notification(x[3], o); w.onclick = () => { window.focus(); go(x[5].split('#')[1]); w.close(); }; } catch (e) { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification(x[3], o)).catch(() => {}); }
  },
};
function devName() { const u = navigator.userAgent, t = window.__TAURI_INTERNALS__; return t ? 'Windows app' : /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android phone' : 'Android tablet') : /Windows/.test(u) ? 'Windows browser' : /Mac/.test(u) ? 'Mac' : 'Computer'; }
ACT['nt-me'] = () => { Ntf.me.on ? Ntf.off() : Ntf.on(); return false; };
ACT['nt-kind'] = el => { const ep = el.dataset.ep, v = el.dataset.v, m = ep ? Ntf.list.find(d => d.endpoint === ep) : null, l = m ? m.kinds : Ntf.me.kinds, n = l.includes(v) ? l.filter(x => x !== v) : [...l, v]; if (!m || m.dev === L.dev) { Ntf.me.kinds = n; saveL(); } if (m) Ntf.edit(ep, { kinds: n }); };
ACT['nt-dev'] = el => { const m = Ntf.list.find(d => d.endpoint === el.dataset.ep); if (m) Ntf.edit(m.endpoint, { active: !m.active }); };
ACT['nt-drop'] = el => { Ntf.drop(el.dataset.ep); return false; };
ACT['nt-test'] = () => { const x = ['test' + Date.now(), Date.now(), 'plan', PL ? 'Tak to wygląda' : 'This is how it looks', PL ? 'Powiadomienia działają na tym urządzeniu.' : 'Notifications work on this device.', './#today']; if (Ntf.granted()) { const o = { body: x[4], tag: x[0], icon: 'icon-192.png', data: { url: x[5] } }; (navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.ready.then(r => r.showNotification(x[3], o)) : Promise.reject()).catch(() => { try { new Notification(x[3], o); } catch (e) {} }); } else toast(x[3]); return false; };
INPUT['nt-name'] = el => later('ntn', () => { const n = el.value.trim().slice(0, 40) || devName(); Ntf.me.name = n; saveL(); const m = Ntf.list.find(d => d.dev === L.dev); if (m) Ntf.edit(m.endpoint, { name: n }); });
SECS.splice(SECS.findIndex(s => s[0] === 'account'), 0, ['notify', 'Notifications']);
SEC.notify = () => {
  const me = Ntf.me, mine = Ntf.list.find(d => d.dev === L.dev), kinds = (l, ep) => `<div class="tags">${NK.map(([k, n]) => `<button class="tg ${l.includes(k) ? 'on' : ''}" data-act="nt-kind" data-v="${k}" data-ep="${esc(ep)}">${n}</button>`).join('')}</div>`, others = Ntf.list.filter(d => d.dev !== L.dev);
  const st = DEMO ? 'Demo mode is on. Turn it off first.' : Ntf.ios() && !Ntf.home() ? 'On an iPhone or iPad first add Life OS to the Home Screen: Share, then Add to Home Screen. Open it from there and come back here.' : window.__TAURI_INTERNALS__ ? (me.on ? 'On. The Windows app shows them inside its own window, with a sound, while it is running.' : 'Off on this device') : Ntf.can() && Notification.permission === 'denied' ? 'Blocked by the system or the browser. Allow notifications for Life OS there first.' : !me.on ? 'Off on this device' : Ntf.sub ? 'On, also when the app is closed' : !Sync.user ? 'On while the app is open. Sign in to get them when it is closed.' : 'On while the app is open. The server part is not ready yet.';
  return `<h3>Notifications</h3><p class="hint">Every device has its own switch, so the phone can speak while the computer stays quiet.</p><div class="sth">This device</div>
    <div class="ntd ${me.on ? 'on' : ''}"><div class="ntd-h"><input data-in="nt-name" value="${esc(tr(me.name))}" maxlength="40" autocomplete="off" aria-label="Name of this device"><small>${st}</small>${sw(me.on, `data-act="nt-me" ${DEMO ? 'disabled' : ''}`, 'Notifications on this device')}</div>${me.on ? kinds(me.kinds, mine ? mine.endpoint : '') + '<button class="link" data-act="nt-test">Show me one</button>' : ''}</div>
    <div class="sth">Your other devices</div>${others.map(d => `<div class="ntd ${d.active ? 'on' : ''}"><div class="ntd-h"><b>${esc(tr(d.name))}</b><small>${d.active ? 'On' : 'Off'}</small>${sw(d.active, `data-act="nt-dev" data-ep="${esc(d.endpoint)}"`, d.name)}</div>${d.active ? kinds(d.kinds, d.endpoint) : ''}<button class="link" data-act="nt-drop" data-ep="${esc(d.endpoint)}">Forget this device</button></div>`).join('') || '<p class="hint">Open Life OS on your phone, sign in and turn notifications on there. It then shows up here too.</p>'}
    <div class="sth">Times</div>${opt('Before a planned block', '', pick('ntfMin', [[0, 'At the start'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min']]))}<div class="ntk">${NK.map(([, n, d]) => `<p><b>${n}</b> ${d}</p>`).join('')}</div>`;
};
DEF_SET.ntfMin = 10;
{ const w = f => (...a) => { const r = f(...a); Ntf.dirty(); Pair.dirty(); return r; }; tmStart = w(tmStart); tmPause = w(tmPause); tmReset = w(tmReset); }
setInterval(() => Ntf.tick(), 10000);

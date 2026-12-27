'use strict';
/* ==========================================================================
   PAIR — two accounts, one shared Calendar.
   Each side writes a small copy of its own times to lifeos_shared, and only
   the connected person can read it. Nothing else ever leaves the account.
   shared data: { v, name, col, days: { key: [[s,e,name,kind,id,together,more]…] },
                  foc: { key: [[a,b,type,colour]…] }, live, resp: { id|day: yes|no }, ping }
   ========================================================================== */
const Pair = {
  st: 'off', id: '', data: null, at: 0, code: '', err: '', chan: null, t: 0, last: '', busy: false, seen: 0,
  // off = not connected, on = connected, none = server not prepared yet
  get on() { return DEMO || this.st === 'on'; },
  get p() { return DEMO ? demoPartner() : this.st === 'on' ? this.data : null; },
  get raw() { const p = this.p; return p && p.name || (PL ? 'Druga osoba' : 'Your person'); },
  get name() { return mk(this.raw); },
  get col() { const p = this.p; const c = p && /^#[0-9a-f]{6}$/i.test(p.col || '') ? p.col : '#e2a6c6'; return c.toLowerCase() !== myCol().toLowerCase() ? c : c.toLowerCase() === '#e2a6c6' ? '#9fb8ff' : '#e2a6c6'; },
  load() { try { const c = JSON.parse(localStorage.getItem('lifeos.pair')); if (c && c.id) { this.st = 'on'; this.id = c.id; this.data = safeShare(c.data); this.at = c.at || 0; this.seen = c.seen || 0; } } catch (e) {} },
  save() { try { this.st === 'on' ? localStorage.setItem('lifeos.pair', JSON.stringify({ id: this.id, data: this.data, at: this.at, seen: this.seen })) : localStorage.removeItem('lifeos.pair'); } catch (e) {} },
  reset() { this.st = 'off'; this.id = ''; this.data = null; this.last = ''; if (this.chan && Sync.client) Sync.client.removeChannel(this.chan); this.chan = null; this.save(); this.show(); },
  show() { ver++; idx = null; softRender(); setRefresh(); if (drawer && drawer.kind === 'pair') renderDrawer(); },
  fail(e) { const m = (e && (e.message || e.details)) || String(e); if (/lifeos_(partner|shared|links|invite|join)|schema cache|does not exist/i.test(m)) { this.st = this.st === 'on' ? 'on' : 'none'; this.err = 'The server is not prepared for sharing yet.'; } else this.err = /wrong code/.test(m) ? 'That code does not work. It may be used up or older than a day.' : /own code/.test(m) ? 'This is your own code. The other person has to type it.' : /already connected/.test(m) ? 'One of you is already connected with someone.' : navigator.onLine ? m : 'You are offline'; },
  async rpc(f, a) { const { data, error } = await Sync.client.rpc(f, a || {}); if (error) throw error; return data; },
  async pull() {
    if (DEMO || !Sync.user || !Sync.client || this.busy) return; this.busy = true;
    try {
      const id = await this.rpc('lifeos_partner'); if (DEMO) return;
      if (!id) { if (this.st !== 'off') this.reset(); this.st = 'off'; this.err = ''; return; }
      const fresh = this.st !== 'on' || this.id !== id; this.st = 'on'; this.id = id; this.err = ''; this.code = '';
      const { data, error } = await Sync.client.from('lifeos_shared').select('data,saved_at').eq('user_id', id).maybeSingle(); if (error) throw error;
      const was = JSON.stringify(this.data); this.data = data ? safeShare(data.data) : null; this.at = data ? Date.parse(data.saved_at) : 0;
      const pg = this.data && this.data.ping; if (pg && pg.at > this.seen) { if (this.seen && Date.now() - pg.at < 36e5) { toast(pg.k === 'wave' ? `${this.name} is thinking of you` : `${this.name} planned something together`); snd('mood', 4); } this.seen = pg.at; } else if (!this.seen) this.seen = 1;
      if (!this.chan) this.listen(); this.save(); if (fresh || JSON.stringify(this.data) !== was) this.show();
      this.push(fresh);
    } catch (e) { this.fail(e); } finally { this.busy = false; }
  },
  listen() {
    if (this.chan) Sync.client.removeChannel(this.chan);
    this.chan = Sync.client.channel('lifeos-pair-' + this.id).on('postgres_changes', { event: '*', schema: 'public', table: 'lifeos_shared', filter: 'user_id=eq.' + this.id }, () => { clearTimeout(this.lt); this.lt = setTimeout(() => this.pull(), 400); }).subscribe();
  },
  dirty() { if (DEMO || this.st !== 'on') return; clearTimeout(this.t); this.t = setTimeout(() => this.push(), 2500); },
  // my own copy, sent only when something in it changed
  async push(force) {
    if (DEMO || this.st !== 'on' || !Sync.user) return; const d = myShare(), s = JSON.stringify(d); if (!force && s === this.last) return;
    try { const { error } = await Sync.client.from('lifeos_shared').upsert({ user_id: Sync.user.id, data: d, saved_at: new Date().toISOString() }); if (error) throw error; this.last = s; } catch (e) { this.fail(e); }
  },
  async invite() { try { this.err = ''; this.code = await this.rpc('lifeos_invite'); clearInterval(this.wait); let n = 0; this.wait = setInterval(() => { if (this.st === 'on' || ++n > 100 || !this.code) { clearInterval(this.wait); return; } this.pull(); }, 6000); } catch (e) { this.fail(e); } this.show(); },
  async join(c) { try { this.err = ''; await this.rpc('lifeos_join', { p_code: c }); await this.pull(); if (this.st === 'on') { closeDrawer(); toast('You are connected'); snd('end'); go('calendar'); } } catch (e) { this.fail(e); } this.show(); },
  async leave() { try { await this.rpc('lifeos_unlink'); this.reset(); toast('Disconnected. Nobody sees your calendar now.'); } catch (e) { this.fail(e); this.show(); } },
  async ping(k, text) {
    if (DEMO) { toast(k === 'wave' ? `${this.name} will see a small hello` : 'Sent'); return; } if (this.st !== 'on') return;
    if (k === 'wave' || k === 'plan') { this.sent = { k, at: Date.now() }; this.push(); }
    try { await this.rpc('lifeos_ping', { p_what: k, p_text: text || '' }); if (k === 'wave') toast(`${this.name} will see a small hello`); } catch (e) { this.fail(e); toast(this.err); }
  },
};
// what arrives was written by another account: keep only what is known, in the right shape
function safeShare(d) {
  if (!d || typeof d !== 'object') return null; const T5 = /^\d\d:\d\d$/, K = /^\d{4}-\d\d-\d\d$/, tx = (s, n = 80) => String(s == null ? '' : s).replace(/[\uE000\uE001]/g, '').slice(0, n), hx = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '', o = { v: 1, name: tx(d.name, 40), col: hx(d.col), days: {}, foc: {}, resp: {}, live: null, ping: null };
  for (const k in d.days || {}) if (K.test(k) && Array.isArray(d.days[k])) o.days[k] = d.days[k].slice(0, 40).filter(x => Array.isArray(x) && T5.test(x[0]) && T5.test(x[1])).map(x => [x[0], x[1], tx(x[2]), x[3] === 't' ? 't' : 'p', tx(x[4], 60).replace(/[^\w|:-]/g, ''), x[5] ? 1 : 0, tx(x[6], 60)]);
  for (const k in d.foc || {}) if (K.test(k) && Array.isArray(d.foc[k])) o.foc[k] = d.foc[k].slice(0, 60).filter(x => Array.isArray(x) && x[0] >= 0 && x[1] <= 1440 && x[1] > x[0]).map(x => [+x[0], +x[1], tx(x[2], 30), hx(x[3])]);
  for (const k in d.resp || {}) if (/^[\w|:-]{1,80}$/.test(k)) o.resp[k] = d.resp[k] === 'yes' ? 'yes' : 'no';
  if (d.live && +d.live.since > 0) o.live = { since: +d.live.since, type: tx(d.live.type, 30), col: hx(d.live.col) };
  if (d.ping && +d.ping.at > 0) o.ping = { k: d.ping.k === 'wave' ? 'wave' : 'plan', at: +d.ping.at }; return o;
}
const SHARE = () => ({ names: 1, tasks: 0, focus: 1, live: 1, ...(SET().share || {}) });
function myShare() {
  const sh = SHARE(), t = today(), days = {}, foc = {}, resp = {};
  for (let i = -35; i <= 120; i++) {
    const k = addDays(t, i), l = ownBlocks(k).filter(b => b.kind === 'plan' || sh.tasks); if (l.length) days[k] = l.slice(0, 40).map(b => { const p = R(b.id) || {}, open = sh.names || p.tog; return [b.s, b.kind === 'plan' ? b.e || fromMin(b.b) : fromMin(b.b), open ? b.n : '', b.kind === 'task' ? 't' : 'p', b.id, p.tog ? 1 : 0, open && b.more ? b.more : '']; });
    if (sh.focus && i <= 0 && i > -32) { const s = sessOn(k).flatMap(x => segsOf(x).map(g => { const [a, b] = span(g, k), ty = typeOf(x.cat); return [a, Math.max(a + 1, b), sh.names ? ty.n : '', ty.c]; })); if (s.length) foc[k] = s; }
  }
  all('resp').forEach(r => { if (r.k >= addDays(t, -7)) resp[r.on + '|' + r.k] = r.r; });
  const live = sh.live && active() && !T.brk && T.run ? { since: (T.segs[0] || [T.seg])[0], type: sh.names ? typeOf(T.cat).n : '', col: typeOf(T.cat).c } : null;
  return { v: 1, name: SET().name || '', col: SET().pcol || '#9fb8ff', days, foc, resp, live, ping: Pair.sent || (Pair.last ? JSON.parse(Pair.last).ping : null) };
}

/* ---------- reading both calendars the same way ---------- */
const myCol = () => SET().pcol || '#9fb8ff';
// w: me | you | both
function pairBlocks(k) { const p = Pair.p; return p && p.days[k] ? p.days[k].map(x => ({ id: x[4], kind: 'tog', w: x[5] ? 'both' : 'you', n: x[2] || (PL ? 'Zajęte' : 'Busy'), s: x[0], e: x[1], a: toMin(x[0]), b: blockEnd(x[0], x[1]), more: x[6], c: x[5] ? '#e6d68f' : Pair.col, hid: !x[2] })) : []; }
// something your person planned for both of you is also part of your own day, unless you said no
const togBlocks = k => Pair.on ? pairBlocks(k).filter(b => b.w === 'both' && respOf(b.id, k) !== 'no') : [];
const respId = (id, k) => 'resp:' + id + '|' + k, respOf = (id, k) => (R(respId(id, k)) || {}).r || '';
const theirResp = (id, k) => { const p = Pair.p; return p && p.resp[id + '|' + k] || ''; };
ACT['pair-resp'] = el => { const { id, k, v } = el.dataset, was = respOf(id, k), n = was === v ? '' : v; put({ id: respId(id, k), type: 'resp', on: id, k, r: n || 'yes' }); if (n) Pair.ping(n, `${el.dataset.n} · ${fmtDate(k)}`.replace(/[\uE000\uE001]/g, '')); };
ACT['pair-open'] = () => openDrawer('pair', '');
ACT['pair-invite'] = () => { Pair.invite(); return false; };
ACT['pair-copy'] = () => { navigator.clipboard.writeText(Pair.code).then(() => toast('Code copied'), () => toast('Could not reach the clipboard')); return false; };
ACT['pair-send'] = () => { const text = (PL ? 'Połączmy kalendarze w Life OS. Kod: ' : 'Let us connect our calendars in Life OS. Code: ') + Pair.code, url = CFG.siteUrl; if (navigator.share) navigator.share({ text, url }).catch(() => {}); else navigator.clipboard.writeText(text + ' ' + url).then(() => toast('Message copied, send it to your person'), () => {}); return false; };
FORM['pair-join'] = f => { const c = f.querySelector('input').value.replace(/[^a-z0-9]/gi, '').toUpperCase(); if (c.length !== 8) { toast('The code has 8 letters and numbers'); return false; } Pair.join(c); return false; };
ACT['pair-leave'] = () => { if (!confirm(`Stop sharing calendars with ${Pair.name}? You both stop seeing each other at once.`)) return false; Pair.leave(); return false; };
ACT['pair-wave'] = () => { Pair.ping('wave'); return false; };
ACT['share-t'] = el => { const s = SHARE(); setSet({ share: { ...s, [el.dataset.f]: s[el.dataset.f] ? 0 : 1 } }); };
ACT['pair-col'] = el => { setSet({ pcol: el.dataset.v }); };
const shareOpts = () => { const s = SHARE(), o = (f, t, h) => opt(t, h, sw(s[f], `data-act="share-t" data-f="${f}"`, t)); return o('names', 'Names of your blocks', 'Off means the other person only sees that you are busy') + o('focus', 'Your focus sessions', 'Times and types of work, not what you wrote') + o('live', 'When you are focusing right now', '') + o('tasks', 'Tasks that have a time', '') + opt('Your colour', 'This is how you look in both calendars', `<div class="swatches">${PCOLS.soft.map(c => `<button class="swc ${myCol() === c ? 'on' : ''}" style="--c:${c}" data-act="pair-col" data-v="${c}" aria-label="Colour"></button>`).join('')}</div>`); };
DRAWERS.pair = () => {
  if (Pair.on) return drHead(esc(Pair.name), DEMO ? 'A made-up person, only for the demo' : Pair.data ? `Calendar updated ${relDay(keyOf(Pair.at)).toLowerCase()} ${hm(Pair.at)}` : 'Connected. Waiting for the first times…') + `<div class="dsec"><h4>What you share</h4><p class="hint">Only times go to the other person. Journal, tasks, goals and money are never shared.</p>${shareOpts()}</div>${Pair.err ? `<p class="hint warn">${esc(tr(Pair.err))}</p>` : ''}${DEMO ? '' : '<div class="dr-foot"><button class="btn danger" data-act="pair-leave">Disconnect</button></div>'}`;
  const head = drHead('Connect two calendars', 'You both keep your own app. Only this tab is shared.');
  if (!Sync.user) return head + '<p class="hint">Sign in first, so the app knows who is who. The other person needs an own account too.</p><div class="dr-foot"><button class="btn primary" data-act="settings-open" data-sec="account">Sign in</button></div>';
  return head + `<div class="pr-box"><h4>You invite</h4>${Pair.code ? `<div class="pr-code">${Pair.code.slice(0, 4)} ${Pair.code.slice(4)}</div><p class="hint">Works once, for 24 hours. This page notices by itself when it is used.</p><div class="frow"><button class="btn primary" data-act="pair-send">Send it</button><button class="btn" data-act="pair-copy">Copy</button></div>` : '<p class="hint">Make a code and give it to the other person.</p><button class="btn primary" data-act="pair-invite">Make a code</button>'}</div>
    <div class="pr-box"><h4>You got a code</h4><form class="adder" data-form="pair-join"><input id="prCode" placeholder="ABCD 2345" autocomplete="off" autocapitalize="characters" maxlength="12" aria-label="Code"><button class="btn primary">Connect</button></form></div>${Pair.err ? `<p class="hint warn">${esc(tr(Pair.err))}</p>` : ''}
    <div class="dsec"><h4>What you will share</h4><p class="hint">Only times go to the other person. Journal, tasks, goals and money are never shared.</p>${shareOpts()}</div>`;
};

/* ---------- keep it moving ---------- */
Pair.load();
{ const t0 = touched; touched = () => { t0(); Pair.dirty(); if (typeof Ntf !== 'undefined') Ntf.dirty(); };
  const s0 = Sync.setUser; Sync.setUser = function (u) { const was = this.user && this.user.id; s0.call(this, u); const now = this.user && this.user.id; if (now && now !== was) setTimeout(() => { Pair.pull(); if (typeof Ntf !== 'undefined') Ntf.init(); }, 600); if (!now && was) Pair.reset(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Pair.pull(); }); setInterval(() => { if (!document.hidden && Pair.st === 'on') Pair.pull(); }, 120000); }

/* ---------- the demo has a made-up person ---------- */
let dmP = null;
function demoPartner() {
  const t = today(); if (dmP && dmP.t === t && dmP.nm === nowMin()) return dmP.d; const days = {}, foc = {}, nm = nowMin(), N = PL ? ['Seminarium', 'Wykład z biologii', 'Praca w kawiarni', 'Pilates', 'Laboratorium', 'Nauka w bibliotece', 'Kolacja u nas', 'Kino razem', 'Spacer', 'Malowanie', 'Zakupy'] : ['Seminar', 'Biology lecture', 'Shift at the café', 'Pilates', 'Lab', 'Library', 'Dinner at ours', 'Cinema together', 'Walk', 'Painting', 'Groceries'];
  const W = { 1: [['09:00', '10:30', 1], ['12:00', '14:00', 5], ['18:00', '19:00', 3]], 2: [['08:00', '09:30', 0], ['13:00', '17:00', 2]], 3: [['10:00', '13:00', 4], ['16:00', '17:30', 5], ['19:30', '21:00', 6, 1]], 4: [['09:00', '10:30', 1], ['14:00', '18:00', 2]], 5: [['10:00', '11:30', 0], ['15:00', '16:00', 10], ['20:00', '22:15', 7, 1]], 6: [['11:00', '12:30', 9], ['15:00', '16:30', 8, 1]], 0: [['10:30', '12:00', 9], ['17:00', '18:30', 5]] };
  for (let i = -40; i <= 60; i++) { const k = addDays(t, i), w = parseKey(k).getDay(); days[k] = W[w].map(x => [x[0], x[1], N[x[2]], 'p', 'dp' + w + x[2], x[3] || 0, '']); if (i <= 0) { foc[k] = W[w].filter(x => x[2] === 5 || x[2] === 9).map(x => [toMin(x[0]) + 10, toMin(x[1]) - 15, PL ? 'Nauka' : 'Study', '#e2a6c6']).filter(x => i < 0 || x[1] < nm); if (!foc[k].length) delete foc[k]; } }
  dmP = { t, nm, d: safeShare({ name: 'Maya', col: '#e2a6c6', days, foc, live: nm > 540 && nm < 1380 ? { since: Date.now() - (nm % 50 + 4) * 60000, type: PL ? 'Nauka' : 'Study', col: '#e2a6c6' } : null }) }; return dmP.d;
}

'use strict';
/* ==========================================================================
   LIFE OS — core: helpers, record store, rendering, events, drawer, toast
   Every piece of data is a "record" { id, type, u(updated ms), ... }.
   Records merge by id (newest u wins), so devices can sync safely.
   ========================================================================== */

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const MON = PL ? ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'] : ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONG = PL ? ['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'] : MON;
const MON3 = PL ? ['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru'] : MON.map(m => m.slice(0, 3));
const DAYS = PL ? ['Niedziela','Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota'] : ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DAY3 = PL ? ['niedz.','pon.','wt.','śr.','czw.','pt.','sob.'] : DAYS.map(d => d.slice(0, 3));
const DS = PL ? ['N','P','W','Ś','C','P','S'] : ['S','M','T','W','T','F','S'];
// "Saturday, December 26" / "Sobota, 26 grudnia"
const longDate = (d, year) => mk(PL ? `${DAYS[d.getDay()]}, ${d.getDate()} ${MONG[d.getMonth()]}${year ? ' ' + d.getFullYear() : ''}` : `${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}${year ? ', ' + d.getFullYear() : ''}`);
const dayMon = (d, m) => mk(PL ? `${d} ${MON3[m]}` : `${MON3[m]} ${d}`);
const dkey = d => { const m = d.getMonth() + 1, a = d.getDate(); return d.getFullYear() + (m < 10 ? '-0' : '-') + m + (a < 10 ? '-0' : '-') + a; };
const today = () => dkey(new Date());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
// days as whole numbers since 1970: much faster than going through Date, and used thousands of times per page
const dayN = (() => { const m = new Map(); return k => { let v = m.get(k); if (v === undefined) { v = Math.round(Date.UTC(+k.slice(0, 4), k.slice(5, 7) - 1, +k.slice(8, 10)) / 864e5); if (m.size > 9000) m.clear(); m.set(k, v); } return v; }; })();
const dayK = (() => { const m = new Map(); return n => { let v = m.get(n); if (v === undefined) { v = new Date(n * 864e5).toISOString().slice(0, 10); if (m.size > 9000) m.clear(); m.set(n, v); } return v; }; })();
const dayNo = k => (dayN(k) + 4) % 7; // 0 is Sunday
const addDays = (k, n) => dayK(dayN(k) + Math.trunc(n));
const diffDays = (k, from = today()) => dayN(k) - dayN(from);
const keyOf = ms => dkey(new Date(ms));
const weekStart = k => addDays(k, -((dayNo(k) + 6) % 7)); // Monday
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const WL = PL ? ['P', 'W', 'Ś', 'C', 'P', 'S', 'N'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const esc = s => mk(String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toMin = s => { if (!s) return null; const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fromMin = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const hm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const dur = m => { m = Math.max(0, Math.round(m || 0)); const h = Math.floor(m / 60); return mk(PL ? (h ? (m % 60 ? `${h} h ${pad(m % 60)} min` : `${h} h`) : `${m} min`) : h ? (m % 60 ? `${h}h ${pad(m % 60)}m` : `${h}h`) : `${m}m`); };
const num = v => mk(Math.round(v || 0).toLocaleString(PL ? 'pl-PL' : 'en-US'));
const dec = (v, d = 2) => mk((Math.round((+v || 0) * 10 ** d) / 10 ** d).toLocaleString(PL ? 'pl-PL' : 'en-US', { maximumFractionDigits: d }));
const plural = (n, w, p) => { if (PL && TR.plur[w]) { const a = Math.abs(n), f = TR.plur[w]; return mk(`${n} ${a === 1 ? f[0] : a % 10 >= 2 && a % 10 <= 4 && (a % 100 < 12 || a % 100 > 14) ? f[1] : f[2]}`); } if (TR.log) TR.miss.set('plural ' + w, w); return `${n} ${n === 1 ? w : (p || w + 's')}`; };
const fmtDate = (k, o = {}) => {
  const d = parseKey(k), y = o.year || d.getFullYear() !== new Date().getFullYear();
  const w = o.day === false ? '' : DAY3[d.getDay()] + (PL ? ' ' : ', ');
  return mk(w + (PL ? `${d.getDate()} ${MON3[d.getMonth()]}` : `${MON3[d.getMonth()]} ${d.getDate()}`) + (y ? ' ' + d.getFullYear() : ''));
};
const relDay = k => {
  const x = diffDays(k);
  if (x === 0) return mk(PL ? 'Dziś' : 'Today'); if (x === 1) return mk(PL ? 'Jutro' : 'Tomorrow'); if (x === -1) return mk(PL ? 'Wczoraj' : 'Yesterday');
  if (x > 1 && x < 7) return mk(DAYS[parseKey(k).getDay()]);
  return fmtDate(k, { day: false });
};
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
const monthKey = k => k.slice(0, 7);

/* ---------- store ---------- */
const KEY = 'lifeos.v5', LKEY = 'lifeos.local', DEMO_KEY = 'lifeos.demo';
// demo mode: sample data lives in memory only, the real data is neither read nor written
let DEMO = (() => { try { return localStorage.getItem(DEMO_KEY) === '1'; } catch (e) { return false; } })();
let S = (() => { if (DEMO) return { v: 5, recs: {} }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 5 && s.recs) return s; } catch (e) {} return { v: 5, recs: {} }; })();
// L = this device only (timer, open tab, view choices) — never synced
const L = (() => { let l; if (!DEMO) try { l = JSON.parse(localStorage.getItem(LKEY)); } catch (e) {} l = l || {}; if (!l.dev) l.dev = uid(); return l; })();
let lsT, WIPE = false; // WIPE: the device is being erased, never write again
const saveLNow = () => { clearTimeout(lsT); if (WIPE || DEMO) return; try { localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) {} };
let ver = 0; // goes up with every change, so a tab knows whether it is still up to date
const saveL = quiet => { if (quiet !== true) ver++; clearTimeout(lsT); lsT = setTimeout(saveLNow, 80); };
saveL();

const R = id => { const r = S.recs[id]; return r && !r.del ? r : null; };
// records grouped by type, rebuilt only after something changed (keeps months of data fast)
let idx = null;
function index() {
  if (idx && idx.src === S.recs) return idx;
  idx = { src: S.recs, by: {}, sess: null };
  for (const k in S.recs) { const r = S.recs[k]; if (!r.del) (idx.by[r.type] = idx.by[r.type] || []).push(r); }
  return idx;
}
const all = type => (index().by[type] || []).slice();
let stT;
function persist() { clearTimeout(stT); if (WIPE || DEMO) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('This device is out of storage — export your data in Settings'); } }
// writing everything down takes a moment, so it waits for a free one (half a second at most)
const calmly = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 500 }) : f => f();
function touched() { idx = null; ver++; clearTimeout(stT); stT = setTimeout(() => calmly(persist), 150); if (typeof Sync !== 'undefined') Sync.dirty(); }
function put(rec) { const prev = S.recs[rec.id]; rec.u = Math.max(Date.now(), prev ? (prev.u || 0) + 1 : 0); S.recs[rec.id] = rec; touched(); return rec; }
function add(type, f) { return put({ ...f, id: uid(), type, created: Date.now() }); }
function upd(id, f) { const r = R(id); if (!r) return null; return put({ ...r, ...f }); }
function remove(id) { const r = S.recs[id]; if (!r || r.del) return null; S.recs[id] = { id, type: r.type, del: 1, u: Math.max(Date.now(), (r.u || 0) + 1) }; touched(); return r; }
function restore(rec) { return put({ ...rec }); }
function mergeStates(a, b) {
  const out = { ...a.recs };
  for (const id in b.recs) { const r = b.recs[id], l = out[id]; if (!l || (r.u || 0) > (l.u || 0)) out[id] = r; }
  return { v: 5, recs: out };
}
const sig = s => { let n = 0, t = 0; for (const k in s.recs) { n++; t = (t + (s.recs[k].u || 0) % 1e9) % 1e15; } return n + ':' + t; };
function gc(s) { const lim = Date.now() - 120 * 864e5; for (const k in s.recs) { const r = s.recs[k]; if (r.del && r.u < lim) delete s.recs[k]; } }

/* settings + day records */
const DEF_SET = {
  name: '', waterGoal: 2000, sleepGoal: 8, stepsGoal: 8000, currency: 'PLN', opening: 0,
  tabs: [['today', 1], ['calendar', 1], ['tasks', 1], ['focus', 1], ['goals', 1], ['habits', 1], ['journal', 1], ['vault', 1], ['money', 0], ['body', 0]], start: 'last', vcol: 'mood',
  theme: 'black', acc: 'white', cards: 'glass', rad: 'round', font: 'grotesk', size: 100, bg: 'drift', bgp: 100, motion: 'full', intro: 1,
  accx: '#9fd8ff', bfont: 'inter', dens: 'normal', tabst: 'pill', head: 'full', trans: 'rise', stars: 100, bgs: 100, shoot: 1,
  fade: 0, react: 4, mine: [], tagc: {},
  moodc: 'moon', yv: 'hills', cwh: 'auto', fs: 'tab', ringw: 'normal', ringl: 'around', ringc: 'clock', ringt: 'mid', ringk: 'soft', hstats: ['free', 'habits', 'streak', 'left'], hcheck: 1, steps: 1, gv: 'line',
  home: ['tasks', 'dl', 'focus'], tiles: ['tasks', 'focus', 'next', 'due'],
  ftypes: [{ id: 'study', n: 'Study' }, { id: 'code', n: 'Coding' }, { id: 'build', n: 'Project' }, { id: 'read', n: 'Reading' }, { id: 'admin', n: 'Admin' }, { id: 'other', n: 'Other' }],
  ftint: 'quiet', focusGoal: 120, lens: [25, 50, 90], breakMin: 5, autoBreak: 0, sound: 1,
  insts: ['water', 'sleep', 'steps', 'weight', 'energy'], prompts: 1, vshow: ['focus', 'task', 'journal', 'habit', 'goal', 'deadline', 'plan', 'body', 'money'],
  jtags: ['study', 'work', 'sport', 'friends', 'family', 'rest', 'creative', 'outside', 'sick', 'travel', 'love', 'stress'],
};
// the demo keeps your tabs and look, everything else in it is made up
const LOOK = ['tabs', 'start', 'vcol', 'theme', 'acc', 'cards', 'rad', 'font', 'size', 'bg', 'bgp', 'motion', 'intro', 'home', 'tiles', 'ftint', 'insts', 'prompts', 'accx', 'bfont', 'dens', 'tabst', 'head', 'trans', 'stars', 'bgs', 'shoot', 'fade', 'react', 'mine', 'tagc', 'moodc', 'yv', 'cwh', 'fs', 'vshow', 'ringw', 'ringl', 'ringc', 'ringt', 'ringk', 'hstats', 'hcheck', 'steps', 'gv'];
const OLD_TABS = '[["today",1],["tasks",1],["focus",1],["money",1],["journal",1],["vault",1],["goals",0],["body",0]]';
function demoLook() { try { const r = JSON.parse(localStorage.getItem(KEY)).recs.settings || {}, f = {}; LOOK.forEach(k => { if (r[k] != null) f[k] = r[k]; }); S.recs.settings = { ...f, id: 'settings', type: 'set', u: 1 }; } catch (e) {} }
if (DEMO) demoLook();
const SET = () => ({ ...DEF_SET, ...(R('settings') || {}) });
function setSet(f) { put({ ...SET(), ...f, id: 'settings', type: 'set' }); }
const DAY = (k = today()) => R('day:' + k) || { id: 'day:' + k, type: 'day', date: k };
function setDay(k, f) { put({ ...DAY(k), ...f, id: 'day:' + k, type: 'day', date: k }); }

/* ---------- registries ---------- */
const VIEWS = {}, DRAWERS = {}, ACT = {}, FORM = {}, INPUT = {}, CHANGE = {}, DROP = {};
const TABN = { today: 'Today', calendar: 'Calendar', tasks: 'Tasks', focus: 'Focus', goals: 'Goals', habits: 'Habits', body: 'Body', money: 'Money', journal: 'Journal', vault: 'Vault' };
const TABD = { today: 'your day at a glance', calendar: 'any day, week or month, alone or for two', tasks: 'everything to do', focus: 'what you did, from when to when', goals: 'what you want to reach', habits: 'the small things you repeat', body: 'water, sleep, steps, workouts', money: 'spending and budget', journal: 'mood and one line a day', vault: 'every day you lived, searchable' };
// someone who never changed the tabs gets the new starting set
// Days now lives in the Calendar, and habits have a tab beside Goals: older choices are carried over
function tabList() {
  const st = SET().tabs || [], days = st.some(t => t[0] === 'days' && t[1]), l = (JSON.stringify(st) === OLD_TABS ? DEF_SET.tabs : st).filter(t => TABN[t[0]]).map(t => [t[0], t[0] === 'today' || t[0] === 'calendar' && days ? 1 : t[1]]);
  if (!l.some(t => t[0] === 'habits')) { const i = l.findIndex(t => t[0] === 'goals'); l.splice(i < 0 ? l.length : i + 1, 0, ['habits', i < 0 ? 1 : l[i][1]]); }
  DEF_SET.tabs.forEach((t, i) => { if (!l.some(x => x[0] === t[0])) l.splice(i, 0, [...t]); }); return l; }
const visTabs = () => tabList().filter(t => t[1]).map(t => [t[0], TABN[t[0]]]);
const isVis = id => tabList().some(t => t[0] === id && t[1]);
if (L.tab === 'days') { L.tab = 'calendar'; L.cv = 'circle'; }
let route = (location.hash || '').slice(1).replace(/^days$/, 'calendar');
if (!isVis(route) && route !== 'settings') { const st = SET().start === 'days' ? 'calendar' : SET().start; route = st !== 'last' && isVis(st) ? st : isVis(L.tab) ? L.tab : 'today'; }
let drawer = null; // { kind, id, k }
let pending = false, ptr = false;

/* ---------- look: every choice becomes a class or a variable on <html> ---------- */
const ACCS = { white: '#ffffff', ice: '#cfdcff', sand: '#eadcc4', sage: '#cfe0d2', rose: '#ecd3d8', lilac: '#dcd3f0', mint: '#a9f0d1', sky: '#8fd0ff', gold: '#ffd98a', pink: '#ffb3d9' };
// text on the highlight is black, so a dark colour of your own is lifted until it reads well
function liftHex(h) { let c = [1, 3, 5].map(i => parseInt((h || '#ffffff').slice(i, i + 2), 16) || 0); for (let i = 0; i < 12 && c[0] * .3 + c[1] * .59 + c[2] * .11 < 140; i++) c = c.map(v => Math.round(v + (255 - v) * .15)); return '#' + c.map(v => pad(v.toString(16))).join(''); }
// name, page, card top and bottom, solid card, soft text, quiet text
const THEMES = {
  black: ['Black', '#040406'], graphite: ['Graphite', '#0e0e10'], midnight: ['Midnight', '#04060d'], warm: ['Warm', '#0a0806'],
  ocean: ['Ocean', '#020b10', '16,46,58', '6,22,30', '#0b1f28', '#94b4c0', '#5d7f8c'], forest: ['Forest', '#040b07', '22,44,32', '9,22,15', '#0e2016', '#9cb8a6', '#647f6e'],
  plum: ['Plum', '#090512', '40,28,64', '19,12,33', '#1b1230', '#b0a3cc', '#776b94'], wine: ['Wine', '#0d0407', '56,20,32', '28,9,16', '#280e17', '#c4a0aa', '#8a6671'],
  rose: ['Rose', '#0e070b', '58,34,46', '31,17,24', '#2a1822', '#ccaebb', '#917481'], slate: ['Slate', '#0a0e14', '39,50,66', '22,29,40', '#1a2330', '#a6b4c6', '#6d7c90'],
  gold: ['Gold', '#0b0803', '50,39,16', '25,19,8', '#231b0b', '#c2b391', '#87795a'], indigo: ['Indigo', '#05061a', '28,32,84', '12,14,44', '#12153c', '#a3a9d8', '#696fa6'],
};
let Z = 1, lookSig = '';
function applyLook() {
  const s = SET(), h = document.documentElement, sg = [s.theme, s.acc, s.cards, s.rad, s.font, s.size, s.bg, s.bgp, s.motion, s.accx, s.bfont, s.dens, s.tabst, s.head, s.stars, s.bgs, s.shoot, s.ringw, s.fade, s.react].join();
  if (sg === lookSig) return; lookSig = sg;
  h.dataset.theme = s.theme; h.dataset.cards = s.cards; h.dataset.rad = s.rad; h.dataset.font = s.font; h.dataset.motion = s.motion; h.dataset.bg = s.bg;
  ['bfont', 'dens', 'tabst', 'head', 'ringw'].forEach(k => { h.dataset[k] = s[k]; });
  h.dataset.fade = s.fade ? 1 : 0;
  const th = THEMES[s.theme] || THEMES.black, own = th.length > 2, v = (k, x) => h.style.setProperty(k, own && x ? x : '');
  // where a system strip cannot be removed (iPad), it has the colour of the page
  { const m = $('meta[name=theme-color]'); if (m && m.content !== th[1]) m.content = th[1]; }
  v('--bg', th[1]); v('--muted', th[5]); v('--dim', th[6]); v('--card', s.cards === 'line' ? '' : s.cards === 'solid' ? th[4] : `linear-gradient(180deg,rgba(${th[2]},.84),rgba(${th[3]},.88))`);
  v('--line', `color-mix(in srgb,${th[5]} 17%,transparent)`); v('--line2', `color-mix(in srgb,${th[5]} 34%,transparent)`);
  h.style.setProperty('--acc', s.acc === 'own' ? liftHex(s.accx) : ACCS[s.acc] || '#fff');

  if (typeof BG !== 'undefined') BG.set(s.bg, s.motion === 'full' && !matchMedia('(prefers-reduced-motion: reduce)').matches, s.theme, (+s.bgp || 100) / 100, { stars: (+s.stars || 100) / 100, speed: (+s.bgs || 100) / 100, shoot: !!s.shoot, react: +s.react });
}

/* ---------- rendering ---------- */
function isTyping() {
  const a = document.activeElement;
  return !!a && (a.isContentEditable || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' ||
    (a.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|range|file)$/.test(a.type)));
}
function captureUI(root) {
  const sc = {}; $$('[data-scroll]', root).forEach(e => { sc[e.dataset.scroll] = e.scrollTop; });
  const a = document.activeElement; let f = null;
  if (a && a.id && root.contains(a)) { f = { id: a.id }; try { f.s = a.selectionStart; f.e = a.selectionEnd; f.len = a.value.length; } catch (e) {} }
  return { sc, f };
}
function restoreUI(root, k) {
  $$('[data-scroll]', root).forEach(e => { if (k.sc[e.dataset.scroll] != null) e.scrollTop = k.sc[e.dataset.scroll]; });
  if (k.f) { const el = root.querySelector('#' + CSS.escape(k.f.id)); if (el) { el.focus({ preventScroll: true }); try { if (k.f.s != null && el.value.length === k.f.len) el.setSelectionRange(k.f.s, k.f.e); } catch (e) {} } }
}
// Update the page in place instead of rebuilding it: unchanged elements stay, so
// rings, bars and buttons glide to their new state and nothing flickers.
const mKey = e => { if (e.nodeType !== 1) return ''; if (e.id) return '#' + e.id; const d = e.dataset; return d && (d.act || d.ev) ? [d.act, d.ev, d.id, d.k, d.v, d.d, d.f, d.m, d.s].join('|') : ''; };
const mSame = (a, b) => a.nodeName === b.nodeName && (a.nodeType !== 1 || a.classList[0] === b.classList[0]);
function morph(o, n) {
  if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
  const tag = o.tagName;
  if (tag === 'CANVAS' || (n.dataset.h && o.dataset.h === n.dataset.h)) return; // data-h: same stamp, same content
  const ov = o.getAttribute('value'), oc = o.hasAttribute('checked');
  for (const a of [...o.attributes]) if (!n.hasAttribute(a.name)) o.removeAttribute(a.name);
  for (const a of n.attributes) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
  if (tag === 'TEXTAREA') { o.defaultValue = n.defaultValue; if (o.value !== n.value) o.value = n.value; return; }
  if (tag === 'INPUT') {
    const nv = n.getAttribute('value'), radio = o.type === 'radio' || o.type === 'checkbox';
    if (radio) { if (oc !== n.hasAttribute('checked')) o.checked = !oc; }
    // fields tied to saved data follow it; free fields keep what was typed
    else if (nv != null && o.value !== nv && (o.dataset.in || o.dataset.ch || o.value === ov)) o.value = nv;
    return;
  }
  if (n.dataset.h && n.dataset.h !== o.dataset.h) o.dataset.h = n.dataset.h;
  morphKids(o, n);
  if (tag === 'SELECT') { const s = [...n.options].find(x => x.hasAttribute('selected')); if (s && o.value !== s.value) o.value = s.value; }
}
function morphKids(o, n) {
  const keyed = new Map(), free = [];
  o.childNodes.forEach(c => { const k = mKey(c); if (k && !keyed.has(k)) keyed.set(k, c); else free.push(c); });
  let p = 0; const used = new Set();
  const plan = [...n.childNodes].map(c => {
    const k = mKey(c); let m = null;
    if (k) { m = keyed.get(k); if (m) keyed.delete(k); if (m && m.nodeName !== c.nodeName) m = null; }
    else { let j = p; while (j < free.length && (mKey(free[j]) || !mSame(free[j], c))) j++; if (j < free.length) { m = free[j]; p = j + 1; } }
    if (m) { used.add(m); return [m, c]; }
    return [null, c];
  });
  [...o.childNodes].forEach(c => { if (!used.has(c)) c.remove(); });
  let cur = o.firstChild;
  for (const [m, c] of plan) {
    if (m) { if (m === cur) cur = cur.nextSibling; else o.insertBefore(m, cur); morph(m, c); continue; }
    o.insertBefore(c, cur);
    if (c.nodeType !== 1) continue;
    if (c.matches('.task,.row,.blk,.gcard,.sub,.jentry')) c.classList.add('pop');
    const af = c.matches('[autofocus]') ? c : c.querySelector('[autofocus]'); if (af) setTimeout(() => af.focus(), 0);
  }
}
function patch(root, html) { const t = document.createElement('template'); t.innerHTML = html; morphKids(root, t.content); }

/* ---------- tabs stay alive ----------
   Every tab keeps its own finished page. The ones you do not see are asleep
   (content-visibility), so switching only wakes one up instead of building it. */
const panes = {};
let shown = '';
// only these four change with the clock, the others stay ready until something is saved
const CLOCK = { today: 1, focus: 1, calendar: 1, tasks: 1 };
const stamp = id => `${ver}|${CLOCK[id] ? nowMin() : ''}|${today()}`;
function pane(id) {
  if (!panes[id]) { const e = document.createElement('section'); e.className = 'view off v-' + id; $('#stage').appendChild(e); panes[id] = { e, at: '', v: -1 }; }
  return panes[id];
}
function fillPane(id) {
  const p = pane(id); let h;
  // one record that cannot be drawn must never leave you with an empty or stuck page
  try { h = VIEWS[id].html(); } catch (e) { console.error('Life OS tab ' + id, e); h = `<section class="card oops"><h2>This tab could not be drawn</h2><p class="hint">Your data is safe. Try again, or open another tab.</p><button class="btn" data-act="retry">Try again</button><small>${esc(String(e && e.message || e).slice(0, 160))}</small></section>`; p.at = ''; p.e.innerHTML = ''; p.bad = 1; }
  // a sleeping tab whose page came out the same needs no work at all
  if (!p.at) p.e.innerHTML = h; else if (id === shown || p.h !== h) patch(p.e, h);
  p.h = p.bad ? '' : h; p.at = stamp(id); p.v = ver; return p;
}
const fresh = id => id !== 'settings' && !!panes[id] && panes[id].at === stamp(id);
// while nothing happens: bring the sleeping tabs up to date, one at a time
let warmT = 0;
const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 60);
function warm(wait = 1800) { clearTimeout(warmT); warmT = setTimeout(() => idle(warmOne), wait); }
// never while you scroll, type or move something: that moment belongs to you
let handAt = 0; ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown'].forEach(n => addEventListener(n, () => { handAt = performance.now(); }, { capture: true, passive: true }));
function warmOne() {
  if (performance.now() - handAt < 600) { warm(600); return; }
  if (document.hidden || ptr || dg || isTyping() || document.body.classList.contains('booting')) { warm(); return; }
  const id = visTabs().map(t => t[0]).find(t => t !== route && (!panes[t] || panes[t].v !== ver)); if (!id) return;
  const e = fillPane(id).e; e.classList.add('pre'); void e.offsetHeight; e.classList.remove('pre');
  warm(320);
}
const TRANS = {
  rise: () => [{ opacity: 0, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }],
  slide: d => [{ opacity: 0, transform: `translateX(${d * 34}px)` }, { opacity: 1, transform: 'none' }],
  zoom: () => [{ opacity: 0, transform: 'scale(.975)' }, { opacity: 1, transform: 'none' }],
  fade: () => [{ opacity: 0 }, { opacity: 1 }],
};

function render() {
  flushLater();
  applyLook();
  hideTip();
  const from = shown, sw = from !== route, full = SET().motion === 'full';
  if (!sw || !fresh(route)) {
    const old = panes[route] ? panes[route].e : null, keep = old ? captureUI(old) : null;
    const was = sw || !full ? [] : $$('.task,.dl,.blk,.tabrow', old).slice(0, 60).map(e => [e, e.getBoundingClientRect()]);
    const e = fillPane(route).e;
    if (keep) restoreUI(e, keep);
    // rows glide to their new place instead of jumping
    was.filter(w => w[0].isConnected).map(([e, r]) => { const n = e.getBoundingClientRect(); return [e, r.left - n.left, r.top - n.top]; })
      .forEach(([e, x, y]) => { if ((Math.abs(x) > 2 || Math.abs(y) > 2) && Math.abs(y) < 700) e.animate([{ transform: `translate(${x / Z}px,${y / Z}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); });
  }
  const v = panes[route].e;
  if (sw) {
    if (panes[from]) { panes[from].e.classList.add('off'); panes[from].e.removeAttribute('id'); }
    v.classList.remove('off'); v.id = 'view'; shown = route;
    const kf = TRANS[SET().trans];
    if (from && kf && SET().motion !== 'off') { const o = tabList().map(t => t[0]); const k = (full ? kf : TRANS.fade)(o.indexOf(route) < o.indexOf(from) ? -1 : 1), cs = $$('.card', v);
      // the cards arrive one after another, like chords
      if (full && cs.length && cs.length < 9) cs.forEach((c, i) => c.animate(k, { duration: 440, delay: i * 28, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })); else v.animate(k, { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
  }
  // all writing first, then one single measuring pass: the browser lays the page out once
  paintHeader(true);
  if (typeof paintTimer === 'function') paintTimer();
  fitPage(); slideTab();
  if (VIEWS[route].mount && !panes[route].bad) VIEWS[route].mount(v, sw); panes[route].bad = 0;
  renderDrawer();
  pending = false; warm();
}// render later if the person is typing (sync, clock ticks)
// pages are sized to exactly fill the window below the tab bar (no page scroll)
let pageHNow = '';
function fitPage() {
  // the chosen size, made a little smaller when the window could not hold a whole page
  Z = (+SET().size || 100) / 100; if (innerWidth > 1100) Z = Math.max(.75, Math.min(Z, innerWidth / 1280, innerHeight / 812));
  const wr = $('.wrap'), de = document.documentElement; if (wr.dataset.z !== String(Z)) { wr.dataset.z = Z; wr.style.zoom = Z; }
  const v = $('#stage');
  const h = innerHeight / Z, w = innerWidth / Z, c = de.classList;
  c.toggle('mid', h <= 1010 && w >= 1101); c.toggle('short', h <= 900 && w >= 1101); c.toggle('shortw', h <= 900 && w >= 1280);
  const top = v.getBoundingClientRect().top + (innerWidth > 1100 ? 0 : window.scrollY), ph = Math.max(520, Math.floor((innerHeight - top) / Z - (innerWidth > 1100 ? clamp(h * .036, 26, 46) : 22))) + 'px';
  if (ph !== pageHNow) { pageHNow = ph; de.style.setProperty('--pageH', ph); }
}
let rzT; window.addEventListener('resize', () => { fitPage(); slideTab(); clearTimeout(rzT); rzT = setTimeout(() => { if (VIEWS[route].mount && shown) VIEWS[route].mount(panes[route].e, false); }, 120); });
// the white pill glides to the open tab
function slideTab() {
  const t = $('#tabs'), b = t && t.querySelector('.on'); if (!t) return;
  if (!b) { t.style.setProperty('--tw', '0px'); return; }
  t.style.setProperty('--tx', b.offsetLeft + 'px'); t.style.setProperty('--tw', b.offsetWidth + 'px');
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(slideTab);
function softRender() { if (isTyping() || ptr) pending = true; else render(false); }
function flush() { if (pending && !ptr && !isTyping()) render(false); }

function go(id) {
  if (!VIEWS[id] || (id !== 'settings' && !isVis(id))) id = 'today';
  const changed = id !== shown; route = id; if (id !== 'settings') L.tab = id; saveL(true);
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  render(true);
  if (changed && typeof BG !== 'undefined') BG.warp(.09, 600);
  if (innerWidth <= 1100) window.scrollTo({ top: 0 });
}

/* ---------- header ---------- */
function paintHeader(noSlide) {
  const n = new Date(), h = n.getHours(), st = SET();
  $('#date').textContent = longDate(n, 1);
  $('#greet').textContent = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night';
  const nm = $('#name'); if (document.activeElement !== nm) nm.textContent = st.name || tr('Wanderer');
  patch($('#tabs'), visTabs().map(([id, l], i) => `<button class="${id === route ? 'on' : ''}" data-act="go" data-v="${id}" title="${l} (${i + 1})">${l}${id === 'focus' && L.timer && L.timer.run ? '<i class="rec"></i>' : ''}</button>`).join('')); if (!noSlide) slideTab();
  $('.gear').classList.toggle('on', route === 'settings'); $('#demoBtn').hidden = !DEMO;
  const t = typeof summaryTiles === 'function' ? summaryTiles() : [];
  patch($('#summary'), t.map(i => `<button class="sum ${i.hot ? 'hot' : ''}" data-act="go" data-v="${i.go}"><span>${esc(tr(i.l))}</span><b>${esc(tr(i.b))}</b></button>`).join(''));
}

/* ---------- events ---------- */
addEventListener('pointerdown', () => { ptr = true; }, true);
addEventListener('pointerup', () => setTimeout(() => { ptr = false; flush(); }, 0), true);
addEventListener('pointercancel', () => { ptr = false; }, true);
document.addEventListener('focusout', () => setTimeout(flush, 0));
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
  const f = ACT[a.dataset.act]; if (!f) return;
  if (a.tagName === 'A') e.preventDefault();
  const r = f(a, e);
  if (r !== false) render(false);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  const h = FORM[f.dataset.form]; if (!h) return;
  const r = h(f);
  if (r !== false) { f.reset(); render(false); }
});
document.addEventListener('input', e => { const el = e.target.closest('[data-in]'); if (el && INPUT[el.dataset.in]) INPUT[el.dataset.in](el, e); });
document.addEventListener('change', e => {
  const el = e.target.closest('[data-ch]'); if (!el || !CHANGE[el.dataset.ch]) return;
  const r = CHANGE[el.dataset.ch](el, e);
  if (r !== false) { if (ptr) pending = true; else render(false); }
});
// enter in single-line drawer fields just commits (blur)
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('.drawer input[data-in], .drawer textarea.one-line')) { e.preventDefault(); e.target.blur(); }
});

ACT.go = el => { if (el.dataset.v !== shown) go(el.dataset.v); return false; };
// tabs answer the press, not the release, and get ready as soon as the pointer is over them
const tabOf = e => e.target.closest && e.target.closest('#tabs [data-v]');
document.addEventListener('pointerdown', e => { const b = tabOf(e); if (b && !e.button && e.pointerType === 'mouse' && b.dataset.v !== shown) { if (isTyping()) document.activeElement.blur(); go(b.dataset.v); } });
document.addEventListener('pointerover', e => { const b = tabOf(e); if (b && b.dataset.v !== shown && !fresh(b.dataset.v) && !isTyping()) fillPane(b.dataset.v); });
ACT.noop = () => false; ACT.retry = () => { ver++; };

/* ---------- drag and drop (own version: the Windows app blocks the built-in one) ---------- */
let dg = null;
const dropAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest('[data-drop]'); return t && t.dataset.drop.startsWith(dg.el.dataset.drag) ? t : null; };
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-drag]'); if (!el || e.button || e.pointerType === 'touch' || e.target.closest('.chk,.ic,.sw,input')) return;
  dg = { el, id: el.dataset.id, x: e.clientX, y: e.clientY, g: null, t: null };
});
document.addEventListener('pointermove', e => {
  if (!dg) return;
  if (!dg.g) {
    if (Math.hypot(e.clientX - dg.x, e.clientY - dg.y) < 6) return;
    const r = dg.el.getBoundingClientRect(); dg.dx = Math.min(dg.x - r.left, 200); dg.dy = dg.y - r.top;
    dg.g = document.createElement('div'); dg.g.className = 'dghost'; const n = dg.el.querySelector('.tn,b'); dg.g.textContent = n ? n.textContent : ''; document.body.appendChild(dg.g);
    dg.el.classList.add('lifted'); document.body.classList.add('dragging'); hideTip();
  }
  dg.g.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 10}px)`;
  const t = dropAt(e); if (t !== dg.t) { if (dg.t) dg.t.classList.remove('drop-on'); dg.t = t; if (t) t.classList.add('drop-on'); }
  if (t && t.dataset.drop === 'task-dial') dg.g.dataset.note = fromMin(dialMin(t, e)); else delete dg.g.dataset.note;
});
function dragEnd(e, ok) {
  if (!dg) return; const d = dg; dg = null; if (!d.g) return;
  d.g.remove(); d.el.classList.remove('lifted'); document.body.classList.remove('dragging'); if (d.t) d.t.classList.remove('drop-on');
  const stop = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 30);
  if (ok && d.t) { DROP[d.t.dataset.drop](d.id, d.t.dataset.to, e, d.t); setTimeout(() => render(false), 0); }
}
document.addEventListener('pointerup', e => dragEnd(e, true)); document.addEventListener('pointercancel', e => dragEnd(e, false));

/* ---------- move rows up and down ----------
   [data-sort] holds rows with [data-sid]; the row is moved by its [data-grip], with the mouse,
   a finger, or the arrow keys. SORT[name](id of the holder, new order) saves it. */
const SORT = {};
let so = null;
const soRows = b => [...b.children].filter(x => x.dataset.sid);
function soSave(box, ids) { SORT[box.dataset.sort](box.dataset.id, ids); }
addEventListener('pointerdown', e => {
  const g = e.target.closest && e.target.closest('[data-grip]'); if (!g || e.button || !e.isPrimary) return; e.stopPropagation(); e.preventDefault(); g.focus({ preventScroll: true });
  const el = g.closest('[data-sid]'), box = el.parentElement, l = soRows(box), r = l.map(x => x.getBoundingClientRect()), i = l.indexOf(el);
  so = { id: e.pointerId, box, el, l, r, i, to: i, y: e.clientY, h: r.length > 1 ? (i + 1 < l.length ? r[i + 1].top - r[i].top : r[i].top - r[i - 1].top) : 0 };
  try { g.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add('sorting'); box.classList.add('sorts'); hideTip();
}, true);
addEventListener('pointermove', e => {
  if (!so || so.id !== e.pointerId) return; e.stopPropagation(); const { l, r, i } = so, d = clamp(e.clientY - so.y, r[0].top - r[i].top, r[r.length - 1].bottom - r[i].bottom), mid = r[i].top + r[i].height / 2 + d;
  let to = i; while (to < l.length - 1 && mid > r[to + 1].top + r[to + 1].height / 2) to++; while (to > 0 && mid < r[to - 1].top + r[to - 1].height / 2) to--;
  so.d = d; so.el.style.transform = `translateY(${d / Z}px)`; if (to === so.to) return; so.to = to;
  l.forEach((x, j) => { if (j !== i) x.style.transform = j > i && j <= to ? `translateY(${-so.h / Z}px)` : j < i && j >= to ? `translateY(${so.h / Z}px)` : ''; });
}, true);
function soEnd(e, ok) {
  const s = so; if (!s || s.id !== e.pointerId) return; so = null; e.stopPropagation();
  s.box.classList.remove('sorts'); s.el.classList.remove('sorting'); s.l.forEach(x => { x.style.transform = ''; });
  if (!ok || s.to === s.i) return; const ids = s.l.map(x => x.dataset.sid); ids.splice(s.to, 0, ids.splice(s.i, 1)[0]); soSave(s.box, ids); ptr = false; render(false);
}
addEventListener('pointerup', e => soEnd(e, true), true); addEventListener('pointercancel', e => soEnd(e, false), true);
addEventListener('keydown', e => {
  const g = e.target.closest && e.target.closest('[data-grip]'), d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!g || !d) return; e.preventDefault(); e.stopPropagation();
  const el = g.closest('[data-sid]'), box = el.parentElement, id = el.dataset.sid, ids = soRows(box).map(x => x.dataset.sid), i = ids.indexOf(id), n = i + d; if (n < 0 || n >= ids.length) return;
  ids.splice(n, 0, ids.splice(i, 1)[0]); const k = box.dataset.sort, h = box.dataset.id; soSave(box, ids); render(false);
  const b = $$(`[data-sort="${k}"]`).find(x => x.dataset.id === h), t = b && soRows(b).find(x => x.dataset.sid === id); if (t) $('[data-grip]', t).focus({ preventScroll: true });
}, true);
const grip = () => `<button type="button" class="mgrip" data-grip aria-label="Move up or down" title="Hold and move up or down"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></button>`;

/* ---------- drawer ---------- */
function openDrawer(kind, id, k) { drawer = { kind, id, k }; renderDrawer(true); return false; }
function closeDrawer() {
  if (!drawer) return false;
  drawer = null;
  $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on');
  $('#drawer').setAttribute('aria-hidden', 'true');
  render(false);
  return false;
}
function renderDrawer(first) {
  const d = $('#drawer');
  if (!drawer) { d.classList.remove('on'); $('#scrim').classList.remove('on'); return; }
  const h = DRAWERS[drawer.kind] ? DRAWERS[drawer.kind](drawer.id, drawer.k) : null;
  if (h == null) { drawer = null; return renderDrawer(); }
  const keep = captureUI(d);
  const html = `<div class="dr-in" data-scroll="drawer">${h}</div>`, who = drawer.kind + ':' + drawer.id;
  if (first || d.dataset.who !== who) d.innerHTML = html; else patch(d, html);
  d.dataset.who = who; if (first) { d.classList.remove('open'); void d.offsetWidth; d.classList.add('open'); }
  if (!first) restoreUI(d, keep);
  d.classList.add('on'); $('#scrim').classList.add('on'); d.setAttribute('aria-hidden', 'false');
  if (first) { const i = d.querySelector('[autofocus]'); if (i) i.focus({ preventScroll: true }); }
}
const drHead = (title, sub) => `<div class="dr-head"><div><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}</div><button class="close" data-act="drawer-close" aria-label="Close">Esc</button></div>`;
ACT['drawer-close'] = () => closeDrawer();

/* ---------- toast ---------- */
let toastT, toastUndo = null;
function toast(msg, undo, label = 'Undo') {
  const t = $('#toast');
  toastUndo = undo || null;
  t.innerHTML = `<span>${esc(tr(msg))}</span>${undo ? `<button data-act="toast-undo">${tr(label)}</button>` : ''}`;
  t.classList.add('on'); clearTimeout(toastT);
  toastT = setTimeout(() => { t.classList.remove('on'); toastUndo = null; }, undo ? 5000 : 2600);
}
ACT['toast-undo'] = () => { if (toastUndo) toastUndo(); toastUndo = null; $('#toast').classList.remove('on'); };

/* ---------- instant tooltips for charts and grids ---------- */
function hideTip() { const t = $('#tip'); if (t) t.classList.remove('on'); }
document.addEventListener('pointerover', e => {
  const el = e.target.closest && e.target.closest('[data-tip]'), t = $('#tip');
  // a finger that presses a button wants the button, not its explanation
  if (!el || !el.dataset.tip || e.pointerType === 'touch' && el.closest('button,[data-act]') && el.dataset.act !== 'noop') { hideTip(); return; }
  const r = (el.querySelector('i') || el).getBoundingClientRect();
  t.textContent = el.dataset.tip === 'day' ? dayTip(el.dataset.k) : el.dataset.tip; t.classList.add('on');
  const w = t.offsetWidth / 2 + 8;
  t.style.left = clamp(r.left + r.width / 2, w, innerWidth - w) + 'px'; t.style.top = Math.max(38, r.top - 8) + 'px';
});

/* ---------- small UI pieces ---------- */
function ring(p, size = 56, sw = 5, inner = '') {
  const r = (size - sw) / 2, c = 2 * Math.PI * r;
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}"><circle class="rt" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${sw}"/><circle class="rp" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${sw}" style="--c:${c.toFixed(1)};stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - clamp(p, 0, 100) / 100)).toFixed(1)}"/></svg><span>${inner}</span></div>`;
}
// vertical bars; vals: numbers; opts: goal, labels[], tips[], hi(index), h
function bars(vals, o = {}) {
  const mx = Math.max(o.min || 1, o.goal || 0, ...vals);
  const g = o.goal ? `<div class="goal-line" style="bottom:${o.goal / mx * 100}%"><span>${esc(o.goalLabel || '')}</span></div>` : '';
  return `<div class="bars ${o.cls || ''}" style="height:${typeof o.h === 'string' ? o.h : (o.h || 90) + 'px'}">${g}${vals.map((v, i) =>
    `<div class="b ${i === o.hi ? 'hi' : ''} ${o.over && o.goal && v > o.goal ? 'over' : ''}" data-tip="${esc(o.tips ? o.tips[i] : v)}"><i style="height:${v > 0 ? Math.max(3, v / mx * 100) : 0}%"></i></div>`).join('')}</div>` +
    (o.labels ? `<div class="bar-labels">${o.labels.map(l => `<span>${esc(l)}</span>`).join('')}</div>` : '');
}
// line chart for a series with gaps (null)
function line(vals, o = {}) {
  const pts = vals.map((v, i) => v == null ? null : [i, v]).filter(Boolean);
  if (pts.length === 0) return `<div class="line empty" style="height:${typeof o.h === 'string' ? o.h : (o.h || 90) + 'px'}">${o.none || 'No data yet'}</div>`;
  let lo = o.lo != null ? o.lo : Math.min(...pts.map(p => p[1])), hi = o.hi != null ? o.hi : Math.max(...pts.map(p => p[1]));
  if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
  const n = Math.max(1, vals.length - 1), X = i => i / n * 100, Y = v => 36 - (v - lo) / (hi - lo) * 32;
  const d = pts.map((p, j) => (j ? 'L' : 'M') + X(p[0]).toFixed(2) + ' ' + Y(p[1]).toFixed(2)).join(' ');
  const x0 = X(pts[0][0]).toFixed(2), x1 = X(pts[pts.length - 1][0]).toFixed(2);
  return `<div class="line ${pts.length > 14 ? 'dense' : ''}" style="height:${typeof o.h === 'string' ? o.h : (o.h || 90) + 'px'}"><svg viewBox="0 0 100 40" preserveAspectRatio="none">${pts.length > 1 ? `<path class="ar" d="${d} L${x1} 40 L${x0} 40Z"/>` : ''}<path d="${d}" vector-effect="non-scaling-stroke"/></svg>${pts.map(p =>
    `<i style="left:${X(p[0])}%;top:${Y(p[1]) / 40 * 100}%" data-tip="${esc(o.tips ? o.tips[p[0]] : '')}"></i>`).join('')}</div>`;
}
const empty = t => `<div class="empty">${t}</div>`;

'use strict';
/* ==========================================================================
   BACKUP — one copy of everything per day, kept on this device in IndexedDB.
   Sync copies mistakes too; this does not. The last 14 days stay, older ones
   thin out to one a week. Optionally the same copy goes into a folder you pick.
   ========================================================================== */
const Bk = {
  db: null, list: [], dir: null, dirOk: false, err: '', day: '', busy: 0,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((ok, no) => { const r = indexedDB.open('lifeos-backup', 1); r.onupgradeneeded = () => { r.result.createObjectStore('copies', { keyPath: 'id' }); r.result.createObjectStore('meta'); }; r.onsuccess = () => { this.db = r.result; this.db.onversionchange = () => { this.db.close(); this.db = null; }; ok(this.db); }; r.onerror = () => no(r.error); }); },
  async tx(store, mode, f) { const db = await this.open(); return new Promise((ok, no) => { const t = db.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); },
  async load() { const l = await this.tx('copies', 'readonly', s => s.getAll()); this.list = l.map(({ id, at, n, why }) => ({ id, at, n, why })).sort((a, b) => b.at - a.at); },
  count: () => Object.values(S.recs).filter(r => !r.del).length,
  async save(why = '') {
    if (DEMO || WIPE || this.busy || !this.count()) return false; this.busy = 1;
    try { flushLater(); const at = Date.now(), k = today(), data = JSON.stringify(S); await this.tx('copies', 'readwrite', s => s.put({ id: why ? k + '-' + at : k, at, n: this.count(), why, data })); await this.load(); await this.thin(); if (!why || why === 'hand') await this.toDir(k, data); this.err = ''; return true; }
    catch (e) { this.err = String(e && e.message || e); return false; } finally { this.busy = 0; setRefresh(); }
  },
  // the newest 14 stay, then the newest of every week for half a year
  async thin() { const wk = new Set(), gone = this.list.filter((c, i) => { if (i < 14) return false; const k = keyOf(c.at), w = weekStart(k); if (wk.has(w) || diffDays(today(), k) > 183) return true; wk.add(w); return false; }); if (gone.length) { await this.tx('copies', 'readwrite', s => { gone.forEach(c => s.delete(c.id)); }); await this.load(); } },
  async tick() { const k = today(); if (DEMO || this.day === k) return; this.day = k; try { if (!this.list.length) await this.load(); if (!this.list.some(c => c.id === k)) await this.save(); } catch (e) { this.err = String(e && e.message || e); } },
  async init() {
    if (!('indexedDB' in window)) { this.err = 'no storage'; return; }
    try { await this.load(); this.dir = await this.tx('meta', 'readonly', s => s.get('dir')) || null; if (this.dir) this.dirOk = await this.dir.queryPermission({ mode: 'readwrite' }) === 'granted'; } catch (e) { this.err = String(e && e.message || e); }
    if (!DEMO && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); await this.tick(); setRefresh();
  },
  async toDir(k, data) { if (!this.dir || !this.dirOk) return; try { const f = await this.dir.getFileHandle(`life-os-${k}.json`, { create: true }), w = await f.createWritable(); await w.write(data); await w.close(); } catch (e) { this.dirOk = false; } },
  // what a copy has that is missing or different now
  async diff(id) { const c = await this.tx('copies', 'readonly', s => s.get(id)); if (!c) return null; const old = JSON.parse(c.data).recs, flat = r => JSON.stringify(Object.keys(r).filter(k => k !== 'u').sort().map(k => [k, r[k]])), same = (a, b) => flat(a) === flat(b), gone = [], chg = []; for (const i in old) { const r = old[i], n = S.recs[i]; if (r.del) continue; if (!n || n.del) gone.push(r); else if (i !== 'settings' && !same(r, n)) chg.push(r); } return { c, gone, chg }; },
};
let BKV = null;
ACT['bk-now'] = () => { Bk.save('hand').then(ok => toast(ok ? 'Backup saved' : 'Could not save a backup')); return false; };
ACT['bk-open'] = el => { Bk.diff(el.dataset.id).then(d => { if (!d) return; BKV = d; openDrawer('backup', el.dataset.id); }).catch(() => toast('Could not read this backup')); return false; };
ACT['bk-back'] = el => {
  const d = BKV; if (!d || DEMO) return false; const l = el.dataset.v === 'all' ? [...d.gone, ...d.chg] : d.gone, was = l.map(r => S.recs[r.id]);
  // the state of this moment is kept first, so this step can be undone as well
  Bk.save('before').then(() => { l.forEach(r => put({ ...r })); BKV = null; closeDrawer(); render(false); toast(`${plural(l.length, 'thing')} brought back`, () => { l.forEach((r, i) => was[i] ? put({ ...was[i] }) : remove(r.id)); render(false); }); }); return false;
};
ACT['bk-file'] = el => { Bk.tx('copies', 'readonly', s => s.get(el.dataset.id)).then(c => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c.data], { type: 'application/json' })); a.download = `life-os-${keyOf(c.at)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }); return false; };
ACT['bk-dir'] = () => {
  (async () => { if (Bk.dir && !Bk.dirOk) Bk.dirOk = await Bk.dir.requestPermission({ mode: 'readwrite' }) === 'granted'; else { const d = await window.showDirectoryPicker({ id: 'lifeos', mode: 'readwrite' }); await Bk.tx('meta', 'readwrite', s => s.put(d, 'dir')); Bk.dir = d; Bk.dirOk = true; } if (Bk.dirOk) { await Bk.toDir(today(), JSON.stringify(S)); toast('A copy goes into this folder every day'); } setRefresh(); })().catch(e => { if (e && e.name !== 'AbortError') toast('This folder cannot be used'); }); return false;
};
ACT['bk-nodir'] = () => { Bk.tx('meta', 'readwrite', s => s.delete('dir')).then(() => { Bk.dir = null; Bk.dirOk = false; setRefresh(); }); return false; };
const bkWhy = c => c.why === 'hand' ? 'saved by you' : c.why === 'before' ? 'before bringing back' : '';
const bkRow = c => `<button class="bkr" data-act="bk-open" data-id="${c.id}"><b>${relDay(keyOf(c.at))} <small>${hm(c.at)}</small></b><span>${plural(c.n, 'thing')}${bkWhy(c) ? ' · ' + tr(bkWhy(c)) : ''}</span></button>`;
const TYN = { task: 'Tasks', plan: 'Plan', dl: 'Deadlines', goal: 'Goals', habit: 'Habits', sess: 'Focus', day: 'Journal', subj: 'Studies', grade: 'Grades', tx: 'Money', wo: 'Body' };
DRAWERS.backup = () => {
  const d = BKV; if (!d) return null; const by = l => { const m = {}; l.forEach(r => { const t = TYN[r.type] || 'Other'; m[t] = (m[t] || 0) + 1; }); return Object.entries(m).map(([t, n]) => `<div><b>${n}</b><small>${t}</small></div>`).join(''); }, nm = r => r.title || r.n || r.label || r.line || r.note || (r.date ? fmtDate(r.date) : '');
  return drHead('Backup', `${fmtDate(keyOf(d.c.at), { year: true })} · ${hm(d.c.at)}`) + `
    <div class="dsec"><h4>Deleted since then</h4>${d.gone.length ? `<div class="tt-sum">${by(d.gone)}</div><div class="bkl">${d.gone.slice(0, 12).map(r => `<div>${esc(String(nm(r)).slice(0, 70))}</div>`).join('')}${d.gone.length > 12 ? `<div>+${d.gone.length - 12} more</div>` : ''}</div><button class="btn primary" data-act="bk-back" data-v="gone">Bring back what was deleted</button>` : '<p class="hint">Nothing was deleted since this copy.</p>'}</div>
    <div class="dsec"><h4>Changed since then</h4>${d.chg.length ? `<div class="tt-sum">${by(d.chg)}</div><p class="hint">Going back also undoes these changes. What you added later stays.</p><button class="btn" data-act="bk-back" data-v="all">Go back to this day</button>` : '<p class="hint">Nothing was changed since this copy.</p>'}</div>
    <div class="dr-foot"><button class="btn" data-act="bk-file" data-id="${d.c.id}">Save as a file</button><button class="btn ghost" data-act="drawer-close">Close</button></div>`;
};
function bkSec() {
  if (DEMO) return ''; const f = 'showDirectoryPicker' in window;
  return `<div class="sth">Automatic backup</div><p class="hint">Every day the app keeps a copy of everything on this device: the last 14 days, then one a week for half a year. ${Bk.err ? 'This device does not allow it right now.' : ''}</p>
    ${opt('Copies on this device', Bk.list.length ? 'Open one to see what changed and to bring things back' : 'The first one is made today', '<button class="btn" data-act="bk-now">Save one now</button>')}
    <div class="bks">${Bk.list.slice(0, 14).map(bkRow).join('')}</div>
    ${f ? opt('Also into a folder', Bk.dir ? Bk.dirOk ? `${esc(Bk.dir.name)}, one file a day` : 'The browser wants you to allow it again' : 'For example a OneDrive folder. Then a broken computer is no problem either.', Bk.dir ? `${Bk.dirOk ? '' : '<button class="btn primary" data-act="bk-dir">Allow</button>'}<button class="btn ghost" data-act="bk-nodir">Stop</button>` : '<button class="btn" data-act="bk-dir">Choose a folder</button>') : ''}`;
}
setTimeout(() => Bk.init(), 2500); setInterval(() => Bk.tick(), 600000);

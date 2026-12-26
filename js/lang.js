'use strict';
/* ==========================================================================
   LANGUAGE — English is written in the code, Polish lives in js/pl.js.
   In Polish every piece of finished HTML passes through tr() on its way in.
   Your own words (everything that goes through esc) are wrapped in two invisible
   marks first, so they are never translated: "\uE000your text\uE001".
   ========================================================================== */
const LANG = (() => { try { return localStorage.getItem('lifeos.lang') === 'pl' ? 'pl' : 'en'; } catch (e) { return 'en'; } })(), PL = LANG === 'pl';
const U0 = '\uE000', U1 = '\uE001';
const mk = s => PL && s !== '' ? U0 + s + U1 : s;               // finished text, leave as it is
const unmk = s => PL ? String(s).replace(/[\uE000\uE001]/g, '') : s;
const TR = { d: {}, lc: null, names: {}, plur: {}, miss: new Map(), log: false, memo: new Map() };
const dn = s => (PL && TR.names[s]) || s;                         // starter names: Study, Food, …
function trKey(t) { return TR.d[t] !== undefined ? TR.d[t] : null; }
// cut into plain text and marked pieces
function trParts(s) {
  const o = []; let d = 0, b = '';
  for (const c of s) { if (c === U0) { if (!d++) { if (b) o.push([0, b]); b = ''; continue; } } else if (c === U1) { if (d && !--d) { o.push([1, b]); b = ''; continue; } if (d < 0) d = 0; } b += c; }
  if (b) o.push([d ? 1 : 0, b]); return o;
}
const trSeg = s => { if (s.includes(U0)) return trCore(s); if (TR.names[s] !== undefined) return TR.names[s]; if (TR.log && (TR.d[s.replace(NUM, '{}')] !== undefined)) TR.miss.set('ESC ' + s, s); return s; };
const NUM = /\d+(?:[.,:]\d+)*/g;
function trCore(s) {
  const p = trParts(s); let key = '', vals = [];
  p.forEach(([u, x]) => { if (u) { key += '{}'; vals.push([1, x]); } else key += x.replace(NUM, m => { vals.push([0, m]); return '{}'; }); });
  if (!/[A-Za-z]/.test(key)) return p.map(([u, x]) => u ? trSeg(x) : x).join('');
  const k = key.replace(/\s+/g, ' ').trim();
  let hit = trKey(k);
  if (hit == null) { if (!TR.lc) { TR.lc = {}; for (const q in TR.d) TR.lc[q.toLowerCase()] = TR.d[q]; } const h = TR.lc[k.toLowerCase()]; if (h !== undefined) hit = /^[a-z]/.test(k) ? h[0].toLowerCase() + h.slice(1) : h[0].toUpperCase() + h.slice(1); }
  if (hit != null) { let i = 0; return hit.replace(/\{(\d?)\}/g, (m, n) => { const v = vals[n ? n - 1 : i++]; return v ? (v[0] ? trSeg(v[1]) : v[1]) : ''; }); }
  // a line put together from smaller pieces
  for (const sep of [' · ', ' — ', ': ', ', ', ' (']) {
    const at = []; let d = 0; for (let i = 0; i < s.length; i++) { if (s[i] === U0) d++; else if (s[i] === U1) d--; else if (!d && s.startsWith(sep, i)) at.push(i); }
    if (!at.length) continue;
    const out = []; let a = 0; at.forEach(i => { out.push(s.slice(a, i)); a = i + sep.length; }); out.push(s.slice(a));
    return out.map(x => trCore1(x)).join(sep);
  }
  const plain = p.length === 1 && !p[0][0] ? TR.names[k] : undefined; if (plain !== undefined) return plain;
  if (TR.log && !TR.miss.has(k)) TR.miss.set(k, unmk(s));
  return p.map(([u, x]) => u ? trSeg(x) : x).join('');
}
const trCore1 = s => { const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[2] ? m[1] + trCore(m[2]) + m[3] : s; };
function tr(s) {
  if (!PL || s == null) return s; s = String(s); let r = TR.memo.get(s);
  if (r === undefined) { r = trCore1(s).replace(/[\uE000\uE001]/g, ''); if (TR.memo.size > 6000) TR.memo.clear(); TR.memo.set(s, r); }
  return r;
}
const TRA = { title: 1, placeholder: 1, 'aria-label': 1, 'data-tip': 1 };
function trDom(root) {
  const w = document.createTreeWalker(root, 5); let n = root.nodeType === 1 ? root : w.nextNode();
  while (n) {
    if (n.nodeType === 3) { const v = n.nodeValue; if (/[A-Za-z\uE000]/.test(v)) { const t = n.parentNode && /^(TEXTAREA|STYLE|SCRIPT)$/.test(n.parentNode.nodeName) ? unmk(v) : tr(v); if (t !== v) n.nodeValue = t; } }
    else for (const a of n.attributes) { if (TRA[a.name] && a.value) { const t = tr(a.value); if (t !== a.value) a.value = t; } else if (a.value.includes(U0)) a.value = unmk(a.value); }
    n = w.nextNode();
  }
}
if (PL) {
  document.documentElement.lang = 'pl';
  const ih = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'), tc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  Object.defineProperty(Element.prototype, 'innerHTML', { ...ih, set(v) { ih.set.call(this, v); if (v) trDom(this.content || this); } });
  Object.defineProperty(Node.prototype, 'textContent', { ...tc, set(v) { tc.set.call(this, typeof v === 'string' ? tr(v) : v); } });
  const cf = window.confirm.bind(window); window.confirm = m => cf(tr(m));
}
function setLang(l) { try { localStorage.setItem('lifeos.lang', l); } catch (e) {} if (typeof persist === 'function') { flushLater(); persist(); saveLNow(); } document.body.classList.add('leaving'); setTimeout(() => location.reload(), 180); }

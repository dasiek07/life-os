'use strict';
/* ==========================================================================
   MONEY — balance = opening + income − expenses ± adjustments
   tx:  { date, amt(>0), kind: out|in|adj(signed amt), cat, note }
   cat: { n, limit(monthly), order }
   ========================================================================== */
// monthly repeats: { amt, kind, cat, note, day, since(YYYY-MM) } -> one transaction a month.
// ids are fixed per month, so two devices never create it twice and a deleted one stays deleted
function autoTx() {
  const k = today(), m0 = monthKey(k); let n = 0;
  all('sub').forEach(s => { for (let i = -2; i <= 0; i++) {
    const m = shiftMonth(m0, i), [y, mo] = m.split('-').map(Number), date = `${m}-${pad(Math.min(s.day, daysInMonth(y, mo - 1)))}`, id = `auto:${s.id}:${m}`;
    if (m <= s.since || date > k || S.recs[id]) continue;
    put({ id, type: 'tx', date, amt: s.amt, kind: s.kind, cat: s.cat, note: s.note, sub: s.id, created: parseKey(date).getTime() }); n++;
  } });
  return n;
}
ACT['tx-rep'] = el => {
  const t = R(el.dataset.id); if (!t) return false;
  if (t.sub && R(t.sub)) { remove(t.sub); toast('It will not repeat any more'); return; }
  const s = add('sub', { amt: t.amt, kind: t.kind, cat: t.cat, note: t.note || '', day: +t.date.slice(8), since: monthKey(t.date) });
  upd(t.id, { sub: s.id }); autoTx(); toast(`Repeats on day ${s.day} of every month`);
};
// the category you used last time for the same note
function catFor(note) { const q = note.trim().toLowerCase(), x = txs().filter(t => t.kind === 'out' && (t.note || '').toLowerCase() === q).sort((a, b) => b.date.localeCompare(a.date))[0], c = cats(); return x ? x.cat : (c.find(z => z.n.toLowerCase() === q) || c[0] || { n: 'Other' }).n; }
INPUT['tx-guess'] = el => { if (!txs().some(t => t.kind === 'out' && (t.note || '').toLowerCase() === el.value.trim().toLowerCase())) return; const c = catFor(el.value), r = $$('input[name=txc]').find(i => i.value === c); if (r) r.checked = true; };
const cur = () => SET().currency || 'PLN';
const cats = () => all('cat').sort((a, b) => (a.order || 0) - (b.order || 0) || (a.created || 0) - (b.created || 0));
const txs = () => all('tx');
const signed = t => t.kind === 'in' ? t.amt : t.kind === 'adj' ? t.amt : -t.amt;
const balance = () => SET().opening + txs().reduce((a, t) => a + signed(t), 0);
const monthTx = m => txs().filter(t => monthKey(t.date) === m);
const spentIn = (m, c) => monthTx(m).filter(t => t.kind === 'out' && (c == null || t.cat === c)).reduce((a, t) => a + t.amt, 0);
const fmtM = v => (v < 0 ? '−' : '') + dec(Math.abs(v), 2);
const curMonth = () => L.mMonth && L.mMonth <= monthKey(today()) ? L.mMonth : monthKey(today());
const monthName = m => { const [y, mo] = m.split('-').map(Number); return MON[mo - 1] + (y !== new Date().getFullYear() ? ' ' + y : ''); };
const shiftMonth = (m, n) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };

ACT['m-month'] = el => { const v = +el.dataset.v, m = curMonth(); L.mMonth = v === 0 ? monthKey(today()) : shiftMonth(m, v) > monthKey(today()) ? monthKey(today()) : shiftMonth(m, v); saveL(); };
ACT['m-kind'] = el => { L.mKind = el.dataset.v; saveL(); };
FORM['tx-add'] = f => {
  const kind = L.mKind === 'in' ? 'in' : 'out';
  const amt = parseFloat(($('#txAmt', f).value || '').replace(',', '.'));
  if (!(amt > 0)) { toast('Enter an amount'); return false; }
  const pick = f.querySelector('input[name=txc]:checked');
  const cat = kind === 'in' ? 'Income' : (pick ? pick.value : 'Other');
  if (kind === 'out') { L.txCat = cat; saveL(); }
  const date = $('#txDate', f).value || today();
  add('tx', { date, amt: Math.round(amt * 100) / 100, kind, cat, note: $('#txNote', f).value.trim() });
  $('#txAmt', f).value = ''; $('#txNote', f).value = '';
  toast(`${kind === 'in' ? '+' : '−'}${dec(amt)} ${cur()} · ${cat}`);
};
ACT['tx-open'] = el => openDrawer('tx', el.dataset.id);
ACT['tx-del'] = el => { const r = remove(el.dataset.id); closeDrawer(); if (r) toast('Transaction deleted', () => { restore(r); render(false); }); return false; };
CHANGE['tx-f'] = el => {
  const f = el.dataset.f; let v = el.value;
  if (f === 'amt') { v = parseFloat(String(v).replace(',', '.')); if (!(v > 0)) { toast('Amount must be above 0'); return; } v = Math.round(v * 100) / 100; }
  if (f === 'date' && !v) return false;
  upd(el.dataset.id, { [f]: v });
};
INPUT['tx-note'] = el => later('txn' + el.dataset.id, () => upd(el.dataset.id, { note: el.value }));
DRAWERS.tx = id => {
  const t = R(id); if (!t) return null;
  return drHead(t.kind === 'in' ? 'Income' : t.kind === 'adj' ? 'Balance adjustment' : 'Expense', `Added ${fmtDate(keyOf(t.created || Date.now()))}`) + `
  <div class="frow">
    <label class="fl">Amount (${esc(cur())})<input type="text" inputmode="decimal" data-ch="tx-f" data-f="amt" data-id="${t.id}" value="${t.kind === 'adj' ? t.amt : t.amt}" ${t.kind === 'adj' ? 'disabled' : ''}></label>
    <label class="fl">Date<input type="date" data-ch="tx-f" data-f="date" data-id="${t.id}" value="${t.date}"></label>
  </div>
  ${t.kind === 'out' ? `<label class="fl">Category<select data-ch="tx-f" data-f="cat" data-id="${t.id}">${cats().map(c => `<option ${c.n === t.cat ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}${cats().some(c => c.n === t.cat) ? '' : `<option selected>${esc(t.cat)}</option>`}</select></label>` : ''}
  <label class="fl">Note<input data-in="tx-note" data-id="${t.id}" value="${esc(t.note || '')}" autocomplete="off"></label>
  <div class="dr-foot">${t.kind === 'adj' ? '' : `<button class="btn ${t.sub && R(t.sub) ? 'primary' : ''}" data-act="tx-rep" data-id="${t.id}">${t.sub && R(t.sub) ? '↻ Repeats monthly · stop' : 'Repeat every month'}</button>`}<button class="btn danger" data-act="tx-del" data-id="${t.id}">Delete</button></div>`;
};
// balance: type what your account really shows, an adjustment makes up the difference
FORM['bal-set'] = f => {
  const v = parseFloat(($('#balIn', f).value || '').replace(',', '.'));
  if (isNaN(v)) { toast('Enter your current balance'); return false; }
  const diff = Math.round((v - balance()) * 100) / 100;
  if (diff === 0) { toast('Balance already matches'); return false; }
  if (!txs().length && !SET().opening) setSet({ opening: v });
  else add('tx', { date: today(), amt: diff, kind: 'adj', cat: 'Adjustment', note: 'Balance set to ' + dec(v) });
  L.balEdit = false; saveL();
  toast('Balance updated');
};
ACT['bal-edit'] = () => { L.balEdit = !L.balEdit; saveL(); };
ACT['cat-open'] = el => openDrawer('cat', el.dataset.id);
FORM['cat-add'] = f => {
  const n = $('#catName', f).value.trim(), l = parseFloat(($('#catLim', f).value || '0').replace(',', '.')) || 0;
  if (!n) return false;
  if (cats().some(c => c.n.toLowerCase() === n.toLowerCase())) { toast('That category exists'); return false; }
  add('cat', { n, limit: Math.max(0, l), order: Date.now() });
  $('#catName', f).value = ''; $('#catLim', f).value = '';
};
CHANGE['cat-f'] = el => {
  const c = R(el.dataset.id); if (!c) return false;
  if (el.dataset.f === 'limit') { const v = parseFloat(el.value.replace(',', '.')); upd(c.id, { limit: isNaN(v) ? 0 : Math.max(0, v) }); return; }
  const n = el.value.trim(); if (!n || n === c.n) return false;
  txs().filter(t => t.cat === c.n).forEach(t => upd(t.id, { cat: n }));
  upd(c.id, { n });
};
ACT['cat-del'] = el => {
  const c = R(el.dataset.id); if (!c) return false;
  if (txs().some(t => t.cat === c.n) && !confirm(`Delete “${mk(c.n)}”? Its past expenses keep their category name.`)) return false;
  remove(c.id); closeDrawer(); return false;
};
DRAWERS.cat = id => {
  const c = R(id); if (!c) return null;
  const m = monthKey(today()), spent = spentIn(m, c.n);
  const hist = [...Array(6)].map((_, i) => shiftMonth(m, i - 5)), vals = hist.map(x => spentIn(x, c.n));
  return drHead('Budget category', `${dec(spent)} ${esc(cur())} spent in ${mk(MON[new Date().getMonth()])}`) + `
  <div class="frow"><label class="fl">Name<input data-ch="cat-f" data-f="n" data-id="${c.id}" value="${esc(c.n)}" autocomplete="off"></label>
  <label class="fl sm">Monthly limit<input type="text" inputmode="decimal" data-ch="cat-f" data-f="limit" data-id="${c.id}" value="${c.limit || 0}"></label></div>
  <div class="sub-h">Last 6 months</div>${bars(vals, { h: 90, goal: c.limit || 0, over: true, tips: hist.map((x, i) => `${monthName(x)}: ${dec(vals[i])} ${cur()}`), labels: hist.map(x => MON3[+x.slice(5) - 1]) })}
  <div class="dr-foot"><button class="btn danger" data-act="cat-del" data-id="${c.id}">Delete category</button></div>`;
};
INPUT['tx-search'] = el => { L.txq = el.value; saveL(); render(false); };

const catCol = n => { const i = cats().findIndex(c => c.n === n); return (pcols() || PCOLS.soft)[(i < 0 ? 8 : i) % 10]; };
VIEWS.money = {
  html() {
    const m = curMonth(), isNow = m === monthKey(today()), c = cur(), list = monthTx(m);
    const inc = list.filter(t => t.kind === 'in').reduce((a, t) => a + t.amt, 0), out = spentIn(m);
    const cs = cats(), lim = cs.reduce((a, x) => a + (x.limit || 0), 0);
    const [y, mo] = m.split('-').map(Number), nd = daysInMonth(y, mo - 1);
    const daily = [...Array(nd)].map((_, i) => list.filter(t => t.kind === 'out' && t.date === `${m}-${pad(i + 1)}`).reduce((a, t) => a + t.amt, 0));
    const dayNow = isNow ? new Date().getDate() : nd, avgDay = out / Math.max(1, dayNow);
    const projected = isNow ? avgDay * nd : out;
    const pm = shiftMonth(m, -1), prevOut = monthTx(pm).filter(t => t.kind === 'out' && (!isNow || +t.date.slice(8) <= dayNow)).reduce((a, t) => a + t.amt, 0);
    const kind = L.mKind === 'in' ? 'in' : 'out';
    const q = (L.txq || '').toLowerCase();
    const shown = list.filter(t => !q || ((t.note || '') + ' ' + t.cat + ' ' + t.amt).toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0));
    const byDay = {}; shown.forEach(t => { (byDay[t.date] = byDay[t.date] || []).push(t); });
    const txHtml = Object.keys(byDay).sort().reverse().map(d => `<div class="grp"><div class="gl">${relDay(d)}</div>${byDay[d].map(t =>
      `<button class="row txr ${t.kind}" style="--c:${t.kind === 'out' ? catCol(t.cat) : t.kind === 'in' ? '#a3c78f' : '#8f929d'}" data-act="tx-open" data-id="${t.id}"><span class="t">${esc(t.note || t.cat)}${t.sub && R(t.sub) ? ' <em class="inl">↻</em>' : ''}<small>${esc(t.note ? t.cat : t.kind === 'in' ? 'Income' : '')}</small></span><b>${t.kind === 'in' ? '+' : t.kind === 'adj' ? (t.amt >= 0 ? '+' : '−') : '−'}${dec(Math.abs(t.amt))}</b></button>`).join('')}</div>`).join('')
      || empty(q ? 'Nothing matches.' : `No transactions in ${monthName(m)}.`);
    const bal = balance();
    return `<div class="money-page">
      <section class="card m-sum">
        <div class="mnav"><button class="ic" data-act="m-month" data-v="-1" aria-label="Previous month">‹</button><h2>${monthName(m)}</h2><button class="ic" data-act="m-month" data-v="1" ${isNow ? 'disabled' : ''} aria-label="Next month">›</button>${isNow ? '' : '<button class="link" data-act="m-month" data-v="0">This month</button>'}</div>
        <div class="kpis">
          <div class="kpi bal">${L.balEdit ? `<form data-form="bal-set" class="balf"><span>Current balance</span><input id="balIn" type="text" inputmode="decimal" value="${Math.round(bal * 100) / 100}" autofocus><button class="btn primary">Save</button></form>` : `<button data-act="bal-edit" class="kb"><span>Balance · tap to correct</span><b>${fmtM(bal)} <small>${esc(c)}</small></b></button>`}</div>
          <div class="kpi"><span>Income</span><b>+${dec(inc)}</b></div>
          <div class="kpi"><span>Spent</span><b>${dec(out)}</b>${prevOut ? `<small>${dec(Math.abs(out - prevOut), 0)} ${out > prevOut ? 'more' : 'less'} than ${mk(MON3[+pm.slice(5) - 1])}${isNow ? ' by now' : ''}</small>` : ''}</div>
          <div class="kpi"><span>Net</span><b class="${inc - out < 0 ? 'neg' : ''}">${fmtM(inc - out)}</b></div>
          <div class="kpi"><span>${isNow ? 'Budget left' : 'Budget result'}</span><b class="${lim - out < 0 ? 'neg' : ''}">${fmtM(lim - out)}</b><small>${isNow && out ? `on pace for ${dec(projected, 0)}` : `of ${dec(lim, 0)}`}</small></div>
        </div>
      </section>
      <section class="card m-add">
        <div class="ch"><h2>Add</h2><div class="segs"><button class="seg ${kind === 'out' ? 'on' : ''}" data-act="m-kind" data-v="out">Expense</button><button class="seg ${kind === 'in' ? 'on' : ''}" data-act="m-kind" data-v="in">Income</button></div></div>
        <form class="txform" data-form="tx-add">
          <div class="amt"><input id="txAmt" type="text" inputmode="decimal" placeholder="0.00" autocomplete="off" aria-label="Amount"><em>${esc(c)}</em></div>
          ${kind === 'out' ? `<div class="catpick">${cs.map((x, i) => `<label><input type="radio" name="txc" ${(cs.some(z => z.n === L.txCat) ? x.n === L.txCat : i === 0) ? 'checked' : ''} value="${esc(x.n)}"><span style="--c:${catCol(x.n)}">${esc(x.n)}</span></label>`).join('')}</div>` : ''}
          <datalist id="txNotes">${kind === 'out' ? [...new Set(txs().filter(t => t.kind === 'out' && t.note).sort((a, b) => b.date.localeCompare(a.date)).map(t => t.note))].slice(0, 25).map(n => `<option value="${esc(n)}">`).join('') : ''}</datalist><input id="txNote" list="txNotes" data-in="tx-guess" placeholder="${kind === 'out' ? 'What was it? (optional)' : 'From? e.g. scholarship'}" autocomplete="off">
          <div class="frow"><input id="txDate" type="date" value="${today()}" aria-label="Date"><button class="btn primary">${kind === 'out' ? 'Add expense' : 'Add income'}</button></div>
        </form>
      </section>
      <section class="card m-budget">
        <div class="ch"><h2>Budget</h2><span class="meta">${dec(out, 0)} of ${dec(lim, 0)} ${esc(c)}</span></div>
        <div class="list" data-scroll="budget">${cs.map(x => { const s = spentIn(m, x.n), p = x.limit ? s / x.limit * 100 : 0; return `<button class="bud ${p > 100 ? 'over' : ''}" style="--c:${catCol(x.n)}" data-act="cat-open" data-id="${x.id}"><span>${esc(x.n)}</span><b>${dec(s, 0)}<small> / ${dec(x.limit || 0, 0)}</small></b><i><i style="width:${Math.min(100, p)}%"></i></i></button>`; }).join('') || empty('Add a category below.')}</div>
        <form class="adder" data-form="cat-add"><input id="catName" placeholder="New category" autocomplete="off"><input id="catLim" type="text" inputmode="decimal" placeholder="limit" aria-label="Monthly limit"><button class="plus" aria-label="Add category">+</button></form>
      </section>
      <section class="card m-chart">
        <div class="ch"><h2>Spending by day</h2><span class="meta">avg ${dec(avgDay, 0)} ${esc(c)} / day</span></div>
        ${bars(daily, { h: 120, goal: lim ? lim / nd : 0, goalLabel: lim ? 'daily budget' : '', over: true, hi: isNow ? dayNow - 1 : -1, tips: daily.map((v, i) => `${dayMon(i + 1, mo - 1)}: ${dec(v)} ${c}`), labels: daily.map((v, i) => (i + 1) % 5 === 0 || i === 0 ? String(i + 1) : '') })}
      </section>
      <section class="card m-tx">
        <div class="ch"><h2>Transactions</h2><input class="search" id="txSearch" data-in="tx-search" value="${esc(L.txq || '')}" placeholder="Search…" autocomplete="off"></div>
        <div class="list" data-scroll="tx">${txHtml}</div>
      </section>
    </div>`;
  }
};

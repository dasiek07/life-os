'use strict';
/* ==========================================================================
   DAYS — the ring of any day. Scroll into the past and the future.
   Left: the plan (outer band). Right: the focus log (inner band).
   ========================================================================== */
let dyK = '', dyPx = 0, dyAcc = 0, dyAt = 0;
const dDay = () => dyK || today();
const dyRel = k => { const n = diffDays(k); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 0 ? `In ${n} days` : `${-n} days ago`; };
function dyGo(k) {
  const d = k > dDay() ? 1 : -1, same = k === dDay(); dyK = k === today() ? '' : k; hoverEv = null; render(false);
  if (same || SET().motion !== 'full') return false;
  const v = panes.days.e, w = $('.dial-wrap', v);
  w.animate([{ opacity: .3, transform: `rotate(${d * 9}deg) scale(.985)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
  $$('.rl,.dy-p .lrow,.dy-l .lrow', v).forEach(e => e.animate([{ opacity: 0 }, { opacity: getComputedStyle(e).opacity }], { duration: 200 }));
  return false;
}
ACT['d-day'] = el => dyGo(+el.dataset.v ? addDays(dDay(), +el.dataset.v) : today());
ACT['d-pick'] = el => dyGo(el.dataset.k);
CHANGE['d-date'] = el => { if (/^\d{4}-\d\d-\d\d$/.test(el.value)) dyGo(el.value); return false; };

const dyMin = l => l.reduce((a, e) => a + e.b - e.a, 0);
// [big, small line, name]
function dayCenter(k) {
  const isT = k === today(), n = new Date(), b = blocksFor(k), hov = !!hoverEv, f = minOn(k), d = parseKey(k);
  const big = isT ? `${pad(n.getHours())}:${pad(n.getMinutes())}` : `${DAY3[d.getDay()]} ${d.getDate()}`;
  if (isT || hov) { const [x, y] = centerText(k); if (isT || y !== 'Nothing else planned' && x !== 'Day complete') return [big, x, y]; }
  return [big, b.length ? dur(dyMin(b)) + ' planned' : 'Nothing planned', f ? dur(f) + ' focused' : k > today() ? '' : 'No focus logged'];
}
function dayPlan(k) {
  const l = ringBlocks(k), nm = nowMin(), out = []; let end = null;
  l.forEach(e => {
    const st = evState(e, k, nm), gap = end == null ? 0 : e.a - end, ov = l.filter(x => x !== e && x.a < e.b && e.a < x.b);
    if (gap >= 30) out.push(`<div class="gap"><i></i><em>${dur(gap)} free</em><i></i></div>`);
    const sub = [st === 'now' && 'now', e.more, e.kind === 'task' ? (e.done ? 'task, done' : 'timed task') : e.rep && e.rep !== 'once' ? REP[e.rep].toLowerCase() : '', ov.length && 'overlaps ' + ov[0].n].filter(Boolean).join(' · ');
    out.push(`<div class="row lrow ${st}" data-ev="${e.id}" data-act="block-open" data-kind="${e.kind}" data-id="${e.id}" data-k="${k}" style="--c:${e.c}"><span class="lt"><b>${e.s}</b><small>${fromMin(e.b)}</small></span><i class="lb ${e.kind === 'task' ? 'o' : ''}"></i><span class="t">${esc(e.n)}<small>${esc(sub)}</small></span>${e.kind === 'task' ? `<button class="chk ${e.done ? 'on' : ''}" data-act="task-toggle" data-id="${e.id}" aria-label="${e.done ? 'Mark as not done' : 'Complete'}"></button>` : `<b>${dur(e.b - e.a)}</b>`}</div>`);
    end = Math.max(end || 0, e.b);
  });
  const more = [...all('dl').filter(d => d.d === k).map(d => ['dl-open', d.id, d.n, d.done ? 'deadline, done' : 'deadline']), ...all('task').filter(t => t.due === k && !t.s).map(t => ['dy-task', t.id, t.title, t.done ? 'task, done' : 'task without a time'])];
  return `<section class="card dy-p"><div class="ch"><h2>Plan</h2><span class="meta">${l.length ? `${plural(l.length, 'block')} · ${dur(dyMin(l))}` : dyRel(k)}</span></div>
    <div class="list" data-scroll="dplan">${out.join('') || empty(k < today() ? 'Nothing was planned.' : 'Nothing planned yet. Add the first block below.')}${more.length ? `<div class="dy-m"><h4>Also this day</h4>${more.map(([a, id, n, s]) => `<button data-act="${a}" data-id="${id}"><b>${esc(n)}</b><small>${s}</small></button>`).join('')}</div>` : ''}</div>
    <form class="adder" data-form="plan-add" data-k="${k}"><input id="dyPlan" data-quick placeholder="14:00–15:30 Gym" aria-label="Add a block to this day" autocomplete="off"><button class="plus" aria-label="Add block">+</button></form></section>`;
}
ACT['dy-task'] = el => openDrawer('task', el.dataset.id);
function dayStrip(k) {
  const ks = [...Array(15)].map((_, i) => addDays(k, i - 7)), v = ks.map(d => [dyMin(blocksFor(d)), minOn(d)]), mx = Math.max(240, ...v.flat());
  return `<div class="dy-s">${ks.map((d, i) => `<button class="${d === k ? 'on' : ''} ${d === today() ? 'td' : ''}" data-act="d-pick" data-k="${d}" data-tip="${esc(`${fmtDate(d)}: ${dur(v[i][0])} planned, ${dur(v[i][1])} focused`)}"><span><i style="height:${(v[i][0] / mx * 100).toFixed(0)}%"></i><i class="f" style="height:${(v[i][1] / mx * 100).toFixed(0)}%"></i></span><small>${DAY3[parseKey(d).getDay()]}</small><b>${parseKey(d).getDate()}</b></button>`).join('')}</div>`;
}
function dayWheel(k) {
  ro = noonTop(); const names = ringNames(k, dyPx), [big, lab, sub] = dayCenter(k), d = parseKey(k);
  const h = `<section class="card h-orbit dy-c">
    <div class="ch"><div class="daynav"><button class="ic" data-act="d-day" data-v="-1" aria-label="Day before" title="Day before (←)">‹</button><button class="ic" data-act="d-day" data-v="1" aria-label="Day after" title="Day after (→)">›</button></div>
      <div class="dy-t"><h2>${DAYS[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}</h2><span class="meta">${dyRel(k)}</span></div>
      <div class="daynav">${k !== today() ? '<button class="ic" data-act="d-day" data-v="0">Today</button>' : ''}<input type="date" class="dy-d" data-ch="d-date" value="${k}" aria-label="Go to a day"></div></div>
    <div class="orbit-body"><div class="rw"><div class="dial-wrap">${dialOrbits(k)}<svg class="dial" viewBox="0 0 400 400">${dialSVG(k)}${names.lines}</svg>
      <div class="dial-center"><div class="dc-time ${k === today() ? '' : 'w'}">${big}</div><div class="dc-label" id="dyLab">${esc(lab)}</div><div class="dc-sub" id="dySub">${esc(sub)}</div></div></div>${names.html}</div></div>
    ${ringLegend(k)}${dayStrip(k)}</section>`;
  ro = 0; return h;
}
VIEWS.days = {
  html() { const k = dDay(); return `<div class="dy">${dayPlan(k)}${dayWheel(k)}${focusLog(k, 1)}</div>`; },
  mount(v) {
    const g = $('.dy', v), c = $('.dy-c', v);
    if (!g._on) {
      g._on = 1;
      g.addEventListener('pointerover', e => { const t = e.target.closest('[data-ev]'); setHover(t ? t.dataset.ev : null); });
      g.addEventListener('pointerleave', () => setHover(null));
    }
    if (!c._on) {
      c._on = 1;
      // one notch of the wheel is one day; a touchpad has to travel a little
      c.addEventListener('wheel', e => {
        if (e.ctrlKey || innerWidth <= 1100) return; e.preventDefault();
        const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 33 : 1), t = performance.now();
        if (t - dyAt > 250 || d * dyAcc < 0) dyAcc = 0; dyAcc += d; if (Math.abs(dyAcc) < 60 || t - dyAt < 70) return;
        const s = Math.sign(dyAcc); dyAcc = 0; dyAt = t; dyGo(addDays(dDay(), s));
      }, { passive: false });
    }
    const px = Math.round($('.dial-wrap', c).offsetWidth);
    if (px && Math.abs(px - dyPx) > 6) { dyPx = px; patch(v, VIEWS.days.html()); }
  }
};

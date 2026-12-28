'use strict';
/* ==========================================================================
   REVIEW — five quiet minutes on Sunday. What you finished, where the focus
   went, what moves on, and one thing for the next week.
   Saved per week as { type: 'wkr', date: monday, line, next, doneAt }.
   ========================================================================== */
const rvId = ws => 'wkr:' + ws, rvRec = ws => R(rvId(ws)) || { id: rvId(ws), type: 'wkr', date: ws }, rvSet = (ws, f) => put({ ...rvRec(ws), ...f, id: rvId(ws), type: 'wkr', date: ws });
const rvDays = ws => [...Array(7)].map((_, i) => addDays(ws, i));
const rvDone = ws => { const e = addDays(ws, 6), inW = t => { const k = t && keyOf(t); return k && k >= ws && k <= e; }; return {
  tasks: all('task').filter(t => t.done && inW(t.doneAt)).sort((a, b) => a.doneAt - b.doneAt), dl: all('dl').filter(d => d.done && inW(d.doneAt)),
  steps: all('goal').flatMap(g => (g.ms || []).filter(m => m.d && inW(m.at)).map(m => [g, m])), goals: all('goal').filter(g => g.done && inW(g.doneAt)) }; };
// on Sunday this week is ready, on Monday there is still time for the last one
function rvDue() {
  const t = today(), d = parseKey(t).getDay(); if (d > 1) return ''; const ws = d ? addDays(weekStart(t), -7) : weekStart(t); if (rvRec(ws).doneAt || L.rvNo === ws) return '';
  const x = rvDone(ws); return x.tasks.length || rvDays(ws).some(minOn) ? ws : '';
}
// the line above the tasks on Today: an invitation, or the one thing you chose for this week
function weekStrip() {
  const d = rvDue(); if (d) return `<div class="wkn inv"><button data-act="review-open" data-v="${d}"><small>${d === weekStart(today()) ? 'The week is ending' : 'Last week is still open'}</small><b>Look back and close it</b></button><button class="x" data-act="review-no" data-v="${d}" aria-label="Not this week">×</button></div>`;
  const o = oneThing(); return o ? `<div class="wkn one ${o.done ? 'done' : ''}">${o.task && !o.done ? `<button class="chk" data-act="task-toggle" data-id="${o.task.id}" aria-label="Complete"></button>` : ''}<button data-act="one-open"><small>${o.done ? 'The one thing is done' : 'The one thing this week'}</small><b>${esc(o.n)}</b></button></div>` : '';
}
// what you chose last Sunday: words, a task or a goal
function oneThing() {
  const r = rvRec(addDays(weekStart(today()), -7)); if (!r.next) return null; const x = r.ref && R(r.ref);
  return x && x.type === 'task' ? { n: x.title, done: x.done, task: x } : x && x.type === 'goal' ? { n: x.n, done: x.done, goal: x } : { n: r.next, done: false };
}
ACT['one-open'] = () => { const o = oneThing(); return !o ? false : o.task ? openDrawer('task', o.task.id) : o.goal ? openDrawer('goal', o.goal.id) : ACT['review-open']({ dataset: { v: addDays(weekStart(today()), -7) } }); };
// the words you wrote find their task or goal; new words become a task of the next week
function rvLink(ws) {
  const r = rvRec(ws), n = (r.next || '').trim(), q = n.toLowerCase(), old = r.ref && R(r.ref); if (!n) { if (r.ref) rvSet(ws, { ref: '' }); return; }
  if (old && (old.title || old.n || '').toLowerCase() === q) return;
  const t = openTasks().find(x => x.title.toLowerCase() === q), g = !t && activeGoals().find(x => x.n.toLowerCase() === q); if (t || g) { rvSet(ws, { ref: (t || g).id }); return; }
  if (old && old.auto && !old.done) { upd(old.id, { title: n }); return; }
  if (addDays(ws, 13) < today()) return; rvSet(ws, { ref: add('task', { title: n, notes: '', pri: 1, due: addDays(ws, 13), s: '', e: '', tag: '', subs: [], done: false, doneAt: 0, auto: 1 }).id });
}
ACT['review-open'] = el => { const v = el && el.dataset && el.dataset.v; return openDrawer('review', v || rvDue() || weekStart(today())); };
ACT['review-no'] = el => { L.rvNo = el.dataset.v; saveL(); };
ACT['review-step'] = el => { drawer.id = addDays(drawer.id, 7 * +el.dataset.v); renderDrawer(true); return false; };
INPUT['review-f'] = el => { const ws = el.dataset.id, f = el.dataset.f; later('rv' + f + ws, () => rvSet(ws, { [f]: el.value.trim() })); };
ACT['review-close'] = el => { flushLater(); rvSet(el.dataset.id, { doneAt: Date.now() }); rvLink(el.dataset.id); closeDrawer(); toast('Week closed. Have a good next one.'); return false; };
// open work of that week; older weeks have nothing left to move
const rvLeft = ws => ws < addDays(weekStart(today()), -7) || ws > today() ? [] : openTasks().filter(t => t.due && t.due <= addDays(ws, 6) && t.due <= (ws === weekStart(today()) ? addDays(ws, 6) : addDays(today(), -1))).sort((a, b) => a.due.localeCompare(b.due) || taskCmp(a, b));
const rvTo = ws => { const m = addDays(ws, 7); return m > today() ? m : today(); };
const rvMove = (l, due) => { const was = l.map(t => [t.id, t.due]); l.forEach(t => upd(t.id, { due })); toast(due ? `${plural(l.length, 'task')} moved to ${relDay(due)}` : 'Moved to Someday', () => { was.forEach(([id, d]) => upd(id, { due: d })); render(false); renderDrawer(); }); };
ACT['review-mv'] = el => { const t = R(el.dataset.id); if (!t) return false; rvMove([t], el.dataset.v); };
ACT['review-all'] = el => { rvMove(rvLeft(el.dataset.id), rvTo(el.dataset.id)); };
DRAWERS.review = ws => {
  const ks = rvDays(ws), x = rvDone(ws), r = rvRec(ws), l = ks.flatMap(sessOn), sum = l.reduce((a, s) => a + s.min, 0), prev = rvDays(addDays(ws, -7)).reduce((a, k) => a + minOn(k), 0), df = sum - prev, mx = Math.max(60, ...ks.map(minOn)), ty = byType(l), hs = habits().filter(h => habFrom(h) <= ks[6]), left = rvLeft(ws), to = rvTo(ws), t = today(), top = ks.reduce((a, k) => minOn(k) > minOn(a) ? k : a, ks[0]), open = ks[6] >= t;
  const moods = ks.map(k => R('day:' + k)), extra = [...x.goals.map(g => ['Goal achieved', g.n]), ...x.steps.map(([g, m]) => [g.n, m.t]), ...x.dl.map(d => ['Deadline', d.n])];
  return drHead(open ? 'Your week so far' : 'Your week', `${fmtDate(ws, { day: false })} – ${fmtDate(ks[6], { day: false })}`) + `
  <div class="rvw">
    <section><div class="rv-n"><button class="ic" data-act="review-step" data-v="-1" aria-label="A week earlier">‹</button><button class="ic" data-act="review-step" data-v="1" ${addDays(ws, 7) > t ? 'disabled' : ''} aria-label="A week later">›</button></div>
      <h4>What you finished</h4><div class="rv-b"><b>${x.tasks.length}</b><span>Tasks${extra.length ? `<small>and ${plural(extra.length, 'bigger thing')}</small>` : ''}</span></div>
      ${extra.length ? `<div class="rv-x">${extra.map(([a, b]) => `<div><small>${esc(tr(a))}</small><b>${esc(b)}</b></div>`).join('')}</div>` : ''}
      <div class="rv-l" data-scroll="rv-t">${x.tasks.map(k => `<div><small>${DAY3[parseKey(keyOf(k.doneAt)).getDay()]}</small>${esc(k.title)}</div>`).join('') || '<p class="hint">No finished tasks in this week.</p>'}</div>
      <h4>How the days felt</h4><div class="rv-m">${ks.map((k, i) => `<span data-tip="${esc(fmtDate(k) + (moods[i] && moods[i].line ? ': ' + moods[i].line : ''))}">${moods[i] && moods[i].mood != null ? moon(MOON_F[moods[i].mood], 26) : '<i></i>'}<small>${DAY3[parseKey(k).getDay()]}</small></span>`).join('')}</div>
      ${hs.length ? `<h4>Habits</h4><div class="rv-h">${hs.map(h => { const n = habitWeek(h, ws), g = h.target || 7; return `<div style="--c:${habCol(h)}"><span>${esc(h.n)}</span><i><b style="width:${Math.min(100, n / g * 100)}%"></b></i><em>${n} of ${g}</em></div>`; }).join('')}</div>` : ''}</section>
    <section><h4>Where your focus went</h4><div class="rv-b"><b>${dur(sum)}</b><span>${prev ? Math.abs(df) < 10 ? 'the same as the week before' : df > 0 ? `${dur(df)} more than the week before` : `${dur(-df)} less than the week before` : ''}${sum ? `<small>best day: ${DAYS[parseKey(top).getDay()]}, ${dur(minOn(top))}</small>` : ''}</span></div>
      <div class="rv-f">${ks.map(k => `<div class="${k === t ? 'td' : ''}" data-tip="${esc(`${fmtDate(k)}: ${dur(minOn(k))}`)}"><span>${byType(sessOn(k)).map(q => `<i style="height:${(q.v / mx * 100).toFixed(1)}%;background:${q.t.c}"></i>`).join('')}</span><small>${DAY3[parseKey(k).getDay()]}</small></div>`).join('')}</div>
      <div class="shl rv-t">${ty.map(q => `<span><i class="tdot" style="--c:${q.t.c}"></i>${esc(q.t.n)} ${dur(q.v)}</span>`).join('')}</div>
      ${left.length ? `<h4>Still open <small>${left.length}</small>${left.length > 1 ? `<button class="link" data-act="review-all" data-id="${ws}">Move all to ${relDay(to)}</button>` : ''}</h4><div class="rv-o" data-scroll="rv-o">${left.map(k => `<div><button class="chk" data-act="task-toggle" data-id="${k.id}" aria-label="Complete"></button><span>${esc(k.title)}<small>${relDay(k.due)}</small></span><button class="ic" data-act="review-mv" data-id="${k.id}" data-v="${to}">${to === t ? 'Today' : DAY3[parseKey(to).getDay()]}</button><button class="ic" data-act="review-mv" data-id="${k.id}" data-v="">Someday</button></div>`).join('')}</div>` : ''}
      <label class="fl">This week in one sentence<textarea id="rvLine" data-in="review-f" data-f="line" data-id="${ws}" rows="2" maxlength="280" placeholder="What will you remember?">${esc(r.line || '')}</textarea></label>
      <label class="fl">The one thing for next week<input id="rvNext" data-in="review-f" data-f="next" data-id="${ws}" value="${esc(r.next || '')}" maxlength="80" placeholder="A task, a goal or your own words" list="rvList" autocomplete="off"><datalist id="rvList">${[...openTasks().sort(taskCmp).slice(0, 30).map(k => k.title), ...activeGoals().map(g => g.n)].map(n => `<option value="${esc(n)}">`).join('')}</datalist></label><p class="hint">It waits above your tasks all week. New words become a task by themselves.</p>
      <div class="dr-foot"><button class="btn primary" data-act="review-close" data-id="${ws}">${r.doneAt ? 'Save' : 'Close the week'}</button></div></section>
  </div>`;
};

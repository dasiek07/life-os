'use strict';
/* ==========================================================================
   SETTINGS — tabs, look, home, focus, targets, account & sync, data, guide
   Every choice lives in the one 'settings' record, so it syncs like the rest.
   ========================================================================== */
const SECS = [['main', 'The essentials'], ['account', 'Account & sync'], ['data', 'Your data & demo'], ['guide', 'How to use']];
// everything else is one press further away
const SECM = [['tabs', 'Tabs'], ['look', 'Look'], ['sound', 'Sound & language'], ['today', 'Today'], ['focus', 'Focus'], ['log', 'Body, Journal & Vault']];
let setBack = 'today';
ACT['settings-open'] = el => {
  if (el && el.dataset && el.dataset.sec) { L.sec = el.dataset.sec; saveL(); }
  if (route === 'settings' && !(el && el.dataset && el.dataset.sec)) { go(setBack); return false; }
  if (route !== 'settings') setBack = route;
  go('settings'); return false;
};
ACT['set-sec'] = el => { L.sec = el.dataset.v; saveL(); };
ACT['set-more'] = () => { L.setMore = !L.setMore; if (!L.setMore && SECM.some(s => s[0] === L.sec)) L.sec = 'main'; saveL(); };
function setRefresh() { if (route === 'settings') render(false); }
let authBusy = false, authMsg = '';

/* ---------- controls ---------- */
const opt = (t, hint, ctl, cls = '') => `<div class="opt ${cls}"><div><b>${t}</b>${hint ? `<small>${hint}</small>` : ''}</div><div class="octl">${ctl}</div></div>`;
const pick = (f, list) => `<div class="segs">${list.map(([v, l]) => `<button class="seg ${String(SET()[f]) === String(v) ? 'on' : ''}" data-act="pref" data-f="${f}" data-v="${v}">${l}</button>`).join('')}</div>`;
const sw = (on, attrs, label) => `<button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${esc(tr(label))}" ${attrs}><i></i></button>`;
const tog = (f, label) => sw(SET()[f], `data-act="pref-t" data-f="${f}"`, label);
const chips = (f, list) => `<div class="tags">${list.map(([v, l]) => `<button class="tg ${SET()[f].includes(v) ? 'on' : ''}" data-act="pref-l" data-f="${f}" data-v="${v}">${l}</button>`).join('')}</div>`;
const numIn = (f, attrs) => `<input class="nin" type="number" ${attrs} data-ch="set-num" data-f="${f}" value="${SET()[f]}">`;
ACT.pref = el => { const v = el.dataset.v; setSet({ [el.dataset.f]: /^\d+$/.test(v) ? +v : v }); };
ACT['pref-t'] = el => { setSet({ [el.dataset.f]: SET()[el.dataset.f] ? 0 : 1 }); };
ACT['pref-l'] = el => { const f = el.dataset.f, v = el.dataset.v, a = SET()[f]; setSet({ [f]: a.includes(v) ? a.filter(x => x !== v) : [...a, v] }); };
ACT['tab-vis'] = el => { setSet({ tabs: tabList().map(([i, on]) => i === el.dataset.v ? [i, on ? 0 : 1] : [i, on]) }); };
ACT['tab-move'] = el => { const l = tabList(), i = l.findIndex(t => t[0] === el.dataset.v), j = i + (+el.dataset.d); if (j < 0 || j >= l.length) return false; [l[i], l[j]] = [l[j], l[i]]; setSet({ tabs: l }); };
DROP.tabs = (id, to) => { if (id === to) return; const l = tabList(), a = l.findIndex(t => t[0] === id), b = l.findIndex(t => t[0] === to), [x] = l.splice(a, 1); l.splice(b, 0, x); setSet({ tabs: l }); };
// everything that is about looks, as it is in the original
const LOOKK = ['theme', 'acc', 'accx', 'cards', 'rad', 'font', 'size', 'bg', 'bgp', 'bgs', 'stars', 'shoot', 'react', 'motion', 'intro', 'bfont', 'dens', 'tabst', 'head', 'trans', 'ringw', 'ringk', 'ringl', 'ringc', 'ringt', 'ftint', 'fade', 'yv'];
const LOOK0 = () => Object.fromEntries(LOOKK.map(k => [k, DEF_SET[k]])), lookNow = () => { const s = SET(); return Object.fromEntries(LOOKK.map(k => [k, s[k]])); };
const PRESETS = [['Original', {}], ['Midnight jazz', { theme: 'midnight', acc: 'sand', font: 'serif', bgs: 50, bgp: 160, stars: 35, tabst: 'glow', trans: 'fade' }], ['Deep space', { theme: 'midnight', acc: 'sky', bg: 'warp', stars: 145, tabst: 'glow' }], ['Northern lights', { acc: 'mint', bg: 'aurora', bgp: 160, cards: 'glass' }], ['Paper', { theme: 'graphite', acc: 'sand', font: 'serif', bfont: 'serif', cards: 'solid', bg: 'none', rad: 'soft', tabst: 'line' }], ['Terminal', { acc: 'mint', font: 'mono', bfont: 'mono', rad: 'sharp', cards: 'line', bg: 'web', tabst: 'line' }], ['Candle', { theme: 'warm', acc: 'gold', font: 'serif', bg: 'drift', bgs: 50, shoot: 0 }], ['Quiet', { theme: 'graphite', bg: 'still', cards: 'solid', dens: 'airy', trans: 'fade', head: 'slim', shoot: 0 }],
  ['Deep ocean', { theme: 'ocean', acc: 'ice', bgp: 160, bgs: 50 }], ['Pine forest', { theme: 'forest', acc: 'mint', bg: 'aurora' }], ['Plum night', { theme: 'plum', acc: 'lilac', bgp: 160, ringk: 'vivid', ftint: 'colour' }], ['Red wine', { theme: 'wine', acc: 'rose', font: 'serif', bgs: 50, trans: 'fade' }], ['Dusty rose', { theme: 'rose', acc: 'pink', rad: 'round', dens: 'airy' }], ['Winter sky', { theme: 'slate', acc: 'sky', bg: 'web', stars: 145 }], ['Old gold', { theme: 'gold', acc: 'gold', font: 'serif', bg: 'drift', stars: 35 }], ['Electric', { theme: 'indigo', acc: 'sky', bg: 'warp', bgp: 160, react: 8, ringk: 'vivid', ftint: 'colour', tabst: 'glow' }]];
// looks you saved yourself: { id, n, f: every choice about looks }
const lookBtn = (n, g, on, attrs) => `<button class="prs ${on ? 'on' : ''}" ${attrs} style="--a:${g.acc === 'own' ? liftHex(g.accx) : ACCS[g.acc] || '#fff'};--b:${(THEMES[g.theme] || THEMES.black)[4] || (THEMES[g.theme] || THEMES.black)[1]}"><i></i><b>${n}</b></button>`;
const sameLook = (a, b) => LOOKK.every(k => k === 'accx' && a.acc !== 'own' || String(a[k]) === String(b[k]));
FORM['look-save'] = f => {
  const n = f.querySelector('input').value.trim().slice(0, 26), l = SET().mine || []; if (!n) { toast('Give your look a name'); return false; }
  if (l.length >= 24) { toast('That is a lot of looks. Delete one first.'); return false; }
  const old = l.find(x => x.n.toLowerCase() === n.toLowerCase()); setSet({ mine: old ? l.map(x => x === old ? { ...x, f: lookNow() } : x) : [...l, { id: uid(), n, f: lookNow() }] });
  toast(DEMO ? 'Saved, but only until the demo ends' : old ? `“${mk(n)}” updated` : `“${mk(n)}” saved`);
};
ACT['look-mine'] = el => { const x = (SET().mine || []).find(m => m.id === el.dataset.id); if (!x) return false; const was = { ...SET() }; setSet({ ...LOOK0(), ...x.f }); toast(mk(x.n), () => { setSet({ ...was, mine: SET().mine }); render(false); }); };
ACT['look-over'] = el => { setSet({ mine: SET().mine.map(m => m.id === el.dataset.id ? { ...m, f: lookNow() } : m) }); toast('Your look now matches what you see'); };
ACT['look-del'] = el => { const was = SET().mine; setSet({ mine: was.filter(m => m.id !== el.dataset.id) }); toast('Look deleted', () => { setSet({ mine: was }); render(false); }); };
INPUT['look-name'] = el => later('lk' + el.dataset.id, () => { const n = el.value.trim().slice(0, 26); if (n) setSet({ mine: SET().mine.map(m => m.id === el.dataset.id ? { ...m, n } : m) }); });
// a slider that shows its effect at once
INPUT['pref-r'] = el => { const v = +el.value; el.style.setProperty('--v', v * 10 + '%'); const o = el.parentElement.querySelector('output'); if (o) o.textContent = v; if (el.dataset.f === 'react') BG.react(v); later('pr' + el.dataset.f, () => setSet({ [el.dataset.f]: v })); };
ACT['look-reset'] = () => { setSet(LOOK0()); toast('Look is back to the original'); };
ACT['look-set'] = el => { const was = { ...SET() }, p = PRESETS[+el.dataset.v]; setSet({ ...LOOK0(), ...p[1], size: was.size, motion: was.motion, intro: was.intro }); toast(p[0], () => { setSet(was); render(false); }); };
CHANGE.accx = el => { setSet({ accx: el.value, acc: 'own' }); };
INPUT['ft-name'] = el => later('ft' + el.dataset.id, () => { const v = el.value.trim().slice(0, 24); if (v) setSet({ ftypes: ftypes().map(t => t.id === el.dataset.id ? { ...t, n: v } : t) }); });
ACT['ft-del'] = el => {
  const id = el.dataset.id, t = typeOf(id), n = all('sess').filter(x => x.cat === id).length;
  if (ftypes().length < 2) { toast('Keep at least one type'); return false; }
  if (n && !confirm(`Remove “${mk(t.n)}”? Its ${n} blocks stay, without a type.`)) return false;
  setSet({ ftypes: ftypes().filter(x => x.id !== id) }); if (T.cat === id) { T.cat = ''; saveL(); }
};
ACT['ft-up'] = el => { const l = [...ftypes()], i = l.findIndex(t => t.id === el.dataset.id); if (i < 1) return false; [l[i], l[i - 1]] = [l[i - 1], l[i]]; setSet({ ftypes: l }); };
FORM['ft-add'] = f => { const v = f.querySelector('input').value.trim().slice(0, 24); if (!v) return false; if (ftypes().length >= 8) { toast('Eight types is the limit. Fewer is easier to use.'); return false; } setSet({ ftypes: [...ftypes(), { id: uid(), n: v }] }); };
CHANGE['set-lens'] = el => { const l = [...new Set(el.value.split(/[^\d]+/).map(Number).filter(n => n >= 1 && n <= 240))].slice(0, 4); if (!l.length) { toast('Write minutes, like 25, 50, 90'); return; } setSet({ lens: l }); };
CHANGE['set-tags'] = el => { const l = [...new Set(el.value.split(',').map(s => s.trim().toLowerCase().replace(/^#/, '').slice(0, 18)).filter(Boolean).map(s => PL && DEF_SET.jtags.find(t => dn(t) === s) || s))].slice(0, 18); if (l.length) setSet({ jtags: l }); };

const auSel = (f, none) => `<select class="nin" data-ch="au-sel" data-f="${f}" aria-label="Music style">${none ? `<option value="">${none}</option>` : ''}${Object.entries(STYLES).map(([k, x]) => `<option value="${k}" ${AU.P[f] === k ? 'selected' : ''}>${x.n}</option>`).join('')}</select>`;
/* ---------- sections ---------- */
const setSel = (f, list) => `<select class="nin" data-ch="pref-s" data-f="${f}">${list.map(([v, n]) => `<option value="${v}" ${SET()[f] === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
const secBtn = (s, t) => `<button class="btn" data-act="set-sec" data-v="${s}">${t}</button>`;
const demoOpt = () => opt('Demo mode', 'Nine months of sample data to look around in. Nothing you do there is saved, your own data waits.', sw(DEMO, 'data-act="demo-toggle"', 'Demo mode'));
CHANGE['look-pick'] = el => { ACT['look-set']({ dataset: { v: el.value } }); };
const SEC = {
  // the choices people really make; each one also lives in its full section under More
  main: () => { const s = SET(), at = PRESETS.findIndex(([, f]) => sameLook({ ...LOOK0(), ...f, size: s.size, motion: s.motion, intro: s.intro }, lookNow())); return `<h3>The essentials</h3><p class="hint">What most people change. Everything else is under More settings.</p>
    <div class="sth">You</div>
    ${opt('Your name', '', `<input class="nin wide" data-in="set-f" data-f="name" value="${esc(s.name)}" placeholder="Wanderer" autocomplete="off">`)}
    ${opt('Language', '', `<div class="segs"><button class="seg ${PL ? '' : 'on'}" data-act="lang" data-v="en">English</button><button class="seg ${PL ? 'on' : ''}" data-act="lang" data-v="pl">Polski</button></div>`)}
    ${opt('Timetable', 'Bring your classes in from an .ics file, for example from USOSweb', '<button class="btn" data-act="tt-open">Import timetable</button>')}
    <div class="sth">The app</div>
    ${opt('Tabs you see', 'Hidden tabs keep all their data', `<div class="tags">${tabList().filter(t => t[0] !== 'today').map(([id, on]) => `<button class="tg ${on ? 'on' : ''}" data-act="tab-vis" data-v="${id}">${TABN[id]}</button>`).join('')}</div>`)}
    ${opt('Open the app on', '', setSel('start', [['last', 'Where I left off'], ...visTabs()]))}
    ${opt('Look', 'A whole look in one choice', `<select class="nin" data-ch="look-pick">${at < 0 ? '<option selected disabled>My own</option>' : ''}${PRESETS.map(([n], i) => `<option value="${i}" ${i === at ? 'selected' : ''}>${n}</option>`).join('')}</select>${secBtn('look', 'Adjust')}`)}
    ${opt('Size', 'Large needs a big window, or it stays normal', pick('size', [[90, 'Small'], [100, 'Normal'], [110, 'Large']]))}
    ${opt('Animations', 'Calm keeps only short fades', pick('motion', [['full', 'Full'], ['calm', 'Calm'], ['off', 'Off']]))}
    ${opt('Start animation', 'Click or press a key to skip it', pick('intro', [[1, 'Full'], [3, 'Record'], [2, 'Short'], [0, 'Off']]))}
    <div class="sth">Sound</div>
    ${opt('Background music', 'Played live by the app, so it never repeats the same way.', sw(AU.P.music, 'data-act="au-t" data-f="music"', 'Background music') + secBtn('sound', 'Styles'))}
    ${opt('Sound effects', 'They play in the same key as the music', sw(AU.P.sfx, 'data-act="au-t" data-f="sfx"', 'Sound effects'))}
    <div class="sth">Focus</div>
    ${opt('Types of work', ftypes().map(t => esc(dn(t.n))).join(', '), secBtn('focus', 'Edit'))}
    ${opt('Daily goal', 'Minutes. 0 turns it off.', numIn('focusGoal', 'min="0" max="960" step="15"'))}
    <div class="sth">Look around</div>${demoOpt()}`; },
  tabs: () => `<h3>Tabs</h3><p class="hint">Show only what you use. Drag a row (or use the arrows) to change the order. Hidden tabs keep all their data.</p>
    <div class="tablist">${tabList().map(([id, on], i, l) => `<div class="tabrow ${on ? '' : 'off'}" data-drag="tabs" data-id="${id}" data-drop="tabs" data-to="${id}"><span class="grip"></span><b>${TABN[id]}</b><small>${TABD[id]}</small>
      <button class="ic" data-act="tab-move" data-v="${id}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="ic" data-act="tab-move" data-v="${id}" data-d="1" ${i < l.length - 1 ? '' : 'disabled'} aria-label="Move down">↓</button>
      ${id === 'today' ? '<span class="always">always on</span>' : sw(on, `data-act="tab-vis" data-v="${id}"`, 'Show ' + TABN[id])}</div>`).join('')}</div>
    ${opt('Open the app on', '', `<select class="nin" data-ch="pref-s" data-f="start"><option value="last" ${SET().start === 'last' ? 'selected' : ''}>Where I left off</option>${visTabs().map(([id, n]) => `<option value="${id}" ${SET().start === id ? 'selected' : ''}>${n}</option>`).join('')}</select>`)}`,
  look: () => `<h3>Look</h3><div class="sth">My looks</div>
    ${(SET().mine || []).length ? `<div class="mine">${SET().mine.map(m => { const g = { ...LOOK0(), ...m.f }, on = sameLook(g, lookNow()); return `<div class="mlk ${on ? 'on' : ''}">${lookBtn('', g, on, `data-act="look-mine" data-id="${m.id}" aria-label="${esc(m.n)}"`)}<input data-in="look-name" data-id="${m.id}" value="${esc(m.n)}" maxlength="26" autocomplete="off" aria-label="Name of this look"><div><button class="ic" data-act="look-mine" data-id="${m.id}">${on ? 'In use' : 'Use'}</button><button class="ic" data-act="look-over" data-id="${m.id}" title="Save what you see now under this name" ${on ? 'disabled' : ''}>Update</button><button class="ic" data-act="look-del" data-id="${m.id}" aria-label="Delete this look">×</button></div></div>`; }).join('')}</div>` : '<p class="hint">Change anything below until you like it, then save it here under a name.</p>'}
    <form class="adder looksave" data-form="look-save"><input placeholder="Name this look…" maxlength="26" autocomplete="off" aria-label="Name this look"><button class="btn primary">Save current look</button></form>
    <div class="sth">Ready-made looks</div>
    <div class="presets">${PRESETS.map(([n, f], i) => { const g = { ...LOOK0(), ...f }, s = SET(), on = sameLook({ ...g, size: s.size, motion: s.motion, intro: s.intro }, lookNow()); return lookBtn(n, g, on, `data-act="look-set" data-v="${i}"`); }).join('')}</div>
    <div class="sth">Colour</div>
    <div class="opt col"><div><b>Theme</b></div><div class="thms">${Object.entries(THEMES).map(([k, t]) => `<button class="thm ${SET().theme === k ? 'on' : ''}" data-act="pref" data-f="theme" data-v="${k}" style="--p:${t[1]};--q:${t[4] || { black: '#17171c', graphite: '#232327', midnight: '#121a30', warm: '#241d17' }[k]}"><i></i>${t[0]}</button>`).join('')}</div></div>
    ${opt('Highlight', 'Buttons, progress and the open tab. The last one is your own colour.', `<div class="swatches">${Object.entries(ACCS).map(([v, c]) => `<button class="swc ${SET().acc === v ? 'on' : ''}" style="--c:${c}" data-act="pref" data-f="acc" data-v="${v}" aria-label="${v}" title="${v[0].toUpperCase() + v.slice(1)}"></button>`).join('')}<label class="swc own ${SET().acc === 'own' ? 'on' : ''}" style="--c:${liftHex(SET().accx)}" title="Your own colour"><input type="color" data-ch="accx" value="${SET().accx}" aria-label="Your own colour"></label></div>`)}
    <div class="sth">Background</div>
    ${opt('Scene', '', pick('bg', [['drift', 'Nebula'], ['aurora', 'Aurora'], ['warp', 'Fly'], ['web', 'Constellations'], ['still', 'Still'], ['none', 'Plain']]))}
    ${opt('Strength', '', pick('bgp', [[60, 'Subtle'], [100, 'Normal'], [160, 'Strong']]))}
    ${opt('Speed', '', pick('bgs', [[50, 'Slow'], [100, 'Normal'], [220, 'Fast']]))}
    ${opt('Stars', '', pick('stars', [[35, 'Few'], [100, 'Normal'], [145, 'Many']]))}
    ${opt('Shooting stars', '', tog('shoot', 'Shooting stars'))}
    ${opt('Moves with the music', '0 is still. 10 jumps on every beat.', `<input class="rng" type="range" min="0" max="10" step="1" value="${SET().react}" style="--v:${SET().react * 10}%" data-in="pref-r" data-f="react" aria-label="Moves with the music"><output class="rout">${SET().react}</output>`)}
    <div class="sth">Shapes and letters</div>
    ${opt('Cards', '', pick('cards', [['glass', 'Glass'], ['solid', 'Solid'], ['line', 'Outline']]))}
    ${opt('Corners', '', pick('rad', [['round', 'Round'], ['soft', 'Soft'], ['sharp', 'Sharp']]))}
    ${opt('Spacing', 'Space inside and between the cards', pick('dens', [['tight', 'Tight'], ['normal', 'Normal'], ['airy', 'Airy']]))}
    ${opt('Heading font', '', pick('font', [['grotesk', 'Grotesk'], ['inter', 'Inter'], ['serif', 'Serif'], ['mono', 'Mono']]))}
    ${opt('Text font', '', pick('bfont', [['inter', 'Inter'], ['system', 'Windows'], ['serif', 'Serif'], ['mono', 'Mono']]))}
    ${opt('Size', 'Large needs a big window, or it stays normal', pick('size', [[90, 'Small'], [100, 'Normal'], [110, 'Large']]))}
    <div class="sth">Top of the page</div>
    ${opt('Header', 'Slim is one line without the boxes, so the pages get more room', pick('head', [['full', 'Full'], ['slim', 'Slim'], ['off', 'Hidden']]))}
    ${opt('Tabs', '', pick('tabst', [['pill', 'Pill'], ['line', 'Underline'], ['glow', 'Glow']]))}
    <div class="sth">Movement</div>
    ${opt('Animations', 'Calm keeps only short fades', pick('motion', [['full', 'Full'], ['calm', 'Calm'], ['off', 'Off']]))}
    ${opt('Changing tabs', '', pick('trans', [['rise', 'Rise'], ['slide', 'Slide'], ['zoom', 'Zoom'], ['fade', 'Fade'], ['none', 'Instant']]))}
    ${opt('Start animation', 'Click or press a key to skip it', `<button class="pill" data-act="intro-play">Play</button>${pick('intro', [[1, 'Full'], [3, 'Record'], [2, 'Short'], [0, 'Off']])}`)}
    <div class="sth">Tablet</div>
    ${opt('Week as a half circle', 'The week circle in the Calendar, with every day beside it. The phone keeps its own layout', pick('cwh', [['auto', 'On tablets'], ['on', 'Also on the computer'], ['off', 'Never']]))}
    ${opt('Hide the system strip on top', 'Android only, from your first tap in the app', pick('fs', [['tab', 'On tablets'], ['on', 'Also on the phone'], ['off', 'Never']]))}
    <button class="link" data-act="look-reset">Back to the original look</button>`,
  sound: () => { const s = k => sw(AU.P[k], `data-act="au-t" data-f="${k}"`, k), r = (k, l) => `<input class="rng" type="range" min="0" max="100" value="${AU.P[k]}" style="--v:${AU.P[k]}%" data-in="au" data-f="${k}" aria-label="${l}">`; return `<h3>Sound &amp; language</h3>
    ${opt('Language', '', `<div class="segs"><button class="seg ${PL ? '' : 'on'}" data-act="lang" data-v="en">English</button><button class="seg ${PL ? 'on' : ''}" data-act="lang" data-v="pl">Polski</button></div>`)}
    <div class="sth">Music</div>
    ${opt('Background music', 'Played live by the app, so it never repeats the same way.', s('music'))}
    <div class="msts">${Object.entries(STYLES).map(([k, x]) => `<button class="mst ${AU.now === k ? 'now' : ''} ${AU.P.style === k && !AU.P.auto ? 'on' : ''}" data-act="au-style" data-v="${k}"><i><u></u><u></u><u></u></i><span><b>${x.n}</b><small>${x.d}</small></span></button>`).join('')}</div>
    ${opt('Choose by the time of day', 'A different style for the morning, afternoon, evening and night', s('auto'))}
    ${AU.P.auto ? `<div class="mday">${PARTS.map(([k, n, a, b]) => `<label><span>${n} <small>${pad(a)}–${pad(b % 24)}</small></span>${auSel(k)}</label>`).join('')}</div>` : ''}
    ${opt('In the full screen focus mode', 'The music can change by itself while you work', auSel('focus', 'Same as always'))}
    ${opt('Music volume', '', r('vol', 'Music volume'))}
    ${opt('Solos', 'Saxophone, trumpet, vibraphone or flute, depending on the style', s('sax'))}${opt('Vinyl crackle', '', s('vinyl'))}${opt('Rain', '', s('rain'))}
    <div class="sth">Sound effects</div>
    ${opt('Sound effects', 'They play in the same key as the music', s('sfx'))}
    ${[['kit', 'Clicks and moves'], ['kitd', 'Finishing and saving']].map(([f, n]) => `<div class="opt col"><div><b>${n}</b></div><div class="kits">${Object.entries(KITS).map(([k, x]) => `<button class="kit ${AU.P[f] === k ? 'on' : ''}" data-act="au-kit" data-f="${f}" data-v="${k}"><b>${x.n}</b><small>${x.d}</small></button>`).join('')}</div></div>`).join('')}
    ${opt('Effects volume', '', r('svol', 'Effects volume'))}
    ${opt('Sound when a timer ends', '', tog('sound', 'Sound'))}`; },
  today: () => `<h3>Today</h3><p class="hint">Your day always stays in the middle.</p>${opt('Timetable', 'Bring your classes in from an .ics file, for example from USOSweb', '<button class="btn" data-act="tt-open">Import timetable</button>')}<div class="sth">The ring</div>
    ${opt('Names of your blocks', '', pick('ringl', [['around', 'Around the ring'], ['list', 'List beside it'], ['off', 'Only when I point']]))}
    ${opt('Thickness', '', pick('ringw', [['slim', 'Slim'], ['normal', 'Normal'], ['bold', 'Bold']]))}
    ${opt('Dim what is already over', 'Finished blocks of today get paler', tog('fade', 'Dim what is already over'))}
    ${opt('Colours of your blocks', 'Open a block to give it a colour of your own', pick('ringk', [['soft', 'Soft'], ['vivid', 'Vivid'], ['mono', 'White']]))}
    ${opt('In the middle', '', pick('ringc', [['clock', 'Clock'], ['left', 'Time left today'], ['focus', 'Focus today']]))}
    ${opt('At the top of the ring', '', pick('ringt', [['mid', 'Midnight'], ['noon', 'Noon']]))}
    <div class="sth">Around it</div>
    ${opt('Mood and energy under the ring', '', tog('hcheck', 'Mood and energy'))}
    ${opt('Numbers under the ring', 'Four or five look best', chips('hstats', Object.entries(HSTN)))}
    ${opt('Cards at the sides', '', chips('home', [['tasks', 'Tasks'], ['dl', 'Deadlines'], ['focus', 'Focus']]))}
    ${opt('Boxes in the top right', 'Click one in the header to jump to it. The Today page leaves out what it already shows.', chips('tiles', [['tasks', 'Tasks today'], ['focus', 'Focus today'], ['next', 'Next up'], ['due', 'Due soon'], ['habits', 'Habits'], ['water', 'Water'], ['money', 'Balance'], ['streak', 'Journal streak']]))}
    ${opt('Your name', 'You can also click it in the header', `<input class="nin wide" data-in="set-f" data-f="name" value="${esc(SET().name)}" placeholder="Wanderer" autocomplete="off">`)}`,
  focus: () => `<h3>Focus</h3><div class="opt col"><div><b>Types of work</b><small>Tap a dot to change its colour. Rename freely, old blocks follow.</small></div>
    <div class="ftl">${ftypes().map((t, i) => `<div class="ftr"><button class="tdot big" style="--c:${tcol(t, i)}" data-act="ft-pal" data-id="${t.id}" title="Change the colour" aria-label="Change the colour"></button><input data-in="ft-name" data-id="${t.id}" value="${esc(dn(t.n))}" autocomplete="off" aria-label="Type name"><button class="ic" data-act="ft-up" data-id="${t.id}" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button class="ic" data-act="ft-del" data-id="${t.id}" aria-label="Remove">×</button></div>${ftOpen === t.id ? `<div class="ftc">${ftSwatches(t, i)}</div>` : ''}`).join('')}
    <form class="adder" data-form="ft-add"><input placeholder="New type…" autocomplete="off" aria-label="New type"><button class="plus" aria-label="Add type">+</button></form></div></div>
    ${opt('Type colours', '', pick('ftint', [['quiet', 'Soft'], ['colour', 'Vivid']]))}
    ${opt('Daily goal', 'Minutes. 0 turns it off.', numIn('focusGoal', 'min="0" max="960" step="15"'))}
    ${opt('Timer lengths', 'Up to four, in minutes', `<input class="nin wide" data-ch="set-lens" value="${SET().lens.join(', ')}" autocomplete="off">`)}
    ${opt('Break length', 'Minutes', numIn('breakMin', 'min="1" max="60"'))}
    ${opt('Start the break by itself', 'After a finished timer', tog('autoBreak', 'Automatic break'))}`,
  log: () => `<h3>Body, Journal &amp; Vault</h3>
    ${opt('Body cards', '', chips('insts', [['water', 'Water'], ['sleep', 'Sleep'], ['steps', 'Steps'], ['weight', 'Weight'], ['energy', 'Energy']]))}
    ${opt('Water goal', 'ml a day', numIn('waterGoal', 'min="250" step="250"'))}${opt('Sleep goal', 'Hours', numIn('sleepGoal', 'min="4" max="12" step="0.5"'))}${opt('Steps goal', 'A day', numIn('stepsGoal', 'min="1000" step="500"'))}
    ${opt('Year in moods', '', pick('yv', [['hills', 'Hills'], ['months', 'Hills by month'], ['wheel', 'Ring of light'], ['grid', 'Grid']]))}
    ${opt('Shown in the Vault', 'What you turn off stays saved, the Vault only leaves it out', chips('vshow', VSHOW()))}
    ${opt('Colours of the Galaxy', '', pick('vcol', [['mood', 'Mood'], ['type', 'Type of work'], ['white', 'White']]))}
    ${opt('Question of the day', 'Shown above your journal line', tog('prompts', 'Question of the day'))}
    <div class="opt col"><div><b>Journal tags</b><small>Separate them with commas</small></div><textarea class="nin area" rows="2" data-ch="set-tags" aria-label="Journal tags">${esc(SET().jtags.map(dn).join(', '))}</textarea></div>
    ${opt('Currency', 'For the Money tab', `<input class="nin" data-in="set-f" data-f="currency" value="${esc(SET().currency)}" maxlength="4" autocomplete="off">`)}`,
  account: () => {
    const u = Sync.user;
    return `<h3>Account &amp; sync</h3>` + (DEMO ? `<p class="hint">Demo mode is on, so nothing here is saved or synced. Your own data is untouched.</p><div class="dr-foot left"><button class="btn primary" data-act="demo-toggle">Turn demo off</button></div>`
      : !CFG.supabaseUrl ? `<p class="hint">Sync is not configured in config.js.</p>` : !Sync.client ? `<p class="hint">Connecting to the sync server… (you may be offline)</p>`
      : u ? `<div class="acct"><b>${esc(u.email)}</b><small>${{ synced: 'Everything is synced', syncing: 'Syncing…', pending: 'Saving…', offline: 'Offline, will sync when you are back online', error: 'Sync problem: ' + esc(Sync.err) }[Sync.status] || ''}</small></div><div class="dr-foot left"><button class="btn" data-act="sync-now">Sync now</button><button class="btn ghost" data-act="sign-out">Sign out</button></div>`
      : `<p class="hint">Sign in with the account you use for Listo. Your data and settings then follow you between this computer and your phone.</p>
        <form class="authf" data-form="sign-in"><input id="aEmail" type="email" placeholder="Email" autocomplete="email" required><input id="aPass" type="password" placeholder="Password" autocomplete="current-password" required minlength="6">
        <div class="frow"><button class="btn primary" ${authBusy ? 'disabled' : ''}>Sign in</button><button type="button" class="btn ghost" data-act="sign-up" ${authBusy ? 'disabled' : ''}>Create account</button></div></form>${authMsg ? `<p class="hint warn">${esc(authMsg)}</p>` : ''}`);
  },
  data: () => `<h3>Your data</h3>${DEMO ? '<p class="hint">Demo mode is on. Your own data is safe and comes back when you turn it off.</p>' : opt('Export', 'One file with everything in it', '<button class="btn" data-act="export">Export</button>') + opt('Import', 'Merges a file with what you have', '<label class="btn">Choose file…<input type="file" accept="application/json,.json" data-ch="import" hidden></label>')}
    ${bkSec()}<div class="sth">More</div>${demoOpt()}
    ${DEMO ? '' : opt('Erase this device', 'The backups on it go too. Export first if you are not sure', '<button class="btn danger" data-act="reset-local">Erase…</button>')}
    ${opt('Version', esc(document.querySelector('meta[name=lo-version]').content), '')}`,
  guide: () => `<h3>How to use Life OS</h3>${opt('Guided tour', 'Two minutes, right in the app', '<button class="btn primary" data-act="tour">Start the tour</button>')}
    <div class="guide">${GUIDE.map(([t, l]) => `<div><h4>${t}</h4><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`,
};
CHANGE['pref-s'] = el => { setSet({ [el.dataset.f]: el.value }); };
VIEWS.settings = {
  html() {
    const s = SEC[L.sec] ? L.sec : 'main', deep = SECM.some(x => x[0] === s), nv = ([v, l]) => `<button class="nv ${s === v ? 'on' : ''}" data-act="set-sec" data-v="${v}"><span>${l}</span></button>`;
    return `<div class="set-page"><aside class="card tnav"><div class="ch"><h2>Settings</h2></div>${SECS.map(nv).join('')}<button class="nv more" data-act="set-more" aria-expanded="${!!(L.setMore || deep)}"><span>More settings</span><i>${L.setMore || deep ? '−' : '+'}</i></button>${L.setMore || deep ? SECM.map(nv).join('') : ''}<button class="nv back" data-act="settings-open"><span>← Back to the app</span></button></aside>
      <section class="card set-main"><div class="list s-${s}" data-scroll="set-${s}">${SEC[s]()}</div></section></div>`;
  }
};
INPUT['set-f'] = el => { later('set' + el.dataset.f, () => setSet({ [el.dataset.f]: el.value.trim().slice(0, 40) })); };
CHANGE['set-num'] = el => { const v = parseFloat(el.value); if (!(v >= 0) || (v === 0 && el.dataset.f !== 'focusGoal')) return false; setSet({ [el.dataset.f]: el.max ? Math.min(+el.max, v) : v }); };
FORM['sign-in'] = f => {
  const e = $('#aEmail', f).value.trim(), p = $('#aPass', f).value;
  authBusy = true; authMsg = ''; setRefresh();
  Sync.signIn(e, p).then(() => { authMsg = ''; toast('Signed in — syncing'); })
    .catch(err => { authMsg = /invalid/i.test(err.message) ? 'Wrong email or password.' : /confirm/i.test(err.message) ? 'Confirm your email first (check your inbox).' : err.message; })
    .finally(() => { authBusy = false; setRefresh(); });
  return false;
};
ACT['sign-up'] = () => {
  const e = $('#aEmail').value.trim(), p = $('#aPass').value;
  if (!e || p.length < 6) { authMsg = 'Enter an email and a password of at least 6 characters.'; return; }
  authBusy = true; authMsg = ''; setRefresh();
  Sync.signUp(e, p).then(d => { authMsg = d && d.session ? '' : 'Account created — confirm it from the email, then sign in.'; })
    .catch(err => { authMsg = err.message; })
    .finally(() => { authBusy = false; setRefresh(); });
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
  WIPE = true; localStorage.removeItem(KEY); localStorage.removeItem(LKEY); if (Bk.db) Bk.db.close(); try { indexedDB.deleteDatabase('lifeos-backup'); } catch (e) {} setTimeout(() => location.reload(), 150); return false;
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
    Bk.save('before'); S = mergeStates(S, incoming); persist(); touched(); render(false); toast(`Imported ${n} items`);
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

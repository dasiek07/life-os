'use strict';
/* ==========================================================================
   SOUND — plays the band (music.js) and the sounds of the app, and tells the
   page when a beat is heard. Choices stay on this device (lifeos.audio).
   ========================================================================== */
const PARTS = [['morning', 'Morning', 5, 12], ['day', 'Afternoon', 12, 18], ['evening', 'Evening', 18, 22], ['late', 'Night', 22, 29]];
const KITS = {
  keys: { n: 'Soft keys', d: 'the electric piano of the band' }, wood: { n: 'Wood', d: 'marimba and little knocks' }, glass: { n: 'Glass', d: 'clear bells' },
  drops: { n: 'Drops', d: 'water in a quiet room' }, synth: { n: 'Synth', d: 'round and electronic' }, type: { n: 'Typewriter', d: 'dry clicks, hardly any notes' },
};
const AU = (() => {
  const DEF = { music: 1, vol: 45, sfx: 1, svol: 50, sax: 1, vinyl: 1, rain: 0, style: 'night', auto: 0, morning: 'bossa', day: 'lofi', evening: 'swing', late: 'night', focus: '', kit: 'keys', kitd: 'keys' };
  const P = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('lifeos.audio') || '{}') }; } catch (e) { return { ...DEF }; } })();
  const save = () => { try { localStorage.setItem('lifeos.audio', JSON.stringify(P)); } catch (e) {} };
  const R0 = Math.random, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // which style should be on right now: the focus mode first, then the time of day, then your choice
  let zen = false;
  function pick() {
    if (zen && STYLES[P.focus]) return P.focus;
    if (P.auto) { const n = new Date().getHours(), h = n < 5 ? n + 24 : n, p = PARTS.find(x => h >= x[2] && h < x[3]); if (p && STYLES[P[p[0]]]) return P[p[0]]; }
    return STYLES[P.style] ? P.style : 'night';
  }

  /* ---------- live ---------- */
  let cx = null, B = null, bus = null, fx = null, fxRoom = null, an = null, data = null, next = 0, timer = 0, on = false, offT = 0, step = 3, lastFx = 0, idleT = 0;
  const hits = [], vol = v => Math.pow(v / 100, 1.6);
  function boot() {
    if (cx) return true; const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    try { cx = new A({ latencyHint: 'interactive' }); } catch (e) { return false; }
    const lim = cx.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .15; lim.connect(cx.destination);
    bus = cx.createGain(); bus.gain.value = 0; bus.connect(lim); an = cx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .82; data = new Uint8Array(an.frequencyBinCount); bus.connect(an);
    fx = cx.createGain(); fx.gain.value = vol(P.svol) * 1.5; fx.connect(lim);
    fxRoom = cx.createConvolver(); const n = cx.sampleRate * 1.6, b = cx.createBuffer(2, n, cx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += (R0() * 2 - 1 - lp) * .35; d[i] = lp * Math.pow(1 - i / n, 3.4); } } fxRoom.buffer = b; const w = cx.createGain(); w.gain.value = .5; fxRoom.connect(w); w.connect(fx);
    cx.onstatechange = paint; return true;
  }
  function tick() {
    if (!on || !cx || cx.state !== 'running') return;
    const want = pick(); if (want !== B.id) { B.load(want, cx.currentTime); next = cx.currentTime + .75; paint(); }
    if (next < cx.currentTime) next = cx.currentTime + .12; const ahead = document.hidden ? 5 : 1.1; while (next < cx.currentTime + ahead) next += B.bar(next);
  }
  function start(soft) {
    if (on || !boot()) return; clearTimeout(offT); on = true; cx.resume().catch(() => {}); if (!B) B = makeBand(cx, bus, Object.assign(Object.create(P), { play: pick(), hits })); next = Math.max(next, cx.currentTime + .15);
    bus.gain.cancelScheduledValues(cx.currentTime); bus.gain.setTargetAtTime(vol(P.vol) * 1.9, cx.currentTime, soft ? 1.4 : .7); timer = setInterval(tick, 180); tick(); paint();
  }
  function stop() { if (!on) return; on = false; clearInterval(timer); bus.gain.cancelScheduledValues(cx.currentTime); bus.gain.setTargetAtTime(0, cx.currentTime, .28); offT = setTimeout(rest, 2600); paint(); }
  const rest = () => { if (cx && !on && cx.state === 'running') cx.suspend(); };
  function set(k, v) {
    P[k] = v; save(); if (cx) { if (k === 'vol' && on) bus.gain.setTargetAtTime(vol(v) * 1.9, cx.currentTime, .06); if (k === 'svol') fx.gain.setTargetAtTime(vol(v) * 1.5, cx.currentTime, .03); if (B) B.beds(); }
    if (k === 'music') v ? start() : stop(); else tick(); paint();
  }
  // how loud the band is right now, 0 to 1: the page breathes with it
  let lv = 0; function level() { if (!on || !an || cx.state !== 'running') { lv *= .94; return lv; } an.getByteFrequencyData(data); let s = 0; for (let i = 1; i < 14; i++) s += data[i]; lv += (Math.min(1, s / 13 / 190) - lv) * .16; return lv; }
  const bands = () => on && cx && cx.state === 'running' ? [data[2], data[5], data[11], data[22]].map(x => x / 255) : [0, 0, 0, 0];
  // every beat that has been heard since the last time this was asked: [how long ago, how strong]
  function reader() {
    let from = 0; return () => {
      if (!on || !cx || cx.state !== 'running') return []; const now = cx.currentTime - (cx.outputLatency || 0), a = Math.max(from, now - .4); from = now;
      return hits.filter(x => x[0] > a && x[0] <= now).map(x => [now - x[0], x[1]]);
    };
  }
  const beats = reader(); let pl = 0, plT = 0;
  function pulse() { const n = performance.now(), dt = Math.min(200, n - plT); plT = n; pl *= Math.exp(-dt / 210); beats().forEach(([ago, v]) => { pl = Math.max(pl, v * Math.exp(-ago * 4.8)); }); return pl; }

  /* ---------- sounds of the app: soft notes from the same scale ---------- */
  const SCALE = [48, 51, 53, 55, 58, 60, 63, 65, 67, 70, 72, 75, 77, 79, 82, 84];
  const osc = (f, type, t, len) => { const a = cx.createOscillator(); a.type = type; a.frequency.value = f; a.start(t); a.stop(t + len + .03); return a; };
  const env = (t, v, len, wet = 1) => { const g = cx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0003, t + len); g.connect(fx); if (wet) g.connect(fxRoom); return g; };
  let nb = null; function noise(t, type, f0, f1, v, len, q = .9, att = .3) { if (!nb) { nb = cx.createBuffer(1, cx.sampleRate, cx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R0() * 2 - 1; } const s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); s.buffer = nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * att); g.gain.exponentialRampToValueAtTime(.0002, t + len); s.connect(f); f.connect(g); g.connect(fx); s.start(t, R0() * .4); s.stop(t + len + .02); s.onended = () => g.disconnect(); }
  // each set has its own note and its own breath; what is played stays the same
  const VOICE = {
    keys: { p(t, m, v, len) { const f = hz(m), a = osc(f, 'sine', t, len), b = osc(f * 2, 'sine', t, len), md = cx.createGain(), g = env(t, .16 * v, len); md.gain.setValueAtTime(f * .9 * v, t); md.gain.exponentialRampToValueAtTime(f * .02, t + .22); b.connect(md); md.connect(a.frequency); a.connect(g); a.onended = () => g.disconnect(); }, a: (t, a, b, v, len) => noise(t, 'bandpass', a, b, v, len) },
    wood: { p(t, m, v, len) { const f = hz(m), l = Math.min(len, .1 + 46 / f), g = env(t, .24 * v, l), h = env(t, .07 * v, l * .3, 0), a = osc(f, 'sine', t, l), b = osc(f * 3.93, 'sine', t, l); a.connect(g); b.connect(h); noise(t, 'bandpass', 1100, 700, .1 * v, .018, 2, .1); a.onended = () => { g.disconnect(); h.disconnect(); }; }, a: (t, a, b, v, len) => noise(t, 'bandpass', 620, 440, v * 1.7, Math.min(len, .03), 3, .08) },
    glass: { p(t, m, v, len) { const f = hz(m + 12), l = len * 1.7 + .25; [[1, .085], [2.76, .034], [5.4, .012]].forEach(([k, x], i) => { const ln = l / (1 + i * 1.3), g = env(t, x * v, ln), a = osc(f * k, 'sine', t, ln); a.connect(g); a.onended = () => g.disconnect(); }); }, a: (t, a, b, v, len) => noise(t, 'highpass', 6200, 7600, v * .3, len, .5) },
    drops: { p(t, m, v, len) { const f = hz(m), l = Math.min(.34, len * .5 + .06), g = env(t, .2 * v, l), a = osc(f, 'sine', t, l); a.frequency.setValueAtTime(f * .72, t); a.frequency.exponentialRampToValueAtTime(f * 1.42, t + Math.min(.075, l * .6)); a.connect(g); a.onended = () => g.disconnect(); }, a: (t, a, b, v, len) => noise(t, 'bandpass', a * .5, b * .5, v * .5, len, .6) },
    synth: { p(t, m, v, len) { const f = hz(m), g = env(t, .075 * v, len), lp = cx.createBiquadFilter(), a = osc(f, 'sawtooth', t, len), b = osc(f * 1.004, 'square', t, len); lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + Math.min(.3, len)); a.connect(lp); b.connect(lp); lp.connect(g); a.onended = () => g.disconnect(); }, a: (t, a, b, v, len) => noise(t, 'bandpass', a * 1.4, b * 1.4, v * .7, len, 5) },
    type: { p(t, m, v) { noise(t, 'bandpass', 2600 + m * 14, 1500, .3 * v, .022, 1.6, .05); noise(t + .012, 'lowpass', 420, 190, .36 * v, .045, 1, .08); if (m >= 74) { const g = env(t, .05 * v, .5), a = osc(hz(m + 12), 'sine', t, .5); a.connect(g); a.onended = () => g.disconnect(); } }, a: (t, a, b, v) => noise(t, 'highpass', 3000, 2400, v * .7, .018, .7, .05) },
  };
  let K = VOICE.keys; const pluck = (t, m, v, len = .5) => K.p(t, m, v, len), air = (t, a, b, v, len) => K.a(t, a, b, v, len);
  const arp = (l, v, gap, len) => t => l.forEach((m, i) => pluck(t + i * gap, m, v, len));
  const FX = {
    tap: t => { air(t, 2600, 1500, .05, .035); pluck(t, 72, .16, .12); },
    tab: (t, d) => { step = clamp(step + (d < 0 ? -1 : 1), 3, 9); if (d < 0 ? step <= 3 : step >= 9) step = 6; pluck(t, SCALE[step], .42, .5); pluck(t + .055, SCALE[step + (d < 0 ? -2 : 2)], .34, .6); air(t, d < 0 ? 1800 : 900, d < 0 ? 900 : 1800, .035, .16); },
    step: (t, d) => { step = clamp(step + (d < 0 ? -1 : 1), 2, 12); if (step === 2) step = 9; else if (step === 12) step = 5; pluck(t, SCALE[step], .26, .24); },
    tick: t => { air(t, 3000, 2000, .045, .025); },
    open: t => { air(t, 500, 1500, .04, .2); pluck(t + .02, 63, .28, .5); pluck(t + .08, 70, .22, .6); },
    close: t => { air(t, 1400, 500, .035, .17); pluck(t, 63, .2, .3); },
    add: t => { pluck(t, 67, .42, .6); pluck(t + .07, 74, .36, .8); },
    done: arp([63, 67, 70, 74, 79], .4, .062, 1.1), undo: arp([70, 67], .28, .07, .4), del: arp([60, 55], .36, .085, .5),
    on: arp([65, 72], .32, .06, .45), off: arp([72, 65], .26, .06, .4), no: arp([51, 50], .5, .09, .3),
    grab: t => { air(t, 1300, 2300, .05, .06); pluck(t, 60, .22, .2); }, drop: t => { pluck(t, 55, .42, .35); pluck(t + .03, 67, .3, .6); },
    start: arp([55, 62, 67], .42, .08, .9), pause: arp([67, 62], .34, .08, .6), end: arp([60, 63, 67, 70, 74, 79, 82], .5, .11, 2),
    mood: (t, i) => { pluck(t, [51, 55, 60, 67, 72][i], .42, .9); pluck(t + .05, [58, 62, 67, 74, 79][i], .34, 1.1); },
    intro: t => { air(t, 900, 2600, .07, .5); }, land: arp([36, 48, 55, 58, 62, 67, 74], .42, .05, 2.6),
  };
  const BIG = new Set(['done', 'end', 'start', 'pause', 'mood', 'add', 'undo']);
  function play(name, a, force) {
    if (!P.sfx && !force || !FX[name]) return; const m = performance.now(); if (m - lastFx < 28 && name !== 'end' && name !== 'done') return; if (!boot()) return;
    lastFx = m; clearTimeout(idleT); const go = () => { K = VOICE[BIG.has(name) ? P.kitd : P.kit] || VOICE.keys; FX[name](cx.currentTime + .004, a); if (!on) idleT = setTimeout(rest, 5000); };
    if (cx.state === 'running') go(); else if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; else cx.resume().then(go, () => {});
  }
  const listeners = []; function paint() { listeners.forEach(f => f()); }
  // a browser may allow sound only after the first click or key; the Windows app allows it at once
  function wake() { if (P.music && !on) start(); else if (cx && on && cx.state !== 'running') cx.resume().then(tick, () => {}); }
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  // for checking the mix without playing it out loud
  async function sample(sec = 40, o = {}) { const c = new OfflineAudioContext(2, 44100 * sec, 44100), d = c.createGain(); d.gain.value = 1; d.connect(c.destination); const b = makeBand(c, d, { sax: 1, vinyl: 1, rain: 0, ...o }); let t = .1; while (t < sec) t += b.bar(t); return c.startRendering(); }
  return { P, set, start, stop, play, level, bands, pulse, reader, sample, pick, get now() { return B && on ? B.id : pick(); }, zen(v) { zen = v; tick(); paint(); }, get on() { return on && !!cx && cx.state === 'running'; }, get want() { return on; }, onChange: f => listeners.push(f) };
})();

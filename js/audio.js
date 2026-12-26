'use strict';
/* ==========================================================================
   SOUND — a small night-jazz band and the sounds of the app, both in C minor.
   Nothing is a recording: every note is made here, bar by bar, so the music
   never repeats the same way. Choices stay on this device (lifeos.audio).
   ========================================================================== */
const AU = (() => {
  const DEF = { music: 1, vol: 45, sfx: 1, svol: 50, sax: 1, vinyl: 1, rain: 0 };
  const P = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('lifeos.audio') || '{}') }; } catch (e) { return { ...DEF }; } })();
  const save = () => { try { localStorage.setItem('lifeos.audio', JSON.stringify(P)); } catch (e) {} };
  const R0 = Math.random, rr = (a, b) => a + R0() * (b - a), one = a => a[Math.floor(R0() * a.length)], hz = m => 440 * Math.pow(2, (m - 69) / 12), BPM = 68, BT = 60 / BPM, SW = .64;
  // position in beats -> seconds, with a lazy swing on the off-beats
  const sw = b => { const i = Math.floor(b), f = b - i; return (i + (f <= .5 ? f / .5 * SW : SW + (f - .5) / .5 * (1 - SW))) * BT; };

  /* ---------- the tune: bass root, left hand, notes that sound good over it ---------- */
  const NAT = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
  const CH = { cm: [36, [51, 55, 58, 62], NAT], cm6: [36, [51, 57, 62, 67], [0, 2, 3, 5, 7, 9, 10]], fm: [41, [51, 55, 56, 60], NAT], dh: [38, [48, 53, 56, 62], NAT], g7: [43, [53, 56, 59, 63], HAR], ab: [44, [51, 55, 58, 60], NAT], eb: [39, [50, 55, 58, 65], NAT], bb: [46, [56, 60, 63, 67], NAT], db: [37, [53, 56, 60, 63], [0, 1, 3, 5, 7, 8, 10]], c7: [36, [52, 58, 61, 67], [0, 1, 4, 5, 7, 8, 10]] };
  const FORM_A = ['cm', 'cm', 'fm', 'fm', 'dh', 'g7', 'cm', 'db g7'], FORM_B = ['ab', 'fm', 'dh', 'g7', 'eb', 'ab', 'dh g7', 'cm6'], FORM_C = ['fm', 'bb', 'eb', 'ab', 'dh', 'g7', 'cm', 'c7'];
  const TUNE = [...FORM_A, ...FORM_B, ...FORM_C, ...FORM_A];

  /* ---------- instruments ---------- */
  function band(c, out, o = {}) {
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const flt = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    const noise = (() => { const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R0() * 2 - 1; return b; })();
    // warm tape: no harsh top, everything glued together
    const tape = flt('lowpass', 7200, .4, out), glue = c.createDynamicsCompressor(); glue.threshold.value = -20; glue.ratio.value = 2.6; glue.attack.value = .02; glue.release.value = .3; glue.connect(tape);
    const room = c.createConvolver(); { const n = c.sampleRate * 1.9, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const q = i / n; lp += (R0() * 2 - 1 - lp) * (.55 - .42 * q); d[i] = lp * Math.pow(1 - q, 2.6) * (i < 900 ? i / 900 : 1); } } room.buffer = b; }
    room.connect(g(.85, glue));
    const wow = c.createOscillator(), wowG = g(4); wow.frequency.value = .37; wow.connect(wowG); wow.start();
    const pan = (p, to) => { const n = c.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
    const keys = g(1, pan(-.16, glue)), keysR = g(.34, room); keys.connect(keysR); const trem = c.createOscillator(), tg = g(.09); trem.frequency.value = 4.3; trem.connect(tg); tg.connect(keys.gain); trem.start();
    const low = g(1, glue), dr = g(1, pan(.12, glue)); dr.connect(g(.16, room)); const horn = g(1, pan(.2, glue)); horn.connect(g(.62, room));
    const src = (t, len, to, from = rr(0, 2)) => { const n = c.createBufferSource(); n.buffer = noise; n.loop = true; n.connect(to); n.start(t, from); n.stop(t + len); return n; };

    // electric piano: a soft tine, two sines that bend each other
    function key(t, m, v, len, to = keys) {
      const f = hz(m), a = c.createOscillator(), b = c.createOscillator(), h = c.createOscillator(), mod = g(0), amp = g(0, to), ting = g(0, amp);
      a.frequency.value = f; b.frequency.value = f; h.frequency.value = f * 7.02; wowG.connect(a.detune);
      mod.gain.setValueAtTime(f * (1.1 * v + .25), t); mod.gain.exponentialRampToValueAtTime(f * .06, t + 1.3); b.connect(mod); mod.connect(a.frequency);
      ting.gain.setValueAtTime(.09 * v, t); ting.gain.exponentialRampToValueAtTime(.0004, t + .22); h.connect(ting);
      const pk = v * .15 * (m > 72 ? .7 : 1); amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(pk, t + .007); amp.gain.exponentialRampToValueAtTime(pk * .32, t + Math.min(len, 1.4)); amp.gain.setTargetAtTime(0, t + len, .16);
      a.connect(amp); [a, b, h].forEach(x => { x.start(t); x.stop(t + len + 1); }); a.onended = () => { try { wowG.disconnect(a.detune); } catch (e) {} amp.disconnect(); };
    }
    function bass(t, m, v, len) {
      const f = hz(m), a = c.createOscillator(), b = c.createOscillator(), amp = g(0, low), lp = flt('lowpass', 900, .8, amp);
      a.type = 'triangle'; a.frequency.setValueAtTime(f * 1.012, t); a.frequency.exponentialRampToValueAtTime(f, t + .05); b.frequency.value = f; const s = g(.75, lp); b.connect(s); a.connect(lp);
      lp.frequency.setValueAtTime(1100, t); lp.frequency.exponentialRampToValueAtTime(300, t + .3);
      amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(.27 * v, t + .012); amp.gain.exponentialRampToValueAtTime(.1 * v, t + Math.max(.2, len * .8)); amp.gain.setTargetAtTime(0, t + len, .05);
      [a, b].forEach(x => { x.start(t); x.stop(t + len + .4); }); a.onended = () => amp.disconnect();
      const n = g(0, low), nf = flt('bandpass', 700, 1.5, n); n.gain.setValueAtTime(.05 * v, t); n.gain.exponentialRampToValueAtTime(.0003, t + .05); src(t, .06, nf);
    }
    const hit = (t, type, f, q, v, dec, att = .002, to = dr) => { const n = g(0, to), x = flt(type, f, q, n); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + att); n.gain.exponentialRampToValueAtTime(.0002, t + att + dec); const s = src(t, att + dec + .02, x); s.onended = () => n.disconnect(); };
    const brush = (t, v) => { hit(t, 'bandpass', 2300, .6, .085 * v, .16, .012); hit(t + .01, 'highpass', 5200, .4, .022 * v, .1, .02); };
    const swirl = (t, len, v) => { const n = g(0, dr), x = flt('bandpass', 3000, .7, n); n.gain.setValueAtTime(.0001, t); n.gain.linearRampToValueAtTime(.017 * v, t + len * .45); n.gain.linearRampToValueAtTime(.0001, t + len); x.frequency.setValueAtTime(2200, t); x.frequency.linearRampToValueAtTime(3900, t + len * .5); x.frequency.linearRampToValueAtTime(2300, t + len); src(t, len, x).onended = () => n.disconnect(); };
    const ride = (t, v) => { hit(t, 'bandpass', 8200, 1.4, .034 * v, .42, .001); [3170, 4433, 5230].forEach(f => { const a = c.createOscillator(), n = g(0, dr); a.frequency.value = f; n.gain.setValueAtTime(.0042 * v, t); n.gain.exponentialRampToValueAtTime(.0001, t + .5); a.connect(n); a.start(t); a.stop(t + .52); a.onended = () => n.disconnect(); }); };
    const kick = (t, v) => { const a = c.createOscillator(), n = g(0, low); a.frequency.setValueAtTime(92, t); a.frequency.exponentialRampToValueAtTime(46, t + .09); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(.16 * v, t + .006); n.gain.exponentialRampToValueAtTime(.0003, t + .24); a.connect(n); a.start(t); a.stop(t + .26); a.onended = () => n.disconnect(); };
    // tenor saxophone: one breath per phrase, notes slide into each other
    function sax(notes) {
      if (!notes.length) return; const t0 = notes[0].t, l = notes[notes.length - 1], end = l.t + l.len;
      const a = c.createOscillator(), b = c.createOscillator(), amp = g(0, horn), lp = flt('lowpass', 900, .7, amp), mix = g(1); a.type = 'sawtooth'; b.type = 'square'; b.detune.value = 5;
      [[480, 1.6, .85], [1080, 2.4, .6], [2350, 3, .22]].forEach(([f, q, v]) => mix.connect(flt('bandpass', f, q, g(v, lp)))); mix.connect(g(.22, lp)); const ga = g(.5, mix), gb = g(.16, mix); a.connect(ga); b.connect(gb);
      const air = g(0, amp), af = flt('bandpass', 1900, .8, air); src(t0, end - t0 + .5, af);
      const vb = c.createOscillator(), vd = g(0); vb.frequency.value = 4.9; vb.connect(vd); vd.connect(a.detune); vd.connect(b.detune);
      notes.forEach((n, i) => {
        const f = hz(n.m), p = i ? hz(notes[i - 1].m) : f * .955;
        [a, b].forEach(x => { x.frequency.setValueAtTime(p, Math.max(t0, n.t - .02)); x.frequency.setTargetAtTime(f, n.t - .018, i ? .022 : .045); });
        const v = n.v * .2; amp.gain.setTargetAtTime(v, n.t, i ? .035 : .07); lp.frequency.setTargetAtTime(850 + 1500 * n.v, n.t, .08); air.gain.setTargetAtTime(.075, n.t, .02); air.gain.setTargetAtTime(.028, n.t + .1, .1);
        if (n.len > .5) { amp.gain.setTargetAtTime(v * .72, n.t + n.len * .5, n.len * .3); lp.frequency.setTargetAtTime(950, n.t + n.len * .55, n.len * .3); }
        if (i < notes.length - 1) amp.gain.setTargetAtTime(v * .55, n.t + n.len * .94, .02);
        vd.gain.setTargetAtTime(0, n.t, .03); if (n.len > .55) vd.gain.setTargetAtTime(15, n.t + .34, .22);
      });
      amp.gain.setTargetAtTime(0, end - .12, .11); [a, b, vb].forEach(x => { x.start(t0); x.stop(end + .9); }); a.onended = () => amp.disconnect();
    }

    /* ---------- playing ---------- */
    let n = 0, lastTop = 67, wait = 7, cell = null, phr = 0, line = 67, calm = 0; const near = (m, set) => { for (let d = 0; d < 7; d++) { if (set.includes(((m - d) % 12 + 12) % 12)) return m - d; if (set.includes((m + d) % 12)) return m + d; } return m; };
    const CELLS = [[[.5, .5], [1, 1.5], [2.5, 1.5]], [[0, 1.5], [1.5, .5], [2, 2]], [[1, .5], [1.5, .5], [2, .5], [2.5, 1.5]], [[.5, 1], [1.5, 2.4]], [[0, .5], [.5, .5], [1, 1], [2.5, .5], [3, 1]], [[1.5, .5], [2, 2]]];
    function bar(t) {
      const parts = TUNE[n % TUNE.length].split(' '), h = () => rr(-.012, .014), sec = Math.floor(n / 8), intro = n < 4; if (n % 8 === 0) calm = !intro && sec > 1 && R0() < .22 ? 1 : 0;
      const ch = b => CH[parts[parts.length > 1 && b >= 2 ? 1 : 0]], nextRoot = CH[TUNE[(n + 1) % TUNE.length].split(' ')[0]][0], solo = o.sax !== 0 && !intro && phr > 0;
      // left hand
      parts.forEach((p, i) => { const [, v] = CH[p], b = parts.length > 1 ? i * 2 : 0, len = parts.length > 1 ? 1.8 : rr(2.4, 3.8), top = i || R0() < .5 ? 0 : 1; v.forEach((m, j) => key(t + sw(b) + j * rr(.011, .03) + h(), m, rr(.36, .5) * (intro ? .9 : 1), len * BT)); if (top) key(t + sw(b) + .1, near(lastTop = near(rr(65, 74) | 0, CH[p][1].map(x => x % 12)), CH[p][2]), .4, 1.6 * BT); });
      if (!intro && parts.length < 2 && R0() < .55) { const b = one([1.5, 2.5, 3.5]), nx = b === 3.5 ? CH[TUNE[(n + 1) % TUNE.length].split(' ')[0]] : ch(b); nx[1].slice(1).forEach((m, j) => key(t + sw(b) + j * .012 + h(), m, rr(.2, .32), rr(.3, 1.1) * BT)); }
      // right hand answers when the saxophone rests
      if (!solo && R0() < (intro ? .75 : .5)) { const k = one([3, 4, 4, 5]), st = one([.5, 1, 1.5, 2]); let m = near(lastTop + one([-3, 0, 2, 4]), ch(st)[2]); for (let i = 0; i < k; i++) { const b = st + i * .5; if (b > 3.6) break; m = clamp(near(m + one([-3, -2, -2, 2, 2, 3, -5]), ch(b)[2]), 63, 84); key(t + sw(b) + h(), m, rr(.26, .46), (i === k - 1 ? 1.8 : .55) * BT); } lastTop = m; }
      // bass and drums come in after four bars
      if (!intro) {
        const r = ch(0)[0], walk = !calm && R0() < .3, b2 = parts.length > 1 ? ch(2)[0] : one([r + 7, r + 7, r + 12, r - 5]);
        const app = nextRoot + one([1, -1, 2]);
        const fit = m => m > 48 ? m - 12 : m < 31 ? m + 12 : m;
        if (walk) [[0, r], [1, near(r + 3, ch(1)[2])], [2, b2], [3, app]].forEach(([b, m]) => bass(t + sw(b) + h(), fit(m), rr(.72, .9), .92 * BT)); else { bass(t + h(), fit(r), .92, (calm ? 3.4 : 1.8) * BT); if (!calm) { bass(t + sw(2) + h(), fit(b2), .76, 1.5 * BT); if (R0() < .5) bass(t + sw(3.5) + h(), fit(app), .6, .4 * BT); } }
        swirl(t, 2 * BT, 1); swirl(t + 2 * BT, 2 * BT, 1); kick(t, .7); if (R0() < .35) kick(t + sw(2.5), .4);
        brush(t + sw(1) + h(), .85); brush(t + sw(3) + h(), 1); if (R0() < .3) brush(t + sw(3.5), .35);
        if (!calm) [0, 1, 1.5, 2, 3, 3.5].forEach(b => { if (R0() < .92) ride(t + sw(b) + h() * .5, b % 1 ? .4 : b % 2 ? .85 : .6); });
      } else if (n > 1) { swirl(t, 2 * BT, .7); swirl(t + 2 * BT, 2 * BT, .7); }
      // saxophone: a short idea, repeated a little higher or lower, then a long rest
      if (o.sax !== 0 && !intro) {
        if (phr > 0) {
          const ns = []; (cell || CELLS[0]).forEach(([b, l], i, arr) => { const hd = ch(b), strong = b % 1 === 0 || l > 1; line = clamp(near(line + one([-4, -2, -2, 1, 2, 3]), strong ? hd[1].map(x => x % 12) : hd[2]), 58, 74); ns.push({ t: t + sw(b) + .02 + h(), m: line, v: rr(.55, .8) * (i === arr.length - 1 ? .9 : 1), len: Math.max(.16, sw(b + l) - sw(b) - .03) }); });
          sax(ns); phr--; if (R0() < .5) cell = one(CELLS); if (!phr) wait = Math.floor(rr(3, 7));
        } else if (--wait <= 0) { phr = one([2, 3, 4]); cell = one(CELLS); line = one([63, 67, 70, 62]); }
      }
      n++; return 4 * BT;
    }
    // the needle on the record, and rain on the window
    const bed = g(0, out), wet = g(0, out);
    { const len = c.sampleRate * 7, b = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let p = 0; for (let i = 0; i < len; i++) { p = p * .97 + (R0() * 2 - 1) * .03; d[i] = p * .05; } for (let k = 0; k < 62; k++) { const at = Math.floor(R0() * (len - 60)), a = Math.pow(R0(), 3) * .5 + .03; for (let i = 0; i < 26; i++) d[at + i] += (R0() * 2 - 1) * a * Math.exp(-i / 5); } } const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(flt('bandpass', 2600, .35, bed)); s.start(); }
    { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; const f = flt('lowpass', 1500, .3, wet); s.connect(flt('highpass', 380, .3, f)); s.start(); const lf = c.createOscillator(), lg = g(260); lf.frequency.value = .07; lf.connect(lg); lg.connect(f.frequency); lf.start(); }
    const beds = () => { bed.gain.setTargetAtTime(o.vinyl ? .16 : 0, c.currentTime, .4); wet.gain.setTargetAtTime(o.rain ? .05 : 0, c.currentTime, .6); }; beds();
    return { bar, beds, o };
  }

  /* ---------- live ---------- */
  let cx = null, B = null, bus = null, fx = null, fxRoom = null, an = null, data = null, next = 0, timer = 0, on = false, offT = 0, step = 3, lastFx = 0, idleT = 0;
  const vol = v => Math.pow(v / 100, 1.6);
  function boot() {
    if (cx) return true; const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    try { cx = new A({ latencyHint: 'interactive' }); } catch (e) { return false; }
    const lim = cx.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .15; lim.connect(cx.destination);
    bus = cx.createGain(); bus.gain.value = 0; bus.connect(lim); an = cx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .82; data = new Uint8Array(an.frequencyBinCount); bus.connect(an);
    fx = cx.createGain(); fx.gain.value = vol(P.svol) * 1.5; fx.connect(lim);
    fxRoom = cx.createConvolver(); const n = cx.sampleRate * 1.6, b = cx.createBuffer(2, n, cx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += (R0() * 2 - 1 - lp) * .35; d[i] = lp * Math.pow(1 - i / n, 3.4); } } fxRoom.buffer = b; const w = cx.createGain(); w.gain.value = .5; fxRoom.connect(w); w.connect(fx);
    cx.onstatechange = paint; return true;
  }
  function tick() { if (!on || !cx || cx.state !== 'running') return; if (next < cx.currentTime) next = cx.currentTime + .12; const ahead = document.hidden ? 5 : 1.1; while (next < cx.currentTime + ahead) next += B.bar(next); }
  function start() {
    if (on || !boot()) return; clearTimeout(offT); on = true; cx.resume().catch(() => {}); if (!B) B = band(cx, bus, P); next = Math.max(next, cx.currentTime + .15);
    bus.gain.cancelScheduledValues(cx.currentTime); bus.gain.setTargetAtTime(vol(P.vol) * 1.9, cx.currentTime, .7); timer = setInterval(tick, 180); tick(); paint();
  }
  function stop() { if (!on) return; on = false; clearInterval(timer); bus.gain.cancelScheduledValues(cx.currentTime); bus.gain.setTargetAtTime(0, cx.currentTime, .28); offT = setTimeout(rest, 2600); paint(); }
  const rest = () => { if (cx && !on && cx.state === 'running') cx.suspend(); };
  function set(k, v) {
    P[k] = v; save(); if (cx) { if (k === 'vol' && on) bus.gain.setTargetAtTime(vol(v) * 1.9, cx.currentTime, .06); if (k === 'svol') fx.gain.setTargetAtTime(vol(v) * 1.5, cx.currentTime, .03); if (B) B.beds(); }
    if (k === 'music') v ? start() : stop(); paint();
  }
  // how loud the band is right now, 0 to 1: the page breathes with it
  let lv = 0; function level() { if (!on || !an || cx.state !== 'running') { lv *= .94; return lv; } an.getByteFrequencyData(data); let s = 0; for (let i = 1; i < 14; i++) s += data[i]; lv += (Math.min(1, s / 13 / 190) - lv) * .16; return lv; }
  const bands = () => on && cx && cx.state === 'running' ? [data[2], data[5], data[11], data[22]].map(x => x / 255) : [0, 0, 0, 0];

  /* ---------- sounds of the app: soft notes from the same scale ---------- */
  const SCALE = [48, 51, 53, 55, 58, 60, 63, 65, 67, 70, 72, 75, 77, 79, 82, 84];
  function pluck(t, m, v, len = .5) {
    const f = hz(m), a = cx.createOscillator(), b = cx.createOscillator(), md = cx.createGain(), g = cx.createGain(); a.frequency.value = f; b.frequency.value = f * 2; md.gain.setValueAtTime(f * .9 * v, t); md.gain.exponentialRampToValueAtTime(f * .02, t + .22); b.connect(md); md.connect(a.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * v, t + .005); g.gain.exponentialRampToValueAtTime(.0003, t + len); a.connect(g); g.connect(fx); g.connect(fxRoom); [a, b].forEach(x => { x.start(t); x.stop(t + len + .02); }); a.onended = () => g.disconnect();
  }
  let nb = null; function air(t, f0, f1, v, len) { if (!nb) { nb = cx.createBuffer(1, cx.sampleRate, cx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R0() * 2 - 1; } const s = cx.createBufferSource(), f = cx.createBiquadFilter(), g = cx.createGain(); s.buffer = nb; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * .3); g.gain.exponentialRampToValueAtTime(.0002, t + len); s.connect(f); f.connect(g); g.connect(fx); s.start(t, R0() * .4); s.stop(t + len + .02); s.onended = () => g.disconnect(); }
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
  function play(name, a, force) {
    if (!P.sfx && !force || !FX[name]) return; const m = performance.now(); if (m - lastFx < 28 && name !== 'end' && name !== 'done') return; if (!boot()) return;
    lastFx = m; clearTimeout(idleT); const go = () => { FX[name](cx.currentTime + .004, a); if (!on) idleT = setTimeout(rest, 5000); };
    if (cx.state === 'running') go(); else if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; else cx.resume().then(go, () => {});
  }
  const listeners = []; function paint() { listeners.forEach(f => f()); }
  // browsers allow sound only after the first click or key
  function wake() { if (P.music && !on) start(); else if (cx && on && cx.state !== 'running') cx.resume().catch(() => {}); }
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  // for checking the mix without playing it out loud
  async function sample(sec = 40, o = {}) { const c = new OfflineAudioContext(2, 44100 * sec, 44100), d = c.createGain(); d.gain.value = 1; d.connect(c.destination); const b = band(c, d, { sax: 1, vinyl: 1, rain: 0, ...o }); let t = .1; while (t < sec) t += b.bar(t); return c.startRendering(); }
  return { P, set, start, stop, play, level, bands, sample, get on() { return on && !!cx && cx.state === 'running'; }, onChange: f => listeners.push(f) };
})();

'use strict';
/* ==========================================================================
   MUSIC — a small band that makes everything up as it goes, bar by bar.
   Nothing is a recording, so no style ever plays the same way twice. All
   styles stay in C minor, so the sounds of the app fit every one of them.
   ========================================================================== */
const STYLES = {
  night: { n: 'Midnight jazz', d: 'electric piano, brushes and a sleepy saxophone', bpm: 68, sw: .64, top: 7200, g: 1.1 },
  noir: { n: 'Smoky noir', d: 'slow blues with a muted trumpet', bpm: 58, sw: .66, top: 6200, g: 1.4 },
  swing: { n: 'Blue club', d: 'walking bass, ride cymbal and a vibraphone', bpm: 126, sw: .63, top: 8200, g: .85 },
  bossa: { n: 'Bossa café', d: 'soft guitar, shaker and a flute', bpm: 122, sw: .5, top: 8200, g: .85 },
  lofi: { n: 'Lo-fi study', d: 'dusty keys over a lazy beat', bpm: 75, sw: .58, top: 4600, g: .9 },
  study: { n: 'Chill study', d: 'warm keys, a soft beat and a little guitar hook', bpm: 82, sw: .56, top: 6400, g: .95 },
  golden: { n: 'Golden hour', d: 'picked guitar, shaker and a slow piano melody', bpm: 76, sw: .54, top: 7200, g: 1.05 },
  window: { n: 'Window seat', d: 'lo-fi with a sleepy guitar and a round bass', bpm: 70, sw: .59, top: 5000, g: .95 },
  dusk: { n: 'Slow lo-fi', d: 'the lo-fi beat, slower and softer', bpm: 61, sw: .6, top: 4200, g: 1.05 },
  cloud: { n: 'Cloud nine', d: 'wide chords, small bells and a heartbeat', bpm: 66, sw: .5, top: 6000, g: 1.1 },
  sleepy: { n: 'Half asleep', d: 'felt piano and tape, almost no drums', bpm: 52, sw: .56, top: 3800, g: 1.15 },
  piano: { n: 'Rainy piano', d: 'one piano, no drums', bpm: 60, sw: .5, top: 5600, g: 1.8 },
  drift: { n: 'Deep space', d: 'long quiet chords for hard thinking', bpm: 54, sw: .5, top: 4200, g: .9 },
};
const makeBand = (() => {
  const R0 = Math.random, rr = (a, b) => a + R0() * (b - a), one = a => a[Math.floor(R0() * a.length)], hz = m => 440 * Math.pow(2, (m - 69) / 12);
  /* ---------- chords: bass root, left hand, notes that sound good over it ---------- */
  const NAT = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11], DOR = [0, 2, 3, 5, 7, 9, 10];
  const CH = { cm: [36, [51, 55, 58, 62], NAT], cm6: [36, [51, 57, 62, 67], DOR], fm: [41, [51, 55, 56, 60], NAT], dh: [38, [48, 53, 56, 62], NAT], g7: [43, [53, 56, 59, 63], HAR], ab: [44, [51, 55, 58, 60], NAT], eb: [39, [50, 55, 58, 65], NAT], bb: [46, [56, 60, 63, 67], NAT], db: [37, [53, 56, 60, 63], [0, 1, 3, 5, 7, 8, 10]], c7: [36, [52, 58, 61, 67], [0, 1, 4, 5, 7, 8, 10]], gm: [43, [53, 58, 62, 65], NAT], f7: [41, [51, 57, 60, 67], DOR] };
  const A = ['cm', 'cm', 'fm', 'fm', 'dh', 'g7', 'cm', 'db g7'], F2 = ['ab', 'fm', 'dh', 'g7', 'eb', 'ab', 'dh g7', 'cm6'], F3 = ['fm', 'bb', 'eb', 'ab', 'dh', 'g7', 'cm', 'c7'], two = l => l.flatMap(x => [x, x]);
  const TUNES = {
    night: [...A, ...F2, ...F3, ...A],
    noir: ['cm', 'fm', 'cm', 'c7', 'fm', 'fm', 'cm', 'cm6', 'ab', 'g7', 'cm fm', 'cm g7'],
    swing: [...F3, ...F3, ...A, ...F3],
    bossa: two(['cm6', 'fm', 'dh', 'g7', 'cm', 'eb', 'ab', 'g7', 'fm', 'bb', 'eb', 'ab', 'dh', 'g7', 'cm6', 'cm6']),
    lofi: ['fm', 'bb', 'eb', 'cm', 'ab', 'gm', 'fm', 'gm', 'ab', 'bb', 'gm', 'cm', 'fm', 'g7', 'cm', 'cm'],
    study: ['ab', 'gm', 'fm', 'eb', 'ab', 'gm', 'cm', 'bb', 'fm', 'gm', 'ab', 'bb', 'fm', 'g7', 'cm', 'eb'],
    golden: ['eb', 'bb', 'cm', 'ab', 'eb', 'gm', 'ab', 'bb'],
    window: ['fm', 'gm', 'ab', 'gm', 'fm', 'bb', 'eb', 'cm'],
    dusk: ['cm', 'ab', 'fm', 'gm', 'cm', 'ab', 'fm', 'g7'],
    cloud: two(['ab', 'eb', 'bb', 'cm']),
    sleepy: ['eb', 'cm', 'ab', 'bb', 'eb', 'gm', 'ab', 'ab'],
    piano: ['cm', 'ab', 'eb', 'bb', 'fm', 'cm', 'dh', 'g7', 'ab', 'bb', 'gm', 'cm', 'fm', 'g7', 'cm', 'cm'],
    drift: two(['cm', 'ab', 'eb', 'gm', 'fm', 'ab', 'bb', 'cm6']),
  };

  return function band(c, out, o = {}) {
    let st = STYLES[o.play] || STYLES.night, id = STYLES[o.play] ? o.play : 'night', BT = 60 / st.bpm;
    // position in beats -> seconds, with a lazy swing on the off-beats
    const sw = b => { const i = Math.floor(b), f = b - i, S = st.sw; return (i + (f <= .5 ? f / .5 * S : S + (f - .5) / .5 * (1 - S))) * BT; };
    const g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const flt = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    const noise = (() => { const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R0() * 2 - 1; return b; })();
    // warm tape: no harsh top, everything glued together
    const tape = flt('lowpass', 7200, .4, out), glue = c.createDynamicsCompressor(); glue.threshold.value = -20; glue.ratio.value = 2.6; glue.attack.value = .02; glue.release.value = .3; glue.connect(tape);
    const room = c.createConvolver(); { const n = c.sampleRate * 1.9, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const q = i / n; lp += (R0() * 2 - 1 - lp) * (.55 - .42 * q); d[i] = lp * Math.pow(1 - q, 2.6) * (i < 900 ? i / 900 : 1); } } room.buffer = b; }
    room.connect(g(.85, glue));
    const pan = (p, to) => { const n = c.createStereoPanner(); n.pan.value = p; n.connect(to); return n; };
    const wow = c.createOscillator(), wowG = g(4); wow.frequency.value = .37; wow.connect(wowG); wow.start();
    const trem = c.createOscillator(), tg = g(.09); trem.frequency.value = 4.3; trem.connect(tg); trem.start();
    // the mixing desk is made new for every style, so the old one can fade out behind it
    let take, keys, low, dr, horn;
    function desk() {
      take = g(st.g || 1, glue); const send = g(1, room);
      keys = g(1, pan(-.16, take)); keys.connect(g(.34, send)); tg.connect(keys.gain);
      low = g(1, take); dr = g(1, pan(.12, take)); dr.connect(g(.16, send)); horn = g(1, pan(.2, take)); horn.connect(g(.62, send));
      const mine = take, k = keys; take.end = t => { [mine, send].forEach(x => { x.gain.setTargetAtTime(0, t, .16); }); setTimeout(() => { try { mine.disconnect(); send.disconnect(); tg.disconnect(k.gain); } catch (e) {} }, 2600); };
    }
    desk();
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

    // a felt piano: a few clean partials that die at their own speed
    const pw = c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, .42, .2, .1, .06, .03]));
    function piano(t, m, v, len, to = keys) {
      const f = hz(m), a = c.createOscillator(), amp = g(0, to), lp = flt('lowpass', 900, .3, amp); a.setPeriodicWave(pw); a.frequency.value = f; wowG.connect(a.detune);
      lp.frequency.setValueAtTime(900 + 3400 * v, t); lp.frequency.exponentialRampToValueAtTime(520 + f * .6, t + .9);
      const pk = v * .2 * (m > 74 ? .75 : 1), d = clamp(3.4 - (m - 40) * .035, 1.1, 3.4); amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(pk, t + .006); amp.gain.exponentialRampToValueAtTime(pk * .4, t + .35); amp.gain.exponentialRampToValueAtTime(pk * .05, t + d); amp.gain.setTargetAtTime(0, t + Math.min(len, d), .22);
      a.connect(lp); a.start(t); a.stop(t + Math.min(len, d) + 1.2); a.onended = () => { try { wowG.disconnect(a.detune); } catch (e) {} amp.disconnect(); };
      const n = g(0, to), nf = flt('bandpass', 420, 1, n); n.gain.setValueAtTime(.028 * v, t); n.gain.exponentialRampToValueAtTime(.0002, t + .04); src(t, .05, nf).onended = () => n.disconnect();
    }
    // nylon guitar: a short bright pluck that turns round quickly
    function guitar(t, m, v, len) {
      const f = hz(m), a = c.createOscillator(), amp = g(0, keys), lp = flt('lowpass', 2400, 1.1, amp); a.setPeriodicWave(pw); a.frequency.value = f;
      lp.frequency.setValueAtTime(1500 + 2600 * v, t); lp.frequency.exponentialRampToValueAtTime(420, t + .4);
      amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(.17 * v, t + .003); amp.gain.exponentialRampToValueAtTime(.05 * v, t + .22); amp.gain.exponentialRampToValueAtTime(.0008, t + Math.max(.5, len)); a.connect(lp); a.start(t); a.stop(t + Math.max(.5, len) + .05); a.onended = () => amp.disconnect();
    }
    function vibes(t, m, v, len) {
      const f = hz(m), a = c.createOscillator(), b = c.createOscillator(), amp = g(0, horn), hi = g(0, amp), w = c.createOscillator(), wg = g(.03 * v); a.frequency.value = f; b.frequency.value = f * 4; w.frequency.value = 5.1; w.connect(wg); wg.connect(amp.gain);
      hi.gain.setValueAtTime(.32, t); hi.gain.exponentialRampToValueAtTime(.002, t + .3); amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(.12 * v, t + .004); amp.gain.exponentialRampToValueAtTime(.035 * v, t + Math.min(1.4, len + .4)); amp.gain.setTargetAtTime(0, t + len + .35, .2);
      wg.gain.setTargetAtTime(0, t + len + .3, .15); a.connect(amp); b.connect(hi); [a, b, w].forEach(x => { x.start(t); x.stop(t + len + 1.6); }); a.onended = () => amp.disconnect();
    }
    // flute and muted trumpet: one breath per phrase
    function wind(notes, kind) {
      if (!notes.length) return; const t0 = notes[0].t, l = notes[notes.length - 1], end = l.t + l.len, tp = kind === 'trumpet', a = c.createOscillator(), amp = g(0, horn), body = g(tp ? .5 : 1);
      a.type = tp ? 'sawtooth' : 'triangle'; a.connect(body);
      if (tp) [[1450, 3, .9], [2500, 4, .4], [620, 1.2, .3]].forEach(([f, q, v]) => body.connect(flt('bandpass', f, q, g(v, amp)))); else body.connect(flt('lowpass', 2300, .4, amp));
      const air = g(0, amp); src(t0, end - t0 + .5, flt('bandpass', tp ? 3000 : 2400, .7, air));
      const vb = c.createOscillator(), vd = g(0); vb.frequency.value = tp ? 5.3 : 4.8; vb.connect(vd); vd.connect(a.detune);
      notes.forEach((n, i) => {
        const f = hz(n.m + (tp ? 0 : 12)); a.frequency.setValueAtTime(i ? hz(notes[i - 1].m + (tp ? 0 : 12)) : f * .98, Math.max(t0, n.t - .015)); a.frequency.setTargetAtTime(f, n.t - .012, .018);
        const v = n.v * (tp ? .2 : .1); amp.gain.setTargetAtTime(v, n.t, tp ? .03 : .05); air.gain.setTargetAtTime(tp ? .03 : .16, n.t, .03); air.gain.setTargetAtTime(tp ? .012 : .06, n.t + .1, .1);
        if (i < notes.length - 1) amp.gain.setTargetAtTime(v * .5, n.t + n.len * .93, .02); vd.gain.setTargetAtTime(n.len > .5 ? 14 : 0, n.t + .25, .18);
      });
      amp.gain.setTargetAtTime(0, end - .1, .1); [a, vb].forEach(x => { x.start(t0); x.stop(end + .8); }); a.onended = () => amp.disconnect();
    }
    function pad(t, notes, len, v) {
      const amp = g(0, horn), lp = flt('lowpass', 500, .5, amp); amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(.05 * v, t + len * .4); amp.gain.setTargetAtTime(0, t + len, len * .22); lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(1300, t + len * .5); lp.frequency.linearRampToValueAtTime(450, t + len * 1.3);
      const os = notes.flatMap(m => [-5, 6].map(d => { const a = c.createOscillator(); a.type = 'sawtooth'; a.frequency.value = hz(m); a.detune.value = d; a.connect(lp); a.start(t); a.stop(t + len * 2.1); return a; })); os[0].onended = () => amp.disconnect();
    }

    /* ---------- playing ---------- */
    // when a beat is heard: the page and the focus mode move on these
    const hits = o.hits || [], mark = (t, v) => { hits.push([t, v]); if (hits.length > 240) hits.splice(0, 120); };
    let n = 0, lastTop = 67, wait = 5, cell = null, phr = 0, line = 67, calm = 0;
    const near = (m, set) => { for (let d = 0; d < 7; d++) { if (set.includes(((m - d) % 12 + 12) % 12)) return m - d; if (set.includes((m + d) % 12)) return m + d; } return m; };
    const pc = l => l.map(x => x % 12), h = () => rr(-.012, .014), fit = m => m > 48 ? m - 12 : m < 31 ? m + 12 : m;
    const CELLS = [[[.5, .5], [1, 1.5], [2.5, 1.5]], [[0, 1.5], [1.5, .5], [2, 2]], [[1, .5], [1.5, .5], [2, .5], [2.5, 1.5]], [[.5, 1], [1.5, 2.4]], [[0, .5], [.5, .5], [1, 1], [2.5, .5], [3, 1]], [[1.5, .5], [2, 2]]];
    const QUICK = [[[0, 1], [1, 1], [2, 2]], [[.5, 1], [1.5, .5], [2, .5], [2.5, 1.5]], [[0, .5], [.5, .5], [1, .5], [1.5, 1.5], [3, 1]], [[1, 2], [3, 1]], [[.5, .5], [1.5, .5], [2.5, 1.4]]];
    // a solo: a short idea, repeated a little higher or lower, then a long rest
    function solo(t, ch, play, cells, rest, lo = 58, hi = 74) {
      if (o.sax === 0 || n < 4) return false;
      if (phr <= 0) { if (--wait > 0) return false; phr = one([2, 3, 4]); cell = one(cells); line = one([63, 67, 70, 62]); }
      const ns = (cell || cells[0]).map(([b, l], i, arr) => { const hd = ch(b), strong = b % 1 === 0 || l > 1; line = clamp(near(line + one([-4, -2, -2, 1, 2, 3]), strong ? pc(hd[1]) : hd[2]), lo, hi); return { t: t + sw(b) + .02 + h(), m: line, v: rr(.55, .8) * (i === arr.length - 1 ? .9 : 1), len: Math.max(.14, sw(b + l) - sw(b) - .03) }; });
      play(ns); phr--; if (R0() < .5) cell = one(cells); if (!phr) wait = Math.floor(rr(...rest)); return true;
    }
    const parts = i => TUNES[id][i % TUNES[id].length].split(' ');
    const BARS = {
      night(t) {
        const p = parts(n), intro = n < 4, slow = id === 'noir'; if (n % 8 === 0) calm = !intro && n > 15 && R0() < .22 ? 1 : 0;
        const ch = b => CH[p[p.length > 1 && b >= 2 ? 1 : 0]], nextRoot = CH[parts(n + 1)[0]][0];
        const busy = solo(t, ch, slow ? ns => wind(ns, 'trumpet') : sax, CELLS, [3, 7]);
        p.forEach((q, i) => { const [, v] = CH[q], b = p.length > 1 ? i * 2 : 0, len = p.length > 1 ? 1.8 : rr(2.4, 3.8), top = i || R0() < .5 ? 0 : 1; v.forEach((m, j) => key(t + sw(b) + j * rr(.011, .03) + h(), m, rr(.36, .5) * (intro ? 1.35 : 1), len * BT)); mark(t + sw(b), i ? .55 : .8); if (top) key(t + sw(b) + .1, near(lastTop = near(rr(65, 74) | 0, pc(CH[q][1])), CH[q][2]), .4, 1.6 * BT); });
        if (!intro && p.length < 2 && R0() < .55) { const b = one([1.5, 2.5, 3.5]), nx = b === 3.5 ? CH[parts(n + 1)[0]] : ch(b); nx[1].slice(1).forEach((m, j) => key(t + sw(b) + j * .012 + h(), m, rr(.2, .32), rr(.3, 1.1) * BT)); }
        if (!busy && R0() < (intro ? .75 : .5)) { const k = one([3, 4, 4, 5]), s = one([.5, 1, 1.5, 2]); let m = near(lastTop + one([-3, 0, 2, 4]), ch(s)[2]); for (let i = 0; i < k; i++) { const b = s + i * .5; if (b > 3.6) break; m = clamp(near(m + one([-3, -2, -2, 2, 2, 3, -5]), ch(b)[2]), 63, 84); key(t + sw(b) + h(), m, rr(.26, .46), (i === k - 1 ? 1.8 : .55) * BT); } lastTop = m; }
        if (!intro) {
          const r = ch(0)[0], walk = !calm && R0() < (slow ? .7 : .3), b2 = p.length > 1 ? ch(2)[0] : one([r + 7, r + 7, r + 12, r - 5]), app = nextRoot + one([1, -1, 2]);
          if (walk) [[0, r], [1, near(r + 3, ch(1)[2])], [2, b2], [3, app]].forEach(([b, m]) => bass(t + sw(b) + h(), fit(m), rr(.72, .9), .92 * BT)); else { bass(t + h(), fit(r), .92, (calm ? 3.4 : 1.8) * BT); if (!calm) { bass(t + sw(2) + h(), fit(b2), .76, 1.5 * BT); if (R0() < .5) bass(t + sw(3.5) + h(), fit(app), .6, .4 * BT); } }
          swirl(t, 2 * BT, 1); swirl(t + 2 * BT, 2 * BT, 1); kick(t, .7); mark(t, 1); if (R0() < .35) { kick(t + sw(2.5), .4); mark(t + sw(2.5), .5); }
          brush(t + sw(1) + h(), .85); brush(t + sw(3) + h(), 1); mark(t + sw(1), .6); mark(t + sw(3), .7); if (R0() < .3) brush(t + sw(3.5), .35);
          if (!calm && !slow) [0, 1, 1.5, 2, 3, 3.5].forEach(b => { if (R0() < .92) ride(t + sw(b) + h() * .5, b % 1 ? .4 : b % 2 ? .85 : .6); });
        } else if (n > 1) { swirl(t, 2 * BT, .7); swirl(t + 2 * BT, 2 * BT, .7); }
      },
      swing(t) {
        const p = parts(n), ch = b => CH[p[p.length > 1 && b >= 2 ? 1 : 0]], next = CH[parts(n + 1)[0]][0], r = ch(0)[0];
        const w = [r, near(r + one([3, 4, 7]), ch(1)[2]), p.length > 1 ? ch(2)[0] : near(r + one([7, 5, 10]), pc(ch(2)[1])), next + one([1, -1, 2])];
        w.forEach((m, b) => { bass(t + sw(b) + h() * .6, fit(m), b ? rr(.66, .8) : .86, .86 * BT); mark(t + sw(b), b ? .42 : .8); });
        if (n > 1) { [0, 1, 1.5, 2, 3, 3.5].forEach(b => ride(t + sw(b), b % 1 ? .42 : b % 2 ? .9 : .6)); [1, 3].forEach(b => hit(t + sw(b), 'highpass', 6500, .7, .03, .05)); if (R0() < .3) brush(t + sw(one([1.5, 2.5, 3.5])), .5); kick(t, .35); if (R0() < .3) { kick(t + sw(2.5), .5); mark(t + sw(2.5), .6); } }
        const comp = one([[0, 1.5], [.5, 2], [1.5, 3.5], [0, 2.5], [1.5]]); comp.forEach(b => ch(b)[1].forEach((m, j) => key(t + sw(b) + j * .008 + h(), m, rr(.24, .38), one([.35, .5, 1.2]) * BT)));
        solo(t, ch, ns => ns.forEach(x => vibes(x.t, x.m + 12, x.v, x.len)), QUICK, [2, 5], 58, 76);
      },
      bossa(t) {
        const p = parts(n), ch = () => CH[p[0]], [r, v] = ch(), odd = n % 2;
        (odd ? [.5, 2, 3.5] : [0, 1.5, 2.5]).forEach((b, k) => v.slice(0, 4).forEach((m, j) => guitar(t + sw(b) + j * .009 + h() * .5, m + (m < 52 ? 12 : 0), rr(.5, .72) * (k ? .86 : 1), 1.1 * BT)));
        [[0, r, .85], [1.5, r + 7, .5], [2, r + 7, .74], [3.5, r, .5]].forEach(([b, m, a]) => { bass(t + sw(b) + h() * .5, fit(m), a, (b % 1 ? .4 : 1.3) * BT); if (!(b % 1)) mark(t + sw(b), b ? .55 : .8); });
        if (n > 1) { for (let i = 0; i < 8; i++) hit(t + sw(i / 2) + h() * .3, 'highpass', 5600, .6, i % 2 ? .012 : .021, .05, .012); (odd ? [1, 2.5] : [0, 1.5, 3]).forEach(b => { hit(t + sw(b), 'bandpass', 1750, 7, .16, .035, .001); mark(t + sw(b), .3); }); kick(t, .4); kick(t + sw(2), .34); }
        solo(t, ch, ns => wind(ns, 'flute'), CELLS, [3, 7], 58, 72);
      },
      lofi(t) {
        const p = parts(n), ch = () => CH[p[0]], [r, v] = ch(), late = .022;
        v.forEach((m, j) => key(t + j * .018 + h(), m, rr(.42, .54), 2.3 * BT)); if (R0() < .7) v.slice(1).forEach((m, j) => key(t + sw(2.5) + j * .012, m, rr(.26, .36), 1.2 * BT));
        bass(t + h(), fit(r), .95, 1.6 * BT); bass(t + sw(one([1.75, 2.5])), fit(r), .66, .7 * BT); if (R0() < .4) bass(t + sw(3.5), fit(CH[parts(n + 1)[0]][0] + 2), .5, .4 * BT);
        if (n > 1) {
          [0, 2.5, ...(R0() < .4 ? [1.75] : [])].forEach((b, i) => { kick(t + sw(b), i ? .9 : 1.15); mark(t + sw(b), i ? .75 : 1); });
          [1, 3].forEach(b => { hit(t + sw(b) + late, 'bandpass', 1500, .8, .16, .13); hit(t + sw(b) + late, 'highpass', 3800, .5, .05, .09); mark(t + sw(b) + late, .72); });
          for (let i = 0; i < 8; i++) if (R0() < .9) hit(t + sw(i / 2) + h(), 'highpass', 7000, .8, i % 2 ? .012 : .024, i === 5 && R0() < .4 ? .16 : .035);
        } else mark(t, .7);
        if (n > 3 && R0() < .55) { let m = near(lastTop, ch()[2]); const s = one([.5, 1, 1.5]); for (let i = 0; i < one([2, 3, 4]); i++) { m = clamp(near(m + one([-3, -2, 2, 3, 5, -5]), ch()[2]), 65, 82); piano(t + sw(s + i * .5) + h(), m, rr(.3, .5), 1.3 * BT); } lastTop = m; }
      },
      piano(t) {
        const p = parts(n), ch = () => CH[p[0]], [r, v, sc] = ch(), soft = n < 2 ? .8 : 1; mark(t, .8);
        [[0, fit(r) + 12], [.5, r + 19], [1, v[1]], [1.5, v[2]], [2, v[3]], [2.5, v[2]], [3, v[1]], [3.5, v[0]]].forEach(([b, m], i) => { if (i < 5 || R0() < .75) piano(t + sw(b) + h() * 1.6, m, (i ? rr(.24, .36) : .5) * soft, (i ? 1.8 : 3.8) * BT); if (b === 2) mark(t + sw(2), .45); });
        piano(t + h(), fit(r), .44 * soft, 3.8 * BT); if (n % 4 === 0) pad(t, v.slice(1), 7 * BT, .5);
        if (n > 1 && R0() < .8) { const c1 = one(CELLS); let m = near(lastTop, pc(v)); c1.forEach(([b, l], i) => { m = clamp(near(m + one([-3, -2, -2, 2, 2, 4]), i ? sc : pc(v)), 65, 84); piano(t + sw(b) + h() * 1.8, m, rr(.44, .66) * (i ? .92 : 1), (l + .5) * BT); if (l > 1) mark(t + sw(b), .4); }); lastTop = m; }
      },
      drift(t) {
        const p = parts(n), [r, v, sc] = CH[p[0]]; mark(t, n % 2 ? .4 : .9); mark(t + 2 * BT, .3);
        if (n % 2 === 0) { pad(t, [r + 12, v[0], v[1], v[2]], 7.4 * BT, 1.15); pad(t + .3, [v[3] + 12], 6.5 * BT, .4); bass(t + .1, fit(r), .6, 6 * BT); }
        if (R0() < .7) { let m = near(rr(70, 82) | 0, pc(v)), s = one([.5, 1, 1.5, 2.5]); for (let i = 0; i < one([1, 2, 3]); i++) { vibes(t + (s + i * 1) * BT + h(), m, rr(.3, .5), 2 * BT); m = clamp(near(m + one([-5, -3, 2, 4, 7]), sc), 67, 88); } }
        if (R0() < .35) key(t + rr(1, 3) * BT, near(63, pc(v)), .3, 2.6 * BT);
      },
    };
    /* chill styles: one loop with a small melody that comes back, like a record you put on to study.
       32 bars make a song: start, loop, loop with more on top, a breath without drums, loop again. */
    const CHILL = {
      study: { ch: 'key', mel: 'guitar', drum: 1, hat: 1 }, golden: { ch: 'pick', mel: 'piano', drum: .5, shake: 1 }, window: { ch: 'key', mel: 'guitar', drum: .95, hat: 1 },
      dusk: { ch: 'piano', mel: 'key', drum: .8, hat: .7 }, cloud: { ch: 'pad', mel: 'vibes', drum: .45, heart: 1 }, sleepy: { ch: 'piano', mel: 'piano', drum: .22, soft: 1 },
    };
    const HOOKS = [[[0, 0, 1], [1, 2, .5], [1.5, 1, 1], [3, -1, 1]], [[.5, 0, .5], [1, 1, .5], [1.5, 2, 1.5]], [[0, 2, 1.5], [1.5, 1, .5], [2, 0, 2]], [[1, 0, .5], [1.5, 1, .5], [2, 3, 1], [3, 2, 1]], [[0, 3, .75], [1, 2, .5], [1.5, 0, 2]], [[.5, 1, 1], [2, 0, .5], [2.5, -1, 1.5]]];
    const KICKS = [[0, 2.5], [0, 1.5, 2.5], [0, 2, 2.75], [0, .75, 2.5]];
    let song = null;
    function chill(t) {
      const C = CHILL[id], at = n % 32, [r, v, sc] = CH[parts(n)[0]], nx = CH[parts(n + 1)[0]][0];
      if (!song || song.id !== id || at === 0) { const a = one(HOOKS), b = one(HOOKS.filter(x => x !== a)); song = { id, h: [a, a, one([a, b]), b], top: one([67, 70, 72]), k: one(KICKS), bs: one([[0, 1.75], [0, 2.5], [0, 1.5, 3]]), up: R0() < .5 }; }
      const intro = at < 4 && n < 8, rest = at >= 16 && at < 20, beat = !intro && !rest, rich = at >= 8 && !rest, soft = rest || intro ? .82 : 1;
      // chords
      if (C.ch === 'pad') { if (n % 2 === 0) pad(t, [v[0], v[1], v[2]], 7.2 * BT, 1); v.forEach((m, j) => key(t + j * .02 + h(), m, .3, 3.4 * BT)); mark(t, .5); }
      else if (C.ch === 'pick') [[0, 0], [.5, 1], [1, 2], [1.5, 3], [2, 1], [2.5, 2], [3, 3], [3.5, 2]].forEach(([b, i]) => { const m = v[i] + (v[i] < 53 ? 12 : 0); guitar(t + sw(b) + h() * .7, m, (b % 2 ? .46 : .62) * soft, 1.5 * BT); });
      else { const play = C.ch === 'piano' ? piano : key; v.forEach((m, j) => play(t + j * .017 + h(), m, rr(.38, .47) * soft, (C.soft ? 3.6 : 2.4) * BT)); if (!C.soft && (n % 2 || R0() < .5)) v.slice(1).forEach((m, j) => play(t + sw(2.5) + j * .011, m, rr(.24, .31) * soft, 1.1 * BT)); }
      // bass
      if (!intro) { song.bs.forEach((b, i) => bass(t + sw(b) + h() * .6, fit(b === 3 ? near(nx - 2, sc) : r), (i ? .62 : .92) * soft, (i ? .7 : 1.5) * BT)); if (n % 4 === 3) bass(t + sw(3.5), fit(nx + 2), .45, .4 * BT); }
      // beat
      if (beat) {
        const d = C.drum, late = .02;
        if (C.heart) { [0, 2].forEach(b => { kick(t + sw(b), .8); kick(t + sw(b) + .16, .4); mark(t + sw(b), .85); }); }
        else song.k.forEach((b, i) => { kick(t + sw(b), (i ? .85 : 1.1) * Math.min(1, d + .25)); mark(t + sw(b), i ? .7 : 1); });
        if (!C.soft) [1, 3].forEach(b => { hit(t + sw(b) + late, 'bandpass', C.shake ? 1900 : 1450, C.shake ? 4 : .8, .15 * d, C.shake ? .05 : .13); hit(t + sw(b) + late, 'highpass', 3600, .5, .04 * d, .08); mark(t + sw(b) + late, .65); });
        if (C.hat) for (let i = 0; i < 8; i++) if (i % 2 === 0 || R0() < .75) hit(t + sw(i / 2) + h() * .6, 'highpass', 7200, .8, (i % 2 ? .011 : .02) * C.hat, i === 7 && n % 4 === 3 ? .18 : .032);
        if (C.shake) for (let i = 0; i < 8; i++) hit(t + sw(i / 2) + h() * .4, 'highpass', 5400, .6, i % 2 ? .02 : .011, .055, .014);
        // the chords step back a little for every kick, which makes the beat breathe
        [0, sw(2)].forEach(b => { keys.gain.setTargetAtTime(1 - .22 * d, t + b, .012); keys.gain.setTargetAtTime(1, t + b + .09, .13); });
      } else { mark(t, .6); if (rest) swirl(t, 4 * BT, .8); }
      // the melody: always the same few notes, bent to fit the chord below
      if (n > 1 && (n % 8 < 6 || rich)) {
        const sing = { guitar: (a, m, x, l) => guitar(a, m, x * 1.1, l), piano, key: (a, m, x, l) => key(a, m, x, l), vibes: (a, m, x, l) => vibes(a, m, x * .8, l) }[C.mel];
        const step = (m, k) => { for (let i = 0; i < Math.abs(k); i++) { m += Math.sign(k); while (!sc.includes(((m % 12) + 12) % 12)) m += Math.sign(k); } return m; }, root = near(song.top, pc(v));
        song.h[n % 4].forEach(([b, k, l], i, a) => { if (rest && i % 2) return; const m = clamp(step(root, k), 60, 84), last = i === a.length - 1; sing(t + sw(b) + h(), last && n % 4 === 3 ? near(m, pc(v)) : m, rr(.42, .55) * soft, (l + .4) * BT); if (rich && last && song.up) sing(t + sw(b) + .03, near(m - 4, pc(v)), .3, (l + .4) * BT); });
      }
      if (rich && n % 8 === 7 && R0() < .7) { let m = near(79, pc(v)); for (let i = 0; i < 3; i++) { vibes(t + sw(2 + i * .5), m, .3, .8 * BT); m = near(m - 4, sc); } }
    }
    Object.keys(CHILL).forEach(k => { BARS[k] = chill; });
    BARS.noir = BARS.night;
    function bar(t) { BARS[id](t); n++; return 4 * BT; }
    // another record: the old one fades out, the new one starts from its first bar
    function load(s, t) { if (!STYLES[s] || s === id) return; take.end(t); hits.length = 0; id = s; st = STYLES[s]; BT = 60 / st.bpm; n = 0; phr = 0; wait = 5; song = null; desk(); tape.frequency.setTargetAtTime(st.top, t, .3); }
    tape.frequency.value = st.top;
    // the needle on the record, and rain on the window
    const bed = g(0, out), wet = g(0, out);
    { const len = c.sampleRate * 7, b = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let p = 0; for (let i = 0; i < len; i++) { p = p * .97 + (R0() * 2 - 1) * .03; d[i] = p * .05; } for (let k = 0; k < 62; k++) { const at = Math.floor(R0() * (len - 60)), a = Math.pow(R0(), 3) * .5 + .03; for (let i = 0; i < 26; i++) d[at + i] += (R0() * 2 - 1) * a * Math.exp(-i / 5); } } const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.connect(flt('bandpass', 2600, .35, bed)); s.start(); }
    { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; const f = flt('lowpass', 1500, .3, wet); s.connect(flt('highpass', 380, .3, f)); s.start(); const lf = c.createOscillator(), lg = g(260); lf.frequency.value = .07; lf.connect(lg); lg.connect(f.frequency); lf.start(); }
    const beds = () => { bed.gain.setTargetAtTime(o.vinyl ? .16 : 0, c.currentTime, .4); wet.gain.setTargetAtTime(o.rain ? .05 : 0, c.currentTime, .6); }; beds();
    return { bar, beds, load, o, get id() { return id; } };
  };
})();

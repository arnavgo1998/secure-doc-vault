// A quiet room: wind over the links, a gull now and then, the knock of the ball, a pen on paper, and one chord when it drops.
export const SOUND = (() => {
  let ac = null, master = null, noiseBuf = null, on = true, wind = null, scratchG = null, timer = null, verb = null;
  try { on = localStorage.getItem('road-hole-sound') !== '0'; } catch { /* private mode */ }
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = on ? 0.9 : 0; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const len = ac.sampleRate * 3.5, ir = ac.createBuffer(2, len, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const b = ir.getChannelData(ch); for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); }
    verb = ac.createConvolver(); verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.5; verb.connect(wet); wet.connect(master);
    // pen scratch, silent until a ball is in the air
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 0.9; scratchG = ac.createGain(); scratchG.gain.value = 0; s.connect(bp); bp.connect(scratchG); scratchG.connect(master); s.start();
  }
  function noise(dur, type, f, q, gain, t0 = 0, attack = 0.003) { if (!ac) return; const t = ac.currentTime + t0, s = ac.createBufferSource(); s.buffer = noiseBuf; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  function note(midi, t0, vel, len = 5) { if (!ac) return; const t = ac.currentTime + t0, o = ac.createOscillator(), o2 = ac.createOscillator(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = mtof(midi); o2.frequency.value = mtof(midi) * 2.001;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(600, t + len); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + 0.015); g.gain.exponentialRampToValueAtTime(vel * 0.3, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const g2 = ac.createGain(); g2.gain.value = 0.2; o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(master); g.connect(verb); o.start(t); o2.start(t); o.stop(t + len + 0.1); o2.stop(t + len + 0.1); }
  return {
    init, get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('road-hole-sound', on ? '1' : '0'); } catch { /* ignore */ } if (master) master.gain.setTargetAtTime(on ? 0.9 : 0, ac.currentTime, 0.2); return on; },
    /** Wind and the occasional gull, and a single unresolved phrase that waits for the ball to drop. */
    room(mph) { init(); if (!ac || wind) return; const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const g = ac.createGain(); g.gain.value = 0.03 + mph * 0.0016;
      const lfo = ac.createOscillator(); lfo.frequency.value = 0.09; const lg = ac.createGain(); lg.gain.value = 0.02 + mph * 0.001; lfo.connect(lg); lg.connect(g.gain); s.connect(lp); lp.connect(g); g.connect(master); s.start(); lfo.start(); wind = { s, lfo };
      const phrase = [[62, 69], [60, 67], [62, 65], [57, 64]]; let i = 0;
      const tick = () => { if (!wind) return; const p = phrase[i++ % phrase.length]; note(p[0] - 12, 0, 0.03, 7); note(p[1], 0.5, 0.022, 6);
        if (Math.random() < 0.5) { const base = 1500 + Math.random() * 500; for (let k = 0; k < 3; k++) { const t = ac.currentTime + 2 + k * 0.32, o = ac.createOscillator(), gg = ac.createGain(); o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 0.7, t + 0.25); gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.012, t + 0.04); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); o.connect(gg); gg.connect(master); o.start(t); o.stop(t + 0.3); } }
        timer = setTimeout(tick, 9000 + Math.random() * 6000); };
      timer = setTimeout(tick, 2500); },
    quiet() { if (wind) { try { wind.s.stop(); wind.lfo.stop(); } catch { /* already stopped */ } wind = null; } clearTimeout(timer); },
    strike(p) { init(); noise(0.07, 'highpass', 2400, 0.6, 0.4 + 0.2 * p); noise(0.25, 'bandpass', 700 + 800 * p, 0.7, 0.08 * p, 0, 0.09); note(50, 0, 0.05, 0.25); },
    tap(p) { init(); noise(0.03, 'highpass', 3000, 0.5, 0.12 + 0.1 * p); note(74, 0, 0.03, 0.2); },
    land(s) { init(); if (s === 'sand') noise(0.3, 'bandpass', 1800, 0.4, 0.2); else noise(0.12, 'lowpass', s === 'road' ? 1400 : 600, 0.7, s === 'rough' ? 0.1 : 0.2); },
    scratch(onOff) { if (scratchG && ac) scratchG.gain.setTargetAtTime(onOff ? 0.012 : 0, ac.currentTime, 0.08); },
    /** The ball drops, and the phrase finally resolves. */
    cup() { init(); noise(0.14, 'lowpass', 520, 0.6, 0.3); note(62, 0.02, 0.03, 0.4); [38, 50, 57, 62, 66, 69].forEach((m, i) => note(m, 0.5 + i * 0.11, i === 0 ? 0.05 : 0.035, 8)); },
    gild() { init(); note(86, 0, 0.012, 1.2); },
  };
})();

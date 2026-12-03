/* Slither Spell — sound effects generated live with the WebAudio API (no audio files).
 * The audio context is only created after the first key press / click (browser rule).
 */
window.SS = window.SS || {};

SS.Sound = (function () {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ac() {
    if (!enabled) return null;
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      try { ctx = new C(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* One simple note with a soft attack/release envelope. */
  function tone(freq, dur, type, vol, delay, slideTo) {
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  /* Filtered noise burst, used for the "poof". */
  function noise(dur, vol, freq, delay) {
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 0.8;
    const g = c.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const SCALE = [523, 587, 659, 784, 880, 988, 1047, 1175, 1319];

  return {
    setEnabled(on) { enabled = !!on; if (!on && ctx) ctx.suspend(); if (on && ctx) ctx.resume(); },
    isEnabled() { return enabled; },
    unlock() { ac(); },
    /* Correct letter: climbs a happy scale as the word fills in. */
    correct(step) { tone(SCALE[Math.min(step, SCALE.length - 1)], 0.12, 'triangle', 0.22); },
    /* Wrong letter: a soft, low "bonk" — gentle, not scary. */
    wrong() { tone(220, 0.14, 'sine', 0.12, 0, 180); },
    poof() {
      noise(0.25, 0.35, 1800);
      tone(660, 0.1, 'square', 0.06, 0.02); tone(990, 0.12, 'square', 0.05, 0.08); tone(1320, 0.16, 'triangle', 0.08, 0.14);
    },
    hurt() { tone(330, 0.25, 'sawtooth', 0.07, 0, 160); },
    power() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.15, i * 0.07)); },
    boss() { tone(110, 0.5, 'sawtooth', 0.08, 0, 160); tone(165, 0.5, 'sawtooth', 0.06, 0.15, 220); },
    win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.12)); },
    click() { tone(880, 0.05, 'sine', 0.08); }
  };
})();

/* Optional read-aloud using the browser's built-in speech voices (works offline on most devices). */
SS.say = function (text) {
  try {
    if (!SS.P || !SS.P.settings.speak || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text === ' ' ? 'space' : text);
    u.rate = 0.85; u.pitch = 1.2;
    window.speechSynthesis.speak(u);
  } catch (e) { /* speech is a bonus; ignore failures */ }
};

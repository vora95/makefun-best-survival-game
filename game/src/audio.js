// Emberfall — sound, synthesized with WebAudio. No audio files, no network:
// every effect is an oscillator or a burst of filtered noise, made on the spot.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let fireNode = null;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }

  function noise(dur, vol = 0.1, freq = 800) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    chop() { noise(0.08, 0.16, 500); tone(140, 0.08, 'triangle', 0.1, -60); },
    pickup() { tone(660, 0.09, 'sine', 0.1); setTimeout(() => tone(880, 0.1, 'sine', 0.1), 60); },
    eat() { tone(320, 0.1, 'sine', 0.1, 120); },
    craft() { tone(392, 0.12, 'triangle', 0.12); setTimeout(() => tone(523, 0.14, 'triangle', 0.12), 90); },
    hurt() { tone(180, 0.25, 'sawtooth', 0.14, -90); noise(0.15, 0.12, 300); },
    wolfDie() { tone(220, 0.3, 'sawtooth', 0.1, -140); },
    howl() { tone(520, 0.9, 'sine', 0.05, 260); setTimeout(() => tone(780, 0.7, 'sine', 0.04, -200), 250); },
    fireStart() { noise(0.5, 0.14, 1200); tone(220, 0.3, 'triangle', 0.08, 110); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 130)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.1), i * 150)); },
    startFireLoop() {
      if (fireNode) return;
      const c = ensure(); if (!c) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      const g = c.createGain(); g.gain.value = muted ? 0 : 0.05;
      src.connect(f).connect(g).connect(c.destination);
      src.start();
      fireNode = { src, g };
    },
    setMuted(m) {
      muted = m;
      if (fireNode) fireNode.g.gain.value = muted ? 0 : 0.05;
    },
  };
}

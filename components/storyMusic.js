// Background music for the story: an original lo-fi loop synthesized live with
// the Web Audio API. No audio file, no licence, nothing to fetch (fits the CSP).

const BPM = 96;
const BEAT = 60 / BPM;
const STEP = BEAT / 2; // eighth notes
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Cmaj7 – G6 – Am7 – Fmaj7, two bars each (16 eighths per chord)
const CHORDS = [
  [48, [60, 64, 67, 71]],
  [43, [59, 62, 67, 64]],
  [45, [60, 64, 67, 69]],
  [41, [60, 65, 69, 64]],
];
const ARP = [0, 1, 2, 3, 2, 1, 3, 2];

export function createStoryMusic() {
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 2400;
  lp.connect(master); master.connect(ctx.destination);

  // short noise buffer for hats
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  const tone = (freq, t, dur, type, vol, attack = 0.01) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(lp);
    o.start(t); o.stop(t + dur + 0.05);
  };
  const kick = (t) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.35);
  };
  const hat = (t, vol) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  };

  let step = 0, next = 0, timer = null;
  const schedule = () => {
    while (next < ctx.currentTime + 0.2) {
      const [bass, notes] = CHORDS[Math.floor(step / 16) % CHORDS.length];
      const s = step % 16, t = next;
      if (s === 0) notes.forEach((n) => tone(hz(n), t, STEP * 16, 'triangle', 0.035, 0.4)); // pad
      if (s % 4 === 0) tone(hz(bass), t, STEP * 3, 'sine', 0.22);
      tone(hz(notes[ARP[s % 8]] + 12), t, STEP * 1.5, 'square', 0.018); // arp
      if (s % 4 === 0) kick(t);
      hat(t, s % 2 ? 0.04 : 0.02);
      step++; next += STEP;
    }
  };

  const fade = (v, sec) => {
    const n = ctx.currentTime;
    master.gain.cancelScheduledValues(n);
    master.gain.setValueAtTime(master.gain.value, n);
    master.gain.linearRampToValueAtTime(v, n + sec);
  };

  return {
    play() {
      if (ctx.state !== 'closed') ctx.resume().catch(() => {});
      if (!timer) { next = ctx.currentTime + 0.05; timer = setInterval(schedule, 50); schedule(); }
      fade(0.6, 0.8);
    },
    pause() {
      fade(0, 0.3);
      setTimeout(() => { if (master.gain.value < 0.01) { clearInterval(timer); timer = null; if (ctx.state !== 'closed') ctx.suspend().catch(() => {}); } }, 400);
    },
    close() { clearInterval(timer); timer = null; if (ctx.state !== 'closed') ctx.close().catch(() => {}); },
  };
}

/* audio.js — Realistic cricket sound synthesis via Web Audio API */
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let actx = null;

function ac() {
  if (!actx) actx = new AudioCtx();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}

// ── Core synthesis helpers ──────────────────────────────────

function noise(duration, vol = 0.4) {
  const a = ac();
  const size = Math.ceil(a.sampleRate * duration);
  const buf  = a.createBuffer(1, size, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  const src  = a.createBufferSource(); src.buffer = buf;
  const gain = a.createGain();
  gain.gain.setValueAtTime(vol, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + duration);
  src.connect(gain); gain.connect(a.destination); src.start();
}

function filteredNoise(duration, freq, q, vol = 0.5) {
  const a = ac();
  const size = Math.ceil(a.sampleRate * duration);
  const buf  = a.createBuffer(1, size, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  const src  = a.createBufferSource(); src.buffer = buf;
  const filt = a.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = freq; filt.Q.value = q;
  const gain = a.createGain();
  gain.gain.setValueAtTime(vol, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + duration);
  src.connect(filt); filt.connect(gain); gain.connect(a.destination); src.start();
}

function tone(freq, type, duration, vol = 0.3, delay = 0) {
  const a = ac();
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, a.currentTime + delay);
  gain.gain.linearRampToValueAtTime(vol, a.currentTime + delay + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + delay + duration);
  osc.connect(gain); gain.connect(a.destination);
  osc.start(a.currentTime + delay); osc.stop(a.currentTime + delay + duration + 0.01);
}

// ── REALISTIC BAT CRACK ─────────────────────────────────────
// Combines: percussive transient noise (impact) + wood resonance (body)
// + slight tonal "thwack" + optional crowd swell

function batCrack(power = 1.0) {
  // 1. Very sharp impact transient — broadband noise, ultra-short
  filteredNoise(0.018, 3500, 0.8, 0.9 * power);   // high crack
  filteredNoise(0.035, 1200, 1.2, 0.7 * power);   // mid body thud

  // 2. Wood resonance — two decaying tones (like hollow willow)
  tone(420,  'sine', 0.14, 0.35 * power, 0.002);  // fundamental wood tone
  tone(840,  'sine', 0.09, 0.2  * power, 0.002);  // 2nd harmonic
  tone(1680, 'sine', 0.06, 0.12 * power, 0.003);  // 3rd harmonic (brightness)

  // 3. Low thump (ball mass hitting bat)
  tone(120, 'sine', 0.08, 0.25 * power, 0.001);
}

function crowdCheer(loud = false) {
  const a = ac(); const vol = loud ? 0.35 : 0.2;
  for (let i = 0; i < 10; i++) {
    setTimeout(() => {
      const osc = a.createOscillator(); const g = a.createGain();
      osc.type = 'sine'; osc.frequency.value = 280 + Math.random() * 500;
      g.gain.setValueAtTime(vol * Math.random(), a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.35);
      osc.connect(g); g.connect(a.destination); osc.start(); osc.stop(a.currentTime + 0.35);
    }, i * 25 + Math.random() * 30);
  }
}

function sadGroan() {
  tone(220, 'sine', 0.55, 0.18);
  tone(180, 'sine', 0.45, 0.13, 0.05);
}

// ── PUBLIC SOUNDS ────────────────────────────────────────────
window.SFX = {
  ballBowled() {
    // Soft whoosh as ball leaves hand
    filteredNoise(0.12, 600, 2, 0.18);
    tone(180, 'sine', 0.2, 0.12);
  },
  hit6() {
    batCrack(1.2);
    setTimeout(() => crowdCheer(true), 80);
  },
  hit4() {
    batCrack(1.0);
    setTimeout(() => crowdCheer(false), 100);
  },
  hitRun() {
    batCrack(0.75);
  },
  miss() {
    tone(260, 'sine', 0.18, 0.2);
    tone(210, 'sine', 0.25, 0.14, 0.05);
  },
  perfect() {
    batCrack(1.3);
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 'sine', 0.22, 0.28), i * 55 + 60));
    setTimeout(() => crowdCheer(true), 120);
  },
  wicket() {
    // Stump rattle
    filteredNoise(0.06, 1800, 1.5, 0.7);
    filteredNoise(0.08, 800,  1.0, 0.5);
    tone(180, 'sawtooth', 0.4, 0.3);
    setTimeout(() => sadGroan(), 180);
  },
  gameOver() {
    [400, 340, 280, 220].forEach((f, i) => setTimeout(() => tone(f, 'sawtooth', 0.35, 0.25), i * 130));
  },
  buttonClick() { tone(600, 'sine', 0.08, 0.2); },
};

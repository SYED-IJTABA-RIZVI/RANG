// Synthesises the game's sound effects as 16-bit mono WAV files (no external assets needed).
// Design goals: soft and warm. Noise is low-passed, tones are pure sines with gentle attacks,
// and everything is quiet with a smooth fade-out so nothing clicks or sounds shrill.
// Run: node tools/make-sounds.js
const fs = require('fs');
const path = require('path');

// Sample rate (Hz) of the generated audio.
const SR = 22050;
const out = path.join(__dirname, '..', 'assets', 'sounds');
fs.mkdirSync(out, { recursive: true });

// Tiny deterministic random generator (LCG) so the noise, and thus the files, are identical each run.
let seed = 12345;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296) * 2 - 1;

/**
 * Render `seconds` of audio by calling fn(t) for every sample (t in seconds, result -1..1)
 * and write it as a 16-bit mono PCM WAV (44-byte RIFF header + samples).
 */
function wav(name, seconds, fn) {
  const n = Math.floor(seconds * SR);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  let lp = 0; // gentle master low-pass to take the edge off
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const fade = Math.min(1, (seconds - t) / 0.03); // 30 ms fade-out
    lp += (fn(t) - lp) * 0.55;
    const v = Math.max(-1, Math.min(1, lp * fade));
    buf.writeInt16LE(Math.round(v * 28000), 44 + i * 2);
  }
  fs.writeFileSync(path.join(out, name + '.wav'), buf);
}

// Basic building blocks: sine oscillator and an attack/decay envelope.
const TAU = Math.PI * 2;
const sine = (f, t) => Math.sin(TAU * f * t);
// attack (s) then exponential decay (time constant d)
const env = (t, a, d) => (t < 0 ? 0 : t < a ? Math.sin((t / a) * Math.PI * 0.5) : Math.exp(-(t - a) / d));

/** Low-passed noise burst: soft "paper" texture instead of harsh white noise. */
function softNoise(t0, attack, decay, amp, cutoff = 0.12) {
  let y = 0;
  return (t) => {
    const x = t - t0;
    if (x < 0 || x > attack + decay * 7) return 0;
    y += (rnd() - y) * cutoff;
    return y * amp * env(x, attack, decay);
  };
}

// ---- Card sounds ----------------------------------------------------------
{
  // Riffle: many soft flutters, denser in the middle, then a gentle settle
  const bursts = [];
  for (let i = 0; i < 60; i++) {
    const p = i / 60;
    const t = 0.05 + p * 1.0 + (Math.sin(i * 12.9898) * 0.5) * 0.008;
    bursts.push(softNoise(t, 0.004, 0.012, 0.9 * (0.4 + 0.6 * Math.sin(Math.PI * p)), 0.16));
  }
  const settle = softNoise(1.2, 0.01, 0.07, 1.1, 0.07);
  wav('shuffle', 1.55, (t) => {
    let s = settle(t);
    for (const b of bursts) s += b(t);
    return s * 0.55 + sine(110, t) * 0.02 * env(t - 1.2, 0.01, 0.1);
  });
}
{
  const b = softNoise(0, 0.006, 0.02, 1.0, 0.2);
  wav('deal', 0.12, (t) => b(t) * 0.55);
}
{
  // Card laid on the table: soft thump + a muted tap
  const b = softNoise(0, 0.004, 0.018, 1.0, 0.1);
  wav('play', 0.22, (t) => sine(130 - t * 180, t) * 0.38 * env(t, 0.006, 0.05) + b(t) * 0.35);
}

// ---- UI ------------------------------------------------------------------
wav('select', 0.09, (t) => sine(660, t) * 0.14 * env(t, 0.006, 0.025));
wav('turn', 0.3, (t) => (sine(587, t) * 0.14 + sine(880, t - 0.07) * 0.1) * env(t, 0.02, 0.09));
wav('error', 0.22, (t) => sine(190 - t * 100, t) * 0.25 * env(t, 0.012, 0.06));

// ---- Chimes (pure sine with a faint octave, soft attack) ------------------
const chime = (f, t, d, amp) => (sine(f, t) + 0.18 * sine(f * 2, t)) * env(t, 0.012, d) * amp;

wav('trump', 0.9, (t) => chime(392, t, 0.22, 0.2) + chime(588, t - 0.09, 0.2, 0.12));
wav('trickWin', 0.7, (t) => chime(523.25, t, 0.13, 0.2) + chime(659.25, t - 0.1, 0.2, 0.2));
wav('trickLose', 0.5, (t) => sine(247 - t * 40, t) * 0.22 * env(t, 0.02, 0.1));
wav('cut', 0.3, (t) => sine(220 - t * 220, t) * 0.3 * env(t, 0.008, 0.06) + softNoise(0, 0.004, 0.02, 0.5, 0.1)(t) * 0.3);

function arpeggio(name, notes, step, tail, amp = 0.17) {
  wav(name, notes.length * step + tail, (t) => {
    let s = 0;
    notes.forEach((f, i) => {
      s += chime(f, t - i * step, 0.22, amp);
    });
    return s;
  });
}
// pentatonic, so it never sounds sour
arpeggio('roundWin', [523.25, 659.25, 783.99, 1046.5], 0.13, 0.8);
arpeggio('roundLose', [392, 349.23, 293.66], 0.2, 0.7, 0.15);
arpeggio('matchWin', [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5], 0.14, 1.2);
arpeggio('matchLose', [392, 329.63, 261.63], 0.28, 1.0, 0.15);
console.log('sounds written to', out);

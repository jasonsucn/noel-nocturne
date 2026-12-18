import { randomSeed } from './geometry.js';

// The score is an original short phrase, synthesized as damped glass and brass partials.
export function createChimes() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx, master, dry, wet, score;
  let audible = false;
  function make() {
    ctx = new Audio();
    master = ctx.createGain(); dry = ctx.createGain(); wet = ctx.createGain();
    const reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 2.15);
    const impulse = ctx.createBuffer(2, len, ctx.sampleRate), rand = randomSeed(2412);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = .49 * last + .51 * (rand() * 2 - 1);
        data[i] = last * Math.pow(1 - i / len, 3.35) * .62;
      }
    }
    reverb.buffer = impulse;
    dry.gain.value = .76; wet.gain.value = .24; master.gain.value = 0;
    wet.connect(reverb); reverb.connect(master); dry.connect(master); master.connect(ctx.destination);
  }
  function note(midi, start, strength = .18, length = 1.44, pan = 0, voice = dry) {
    const pitch = 440 * 2 ** ((midi - 69) / 12);
    const spread = ctx.createStereoPanner(); spread.pan.value = pan;
    spread.connect(voice);
    if (voice === dry) spread.connect(wet);
    const partials = [[1, .66, 1], [2.01, .21, .56], [3.98, .052, .28], [6.02, .023, .11]];
    for (const [multiple, weight, damp] of partials) {
      const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
      oscillator.frequency.setValueAtTime(pitch * multiple, start);
      const tail = .13 + length * damp;
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(strength * weight, start + .012);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + tail);
      oscillator.connect(envelope); envelope.connect(spread);
      oscillator.start(start); oscillator.stop(start + tail + .02);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); if (multiple === 1) spread.disconnect(); };
    }
  }
  function stopScore() {
    if (score && ctx) {
      const now = ctx.currentTime;
      score.gain.cancelScheduledValues(now); score.gain.setTargetAtTime(0, now, .027);
      const prev = score;
      setTimeout(() => prev.disconnect(), 260);
      score = null;
    }
  }
  async function setEnabled(next, signal = true) {
    if (!Audio) return false;
    if (!next && !ctx) return false;
    if (!ctx) make();
    if (next) await ctx.resume();
    audible = next;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(next ? .52 : 0, now, .065);
    if (next && signal && ctx.state === 'running') note(79, now + .055, .113, .68, .11);
    if (!next) stopScore();
    return next && ctx.state === 'running';
  }
  function strike(still = false) {
    if (!audible || ctx.state !== 'running') return;
    stopScore();
    score = ctx.createGain(); score.connect(dry); score.connect(wet);
    const at = ctx.currentTime + .038;
    if (still) {
      [55, 62, 67, 71, 74, 79].forEach((midi, i) => note(midi, at + i * .045, .105 + i * .007, 1.6, (i - 2.5) * .12, score));
      return;
    }
    const rise = [[.00, 55], [.13, 62], [.36, 67], [.59, 69], [.77, 71], [1.03, 74], [1.23, 76], [1.46, 74], [1.68, 79], [1.93, 81], [2.24, 83], [2.54, 86], [2.86, 88]];
    rise.forEach(([t, midi], i) => note(midi, at + t, .095 + .007 * i, 1.0 + .074 * i, Math.sin(i * 1.31) * .42, score));
    [55, 62, 67, 71, 74, 81, 91].forEach((midi, i) => note(midi, at + 3.21 + .019 * i, .113 + .012 * (i % 3), 2.17, (i - 3) * .12, score));
    note(86, at + 3.77, .10, 1.54, .32, score);
    note(83, at + 4.28, .091, 1.68, -.26, score);
    note(79, at + 4.76, .079, 1.95, .06, score);
  }
  return { setEnabled, strike, available: !!Audio };
}

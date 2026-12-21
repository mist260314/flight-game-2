// EMBERWING — synthesised sound. No audio files: wingbeats, wind,
// chime motes on a pentatonic ladder, shrine chords, ash and rebirth.
export function createSound() {
  let ctx = null;
  let master = null;
  let windGain = null;
  let windFilter = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    // Looping filtered noise = wind; gain/filter follow airspeed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 480; windFilter.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0.0;
    src.connect(windFilter).connect(windGain).connect(master);
    src.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, freq) {
    if (!ensure()) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7, 1318.5];

  return {
    unlock() { ensure(); },
    setWind(speed, raining) {
      if (!ctx) return;
      const target = Math.min(0.22, speed / 420) + (raining ? 0.05 : 0);
      windGain.gain.setTargetAtTime(target, ctx.currentTime, 0.25);
      windFilter.frequency.setTargetAtTime(360 + speed * 9, ctx.currentTime, 0.25);
    },
    flap() { noiseBurst(0.16, 0.10, 700); },
    mote() { tone(1318.5, 0.18, 'sine', 0.07, 1760); },
    chime(note, chorus) {
      const idx = Math.min(PENTA.length - 1, Math.max(0, Math.round(note / 2)));
      tone(PENTA[idx], 0.7, 'sine', 0.16);
      tone(PENTA[idx] * 2, 0.4, 'sine', 0.05);
      if (chorus >= 3) tone(PENTA[idx] * 1.5, 0.6, 'triangle', 0.08, null, 0.06);
    },
    shrine() {
      [261.63, 329.63, 392.0, 523.25].forEach((f, i) => tone(f, 1.4, 'triangle', 0.14, null, i * 0.09));
      noiseBurst(0.5, 0.06, 2400);
    },
    rekindle() { tone(392, 0.5, 'triangle', 0.12, 587.33); noiseBurst(0.3, 0.05, 1800); },
    shard() { noiseBurst(0.22, 0.2, 3200); tone(196, 0.3, 'sawtooth', 0.08, 98); },
    rebirth() {
      noiseBurst(0.7, 0.16, 900);
      [196, 261.63, 392, 523.25, 783.99].forEach((f, i) => tone(f, 0.9, 'sine', 0.11, null, 0.15 + i * 0.11));
    },
    finish() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 1.2, 'triangle', 0.15, null, i * 0.13));
    },
    click() { tone(880, 0.08, 'triangle', 0.08); },
  };
}

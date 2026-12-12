// Synthesised sound for Tide Lantern. No audio files: short WebAudio tones
// for steps through shallow water, brass keys, chalk, and the tide gate.

export function createSoundKit() {
  let context = null;
  let enabled = true;

  function ensureContext() {
    if (!context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) context = new AudioCtor();
    }
    if (context && context.state === "suspended") context.resume();
    return context;
  }

  function tone(freq, seconds, type, volume, delay) {
    if (!enabled) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume || 0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      if (enabled) tone(660, 0.12, "sine", 0.06);
      return enabled;
    },
    step() { tone(180 + Math.random() * 60, 0.07, "triangle", 0.025); },
    bump() { tone(90, 0.12, "square", 0.04); },
    chalk() { tone(1200, 0.05, "sawtooth", 0.015); },
    key() {
      tone(880, 0.14, "sine", 0.09);
      tone(1318, 0.22, "sine", 0.09, 0.09);
    },
    oil() {
      tone(523, 0.12, "sine", 0.07);
      tone(784, 0.18, "sine", 0.07, 0.08);
    },
    hint() { tone(440, 0.3, "sine", 0.05); },
    locked() {
      tone(220, 0.14, "square", 0.05);
      tone(185, 0.2, "square", 0.05, 0.12);
    },
    gate() {
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.34, "sine", 0.09, i * 0.11));
    },
    flood() {
      tone(392, 0.4, "triangle", 0.08);
      tone(311, 0.55, "triangle", 0.08, 0.18);
      tone(233, 0.8, "triangle", 0.08, 0.4);
    },
  };
}

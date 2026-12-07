// Tiny WebAudio bleeps, synthesized in code — no sound files to load.
// Audio starts only after the first user gesture, as browsers require.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    thrust() { tone(70, 0.12, 'sawtooth', 0.02, 90); },
    scanTick() { tone(880, 0.07, 'sine', 0.05); },
    scanDone() { tone(520, 0.16, 'sine', 0.09, 1040); },
    discover() { tone(660, 0.12, 'triangle', 0.09); setTimeout(() => tone(990, 0.2, 'triangle', 0.09), 110); },
    alarm() { tone(220, 0.25, 'square', 0.05, 160); },
    dock() { tone(440, 0.1, 'sine', 0.07); setTimeout(() => tone(660, 0.14, 'sine', 0.07), 90); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.09), i * 130)); },
    lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sine', 0.08), i * 160)); },
  };
}

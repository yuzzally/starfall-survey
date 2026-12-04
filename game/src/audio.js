// STARFALL SURVEY — synthesised sound.
// One job: WebAudio bleeps and hums, all generated, no audio files. The
// engine hum follows thrust; scans, discoveries and docking get their own
// short phrases. M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let humOsc = null;
  let humGain = null;
  let humFilter = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    humOsc = ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 52;
    humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 240;
    humGain = ctx.createGain();
    humGain.gain.value = 0;
    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(ctx.destination);
    humOsc.start();
    return ctx;
  }

  function blip(freq, dur, type, vol, when = 0) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() {
      muted = !muted;
      if (humGain) humGain.gain.value = 0;
      return muted;
    },
    setThrust(on, speedFrac) {
      if (!ensure()) return;
      const target = muted || !on ? 0 : 0.045 + speedFrac * 0.05;
      humGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      humOsc.frequency.setTargetAtTime(48 + speedFrac * 46, ctx.currentTime, 0.1);
    },
    scanTick(progress) {
      blip(660 + progress * 500, 0.07, 'sine', 0.10);
    },
    discovery() {
      blip(523, 0.16, 'sine', 0.16);
      blip(659, 0.16, 'sine', 0.16, 0.11);
      blip(784, 0.3, 'sine', 0.18, 0.22);
      blip(1046, 0.4, 'sine', 0.12, 0.34);
    },
    refuel() { blip(880, 0.06, 'triangle', 0.05); },
    fuelEmpty() {
      blip(220, 0.2, 'square', 0.10);
      blip(165, 0.3, 'square', 0.10, 0.18);
    },
    launch() {
      blip(330, 0.12, 'sine', 0.14);
      blip(494, 0.12, 'sine', 0.14, 0.1);
      blip(659, 0.22, 'sine', 0.16, 0.2);
    },
    complete() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, 0.35, 'sine', 0.14, i * 0.13));
    },
    click() { blip(740, 0.05, 'sine', 0.08); },
  };
}

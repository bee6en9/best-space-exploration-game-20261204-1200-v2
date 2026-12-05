// Synthesized sound: no audio files, one lazy AudioContext created on
// the first user gesture (browsers block sound before that), a handful of
// short oscillator phrases — scan ping, discovery arpeggio, asteroid
// thud, purchase chime, win and lose — plus a low engine hum that follows
// the thrust key. Everything is quiet by design; the game must read
// perfectly silent too.
export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let engineOn = false;

  function ensure() {
    if (ctx !== null) return true;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      ctx = new AudioContextClass();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch (error) {
      return false;
    }
  }

  function tone(freq, duration, type = 'sine', volume = 0.5, when = 0, slideTo = null) {
    if (!ensure() || ctx.state === 'suspended') return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noise(duration, volume = 0.4, when = 0) {
    if (!ensure() || ctx.state === 'suspended') return;
    const start = ctx.currentTime + when;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    setThrust(on) {
      if (!ensure()) return;
      if (on && !engineOn) {
        engineOn = true;
        engineOsc = ctx.createOscillator();
        engineGain = ctx.createGain();
        engineOsc.type = 'sawtooth';
        engineOsc.frequency.value = 52;
        engineGain.gain.value = 0.05;
        engineOsc.connect(engineGain);
        engineGain.connect(master);
        engineOsc.start();
      } else if (!on && engineOn) {
        engineOn = false;
        try {
          engineGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.08);
          engineOsc.stop(ctx.currentTime + 0.1);
        } catch (error) { /* already stopped */ }
        engineOsc = null;
        engineGain = null;
      }
    },
    scan() {
      tone(880, 0.5, 'sine', 0.35, 0, 220);
    },
    discover() {
      tone(523.25, 0.16, 'sine', 0.4);
      tone(659.25, 0.16, 'sine', 0.4, 0.09);
      tone(783.99, 0.28, 'sine', 0.4, 0.18);
    },
    hit() {
      noise(0.18, 0.5);
      tone(90, 0.22, 'triangle', 0.5, 0, 45);
    },
    buy() {
      tone(987.77, 0.12, 'sine', 0.35);
      tone(1318.5, 0.2, 'sine', 0.35, 0.08);
    },
    dock() {
      tone(440, 0.14, 'sine', 0.3);
      tone(554.37, 0.2, 'sine', 0.3, 0.08);
    },
    warn() {
      tone(220, 0.18, 'square', 0.16, 0, 180);
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, 0.35, 'sine', 0.4, i * 0.13));
    },
    lose() {
      [392, 311.13, 233.08].forEach((freq, i) => tone(freq, 0.4, 'triangle', 0.35, i * 0.18));
    },
  };
}

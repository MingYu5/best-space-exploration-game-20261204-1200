// Sound, synthesized live with WebAudio: no audio files to ship. A scan
// ping, a two-note discovery chime, a dock clunk and a soft completion
// arpeggio. M toggles it; nothing plays until the player first interacts,
// as browsers require.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, at, dur, type, gain) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime + at);
    amp.gain.setValueAtTime(0.0001, ac.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(gain, ac.currentTime + at + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur + 0.05);
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    scan() {
      tone(880, 0, 0.35, 'sine', 0.12);
      tone(1320, 0.12, 0.3, 'sine', 0.08);
    },
    discovery() {
      tone(523.25, 0, 0.22, 'triangle', 0.14);
      tone(783.99, 0.14, 0.34, 'triangle', 0.14);
    },
    dock() {
      tone(196, 0, 0.18, 'square', 0.06);
    },
    complete() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.16, 0.4, 'triangle', 0.12));
    },
    stranded() {
      tone(220, 0, 0.6, 'sawtooth', 0.05);
      tone(174, 0.3, 0.8, 'sawtooth', 0.05);
    },
  };
}

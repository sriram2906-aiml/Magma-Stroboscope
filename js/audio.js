export function createAudio() {
  let context;

  function ensureContext() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(frequency, duration, type = 'sine', volume = 0.08, endFrequency = frequency) {
    const audio = ensureContext();
    if (!audio) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), audio.currentTime + duration);
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration + 0.02);
  }

  function noise(duration, volume, frequency) {
    const audio = ensureContext();
    if (!audio) return;
    const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start();
  }

  return {
    unlock: ensureContext,
    play(name) {
      if (!ensureContext()) return;
      if (name === 'shot') tone(950, 0.09, 'triangle', 0.055, 420);
      else if (name === 'flash') {
        tone(155, 0.27, 'sawtooth', 0.12, 45);
        tone(1200, 0.09, 'sine', 0.08, 250);
        noise(0.12, 0.055, 5000);
      } else if (name === 'lock') tone(115, 0.65, 'sine', 0.065, 82);
      else if (name === 'gust') noise(1.0, 0.055, 820);
      else if (name === 'crust') {
        noise(0.16, 0.04, 2600);
        tone(280, 0.13, 'triangle', 0.035, 130);
      } else if (name === 'hit' || name === 'fall') tone(170, 0.25, 'square', 0.07, 52);
      else if (name === 'hop') tone(270, 0.09, 'triangle', 0.028, 510);
      else if (name === 'win') {
        tone(440, 0.38, 'sine', 0.07, 660);
        window.setTimeout(() => tone(660, 0.5, 'sine', 0.06, 880), 130);
      } else if (name === 'lose') tone(310, 0.65, 'triangle', 0.06, 90);
    }
  };
}

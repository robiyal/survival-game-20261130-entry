// Synthesised sound — WebAudio oscillators only, no audio files, no network.
// Everything is quiet until the player first interacts (browser autoplay rule).
export function createAudio() {
  return { ctx: null, muted: false, master: null };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.22;
    audio.master.connect(audio.ctx.destination);
  } catch {
    return null;
  }
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensure(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function blip(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx || !audio.master) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  } catch {
    // Headless or blocked audio must never break the game.
  }
}

export function playSound(audio, name) {
  if (!audio.ctx) return; // silent until first interaction
  if (name === 'chop') blip(audio, 180, 0.09, 'square', 0.4, 90);
  else if (name === 'harvest') { blip(audio, 520, 0.12, 'sine', 0.5, 780); }
  else if (name === 'pickup') blip(audio, 660, 0.1, 'triangle', 0.45, 990);
  else if (name === 'craft') { blip(audio, 330, 0.1, 'triangle', 0.5); blip(audio, 495, 0.14, 'triangle', 0.4); }
  else if (name === 'hurt') blip(audio, 140, 0.25, 'sawtooth', 0.6, 70);
  else if (name === 'wraith') blip(audio, 90, 0.5, 'sawtooth', 0.35, 55);
  else if (name === 'dawn') { blip(audio, 523, 0.3, 'sine', 0.4); blip(audio, 784, 0.45, 'sine', 0.35); }
  else if (name === 'night') blip(audio, 110, 0.6, 'sine', 0.4, 65);
  else if (name === 'eat') blip(audio, 440, 0.08, 'sine', 0.4, 330);
  else if (name === 'fire') blip(audio, 220, 0.2, 'triangle', 0.3, 160);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}

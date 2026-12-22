const SOUND_KEY = "kt_turn_sound";
const TURN_TONES_HZ = [587, 784, 1175];
const TONE_GAP_S = 0.16;

let audio: AudioContext | null = null;
const clips = new Map<string, Promise<AudioBuffer>>();

export function isSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

/** Devuelve false si el navegador no dejó guardar la preferencia. */
export function saveSoundOn(on: boolean): boolean {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
    return true;
  } catch {
    return false;
  }
}

function openAudio(): AudioContext | null {
  const AudioCtx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  audio ??= new AudioCtx();
  if (audio.state !== "running") void audio.resume();
  return audio;
}

/** El navegador solo deja sonar tras un toque, y estos avisos llegan sin que nadie toque. */
export function unlockAudioOnTouch(): void {
  for (const event of ["pointerup", "touchend", "click", "keydown"]) {
    window.addEventListener(event, openAudio, { passive: true });
  }
}

export function playTurnChime(): void {
  const ctx = openAudio();
  if (!ctx) return;
  TURN_TONES_HZ.forEach((frequency, index) => {
    const last = index === TURN_TONES_HZ.length - 1;
    const at = ctx.currentTime + 0.02 + index * TONE_GAP_S;
    const end = at + (last ? 0.6 : 0.22);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(end);
  });
}

export function loadClip(url: string): Promise<AudioBuffer> | null {
  const ctx = openAudio();
  if (!ctx) return null;
  const known = clips.get(url);
  if (known) return known;
  const clip = fetch(url)
    .then((res) => res.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data));
  clips.set(url, clip);
  clip.catch(() => clips.delete(url));
  return clip;
}

export async function playClip(url: string): Promise<void> {
  if (!isSoundOn()) return;
  const buffer = await loadClip(url)?.catch(() => null);
  if (!buffer || audio?.state !== "running") return;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}

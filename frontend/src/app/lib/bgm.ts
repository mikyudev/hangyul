const BGM_URL = "/audio/cs-online-soundtrack.mp3";
const STORAGE_KEY = "easter-egg:bgm-on";
const DEFAULT_VOLUME = 0.35;

let audio: HTMLAudioElement | null = null;
const listeners = new Set<(playing: boolean) => void>();

function emit(playing: boolean) {
  listeners.forEach((listener) => listener(playing));
}

function getAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audio) {
    audio = new Audio(BGM_URL);
    audio.loop = true;
    audio.volume = DEFAULT_VOLUME;
    audio.preload = "auto";
    audio.addEventListener("play", () => emit(true));
    audio.addEventListener("pause", () => emit(false));
    audio.addEventListener("ended", () => emit(false));
  }
  return audio;
}

export function isBgmPlaying(): boolean {
  return Boolean(audio && !audio.paused);
}

export async function playBgm(): Promise<boolean> {
  const a = getAudio();
  if (!a) return false;
  try {
    await a.play();
    localStorage.setItem(STORAGE_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

export function pauseBgm(): void {
  const a = getAudio();
  if (!a) return;
  a.pause();
  localStorage.setItem(STORAGE_KEY, "0");
}

export async function toggleBgm(): Promise<boolean> {
  if (isBgmPlaying()) {
    pauseBgm();
    return false;
  }
  return playBgm();
}

export function subscribeBgm(listener: (playing: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

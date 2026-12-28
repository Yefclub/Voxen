const KEY = 'voxen:capture-sound';

export function soundEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export function setCaptureSound(enabled: boolean): boolean {
  try {
    if (enabled) localStorage.setItem(KEY, 'on');
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

/** Visual feedback remains authoritative when the device blocks playback. */
export function playCaptureComplete(): void {
  if (!soundEnabled() || document.visibilityState !== 'visible') return;
  try {
    const cue = new Audio('/sounds/capture-complete.wav');
    cue.volume = 0.45;
    void cue.play().catch(() => undefined);
  } catch {
    // Browsers may disable media APIs entirely.
  }
}

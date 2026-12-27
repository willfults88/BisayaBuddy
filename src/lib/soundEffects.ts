let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  frequency: number,
  duration: number,
  startOffset: number,
  type: OscillatorType = "sine",
  volume = 0.08
) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;

  const now = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrectSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.14, 0, "triangle", 0.09); // C5
  playTone(659.25, 0.18, 0.09, "triangle", 0.09); // E5
}

export function playGentleRetrySound(enabled: boolean) {
  if (!enabled) return;
  playTone(293.66, 0.14, 0, "sine", 0.07); // D4
  playTone(246.94, 0.2, 0.1, "sine", 0.06); // B3
}

export function playLessonCompleteSound(enabled: boolean) {
  if (!enabled) return;
  playTone(523.25, 0.15, 0, "triangle", 0.09); // C5
  playTone(659.25, 0.15, 0.1, "triangle", 0.09); // E5
  playTone(783.99, 0.15, 0.2, "triangle", 0.09); // G5
  playTone(1046.5, 0.35, 0.31, "triangle", 0.1); // C6
}

export function playTapSound(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0.06, 0, "sine", 0.035);
}

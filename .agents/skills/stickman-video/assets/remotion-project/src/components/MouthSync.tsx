import type { WordTimestamp } from "../types/scene";

/**
 * Simple deterministic 2-state (open/closed with smooth transition) mouth openness [0..1]
 * driven by word timestamp spans rather than full phoneme lip-sync.
 */
export function getMouthOpenness(words: WordTimestamp[], currentSec: number): number {
  for (const w of words) {
    if (currentSec >= w.startSec && currentSec <= w.endSec) {
      const span = Math.max(0.06, w.endSec - w.startSec);
      const localProgress = (currentSec - w.startSec) / span;
      // 1-2 mouth beats per word depending on duration
      const beats = span > 0.35 ? 2 : 1;
      const openWave = Math.sin(localProgress * Math.PI * beats);
      return Math.max(0.15, Math.abs(openWave));
    }
  }
  return 0;
}

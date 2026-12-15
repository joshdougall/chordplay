import { cueIndexAtFraction, type ChordCue } from "@/lib/playback/sheet-map";

/** The chord sounding now, and the next one to set up. */
export function standChords(
  fraction: number,
  cues: ChordCue[]
): { chord: string | null; nextChord: string | null } {
  const idx = cueIndexAtFraction(fraction, cues);
  if (idx < 0) return { chord: null, nextChord: null };
  return {
    chord: cues[idx]?.name ?? null,
    nextChord: cues[idx + 1]?.name ?? null,
  };
}

/** m:ss for the stand clock. Playback position only. It never seeks. */
export function formatStandClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

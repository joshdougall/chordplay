import { describe, it, expect } from "vitest";
import { formatStandClock, standChords } from "@/lib/playback/stand";
import type { ChordCue } from "@/lib/playback/sheet-map";

const cues: ChordCue[] = [
  { name: "Bm", fraction: 0 },
  { name: "A", fraction: 0.25 },
  { name: "D", fraction: 0.5 },
];

describe("standChords", () => {
  it("names the chord at this point in the song and the one after it", () => {
    expect(standChords(0.3, cues)).toEqual({ chord: "A", nextChord: "D" });
  });

  it("has no next chord on the last cue", () => {
    expect(standChords(0.9, cues)).toEqual({ chord: "D", nextChord: null });
  });

  it("returns nothing when the sheet has no chords", () => {
    expect(standChords(0.2, [])).toEqual({ chord: null, nextChord: null });
  });
});

describe("formatStandClock", () => {
  it("formats a position as m:ss and clamps negatives", () => {
    expect(formatStandClock(25_000)).toBe("0:25");
    expect(formatStandClock(186_000)).toBe("3:06");
    expect(formatStandClock(-10)).toBe("0:00");
  });
});

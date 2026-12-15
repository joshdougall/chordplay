"use client";

import { useEffect, useRef, useState } from "react";
import { ChordDiagram } from "@/components/ChordDiagram";
import type { PlaybackClock } from "@/hooks/usePlaybackClock";
import type { LiveSheetMap } from "@/lib/playback/sheet-lines";
import { unitIndexAtFraction, type ChordCue } from "@/lib/playback/sheet-map";
import { formatStandClock, standChords } from "@/lib/playback/stand";

type SheetState = "loading" | "ready" | "missing";

/**
 * One chord, the line being sung, the next chord. Nothing else.
 * The sheet stays mounted underneath so the playback map can keep measuring it.
 */
export function MusicStand({
  title,
  artist,
  clock,
  durationMs,
  isPlaying,
  cues,
  map,
  sheet,
  onTools,
}: {
  title: string;
  artist: string;
  clock: PlaybackClock | null;
  durationMs: number;
  isPlaying: boolean;
  cues: ChordCue[];
  map: LiveSheetMap | null;
  sheet: SheetState;
  onTools: () => void;
}) {
  const timeRef = useRef<HTMLSpanElement>(null);
  const [chord, setChord] = useState<string | null>(null);
  const [nextChord, setNextChord] = useState<string | null>(null);
  const [line, setLine] = useState("");
  const [nextLine, setNextLine] = useState("");

  useEffect(() => {
    let raf = 0;
    const painted = { key: "" };

    const readLine = (el: HTMLElement | undefined): string => {
      if (!el) return "";
      const copy = el.cloneNode(true) as HTMLElement;
      copy.querySelectorAll(".chord").forEach(node => node.remove());
      return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
    };

    const step = () => {
      const ms = clock && durationMs > 0 ? clock.getProgressMs() : 0;
      if (timeRef.current) timeRef.current.textContent = formatStandClock(ms);
      const fraction = durationMs > 0 ? ms / durationMs : 0;
      const names = standChords(fraction, cues);
      const unit = map ? unitIndexAtFraction(fraction, map) : -1;
      const lyric = unit >= 0 ? readLine(map?.unitElements[unit]) : "";
      const upcoming = unit >= 0 ? readLine(map?.unitElements[unit + 1]) : "";
      const key = `${names.chord ?? ""}|${names.nextChord ?? ""}|${lyric}|${upcoming}`;
      if (key !== painted.key) {
        painted.key = key;
        setChord(names.chord);
        setNextChord(names.nextChord);
        setLine(lyric);
        setNextLine(upcoming);
      }
      if (isPlaying) raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [clock, cues, map, durationMs, isPlaying]);

  return (
    <section
      aria-label="Music stand"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        backgroundColor: "var(--bg)",
        color: "var(--ink)",
        display: "flex",
        flexDirection: "column",
        padding: "1.25rem 1.75rem 2rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: "1rem" }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: "0.95rem", color: "var(--ink-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {title}
            <span style={{ color: "var(--ink-faint)" }}> · {artist}</span>
          </div>
        </div>
        <span ref={timeRef} style={{ fontVariantNumeric: "tabular-nums", color: "var(--ink-faint)", fontSize: "0.95rem" }}>0:00</span>
        <button
          type="button"
          onClick={onTools}
          style={{ color: "var(--ink-faint)", fontSize: "0.85rem", background: "none", border: "none", cursor: "pointer" }}
        >
          Tools
        </button>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1.25rem", textAlign: "center" }}>
        {sheet === "missing" ? (
          <p style={{ fontFamily: "var(--font-lora), Georgia, serif", fontSize: "1.75rem", color: "var(--ink-muted)", maxWidth: "28rem" }}>
            No sheet for this one.
          </p>
        ) : (
          <>
            {chord && (
              <div style={{ fontSize: "clamp(3.5rem, 8vw, 6.5rem)", lineHeight: 0.95, color: "var(--accent)", fontWeight: 600 }}>
                {chord}
              </div>
            )}
            {chord && <ChordDiagram name={chord} size="lg" />}
            {line && (
              <p style={{ fontFamily: "var(--font-lora), Georgia, serif", fontSize: "clamp(1.5rem, 3vw, 2.15rem)", lineHeight: 1.35, maxWidth: "40rem", margin: 0 }}>
                {line}
              </p>
            )}
            {nextLine && nextLine !== line && (
              <p style={{ fontFamily: "var(--font-lora), Georgia, serif", fontSize: "1.15rem", color: "var(--ink-faint)", maxWidth: "40rem", margin: 0 }}>
                {nextLine}
              </p>
            )}
            {nextChord && nextChord !== chord && (
              <div style={{ color: "var(--ink-muted)", fontSize: "1.35rem" }}>
                then {nextChord}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

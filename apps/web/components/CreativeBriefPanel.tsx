"use client";
import { useState } from "react";
import type { CreativeBrief } from "../lib/team";
import s from "./StudioTools.module.css";

export function DirectionSummary({ brief }: { brief: CreativeBrief }) {
  return (
    <p>
      Creative brief · {brief.tone} · {brief.latitude} · {brief.max_words} words
      maximum{brief.include && " · Include “" + brief.include + "”"}
      {brief.exclude && " · Avoid “" + brief.exclude + "”"}
    </p>
  );
}
export function CreativeBriefPanel({
  title,
  pages,
  disabled,
  run,
}: {
  title: string;
  pages: boolean;
  disabled: boolean;
  run: (brief: CreativeBrief) => void;
}) {
  const [brief, set] = useState<CreativeBrief>({
    tone: "Direct",
    latitude: "Balanced",
    max_words: pages ? 80 : 250,
    include: "",
    exclude: "",
  });
  const conflict =
    brief.exclude.trim() &&
    brief.include.toLowerCase().includes(brief.exclude.trim().toLowerCase());
  return (
    <details className={s.brief}>
      <summary>Direct one model draft</summary>
      <div className={s.fields}>
        <label>
          Tone
          <select
            value={brief.tone}
            onChange={(e) =>
              set({ ...brief, tone: e.target.value as CreativeBrief["tone"] })
            }
          >
            {["Direct", "Reassuring", "Editorial", "Playful"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Creative freedom
          <select
            value={brief.latitude}
            onChange={(e) =>
              set({
                ...brief,
                latitude: e.target.value as CreativeBrief["latitude"],
              })
            }
          >
            {["Conservative", "Balanced", "Exploratory"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Include at least once
          <input
            maxLength={100}
            value={brief.include}
            onChange={(e) => set({ ...brief, include: e.target.value })}
          />
        </label>
        <label>
          Avoid throughout
          <input
            maxLength={100}
            value={brief.exclude}
            onChange={(e) => set({ ...brief, exclude: e.target.value })}
          />
        </label>
        <label>
          Maximum words {pages ? "per page" : "in draft"}
          <input
            type="number"
            min={10}
            max={1000}
            value={brief.max_words || ""}
            onChange={(e) =>
              set({ ...brief, max_words: Number(e.target.value) })
            }
          />
        </label>
      </div>
      <small>
        {brief.latitude === "Conservative"
          ? "Stay close to approved language."
          : brief.latitude === "Balanced"
            ? "Allow rephrasing within the approved direction."
            : "Explore new framing while preserving approved facts."}{" "}
        Tone and freedom guide the model. The wording and length checks block
        approval until satisfied.
      </small>
      {conflict && (
        <p role="alert">Required wording contains the excluded phrase.</p>
      )}
      <button
        type="button"
        className="btn"
        disabled={
          disabled ||
          !!conflict ||
          !Number.isInteger(brief.max_words) ||
          brief.max_words < 10 ||
          brief.max_words > 1000
        }
        onClick={() => run(brief)}
      >
        Generate {title} only
      </button>
    </details>
  );
}

"use client";
import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { chapters, guideDuration, playbackPosition } from "./guidedPlayback";
import { timecode } from "./GuidedDemo";
import { forecast, type Run } from "../lib/agency";
import { discover } from "../lib/portfolio";
import css from "./Executive.module.css";

type View = "Portfolio" | "Simulation" | "Evidence" | "Execution" | "History";
export function AgencyGuide({
  run,
  visit,
  close,
}: {
  run: Run;
  visit: (view: View) => void;
  close: () => void;
}) {
  const [seconds, seek] = useState(0),
    [playing, play] = useState(
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const pos = playbackPosition(seconds),
    p = run.project,
    d = discover(p),
    plan = forecast(run);
  const revision = forecast({ ...run, rework: run.rework + 4 });
  const scenes: [View, string, string][] = [
    [
      "Portfolio",
      "Spot the risk",
      `${p.client} is due ${p.requested}. Compare that with ${plan.date}, the current feasible date.`,
    ],
    [
      "Evidence",
      "Trace the handoff",
      `${d.owner} owns delivery. Brand confirmation took ${d.wait} elapsed hours. Inspect the paired records below.`,
    ],
    [
      "Simulation",
      "Test the deadline",
      `Serial delivery ends ${forecast(run, true).date}. Compare the critical tasks and try a shorter approval window.`,
    ],
    [
      "Execution",
      "Prepare the package",
      "Generate a brief, then approve scope to unlock cost, positioning and sitemap. Review each branch. The tour never approves for you.",
    ],
    [
      "Execution",
      "Change positioning",
      `Edit an approved version. A revision would move the estimate from ${plan.elapsed} to ${revision.elapsed} work hours and reopen cost. The sitemap stays current.`,
    ],
    [
      "History",
      "Verify the decision",
      "Inspect saved decisions and failures. Review email, client sign-off and the launch checklist before approving a sandbox release.",
    ],
  ];
  const [view, title, body] = scenes[pos.index];
  useEffect(() => {
    visit(view);
  }, [view]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => seek((t) => Math.min(guideDuration, t + 1)),
      1000,
    );
    const stop = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [playing]);
  useEffect(() => {
    if (pos.ended) play(false);
  }, [pos.ended]);
  return (
    <section className={css.guide} aria-label="Agency walkthrough">
      <div className={css.bar}>
        <h3>
          {pos.index + 1} / {chapters.length} · {title}
        </h3>
        <div className={css.buttons}>
          <code>
            {timecode(seconds)} / {timecode(guideDuration)}
          </code>
          <button
            className="btn"
            aria-label="Reset walkthrough"
            onClick={() => {
              play(false);
              seek(0);
              visit("Portfolio");
            }}
          >
            <RotateCcw size={14} />
          </button>
          <button
            className="btn"
            aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
            onClick={() => {
              if (pos.ended) seek(0);
              play(!playing);
            }}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            className="btn"
            aria-label="Close walkthrough"
            onClick={close}
          >
            <X size={14} />
          </button>
        </div>
      </div>
      <p>{body}</p>
      <div
        className={css.buttons}
        role="group"
        aria-label="Walkthrough chapters"
      >
        {scenes.map(([, label], i) => (
          <button
            key={label}
            aria-pressed={i === pos.index}
            className={i === pos.index ? "btn primary" : "btn"}
            onClick={() => {
              play(false);
              seek(chapters[i].start);
              visit(scenes[i][0]);
            }}
          >
            {i + 1} · {label}
          </button>
        ))}
      </div>
      <small>
        Choose a chapter to pause and try it. Reset rewinds the guide and keeps
        your saved work.
      </small>
      <input
        type="range"
        aria-label="Walkthrough time"
        max={guideDuration}
        value={seconds}
        onChange={(e) => {
          play(false);
          seek(Number(e.target.value));
        }}
      />
    </section>
  );
}

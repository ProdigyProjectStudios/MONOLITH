"use client";
import { useState } from "react";
import { Check, ListOrdered, LockKeyhole } from "lucide-react";
import { type Desk } from "../lib/team";
import { work, type Visit } from "../lib/teamWork";
import s from "./Specialist.module.css";

export function SpecialistPath({
  desk,
  selected,
  visit,
}: {
  desk: Desk;
  selected: string;
  visit: Visit;
}) {
  const { team, p } = desk;
  const [expanded, expand] = useState(false);
  const [inspect, set] = useState("");
  const tasks = Object.keys(team.steps).map((k) => work(team, p, k));
  const active =
    tasks.find((t) => t.key === inspect) ??
    tasks.find((t) => t.key === selected)!;
  return (
    <div className={s.path} role="group" aria-label="Production sequence">
      <div className={s.line}>
        <span>
          <b>
            {tasks.filter((t) => t.state === "approved").length} /{" "}
            {tasks.length}
          </b>{" "}
          approved
        </span>
        <span className={s.preview}>
          {active.title} · {active.status}
        </span>
        <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
          <ListOrdered size={15} />
          {expanded ? "Collapse stages" : "All stages"}
        </button>
      </div>
      <div
        className={s.stages}
        data-expanded={expanded}
        onMouseLeave={() => set("")}
      >
        {tasks.map((t, i) => (
          <button
            key={t.key}
            aria-label={t.title + " · " + t.status}
            title={t.title + " · " + t.status}
            data-state={t.state}
            aria-pressed={t.key === selected}
            onFocus={() => set(t.key)}
            onBlur={() => set("")}
            onMouseEnter={() => set(t.key)}
            onClick={() => {
              expand(false);
              set("");
              visit(t.target);
            }}
          >
            <i>
              {t.state === "approved" ? (
                <Check size={14} />
              ) : t.state === "blocked" && expanded ? (
                <LockKeyhole size={13} />
              ) : (
                String(i + 1).padStart(2, "0")
              )}
            </i>
            {expanded && (
              <span>
                {t.title}
                <small>{t.status}</small>
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function RevisionCompare({
  previous,
  current,
  version,
  dirty,
}: {
  previous?: string;
  current: string;
  version: number;
  dirty: boolean;
}) {
  if (previous === undefined) return null;
  const a = previous.split("\n"),
    b = current.split("\n");
  const indices = Array.from(
    { length: Math.max(a.length, b.length) },
    (_, i) => i,
  ).filter((i) => a[i] !== b[i]);
  return (
    <details className={s.compare}>
      <summary>
        Compare with v{dirty ? version : version - 1} ·{" "}
        {indices.length
          ? indices.length + " changed line positions"
          : "identical text"}
      </summary>
      {indices.map((i) => (
        <div key={i}>
          <small>Line {i + 1}</small>
          {a[i] !== undefined && <del>{a[i]}</del>}
          {b[i] !== undefined && <ins>{b[i]}</ins>}
        </div>
      ))}
    </details>
  );
}

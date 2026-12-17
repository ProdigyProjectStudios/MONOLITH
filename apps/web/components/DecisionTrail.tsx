"use client";
import { useState } from "react";
import {
  BookOpenCheck,
  Check,
  ChevronDown,
  FilePenLine,
  Scale,
  FlaskConical,
  ChartNoAxesCombined,
  X,
} from "lucide-react";
import {
  type Entry,
  type Inputs,
  forecast,
  money,
  fmt,
} from "../lib/solutions";
import c from "./Discovery.module.css";
import d from "./DecisionTrail.module.css";

const stages = [
  {
    kind: "proposed",
    title: "Proposal",
    icon: FilePenLine,
    description:
      "Name an owner and record the rationale. Saving freezes the evidence, design and cost assumptions for this version.",
  },
  {
    kind: "approved",
    title: "Approval",
    icon: BookOpenCheck,
    description:
      "A reviewer checks the saved blueprint against the current evidence and records a reason. Approval unlocks the implementation brief. Release requires separate authorisation.",
  },
  {
    kind: "pilot",
    title: "Pilot",
    icon: FlaskConical,
    description:
      "Record the authorised pilot start. Keep a manual fallback and a sample of comparable work.",
  },
  {
    kind: "measured",
    title: "Outcomes",
    icon: ChartNoAxesCombined,
    description:
      "Compare active minutes before and after the pilot for the same volume and period. Count waiting time separately.",
  },
  {
    kind: "reconciled",
    title: "Finance",
    icon: Scale,
    description:
      "A different reviewer records matched baseline spend, actual running costs, implementation paid and a ledger reference.",
  },
];
export function DecisionTrail({ history }: { history: Entry[] }) {
  const latest = history.at(-1);
  const [open, setOpen] = useState<number>();
  const rejected = latest?.kind === "rejected";
  const entries = stages.map(({ kind }) =>
    history.find(
      (x) =>
        x.version === latest?.version &&
        (x.kind === kind || (kind === "approved" && x.kind === "rejected")),
    ),
  );
  const next = rejected ? -1 : entries.findIndex((e) => !e);
  const entry = open === undefined ? undefined : entries[open];
  return (
    <section className={d.progress} aria-label="Implementation status">
      <div className={d.route}>
        {stages.map(({ title, icon: Icon }, i) => {
          const step = entries[i],
            blocked = step?.kind === "rejected";
          return (
            <button
              key={title}
              aria-expanded={open === i}
              aria-current={i === next ? "step" : undefined}
              data-recorded={!!step}
              data-denied={blocked}
              onClick={() => setOpen(i === open ? undefined : i)}
            >
              <i>
                {blocked ? (
                  <X size={17} />
                ) : step ? (
                  <Check size={17} />
                ) : (
                  <Icon size={17} />
                )}
              </i>
              <span>
                {title}
                <small>
                  {blocked
                    ? "Rejected"
                    : step
                      ? step.at.slice(0, 10)
                      : next === i
                        ? "Next"
                        : "Pending"}
                </small>
              </span>
              <ChevronDown size={14} />
            </button>
          );
        })}
      </div>
      {open !== undefined && (
        <div className={d.message}>
          <strong>
            {stages[open].title}{" "}
            {entry
              ? " · v" +
                entry.version +
                " · " +
                entry.kind +
                " · " +
                entry.actor
              : ""}
          </strong>
          <p>{entry ? entry.note : stages[open].description}</p>
          {entry && <small>{entry.at}</small>}
        </div>
      )}
    </section>
  );
}

export function ProposalCover({
  title,
  a,
  version,
  source,
}: {
  title: string;
  a: Inputs;
  version?: number;
  source: string;
}) {
  const projected = forecast(a);
  return (
    <div className={d.cover}>
      <div className={d.seal} aria-hidden="true">
        <svg viewBox="-110 -110 220 220">
          {Array.from({ length: 42 }, (_, i) => (
            <ellipse
              key={i}
              rx="100"
              ry="62"
              stroke="currentColor"
              fill="none"
              strokeWidth=".65"
              transform={"rotate(" + (i * 180) / 42 + ")"}
            />
          ))}
          <circle
            r="56"
            fill="none"
            stroke="currentColor"
            strokeDasharray="1 3"
            strokeWidth="3"
          />
          <circle
            r="49"
            fill="#061a17"
            stroke="currentColor"
            strokeOpacity=".6"
          />
        </svg>
        <b>{version ? "V" + String(version).padStart(2, "0") : "—"}</b>
      </div>
      <div className={c.kicker}>Working proposal · {source}</div>
      <h2>{title}</h2>
      <span>Simulated five-year net</span>
      <strong data-loss={projected.years[5] < 0}>
        {money(projected.years[5])}
      </strong>
      <div className={d.totals}>
        <span>
          Build<b>{money(a.build)}</b>
        </span>
        <span>
          Net / year<b>{money(projected.net)}</b>
        </span>
        <span>
          Capacity / year<b>{fmt(projected.hours, 1)}h</b>
        </span>
      </div>
    </div>
  );
}

export function Outcome({ entry }: { entry: Entry }) {
  if (entry.expected === undefined || entry.hours === undefined) return null;
  const peak = Math.max(Math.abs(entry.expected), Math.abs(entry.hours), 0.001);
  return (
    <div className={d.outcome}>
      <div className={c.kicker}>
        Matched volume · {fmt(entry.volume ?? 0)} occurrences
      </div>
      {[entry.expected, entry.hours].map((n, i) => (
        <div className={d.bar} key={i}>
          <span>{i ? "Reported" : "Projected"}</span>
          <div>
            <i
              data-loss={n < 0}
              style={{ width: (100 * Math.abs(n)) / peak + "%" }}
            />
          </div>
          <b>{fmt(n, 1)}h</b>
        </div>
      ))}
      <small>
        {entry.hours < 0 ? "Active effort increased. " : ""}Capacity is separate
        from cash savings.
      </small>
    </div>
  );
}

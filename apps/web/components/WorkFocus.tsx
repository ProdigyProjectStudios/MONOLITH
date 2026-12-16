"use client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
} from "lucide-react";
import { handoffs, type Target, type Work } from "../lib/teamWork";
import type { Team } from "../lib/team";
import s from "./Operations.module.css";

function Routes({ count, incoming }: { count: number; incoming: boolean }) {
  return (
    <svg
      className={s.routes}
      aria-hidden="true"
      viewBox="0 0 280 200"
      preserveAspectRatio="none"
      data-incoming={incoming}
    >
      {Array.from({ length: count }, (_, i) => {
        const y = (200 * (i + 0.5)) / count;
        return (
          <g key={i}>
            {Array.from({ length: 13 }, (_, j) => {
              const bend = (j - 6) * 4;
              return (
                <path
                  key={j}
                  d={`M0 100 C95 ${100 + bend} 156 ${y + bend} 279 ${y}`}
                />
              );
            })}
            <path className={s.trace} d={`M0 100 C95 100 156 ${y} 279 ${y}`} />
          </g>
        );
      })}
    </svg>
  );
}
export function WorkFocus({
  team,
  rows,
  visit,
}: {
  team: Team;
  rows: Work[];
  visit: (to: Target, from: Work) => void;
}) {
  const [offset, setOffset] = useState(() => {
    const focus = history.state?.workFocus;
    return Math.max(
      0,
      rows.findIndex((x) => x.p.id === focus?.project && x.key === focus?.step),
    );
  });
  const index = offset % rows.length;
  const w = rows[index];
  const { p } = w;
  const { incoming, links } = handoffs(team, w);
  const wait = p.commercial.waits.find(
    (t) => t.step === w.key && t.result === "open",
  );
  const plan = team.schedule.plans[p.id];
  const due = !plan.delivered && plan.late > 0;
  const version = p.nodes[w.key].versions.at(-1);
  return (
    <section
      className={s.focus}
      aria-label="Work spotlight"
      data-warm={
        due || ["qa", "failed", "expired", "rejected"].includes(w.state)
      }
    >
      <header>
        <span className={s.eyebrow}>
          In focus · {w.status}
          {version ? " · v" + version.version : ""}
        </span>
        {rows.length > 1 && (
          <div className={s.pager}>
            <button
              aria-label="Previous task"
              onClick={() => setOffset((index + rows.length - 1) % rows.length)}
            >
              <ChevronLeft size={16} />
            </button>
            {index + 1} / {rows.length}
            <button
              aria-label="Next task"
              onClick={() => setOffset((index + 1) % rows.length)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </header>
      <div className={s.flow} key={p.id + w.key}>
        <div className={s.subject} aria-live="polite">
          <p>
            {p.name} {due && <b> · {plan.late}d late forecast</b>}
          </p>
          <h3>{w.title}</h3>
          <p>
            {w.assignee || "Unassigned"} · due {p.deadline}
          </p>
          {wait && (
            <p className={s.wait}>
              <Clock3 size={15} />{" "}
              {wait.hours < 0.1 ? "<0.1" : Number(wait.hours.toFixed(1))} h
              awaiting review
            </p>
          )}
          <button
            className="btn primary"
            onClick={() => visit(w.target, w)}
            aria-label={w.action + " task · " + w.title + " · " + p.name}
          >
            {w.action} {w.title}
            <ArrowRight size={15} />
          </button>
        </div>
        {links.length > 0 ? (
          <div className={s.links}>
            <span className={s.eyebrow}>
              {incoming ? "Waiting for" : "Depends on this step"} ·{" "}
              {links.length}
            </span>
            <div className={s.branches}>
              <Routes count={links.length} incoming={incoming} />
              {links.map((x) => {
                const others = x.blockers.filter(
                  (b) => b.p.id !== p.id || b.key !== w.key,
                );
                return (
                  <button
                    key={x.p.id + x.key}
                    aria-label={
                      "Inspect handoff · " + x.title + " · " + x.p.name
                    }
                    onClick={() => visit(x.target, w)}
                  >
                    <span>
                      {x.p.id !== p.id ? x.p.name + " / " : ""}
                      {x.title}
                      <small>
                        {!incoming && others.length
                          ? "Also needs " +
                            others.map((b) => team.steps[b.key][0]).join(", ")
                          : x.status + " · " + (x.assignee || "Unassigned")}
                      </small>
                    </span>
                    <ArrowUpRight size={16} />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className={s.last}>
            <span className={s.eyebrow}>End of workflow</span>
            <p>
              {plan.delivered
                ? "Release authorised"
                : "Forecast release · " + plan.eta}
            </p>
            <button
              onClick={() => visit({ view: "History", project: p.id }, w)}
            >
              Inspect decisions <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

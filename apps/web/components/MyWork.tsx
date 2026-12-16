"use client";
import { ArrowRight } from "lucide-react";
import { type Team, when } from "../lib/team";
import {
  type Target,
  type Visit,
  type Work,
  items,
  practices,
  ranked,
} from "../lib/teamWork";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

export function MyWork({
  team,
  target,
  visit,
}: {
  team: Team;
  target: Target;
  visit: Visit;
}) {
  const me = team.identity;
  const writer = me.permissions.includes("sources:write");
  const reviewer = me.permissions.includes("decisions:approve");
  const projects = ranked(team);
  const discipline = practices.find((x) => x.name === target.specialty);
  const all = projects
    .flatMap((p) => items(team, p))
    .filter((w) => !discipline || discipline === w.practice);
  const filters: Record<string, (w: Work) => boolean> = {
    ...(writer
      ? { Mine: (w: Work) => w.assignee === me.actor && w.state !== "approved" }
      : {}),
    Ready: (w) => w.state === "ready",
    Reviews: (w) => w.state === "review",
    Blocked: (w) =>
      ["blocked", "qa", "failed", "expired", "rejected"].includes(w.state),
    Approved: (w) => w.state === "approved",
    All: () => true,
  };
  const defaultQueue =
    reviewer && !writer
      ? "Reviews"
      : writer && all.some(filters.Mine)
        ? "Mine"
        : "All";
  const active =
    target.queue && Object.hasOwn(filters, target.queue)
      ? target.queue
      : defaultQueue;
  const rows = all
    .filter(filters[active])
    .sort(
      (a, b) =>
        a.p.deadline.localeCompare(b.p.deadline) ||
        Number(a.state === "approved") - Number(b.state === "approved"),
    );
  const events = projects
    .flatMap((p) => p.history.slice(-5).map((h) => ({ p, h })))
    .sort((a, b) => b.h.at.localeCompare(a.h.at))
    .slice(0, 5);
  return (
    <section className={css.surface} aria-label="My Work">
      <div className={css.bar + " " + css.workHead}>
        <div>
          <Kicker>
            {me.actor} · across {projects.length} projects
          </Kicker>
          <h2>My Work</h2>
        </div>
        <label className={css.specialist}>
          Specialist workspace{" "}
          <select
            value={discipline?.name ?? ""}
            onChange={(e) =>
              visit({ ...target, specialty: e.target.value, queue: "All" })
            }
          >
            <option value="">All disciplines</option>
            {practices.map((d) => (
              <option key={d.name}>{d.name}</option>
            ))}
          </select>
        </label>
      </div>
      <p className={css.lede}>
        {writer ? "Claim a deliverable or start a ready draft. " : ""}
        {reviewer
          ? "Review saved versions to release the next handoff."
          : writer
            ? "Ask an approver to sign off each version."
            : "Read-only access. Inspect the work and ask a contributor to make changes."}
      </p>
      {discipline && (
        <div className={css.receipt + " " + css.practice}>
          <h3>{discipline.name}</h3>
          <p>
            {discipline.method} {discipline.standard}
          </p>
        </div>
      )}
      <div className={css.tabs} role="group" aria-label="Work filters">
        {Object.entries(filters).map(([name, test]) => (
          <button
            key={name}
            aria-pressed={name === active}
            onClick={() => visit({ ...target, queue: name })}
          >
            {name} · {all.filter(test).length}
          </button>
        ))}
      </div>
      {!rows.length && (
        <div>
          <p>
            {active === "Mine"
              ? "No open assignments. Choose an available item and use Assign to me."
              : "No items match this view."}
          </p>
          <button
            className="btn"
            onClick={() => visit({ view: "My Work", queue: "All" })}
          >
            Show all work
          </button>
        </div>
      )}
      <div className={css.inbox}>
        {rows.map((w) => (
          <button
            key={w.p.id + w.key}
            data-state={w.state}
            onClick={() => visit(w.target)}
          >
            <span>
              {w.title}
              <small>
                {w.p.name} · {w.assignee || "Unassigned"}
              </small>
            </span>
            <span
              className={css.forecast}
              data-risk={["rejected", "qa", "expired", "failed"].includes(
                w.state,
              )}
            >
              {w.status}
              <small>
                {w.blockers.length
                  ? "Needs " +
                    w.blockers
                      .map(
                        (b) =>
                          (b.p === w.p ? "" : b.p.name + " / ") +
                          team.steps[b.key][0],
                      )
                      .join(", ")
                  : w.practice?.name}
              </small>
            </span>
            <span>
              {w.task ? "Plan " + w.task.finish : "Signed off"}
              <small>Due {w.p.deadline}</small>
            </span>
            <span>
              {w.action} <ArrowRight size={14} />
            </span>
          </button>
        ))}
      </div>
      <details className={css.receipt}>
        <summary>Recent updates · all projects</summary>
        {events.map(({ p, h }) => (
          <button
            key={p.id + h.revision}
            className={css.inline}
            onClick={() => visit({ project: p.id, view: "History" })}
          >
            {when(h.at)} · {p.name} · {h.actor} · {h.event} · {h.detail}
          </button>
        ))}
      </details>
    </section>
  );
}

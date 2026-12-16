"use client";
import { WorkFocus } from "./WorkFocus";
import ov from "./Overview.module.css";
import { ArrowRight, AudioLines } from "lucide-react";
import { type Team, type Project, when } from "../lib/team";
import {
  type Target,
  type QueueOrigin,
  type Work,
  items,
  practices,
  ranked,
} from "../lib/teamWork";
import s from "./Operations.module.css";
import ds from "./Delivery.module.css";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

export function MyWork({
  team,
  target,
  project,
  visit,
}: {
  team: Team;
  target: Target;
  project: Project;
  visit: (to: Target, origin?: QueueOrigin) => void;
}) {
  const me = team.identity;
  const writer = me.permissions.includes("sources:write");
  const reviewer = me.permissions.includes("decisions:approve");
  const scoped = target.workScope === "project";
  const projects = scoped ? [project] : ranked(team);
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
  function openTask(to: Target, from: Work) {
    visit(to, {
      project: project.id,
      workScope: scoped ? "project" : undefined,
      queue: active,
      specialty: discipline?.name,
      focus: { project: from.p.id, step: from.key },
    });
  }
  const rows = all
    .filter(filters[active])
    .sort(
      (a, b) =>
        a.p.deadline.localeCompare(b.p.deadline) ||
        Number(a.state === "approved") - Number(b.state === "approved"),
    );
  const groups = [
    {
      name: "Needs correction",
      entries: rows.filter((w) =>
        ["failed", "qa", "rejected", "expired"].includes(w.state),
      ),
    },
    {
      name: reviewer ? "Ready for your review" : "With approvers",
      entries: rows.filter((w) => w.state === "review"),
    },
    {
      name: "Ready to begin",
      entries: rows.filter((w) => w.state === "ready"),
    },
    { name: "In progress", entries: rows.filter((w) => w.state === "running") },
    {
      name: "Waiting on other work",
      entries: rows.filter((w) => w.state === "blocked"),
      fold: true,
    },
    {
      name: "Completed",
      entries: rows.filter((w) => w.state === "approved"),
      fold: true,
    },
  ];
  const priorities = groups.flatMap((g) => g.entries);
  const events = projects
    .flatMap((p) => p.history.slice(-5).map((h) => ({ p, h })))
    .sort((a, b) => b.h.at.localeCompare(a.h.at))
    .slice(0, 5);
  return (
    <section className={css.surface + " " + ds.work} aria-label="My Work">
      <div className={css.bar + " " + css.workHead}>
        <div>
          <Kicker>
            {me.actor} ·{" "}
            {scoped
              ? project.name
              : projects.length +
                (projects.length === 1 ? " project" : " projects")}
          </Kicker>
          <h2>My Work</h2>
        </div>
        <div className={s.scope} role="group" aria-label="Work scope">
          <button
            aria-pressed={!scoped}
            onClick={() => visit({ ...target, workScope: undefined })}
          >
            All projects
          </button>
          <button
            aria-pressed={scoped}
            onClick={() =>
              visit({ ...target, project: project.id, workScope: "project" })
            }
          >
            {project.name}
          </button>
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
      <div className={ds.filters} role="group" aria-label="Work filters">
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
      {priorities.length > 0 && (
        <WorkFocus
          key={JSON.stringify([active, discipline?.name, scoped])}
          rows={priorities}
          team={team}
          visit={openTask}
        />
      )}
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
      {groups.map(({ name, entries, fold }) => {
        if (!entries.length) return null;
        const list = (
          <div className={css.inbox}>
            {entries.map((w) => (
              <button
                key={w.p.id + w.key}
                aria-label={[
                  w.title,
                  w.p.name,
                  w.status,
                  w.action,
                  w.assignee || "Unassigned",
                  "due " + w.p.deadline,
                ].join(" ")}
                data-state={w.state}
                onClick={() => openTask(w.target, w)}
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
        );
        const label = (
          <>
            {name} <span>{entries.length}</span>
          </>
        );
        return fold && groups.some((g) => !g.fold && g.entries.length) ? (
          <details className={ds.batch} key={active + name + discipline?.name}>
            <summary>{label}</summary>
            {list}
          </details>
        ) : (
          <section className={ds.batch} key={name}>
            {!fold ? (
              <header className={ov.briefHeader}>
                <AudioLines size={18} />
                <h2>{name}</h2>
                <span className={ov.count}>
                  <i />
                  {entries.length}
                </span>
              </header>
            ) : (
              <h3>{label}</h3>
            )}
            {list}
          </section>
        );
      })}
      <details className={css.receipt}>
        <summary>
          Recent updates · {scoped ? project.name : "all projects"}
        </summary>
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

"use client";
import { FocusStream } from "./Overview";
import ov from "./Overview.module.css";
import { ArrowRight, AudioLines } from "lucide-react";
import { type Team, when } from "../lib/team";
import {
  type Target,
  type Visit,
  type Work,
  items,
  practices,
  ranked,
} from "../lib/teamWork";
import ds from "./Delivery.module.css";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

// The overview feed shows only the next decisions. Keep long queues compact.
function Decision({ w, team, visit }: { w: Work; team: Team; visit: Visit }) {
  const wait = w.p.commercial.waits.find(
    (t) => t.step === w.key && t.result === "open",
  );
  const depends = Object.values(team.steps).filter(([, , , deps]) =>
    deps.includes(w.key),
  ).length;
  const v = w.p.nodes[w.key].versions.at(-1);
  return (
    <article className={ov.signalCard} data-tone={wait ? "copper" : "violet"}>
      {wait && <FocusStream />}
      <header>
        <span className={ov.kind}>
          <span />
          {w.status}
        </span>
        <small>{v && "v" + v.version}</small>
      </header>
      <h3>{w.title}</h3>
      <div className={ov.reading}>
        <strong>
          {wait ? (
            <>
              {wait.hours < 0.1 ? "<0.1" : Number(wait.hours.toFixed(1))}
              <small>h</small>
            </>
          ) : (
            depends
          )}
        </strong>
        <span>
          {wait ? "awaiting review" : "dependent steps"} · {w.p.name}
          {wait && depends > 0 && (
            <small className={ds.downstream}>
              {depends} dependent {depends === 1 ? "step" : "steps"}
            </small>
          )}
        </span>
      </div>
      <footer>
        <small>
          {w.assignee || "Unassigned"} · due {w.p.deadline}
        </small>
        <button
          aria-label={[w.title, w.p.name, w.status, w.action].join(" ")}
          onClick={() => visit(w.target)}
        >
          {w.action} <ArrowRight size={14} />
        </button>
      </footer>
    </article>
  );
}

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
  const events = projects
    .flatMap((p) => p.history.slice(-5).map((h) => ({ p, h })))
    .sort((a, b) => b.h.at.localeCompare(a.h.at))
    .slice(0, 5);
  return (
    <section className={css.surface + " " + ds.work} aria-label="My Work">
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
        const lead =
          !fold &&
          entries[0].state !== "ready" &&
          entries[0].state !== "running"
            ? entries.slice(0, 3)
            : [];
        const list = (
          <>
            {!!lead.length && (
              <div className={ov.signalGrid + " " + ds.decisions}>
                {lead.map((w) => (
                  <Decision
                    key={w.p.id + w.key}
                    w={w}
                    team={team}
                    visit={visit}
                  />
                ))}
              </div>
            )}
            {entries.length > lead.length && (
              <div className={css.inbox}>
                {entries.slice(lead.length).map((w) => (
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
                      data-risk={[
                        "rejected",
                        "qa",
                        "expired",
                        "failed",
                      ].includes(w.state)}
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
            )}
          </>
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
            {lead.length ? (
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

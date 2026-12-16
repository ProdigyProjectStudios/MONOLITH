"use client";
import { type Desk } from "../lib/team";
import {
  type Visit,
  type Work,
  specialistContext,
  nextStep,
  work,
} from "../lib/teamWork";
import css from "./Executive.module.css";

export function WorkContext({
  desk,
  w,
  visit,
}: {
  desk: Desk;
  w: Work;
  visit: Visit;
}) {
  const { team, p, send, busy, canWrite, canReview } = desk;
  const { key, task, assignee, blockers } = w;
  const context = specialistContext(team, p, key);
  const admin = team.identity.role === "admin";
  const mine = assignee === team.identity.actor;
  const editable =
    canWrite &&
    !["approved", "running"].includes(w.state) &&
    p.nodes.launch.state !== "approved";
  const next = nextStep(team, p);
  const downstream = Object.keys(team.steps).filter((d) =>
    team.steps[d][3].includes(key),
  );
  const open = (
    view:
      | "My Work"
      | "Evidence"
      | "Schedule"
      | "Connections"
      | "Commercial value",
  ) =>
    visit({
      view,
      project: p.id,
      ...(view === "My Work"
        ? { specialty: w.practice?.name, queue: "All" }
        : {}),
    });
  return (
    <>
      <p>
        {p.name} · {p.owner} owns delivery · due {p.deadline}
        {task ? " · planned through " + task.finish : ""}
      </p>
      <div className={css.buttons}>
        {editable && admin ? (
          <label>
            Assigned to{" "}
            <select
              value={assignee || ""}
              disabled={busy}
              onChange={(e) =>
                void send("assign", { step: key, assignee: e.target.value })
              }
            >
              <option value="">Unassigned</option>
              {team.writers.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        ) : (
          <span>{assignee || "Unassigned"}</span>
        )}
        {editable && (!assignee || mine) && (
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              void send("assign", {
                step: key,
                assignee: mine ? "" : team.identity.actor,
              })
            }
          >
            {mine ? "Release assignment" : "Assign to me"}
          </button>
        )}
        <button className={css.inline} onClick={() => open("My Work")}>
          {w.practice?.name} →
        </button>
      </div>
      {blockers.length > 0 && (
        <div className={css.guide}>
          <h3>Approval needed first</h3>
          {blockers.map((b) => {
            const upstream = work(team, b.p, b.key);
            return (
              <button
                key={b.p.id + b.key}
                className={css.inline}
                onClick={() => visit(upstream.target)}
              >
                Open {b.p !== p ? b.p.name + " / " : ""}
                {upstream.title} · {upstream.status} →
              </button>
            );
          })}
        </div>
      )}
      {w.state === "approved" && next.key !== key && (
        <button className="btn primary" onClick={() => visit(next.target)}>
          Continue with {next.title}
        </button>
      )}
      {w.state === "review" && (
        <p>
          {canReview
            ? "Check the saved version below. Request changes with a reason or approve it."
            : "Waiting for a workspace approver."}{" "}
          {downstream.length
            ? "Required for " +
              downstream.map((k) => team.steps[k][0]).join(" and ") +
              "."
            : ""}
        </p>
      )}
      {w.state === "ready" && !canWrite && (
        <p>
          A contributor can prepare this deliverable. Your role cannot generate
          drafts.
        </p>
      )}
      {w.state === "qa" && (
        <p role="alert">
          QA failed. Inspect the report, correct the source of each failure and
          run QA on the new build.
        </p>
      )}
      {w.state === "expired" && (
        <p role="alert">
          The last run stopped responding. Retry to reclaim it.
        </p>
      )}
      {key === "review" && (
        <p>
          Sending requires an administrator to connect an account and a second
          person to approve an external action.{" "}
          <button className={css.inline} onClick={() => open("Connections")}>
            Check connections
          </button>
        </p>
      )}
      <details>
        <summary>
          Working brief · {context.approved.length} approved inputs
        </summary>
        <div className={css.page}>
          <p>
            {context.practice?.method} {context.practice?.standard}
          </p>
          <p>Pages · {p.pages.join(" / ")}</p>
          <div className={css.buttons}>
            <button className="btn" onClick={() => open("Evidence")}>
              Source materials
            </button>
            <button className="btn" onClick={() => open("Schedule")}>
              Resource plan
            </button>
            <button className="btn" onClick={() => open("Commercial value")}>
              Budget & hours
            </button>
          </div>
          {context.approved.map((d) => (
            <details key={d.step}>
              <summary>
                {team.steps[d.step][0]} v{d.version} · {d.reviewer}
              </summary>
              <pre>{d.text}</pre>
              <button
                className="btn"
                onClick={() => visit(work(team, p, d.step).target)}
              >
                Inspect version history
              </button>
            </details>
          ))}
        </div>
      </details>
    </>
  );
}

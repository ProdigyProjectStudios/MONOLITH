"use client";
import { type Desk } from "../lib/team";
import {
  type Visit,
  type Work,
  specialistContext,
  nextStep,
  work,
} from "../lib/teamWork";
import s from "./Specialist.module.css";
import css from "./Executive.module.css";

export function WorkContext({
  desk,
  w,
  visit,
  reference = false,
}: {
  reference?: boolean;
  desk: Desk;
  w: Work;
  visit: Visit;
}) {
  const { team, p, send, busy, canWrite, canReview } = desk;
  const { key, task, assignee, blockers } = w;
  const context = specialistContext(team, p, key);
  const latest = p.nodes[key].versions.at(-1);
  const review = [...p.nodes[key].versions]
    .reverse()
    .find((v) => v.decision === "rejected");
  const plan = team.schedule.plans[p.id];
  const admin = team.identity.role === "admin";
  const mine = assignee === team.identity.actor;
  const editable =
    canWrite &&
    !["approved", "running"].includes(p.nodes[key].state) &&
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
        ? {
            specialty: w.practice?.name,
            queue: "All",
            workScope: "project" as const,
          }
        : {}),
    });
  if (reference)
    return (
      <div className={s.reference}>
        <div className={s.owner}>
          <h3>Responsibility</h3>
          <p>
            {p.owner} owns delivery · due {p.deadline}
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
          {task && task.hours > 0 && (
            <small>
              {task.hours} active h ·{" "}
              {task.owner === assignee ? "Reserved for " : "Pool forecast · "}
              {task.owner} · {task.start} to {task.finish} including review
              {task.capacity_wait > 0 &&
                " · " +
                  task.capacity_wait +
                  " extra " +
                  (task.capacity_wait === 1 ? "weekday" : "weekdays") +
                  " from other bookings"}
              {assignee &&
                assignee !== task.owner &&
                " · Assignee is outside the capacity pool"}
              {" · "}
              <button className={css.inline} onClick={() => open("Schedule")}>
                Resource plan
              </button>
            </small>
          )}
        </div>
        <div className={s.brief}>
          <h3>Handoff</h3>
          <p>
            {context.practice?.standard}{" "}
            {downstream.length > 0 &&
              "Required for " +
                downstream.map((k) => team.steps[k][0]).join(" and ") +
                "."}
          </p>
          <details>
            <summary>
              Working brief · {context.approved.length} approved inputs
            </summary>
            <div className={css.page}>
              <p>{context.practice?.method}</p>
              <p>Pages · {p.pages.join(" / ")}</p>
              <div className={css.buttons}>
                <button className="btn" onClick={() => open("Evidence")}>
                  Source materials
                </button>
                <button
                  className="btn"
                  onClick={() => open("Commercial value")}
                >
                  Budget & hours
                </button>
              </div>
              {context.sources.map(({ kind, source }) =>
                source ? (
                  <details key={kind}>
                    <summary>
                      Source · {kind} v{source.version} ·{" "}
                      {source.files.map((file) => file.name).join(", ")}
                    </summary>
                    <pre>{source.text}</pre>
                  </details>
                ) : (
                  <button
                    key={kind}
                    className={css.inline}
                    onClick={() => open("Evidence")}
                  >
                    No separate {kind === "seo" ? "SEO research" : kind}{" "}
                    supplied · Open evidence →
                  </button>
                ),
              )}
              {context.approved.map((d) => (
                <details key={d.step}>
                  <summary>
                    {team.steps[d.step][0]} v{d.version} · {d.reviewer}
                  </summary>
                  <pre>{d.text}</pre>
                  <button
                    className="btn"
                    aria-label={
                      "Inspect " + team.steps[d.step][0] + " version history"
                    }
                    onClick={() => visit(work(team, p, d.step).target)}
                  >
                    Inspect version history
                  </button>
                </details>
              ))}
            </div>
          </details>
        </div>
      </div>
    );
  return (
    <>
      {review && (w.state === "rejected" || w.state === "review") && (
        <div className={css.guide}>
          <h3>
            {w.state === "rejected" ? "Changes requested" : "Previous feedback"}{" "}
            · v{review.version}
          </h3>
          <p>
            {review.reviewer} · {review.note}
          </p>
          {w.state === "rejected" && (
            <p>Address this feedback before submitting another version.</p>
          )}
        </div>
      )}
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
      {w.state === "review" && !canReview && (
        <p>Waiting for a workspace approver. </p>
      )}
      {w.state === "ready" && !canWrite && (
        <p>
          A contributor can prepare this deliverable. Your role cannot generate
          drafts.
        </p>
      )}
      {w.state === "qa" && (
        <div className={css.guide} role="alert">
          <h3>QA failed · Website production v{latest?.inputs.build}</h3>
          {latest?.qa?.failures.map((failure, i) => (
            <p key={i}>{failure}</p>
          ))}
          <p>
            Correct the affected input, approve the new versions and rebuild
            before checking again.
          </p>
          <div className={css.buttons}>
            {team.steps.build[3].map((k) => (
              <button
                key={k}
                className={css.inline}
                onClick={() => visit(work(team, p, k).target)}
              >
                Inspect {team.steps[k][0]} →
              </button>
            ))}
          </div>
        </div>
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
      {key === "cost" && (
        <button className={css.inline} onClick={() => open("Commercial value")}>
          Check fee, rates and {plan.hours} remaining hours →
        </button>
      )}
      {(key === "qa" || key === "launch") &&
        p.nodes.build.state === "approved" && (
          <p>
            Website production v{p.nodes.build.versions.length}
            {p.nodes.qa.state === "approved" &&
            p.nodes.qa.versions.at(-1)?.sha256 &&
            p.nodes.qa.versions.at(-1)?.sha256 ===
              p.nodes.build.versions.at(-1)?.sha256
              ? " · QA v" +
                p.nodes.qa.versions.length +
                " approved for this build"
              : w.state === "ready"
                ? " · Run checks on the approved preview ZIP"
                : " · Check the preview ZIP against the report below"}
          </p>
        )}
    </>
  );
}

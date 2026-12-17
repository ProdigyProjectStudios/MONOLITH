"use client";
import { useEffect, useState } from "react";
import { Clock3, ArrowRight, RotateCcw } from "lucide-react";
import { extraHours } from "../lib/decisionMetrics";
import { type Team, currency } from "../lib/team";
import { type Visit, ranked } from "../lib/teamWork";
import { request } from "../lib/client";
import { FieldTitle } from "./Overview";
import ov from "./Overview.module.css";
import ds from "./Delivery.module.css";
import css from "./Executive.module.css";

type Trial = {
  capacity: number;
  projects: Record<string, { revision: number; eta: string; late: number }>;
};
const day = (s: string) => Date.parse(s) / 86400000;
export function ApprovalTrial({
  team,
  visit,
  selected,
}: {
  team: Team;
  visit: Visit;
  selected: string;
}) {
  const live = team.capacity.review_days;
  const [days, setDays] = useState(live ? live - 1 : 1);
  const [last, receive] = useState<{ team: Team; days: number; data: Trial }>();
  const result = last?.team === team ? last.data : undefined;
  const updating = last?.days !== days || !result;
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const active = ranked(team).filter(
    (p) => !team.schedule.plans[p.id].delivered,
  );
  useEffect(() => {
    const controller = new AbortController();
    fail("");
    const timer = setTimeout(async () => {
      try {
        const data: Trial = await request("team/scenario?review_days=" + days, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (
          data.capacity !== team.capacity.revision ||
          Object.keys(data.projects).length !== team.projects.length ||
          team.projects.some(
            (p) => data.projects[p.id]?.revision !== p.revision,
          )
        ) {
          fail(
            "The plan changed. Refresh the workspace before comparing dates.",
          );
          return;
        }
        receive({ team, days, data });
      } catch (e) {
        if (!controller.signal.aborted) fail(String(e));
      }
    }, 140);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [days, team, attempt]);
  const dates = active.flatMap((p) => [
    day(p.deadline),
    day(team.schedule.plans[p.id].eta),
    day(result?.projects[p.id]?.eta ?? team.schedule.plans[p.id].eta),
  ]);
  const first = Math.min(...dates) - 1,
    span = Math.max(...dates) - first + 1;
  const at = (date: string) => ((day(date) - first) * 100) / span;
  const late = active.filter((p) => team.schedule.plans[p.id].late > 0).length;
  const after = active.filter(
    (p) => (result?.projects[p.id]?.late ?? 0) > 0,
  ).length;
  const project = active.find((p) => p.id === selected);
  const outcome = !updating && project ? result?.projects[selected] : undefined;
  const change = outcome
    ? day(team.schedule.plans[selected].eta) - day(outcome.eta)
    : 0;
  const constraint = team.schedule.plans[selected]?.tasks
    .filter((t) => t.capacity_wait > 0)
    .sort((a, b) => b.capacity_wait - a.capacity_wait)[0];
  const upstream = active.find((p) => p.id === project?.after);
  const stress =
    project && constraint
      ? extraHours(project, constraint.department, 1)
      : null;
  return (
    <div className={ds.trial}>
      <div>
        <header className={ov.fieldHeader}>
          <FieldTitle title="Approval window" icon={Clock3}>
            What if · portfolio forecast
          </FieldTitle>
        </header>
        <div className={ds.tune}>
          <label htmlFor="approval-window">Weekdays per human review</label>
          <div className={css.bar}>
            <span>Current {live}d</span>
            <strong>Trial {days}d</strong>
          </div>
          <input
            id="approval-window"
            type="range"
            min="0"
            max={Math.min(30, Math.max(5, live + 1))}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          />
          <button className={ov.mapLink} onClick={() => setDays(live)}>
            <RotateCcw size={14} /> Match current plan
          </button>
          <p>
            Same people, work and dependencies. Zero means a same-day decision.
            All approvals remain mandatory. No changes are saved.
          </p>
        </div>
      </div>
      <div
        aria-live="polite"
        aria-busy={!error && updating}
        className={ds.results}
      >
        {error ? (
          <p role="alert">
            {error}{" "}
            <button className={css.inline} onClick={() => retry(attempt + 1)}>
              Retry
            </button>
          </p>
        ) : !result ? (
          <p role="status">Recalculating shared capacity…</p>
        ) : (
          <>
            <div className={css.bar}>
              <h3>
                {updating ? (
                  "Recalculating…"
                ) : (
                  <>
                    At risk · {late} → {after}
                  </>
                )}
              </h3>
              <small>│ Requested date · calendar days</small>
            </div>
            {project && outcome && change !== 0 && (
              <p className={ds.finding} data-late={outcome.late > 0}>
                <strong>{project.name}</strong> could finish {Math.abs(change)}{" "}
                calendar {Math.abs(change) === 1 ? "day" : "days"}{" "}
                {change > 0 ? "earlier" : "later"} with{" "}
                {days === 0
                  ? "same-day reviews"
                  : days === 1
                    ? "one weekday per review"
                    : days + " weekdays per review"}
                .{" "}
                {outcome.late > 0
                  ? "The forecast misses the deadline by " +
                    outcome.late +
                    (outcome.late === 1 ? " day." : " days.")
                  : outcome.late === 0
                    ? "That meets the deadline exactly."
                    : "That leaves " +
                      -outcome.late +
                      (outcome.late === -1 ? " day" : " days") +
                      " to spare."}
              </p>
            )}
            {project && outcome && (
              <details className={ds.finding} key={selected}>
                <summary>
                  Explain {project.name} ·{" "}
                  {change === 0 ? "Release unchanged" : "Decision and cost"}
                </summary>
                <p>
                  {project.owner || "Project owner"} ·{" "}
                  {upstream
                    ? "Confirm the release of " +
                      upstream.name +
                      " before scheduling the build."
                    : outcome.late > 0
                      ? "Revisit scope or the requested date with the client before committing."
                      : "Confirm reviewer availability before relying on this date."}
                </p>
                {constraint && (
                  <p>
                    Largest capacity delay · {constraint.owner} on{" "}
                    {team.steps[constraint.step][0]} ({constraint.capacity_wait}{" "}
                    weekdays). Check reassignment in Schedule. This delay may
                    overlap other work.
                  </p>
                )}
                <p>
                  The window changes elapsed time only. Forecast margin{" "}
                  {project.commercial.forecast.margin == null
                    ? "needs a nonzero fee"
                    : project.commercial.forecast.margin + "%"}
                  .
                  {constraint && stress && (
                    <>
                      {" "}
                      One extra paid hour in {constraint.department} adds{" "}
                      {currency(stress.added)}
                      {stress.margin == null
                        ? "."
                        : " and would leave " + stress.margin + "% margin."}
                    </>
                  )}
                </p>
                <button
                  className={css.inline}
                  onClick={() =>
                    visit({ view: "Schedule", project: project.id })
                  }
                >
                  Inspect dependencies →
                </button>
              </details>
            )}
            {active.map((p) => {
              const previous = team.schedule.plans[p.id].eta;
              const now = result.projects[p.id];
              const delta = day(previous) - day(now.eta);
              return (
                <button
                  key={p.id}
                  disabled={updating}
                  className={ds.shift}
                  onClick={() => visit({ view: "Schedule", project: p.id })}
                >
                  <span>
                    {p.name}
                    <small>
                      {previous} → {now.eta}
                    </small>
                  </span>
                  <span className={ds.distance} aria-hidden="true">
                    <i
                      style={{
                        left: Math.min(at(previous), at(now.eta)) + "%",
                        width: Math.abs(at(previous) - at(now.eta)) + "%",
                      }}
                    />
                    <b style={{ left: at(p.deadline) + "%" }} />
                    <em
                      style={{ left: at(now.eta) + "%" }}
                      data-risk={now.late > 0}
                    />
                  </span>
                  <span>
                    {delta
                      ? Math.abs(delta) +
                        "d " +
                        (delta > 0 ? "earlier" : "later")
                      : "Unchanged"}
                    <small>
                      {now.late > 0 ? now.late + "d late" : "On time"}{" "}
                      <ArrowRight size={12} />
                    </small>
                  </span>
                </button>
              );
            })}
            <small>
              Open any project to inspect the current schedule. Approval waits
              are excluded from paid hours.
            </small>
          </>
        )}
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { ArrowRight, Clock3 } from "lucide-react";
import { type Team, type Project, currency } from "../lib/team";
import { type Visit, items, nextStep, ranked } from "../lib/teamWork";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

function variance(team: Team, p: Project) {
  const plan = team.schedule.plans[p.id];
  return plan.delivered
    ? "Authorised"
    : plan.late > 0
      ? plan.late + "d late"
      : plan.late === 0
        ? "No buffer"
        : -plan.late + "d spare";
}
export function Priorities({ team, visit }: { team: Team; visit: Visit }) {
  const projects = ranked(team);
  const [picked, pick] = useState("");
  const p = projects.find((x) => x.id === picked) ?? projects[0];
  const open = projects.filter((x) => !team.schedule.plans[x.id].delivered);
  const risk = open.filter((x) => team.schedule.plans[x.id].late > 0);
  const reviews = open
    .flatMap((x) => items(team, x))
    .filter((w) => w.state === "review");
  const plan = team.schedule.plans[p.id];
  const next = nextStep(team, p);
  const wait = p.commercial.waits.find((w) => w.result === "open");
  const pressure = plan.tasks
    .filter((t) => t.capacity_wait > 0)
    .sort((a, b) => b.capacity_wait - a.capacity_wait)[0];
  const value = p.commercial.actual ?? p.commercial.forecast;
  const before = team.projects.find(
    (x) => x.id === p.after && x.nodes.launch.state !== "approved",
  );
  const show = (view: "Schedule" | "Evidence" | "Commercial value") =>
    visit({ view, project: p.id });
  return (
    <section className={css.surface} aria-label="Delivery decisions">
      <div className={css.bar}>
        <div>
          <Kicker>
            {team.identity.role === "demo"
              ? "Fictional team projects"
              : "Team projects"}{" "}
            · by deadline risk
          </Kicker>
          <h2>
            {risk.length
              ? risk.length + " at risk"
              : open.length
                ? "On schedule"
                : "All releases authorised"}{" "}
            · {reviews.length} awaiting approval
          </h2>
        </div>
        <button
          className="btn"
          onClick={() => visit({ view: "My Work", queue: "Reviews" })}
        >
          All reviews <ArrowRight size={14} />
        </button>
      </div>
      <div className={css.decisions}>
        <div
          className={css.rank}
          role="group"
          aria-label="Projects by deadline risk"
        >
          {projects.map((x) => (
            <button
              type="button"
              key={x.id}
              aria-pressed={x === p}
              onClick={() => pick(x.id)}
            >
              <span>
                {x.name}
                <small>
                  {x.owner} · due {x.deadline}
                </small>
              </span>
              <span
                className={css.forecast}
                data-risk={
                  !team.schedule.plans[x.id].delivered &&
                  team.schedule.plans[x.id].late > 0
                }
              >
                {variance(team, x)}
              </span>
            </button>
          ))}
        </div>
        <div className={css.reason} aria-live="polite">
          <div className={css.bar}>
            <h3>{p.name}</h3>
            <span className={css.forecast} data-risk={(value.profit ?? 0) < 0}>
              {p.commercial.actual ? "Reconciled" : "Forecast"} ·{" "}
              {value.profit == null
                ? "Fee missing"
                : currency(value.profit) + " profit"}
            </span>
          </div>
          <p>
            {plan.delivered
              ? "Authorised " + plan.eta + "."
              : "Forecast " +
                plan.eta +
                " · " +
                plan.hours +
                " h remaining and " +
                team.capacity.review_days +
                " weekdays per review."}{" "}
            {currency(value.cost)} delivery cost.{" "}
            {before ? "Build waits for " + before.name + " to release." : ""}
          </p>
          {wait && (
            <button
              className={css.inline}
              onClick={() =>
                visit({ view: "Execution", project: p.id, step: wait.step })
              }
            >
              <Clock3 size={14} /> {team.steps[wait.step][0]} waiting{" "}
              {Number(wait.hours.toFixed(1))} h for approval
            </button>
          )}
          {pressure && (
            <button className={css.inline} onClick={() => show("Schedule")}>
              {pressure.owner} has overlapping demand ·{" "}
              {team.steps[pressure.step][0]} needs {pressure.capacity_wait}{" "}
              extra weekdays
            </button>
          )}
          <div className={css.buttons}>
            <button className="btn primary" onClick={() => visit(next.target)}>
              {next.action} {next.title} <ArrowRight size={14} />
            </button>
            <button className="btn" onClick={() => show("Schedule")}>
              Forecast & assumptions
            </button>
            <button className="btn" onClick={() => show("Evidence")}>
              Project evidence
            </button>
            <button className="btn" onClick={() => show("Commercial value")}>
              Review commercial value
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProjectProgress({
  team,
  p,
  visit,
}: {
  team: Team;
  p: Project;
  visit: Visit;
}) {
  const steps = items(team, p);
  const n = steps.filter((x) => x.state === "approved").length;
  const next = nextStep(team, p);
  const plan = team.schedule.plans[p.id];
  return (
    <section aria-label="Project progress" className={css.guide}>
      <div className={css.bar}>
        <Kicker>
          {p.owner} · due {p.deadline} · {variance(team, p)}
        </Kicker>
        <span className={css.index}>
          {n} of {steps.length} approved
        </span>
      </div>
      <h2>{p.name}</h2>
      <div className={css.sequence} aria-label="Intake through launch">
        {steps.map((w) => (
          <button
            key={w.key}
            data-state={w.state}
            onClick={() => visit(w.target)}
            title={w.title + " · " + w.status}
            aria-label={"Open " + w.title + " · " + w.status}
          >
            <span />
          </button>
        ))}
      </div>
      <p>
        {plan.delivered
          ? "Release authorised. Download the signed-off package in Execution."
          : next.status +
            " · " +
            next.title +
            " · " +
            (next.assignee || "Unassigned") +
            " · forecast release " +
            plan.eta}
      </p>
      <div className={css.buttons}>
        <button className="btn primary" onClick={() => visit(next.target)}>
          {next.action} {next.title} <ArrowRight size={14} />
        </button>
        <button
          className="btn"
          onClick={() => visit({ view: "Evidence", project: p.id })}
        >
          Intake materials
        </button>
        <button
          className="btn"
          onClick={() => visit({ view: "Schedule", project: p.id })}
        >
          Forecast & assumptions
        </button>
      </div>
      {team.identity.role === "demo" && (
        <details>
          <summary>Guide me through {p.name}</summary>
          <div className={css.page}>
            <p>
              Start with the intake materials. Compare the requested date with
              the schedule, then use the highlighted action above to continue
              from the current version. This shared demo saves edits for other
              visitors.
            </p>
            <p>
              Review discovery and identity. Confirm the price limit, then
              follow positioning and the sitemap into design, search and copy.
              An edit reopens only work that depends on it.
            </p>
            <p>
              Inspect the website ZIP, run QA, then check the communication
              draft and release checklist. Every decision is manual. Nothing is
              sent or published.
            </p>
            <button
              className="btn"
              onClick={() =>
                visit({
                  view: "My Work",
                  specialty: "Brand strategy & positioning",
                })
              }
            >
              Find strategy work
            </button>
          </div>
        </details>
      )}
    </section>
  );
}

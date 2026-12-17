"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock3,
  TriangleAlert,
  CircleCheck,
  Timer,
} from "lucide-react";
import { type Team, type Project, currency } from "../lib/team";
import { type Visit, items, nextStep, ranked } from "../lib/teamWork";
import { Kicker } from "./UI";
import css from "./Executive.module.css";
import { Basis } from "./Basis";
import ds from "./Delivery.module.css";
import { FocusStream } from "./Overview";
import skin from "./Overview.module.css";
import { ApprovalTrial } from "./ApprovalTrial";
import OpportunitiesCardCanvas from "./OpportunitiesCardCanvas";
import HandoffBackdrop from "./HandoffBackdrop";
import {
  DecisionSwitch,
  FinancialView,
  projectLabel,
  lensNames,
} from "./DecisionViews";
import { type Lens, byPriority, metric } from "../lib/decisionMetrics";
import dv from "./DecisionViews.module.css";
import { DeliveryStack } from "./DeliveryStack";
import { ReviewMap } from "./ReviewMap";

function plansAtRisk(team: Team, p: Project) {
  const plan = team.schedule.plans[p.id];
  return !plan.delivered && plan.late > 0;
}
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
function Impact({ team, p, visit }: { team: Team; p: Project; visit: Visit }) {
  const plan = team.schedule.plans[p.id];
  const value = p.commercial.actual ?? p.commercial.forecast;
  const { profit, cost, delivery_reduction: delta, margin } = value;
  const basis = p.commercial.actual ? "Reconciled" : "Forecast";
  const loss = profit != null && profit < 0;
  return (
    <div className={ds.facts}>
      <button onClick={() => visit({ view: "Schedule", project: p.id })}>
        <span>{plan.delivered ? "Authorised" : "Forecast release"}</span>
        <strong>{plan.eta}</strong>
        <small>
          {plan.hours} h remaining · {team.capacity.review_days}{" "}
          {team.capacity.review_days === 1 ? "weekday" : "weekdays"} per review
        </small>
      </button>
      <button
        onClick={() => visit({ view: "Commercial value", project: p.id })}
      >
        <span>{basis} cost</span>
        <strong>{currency(cost)}</strong>
        <small data-late={delta != null && delta < 0}>
          {delta == null
            ? "No cost baseline"
            : delta === 0
              ? "At baseline"
              : currency(Math.abs(delta)) +
                (delta > 0 ? " below" : " above") +
                " baseline"}
        </small>
      </button>
      <button
        onClick={() => visit({ view: "Commercial value", project: p.id })}
        data-loss={loss}
      >
        <span>
          {basis} {loss ? "loss" : "profit"}
        </span>
        <strong>
          {profit == null ? "Fee missing" : currency(Math.abs(profit))}
        </strong>
        <small>
          {margin != null ? margin + "% margin" : "No margin available"}
        </small>
      </button>
    </div>
  );
}
function Deadline({ team, p }: { team: Team; p: Project }) {
  const plan = team.schedule.plans[p.id];
  const Icon = plansAtRisk(team, p)
    ? TriangleAlert
    : !plan.delivered && plan.late === 0
      ? Timer
      : CircleCheck;
  return (
    <div className={ds.label}>
      <Icon size={16} />{" "}
      {plan.delivered
        ? "Release"
        : plan.late > 0
          ? "At risk"
          : plan.late === 0
            ? "Due on deadline"
            : "On track"}
      <b>{variance(team, p)}</b>
    </div>
  );
}
export function Priorities({
  team,
  visit,
  executive = false,
  onProjectChange,
}: {
  team: Team;
  visit: Visit;
  executive?: boolean;
  onProjectChange?: (id?: string) => void;
}) {
  const all = ranked(team);
  const open = all.filter((x) => !team.schedule.plans[x.id].delivered);
  const [mode, setMode] = useState<Lens>(() =>
    ["cost", "effort", "profit"].includes(history.state?.decisionView)
      ? history.state.decisionView
      : "deadlines",
  );
  const lens = executive && open.length ? mode : "deadlines";
  const projects = lens === "deadlines" ? all : byPriority(open, lens);
  const riskFor = (x: Project) =>
    lens === "deadlines" ? plansAtRisk(team, x) : (metric(x, lens) ?? 0) < 0;
  const balance = (x: Project) => {
    const plan = team.schedule.plans[x.id];
    if (plan.delivered) return null;
    return lens === "deadlines" ? -plan.late : metric(x, lens);
  };
  const extent = Math.max(1, ...projects.map((x) => Math.abs(balance(x) ?? 0)));
  const labelFor = (x: Project) =>
    lens === "deadlines" ? variance(team, x) : projectLabel(x, lens);
  const order =
    lens === "deadlines"
      ? "Projects by deadline risk"
      : "Projects by " + lensNames[lens].toLowerCase();
  const [trial, showTrial] = useState(false);
  const [layers, expose] = useState(false);
  const [layer, highlight] = useState<number>();
  const [picked, pick] = useState<string>(
    () => history.state?.decisionProject ?? "",
  );
  function changeLens(view: Lens) {
    setMode(view);
    showTrial(false);
    expose(false);
    select("", view);
  }
  function select(id: string, view: Lens = lens) {
    history.replaceState(
      { ...history.state, decisionProject: id, decisionView: view },
      "",
    );
    pick(id);
    highlight(undefined);
  }
  const p = projects.find((x) => x.id === picked) ?? projects[0];

  useEffect(() => {
    onProjectChange?.(p.id);
    return () => onProjectChange?.(undefined);
  }, [p.id, onProjectChange]);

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

  const before = team.projects.find(
    (x) => x.id === p.after && x.nodes.launch.state !== "approved",
  );
  const show = (view: "Schedule" | "Evidence" | "Commercial value") =>
    visit({ view, project: p.id });
  const stages = items(team, p);
  const dependent = stages.filter((w) =>
    w.blockers.some((b) => b.p.id === p.id && b.key === next.key),
  );
  const blockedByNext = dependent.map((w) => w.title);
  const consequence =
    blockedByNext.length > 0
      ? new Intl.ListFormat("en-GB", { type: "conjunction" }).format(
          blockedByNext,
        )
      : "";

  function toggleLayers() {
    highlight(undefined);
    expose(!layers);
    showTrial(false);
  }
  const approved = stages.filter((w) => w.state === "approved").length;
  return (
    <div className={dv.shell}>
      {executive && open.length > 0 && (
        <DecisionSwitch
          open={open}
          late={risk.length}
          lens={lens}
          change={changeLens}
        />
      )}
      <section
        className={skin.glass + " " + ds.board + " " + dv.panel}
        aria-label="Delivery decisions"
      >
        <aside className={ds.index}>
          <div className={ds.row}>
            <h2>
              {["demo", "guest"].includes(team.identity.role)
                ? "Fictional projects"
                : "Team projects"}
            </h2>
            <span>
              {lens === "deadlines"
                ? risk.length + " at risk"
                : lens === "effort"
                  ? "Largest reduction first"
                  : lens === "cost"
                    ? "Largest overrun first"
                    : "Lowest profit first"}
            </span>
          </div>
          <select
            className={ds.picker}
            aria-label={order}
            value={p.id}
            onChange={(e) => select(e.target.value)}
          >
            {projects.map((x) => (
              <option key={x.id} value={x.id}>
                {labelFor(x)} · {x.name}
              </option>
            ))}
          </select>
          <div className={ds.list} role="group" aria-label={order}>
            {projects.map((x, i) => (
              <button
                type="button"
                key={x.id}
                data-missing={executive && balance(x) == null}
                data-risk={riskFor(x)}
                data-tight={
                  lens === "deadlines" &&
                  !team.schedule.plans[x.id].delivered &&
                  team.schedule.plans[x.id].late === 0
                }
                aria-pressed={x === p}
                onClick={() => select(x.id)}
              >
                {x === p && riskFor(x) && <FocusStream />}
                <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  {x.name}
                  <small>
                    {x.owner} · due {x.deadline}
                  </small>
                </span>
                <em data-late={riskFor(x)}>{labelFor(x)}</em>
                {executive && balance(x) != null && (
                  <span className={dv.scale} aria-hidden="true">
                    <i
                      style={{
                        width: (Math.abs(balance(x)!) * 50) / extent + "%",
                        [riskFor(x) ? "right" : "left"]: "50%",
                      }}
                    />
                  </span>
                )}
              </button>
            ))}
          </div>
          <button
            className={ds.link}
            onClick={() => visit({ view: "My Work", queue: "Reviews" })}
          >
            All reviews <span>{reviews.length} awaiting approval</span>
            <ArrowRight size={16} />
          </button>
        </aside>
        {lens !== "deadlines" ? (
          <FinancialView key={lens + p.id} p={p} lens={lens} visit={visit} />
        ) : (
          <>
            <div
              className={ds.focus}
              data-risk={plansAtRisk(team, p)}
              data-tight={!plan.delivered && plan.late === 0}
              aria-live="polite"
            >
              <HandoffBackdrop warm={plansAtRisk(team, p)} />
              <div className={ds.copy}>
                <Deadline team={team} p={p} />
                <h3>{p.name}</h3>
                <small>
                  {p.owner} · due {p.deadline}
                </small>
                {consequence && (
                  <p className={ds.briefing}>
                    <strong>{next.title}</strong> needs approval before{" "}
                    {consequence} can begin.
                  </p>
                )}
                {wait && (
                  <button
                    className={css.inline}
                    onClick={() =>
                      visit({
                        view: "Execution",
                        project: p.id,
                        step: wait.step,
                      })
                    }
                  >
                    <Clock3 size={15} /> {team.steps[wait.step][0]} ·{" "}
                    {wait.hours < 1
                      ? wait.hours < 1 / 60
                        ? "Just submitted"
                        : Math.round(wait.hours * 60) + " min in review"
                      : Number(wait.hours.toFixed(1)) + " h in review"}
                  </button>
                )}
                {before && <p>Build waits for {before.name} to release.</p>}
                {pressure && (
                  <button
                    className={css.inline}
                    onClick={() => show("Schedule")}
                  >
                    {pressure.owner} has overlapping demand ·{" "}
                    {team.steps[pressure.step][0]} needs{" "}
                    {pressure.capacity_wait} extra{" "}
                    {pressure.capacity_wait === 1 ? "weekday" : "weekdays"}
                  </button>
                )}
                <button
                  className="btn primary"
                  onClick={() => visit(next.target)}
                >
                  {next.action} {next.title} <ArrowRight size={16} />
                </button>
              </div>
              <figure key={p.id} className={ds.object}>
                <button
                  aria-label="Explore delivery layers"
                  aria-expanded={layers}
                  onClick={toggleLayers}
                  onPointerMove={(event) => {
                    if (event.pointerType !== "mouse" || layers) return;
                    const bounds = event.currentTarget.getBoundingClientRect();
                    const position =
                      (event.clientY - bounds.top) / bounds.height;
                    highlight(
                      Math.min(
                        stages.length - 1,
                        Math.max(
                          0,
                          Math.round(
                            ((0.88 - position) * stages.length) / 0.76,
                          ),
                        ),
                      ),
                    );
                  }}
                  onPointerLeave={() => highlight(undefined)}
                >
                  <OpportunitiesCardCanvas className={ds.wave} />
                  <DeliveryStack
                    states={stages.map((w) => w.state)}
                    highlight={layer}
                  />
                </button>
                <figcaption>
                  {layer != null && stages[layer]
                    ? stages[layer].title + " · " + stages[layer].status
                    : `${approved} of ${stages.length} stages approved`}
                  <button aria-expanded={layers} onClick={toggleLayers}>
                    {layers ? "Hide layers" : "Explore layers"}{" "}
                    <ArrowRight size={13} />
                  </button>
                </figcaption>
              </figure>
              <Impact team={team} p={p} visit={visit} />
              <div className={ds.actions}>
                {open.length > 0 && (
                  <button
                    aria-expanded={trial}
                    className={skin.mapLink}
                    onClick={() => {
                      showTrial(!trial);
                      expose(false);
                      highlight(undefined);
                    }}
                  >
                    {trial ? "Close trial" : "Test approval windows"}
                  </button>
                )}
                <button onClick={() => show("Schedule")}>
                  Forecast & assumptions
                </button>
                <button onClick={() => show("Evidence")}>
                  Project evidence
                </button>
                <button onClick={() => show("Commercial value")}>
                  Review commercial value
                </button>
              </div>
            </div>
            {(trial || layers) && (
              <div className={ds.reveal}>
                {trial ? (
                  <ApprovalTrial team={team} visit={visit} selected={p.id} />
                ) : (
                  <>
                    <div className={css.bar}>
                      <h3>Inside {p.name}</h3>
                      <small>
                        From intake at the base to launch at the top · select a
                        layer to open its work
                      </small>
                    </div>
                    <div
                      className={ds.path}
                      onMouseLeave={() => highlight(undefined)}
                    >
                      {stages.map((w, i) => (
                        <button
                          key={w.key}
                          data-state={w.state}
                          onFocus={() => highlight(i)}
                          onBlur={() => highlight(undefined)}
                          onMouseEnter={() => highlight(i)}
                          onPointerDown={() => highlight(i)}
                          onClick={() => visit(w.target)}
                        >
                          <i>{String(i + 1).padStart(2, "0")}</i>
                          <span>{w.title}</span>
                          <small>{w.status}</small>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </section>
      {executive&&<ReviewMap team={team} projects={all} visit={visit}/>}
    </div>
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
    <section
      aria-label="Project progress"
      className={css.guide + " " + css.progress + " " + ds.portfolio}
      data-risk={plansAtRisk(team, p)}
      data-tight={!plan.delivered && plan.late === 0}
    >
      <div className={css.bar}>
        <Kicker>
          {p.owner} · due {p.deadline}
        </Kicker>
        <span className={css.index}>
          {n} of {steps.length} approved
        </span>
      </div>
      <div className={ds.row}>
        <h2 className={css.heroName}>{p.name}</h2>
        <Deadline team={team} p={p} />
      </div>
      <Impact team={team} p={p} visit={visit} />
      {plansAtRisk(team, p) && <FocusStream />}
      <div className={ds.path} aria-label="Intake through launch">
        {steps.map((w) => (
          <button
            key={w.key}
            data-state={w.state}
            onClick={() => visit(w.target)}
            title={w.title + " · " + w.status}
            aria-label={"Open " + w.title + " · " + w.status}
          >
            <i aria-hidden="true">
              {String(steps.indexOf(w) + 1).padStart(2, "0")}
            </i>
            <span>{w.title}</span>
            <small>{w.status}</small>
          </button>
        ))}
      </div>
      <p className={css.nextLine}>
        {plan.delivered ? (
          "Release authorised. Download the signed-off package in Execution."
        ) : (
          <>
            <span>
              {next.status} · <strong>{next.title}</strong> ·{" "}
              {next.assignee || "Unassigned"}
            </span>
            <span className={css.projection}>
              <Basis kind="forecast" /> release {plan.eta}
            </span>
          </>
        )}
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
            <div className={css.buttons}>
              <button
                className="btn"
                onClick={() =>
                  visit({
                    view: "My Work",
                    project: p.id,
                    specialty: "Brand strategy & positioning",
                    queue: "All",
                  })
                }
              >
                Find strategy work
              </button>
              <button
                className="btn"
                onClick={() =>
                  visit({ view: "Commercial value", project: p.id })
                }
              >
                Check estimated savings
              </button>
              <button className="btn" onClick={() => visit(next.target)}>
                {plan.delivered
                  ? "Inspect approved release"
                  : "Continue with " + next.title}
              </button>
            </div>
          </div>
        </details>
      )}
    </section>
  );
}

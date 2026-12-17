"use client";
import type { Target } from "../lib/teamWork";
import { ValueSummary } from "./TeamCommercial";
import { useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  BriefcaseBusiness,
  Clapperboard,
  Clock3,
  Gauge,
  Layers3,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import type { Page, Rec, State } from "../lib/types";
import type { InvestigationRun } from "../lib/investigations";
import { discover, evidenceState, workspaceSignals } from "../lib/portfolio";
import {
  forecast,
  graph,
  teamSummary,
  type Command,
  type Run,
} from "../lib/agency";
import { commit, portfolio } from "../lib/agencyStore";
import { LaunchField, OperationsField } from "./ExecutiveField";
import { FocusStream, MetricStrip, FieldTitle } from "./Overview";
import { Kicker, number } from "./UI";
import { WorkspaceStage, useRevealPressed } from "./WorkspaceMotion";
import BlueprintSequence from "./BlueprintSequence";
import HandoffAtlas from "./HandoffAtlas";
import SystemTopology from "./SystemTopology";
import { Delivery, RunDesk, Trace } from "./AgencyRun";
import { AgencyGuide } from "./AgencyGuide";
import { Basis, BasisLegend } from "./Basis";
import skin from "./Overview.module.css";
import css from "./Executive.module.css";

type Common = { s: State; navigate: (p: Page) => void };
const money = (n: number) => "£" + number(n);
const risk = (late: number) =>
  late > 0 ? late + "d late" : late === 0 ? "No buffer" : -late + "d spare";

export function Executive({
  s,
  navigate,
  open,
  map,
  runs,
  inspect,
  openAgency,
}: Common & {
  openAgency: (shared: boolean, target?: Target) => void;
  inspect: (system: string) => void;
  open: (r: Rec, tab?: "Evidence" | "Scenario") => void;
  map: (mode: "atlas" | "twin" | "topology") => void;
  runs: InvestigationRun[];
}) {
  const [project, selectProject] = useState<string>();
  const r = s.report,
    signals = workspaceSignals(s, runs);
  const { trend, actions, finished, completed, verified } = signals;
  const recent = trend.slice(6).reduce((a, b) => a + b, 0),
    prior = trend.slice(0, 6).reduce((a, b) => a + b, 0);
  return (
    <div className={skin.fieldTheme + " " + css.page + " " + css.command}>
      <header className={css.commandHead}>
        <span className={css.eyebrow}>Project outlook</span>
        <nav
          className={css.buttons + " " + css.commandNav}
          aria-label="Delivery workspaces"
        >
          <button className="btn" onClick={()=>navigate("Operations intelligence")}>Explore processes <ArrowRight size={15}/></button>
          <button
            className="btn primary"
            onClick={() => openAgency(true, { view: "My Work" })}
          >
            My Work
          </button>
          <button
            className="btn"
            onClick={() => openAgency(true, { view: "Portfolio", project })}
          >
            <Users size={15} /> Team workspace
          </button>
          <button className="btn" onClick={() => openAgency(false)}>
            <BriefcaseBusiness size={15} /> Agency portfolio{" "}
            <ArrowRight size={15} />
          </button>
        </nav>
      </header>
      <ValueSummary
        onProjectChange={selectProject}
        open={(target) => openAgency(true, target)}
      />
      <div className={css.sectionHead}>
        <Kicker>
          Operational evidence · {s.tenant} · {r.days} days
        </Kicker>
        <BasisLegend />
      </div>
      <div className={css.measuredStrip} data-basis="measured">
        <MetricStrip
          series={r.cases ? [trend, r.series[3]] : []}
          metrics={[
            {
              name: "Throughput",
              value: number(r.cases),
              note: "Measured · case endpoints " + prior + " → " + recent,
              color: "#75e3c2",
              icon: Activity,
            },
            {
              name: "Median cycle",
              value: r.cases ? number(r.cycle) : "—",
              unit: "h",
              note: "Measured · first to last record",
              color: "#87d2ea",
              icon: Clock3,
            },
            {
              name: "Studio completions",
              value: finished ? completed + "/" + finished : "—",
              note: finished
                ? "Measured · " + verified + " verified saved runs"
                : "No finished runs",
              color: "#c8b5f4",
              icon: Gauge,
            },
            {
              name: "Recommended actions",
              value: String(actions.length),
              note: r.auto + " automation candidates · scored",
              color: "#f0b27e",
              icon: Layers3,
            },
          ]}
        />
      </div>
      <OperationsField s={s} actions={actions} open={open} inspect={inspect} />
      <section
        className={skin.glass + " " + css.boundaries}
        aria-label="Evidence boundaries"
      >
        <header className={skin.briefHeader}>
          <Activity size={18} />
          <h2>From evidence to impact</h2>
        </header>
        <div className={skin.signalGrid + " " + css.ledger}>
          <article className={skin.signalCard} data-tone="ice">
            <Basis kind="measured" />
            <h3>What changed</h3>
            <p>
              Case endpoints moved from {prior} to {recent} across equal halves
              of this window. The last event is a proxy for completion. Cycle
              time includes unclassified gaps.
            </p>
            <div className={css.buttons}>
              <button
                className="btn"
                onClick={() => navigate("Continuous intelligence")}
              >
                Continuous
              </button>
              <button className="btn" onClick={() => map("twin")}>
                Operational twin
              </button>
              <button className="btn" onClick={() => map("atlas")}>
                Handoffs
              </button>
              <button className="btn" onClick={() => map("topology")}>
                Topology
              </button>
            </div>
          </article>
          <article className={skin.signalCard} data-tone="copper">
            <FocusStream />
            <Basis kind="simulated">Projected</Basis>
            <h3>Projected impact</h3>
            <p>
              Simulate each intervention above.{" "}
              {signals.scenario
                ? "Studio compares routing designs on matched cases."
                : ""}{" "}
              Staffing, active work logs, budgets and due dates are unavailable
              for this report.
            </p>
            <div className={css.buttons}>
              <button
                className="btn"
                onClick={() => navigate("Intelligence studio")}
              >
                Studio history
              </button>
              <button
                className="btn"
                onClick={() => navigate("Technical blueprint")}
              >
                Blueprint
              </button>
            </div>
          </article>
          <article className={skin.signalCard} data-tone="violet">
            <Basis kind="reconciled">Realised</Basis>
            <h3>Realised impact</h3>
            <p>Unknown. No linked post-rollout outcomes or payroll evidence.</p>
            <button className="btn" onClick={() => navigate("Data sources")}>
              Check source records <ArrowRight size={14} />
            </button>
          </article>
        </div>
      </section>
    </div>
  );
}

const views = [
  "Portfolio",
  "Evidence",
  "Simulation",
  "Execution",
  "History",
] as const;
type View = (typeof views)[number];
export function Agency({
  s,
  navigate,
  teamWorkspace,
  myWork,
}: Common & { teamWorkspace: () => void; myWork: () => void }) {
  const [runs, setRuns] = useState<Run[]>(() => {
    try {
      return portfolio(s);
    } catch {
      return [];
    }
  });
  const [selected, select] = useState(runs[0]?.project.id);
  const [view, setView] = useState<View>("Portfolio"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [guide, setGuide] = useState(false);
  const tabs = useRef<HTMLDivElement>(null);
  useRevealPressed(tabs, view);
  if (!runs.length)
    return (
      <p role="alert">
        Cannot read the local agency ledger. Check browser storage and reload.
      </p>
    );
  const run = runs.find((r) => r.project.id === selected)!;
  const p = run.project,
    d = discover(p),
    plan = forecast(run);
  async function send(cmd: Command | "reset") {
    setError("");
    setBusy(true);
    try {
      const next = await commit(s, run, cmd);
      setRuns((all) =>
        all.map((item) => (item.project.id === selected ? next : item)),
      );
      return next;
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  function show(next: View) {
    setView(next);
    setError("");
    if (
      !guide &&
      tabs.current &&
      tabs.current.getBoundingClientRect().top < 60
    ) {
      tabs.current.scrollIntoView({ block: "start" });
    }
  }
  const team = teamSummary(runs);
  const ranked = runs
    .map((item) => ({ item, plan: forecast(item) }))
    .sort(
      (a, b) => b.plan.late - a.plan.late || b.plan.exposure - a.plan.exposure,
    );
  const failures = run.log.filter((e) => e.event === "Failed").length,
    generated = run.log.filter((e) => e.event === "Generated").length;
  return (
    <div className={skin.fieldTheme + " " + css.page}>
      <div className={css.bar}>
        <div className={css.buttons}>
          <button
            className="btn"
            onClick={() => navigate("Executive intelligence")}
          >
            ← Workspace metrics
          </button>
          <button className="btn" onClick={myWork}>
            My Work
          </button>
          <button className="btn" onClick={teamWorkspace}>
            Team workspace
          </button>
          <select
            className="btn"
            aria-label="Agency project"
            value={selected}
            onChange={(e) => {
              select(e.target.value);
              setError("");
            }}
          >
            {runs.map((r) => (
              <option key={r.project.id} value={r.project.id}>
                {r.project.client}
              </option>
            ))}
          </select>
        </div>
        <button className="btn tour-launch" onClick={() => setGuide(true)}>
          <Clapperboard size={15} />
          90-second walkthrough
        </button>
      </div>
      {guide && (
        <AgencyGuide run={run} close={() => setGuide(false)} visit={show} />
      )}
      <div
        ref={tabs}
        className={css.tabs}
        role="group"
        aria-label="Delivery views"
      >
        {views.map((v) => (
          <button key={v} aria-pressed={view === v} onClick={() => show(v)}>
            {v}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <WorkspaceStage motionKey={selected + view}>
        <div className={css.page} key={selected + view}>
          {view === "Portfolio" ? (
            <div
              className={css.outlook}
              data-risk={plan.late > 0}
              aria-live="polite"
            >
              <div>
                <small>Simulated · {d.owner}</small>
                <strong>{risk(plan.late)}</strong>
                <span>Requested {p.requested}</span>
              </div>
              <div>
                <small>Projected launch</small>
                <strong>{plan.date}</strong>
                <span>
                  {plan.finishTime} · {d.pages.length} pages
                </span>
              </div>
              <div>
                <small>Delivery cost</small>
                <strong>{money(plan.cost)}</strong>
                <span>{plan.active} active h</span>
              </div>
              <div data-over={plan.exposure > 0}>
                <small>
                  {plan.exposure ? "Over budget" : "Budget remaining"}
                </small>
                <strong>{money(Math.abs(p.budget - plan.cost))}</strong>
                <span>{money(p.budget)} budget</span>
              </div>
            </div>
          ) : (
            <div className={css.bar}>
              <div>
                <Kicker>
                  {d.owner} · {d.pages.length} pages · requested {p.requested}
                </Kicker>
                <h2>{p.client}</h2>
              </div>
              <span
                aria-live="polite"
                className={css.forecast + " " + css.projection}
                data-risk={plan.late >= 0}
              >
                <Basis kind="simulated" />
                Projected {plan.date} at {plan.finishTime} · {risk(plan.late)} ·{" "}
                {plan.elapsed} work h · {money(plan.cost)}
              </span>
            </div>
          )}
          {view === "Portfolio" ? (
            <>
              <LaunchField
                run={run}
                ranked={ranked}
                choose={select}
                evidence={() => show("Evidence")}
                simulate={() => show("Simulation")}
              />
              <div>
                <MetricStrip
                  metrics={[
                    {
                      name: "Approval interval",
                      value: d.wait === null ? "—" : String(d.wait),
                      unit: "h",
                      note: "Measured · brand sign-off",
                      icon: Timer,
                      color: "#87d2ea",
                    },
                    {
                      name: "Week one",
                      value: plan.weekOne + "/" + plan.capacity,
                      unit: "h",
                      note: "Projected · available staff",
                      icon: Users,
                      color: "#75e3c2",
                    },
                    {
                      name: "Budget exposure",
                      value: money(plan.exposure),
                      note: "Above " + money(p.budget) + " · projected",
                      icon: Wallet,
                      color: "#f0b27e",
                    },
                    {
                      name: "Draft generation",
                      value:
                        generated + failures
                          ? generated + "/" + (generated + failures)
                          : "—",
                      note: failures + " failed attempts · local",
                      icon: Activity,
                      color: "#c8b5f4",
                    },
                  ]}
                />
              </div>
              <div>
                <aside className={css.surface}>
                  <Kicker>
                    {team.late} of {runs.length} late · {money(team.exposure)}{" "}
                    portfolio exposure above individual budgets
                  </Kicker>
                  <div className={css.bar}>
                    <h2>Critical path</h2>
                    <Basis kind="simulated" />
                  </div>
                  <BlueprintSequence
                    nodes={plan.critical.map((id) => graph(p)[id].title)}
                  />
                  <p>
                    {plan.active} h active · {plan.waiting} h total review
                    windows, some overlapping. Staff are allocated to this
                    project only.
                  </p>

                  <details>
                    <summary>Week one across the portfolio</summary>
                    <p>
                      Independently scheduled work against 40 hours per named
                      owner. Reconcile overbooking before committing dates.
                    </p>
                    {team.owners.map(([owner, h]) => (
                      <div key={owner} className={css.bar}>
                        <span>{owner}</span>
                        <span className={css.forecast} data-risk={h > 40}>
                          {h} / 40 h
                        </span>
                      </div>
                    ))}
                  </details>
                  <h3>Realised impact</h3>
                  <p>
                    Unavailable. These are fictional projects with no live
                    launches or billing records.
                  </p>
                </aside>
              </div>
            </>
          ) : view === "Evidence" ? (
            <AgencyEvidence run={run} next={() => show("Simulation")} />
          ) : view === "Simulation" ? (
            <Delivery
              run={run}
              send={send}
              busy={busy}
              next={() => show("Execution")}
            />
          ) : view === "Execution" ? (
            <RunDesk
              model={!!s.agency_model}
              run={run}
              send={send}
              busy={busy}
              history={() => show("History")}
            />
          ) : (
            <Trace run={run} back={() => show("Execution")} />
          )}
        </div>
      </WorkspaceStage>
    </div>
  );
}

function AgencyEvidence({ run, next }: { run: Run; next: () => void }) {
  const [system, setSystem] = useState("");
  const p = run.project,
    d = discover(p),
    state = evidenceState(p);
  return (
    <>
      <div className={css.split}>
        <section className={css.surface}>
          <FieldTitle title="Discovery transcript" icon={BriefcaseBusiness}>
            Gmail · discovery.txt
          </FieldTitle>
          <pre>{p.transcript}</pre>
          <p>
            Launch request · {p.requested} · budget {money(p.budget)}
          </p>
        </section>
        <section className={css.surface}>
          <FieldTitle title="Brand approval" icon={Clock3}>
            Drive · approved brand files
          </FieldTitle>
          <pre>{d.brand}</pre>
          <div className={css.delaySignal}>
            <FocusStream />
            <div className={skin.reading}>
              <strong>
                {d.wait ?? "—"}
                <small>h</small>
              </strong>
              <span>elapsed before approval</span>
            </div>
          </div>
          <p>
            {p.id}-intake.csv · rows 4–5 · {p.records[3].timestamp} →{" "}
            {p.records[4].timestamp}. Elapsed time only. No time sheets
            supplied.
          </p>
          <button className="btn primary" onClick={next}>
            Simulate delivery <ArrowRight size={14} />
          </button>
        </section>
      </div>
      {system ? (
        <>
          <button className="btn" onClick={() => setSystem("")}>
            Back to handoffs
          </button>
          <SystemTopology s={state} selected={system} select={setSystem} />
        </>
      ) : (
        <HandoffAtlas s={state} openSystem={setSystem} />
      )}
    </>
  );
}

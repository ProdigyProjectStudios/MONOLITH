"use client";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowRight, Network, Route } from "lucide-react";
import ov from "./Overview.module.css";
import { FieldTitle, Topology } from "./Overview";
import HandoffBackdrop from "./HandoffBackdrop";
import { buildFieldEvidence, linkId } from "./overview/fieldEvidence";
import type { State, Rec } from "../lib/types";
import { forecast, graph, ids, type Run, type Id } from "../lib/agency";
import type { FieldLink, FieldSystem } from "./Topology";
import atlas from "./HandoffAtlas.module.css";
import css from "./Executive.module.css";
import { Basis, type BasisKind } from "./Basis";

export function Field({
  label,
  title,
  systems,
  links,
  unit,
  children,
  index,
  metrics,
  selected,
  choose,
}: {
  label: string;
  title: string;
  systems: FieldSystem[];
  links: FieldLink[];
  unit: string;
  children: ReactNode;
  index: ReactNode;
  metrics: [string, string, BasisKind?][];
  selected: string;
  choose: (id: string) => void;
}) {
  const [full, expand] = useState(false);
  const caption =
    label === "Measured operations"
      ? "Nodes show event volume. Follow a handoff to find the systems behind a recommendation."
      : label === "Team capacity"
        ? "Nodes show remaining active hours by department. Lines mark required handoffs. Select a department to open its work."
        : "Nodes show planned effort by phase. Follow the links to inspect approval delays and compare schedules.";
  return (
    <section className={atlas.atlas} aria-label={label}>
      <div
        className={[atlas.layout, css.visual, full ? css.full : ""].join(" ")}
      >
        <article className={atlas.field}>
          <div className={atlas.chamber}>
            <HandoffBackdrop
              warm={systems.some((s) => s.tone === "pressure")}
            />
            <header className={ov.fieldHeader}>
              <FieldTitle icon={Network} title={title}>
                {label} · {systems.length} nodes / {links.length} links
              </FieldTitle>
            </header>
            <div className={css.fieldControls}>
              <p>{caption}</p>
              <div className={css.bar}>
                <select
                  aria-label={"Inspect " + label.toLowerCase() + " as a list"}
                  value={selected}
                  onChange={(e) => choose(e.target.value)}
                >
                  {!selected && <option value="">Select a system</option>}
                  {systems.map((n) => (
                    <option key={n.id || n.name} value={n.id || n.name}>
                      {n.name} · {n.count} {unit}
                    </option>
                  ))}
                </select>
                <button
                  className={ov.mapLink}
                  aria-pressed={full}
                  onClick={() => expand(!full)}
                >
                  {full ? "Compact view" : "Expand visualisation"}
                </button>
              </div>
            </div>
            {systems.length > 0 && (
              <div className={css.canvas}>
                <Topology
                  overviewLayout
                  systems={systems}
                  links={links}
                  selected={selected}
                  unit={unit}
                  onSelect={choose}
                  ariaLabel={label + " · inspect a node"}
                />
              </div>
            )}
            <div className={css.focus} aria-live="polite">
              {children}
            </div>
          </div>
          <dl className={atlas.metrics}>
            {metrics.map(([key, value, basis]) => (
              <div key={key} className={css.metric} data-basis={basis}>
                <dt>
                  {key}
                  {basis && <Basis kind={basis} />}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </article>
        <aside className={atlas.register}>{index}</aside>
      </div>
    </section>
  );
}

export function OperationsField({
  s,
  actions,
  open,
  inspect,
}: {
  s: State;
  actions: Rec[];
  open: (r: Rec, tab: "Evidence" | "Scenario") => void;
  inspect: (name: string) => void;
}) {
  const [picked, pick] = useState(""),
    [action, setAction] = useState("");
  const r = s.report;
  const evidence = useMemo(
    () => buildFieldEvidence(r, s.data.events, s.data.sources),
    [s],
  );
  const systems = useMemo(
    () =>
      r.systems.map((system) => ({
        ...system,
        tone: evidence.pressure.has(system.name)
          ? ("pressure" as const)
          : ("flow" as const),
      })),
    [evidence, r],
  );
  const links = useMemo(
    () => r.links.map((l) => ({ ...l, id: linkId(l.source, l.target) })),
    [r],
  );
  const system = evidence.systems.get(picked);
  const rec = actions.find((a) => a.id === action) ?? actions[0];
  const title = system?.name ?? rec?.title ?? "Source coverage";
  return (
    <Field
      label="Measured operations"
      title={title}
      systems={systems}
      links={links}
      unit="events"
      selected={picked}
      choose={pick}
      metrics={
        system
          ? [
              ["Events", String(system.count), "measured"],
              ["Cases", String(system.cases), "measured"],
              [
                "Share of events",
                (system.share * 100).toFixed(1) + "%",
                "measured",
              ],
            ]
          : [
              ["Matched cases", rec ? String(rec.cases) : "—", "measured"],
              ["Median interval", rec ? rec.hours + " h" : "—", "measured"],
              ["Suitability", rec ? rec.score + "/100" : "—"],
            ]
      }
      index={
        <>
          <header>
            <div className={atlas.eyeline}>By suitability</div>
            <h2>Recommended actions</h2>
          </header>
          <div className={atlas.list + " " + css.priorities}>
            {actions.map((a, i) => (
              <button
                key={a.id}
                aria-pressed={!system && rec === a}
                onClick={() => {
                  pick("");
                  setAction(a.id);
                }}
              >
                <span>
                  0{i + 1} · {a.title}
                </span>
                <b>{a.score}</b>
              </button>
            ))}
          </div>
          <div className={css.focus}>
            {rec ? (
              <>
                <p>{rec.observed}</p>
                <p>{rec.action}</p>
                <div className={css.buttons}>
                  <button className="btn" onClick={() => open(rec, "Evidence")}>
                    Evidence
                  </button>
                  <button
                    className="btn primary"
                    onClick={() => open(rec, "Scenario")}
                  >
                    Simulate <ArrowRight size={14} />
                  </button>
                </div>
              </>
            ) : (
              <p>No ranked actions. Check source coverage.</p>
            )}
          </div>
        </>
      }
    >
      {system ? (
        <div className={css.bar}>
          <span>
            {system.activities
              .slice(0, 2)
              .map((a) => a.name)
              .join(" · ")}
          </span>
          <button className="btn" onClick={() => inspect(system.name)}>
            Inspect in topology <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <p>
          System volume and directed handoffs across {r.cases} cases. Select a
          system to inspect its evidence.
        </p>
      )}
    </Field>
  );
}

const phases: { id: string; name: string; items: Id[] }[] = [
  {
    id: "discovery",
    name: "Planning",
    items: ["scope", "cost", "position", "map"],
  },
  {
    id: "production",
    name: "Production",
    items: ["creative", "technical", "seo", "copy"],
  },
  {
    id: "delivery",
    name: "Delivery",
    items: ["tasks", "build", "schedule", "qa"],
  },
  { id: "approval", name: "Sign-off", items: ["mail", "review", "launch"] },
];
const phaseOf = (id: Id) => phases.find((phase) => phase.items.includes(id))!;
export function LaunchField({
  run,
  ranked,
  choose,
  evidence,
  simulate,
}: {
  run: Run;
  ranked: { item: Run; plan: ReturnType<typeof forecast> }[];
  choose: (id: string) => void;
  evidence: () => void;
  simulate: () => void;
}) {
  const [selected, pick] = useState("delivery");
  const phase = phases.find((g) => g.id === selected) ?? phases[2];
  const { plan, steps, systems, links } = useMemo(() => {
    const plan = forecast(run),
      steps = graph(run.project);
    const systems = phases.map(({ id, name, items }) => {
      const count = plan.rows
        .filter((row) => items.includes(row.id))
        .reduce((n, r) => n + r.hours, 0);
      return { id, name, count, detail: count + " active h" };
    });
    const connections = new Map<string, FieldLink>();
    for (const id of ids)
      for (const dep of steps[id].deps) {
        const source = phaseOf(dep).id,
          target = phaseOf(id).id;
        if (source === target) continue;
        const key = linkId(source, target);
        const edge = connections.get(key) ?? {
          id: key,
          source,
          target,
          count: 0,
        };
        edge.count++;
        connections.set(key, edge);
      }
    return { plan, steps, systems, links: [...connections.values()] };
  }, [run]);
  const work = plan.rows.filter((row) => phase.items.includes(row.id));
  const wait = work.reduce((n, r) => n + r.wait, 0);
  return (
    <Field
      label="Projected delivery"
      title={run.project.client}
      systems={systems}
      links={links}
      selected={selected}
      choose={pick}
      unit="active h"
      metrics={[
        ["Active effort", plan.active + " h", "simulated"],
        ["Review windows", plan.waiting + " h", "simulated"],
        ["Feasible launch", plan.date, "simulated"],
      ]}
      index={
        <>
          <header>
            <div className={atlas.eyeline}>
              <Route size={16} /> Deadline risk
            </div>
            <h2>Delivery priorities</h2>
            <p>By lateness, then exposure</p>
          </header>
          <div className={atlas.list + " " + css.priorities}>
            {ranked.map(({ item, plan: f }, i) => (
              <button
                key={item.project.id}
                data-risk={f.late > 0}
                aria-pressed={item === run}
                onClick={() => choose(item.project.id)}
              >
                <span>
                  0{i + 1} · {item.project.client}
                </span>
                <b>
                  {f.late === 0
                    ? "No buffer"
                    : Math.abs(f.late) + (f.late > 0 ? "d late" : "d spare")}
                </b>
              </button>
            ))}
          </div>
          <div className={css.focus}>
            <p>
              {plan.late >= 0
                ? "Agree a shorter review window or move the deadline."
                : plan.exposure
                  ? "Review the budget with the project owner."
                  : "Confirm scope and protect the launch buffer."}
            </p>
            <button className="btn" onClick={evidence}>
              Inspect evidence <ArrowRight size={14} />
            </button>
            <button className="btn primary" onClick={simulate}>
              Compare schedules <ArrowRight size={14} />
            </button>
          </div>
        </>
      }
    >
      <div className={css.bar}>
        <strong>
          {phase.name} · {wait} h in review windows
        </strong>
        <span>
          {
            phase.items.filter((id) => run.versions[id]?.status === "approved")
              .length
          }{" "}
          / {phase.items.length} approved
        </span>
        <button className="btn" onClick={simulate}>
          Test review windows
        </button>
      </div>
      <p>
        {work
          .map((row) => steps[row.id].title + " " + row.hours + " h")
          .join("  /  ")}
      </p>
    </Field>
  );
}

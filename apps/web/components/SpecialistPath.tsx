"use client";
import { Topology } from "./Overview";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, ListOrdered, LockKeyhole } from "lucide-react";
import { type Desk } from "../lib/team";
import { work, type Work, type Visit, type handoffFlow } from "../lib/teamWork";
import s from "./Specialist.module.css";

export function SpecialistPath({
  desk,
  selected,
  visit,
}: {
  desk: Desk;
  selected: string;
  visit: Visit;
}) {
  const { team, p } = desk;
  const [expanded, expand] = useState(false);
  const [inspect, set] = useState("");
  const tasks = Object.keys(team.steps).map((k) => work(team, p, k));
  const active =
    tasks.find((t) => t.key === inspect) ??
    tasks.find((t) => t.key === selected)!;
  return (
    <div className={s.path} role="group" aria-label="Production sequence">
      <div className={s.line}>
        <span>
          <b>
            {tasks.filter((t) => t.state === "approved").length} /{" "}
            {tasks.length}
          </b>{" "}
          approved
        </span>
        <span className={s.preview}>
          {active.title} · {active.status}
        </span>
        <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
          <ListOrdered size={15} />
          {expanded ? "Collapse stages" : "All stages"}
        </button>
      </div>
      <div
        className={s.stages}
        data-expanded={expanded}
        onMouseLeave={() => set("")}
      >
        {tasks.map((t, i) => (
          <button
            key={t.key}
            aria-label={t.title + " · " + t.status}
            title={t.title + " · " + t.status}
            data-state={t.state}
            aria-pressed={t.key === selected}
            onFocus={() => set(t.key)}
            onBlur={() => set("")}
            onMouseEnter={() => set(t.key)}
            onClick={() => {
              expand(false);
              set("");
              visit(t.target);
            }}
          >
            <i>
              {t.state === "approved" ? (
                <Check size={14} />
              ) : t.state === "blocked" && expanded ? (
                <LockKeyhole size={13} />
              ) : (
                String(i + 1).padStart(2, "0")
              )}
            </i>
            {expanded && (
              <span>
                {t.title}
                <small>{t.status}</small>
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export function RevisionCompare({
  previous,
  current,
  version,
  dirty,
}: {
  previous?: string;
  current: string;
  version: number;
  dirty: boolean;
}) {
  if (previous === undefined) return null;
  const a = previous.split("\n"),
    b = current.split("\n");
  const indices = Array.from(
    { length: Math.max(a.length, b.length) },
    (_, i) => i,
  ).filter((i) => a[i] !== b[i]);
  return (
    <details className={s.compare}>
      <summary>
        Compare with v{dirty ? version : version - 1} ·{" "}
        {indices.length
          ? indices.length + " changed line positions"
          : "identical text"}
      </summary>
      {indices.map((i) => (
        <div key={i}>
          <small>Line {i + 1}</small>
          {a[i] !== undefined && <del>{a[i]}</del>}
          {b[i] !== undefined && <ins>{b[i]}</ins>}
        </div>
      ))}
    </details>
  );
}

// The same direct edges drive the map, keyboard list and approval impact.
// Local IDs stay compatible with deep links. A project boundary is explicit.
export function SpecialistField({
  desk,
  item,
  flow,
  visit,
  compact,
  expanded,
  children,
}: {
  desk: Desk;
  item: Work;
  flow: ReturnType<typeof handoffFlow>;
  visit: Visit;
  compact: boolean;
  expanded: boolean;
  children: ReactNode;
}) {
  const { team, p } = desk;
  const { inputs, outputs, clears, remaining } = flow;
  const [shown, reveal] = useState(false);
  const [side, choose] = useState<"inputs" | "outputs">();
  const [selection, set] = useState("");
  // Keep the Overview scene intact when focusing another row or typing.
  const { id, label, nodes, systems, links } = useMemo(() => {
    const id = (x: Work) => (x.p.id === p.id ? x.key : x.p.id + "/" + x.key);
    const label = (x: Work) =>
      x.p.id === p.id ? x.title : x.p.name + " / " + x.title;
    const nodes = [...inputs, item, ...outputs];
    const systems = nodes.map((x) => ({
      id: id(x),
      name: label(x),
      count: x.p.budget.estimates[x.key],
      detail: x.status,
      tone:
        x === item
          ? ("investigation" as const)
          : ["review", "failed", "expired", "rejected", "qa"].includes(x.state)
            ? ("pressure" as const)
            : ("flow" as const),
    }));
    const links = [
      ...inputs.map((x) => ({ source: id(x), target: item.key })),
      ...outputs.map((x) => ({ source: item.key, target: id(x) })),
    ].map((link) => ({
      ...link,
      count: 1,
      id: link.source + "-" + link.target,
    }));
    return { id, label, nodes, systems, links };
  }, [p.id, inputs, outputs, item]);
  const selected = nodes.find((x) => id(x) === selection) ?? item;
  const incoming =
    inputs.length > 0 &&
    (!outputs.length || (side ? side === "inputs" : !!item.blockers.length));
  const rows = incoming ? inputs : outputs;
  const changeSide = (next: "inputs" | "outputs") => {
    choose(next);
    set("");
  };
  function inspect(value: string) {
    set(value);
    if (value && value !== item.key)
      choose(inputs.some((x) => id(x) === value) ? "inputs" : "outputs");
  }
  return (
    <div className={s.stageLead} data-compact={compact}>
      <div className={s.name}>
        {children}
        {!compact && rows.length > 0 && (
          <section className={s.transfer} aria-label="Department handoffs">
            <div
              className={s.directions}
              role="group"
              aria-label="Handoff direction"
            >
              {inputs.length > 0 && (
                <button
                  aria-pressed={incoming}
                  onClick={() => changeSide("inputs")}
                >
                  Inputs{" "}
                  <b>
                    {inputs.length - item.blockers.length} / {inputs.length}
                  </b>
                </button>
              )}
              {outputs.length > 0 && (
                <button
                  aria-pressed={!incoming}
                  onClick={() => changeSide("outputs")}
                >
                  Next steps <b>{outputs.length}</b>
                </button>
              )}
            </div>
            <div
              key={incoming ? "inputs" : "outputs"}
              className={s.routes}
              aria-live="polite"
            >
              <p>
                {incoming
                  ? item.blockers.length
                    ? item.blockers.length === 1
                      ? "One approval still needed"
                      : item.blockers.length + " approvals still needed"
                    : "All required inputs approved"
                  : clears.length
                    ? "Approval unblocks " + clears.map(label).join(" and ")
                    : "Work that depends on " + item.title}
              </p>
              {rows.map((x) => {
                const v = x.p.nodes[x.key].versions.at(-1);
                const version =
                  v &&
                  x.p.nodes[x.key].state !== "pending" &&
                  (x.state !== "approved" || v.decision === "approved")
                    ? " · v" + v.version
                    : "";
                const other = remaining(x);
                const detail = clears.includes(x)
                  ? "Waiting only on this"
                  : !incoming && x.state === "blocked" && other.length
                    ? (item.state === "approved" ? "Needs " : "Also needs ") +
                      other
                        .map(
                          (b) =>
                            (b.p.id !== p.id ? b.p.name + " / " : "") +
                            team.steps[b.key][0],
                        )
                        .join(", ")
                    : x.status +
                      version +
                      (x.state === "approved" &&
                      v?.decision === "approved" &&
                      v.reviewer
                        ? " by " + v.reviewer
                        : "");
                return (
                  <button
                    key={id(x)}
                    aria-label={
                      "Follow handoff · " +
                      label(x) +
                      " · " +
                      team.steps[x.key][1] +
                      (x.assignee ? " · " + x.assignee : "") +
                      " · " +
                      detail
                    }
                    data-state={x.state}
                    data-selected={selected === x}
                    onFocus={() => set(id(x))}
                    onMouseEnter={() => set(id(x))}
                    onClick={() => visit(x.target)}
                  >
                    <span>
                      <b>{label(x)}</b>
                      <small>
                        {team.steps[x.key][1]}
                        {x.assignee ? " · " + x.assignee : ""}
                      </small>
                    </span>
                    <span>{detail}</span>
                    <ArrowUpRight size={16} />
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>
      {!compact && (
        <div className={s.handoffs} data-open={shown || expanded}>
          {!expanded && (
            <button
              className={s.showPath}
              aria-expanded={shown}
              onClick={() => reveal(!shown)}
            >
              {shown ? "Hide handoffs" : "Explore handoffs"} · {links.length}
            </button>
          )}
          <div className={s.map} data-dense={systems.length > 4}>
            <Topology
              overviewLayout
              systems={systems}
              links={links}
              unit="estimated h"
              ariaLabel="Deliverable handoffs"
              controls={false}
              selected={id(selected)}
              onSelect={(value) => inspect(value || item.key)}
            />
          </div>
          <div className={s.mapFoot}>
            <select
              aria-label="Inspect a handoff"
              value={id(selected)}
              onChange={(e) => inspect(e.target.value)}
            >
              {systems.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
            <small>
              {selected.p.budget.estimates[selected.key]} h estimated
            </small>
            {selected !== item && (
              <button onClick={() => visit(selected.target)}>
                {selected.status} · View →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

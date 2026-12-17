"use client";
import { useEffect, useState, useMemo, useRef } from "react";
import {
  ArrowRight,
  ArrowDownUp,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Layers3,
  Network,
  Repeat2,
  Search,
  ShieldCheck,
  Split,
  Waypoints,
  X,
} from "lucide-react";
import type { State } from "../lib/types";
import { post, server } from "../lib/client";
import { runtimeTask } from "../lib/runtime";
import {
  type Signal,
  type Summary,
  type Discovery,
  type Stage,
  type Ref,
  links,
  recommendation,
  duration,
  fmt,
  changeLabel,
} from "../lib/solutions";
import c from "./Discovery.module.css";
import { OpportunityTerrain } from "./OpportunityTerrain";
import d from "./InvestigationDesk.module.css";

type Props = {
  r: Discovery;
  s: Signal;
  workspace: State;
  compare?: Summary;
  go: (stage: Stage, id?: string) => void;
};
type RecordRow = {
  case: string;
  index: number;
  skipped: number;
  total: number;
  shared: boolean;
  repeat: boolean;
  hours: number;
  events: Ref[];
};
type Trace = {
  rows: RecordRow[];
  matches: number;
  fingerprint: string;
  shared: number;
  unique: number;
  buckets: number[];
  first: number;
};
function useCases(
  { r, s, workspace, compare }: Props,
  offset = 0,
  search = "",
  enabled = true,
) {
  const [state, set] = useState<{ v?: Trace; e?: string; buckets?: number[] }>(
    {},
  );
  const id = compare?.id;
  useEffect(() => {
    let live = true;
    set((old) => ({ buckets: old.v?.buckets ?? old.buckets }));
    if (!enabled) return;
    const query = {
      signal: s.id,
      sample: r.sample,
      days: r.days,
      compare: id ?? null,
      offset,
      search,
    };
    const task: Promise<Trace> = server
      ? post("solutions/trace", query)
      : runtimeTask("discoveryTrace", {
          data: r.sample === "workspace" ? workspace.data : {},
          query,
        });
    task
      .then((v) => {
        if (v.fingerprint !== r.fingerprint)
          throw Error(
            "Records changed. Reload the workspace to refresh evidence.",
          );
        if (live) set({ v });
      })
      .catch((e) => {
        if (live) set({ e: e.message });
      });
    return () => {
      live = false;
    };
  }, [id, offset, search, workspace.data, r, s.id, enabled]);
  return state;
}

const measures = {
  elapsed: { title: "Elapsed time", Icon: Clock3 },
  median: { title: "Typical delay", Icon: ChartNoAxesColumn },
  count: { title: "Frequency", Icon: Repeat2 },
  complexity: { title: "Complexity", Icon: Layers3 },
};
type Metric = keyof typeof measures;
const value = (n: number, m: Metric) =>
  m === "elapsed" || m === "median"
    ? duration(n)
    : m === "complexity"
      ? n + "/5"
      : fmt(n);
const two = (n: number) => String(n).padStart(2, "0");

export function Landscape(props: Props & { pin: (id?: string) => void }) {
  const { r, s, go, compare, pin } = props;
  const [metric, sort] = useState<Metric>("elapsed"),
    [tag, filter] = useState(""),
    [q, query] = useState(""),
    [unit, setUnit] = useState("");
  const all = useMemo(() => links(r), [r]);
  const sorted = useMemo(
    () =>
      all
        .filter(
          (x) =>
            (!tag || x.tags.includes(tag)) &&
            (!unit || [...x.departments, ...x.systems].includes(unit)) &&
            [x.start, x.end, ...x.systems, ...x.departments]
              .join(" ")
              .toLowerCase()
              .includes(q.trim().toLowerCase()),
        )
        .sort((a, b) => b[metric] - a[metric] || b.elapsed - a.elapsed),
    [all, tag, unit, q, metric],
  );
  const index = Math.max(
      0,
      sorted.findIndex((x) => x.id === s.id),
    ),
    active = sorted[index],
    from = Math.floor(index / 8) * 8,
    rows = sorted.slice(from, from + 8);
  const select = (id: string) => {
    if (compare?.id === id) pin(active.id);
    go("Opportunities", id);
  };
  const maximum = rows[0]?.[metric] || 1;
  const totalElapsed = sorted.reduce((sum, x) => sum + x.elapsed, 0);
  const [matrix, toggle] = useState(false),
    [filters, expand] = useState(false);
  const { v, e } = useCases(props, 0, "", !!compare && active?.id === s.id);
  const reset = () => {
    filter("");
    setUnit("");
    query("");
  };
  useEffect(() => {
    if (active && s.id !== active.id) select(active.id);
  }, [active?.id]);
  return (
    <>
      <section className={d.stage}>
        {active ? (
          <div className={d.visual}>
            <div className={c.row}>
              <span className={c.kicker}>
                <Waypoints size={15} />
                Opportunity landscape
              </span>
              <button
                className={d.switcher}
                aria-pressed={matrix}
                onClick={() => toggle(!matrix)}
              >
                <ArrowDownUp size={14} />
                {matrix ? "Ranked view" : "Effort matrix"}
              </button>
            </div>
            <div className={d.insight} aria-live="polite">
              <div>
                <small>
                  {active.start} <ArrowRight size={14} />
                </small>
                <h2>{active.end}</h2>
              </div>
              <div className={d.total}>
                <strong>
                  {metric === "elapsed" && totalElapsed
                    ? fmt((100 * active.elapsed) / totalElapsed, 1) + "%"
                    : fmt((100 * active.cases) / r.cases, 1) + "%"}
                </strong>
                <small>
                  {metric === "elapsed" && totalElapsed
                    ? sorted.length === all.length
                      ? "of all elapsed time"
                      : "of filtered time"
                    : "of all cases"}
                </small>
              </div>
            </div>
            <div className={d.metrics}>
              {(Object.keys(measures) as Metric[]).map((k) => {
                const { title, Icon } = measures[k];
                return (
                  <button
                    key={k}
                    aria-pressed={metric === k}
                    onClick={() => {
                      sort(k);
                      toggle(false);
                    }}
                  >
                    <small>
                      <Icon size={14} />
                      {title}
                    </small>
                    <b>{value(active[k], k)}</b>
                  </button>
                );
              })}
            </div>
            {matrix ? (
              <Matrix list={sorted} active={active} pick={select} />
            ) : (
              <OpportunityTerrain
                active={active.id}
                pinned={compare?.id}
                pick={select}
                peaks={rows.map((x, i) => ({
                  id: x.id,
                  name: x.start + " to " + x.end,
                  label: value(x[metric], metric),
                  rank: two(from + i + 1),
                  level: x[metric] / maximum,
                }))}
              />
            )}
            <div className={d.caption}>
              <span>
                {matrix
                  ? "Total elapsed time by complexity"
                  : "Peak height · " + measures[metric].title.toLowerCase()}
              </span>
              <div>
                <button
                  aria-label="Previous eight"
                  disabled={!from}
                  onClick={() => select(sorted[from - 8].id)}
                >
                  <ChevronLeft size={16} />
                </button>
                {from + 1}–{from + rows.length} of {sorted.length}
                <button
                  aria-label="Next eight"
                  disabled={from + 8 >= sorted.length}
                  onClick={() => select(sorted[from + 8].id)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
            <div className={d.takeaway}>
              <div>
                <div className={c.kicker}>
                  {fmt(active.cases)} cases · {active.support} support
                </div>
                <p>{recommendation(active).why}</p>
              </div>{" "}
              <div className={d.actions}>
                <button
                  className={c.cta}
                  onClick={() => go("Evidence", active.id)}
                >
                  Investigate <ArrowRight size={15} />
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    if (compare) pin();
                    else {
                      pin(active.id);
                      select(sorted[(index + 1) % sorted.length].id);
                    }
                  }}
                  disabled={sorted.length < 2 && !compare}
                >
                  <Split size={15} />
                  {compare ? "End comparison" : "Compare links"}
                </button>
              </div>
            </div>
            {compare && (
              <div className={d.duel} role="status">
                Pinned · {compare.end}{" "}
                <b>
                  {v
                    ? fmt(v.shared) + " shared cases"
                    : e || "Checking overlap…"}
                </b>
              </div>
            )}
          </div>
        ) : (
          <div className={d.visual}>
            <h2>No matching transitions</h2>
            <button className="btn" onClick={reset}>
              Show all transitions
            </button>
          </div>
        )}
        <aside className={d.ranks} aria-label="Ranked transitions">
          <div className={c.row}>
            <span className={c.kicker}>
              Ranked transitions · {sorted.length}
            </span>
            <small>{measures[metric].title}</small>
          </div>
          <button
            className={d.mobileToggle}
            aria-expanded={filters}
            onClick={() => expand(!filters)}
          >
            <Search size={14} /> Search & filters · {sorted.length} links
          </button>
          <div className={d.tools} data-open={filters}>
            <label>
              <Search size={16} />
              <input
                aria-label="Find a transition"
                placeholder="Search activities or systems"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
            </label>
            <select
              aria-label="Signal filter"
              value={tag}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All signals</option>
              {Array.from(new Set(all.flatMap((x) => x.tags))).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select
              aria-label="Department or system"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              <option value="">All departments & systems</option>
              {Array.from(
                new Set(
                  all.flatMap((x) =>
                    [...x.departments, ...x.systems].filter(Boolean),
                  ),
                ),
              )
                .sort()
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
            {(q || unit || tag) && (
              <button onClick={reset}>Clear filters</button>
            )}
          </div>
          {rows.map((x, i) => (
            <button
              key={x.id}
              aria-pressed={active.id === x.id}
              onClick={() => select(x.id)}
            >
              <em>{two(from + i + 1)}</em>
              <span>
                <b>{x.end}</b>
                <small>From {x.start}</small>
              </span>
              <strong>
                {value(x[metric], metric)}
                <i style={{ width: (100 * x[metric]) / maximum + "%" }} />
              </strong>
            </button>
          ))}
        </aside>
      </section>
      {active && compare && (
        <section className={c.panel}>
          <div className={c.kicker}>
            Shared workload · select a different peak to compare
          </div>
          <h2>
            {v
              ? fmt(v.shared) + " of " + fmt(v.unique) + " cases overlap"
              : e || "Checking case records…"}
          </h2>
          <p>
            Check for duplicate effort before combining benefits. A shared case
            can involve separate work.
          </p>
          <div className={c.grid}>
            {[compare, active].map((x, i) => (
              <div className={d.compare} key={i}>
                <small>{i ? "Selected transition" : "Pinned transition"}</small>
                <h3>
                  {x.start} → {x.end}
                </h3>
                <div className={c.facts}>
                  <span>
                    Cases<b>{x.cases}</b>
                  </span>
                  <span>
                    Median<b>{duration(x.median)}</b>
                  </span>
                  <span>
                    Revisits<b>{x.repeats}</b>
                  </span>
                </div>
                {changeLabel(x)}
              </div>
            ))}
          </div>
        </section>
      )}
      <details>
        <summary>How the ranking works</summary>
        <p>
          Peak heights use the largest value on the current page as the scale.
          Select a metric to rank transitions independently. Elapsed time
          includes waiting. Typical delay is the median interval. Complexity
          starts at one, plus one each for a department change, a system change,
          a repeat and a possible review. Validate actual build effort with
          engineering.
        </p>
      </details>{" "}
    </>
  );
}

function Matrix({
  list,
  active,
  pick,
}: {
  list: Summary[];
  active: Summary;
  pick: (id: string) => void;
}) {
  const high = list.reduce((m, x) => Math.max(m, x.elapsed), 0);
  const limits = [0.5, 0.2, 0.08, 0.02, 0].map((n) => n * high);
  return (
    <div className={c.plot}>
      {limits.map((limit, i) => (
        <div className={c.band} key={i}>
          <small>{i === 4 ? "Rest" : "≥ " + duration(limit)}</small>
          {[1, 2, 3, 4, 5].map((level) => {
            const group = list.filter(
              (x) =>
                x.complexity === level &&
                x.elapsed >= limit &&
                (!i || x.elapsed < limits[i - 1]),
            );
            if (!group.length) return <span key={level}>·</span>;
            const j = group.indexOf(active);
            return (
              <button
                key={level}
                aria-label={
                  group.length +
                  " links, complexity " +
                  level +
                  ", cycle selection"
                }
                aria-pressed={j >= 0}
                style={{ width: Math.min(46, 27 + group.length * 3) }}
                onClick={() => pick(group[(j + 1) % group.length].id)}
              >
                {group.length}
              </button>
            );
          })}
        </div>
      ))}
      <div className={c.band}>
        <small>Score</small>
        {[1, 2, 3, 4, 5].map((n) => (
          <small key={n}>{n}</small>
        ))}
      </div>
    </div>
  );
}

const bins = ["<1h", "1–4h", "4–12h", "12–24h", "1–2d", "2d+"];
const binNames = [
  "under an hour",
  "1–4 hours",
  "4–12 hours",
  "12–24 hours",
  "1–2 days",
  "at least 2 days",
];
type Band = { bin: number; start: number; count: number };

function Intervals({
  buckets,
  selected,
  change,
  inspect,
}: {
  buckets: number[];
  selected?: Band;
  change: (band?: Band) => void;
  inspect: () => void;
}) {
  const max = Math.max(...buckets);
  const total = buckets.reduce((a, b) => a + b, 0);
  const focus = selected?.bin ?? buckets.indexOf(max);
  const share = (100 * buckets[focus]) / total;
  const unit = Math.max(1, Math.ceil(max / 112));
  const rows = Math.max(5, Math.ceil(max / unit / 8));
  return (
    <>
      <h2 className={d.concentration}>
        <strong>{fmt(share, 1)}%</strong> took {binNames[focus]}
      </h2>
      <div
        className={d.hist}
        role="group"
        aria-label="Filter occurrences by elapsed interval"
      >
        {buckets.map((n, i) => {
          // The trace is sorted longest first. Each bin is one contiguous page range.
          const start = buckets.slice(i + 1).reduce((a, b) => a + b, 0);
          return (
            <button
              key={i}
              disabled={!n}
              aria-label={"Filter " + bins[i] + ", " + fmt(n) + " occurrences"}
              data-highlight={focus === i}
              aria-pressed={selected?.bin === i}
              onClick={() =>
                change(
                  i === selected?.bin ? undefined : { start, count: n, bin: i },
                )
              }
            >
              <strong>{fmt(n)}</strong>
              <svg
                viewBox={"0 0 80 " + rows * 10}
                aria-hidden="true"
                preserveAspectRatio="none"
              >
                {Array.from({ length: rows * 8 }, (_, j) => {
                  const fraction = Math.min(1, Math.max(0, n / unit - j));
                  return (
                    <g
                      key={j}
                      transform={
                        "translate(" +
                        (10 * (j % 8) + 1) +
                        " " +
                        (10 * (rows - 1 - Math.floor(j / 8)) + 1) +
                        ")"
                      }
                    >
                      <rect width="8" height="8" rx="1.5" fill="#709e9121" />
                      {fraction > 0 && (
                        <rect
                          width={8 * fraction}
                          height="8"
                          rx="1.5"
                          fill="currentColor"
                          opacity={0.55 + (0.45 * j) / Math.max(1, n / unit)}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>
              <small>{bins[i]}</small>
            </button>
          );
        })}
      </div>
      <div className={d.histKey}>
        <small>
          1 cell = {fmt(unit)} {unit === 1 ? "occurrence" : "occurrences"}
        </small>
        <button onClick={inspect}>
          Inspect {fmt(selected?.count ?? total)} intervals{" "}
          <ArrowRight size={14} />
        </button>
      </div>
    </>
  );
}

export function Evidence(props: Props) {
  const { s, r, go, compare, workspace } = props;
  const [offset, page] = useState(0),
    [filter, setFilter] = useState(""),
    [query, search] = useState(""),
    [index, select] = useState(0);
  const [band, setBand] = useState<Band>();
  const [pin, keep] = useState<RecordRow>();
  const explorer = useRef<HTMLHeadingElement>(null);
  const { v, e, buckets } = useCases(
    props,
    (band?.start ?? 0) + offset,
    filter,
  );
  const counts = v?.buckets ?? buckets;
  const matches = band?.count ?? v?.matches ?? 0;
  const records = v?.rows.slice(0, Math.max(0, matches - offset));
  const row = records?.[index];
  function slice(next?: Band) {
    setBand(next);
    search("");
    setFilter("");
    page(0);
    select(0);
  }
  function inspect() {
    if (filter) slice();
    explorer.current?.focus({ preventScroll: true });
    explorer.current?.scrollIntoView({ block: "start" });
  }
  const [lens, choose] = useState("Process");
  const advice = recommendation(s);
  const prompts: Record<string, string[]> = {
    Process: [
      advice.why,
      s.ties
        ? fmt(s.ties) +
          " intervals have equal timestamps. Verify the event order before changing the workflow."
        : s.repeats
          ? fmt(s.repeats) +
            " visits returned to " +
            s.end +
            ". Check which ones are required controls."
          : "Compare staff shifts and queue rules across the fastest and slowest cases.",
    ],
    Engineering: [s.options[advice.index].action, s.options[advice.index].risk],
    Finance: [
      "Observe active work on a matched sample of the " +
        fmt(s.count) +
        " occurrences. The " +
        duration(s.elapsed) +
        " elapsed include queue time.",
      compare && v
        ? fmt(v.shared) +
          " cases also pass through " +
          compare.end +
          ". Reconcile duplicate tasks before estimating cash impact."
        : "Separate paid effort from elapsed delay. Check avoided costs and rework with a finance owner.",
    ],
  };
  return (
    <>
      <section className={d.stage}>
        <div className={d.visual}>
          <div className={c.kicker}>
            <Network size={15} /> Interval distribution · {fmt(s.count)}{" "}
            occurrences
          </div>
          {counts ? (
            <Intervals
              buckets={counts}
              selected={band}
              change={slice}
              inspect={inspect}
            />
          ) : (
            <p role="status">{e || "Reconstructing cases…"}</p>
          )}
          <div className={c.facts}>
            <span>
              Median interval<b>{duration(s.median)}</b>
              {changeLabel(s)}
            </span>
            <span>
              Slowest 10% begin at<b>{duration(s.p90)}</b>
            </span>
            <span>
              Revisits<b>{fmt(s.repeats)}</b>
            </span>
          </div>
          <small>
            Prior {r.days} days ·{" "}
            {s.priorCount
              ? fmt(s.priorCount) +
                " occurrences, median " +
                duration(s.priorMedian!)
              : "No matching transitions"}
            . A change requires at least five observations per window.{" "}
            {r.singletons} cases have only one event.
          </small>
        </div>
        <div className={d.review}>
          <div className={c.kicker}>
            <ShieldCheck size={16} /> Specialist review
          </div>
          <div className={d.lenses}>
            {Object.keys(prompts).map((k) => (
              <button
                key={k}
                className={c.chip}
                aria-pressed={lens === k}
                onClick={() => choose(k)}
              >
                {k}
              </button>
            ))}
          </div>
          {row && (
            <button
              className={d.peek}
              onClick={() => explorer.current?.focus()}
              aria-label={"Inspect case " + row.case}
            >
              <small>
                Case {row.case} <ArrowRight size={13} />
              </small>
              <span>
                {row.events[row.index - 1]?.activity}
                <i />
                <b>{duration(row.hours)}</b>
                <i />
                {row.events[row.index]?.activity}
              </span>
            </button>
          )}
          <h3 className={d.support}>
            {s.support} support · {s.cases} cases
          </h3>
          <p>{prompts[lens][0]}</p>
          <p>{prompts[lens][1]}</p>
          <small>
            Rule-based guidance · Under 5 cases is limited, 5–29 moderate and
            30+ broad. Sample size alone cannot establish cause.
          </small>
          {workspace.ai &&
            workspace.identity?.role === "admin" &&
            !workspace.identity.legacy &&
            server &&
            r.sample === "workspace" && (
              <Advisor key={lens} lens={lens} r={r} s={s} />
            )}
          <button className={c.cta} onClick={() => go("Economics")}>
            Model the economics <ArrowRight size={16} />
          </button>
        </div>
      </section>
      <section className={c.panel}>
        <div className={c.row}>
          <div>
            <div className={c.kicker}>Source records · longest first</div>
            <h2 className={d.caseHead} tabIndex={-1} ref={explorer}>
              Case explorer
            </h2>
            {band && (
              <button className={c.chip} onClick={() => slice()}>
                Clear interval · {bins[band.bin]} <X size={12} />
              </button>
            )}
          </div>
          <form
            className={d.lookup}
            onSubmit={(ev) => {
              ev.preventDefault();
              select(0);
              page(0);
              setBand(undefined);
              setFilter(query.trim());
            }}
          >
            <input
              aria-label="Case ID"
              placeholder="Search all case IDs"
              maxLength={160}
              value={query}
              onChange={(ev) => search(ev.target.value)}
            />
            <button className="btn" aria-label="Search cases">
              <Search size={16} />
            </button>
            {filter && (
              <button
                type="button"
                className="btn"
                aria-label="Clear case search"
                onClick={() => {
                  search("");
                  setFilter("");
                  page(0);
                  select(0);
                }}
              >
                <X size={15} />
              </button>
            )}
          </form>
        </div>
        {v ? (
          <div className={d.explorer}>
            <div>
              <div className={d.caption}>
                <span>
                  {matches ? offset + 1 : 0}–{Math.min(offset + 12, matches)} of{" "}
                  {fmt(matches)}
                </span>
                <div>
                  <button
                    aria-label="Previous cases"
                    disabled={!offset}
                    onClick={() => {
                      select(0);
                      page(offset - 12);
                    }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    aria-label="Next cases"
                    disabled={offset + 12 >= matches}
                    onClick={() => {
                      select(0);
                      page(offset + 12);
                    }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
              <div className={d.cases}>
                {records?.map((x, i) => (
                  <button
                    key={i}
                    aria-pressed={i === index}
                    onClick={() => select(i)}
                  >
                    <span>
                      {x.case}
                      {x.shared ? " · Shared" : ""}
                      {x.repeat ? " · Return" : ""}
                    </span>
                    <b>{duration(x.hours)}</b>
                  </button>
                ))}
              </div>
            </div>
            {row ? (
              <div>
                <div className={c.row}>
                  <h3>Case {row.case}</h3>
                  <button
                    className={c.chip}
                    onClick={() => keep(pin ? undefined : row)}
                  >
                    {pin ? "Unpin interval" : "Pin interval"}
                  </button>
                </div>
                <div className={d.elapsed} aria-live="polite">
                  <span>
                    <small>{row.total} events</small>
                    <b>{duration(row.hours)}</b>
                  </span>
                  <span>
                    <small>
                      {pin ? "Pinned · " + pin.case : "Median interval"}
                    </small>
                    <b>{duration(pin?.hours ?? s.median)}</b>
                  </span>
                  <span>
                    <small>Difference</small>
                    <b>
                      {row.hours === (pin?.hours ?? s.median)
                        ? "Equal"
                        : (row.hours > (pin?.hours ?? s.median) ? "+" : "−") +
                          duration(
                            Math.abs(row.hours - (pin?.hours ?? s.median)),
                          )}
                    </b>
                  </span>
                </div>
                {row.skipped > 0 && <small>{row.skipped} earlier events</small>}
                {row.events.map((event, i) => (
                  <div
                    key={i}
                    className={d.event}
                    data-active={i === row.index || i === row.index - 1}
                  >
                    <div>
                      <b>{event.activity}</b>
                      <small>
                        {event.system} · {event.timestamp}
                      </small>
                      <small>
                        {event.file} · row {event.row} · {event.id}
                      </small>
                    </div>
                    {i === row.index && <strong>+{duration(row.hours)}</strong>}
                  </div>
                ))}
                {row.total > row.skipped + row.events.length && (
                  <small>Additional events after this interval</small>
                )}
                <small>
                  Highlighted events form the selected interval. Tied timestamps
                  use event ID order.
                </small>
              </div>
            ) : (
              <p>No case matches this ID.</p>
            )}
          </div>
        ) : (
          <p>{e || "Reading source records…"}</p>
        )}
      </section>
      <section className={c.panel}>
        <div className={c.kicker}>Most frequent paths · whole evidence set</div>
        {r.paths.map((x, i) => (
          <div className={c.line} key={i}>
            <span>{x.steps.join(" → ")}</span>
            <b>{x.count} cases</b>
          </div>
        ))}
      </section>
    </>
  );
}

function Advisor({ lens, s, r }: { lens: string; s: Signal; r: Discovery }) {
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [answer, show] = useState<{
      hypothesis: string;
      test: string;
      caution: string;
      sources: Record<string, object>;
    }>();
  async function review() {
    if (
      !window.confirm(
        "Send only aggregate interval statistics and signal categories for one model call? This may incur a charge.",
      )
    )
      return;
    wait(true);
    fail("");
    try {
      show(
        await post("solutions/advice", {
          days: r.days,
          signal: s.id,
          fingerprint: r.fingerprint,
          lens,
          confirm: true,
        }),
      );
    } catch (err) {
      fail((err as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div>
      <button className={c.link} disabled={busy} onClick={review}>
        {busy ? "Reviewing…" : "Request AI review · 1 call"}
      </button>
      {error && <p role="alert">{error}</p>}
      {answer && (
        <>
          <h3>AI hypothesis · for review</h3>
          <p>{answer.hypothesis}</p>
          <p>{answer.test}</p>
          <p>{answer.caution}</p>
          <details>
            <summary>Referenced evidence</summary>
            {Object.entries(answer.sources).map(([k, v]) => (
              <div key={k}>
                <b>{k}</b>
                {Object.entries(v).map(([name, n]) => (
                  <small key={name}>
                    {name.replaceAll("_", " ")} · {String(n ?? "Unknown")}
                  </small>
                ))}
              </div>
            ))}
          </details>
        </>
      )}
    </div>
  );
}

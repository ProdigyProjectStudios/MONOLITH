"use client";
import { useEffect, useState, useMemo, useId } from "react";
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
  const [state, set] = useState<{ v?: Trace; e?: string }>({});
  const id = compare?.id;
  useEffect(() => {
    let live = true;
    set({});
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

/** A single projection keeps the rendered stack and its native hit target aligned. */
function Relief({
  rows,
  metric,
  active,
  pick,
  from,
}: {
  rows: Summary[];
  metric: Metric;
  active: string;
  pick: (x: string) => void;
  from: number;
}) {
  const uid = useId().replaceAll(":", "");
  const maximum = Math.max(0.001, ...rows.map((x) => x[metric]));
  const x = (i: number) => 80 + i * 94;
  return (
    <div className={d.relief}>
      <svg viewBox="0 0 820 324" aria-hidden="true">
        <defs>
          <pattern
            id={uid + "grid"}
            width="48"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 11 24 0 48 11 24 22Z"
              stroke="#61cfb6"
              opacity=".19"
              strokeWidth=".7"
              fill="none"
            />
            <circle cx="24" r="1" fill="#6ba68c" />
          </pattern>
          <radialGradient id={uid + "fade"}>
            <stop stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id={uid + "plane"}>
            <ellipse
              cx="410"
              cy="248"
              rx="520"
              ry="127"
              fill={"url(#" + uid + "fade)"}
            />
          </mask>
          {[
            ["#65f7c7", "#186957", "#082a2c"],
            ["#ffbe77", "#9b512e", "#48221a"],
          ].map(([light, mid, dark], j) => (
            <g key={j}>
              <linearGradient id={uid + "top" + j} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor={dark} />
                <stop offset=".52" stopColor={mid} />
                <stop offset="1" stopColor={light} />
              </linearGradient>
              <linearGradient id={uid + "face" + j}>
                <stop stopColor={dark} />
                <stop offset=".49" stopColor={mid} />
                <stop offset=".505" stopColor={light} />
                <stop offset=".52" stopColor={dark} />
                <stop offset="1" stopColor={mid} />
              </linearGradient>
              <radialGradient id={uid + "aura" + j}>
                <stop stopColor={light} stopOpacity=".55" />
                <stop offset="1" stopColor={light} stopOpacity="0" />
              </radialGradient>
            </g>
          ))}
        </defs>
        <rect
          width="820"
          height="324"
          fill={"url(#" + uid + "grid)"}
          mask={"url(#" + uid + "plane)"}
        />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={"M22 " + (70 + i * 59) + "H798"}
            stroke="#87c7b1"
            strokeOpacity=".17"
            strokeDasharray="2 6"
          />
        ))}
        {rows.map((entry, i) => {
          const on = entry.id === active,
            j = on ? 1 : 0,
            ink = on ? "#ffc185" : "#89f9d1",
            size = (entry[metric] / maximum) * 180,
            num = Math.max(1, Math.round(size / 7));
          const tile = "M-39 0 0 -18 39 0 0 18Z";
          return (
            <g key={entry.id} transform={"translate(" + x(i) + " 248)"}>
              <ellipse
                rx={on ? 102 : 66}
                ry={on ? 42 : 25}
                fill={"url(#" + uid + "aura" + j + ")"}
              />
              <path
                d="M-46 0 0 -22 46 0 0 22Z"
                stroke={ink}
                opacity=".53"
                fill="none"
              />
              {on && (
                <ellipse
                  rx="55"
                  ry="26"
                  strokeDasharray="3 5"
                  stroke={ink}
                  fill="none"
                  className={d.halo}
                />
              )}
              {Array.from({ length: num }, (_, k) => (
                <g key={k} transform={"translate(0 " + (-k * size) / num + ")"}>
                  <path
                    d="M-39 -5 0 13 39 -5V1L0 19 -39 1Z"
                    fill={"url(#" + uid + "face" + j + ")"}
                    stroke={ink}
                    strokeOpacity={on ? 0.55 : 0.32}
                    strokeWidth=".8"
                  />
                  <path
                    d={tile}
                    transform="translate(0 -5)"
                    fill={"url(#" + uid + "top" + j + ")"}
                    stroke={ink}
                    strokeWidth=".85"
                  />
                </g>
              ))}
              <g transform={"translate(0 " + (-size - 7) + ")"}>
                <ellipse
                  rx="62"
                  ry="36"
                  fill={"url(#" + uid + "aura" + j + ")"}
                />
                <path
                  d={tile}
                  fill={"url(#" + uid + "top" + j + ")"}
                  stroke={ink}
                  strokeWidth="1.8"
                />
                <path
                  d="M-30 0 0 -14 30 0 0 14Z"
                  fill="none"
                  stroke={ink}
                  opacity=".72"
                />
                <path
                  d="M-10 0 0 -5 10 0 0 5Z"
                  fill={on ? "#fff1c8" : "#b9ffe7"}
                />
                <path d="M0 -20v-11" stroke={ink} />
                <text
                  y="-39"
                  textAnchor="middle"
                  fill={on ? "#ffcd98" : "#d6f6eb"}
                  fontSize={on ? 17 : 14}
                  fontWeight="550"
                >
                  {value(entry[metric], metric)}
                </text>
              </g>
              <text
                y="53"
                textAnchor="middle"
                fill={on ? ink : "#a0c4b8"}
                fontSize="14"
                fontFamily="monospace"
              >
                {two(from + i + 1)}
              </text>
            </g>
          );
        })}
      </svg>
      {rows.map((x1, i) => (
        <button
          key={x1.id}
          aria-pressed={x1.id === active}
          aria-label={
            "Inspect " +
            x1.start +
            " to " +
            x1.end +
            ", " +
            value(x1[metric], metric)
          }
          title={x1.start + " → " + x1.end}
          style={{ left: (x(i) - 44) / 8.2 + "%" }}
          onClick={() => pick(x1.id)}
        />
      ))}
    </div>
  );
}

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
  const select = (id: string) => go("Opportunities", id);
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
        {(q || unit || tag) && <button onClick={reset}>Clear filters</button>}
      </div>
      {active ? (
        <>
          <section className={d.stage}>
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
                <Relief
                  rows={rows}
                  pick={select}
                  active={active.id}
                  metric={metric}
                  from={from}
                />
              )}
              <div className={d.caption}>
                <button
                  className={d.inspect}
                  onClick={() => go("Evidence", active.id)}
                >
                  Investigate <ArrowRight size={14} />
                </button>
                <span>
                  {matrix
                    ? "Rows group total elapsed time. Columns show complexity."
                    : "Height by " +
                      measures[metric].title.toLowerCase() +
                      " · Select a stack"}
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
            </div>
            <aside className={d.ranks} aria-label="Ranked transitions">
              <div className={c.row}>
                <span className={c.kicker}>Ranked transitions</span>
                <small>{measures[metric].title}</small>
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
                  <strong>{value(x[metric], metric)}</strong>
                </button>
              ))}
            </aside>
          </section>
          <section className={d.detail}>
            <div>
              <div className={c.kicker}>
                Rank {two(index + 1)} · {active.support} support ·{" "}
                {fmt(active.cases)} cases
              </div>
              <h2>
                {active.start} → {active.end}
              </h2>
              <p>{recommendation(active).why}</p>
            </div>
            <div className={d.actions}>
              <button
                className={c.cta}
                onClick={() => go("Evidence", active.id)}
              >
                Open evidence <ArrowRight size={15} />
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
          </section>
          {compare && (
            <section className={c.panel}>
              <div className={c.kicker}>
                Shared workload · choose another stack to compare
              </div>
              <h2>
                {v
                  ? fmt(v.shared) + " of " + fmt(v.unique) + " cases overlap"
                  : e || "Checking case records…"}
              </h2>
              <p>
                Check for duplicate effort before combining benefits. A shared
                case can involve separate work.
              </p>
              <div className={c.grid}>
                {[compare, active].map((x, i) => (
                  <div className={d.compare} key={i}>
                    <small>
                      {i ? "Selected transition" : "Pinned transition"}
                    </small>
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
              Each metric ranks transitions independently. Elapsed time includes
              waiting. Typical delay is the median interval. Complexity starts
              at one, plus one each for a department change, a system change, a
              repeat and a possible review. Validate actual build effort with
              engineering.
            </p>
          </details>
        </>
      ) : (
        <section className={c.panel}>
          <h2>No matching transitions</h2>
          <button className="btn" onClick={reset}>
            Show all transitions
          </button>
        </section>
      )}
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
export function Evidence(props: Props) {
  const { s, r, go, compare, workspace } = props;
  const [offset, page] = useState(0),
    [filter, setFilter] = useState(""),
    [query, search] = useState(""),
    [index, select] = useState(0);
  const { v, e } = useCases(props, offset, filter);
  const row = v?.rows[index];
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
          <h2>
            {s.start} → {s.end}
          </h2>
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
          {v ? (
            <div
              className={d.hist}
              aria-label="Occurrences by elapsed interval"
            >
              {v.buckets.map((n, i) => (
                <div key={i}>
                  <strong>{fmt(n)}</strong>
                  <i
                    style={{
                      height: 3 + (n / Math.max(...v.buckets, 1)) * 112 + "px",
                    }}
                  />
                  <small>{bins[i]}</small>
                </div>
              ))}
            </div>
          ) : (
            <p role="status">{e || "Reconstructing cases…"}</p>
          )}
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
          <h3>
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
            <h2>Case explorer</h2>
          </div>
          <form
            className={d.lookup}
            onSubmit={(ev) => {
              ev.preventDefault();
              select(0);
              page(0);
              setFilter(query.trim());
            }}
          >
            <input
              aria-label="Case ID"
              placeholder="Find case ID"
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
                  {v.matches ? offset + 1 : 0}–
                  {Math.min(offset + 12, v.matches)} of {fmt(v.matches)}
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
                    disabled={offset + 12 >= v.matches}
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
                {v.rows.map((x, i) => (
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
                  <span className={c.kicker}>{row.total} events</span>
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

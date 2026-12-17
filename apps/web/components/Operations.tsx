"use client";
import { useEffect, useState, useId } from "react";
import {
  ArrowRight,
  ChevronRight,
  Activity,
  Radar,
  Fingerprint,
  ChartSpline,
  Blocks,
  BookOpenCheck,
  Database,
  Network,
  ScanLine,
  SlidersHorizontal,
} from "lucide-react";
import { request, server } from "../lib/client";
import { runtimeTask } from "../lib/runtime";
import type { State, Page } from "../lib/types";
import {
  samples,
  stages,
  type Stage,
  type Discovery,
  type Signal,
  type Inputs,
  fmt,
  duration,
  money,
  recommendation,
  changeLabel,
  scenario,
  forecast,
} from "../lib/solutions";
import {
  Economics,
  Design,
  Decisions,
  Register,
  Alternatives,
} from "./SolutionStudio";
import c from "./Discovery.module.css";
import { Landscape, Evidence } from "./InvestigationDesk";
import { links } from "../lib/solutions";

const stageIcons = {
  Pulse: Activity,
  Opportunities: Radar,
  Evidence: Fingerprint,
  Economics: ChartSpline,
  Solution: Blocks,
  Decisions: BookOpenCheck,
};

function route(fallback: number) {
  const q = new URLSearchParams(location.search);
  const key = q.get("sample") as keyof typeof samples;
  return {
    days: [7, 14, 30, 90].includes(Number(q.get("window")))
      ? Number(q.get("window"))
      : fallback,
    stage: stages.find((x) => x === q.get("stage")) || stages[0],
    sample: Object.hasOwn(samples, key) ? key : ("workspace" as const),
    signal: q.get("signal") || "",
  };
}
export function Operations({
  s,
  navigate,
}: {
  s: State;
  navigate: (page: Page) => void;
}) {
  const [state, set] = useState(() => route(s.report.days)),
    [data, load] = useState<Discovery>(),
    [error, fail] = useState(""),
    [attempt, retry] = useState(0);
  const { sample, signal, stage, days } = state;
  const [detail, showDetail] = useState<Signal>();
  const [detailError, setDetailError] = useState("");
  const [pin, pinLink] = useState<{ scope: string; id: string }>();

  useEffect(() => {
    const sync = () => set(route(s.report.days));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [s.report.days]);
  useEffect(() => {
    let live = true;
    load(undefined);
    fail("");
    const work: Promise<Discovery> = server
      ? request("solutions?days=" + days + "&sample=" + sample)
      : runtimeTask("discovery", {
          data: sample === "workspace" ? s.data : {},
          sample,
          days,
        });
    work
      .then((r) => {
        if (live) load(r);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [sample, days, s.data, attempt]);
  function change(next: typeof state, replace = false) {
    const url = new URL(location.href);
    for (const [k, v] of Object.entries(next))
      if (v) url.searchParams.set(k === "days" ? "window" : k, String(v));
      else url.searchParams.delete(k);
    history[replace ? "replaceState" : "pushState"](null, "", url);
    set(next);
    if (next.stage !== stage) window.scrollTo({ top: 0 });
  }
  const r = data?.sample === sample && data.days === days ? data : undefined;
  const beyond = !!r?.catalog?.some((x) => x.id === signal);
  useEffect(() => {
    let live = true;
    showDetail(undefined);
    setDetailError("");
    if (!beyond || !r) return;
    const task: Promise<Discovery> = server
      ? request(
          "solutions?days=" +
            days +
            "&sample=" +
            sample +
            "&selected=" +
            signal,
        )
      : runtimeTask("discovery", {
          data: sample === "workspace" ? s.data : {},
          sample,
          days,
          selected: signal,
        });
    task
      .then((d) => {
        if (!live) return;
        const x = d.signals.find((x) => x.id === signal);
        if (!x || d.fingerprint !== r.fingerprint)
          throw Error("Evidence changed. Refresh discovery.");
        showDetail(x);
      })
      .catch((e) => {
        if (live) setDetailError(e.message);
      });
    return () => {
      live = false;
    };
  }, [r, signal, beyond, sample, days, s.data]);
  const summary = beyond ? r?.catalog.find((x) => x.id === signal) : undefined;
  const item = beyond
    ? detail?.id === signal
      ? detail
      : summary && stage === "Opportunities"
        ? { ...summary, options: [], proof: [] }
        : undefined
    : r?.signals.find((x) => x.id === signal) || r?.signals[0];
  const compare =
    pin && pin.scope === r?.fingerprint && pin.id !== item?.id
      ? links(r).find((x) => x.id === pin.id)
      : undefined;

  const [changed, mark] = useState<Record<string, boolean>>({});
  const [estimates, remember] = useState<
    Record<string, Record<number, Inputs>>
  >({});
  const [drafts, save] = useState<
    Record<string, { a: Inputs; option: number; edited: boolean }>
  >({});
  const key = r?.fingerprint + "/" + item?.id;
  const draft =
    drafts[key] ??
    (r && item
      ? {
          a: scenario(item.count, days, r.synthetic && !r.mixed),
          option: recommendation(item).index,
          edited: false,
        }
      : undefined);
  const alternatives = estimates[key] ?? {};
  function choose(option: number) {
    if (!draft || draft.option === option) return;
    mark({ ...changed, [key + "/" + draft.option]: draft.edited });
    remember({
      ...estimates,
      [key]: { ...alternatives, [draft.option]: draft.a },
    });
    save({
      ...drafts,
      [key]: {
        option,
        a: alternatives[option] ?? draft.a,
        edited: changed[key + "/" + option] ?? false,
      },
    });
  }
  function go(next: Stage, id = item?.id || "") {
    change({ ...state, stage: next, signal: id }, next === stage);
  }
  const [updates, bump] = useState(0);
  const invalid = !!signal && !!item && item.id !== signal;
  return (
    <div className={c.root} data-stage={stage}>
      <div className={c.bar}>
        <nav aria-label="Process investigation">
          {stages.map((x) => {
            const Icon = stageIcons[x];
            return (
              <button
                key={x}
                aria-current={x === stage ? "step" : undefined}
                disabled={!item || invalid}
                onClick={() => go(x)}
              >
                <Icon size={16} aria-hidden="true" />
                {x}
              </button>
            );
          })}
        </nav>
        <div className={c.row}>
          <select
            aria-label="Evidence set"
            value={sample}
            onChange={(e) =>
              change({
                days,
                stage: "Pulse",
                sample: e.target.value as typeof sample,
                signal: "",
              })
            }
          >
            <option value="workspace">Current workspace</option>
            <optgroup label="Isolated fictional examples">
              {Object.entries(samples)
                .slice(1)
                .map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
            </optgroup>
          </select>
          <select
            aria-label="Discovery window"
            value={days}
            onChange={(e) => {
              change({
                ...state,
                days: +e.target.value,
                stage: "Pulse",
                signal: "",
              });
            }}
          >
            {[7, 14, 30, 90].map((d) => (
              <option key={d} value={d}>
                {d} days
              </option>
            ))}
          </select>
        </div>
      </div>
      {error ? (
        <div role="alert">
          {error}{" "}
          <button className="btn" onClick={() => retry(attempt + 1)}>
            Retry
          </button>
        </div>
      ) : !r ? (
        <div role="status">Tracing cases and comparing observed sequences…</div>
      ) : beyond && !item ? (
        <div role="status">
          {detailError || "Retrieving source records…"}
          {detailError && (
            <button className="btn" onClick={() => retry(attempt + 1)}>
              Refresh
            </button>
          )}
        </div>
      ) : !item || !draft || invalid ? (
        <section className={c.panel}>
          <h2>
            {invalid
              ? "This transition is outside the current results"
              : "No consecutive events found"}
          </h2>
          <p>
            {invalid
              ? "Return to the ranked list to choose a current finding."
              : "Import at least two events for the same case, or explore an isolated fictional example."}
          </p>
          <button
            className="btn"
            onClick={() =>
              invalid ? go("Pulse", "") : navigate("Data sources")
            }
          >
            {invalid ? "See current findings" : "Data sources"}
          </button>
        </section>
      ) : (
        <>
          <div className={c.context}>
            <span>
              <Database size={13} />
              {r.mixed
                ? "Mixed evidence"
                : r.synthetic
                  ? "Fictional evidence"
                  : "Imported records"}{" "}
              · {r.asof?.slice(0, 10)} · {fmt(r.sources)} event sources
            </span>
            {stage !== "Pulse" && stage !== "Opportunities" ? (
              <button onClick={() => go("Opportunities")}>
                {item.start} → {item.end} <SlidersHorizontal size={13} />
              </button>
            ) : (
              <span>
                {fmt(r.events)} events · {fmt(r.cases)} cases · {r.variants}{" "}
                paths · {r.systems} systems
              </span>
            )}
          </div>
          {stage === "Pulse" ? (
            <Pulse r={r} s={item} go={go} a={draft.a} navigate={navigate} />
          ) : stage === "Opportunities" ? (
            <Landscape
              key={r.fingerprint}
              r={r}
              s={item}
              go={go}
              workspace={s}
              compare={compare}
              pin={(id) =>
                pinLink(id ? { scope: r.fingerprint, id } : undefined)
              }
            />
          ) : stage === "Evidence" ? (
            <Evidence
              key={key}
              r={r}
              s={item}
              go={go}
              workspace={s}
              compare={compare}
            />
          ) : stage === "Economics" ? (
            <Economics
              option={draft.option}
              choose={choose}
              s={item}
              r={r}
              a={draft.a}
              edit={(a) =>
                save({ ...drafts, [key]: { ...draft, a, edited: true } })
              }
              next={() => go("Solution")}
            >
              <Alternatives
                s={item}
                option={draft.option}
                choose={choose}
                inputs={draft.a}
                alternatives={alternatives}
              />
            </Economics>
          ) : stage === "Solution" ? (
            <Design
              evidence={() => go("Evidence")}
              key={key}
              s={item}
              option={draft.option}
              choose={choose}
              a={draft.a}
              back={() => go("Economics")}
              next={() => go("Decisions")}
            />
          ) : (
            <Decisions
              key={key}
              workspace={s}
              s={item}
              r={r}
              {...draft}
              alternatives={alternatives}
              updated={() => bump((n) => n + 1)}
              restore={(inputs, option, other) => {
                remember({
                  ...estimates,
                  [key]: Object.fromEntries(
                    (other ?? []).map((x) => [x.option, x.inputs]),
                  ),
                });
                save({ ...drafts, [key]: { a: inputs, option, edited: true } });
                go("Economics");
              }}
              back={() => go("Economics")}
            />
          )}
        </>
      )}
      {server &&
        sample === "workspace" &&
        (stage === "Pulse" || stage === "Decisions" || invalid) && (
          <Register
            revision={updates}
            open={(id, days) => {
              change({ ...state, stage: "Decisions", signal: id, days });
              window.scrollTo(0, 0);
            }}
          />
        )}
    </div>
  );
}
type Props = {
  r: Discovery;
  s: Signal;
  go: (stage: Stage, id?: string) => void;
};
function Pulse({
  r,
  s,
  go,
  a,
  navigate,
}: Props & { a: Inputs; navigate: (page: Page) => void }) {
  const hot = r.signals[0].id === s.id;
  const [metric, weigh] = useState<Weight>("elapsed");
  const shown = r.signals.slice(0, 6);
  const all = links(r);
  const total = all.reduce((sum, x) => sum + x[metric], 0);
  const share = total ? (100 * s[metric]) / total : 0;
  if (!shown.includes(s)) shown[shown.length - 1] = s;
  const result = forecast(a);
  const [unit, filter] = useState("");
  const units = Object.entries(r.units).sort((a, b) => b[1] - a[1]);
  const related = all.filter(
    (x) =>
      !unit ||
      x.systems.some((system, i) => (x.departments[i] || system) === unit),
  );
  return (
    <>
      <section className={c.hero}>
        <div className={c.field}>
          <div className={c.row}>
            <span className={c.kicker}>
              <Network size={15} /> Process flow
            </span>
            <div
              className={c.segment}
              role="group"
              aria-label="Flow width and share"
            >
              <button
                aria-pressed={metric === "elapsed"}
                onClick={() => weigh("elapsed")}
              >
                Elapsed time
              </button>
              <button
                aria-pressed={metric === "count"}
                onClick={() => weigh("count")}
              >
                Frequency
              </button>
            </div>
          </div>
          <h2>Where time accumulates</h2>
          <Current
            metric={metric}
            share={share}
            lines={shown}
            active={s}
            select={(id) => go("Pulse", id)}
          />
          <div className={c.context}>
            <span>Origin system</span>
            <span>
              Next activity ·{" "}
              {metric === "elapsed" ? "elapsed time" : "occurrences"}
            </span>
          </div>
        </div>
        <aside className={c.readout} data-risk={hot} aria-live="polite">
          <div className={c.kicker}>
            <ScanLine size={15} />
            {hot ? "Highest elapsed time" : "Selected transition"}
          </div>
          <h2>{s.end}</h2>
          <p>
            After {s.start} · {s.systems.join(" → ")}
          </p>
          <strong className={c.big}>{duration(s.elapsed)}</strong>
          <p>
            across {fmt(s.count)} occurrences in {fmt(s.cases)} cases
          </p>
          <div className={c.facts}>
            <span>
              Median<b>{duration(s.median)}</b>
            </span>
            <span>
              90th percentile<b>{duration(s.p90)}</b>
            </span>
          </div>
          <small>Median · {changeLabel(s)}</small>
          <p>{recommendation(s).why}</p>
          <div className={c.row}>
            <button className={c.cta} onClick={() => go("Evidence")}>
              Trace evidence <ArrowRight size={16} />
            </button>
            <button className={c.link} onClick={() => go("Opportunities")}>
              Rank all {r.total} <ChevronRight size={16} />
            </button>
          </div>
        </aside>
      </section>
      <button className={c.ribbon} onClick={() => go("Economics")}>
        <span className={c.kicker}>
          Simulation<small>Selected transition only</small>
        </span>
        <span>
          Capacity / year<b>{fmt(result.hours, 1)}h</b>
        </span>
        <span>
          Net cash / year<b>{money(result.net)}</b>
        </span>
        <span>
          Five-year net
          <b data-loss={result.years[5] < 0}>{money(result.years[5])}</b>
        </span>
        <span className={c.link}>
          Edit assumptions <ChevronRight size={16} />
        </span>
      </button>
      <small>
        {r.synthetic && !r.mixed
          ? "Illustrative assumptions."
          : "Set active effort and costs to estimate value."}{" "}
        Elapsed time includes waiting. All financial figures are simulations.
      </small>
      <div className={c.grid}>
        <section className={c.panel}>
          <div className={c.kicker}>Event coverage</div>
          <h2>Departments & systems</h2>
          <p>
            System names stand in where departments are absent. Select a row to
            filter the adjacent list.
          </p>
          {units.map(([name, n]) => (
            <button
              key={name}
              className={c.unit}
              aria-pressed={name === unit}
              onClick={() => filter(unit === name ? "" : name)}
            >
              <span>{name}</span>
              <i>
                <i style={{ width: (100 * n) / units[0][1] + "%" }} />
              </i>
              {fmt(n)}
            </button>
          ))}
          {r.sample === "workspace" && (
            <div className={c.row}>
              <button className="btn" onClick={() => navigate("Business map")}>
                Business map
              </button>
              <button className="btn" onClick={() => navigate("Data sources")}>
                Data sources
              </button>
            </div>
          )}
        </section>
        <section className={c.panel}>
          <div className={c.kicker}>Ranked by elapsed time</div>
          <h2>{unit || "Priority transitions"}</h2>
          {related.slice(0, 5).map((x) => (
            <button
              key={x.id}
              className={c.line}
              onClick={() => go("Evidence", x.id)}
            >
              <span>
                {x.start} → {x.end}
              </span>
              <b>{duration(x.elapsed)}</b>
              <ChevronRight size={15} />
            </button>
          ))}
          {!related.length && <p>No consecutive events for this selection.</p>}
          <button className={c.link} onClick={() => go("Opportunities")}>
            Explore all {r.total} opportunities <ArrowRight size={15} />
          </button>
        </section>
      </div>
    </>
  );
}
type Weight = "elapsed" | "count";
function Current({
  lines,
  active,
  select,
  metric,
  share,
}: {
  lines: Signal[];
  active: Signal;
  select: (id: string) => void;
  metric: Weight;
  share: number;
}) {
  const origins = Array.from(new Set(lines.map((x) => x.systems[0]))).reverse();
  const pos = (i: number, n: number) => ((i + 0.5) * 360) / n;
  const max = Math.max(...lines.map((x) => x[metric]), 1);
  const id = useId().replaceAll(":", "");
  const channel = (x: Signal, i: number) => {
    const a = pos(origins.indexOf(x.systems[0]), origins.length),
      b = pos(i, lines.length);
    const on = x.id === active.id;
    const width = 3 + 34 * Math.sqrt(x[metric] / max);
    function path(j: number) {
      const y = a + j * width,
        z = b + j * width;
      const mid = 180 + j * width * 0.58;
      return `M0 ${y} C114 ${y} 140 ${mid} 240 ${mid} S361 ${z} 480 ${z}`;
    }
    return (
      <g
        key={x.id}
        opacity={on ? 1 : 0.64}
        fill="none"
        stroke={"url(#" + id + (on ? "hot" : "cool") + ")"}
        onClick={() => select(x.id)}
        style={{ cursor: "pointer" }}
      >
        <path
          d={path(0)}
          opacity={0.28}
          strokeWidth={width + 9}
          style={{ filter: "blur(8px)" }}
        />
        <path d={path(0)} opacity={0.21} strokeWidth={width} />
        {Array.from({ length: 15 }, (_, j) => (
          <path
            key={j}
            d={path((j - 7) / 14)}
            strokeWidth={j % 7 === 0 ? 1.6 : 0.6}
            opacity={j % 7 === 0 ? 0.97 : 0.47}
          />
        ))}
        <path
          className={c.particle}
          d={path(0)}
          strokeDasharray={on ? "10 39" : "2 47"}
          strokeWidth={on ? 2.8 : 1.6}
          strokeLinecap="round"
        />
        <path d={"M478 " + (b - width / 2) + "v" + width} strokeWidth="5" />
      </g>
    );
  };
  return (
    <div className={c.current}>
      <svg viewBox="0 0 480 360" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {(["hot", "cool"] as const).map((tone, i) => (
            <linearGradient id={id + tone} key={tone}>
              <stop stopColor={i ? "#59ffe2" : "#fff0ad"} />
              <stop offset=".25" stopColor={i ? "#5fc2e8" : "#ff8b38"} />
              <stop offset=".5" stopColor={i ? "#8fffff" : "#fffacc"} />
              <stop offset=".78" stopColor={i ? "#48d3b9" : "#ff9450"} />
              <stop offset="1" stopColor={i ? "#afffea" : "#fff8c4"} />
            </linearGradient>
          ))}
        </defs>
        {lines.map((x, i) => x.id !== active.id && channel(x, i))}
        {channel(
          active,
          lines.findIndex((x) => active.id === x.id),
        )}
      </svg>
      <div className={c.gauge}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="96" fill="none" stroke="#adf8d927" />
          <circle
            cx="100"
            cy="100"
            r="90"
            fill="none"
            stroke="#87ceb1"
            strokeWidth="4"
            strokeDasharray="1 4.65"
          />
          <circle
            cx="100"
            cy="100"
            r="80"
            fill="#051715"
            stroke="#27443a"
            strokeWidth="5"
          />
          <circle
            cx="100"
            cy="100"
            r="80"
            fill="none"
            pathLength="100"
            stroke="#ffbf7e"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={share + " 100"}
            transform="rotate(-90 100 100)"
            className={c.arc}
          />
        </svg>
        <strong>{fmt(share, 1)}%</strong>
        <span>of {metric === "elapsed" ? "elapsed time" : "occurrences"}</span>
      </div>
      {origins.map((n, i) => {
        const choices = lines.filter((x) => x.systems[0] === n),
          next = choices[(choices.indexOf(active) + 1) % choices.length];
        return (
          <button
            key={n}
            className={c.origin}
            aria-pressed={n === active.systems[0]}
            aria-label={"Trace from " + n + " to " + next.end}
            title={n + " · " + choices.length + " shown"}
            onClick={() => select(next.id)}
            style={{ top: pos(i, origins.length) / 3.6 + "%" }}
          >
            <span>{n}</span>
          </button>
        );
      })}
      {lines.map((x, i) => (
        <button
          key={x.id}
          className={c.destination}
          aria-pressed={active === x}
          style={{ top: pos(i, lines.length) / 3.6 + "%" }}
          onClick={() => select(x.id)}
        >
          <span>{x.end}</span>
          <b>{metric === "elapsed" ? duration(x.elapsed) : fmt(x.count)}</b>
        </button>
      ))}
    </div>
  );
}

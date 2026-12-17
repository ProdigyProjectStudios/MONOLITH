"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  Database,
  GitFork,
  Network,
  ScanLine,
  ShieldCheck,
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
  scenario,
  forecast,
} from "../lib/solutions";
import { Economics, Design, Decisions, Register } from "./SolutionStudio";
import c from "./Discovery.module.css";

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
  const item = r?.signals.find((x) => x.id === signal) || r?.signals[0];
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
  function go(next: Stage, id = item?.id || "") {
    change({ ...state, stage: next, signal: id }, next === stage);
  }
  const [updates, bump] = useState(0);
  const invalid = !!signal && !!item && item.id !== signal;
  return (
    <div className={c.root}>
      <div className={c.bar}>
        <nav aria-label="Process investigation">
          {stages.map((x) => (
            <button
              key={x}
              aria-current={x === stage ? "step" : undefined}
              disabled={!item || invalid}
              onClick={() => go(x)}
            >
              {x}
            </button>
          ))}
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
            <Landscape r={r} s={item} go={go} />
          ) : stage === "Evidence" ? (
            <Evidence key={key} r={r} s={item} go={go} />
          ) : stage === "Economics" ? (
            <Economics
              s={item}
              r={r}
              a={draft.a}
              edit={(a) =>
                save({ ...drafts, [key]: { ...draft, a, edited: true } })
              }
              next={() => go("Solution")}
            />
          ) : stage === "Solution" ? (
            <Design
              key={key}
              s={item}
              option={draft.option}
              choose={(option) =>
                save({ ...drafts, [key]: { ...draft, option } })
              }
              next={() => go("Decisions")}
            />
          ) : (
            <Decisions
              key={key}
              workspace={s}
              s={item}
              r={r}
              {...draft}
              updated={() => bump((n) => n + 1)}
              restore={(inputs, option) => {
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
  const shown = r.signals.slice(0, 6);
  if (!shown.includes(s)) shown[shown.length - 1] = s;
  const result = forecast(a);
  const [unit, filter] = useState("");
  const units = Object.entries(r.units).sort((a, b) => b[1] - a[1]);
  const related = r.signals.filter(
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
            <small>Width by frequency</small>
          </div>
          <h2>Where time accumulates</h2>
          <Current lines={shown} active={s} select={(id) => go("Pulse", id)} />
          <div className={c.context}>
            <span>Origin system</span>
            <span>Next activity · elapsed hours</span>
          </div>
        </div>
        <aside className={c.readout} data-risk={hot}>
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
          <p>{recommendation(s).why}</p>
          <button className={c.cta} onClick={() => go("Evidence")}>
            Trace evidence <ArrowRight size={16} />
          </button>
        </aside>
      </section>
      <button className={c.ribbon} onClick={() => go("Economics")}>
        <span className={c.kicker}>
          Investment scenario<small>Selected transition only</small>
        </span>
        <span>
          Capacity / year<b>{fmt(result.hours, 1)}h</b>
        </span>
        <span>
          Net cash / year<b>{money(result.net)}</b>
        </span>
        <span>
          Five-year net<b>{money(result.years[5])}</b>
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
          {!related.length && (
            <p>No links in the top {r.signals.length} for this selection.</p>
          )}
          <button className={c.link} onClick={() => go("Opportunities")}>
            Explore all {r.signals.length} opportunities{" "}
            <ArrowRight size={15} />
          </button>
        </section>
      </div>
    </>
  );
}
function Current({
  lines,
  active,
  select,
}: {
  lines: Signal[];
  active: Signal;
  select: (id: string) => void;
}) {
  const origins = Array.from(new Set(lines.map((x) => x.systems[0]))).reverse();
  const pos = (i: number, n: number) => ((i + 0.5) * 360) / n;
  const max = Math.max(...lines.map((x) => x.count));
  return (
    <div className={c.current}>
      <svg viewBox="0 0 480 360" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {["#ffaf69", "#69f5cb"].map((t, i) => (
            <linearGradient id={"stream" + i} key={t}>
              <stop stopColor={t} />
              <stop offset=".45" stopColor={i ? "#57bddc" : "#ff855a"} />
              <stop offset="1" stopColor={t} />
            </linearGradient>
          ))}
        </defs>
        {lines.map((x, i) => {
          const from = pos(origins.indexOf(x.systems[0]), origins.length),
            to = pos(i, lines.length),
            width = 6 + 26 * Math.sqrt(x.count / max),
            on = x === active;
          const path = (dy: number) =>
            "M0 " +
            (from + dy) +
            " C 189 " +
            (from + dy) +
            " 253 " +
            (to + dy) +
            " 480 " +
            (to + dy);
          return (
            <g
              key={x.id}
              stroke={"url(#stream" + (i === 0 ? 0 : 1) + ")"}
              fill="none"
              opacity={on ? 1 : 0.52}
              onClick={() => select(x.id)}
              style={{ cursor: "pointer" }}
            >
              <path
                d={path(0)}
                opacity={0.32}
                strokeWidth={width}
                style={{ filter: "blur(9px)" }}
              />
              <path d={path(0)} opacity={0.22} strokeWidth={width} />
              {Array.from({ length: 11 }, (_, j) => (
                <path
                  key={j}
                  d={path(((j - 5) * width) / 10)}
                  strokeWidth={j % 5 === 0 ? 1.5 : 0.65}
                  opacity={j % 5 === 0 ? 0.85 : 0.45}
                />
              ))}
              <path
                className={c.particle}
                d={path(0)}
                strokeDasharray="4 45"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d={"M478 " + (to - width / 2) + "v" + width}
                strokeWidth="5"
              />
            </g>
          );
        })}
      </svg>
      {origins.map((n, i) => (
        <span
          className={c.origin}
          style={{ top: pos(i, origins.length) / 3.6 + "%" }}
          key={n}
        >
          {n}
        </span>
      ))}
      {lines.map((x, i) => (
        <button
          key={x.id}
          aria-pressed={active === x}
          style={{ top: pos(i, lines.length) / 3.6 + "%" }}
          onClick={() => select(x.id)}
        >
          <span>{x.end}</span>
          <b>{duration(x.elapsed)}</b>
        </button>
      ))}
    </div>
  );
}
function Landscape({ r, s, go }: Props) {
  const [tag, filter] = useState(""),
    [sort, rank] = useState<"count" | "elapsed" | "repeats" | "median">(
      "elapsed",
    );
  const list = r.signals
    .filter((x) => !tag || x.tags.includes(tag))
    .sort((a, b) => b[sort] - a[sort]);
  const active = list.includes(s) ? s : list[0];
  const high = Math.max(...list.map((x) => x.elapsed));
  const limits = [0.5, 0.2, 0.08, 0.02, 0].map((n) => n * high);
  const bands = limits.map((limit, i) => ({
    label: i === 4 ? "Rest" : "≥ " + duration(limit),
    items: list.filter(
      (x) => x.elapsed >= limit && (i === 0 || x.elapsed < limits[i - 1]),
    ),
  }));
  return (
    <div className={c.grid}>
      <section className={c.panel}>
        <div className={c.row}>
          <div className={c.kicker}>Opportunity landscape</div>
          <select
            aria-label="Signal filter"
            value={tag}
            onChange={(e) => {
              const t = e.target.value;
              filter(t);
              go(
                "Opportunities",
                r.signals.find((x) => !t || x.tags.includes(t))?.id,
              );
            }}
          >
            <option value="">All signals</option>
            {Array.from(new Set(r.signals.flatMap((x) => x.tags))).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <h2>Elapsed time vs complexity</h2>
        <small>
          Each circle counts transitions. Select it again to cycle through the
          group.
        </small>
        <div className={c.plot}>
          {bands.map(({ label, items }, band) => (
            <div className={c.band} key={band}>
              <small>{label}</small>
              {[1, 2, 3, 4, 5].map((level) => {
                const group = items.filter((x) => x.complexity === level);
                if (!group.length)
                  return (
                    <span key={level} aria-hidden="true">
                      ·
                    </span>
                  );
                const pos = group.indexOf(active);
                const next = group[(pos + 1) % group.length];
                return (
                  <button
                    key={level}
                    aria-label={
                      label +
                      " elapsed, complexity " +
                      level +
                      ", " +
                      group.length +
                      " links, show " +
                      next.start +
                      " to " +
                      next.end
                    }
                    title={next.start + " → " + next.end}
                    aria-pressed={pos >= 0}
                    style={{ width: Math.min(46, 27 + group.length * 3) }}
                    onClick={() => go("Opportunities", next.id)}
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
        <h3>
          {active.start} → {active.end}
        </h3>
        <p>
          {duration(active.elapsed)} · {active.cases} cases · Complexity{" "}
          {active.complexity}/5
        </p>
        <p>{recommendation(active).why}</p>
        <button className={c.cta} onClick={() => go("Evidence", active.id)}>
          Investigate <ArrowRight size={16} />
        </button>
        <details>
          <summary>How to read this chart</summary>
          <p>
            Rows group total elapsed hours by descending thresholds. Columns
            show a screening score. Start at one and add one each for a system
            change, department change, possible review or repeat. Confirm
            complexity with engineering. Elapsed hours include waits and can
            overlap across cases.
          </p>
        </details>
      </section>
      <section className={c.panel}>
        <div className={c.row}>
          <h2>
            {list.length} of {r.total} links
          </h2>
          <select
            aria-label="Rank opportunities"
            value={sort}
            onChange={(e) => rank(e.target.value as typeof sort)}
          >
            <option value="elapsed">Total time</option>
            <option value="median">Typical time</option>
            <option value="count">Frequency</option>
            <option value="repeats">Revisits</option>
          </select>
        </div>
        {r.total > 100 && <p>Showing the top 100 by elapsed time.</p>}
        <div className={c.list}>
          {list.map((x) => (
            <button
              key={x.id}
              className={c.line}
              aria-pressed={active === x}
              onClick={() => go("Opportunities", x.id)}
            >
              <span>
                {x.start} → {x.end}
                <small>
                  {x.tags.join(" · ")} · {x.cases} cases
                </small>
              </span>
              <b>
                {sort === "count" || sort === "repeats"
                  ? fmt(x[sort])
                  : duration(x[sort])}
              </b>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
function Evidence({ r, s, go }: Props) {
  const [index, pick] = useState(0);
  const pair = s.proof[index];
  return (
    <>
      <div className={c.grid}>
        <section className={c.panel}>
          <div className={c.kicker}>
            <GitFork size={15} /> Observed transition
          </div>
          <h2>
            {s.start} → {s.end}
          </h2>
          <p>
            {s.count} occurrences · {s.cases} of {r.cases} cases · {s.repeats}{" "}
            revisits
          </p>
          <div className={c.row}>
            {s.proof.map((v, i) => (
              <button
                className={c.chip}
                key={i}
                aria-pressed={index === i}
                onClick={() => pick(i)}
              >
                {duration(v.hours)} {v.repeat ? "· repeat" : ""}
              </button>
            ))}
          </div>
          <h3>Case {pair.start.case}</h3>
          {[pair.start, pair.end].map((e, i) => (
            <div className={c.ref} key={i}>
              <b>{e.activity}</b>
              <p>
                {[e.department, e.system].filter(Boolean).join(" · ")} ·{" "}
                {e.timestamp}
              </p>
              <small>
                {e.file} · row {e.row} · {e.id}
              </small>
            </div>
          ))}
          <small>
            Up to four examples across long, repeated, typical and short
            intervals. Equal timestamps use event ID order.
          </small>
        </section>
        <section className={c.panel}>
          <div className={c.kicker}>
            <ShieldCheck size={16} /> Evidence review
          </div>
          <h2>{s.support} case support</h2>
          <p>
            Under 5 cases is limited, 5–29 moderate and 30+ broad. This
            describes sample size only.
          </p>
          <h3>Process analyst</h3>
          <p>
            Half the observed intervals were at most {duration(s.median)}. The
            90th percentile was {duration(s.p90)}.{" "}
            {s.repeats
              ? "A repeat can be intentional. Check the reason for each return."
              : "Check the working calendar and queue policy before inferring a delay."}
          </p>
          <h3>Solution architect</h3>
          <p>{recommendation(s).why}</p>
          <h3>Finance reviewer</h3>
          <p>
            Time a matched sample of active work. Confirm annual volume,
            adoption and which costs actually disappear.
          </p>
          <button className={c.cta} onClick={() => go("Economics")}>
            Model the economics <ArrowRight size={16} />
          </button>
        </section>
      </div>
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

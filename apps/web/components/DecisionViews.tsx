"use client";
import { useId, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  ChartNoAxesColumn,
  Clock3,
  CircleDollarSign,
  RotateCcw,
} from "lucide-react";
import { currency, type Project } from "../lib/team";
import {
  portfolioMetrics,
  metric,
  extraHours,
  firstLossHour,
  round,
  type Lens,
} from "../lib/decisionMetrics";
import type { Visit } from "../lib/teamWork";
import s from "./DecisionViews.module.css";

const compact = (v: number | null) =>
  v == null ? "—" : currency(v).replace(/\.00$/, "");
const hours = (v: number) => round(v) + " h";
const coverage = (n: number, total: number) =>
  total === 1
    ? n
      ? "1 open project"
      : "No fee supplied"
    : n === total
      ? "All " + n + " projects"
      : n + " of " + total + " projects";
export const lensNames = {
  deadlines: "Deadline risk",
  cost: "Cost overruns",
  effort: "Active hours",
  profit: "Forecast profit",
};
export function DecisionSwitch({
  open,
  late,
  lens,
  change,
}: {
  open: Project[];
  late: number;
  lens: Lens;
  change: (view: Lens) => void;
}) {
  const { cost, effort, profit } = portfolioMetrics(open);
  const n = open.length;
  const controls = [
    {
      id: "deadlines",
      icon: CalendarClock,
      value: late + " of " + n,
      note: "Open projects at risk",
      warn: late > 0,
    },
    {
      id: "cost",
      icon: ChartNoAxesColumn,
      value: compact(cost.value),
      note:
        cost.count === n
          ? cost.over + " above baseline"
          : cost.count + " of " + n + " with baseline",
      warn: cost.over > 0,
    },
    {
      id: "effort",
      icon: Clock3,
      value: effort.value == null ? "—" : hours(Math.abs(effort.value)),
      note:
        effort.value == null
          ? "No full baseline"
          : (effort.value < 0 ? "Over" : effort.value === 0 ? "At" : "Below") +
            " baseline" +
            (effort.count < n ? " · " + effort.count + "/" + n : ""),
      warn: (effort.value ?? 0) < 0,
    },
    {
      id: "profit",
      icon: CircleDollarSign,
      value: compact(profit.value),
      note:
        profit.losses && profit.count === n
          ? profit.losses + " forecasting a loss"
          : coverage(profit.count, n),
      warn: profit.losses > 0,
    },
  ] as const;
  return (
    <div
      className={s.switcher}
      role="group"
      aria-label="Open project forecasts"
    >
      {controls.map(({ id, icon: Icon, value, note, warn }) => (
        <button
          type="button"
          key={id}
          onClick={() => change(id)}
          aria-pressed={lens === id}
          data-warn={warn}
        >
          <span>
            <Icon size={16} />
            {lensNames[id]}
            <ArrowUpRight size={14} />
          </span>
          <strong>{value}</strong>
          <small>{note}</small>
        </button>
      ))}
    </div>
  );
}
type Financial = Exclude<Lens, "deadlines">;
export function projectLabel(p: Project, lens: Financial) {
  const v = metric(p, lens);
  if (v === null) return lens === "profit" ? "No fee" : "No baseline";
  if (lens === "profit") return compact(v);
  if (v === 0) return "At baseline";
  return (
    (lens === "cost" ? compact(Math.abs(v)) : hours(Math.abs(v))) +
    (v > 0 ? " under" : " over")
  );
}

function Ring({
  margin,
  base,
}: {
  margin: number | null;
  base: number | null;
}) {
  const id = useId().replace(/:/g, "");
  const portion = (n: number | null) => Math.min(100, Math.max(0, n ?? 0));
  const theta = (portion(base) / 100) * Math.PI * 2;
  return (
    <div className={s.ring} data-negative={(margin ?? 0) < 0}>
      <svg viewBox="0 0 280 280" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="var(--glow)" />
            <stop offset=".64" stopColor="var(--glow)" stopOpacity=".4" />
            <stop offset="1" stopColor="var(--glow)" />
          </linearGradient>
          <radialGradient id={id + "core"}>
            <stop stopColor="#091717" />
            <stop offset=".88" stopColor="#0d2120" />
            <stop offset="1" stopColor="var(--glow)" stopOpacity=".17" />
          </radialGradient>
        </defs>
        <circle
          cx="140"
          cy="140"
          r="115"
          fill="none"
          stroke="var(--glow)"
          opacity=".55"
          strokeDasharray="1 5"
          strokeWidth="7"
        />
        <circle
          cx="140"
          cy="140"
          r="98"
          stroke="#ffffff13"
          strokeWidth="14"
          fill="none"
        />
        <circle
          cx="140"
          cy="140"
          r="84"
          fill={`url(#${id}core)`}
          stroke="#ffffff27"
        />
        <circle
          className={s.arc}
          cx="140"
          cy="140"
          r="98"
          transform="rotate(-90 140 140)"
          stroke={`url(#${id})`}
          strokeWidth="14"
          fill="none"
          pathLength="100"
          strokeDasharray={portion(margin) + " 100"}
        />
        {base != null && base >= 0 && (
          <circle
            cx={140 + Math.sin(theta) * 98}
            cy={140 - Math.cos(theta) * 98}
            r="5"
            stroke="#061614"
            strokeWidth="2"
            fill="#fff"
          />
        )}
      </svg>
      <div>
        <strong>{margin == null ? "—" : margin + "%"}</strong>
        <span>Margin</span>
      </div>
    </div>
  );
}
type FocusProps = { p: Project; visit: Visit };
const maxHours = 40;
export function StudioEconomics({
  p,
  visit,
  department,
}: FocusProps & { department: string }) {
  const row = p.commercial.rows.find((r) => r.department === department);
  if (!row) return null;
  const closed = Boolean(p.closed && p.commercial.actual);
  const effort = closed ? row.logged : row.projected;
  const diff = closed ? row.actual_saved : row.forecast_saved;
  const difference =
    diff == null
      ? closed
        ? "Measured baseline needed"
        : "Baseline needed"
      : diff === 0
        ? "At baseline"
        : hours(Math.abs(diff)) +
          (diff > 0 ? " below baseline" : " above baseline");
  return (
    <details className={s.revision}>
      <summary>
        <span>
          <CircleDollarSign size={17} />
          {closed ? "Reconciled costs" : "Cost of a revision"}
        </span>
        <span>
          {department} · {hours(effort)} {closed ? "logged" : "forecast"} ·{" "}
          {difference}
        </span>
      </summary>
      <div className={s.shell} role="region" aria-label="Studio costs">
        <p>
          {department} across the project · {hours(effort)} ×{" "}
          {compact(row.rate)} = {compact(round(effort * row.rate))} in labour.
          Approval waits are excluded.
        </p>
        {closed ? (
          <button
            type="button"
            onClick={() => visit({ view: "Commercial value", project: p.id })}
          >
            Inspect costs <ArrowRight size={15} />
          </button>
        ) : (
          <Profit p={p} visit={visit} fixedDepartment={department} />
        )}
      </div>
    </details>
  );
}
function Profit({
  p,
  visit,
  fixedDepartment,
}: FocusProps & { fixedDepartment?: string }) {
  const inputId = useId();
  const rows = p.commercial.rows;
  const [department, pick] = useState(
    fixedDepartment ?? rows[0]?.department ?? "",
  );
  const [added, setAdded] = useState(0);
  const row = rows.find((r) => r.department === department) ?? rows[0];
  const trial = extraHours(p, department, added);
  const tippingPoint = firstLossHour(p, department, maxHours);
  const forecast = p.commercial.forecast;
  const value = trial ?? forecast;
  const loss = value.profit != null && value.profit < 0;
  return (
    <div className={s.financial} data-warn={loss}>
      <div className={s.scenario}>
        <div aria-live="polite" aria-atomic="true">
          <span className={s.label}>
            {added ? "Simulation" : "Forecast"} · {p.name}
          </span>
          <h3>
            {value.profit == null
              ? "Fee needed"
              : compact(Math.abs(value.profit)) + (loss ? " loss" : " profit")}
          </h3>
          <p>
            {p.budget.fee == null
              ? "No fee supplied"
              : compact(p.budget.fee) + " fee"}{" "}
            · {compact(value.cost)} delivery cost
          </p>
        </div>
        {row && trial && (
          <div className={s.controls}>
            <label htmlFor={fixedDepartment ? inputId : undefined}>
              Extra work
              {fixedDepartment ? (
                <b>{fixedDepartment}</b>
              ) : (
                <select
                  value={department}
                  onChange={(e) => pick(e.target.value)}
                  aria-label="Department for extra work"
                >
                  {rows.map((r) => (
                    <option key={r.department}>{r.department}</option>
                  ))}
                </select>
              )}
            </label>
            <label htmlFor={inputId}>
              {compact(row.rate)} / hour <b>+{added} h</b>
            </label>
            <div className={s.range}>
              {tippingPoint != null && tippingPoint > 0 && (
                <span
                  aria-hidden="true"
                  style={{ left: (tippingPoint / maxHours) * 100 + "%" }}
                />
              )}
              <input
                id={inputId}
                type="range"
                min="0"
                max={maxHours}
                step="1"
                value={added}
                aria-label="Additional active hours"
                onChange={(e) => setAdded(Number(e.target.value))}
              />
            </div>
            {tippingPoint != null && tippingPoint > 0 && (
              <button
                className={s.threshold}
                onClick={() => setAdded(tippingPoint)}
              >
                Loss starts at +{tippingPoint} h <ArrowRight size={14} />
              </button>
            )}
            <p>
              {added
                ? compact(trial.added) + " extra cost at the same fee."
                : "Test extra hours at the same fee."}{" "}
              {fixedDepartment && row.forecast_saved != null && added > 0 && (
                <>
                  {round(row.forecast_saved - added) === 0
                    ? "This brings the department to baseline."
                    : department +
                      " would be " +
                      hours(Math.abs(row.forecast_saved - added)) +
                      (row.forecast_saved > added ? " below" : " above") +
                      " baseline."}{" "}
                </>
              )}
              No changes are saved.
            </p>
          </div>
        )}
      </div>
      <div className={s.instrument}>
        <Ring margin={value.margin} base={forecast.margin} />
        <small>
          {forecast.margin == null
            ? "No margin without a positive fee"
            : "Original margin · " + forecast.margin + "%"}
        </small>
      </div>
      <div className={s.foot}>
        <button
          onClick={() => visit({ view: "Commercial value", project: p.id })}
        >
          Inspect costs <ArrowRight size={15} />
        </button>
        <button onClick={() => setAdded(0)} disabled={added === 0}>
          <RotateCcw size={14} /> Reset hours
        </button>
      </div>
    </div>
  );
}
function Comparison({
  p,
  lens,
  visit,
}: FocusProps & { lens: "cost" | "effort" }) {
  const f = p.commercial.forecast;
  const labour = f.labour_reduction;
  const delta = metric(p, lens);
  const time = lens === "effort";
  const rows = p.commercial.rows;
  const projected = round(rows.reduce((n, r) => n + r.projected, 0));
  const scale = Math.max(
    1,
    ...rows.flatMap((r) => [r.projected, p.budget.baseline[r.department] ?? 0]),
  );
  const format = time ? hours : compact;
  const other =
    labour != null && f.delivery_reduction != null
      ? round(f.delivery_reduction - labour)
      : null;
  const drivers = rows
    .filter((r) => r.forecast_saved != null)
    .sort((a, b) => a.forecast_saved! - b.forecast_saved!);
  const biggest = drivers.at(-1),
    over = drivers[0];
  const title =
    delta == null
      ? "Baseline needed"
      : delta === 0
        ? "At baseline"
        : format(Math.abs(delta)) + (delta < 0 ? " over" : " under");
  const costRows = [
    ["Baseline", p.budget.baseline_cost],
    ["Forecast", f.cost],
  ] as const;
  const max = Math.max(1, f.cost, p.budget.baseline_cost ?? 0);
  return (
    <div className={s.financial} data-warn={(delta ?? 0) < 0}>
      <div className={s.story}>
        <span className={s.label}>Forecast · {p.name}</span>
        <h3>{title}</h3>
        <p>
          {time
            ? hours(projected) +
              " active work" +
              (delta != null
                ? " against " + hours(projected + delta) + " baseline."
                : ".")
            : "Delivery cost against the supplied project baseline."}
        </p>
        {delta == null ? (
          <p>
            {time
              ? "Add baseline hours for every department to compare this project."
              : "Add a total cost baseline to compare delivery spend."}
          </p>
        ) : time ? (
          <div className={s.insight}>
            {biggest && biggest.forecast_saved! > 0 && (
              <p>
                <b>{biggest.department}</b> is {hours(biggest.forecast_saved!)}{" "}
                below baseline.
              </p>
            )}
            {over && over.forecast_saved! < 0 && (
              <p>
                <b>{over.department}</b> is {hours(-over.forecast_saved!)} above
                baseline.
              </p>
            )}
            <small>
              Excludes approval waits. Actual hours require reconciliation.
            </small>
          </div>
        ) : (
          <div className={s.insight}>
            {labour != null && other != null ? (
              <>
                <p>
                  Labour{" "}
                  <b>
                    {compact(Math.abs(labour))}{" "}
                    {labour < 0 ? "higher" : labour > 0 ? "lower" : "change"}
                  </b>
                </p>
                <p>
                  Other costs{" "}
                  <b>
                    {compact(Math.abs(other))}{" "}
                    {other < 0 ? "higher" : other > 0 ? "lower" : "change"}
                  </b>
                </p>
                <small>
                  Other costs are the balance after accounting for labour.
                </small>
              </>
            ) : (
              <small>
                Department baselines are incomplete. Labour variance is
                unavailable.
              </small>
            )}
          </div>
        )}
      </div>
      {time ? (
        <div className={s.bars}>
          <div className={s.legend}>
            Active hours <span>Forecast / baseline</span>
          </div>
          {rows.map((r) => (
            <div key={r.department} data-high={(r.forecast_saved ?? 0) < 0}>
              <div>
                {r.department}
                <span>
                  {r.projected} / {p.budget.baseline[r.department] ?? "—"}
                </span>
              </div>
              <div className={s.track}>
                <i style={{ width: (r.projected * 100) / scale + "%" }} />
                {r.forecast_saved != null && (
                  <b
                    style={{
                      left:
                        (p.budget.baseline[r.department] * 100) / scale + "%",
                    }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={s.bars}>
          {costRows.map(([label, amount], i) => (
            <div className={s.costBar} key={label}>
              <span>{label}</span>
              <strong>{compact(amount ?? null)}</strong>
              <div className={s.track}>
                <i
                  style={{ width: ((amount ?? 0) * 100) / max + "%" }}
                  data-base={!i}
                />
              </div>
            </div>
          ))}
          <small>
            {f.profit == null
              ? "No fee supplied"
              : compact(Math.abs(f.profit)) +
                (f.profit < 0 ? " forecast loss" : " forecast profit")}
          </small>
        </div>
      )}
      <div className={s.foot}>
        <button
          onClick={() => visit({ view: "Commercial value", project: p.id })}
        >
          Review commercial value <ArrowRight size={15} />
        </button>
        <button onClick={() => visit({ view: "Schedule", project: p.id })}>
          Inspect schedule <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
export function FinancialView({
  lens,
  ...props
}: FocusProps & { lens: Financial }) {
  return lens === "profit" ? (
    <Profit {...props} />
  ) : (
    <Comparison {...props} lens={lens} />
  );
}

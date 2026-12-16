"use client";
import { useId, useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { type Team, type Project, currency } from "../lib/team";
import { ranked, type Visit } from "../lib/teamWork";
import { csvReport, reportRows } from "../lib/commercialReport";
import s from "./Planning.module.css";

const compact = (v: number | null) => currency(v).replace(/\.00$/, "");
const palette = [
  "#5ce6c7",
  "#7ebafd",
  "#c4a4fd",
  "#f3bd83",
  "#89deea",
  "#99aaa7",
];
function download(projects: Project[], actual: boolean) {
  const url = URL.createObjectURL(
    new Blob(["\ufeff", csvReport(projects, actual)], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "monolith-" + (actual ? "reconciled" : "forecast") + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function CommercialReport({
  team,
  p,
  actual,
  selected,
  pick,
  go,
}: {
  team: Team;
  p: Project;
  actual: boolean;
  selected: string;
  pick: (value: string) => void;
  go: Visit;
}) {
  const [compare, toggle] = useState(false);
  const id = useId().replace(/:/g, "");
  const data = reportRows(p, actual);
  if (!data) return null;
  const { value, revenue, extras, labour, rows } = data;
  const { profit, cost, margin } = value;
  const parts = [...rows, { name: "Other costs", amount: extras }];
  const basis = actual ? "Reconciled" : "Forecast";
  const loss = profit != null && profit < 0;
  const projects = ranked(team).filter((x) =>
    actual ? !!x.commercial.actual : !team.schedule.plans[x.id].delivered,
  );
  const ordered = projects
    .map((x) => ({ x, data: reportRows(x, actual)! }))
    .sort(
      (a, b) =>
        (a.data.value.margin ?? Infinity) - (b.data.value.margin ?? Infinity),
    );
  const canCompare = projects.length > 0;
  return (
    <div className={s.report} data-loss={loss}>
      <div className={s.diagram}>
        <header className={s.top}>
          <span className={s.label}>
            {basis} · {loss ? "Project loss" : "Project profit"}
          </span>
          <button className={s.download} onClick={() => download([p], actual)}>
            <Download size={15} /> Project CSV
          </button>
        </header>
        <div className={s.headline}>
          <h2>{profit == null ? "Fee needed" : compact(profit)}</h2>
          <p>
            {margin == null ? "Margin unavailable" : margin + "% margin"}
            <br />
            {compact(revenue)} {actual ? "revenue" : "fee"}
          </p>
        </div>
        <div className={s.money}>
          <div className={s.source}>
            <small>Delivery cost</small>
            <strong>{compact(cost)}</strong>
            <small>{compact(labour)} labour</small>
          </div>
          <svg
            viewBox="0 0 360 270"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            {parts.map(({ name, amount }, i) => {
              if (!amount || !cost) return null;
              const weight = amount / cost;
              const start =
                parts.slice(0, i).reduce((n, r) => n + r.amount, 0) / cost;
              const y = 40 + 190 * start;
              const height = 190 * weight;
              const end = (270 * (i + 0.5)) / parts.length;
              const width = Math.min(32, height);
              const shade = palette[i % palette.length];
              const gid = id + "band" + i;
              const curve = (a: number, b: number) =>
                `M0 ${a} C155 ${a} 205 ${b} 357 ${b}`;
              return (
                <g key={name} data-active={name === selected}>
                  <defs>
                    <linearGradient id={gid}>
                      <stop stopColor={shade} stopOpacity=".22" />
                      <stop offset="1" stopColor={shade} stopOpacity=".9" />
                    </linearGradient>
                  </defs>
                  <path
                    fill={`url(#${gid})`}
                    d={
                      curve(y, end - width / 2) +
                      `v${width} C205 ${end + width / 2} 155 ${y + height} 0 ${y + height}Z`
                    }
                  />
                  {Array.from({ length: 9 }, (_, j) => (
                    <path
                      key={j}
                      stroke={shade}
                      fill="none"
                      strokeOpacity=".4"
                      strokeWidth=".55"
                      d={curve(
                        y + (height * j) / 9,
                        end - width / 2 + (width * j) / 9,
                      )}
                    />
                  ))}
                  <path
                    stroke={shade}
                    className={s.stream}
                    fill="none"
                    d={curve(y + height / 2, end)}
                  />
                  <rect
                    x="354"
                    y={end - width / 2}
                    width="6"
                    height={width}
                    rx="2"
                    fill={shade}
                  />
                </g>
              );
            })}
          </svg>
          <div
            className={s.parts}
            role="group"
            aria-label="Delivery cost by department"
          >
            {parts.map(({ name, amount }, i) => {
              const label = (
                <>
                  <span>
                    <i style={{ background: palette[i % palette.length] }} />
                    {name}
                  </span>
                  <b>{compact(amount)}</b>
                </>
              );
              return i === rows.length ? (
                <div key={name}>{label}</div>
              ) : (
                <button
                  key={name}
                  aria-pressed={name === selected}
                  onClick={() => pick(name)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <small>
          Choose a department to inspect its hours and work below. Values use{" "}
          {actual ? "logged" : "projected"} hours at project rates.
        </small>
      </div>
      <div className={s.analysis}>
        <div className={s.tab} role="group" aria-label="Report breakdown">
          <button aria-pressed={!compare} onClick={() => toggle(false)}>
            Department
          </button>
          <button
            aria-pressed={compare}
            disabled={!canCompare}
            onClick={() => toggle(true)}
          >
            Compare projects
          </button>
        </div>
        {compare && canCompare ? (
          <>
            <h3>{actual ? "Reconciled projects" : "Open forecasts"}</h3>
            <small>Lowest margin first · profit and margin</small>
            <div className={s.comparison}>
              {ordered.map(({ x, data }) => (
                <button
                  key={x.id}
                  onClick={() =>
                    go({ view: "Commercial value", project: x.id })
                  }
                  data-negative={(data.value.profit ?? 0) < 0}
                >
                  <span>
                    {x.name}
                    <small>{compact(data.value.profit)} profit</small>
                  </span>
                  <b>
                    {data.value.margin == null ? "—" : data.value.margin + "%"}{" "}
                    <ArrowUpRight size={14} />
                  </b>
                </button>
              ))}
            </div>
            <button
              className={s.download}
              onClick={() => download(projects, actual)}
            >
              <Download size={15} /> Export {projects.length}{" "}
              {projects.length === 1 ? "project" : "projects"}
            </button>
          </>
        ) : (
          rows
            .filter((r) => r.name === selected)
            .map((r) => (
              <div key={r.name} className={s.driver} aria-live="polite">
                <span className={s.label}>
                  {basis} · {r.name}
                </span>
                <h3>{compact(r.amount)}</h3>
                <p>
                  {r.hours} h × {compact(r.rate)} per hour
                </p>
                <div className={s.barRow}>
                  <span>Share of delivery cost</span>
                  <b>
                    {cost ? ((r.amount * 100) / cost).toFixed(1) + "%" : "—"}
                  </b>
                </div>
                <div className={s.meter}>
                  <i
                    style={{
                      width: cost
                        ? Math.min(100, (r.amount * 100) / cost) + "%"
                        : "0%",
                    }}
                  />
                </div>
                <p data-negative={(r.difference ?? 0) < 0}>
                  {r.difference == null
                    ? "No comparable hours"
                    : r.difference === 0
                      ? "At baseline"
                      : Math.abs(r.difference) +
                        " h " +
                        (r.difference > 0 ? "below" : "above") +
                        " baseline · " +
                        compact(Math.abs(r.difference * r.rate)) +
                        " " +
                        (r.difference > 0 ? "less" : "more") +
                        " labour"}
                </p>
                <small>
                  {actual
                    ? "Reconciled project records"
                    : "Forecast only · Actuals require reconciliation"}
                  . Approval waits are excluded.
                </small>
                <button
                  className={s.download}
                  onClick={() => go({ view: "Schedule", project: p.id })}
                >
                  Inspect schedule <ArrowUpRight size={15} />
                </button>
              </div>
            ))
        )}
      </div>
    </div>
  );
}

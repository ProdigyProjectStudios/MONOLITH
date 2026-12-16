"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { FocusStream, FieldTitle } from "./Overview";
import { Wallet } from "lucide-react";
import { items, type Visit } from "../lib/teamWork";
import { type Project, type Team, currency } from "../lib/team";
import { Kicker } from "./UI";
import s from "./Ledger.module.css";

const hours = (n: number | null | undefined) =>
  n == null ? "—" : Number(n.toFixed(2)) + " h";
export function CommercialLedger({
  p,
  team,
  go,
}: {
  p: Project;
  team: Team;
  go: Visit;
}) {
  const [reconciled, compare] = useState(!!p.commercial.actual);
  const [picked, pick] = useState("");
  const { commercial: c, budget } = p;
  const actual = reconciled && !!c.actual;
  const value = actual && c.actual ? c.actual : c.forecast;
  const { cost, profit, margin } = value;
  const revenue = actual ? (p.closed?.revenue ?? null) : budget.fee;
  const basis = actual ? "Reconciled" : "Forecast";
  const row = c.rows.find((r) => r.department === picked) ?? c.rows[0];
  const scale = Math.max(
    1,
    ...c.rows.flatMap((r) => [
      r.projected,
      r.logged,
      budget.baseline[r.department] ?? 0,
    ]),
  );
  const work = items(team, p).filter(
    (w) => team.steps[w.key][1] === row.department,
  );
  const delta = actual ? row.actual_saved : row.forecast_saved;
  const ratio = cost / Math.max(1, cost, revenue ?? 0);
  const baselineComplete =
    c.rows.length > 0 &&
    c.rows.every((r) => (actual ? r.actual_saved : r.forecast_saved) != null);
  const effort = c.rows.reduce(
    (total, r) => total + (actual ? r.logged : r.projected),
    0,
  );
  const benchmark = baselineComplete
    ? c.rows.reduce((total, r) => total + budget.baseline[r.department], 0)
    : null;
  const difference =
    benchmark == null ? null : Number((benchmark - effort).toFixed(2));
  const baselineCost =
    value.delivery_reduction == null ? null : budget.baseline_cost;
  const comparison = [
    {
      label: "Active hours",
      base: hours(benchmark),
      now: hours(effort),
      delta: difference,
      format: hours,
    },
    {
      label: "Delivery cost",
      base: currency(baselineCost ?? null),
      now: currency(value.cost),
      delta: value.delivery_reduction,
      format: currency,
    },
  ];
  return (
    <section className={s.sheet} aria-label="Project economics">
      <div className={s.toolbar}>
        <FieldTitle icon={Wallet} title="Project profitability">
          Commercial value · {p.name}
        </FieldTitle>
        <div role="group" aria-label="Reporting basis" className={s.switcher}>
          <button aria-pressed={!actual} onClick={() => compare(false)}>
            Forecast
          </button>
          <button
            aria-pressed={actual}
            disabled={!c.actual}
            onClick={() => compare(true)}
          >
            Reconciled
          </button>
        </div>
      </div>
      <div
        className={s.finance}
        data-loss={profit != null && profit < 0}
        aria-live="polite"
      >
        <div className={s.profit}>
          <FocusStream />
          <Kicker>
            {basis} {profit != null && profit < 0 ? "loss" : "profit"}
          </Kicker>
          <strong>{currency(profit)}</strong>
          <p>
            {margin == null
              ? revenue == null
                ? "Enter a fee to estimate margin."
                : "No margin on zero revenue."
              : margin + "% margin"}
          </p>
        </div>
        <div className={s.flow}>
          <div>
            <span>{actual ? "Revenue" : "Agreed fee"}</span>
            <b>{currency(revenue)}</b>
          </div>
          <div
            className={s.band}
            aria-hidden="true"
            data-missing={revenue == null}
          >
            <i style={{ width: ratio * 100 + "%" }} />
            <i />
          </div>
          <div>
            <span>Delivery cost</span>
            <b>{currency(cost)}</b>
          </div>
          <small>
            {basis} delivery reduction · {currency(value.delivery_reduction)}
            {!c.actual && " · Actuals await reconciliation"}
          </small>
        </div>
      </div>
      <div className={s.benchmark} aria-label="Project comparison" role="group">
        <div>
          <Kicker>Against baseline</Kicker>
          <h3>
            {difference == null
              ? "Comparison incomplete"
              : difference === 0
                ? "Same active hours"
                : hours(Math.abs(difference)) +
                  (difference > 0 ? " fewer" : " extra")}
          </h3>
          <small>
            {actual ? "Reconciled hours" : "Forecast · active work only"}
          </small>
        </div>
        {comparison.map((metric) => (
          <div key={metric.label}>
            <Kicker>{metric.label}</Kicker>
            <div className={s.numbers}>
              <span>{metric.base}</span>
              <span aria-hidden="true">→</span>
              <strong>{metric.now}</strong>
            </div>
            <small data-over={metric.delta != null && metric.delta < 0}>
              {metric.delta == null
                ? "No comparable baseline"
                : metric.delta === 0
                  ? "At baseline"
                  : metric.format(Math.abs(metric.delta)) +
                    (metric.delta < 0 ? " above baseline" : " below baseline")}
            </small>
          </div>
        ))}
      </div>
      <div className={s.effort}>
        <div className={s.chart} role="group" aria-label="Department effort">
          <div className={s.toolbar}>
            <h3>Active effort</h3>
            <small>
              │ Baseline below department · {actual ? "logged" : "forecast"}{" "}
              hours
            </small>
          </div>
          {c.rows.map((r) => (
            <button
              key={r.department}
              aria-pressed={row === r}
              onClick={() => pick(r.department)}
            >
              <span>
                {r.department}
                {budget.baseline[r.department] != null && (
                  <small style={{ display: "block" }}>
                    {hours(budget.baseline[r.department])}
                  </small>
                )}
              </span>
              <span className={s.track}>
                <i
                  style={{
                    width:
                      (100 * (actual ? r.logged : r.projected)) / scale + "%",
                  }}
                />
                {budget.baseline[r.department] != null && (
                  <b
                    style={{
                      left: (100 * budget.baseline[r.department]) / scale + "%",
                    }}
                  />
                )}
              </span>
              <span>{hours(actual ? r.logged : r.projected)}</span>
            </button>
          ))}
        </div>
        <div className={s.detail} aria-live="polite">
          <Kicker>
            {row.department} · {currency(row.rate)} / h
          </Kicker>
          <h3>
            {delta == null
              ? "No comparison"
              : delta === 0
                ? basis + " · At baseline"
                : basis +
                  " · " +
                  hours(Math.abs(delta)) +
                  (delta < 0 ? " above baseline" : " saved")}
          </h3>
          <p>
            {basis} labour reduction ·{" "}
            {currency(delta == null ? null : delta * row.rate)}
          </p>
          <p>
            Baseline {hours(budget.baseline[row.department])} · Logged{" "}
            {hours(row.logged)}
          </p>
          <button
            onClick={() => document.getElementById("estimate-terms")?.focus()}
          >
            Review assumptions <ArrowUpRight size={14} />
          </button>
          <div className={s.relays}>
            {work.map((w) => (
              <button key={w.key} onClick={() => go(w.target)}>
                <span>
                  {w.title}
                  <small>{w.status}</small>
                </span>
                <ArrowUpRight size={14} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { type Project, currency } from "../lib/team";
import { Kicker } from "./UI";
import s from "./Ledger.module.css";

const hours = (n: number | null | undefined) =>
  n == null ? "—" : Number(n.toFixed(2)) + " h";
export function CommercialLedger({ p }: { p: Project }) {
  const [actual, compare] = useState(!!p.commercial.actual);
  const [picked, pick] = useState("");
  const { commercial: c, budget } = p;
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
  const delta = actual ? row.actual_saved : row.forecast_saved;
  const ratio = cost / Math.max(1, cost, revenue ?? 0);
  return (
    <section className={s.sheet} aria-label="Project economics">
      <div className={s.toolbar}>
        <div>
          <Kicker>Commercial value · {p.name}</Kicker>
          <h2>Project profitability</h2>
        </div>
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
        </div>
      </div>
    </section>
  );
}

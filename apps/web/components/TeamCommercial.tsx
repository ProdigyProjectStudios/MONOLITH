"use client";
import { useEffect, useState } from "react";
import { CommercialLedger } from "./CommercialLedger";
import l from "./Ledger.module.css";
import { Priorities } from "./TeamPriorities";
import { type Visit } from "../lib/teamWork";
import { server } from "../lib/client";
import {
  readTeam,
  currency,
  when,
  type Desk,
  type Team,
  type Totals,
} from "../lib/team";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

const rounded = (n: number) => Number(n.toFixed(2));
const hours = (n: number | null) => (n == null ? "—" : rounded(n) + " h");

export function ValueSummary({
  open,
  onProjectChange,
}: {
  open: Visit;
  onProjectChange: (id?: string) => void;
}) {
  const [error, fail] = useState(false);
  const [team, setTeam] = useState<Team>();
  useEffect(() => {
    if (!server) return;
    const update = () =>
      readTeam()
        .then((t) => {
          setTeam(t);
          fail(false);
        })
        .catch(() => {
          setTeam(undefined);
          fail(true);
        });
    void update();
    const id = setInterval(() => {
      if (!document.hidden) void update();
    }, 30000);
    return () => clearInterval(id);
  }, []);
  if (!server) return null;
  if (error)
    return (
      <p role="status">
        Team projects unavailable. Open Team workspace to check access or retry.
      </p>
    );
  if (!team) return <p role="status">Checking shared decisions…</p>;
  if (!team.projects.length)
    return (
      <section className={css.guide}>
        <h2>No shared projects yet</h2>
        <p>
          Intake turns a brief into a schedule and reviewable deliverables. The
          agency portfolio lets you rehearse with fictional data.
        </p>
        {team.identity.permissions.includes("sources:write") && (
          <button className="btn" onClick={() => open({ view: "Intake" })}>
            Start project intake
          </button>
        )}
      </section>
    );
  const list = team.projects;
  const openReviews = list
    .flatMap((p) =>
      p.commercial.waits
        .filter((w) => w.result === "open")
        .map((w) => ({ ...w, p })),
    )
    .sort((a, b) => b.hours - a.hours);
  const oldest = openReviews[0];
  const rows = list.flatMap((p) => p.commercial.rows);
  return (
    <div className={css.page}>
      <Priorities
        team={team}
        visit={open}
        executive
        onProjectChange={onProjectChange}
      />
      <details className={css.economics}>
        <summary>
          <span>Delivery economics</span> · forecast and reconciled savings
        </summary>
        <div className={l.compare}>
          {list.map((p) => (
            <button
              key={p.id}
              onClick={() => open({ view: "Commercial value", project: p.id })}
            >
              <span>
                {p.name}
                <small>View commercial value →</small>
              </span>
              <span>
                {currency(p.commercial.forecast.profit)}
                <small>Forecast profit</small>
              </span>
              <span>
                {currency(p.commercial.actual?.profit ?? null)}
                <small>Reconciled profit</small>
              </span>
            </button>
          ))}
        </div>
        {oldest && (
          <button
            className={css.inline}
            onClick={() =>
              open({
                view: "Execution",
                project: oldest.p.id,
                step: oldest.step,
              })
            }
          >
            Review longest wait · {oldest.p.name} / {team.steps[oldest.step][0]}{" "}
            →
          </button>
        )}
        <div className={css.table}>
          <table>
            <thead>
              <tr>
                <th>Impact</th>
                <th>Comparable projects</th>
                <th>Hours saved</th>
                <th>Labour cost reduction</th>
                <th>Delivery cost reduction</th>
                <th>Project profit</th>
              </tr>
            </thead>
            <tbody>
              {(["forecast", "actual"] as const).map((mode) => {
                const comparable = list.filter(
                  (p) => p.commercial[mode]?.labour_reduction != null,
                );
                const reductions = list.flatMap(
                  (p) => p.commercial[mode]?.delivery_reduction ?? [],
                );
                const profits = list.flatMap(
                  (p) => p.commercial[mode]?.profit ?? [],
                );
                return (
                  <tr key={mode}>
                    <td>
                      {mode === "forecast" ? "Forecast" : "Reconciled actual"}
                    </td>
                    <td>
                      {comparable.length} / {list.length}
                    </td>
                    <td>
                      {hours(
                        comparable.length
                          ? comparable.reduce(
                              (n, p) =>
                                n +
                                p.commercial.rows.reduce(
                                  (a, r) =>
                                    a +
                                    (mode === "forecast"
                                      ? r.forecast_saved!
                                      : r.actual_saved!),
                                  0,
                                ),
                              0,
                            )
                          : null,
                      )}
                    </td>
                    <td>
                      {currency(
                        comparable.length
                          ? comparable.reduce(
                              (n, p) =>
                                n + p.commercial[mode]!.labour_reduction!,
                              0,
                            )
                          : null,
                      )}
                    </td>
                    <td>
                      {currency(
                        reductions.length
                          ? reductions.reduce((a, n) => a + n, 0)
                          : null,
                      )}{" "}
                      · {reductions.length} projects
                    </td>
                    <td>
                      {currency(
                        profits.length
                          ? profits.reduce((n, x) => n + x, 0)
                          : null,
                      )}{" "}
                      · {profits.length} projects
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <details>
          <summary>Hours saved by department</summary>
          {team.projects[0].commercial.rows.map(({ department }) => {
            const values = rows.filter((r) => r.department === department);
            const sum = (key: "actual_saved" | "forecast_saved") => {
              const v = values.flatMap((r) => r[key] ?? []);
              return (
                hours(v.length ? v.reduce((a, n) => a + n, 0) : null) +
                " (" +
                v.length +
                " projects)"
              );
            };
            return (
              <p key={department}>
                {department} · forecast {sum("forecast_saved")} · actual{" "}
                {sum("actual_saved")}
              </p>
            );
          })}
        </details>
        <p>
          {oldest
            ? openReviews.length +
              " awaiting approval · longest open gate is " +
              oldest.p.name +
              " / " +
              team.steps[oldest.step][0] +
              " · " +
              hours(oldest.hours)
            : "No outstanding approvals."}{" "}
          Waiting is elapsed time only. Savings require a baseline. Reconciled
          savings require a completed comparison and a closed ledger. Labour and
          delivery reductions overlap and should never be added together.
        </p>
      </details>
    </div>
  );
}

function Result({ title, value }: { title: string; value: Totals | null }) {
  return (
    <tr>
      <td>{title}</td>
      <td>{currency(value?.cost ?? null)}</td>
      <td>{currency(value?.labour_reduction ?? null)}</td>
      <td>{currency(value?.delivery_reduction ?? null)}</td>
      <td>{currency(value?.profit ?? null)}</td>
      <td>{value?.margin == null ? "—" : value.margin + "%"}</td>
    </tr>
  );
}

export function CommercialView({
  team,
  p,
  send,
  canWrite,
  canReview,
  busy,
  go,
}: Desk & { go: Visit }) {
  const { budget: b, commercial: c } = p;
  const launched = p.nodes.launch.state === "approved";
  const depts = Object.keys(b.rates);
  return (
    <div className={css.page}>
      <CommercialLedger key={p.id} p={p} team={team} go={go} />
      <section className={css.surface + " " + l.audit}>
        <details>
          <summary>Cost, savings and margin breakdown</summary>
          <div className={css.table}>
            <table>
              <thead>
                <tr>
                  <th>Impact</th>
                  <th>Delivery cost</th>
                  <th>Labour reduction</th>
                  <th>Delivery cost reduction</th>
                  <th>Profit</th>
                  <th>Margin</th>
                </tr>
              </thead>
              <tbody>
                <Result title="Forecast" value={c.forecast} />
                <Result title="Reconciled actual" value={c.actual} />
              </tbody>
            </table>
          </div>
          <p>
            Profit uses fee less active labour and other delivery costs.
            Forecast hours use the greater of planned hours or logged plus
            remaining work in each department. Review waits are excluded.
          </p>
          <div className={css.table}>
            <table>
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Cost / h</th>
                  <th>Baseline</th>
                  <th>Forecast</th>
                  <th>Logged</th>
                  <th>Forecast saved</th>
                  <th>Actual saved</th>
                  <th>Forecast labour reduction</th>
                  <th>Actual labour reduction</th>
                </tr>
              </thead>
              <tbody>
                {c.rows.map((r) => (
                  <tr key={r.department}>
                    <td>{r.department}</td>
                    <td>{currency(r.rate)}</td>
                    <td>{hours(b.baseline[r.department])}</td>
                    <td>{hours(r.projected)}</td>
                    <td>{hours(r.logged)}</td>
                    <td>{hours(r.forecast_saved)}</td>
                    <td>{hours(r.actual_saved)}</td>
                    <td>
                      {currency(
                        r.forecast_saved == null
                          ? null
                          : r.forecast_saved * r.rate,
                      )}
                    </td>
                    <td>
                      {currency(
                        r.actual_saved == null ? null : r.actual_saved * r.rate,
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        <p>
          Labour reductions use equal rates. Delivery reduction compares total
          cost with the supplied baseline of {currency(b.baseline_cost ?? null)}
          . These measures overlap. Negative values are overruns.{" "}
          {b.reference
            ? "Comparison record · " + b.reference
            : "No measured comparator supplied."}{" "}
          {p.closed
            ? "Reconciled by " + p.closed.actor + " · " + p.closed.evidence
            : "Actuals stay open until an approver reconciles the ledger."}
        </p>
      </section>
      <div className={css.split}>
        <section className={css.surface}>
          <Kicker>Commercial assumptions</Kicker>
          <h2 id="estimate-terms" tabIndex={-1} className={l.anchor}>
            Estimate &amp; evidence
          </h2>
          {canWrite && !launched ? (
            <form
              className={css.form}
              key={p.revision}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const fields = (keys: string[], prefix: string) =>
                  Object.fromEntries(
                    keys
                      .filter((k) => f.get(prefix + k) !== "")
                      .map((k) => [k, Number(f.get(prefix + k))]),
                  );
                void send("budget", {
                  fee: f.get("fee") ? Number(f.get("fee")) : null,
                  extras: Number(f.get("extras")),
                  baseline_cost: f.get("baseline_cost")
                    ? Number(f.get("baseline_cost"))
                    : null,
                  reference: f.get("reference"),
                  rates: fields(depts, "rate"),
                  baseline: fields(depts, "base"),
                  estimates: fields(Object.keys(b.estimates), "step"),
                });
              }}
            >
              <div className={css.fields}>
                <label>
                  Agreed fee £
                  <input
                    name="fee"
                    type="number"
                    step=".01"
                    min="0"
                    placeholder="Unknown"
                    defaultValue={b.fee ?? ""}
                  />
                </label>
                <label>
                  Other delivery costs £
                  <input
                    name="extras"
                    required
                    type="number"
                    min="0"
                    step=".01"
                    defaultValue={b.extras}
                  />
                </label>
              </div>
              <p>
                Initial rates and hours are planning assumptions. Enter hours
                for a comparable project or a forecast baseline. Only supply a
                reference for a completed, measured comparison.
              </p>
              {depts.map((d) => (
                <div className={css.fields} key={d}>
                  <label>
                    {d} £ / h
                    <input
                      name={"rate" + d}
                      type="number"
                      step=".01"
                      min="0"
                      required
                      defaultValue={b.rates[d]}
                      readOnly={!!p.time.length}
                    />
                  </label>
                  <label>
                    {d} baseline h
                    <input
                      name={"base" + d}
                      type="number"
                      min="0"
                      step=".01"
                      defaultValue={b.baseline[d]}
                      readOnly={!!p.time.length}
                    />
                  </label>
                </div>
              ))}
              <label>
                Baseline delivery cost £, including expenses
                <input
                  type="number"
                  step=".01"
                  name="baseline_cost"
                  min="0"
                  placeholder="Unknown"
                  defaultValue={b.baseline_cost ?? ""}
                  readOnly={!!p.time.length}
                />
              </label>
              <label>
                Completed comparison record
                <input
                  name="reference"
                  type="text"
                  defaultValue={b.reference}
                  placeholder="Optional timesheet or job reference"
                  readOnly={!!p.time.length}
                />
              </label>
              <details style={{ width: "100%" }}>
                <summary>Adjust active hours by task</summary>
                <div className={css.fields}>
                  {Object.entries(b.estimates).map(([k, n]) => (
                    <label key={k}>
                      {team.steps[k][0]}
                      <input
                        name={"step" + k}
                        min="1"
                        max="500"
                        type="number"
                        required
                        defaultValue={n}
                      />
                    </label>
                  ))}
                </div>
              </details>
              <small>
                Changing estimates requires new cost approval and downstream
                drafts. Rates and baselines lock with the first time entry.
              </small>
              <button className="btn primary" disabled={busy}>
                Save estimate
              </button>
            </form>
          ) : (
            <p>
              Fee {currency(b.fee)} · planned expenses {currency(b.extras)}
            </p>
          )}
        </section>
        <section className={css.surface}>
          <Kicker>Timesheets</Kicker>
          <h2>Active work</h2>
          {canWrite && !p.closed && (
            <form
              key={p.revision}
              className={css.form}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void send("hours", {
                  department: f.get("department"),
                  hours: Number(f.get("hours")),
                  evidence: f.get("evidence"),
                });
              }}
            >
              <label>
                Department
                <select name="department">
                  {depts.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <label>
                Worked hours
                <input
                  name="hours"
                  type="number"
                  min=".01"
                  max="24"
                  step=".01"
                  required
                />
              </label>
              <label>
                Work and evidence
                <input name="evidence" type="text" required maxLength={250} />
              </label>
              <button className="btn" disabled={busy}>
                Log active time
              </button>
            </form>
          )}
          {p.time.map((entry, i) => (
            <div className={css.receipt} key={i}>
              {entry.department} · {hours(entry.hours)}
              <p>
                {entry.actor} · {when(entry.at)} · {entry.evidence}
              </p>
            </div>
          ))}
          {canReview && launched && !p.closed && p.time.length > 0 && (
            <form
              className={css.form}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void send("close", {
                  revenue: Number(f.get("revenue")),
                  extras: Number(f.get("extras")),
                  evidence: f.get("evidence"),
                });
              }}
            >
              <label>
                Actual revenue £
                <input
                  type="number"
                  min="0"
                  step=".01"
                  name="revenue"
                  required
                />
              </label>
              <label>
                Actual expenses £
                <input
                  type="number"
                  min="0"
                  step=".01"
                  name="extras"
                  required
                />
              </label>
              <label>
                Reconciliation record
                <input type="text" name="evidence" required />
              </label>
              <label className={css.check}>
                <input type="checkbox" required /> I verified all departments,
                including zero hours. Closing the ledger is final.
              </label>
              <button className="btn primary" disabled={busy}>
                Reconcile actuals
              </button>
            </form>
          )}
          <h3>Approval bottlenecks</h3>
          <p>Longest elapsed review windows, including nights and weekends.</p>
          {!c.waits.length && (
            <small>Review times appear after the first draft.</small>
          )}
          {c.waits.map((w) => (
            <button
              key={w.step + w.version}
              className={l.delay}
              onClick={() =>
                go({ view: "Execution", project: p.id, step: w.step })
              }
            >
              <span>
                {team.steps[w.step][0]} v{w.version} · {hours(w.hours)}
              </span>
              <small>{w.result} →</small>
              <i
                style={{
                  width:
                    (100 * w.hours) / Math.max(0.01, c.waits[0].hours) + "%",
                }}
              />
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}

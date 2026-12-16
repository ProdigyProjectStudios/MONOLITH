"use client";
import { useState } from "react";
import { ArrowUpRight, Layers3, ArrowDownWideNarrow } from "lucide-react";
import { currency, type Project, type Team } from "../lib/team";
import { items, ranked, nextStep, type Visit } from "../lib/teamWork";
import s from "./Operations.module.css";

const compact = (n: number | null) => currency(n).replace(/\.00$/, "");
const orders = [
  "Deadline risk",
  "Cost overrun",
  "Lowest profit",
  "Most reviews",
] as const;
type Order = (typeof orders)[number];

export function PortfolioOutlook({
  team,
  selected,
  select,
  visit,
}: {
  team: Team;
  selected: Project;
  select: (id: string) => void;
  visit: Visit;
}) {
  const [sort, setSort] = useState<Order>("Deadline risk");
  const rows = ranked(team).map((p) => {
    const plan = team.schedule.plans[p.id];
    const work = items(team, p);
    const reviews = work.filter((w) => w.state === "review").length;
    const value = p.commercial.forecast;
    const score =
      sort === "Cost overrun"
        ? value.delivery_reduction
        : sort === "Lowest profit"
          ? value.profit
          : sort === "Most reviews"
            ? -reviews
            : -plan.late;
    return { p, plan, reviews, value, score, step: nextStep(team, p) };
  });
  const open = rows.filter((r) => !r.plan.delivered);
  const max = Math.max(1, ...open.map((r) => Math.abs(r.plan.late)));
  const late = open.filter((r) => r.plan.late > 0).length;
  rows.sort(
    (a, b) =>
      Number(a.plan.delivered) - Number(b.plan.delivered) ||
      (a.score ?? Infinity) - (b.score ?? Infinity),
  );
  return (
    <section className={s.outlook} aria-label="Portfolio outlook">
      <header>
        <h2>
          <Layers3 size={21} /> Portfolio
        </h2>
        <span>
          {open.length} open · {late} at risk
        </span>
        <label>
          <ArrowDownWideNarrow size={16} />
          <select
            aria-label="Order portfolio by"
            value={sort}
            onChange={(e) => setSort(e.target.value as Order)}
          >
            {orders.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </header>
      <div className={s.cap} aria-hidden="true">
        <span>Project / next step</span>
        <span>Deadline buffer</span>
        <span>Cost vs baseline</span>
        <span>Forecast profit</span>
        <span>Queue</span>
      </div>
      <div className={s.rows}>
        {rows.map(({ p, plan, reviews, value, step }) => {
          const delta = value.delivery_reduction;
          const buffer = plan.delivered
            ? "Authorised"
            : plan.late === 0
              ? "No buffer"
              : Math.abs(plan.late) + (plan.late > 0 ? "d late" : "d spare");
          return (
            <div
              key={p.id}
              className={s.project}
              data-selected={selected.id === p.id}
              data-health={
                plan.delivered
                  ? "closed"
                  : plan.late > 0
                    ? "late"
                    : plan.late === 0
                      ? "tight"
                      : "clear"
              }
            >
              <button
                className={s.detail}
                aria-label={
                  "Show project details for " + p.name + " · " + buffer
                }
                aria-pressed={selected.id === p.id}
                onClick={() => select(p.id)}
              >
                <span className={s.name}>
                  <b>{p.name}</b>
                  <small>
                    {plan.delivered
                      ? "Release authorised"
                      : step.title + " · " + step.status}
                  </small>
                </span>
                <span className={s.gauge}>
                  <span className={s.plot} aria-hidden="true">
                    {!plan.delivered && (
                      <i
                        style={{
                          width: (Math.abs(plan.late) * 49) / max + "%",
                          [plan.late > 0 ? "right" : "left"]: "50%",
                        }}
                      />
                    )}
                  </span>
                  <b>{buffer}</b>
                </span>
                <span data-loss={delta != null && delta < 0}>
                  <small>Cost vs baseline</small>
                  {delta == null
                    ? "No baseline"
                    : delta === 0
                      ? "On budget"
                      : compact(Math.abs(delta)) +
                        (delta < 0 ? " over" : " under")}
                </span>
                <span data-loss={value.profit != null && value.profit < 0}>
                  <small>Forecast profit</small>
                  {value.profit == null ? "No fee" : compact(value.profit)}
                </span>
              </button>
              <button
                className={s.queue}
                aria-label={
                  "Open " + p.name + (reviews ? " reviews" : " work queue")
                }
                onClick={() =>
                  visit({
                    view: "My Work",
                    project: p.id,
                    workScope: "project",
                    queue: reviews ? "Reviews" : "All",
                  })
                }
              >
                {reviews
                  ? reviews + (reviews === 1 ? " review" : " reviews")
                  : "View work"}{" "}
                <ArrowUpRight size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

import type { Project } from "./team";

export type Lens = "deadlines" | "cost" | "effort" | "profit";
export const round = (n: number) => Math.round(n * 100) / 100;
export function effort(p: Project) {
  const { rows } = p.commercial;
  if (!rows.length || rows.some((r) => r.forecast_saved == null)) return null;
  return round(rows.reduce((n, r) => n + r.forecast_saved!, 0));
}
export function metric(p: Project, lens: Exclude<Lens, "deadlines">) {
  const f = p.commercial.forecast;
  if (lens === "cost") return f.delivery_reduction;
  if (lens === "effort") return effort(p);
  return f.profit;
}

// Keep delivered work and reconciled outcomes out of the open forecast.
// Do not offset a project overrun with another project's unused budget.
export function portfolioMetrics(open: Project[]) {
  const forecast = open.map((p) => p.commercial.forecast);
  const costs = forecast.flatMap((f) => f.delivery_reduction ?? []);
  const hours = open.flatMap((p) => effort(p) ?? []);
  const profits = forecast.flatMap((f) => f.profit ?? []);
  const sum = (values: number[]) =>
    values.length ? round(values.reduce((a, b) => a + b, 0)) : null;
  return {
    cost: {
      value: sum(costs.map((x) => Math.max(0, -x))),
      count: costs.length,
      over: costs.filter((x) => x < 0).length,
    },
    effort: { value: sum(hours), count: hours.length },
    profit: {
      value: sum(profits),
      count: profits.length,
      losses: profits.filter((x) => x < 0).length,
    },
  };
}

export function byPriority(open: Project[], lens: Exclude<Lens, "deadlines">) {
  return [...open].sort((a, b) => {
    const x = metric(a, lens),
      y = metric(b, lens);
    if (x === null || y === null)
      return Number(x === null) - Number(y === null);
    if (lens === "effort") return y - x;
    return x - y;
  });
}

// Extra effort above the current forecast at the project's supplied rate.
// This is a fixed-fee sensitivity calculation, not a reschedule or time entry.
export function extraHours(p: Project, department: string, hours: number) {
  const rate = p.commercial.rows.find((r) => r.department === department)?.rate;
  if (rate == null || !Number.isFinite(hours) || hours < 0) return null;
  const added = round(rate * hours);
  const cost = round(p.commercial.forecast.cost + added);
  const fee = p.budget.fee;
  const profit = fee == null ? null : round(fee - cost);
  return {
    added,
    cost,
    profit,
    margin:
      fee && profit != null ? Math.round((profit * 1000) / fee) / 10 : null,
  };
}

// Use the same rounded cost as the slider, including an exact break-even hour.
export function firstLossHour(p: Project, department: string, limit: number) {
  if (p.budget.fee == null || !Number.isSafeInteger(limit)) return null;
  let low = 0,
    high = limit;
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    const profit = extraHours(p, department, mid)?.profit;
    if (profit == null) return null;
    if (profit < 0) high = mid - 1;
    else low = mid + 1;
  }
  return low <= limit ? low : null;
}

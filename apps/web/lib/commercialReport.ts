import type { Project } from "./team";
const round = (v: number) => Math.round(v * 100) / 100;
export function reportRows(p: Project, reconciled: boolean) {
  const value = reconciled ? p.commercial.actual : p.commercial.forecast;
  if (!value || (reconciled && !p.closed)) return null;
  const revenue = reconciled ? p.closed!.revenue : p.budget.fee;
  const extras = reconciled ? p.closed!.extras : p.budget.extras;
  const rows = p.commercial.rows.map((r) => {
    const hours = reconciled ? r.logged : r.projected;
    const difference = reconciled ? r.actual_saved : r.forecast_saved;
    return {
      name: r.department,
      hours,
      rate: r.rate,
      amount: round(hours * r.rate),
      difference,
      base:
        difference == null ? null : (p.budget.baseline[r.department] ?? null),
    };
  });
  const labour = round(value.cost - extras);
  return { value, revenue, extras, labour, rows };
}
export function csvReport(projects: Project[], actual: boolean) {
  const table: (string | number | null)[][] = [
    [
      "Project",
      "Basis",
      "Department",
      "Active hours",
      "Rate GBP/h",
      "Labour GBP",
      "Comparable hours",
      "Hours below baseline",
      "Revenue or fee GBP",
      "Other costs GBP",
      "Delivery cost GBP",
      "Profit GBP",
      "Margin %",
      "Delivery reduction GBP",
    ],
  ];
  const basis = actual ? "Reconciled" : "Forecast";
  for (const project of projects) {
    const report = reportRows(project, actual);
    if (!report) continue;
    const { value, revenue, extras, rows } = report;
    for (const r of rows)
      table.push([
        project.name,
        basis,
        r.name,
        r.hours,
        r.rate,
        r.amount,
        r.base,
        r.difference,
        null,
        null,
        null,
        null,
        null,
        null,
      ]);
    table.push([
      project.name,
      basis,
      "Project total",
      null,
      null,
      null,
      null,
      null,
      revenue,
      extras,
      value.cost,
      value.profit,
      value.margin,
      value.delivery_reduction,
    ]);
  }
  const cell = (x: number | string | null) => {
    if (typeof x !== "string") return x ?? "";
    const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(x) ? "'" + x : x;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return table.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

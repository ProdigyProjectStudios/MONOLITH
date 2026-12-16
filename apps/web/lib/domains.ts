import type { EventRow, Rec } from "./types";

type IntervalDomain = { request: string; response: string };
export const commerce = {
  request: "invoice rekeyed",
  response: "refund authorised",
  feed: ["refund", "entry", "review"],
  investigates: (rec: Rec) => rec.id === "refund",
};

export type ObservedInterval = { hours: number; from: EventRow; to: EventRow };

export function observedWaits(
  events: EventRow[],
  scopedCases: string[],
  domain: IntervalDomain = commerce,
) {
  const scope = new Set(scopedCases);
  const groups = new Map<string, EventRow[]>();
  for (const event of events) {
    if (!scope.has(event.case)) continue;
    if (!groups.has(event.case)) groups.set(event.case, []);
    groups.get(event.case)!.push(event);
  }
  const waits: ObservedInterval[] = [];
  for (const group of groups.values()) {
    group.sort(
      (a, b) =>
        a.timestamp.localeCompare(b.timestamp) || a.id.localeCompare(b.id),
    );
    group.forEach((row, i) => {
      if (
        i &&
        group[i - 1].activity.toLowerCase() === domain.request &&
        row.activity.toLowerCase() === domain.response
      ) {
        const from = group[i - 1];
        const hours =
          (Date.parse(row.timestamp) - Date.parse(from.timestamp)) / 3_600_000;
        if (Number.isFinite(hours) && hours >= 0)
          waits.push({ hours, from, to: row });
      }
    });
  }
  return waits.sort((a, b) => a.hours - b.hours);
}

export function describeSignal(rec: Rec) {
  switch (rec.id) {
    case "refund":
      return {
        label: "Bottleneck",
        title: "Refund approval delays",
        measure: rec.hours + "h median approval interval",
        tone: "copper",
      };
    case "entry":
      return {
        label: "Repeated work",
        title: "Duplicate data entry",
        measure: rec.cases + " cases with manual re-entry",
        tone: "ice",
      };
    case "review":
      return {
        label: "Human boundary",
        title: "Dispute review boundary",
        measure: rec.cases + " cases with human review",
        tone: "violet",
      };
    default:
      return {
        label: rec.kind === "Human-led" ? "Human boundary" : "Opportunity",
        title: rec.title,
        measure: rec.cases + " matched cases",
        tone: "mint",
      };
  }
}

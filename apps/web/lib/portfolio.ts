import type { EventRow, State } from "./types";
import type { InvestigationRun } from "./investigations";

import { commerce, observedWaits } from "./domains";

const agencyIntake = {
  request: "brand confirmation requested",
  response: "brand confirmed",
};

export type Project = {
  id: string;
  client: string;
  transcript: string;
  brand: Record<string, string>;
  requested: string;
  budget: number;
  // Intake log, UTC. No inference of labour from gaps between records.
  records: EventRow[];
};

function intake(
  id: string,
  client: string,
  transcript: string,
  brand: Record<string, string>,
  requested: string,
  budget: number,
  response: string,
): Project {
  const records = [
    ["Gmail", "Discovery transcript received", "2026-09-01T09:00"],
    ["Drive", "Brand assets filed", "2026-09-01T12:00"],
    ["Asana", "Owner assigned", "2026-09-01T13:00"],
    ["Gmail", "Brand confirmation requested", "2026-09-01T14:00"],
    ["Gmail", "Brand confirmed", response],
    ["Asana", "Launch intake ready", "2026-09-04T16:00"],
  ].map(([system, activity, time], i) => ({
    id: id + "-" + (i + 1),
    source: id + "-log",
    row: i + 1,
    case: client,
    system,
    activity,
    timestamp: time + ":00Z",
    synthetic: true,
  }));
  return { id, client, transcript, brand, requested, budget, records };
}

export const projects = [
  intake(
    "alder",
    "Alder & Vale Law",
    `Partner: We need a seven-page site for our employment and family practice.
Audience: Families and small employers in York
Promise: Plain-English advice before a difficult decision
Pages: Home | Our firm | Family law | Employment law | Fees | Insights | Contact
Action: Request a confidential consultation
Owner: Maya Reed
Approver: Ellis Vale
Constraint: No outcome guarantees. Keep case details out of the contact form.`,
    {
      "identity.svg":
        "Navy wordmark with copper rule. Keep one cap height clear.",
      "voice.txt": "Calm, precise, inclusive. Explain legal terms.",
      "portraits.zip": "Approved partner portraits for Our firm only.",
    },
    "2026-09-22",
    6400,
    "2026-09-03T14:00",
  ),
  intake(
    "fern",
    "Fern House",
    `Director: Launch our seasonal booking site.
Audience: Walkers visiting the Lakes
Promise: A quiet base within walking distance of the trails
Pages: Home | Rooms | Trails | Booking
Action: Check room availability
Owner: Theo Park
Approver: Bo Lane
Constraint: Show access information before booking.`,
    {
      "fern.svg": "Moss, warm white and a serif headline.",
      "voice.txt": "Concise, welcoming.",
    },
    "2026-10-09",
    7200,
    "2026-09-02T10:00",
  ),
  intake(
    "loom",
    "Loom Works",
    `Founder: We need a wholesale catalogue.
Audience: Independent interiors buyers
Promise: Traceable linen from regional mills
Pages: Home | Collection | Mills | Trade | Contact
Action: Request a swatch pack
Owner: Inez Cole
Approver: Clare West
Constraint: Keep trade prices private.`,
    {
      "loom.svg": "Indigo and flax on uncoated stock.",
      "voice.txt": "Material-led, candid.",
    },
    "2026-09-29",
    6300,
    "2026-09-02T16:00",
  ),
];

export function discover(p: Project) {
  function field(key: string) {
    return (
      p.transcript
        .split("\n")
        .find((line) => line.startsWith(key + ":"))
        ?.slice(key.length + 1)
        .trim() || ""
    );
  }
  const pages = field("Pages")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
  const owner = field("Owner"),
    approver = field("Approver");
  const brand = Object.entries(p.brand)
    .map(([name, value]) => name + " · " + value)
    .join("\n");
  const wait =
    observedWaits(p.records, [p.client], agencyIntake)[0]?.hours ?? null;
  return {
    owner,
    approver,
    pages,
    brand,
    wait,
    audience: field("Audience"),
    promise: field("Promise"),
    action: field("Action"),
    constraint: field("Constraint"),
  };
}

export function evidenceState(p: Project): State {
  const events = p.records;
  const systems = [...new Set(events.map((e) => e.system))].map((name) => ({
    name,
    count: events.filter((e) => e.system === name).length,
  }));
  const links = events
    .slice(1)
    .flatMap((e, i) =>
      e.system === events[i].system
        ? []
        : [{ source: events[i].system, target: e.system, count: 1 }],
    );
  return {
    tenant: p.id,
    ai: false,
    hubspot: false,
    audit: [],
    data: {
      events,
      docs: [],
      sources: [
        {
          id: p.id + "-log",
          name: p.id + "-intake.csv",
          kind: "csv",
          synthetic: true,
        },
      ],
    },
    report: {
      days: 4,
      asof: events.at(-1)!.timestamp,
      engine: "Intake",
      mining: "Directly-follows",
      events: events.length,
      cases: 1,
      variants: 1,
      cycle:
        (Date.parse(events.at(-1)!.timestamp) -
          Date.parse(events[0].timestamp)) /
        3600000,
      auto: 0,
      series: [],
      systems,
      links,
      paths: [{ steps: events.map((e) => e.activity), count: 1 }],
      bottlenecks: [],
      recommendations: [],
      case_ids: [p.client],
      blueprints: {},
      traces: [],
    },
  };
}

export function workspaceSignals(s: State, runs: InvestigationRun[]) {
  const { report: r } = s,
    cases = new Set(r.case_ids);
  const last = new Map<string, number>();
  for (const row of s.data.events) {
    if (!cases.has(row.case)) continue;
    const time = Date.parse(row.timestamp);
    if (Number.isFinite(time))
      last.set(row.case, Math.max(time, last.get(row.case) ?? -Infinity));
  }
  const trend = Array<number>(12).fill(0);
  for (const t of last.values()) {
    const age = (Date.parse(r.asof) - t) / 86400000;
    if (age >= 0 && age <= r.days)
      trend[Math.max(0, 11 - Math.floor((age * 12) / r.days))]++;
  }
  const actions = [...r.recommendations].sort((a, b) => b.score - a.score);
  const finished = runs.filter(
    (run) => run.status === "completed" || run.status === "failed",
  );
  return {
    trend,
    actions,
    completed: finished.filter((run) => run.status === "completed").length,
    finished: finished.length,
    verified: finished.filter((run) => run.result?.verified).length,
    scenario: actions.some(commerce.investigates),
  };
}

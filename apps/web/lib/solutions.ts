import type { EventRow } from "./types";
export const samples = {
  workspace: "Current workspace",
  logistics: "Freight & customs",
  finance: "Accounts payable",
  production: "Manufacturing",
  services: "Field services",
};
export const stages = [
  "Pulse",
  "Opportunities",
  "Evidence",
  "Economics",
  "Solution",
  "Decisions",
] as const;
export type Stage = (typeof stages)[number];
export type Ref = EventRow & { file: string };
export type Plan = {
  title: string;
  component: string;
  action: string;
  risk: string;
  contract: string;
};
type DecisionBasis = {
  version: number;
  priority: string;
  baseline: string;
  counterexample: { start: string; end: string; hours: number };
  measurement: string;
  tests: string[];
  gate: string;
};
export type Signal = {
  basis?: DecisionBasis;
  id: string;
  start: string;
  end: string;
  systems: string[];
  departments: string[];
  elapsed: number;
  cases: number;
  count: number;
  median: number;
  p90: number;
  priorCount: number;
  priorMedian: number | null;
  ties: number;
  repeats: number;
  complexity: number;
  tags: string[];
  support: string;
  proof: { start: Ref; end: Ref; hours: number; repeat: boolean }[];
  options: Plan[];
};
export type Discovery = {
  days: number;
  sample: keyof typeof samples;
  fingerprint: string;
  asof: string | null;
  cases: number;
  events: number;
  systems: number;
  sources: number;
  priorCases: number;
  singletons: number;
  catalog: Summary[];
  total: number;
  variants: number;
  units: Record<string, number>;
  paths: { steps: string[]; count: number }[];
  signals: Signal[];
  synthetic: boolean;
  mixed: boolean;
};
export const fields = {
  volume: ["Annual occurrences", 100000000],
  minutes: ["Active min removed / occurrence", 1440],
  coverage: ["Eligible work (%)", 100],
  adoption: ["Adoption (%)", 100],
  rate: ["Loaded hourly cost (£)", 1e9],
  cash: ["Cashable share (%)", 100],
  errors: ["Errors prevented (%)", 100],
  loss: ["Non-labour cost per error (£)", 1e9],
  build: ["One-off implementation (£)", 1e9],
  operations: ["Annual operation (£)", 1e9],
  maintenance: ["Annual maintenance (£)", 1e9],
  model: ["Annual model use (£)", 1e9],
} as const;
export type Inputs = Record<keyof typeof fields, number>;
export const keys = Object.keys(fields) as (keyof Inputs)[];
export function scenario(
  count: number,
  days: number,
  fictional: boolean,
): Inputs {
  const volume = Math.max(1, Math.round((count * 365) / days));
  return fictional
    ? {
        volume,
        minutes: 12,
        coverage: 85,
        adoption: 80,
        rate: 48,
        cash: 50,
        errors: 3,
        loss: 45,
        build: 6500,
        operations: 900,
        maintenance: 600,
        model: 0,
      }
    : {
        volume,
        minutes: 0,
        coverage: 0,
        adoption: 0,
        rate: 0,
        cash: 0,
        errors: 0,
        loss: 0,
        build: 0,
        operations: 0,
        maintenance: 0,
        model: 0,
      };
}
export function forecast(a: Inputs) {
  const effective = (a.volume * a.coverage * a.adoption) / 10000,
    hours = (effective * a.minutes) / 60,
    capacity = hours * a.rate,
    avoided = ((effective * a.errors) / 100) * a.loss,
    cash = (capacity * a.cash) / 100 + avoided,
    annual = a.operations + a.maintenance + a.model,
    net = cash - annual;
  return {
    hours,
    capacity,
    avoided,
    cash,
    annual,
    net,
    payback: net > 0 ? (12 * a.build) / net : null,
    years: Array.from({ length: 6 }, (_, i) => net * i - a.build),
  };
}
export function sensitivity(a: Inputs, delta: number) {
  return forecast({
    ...a,
    adoption: Math.max(0, Math.min(100, a.adoption + delta)),
  });
}
export function recommendation(s: Summary) {
  if (s.cases < 5)
    return {
      index: 0,
      why: "Only a few cases support this link. Verify the sequence with its owner before investing.",
    };
  if (s.tags.includes("Review"))
    return {
      index: 1,
      why: "The receiving activity suggests a review. Check completeness in advance and keep the decision with a person.",
    };
  if (s.repeats)
    return {
      index: 0,
      why: "Cases revisit this activity. Separate necessary checks from avoidable rework before writing software.",
    };
  if (s.tags.includes("System change"))
    return {
      index: 2,
      why: "The case crosses systems. Verify whether staff re-enter fields and whether stable identifiers exist.",
    };
  return {
    index: 0,
    why: "The sequence alone cannot establish manual work. Observe a shift and check who owns the next step.",
  };
}
export type Entry = {
  revision: number;
  version: number;
  at: string;
  actor: string;
  note: string;
  kind:
    | "proposed"
    | "approved"
    | "rejected"
    | "pilot"
    | "measured"
    | "reconciled";
  hours?: number;
  expected?: number;
  start?: string;
  end?: string;
  volume?: number;
  net?: number;
  baseline?: number;
  actual?: number;
  implementation?: number;
  reference?: string;
  before?: number;
  after?: number;
};
export type Proposal = Entry & {
  signal: Signal;
  basis?: DecisionBasis;
  downside?: ReturnType<typeof forecast>;
  owner: string;
  inputs: Inputs;
  forecast: ReturnType<typeof forecast>;
  option: number;
  plan: Plan;
  comparisons?: {
    option: number;
    title: string;
    inputs: Inputs;
    forecast: ReturnType<typeof forecast>;
  }[];
  controls: string[];
  acceptance?: { phase: string; owner: string; check: string }[];
  days: number;
  asof: string;
  fingerprint: string;
  synthetic: boolean;
  mixed: boolean;
};
export const fmt = (n: number, digits = 0) =>
  n.toLocaleString("en-GB", { maximumFractionDigits: digits });
export const money = (n: number) => (n < 0 ? "−" : "") + "£" + fmt(Math.abs(n));
export const duration = (n: number) =>
  n < 1 ? fmt(n * 60, 1) + "m" : fmt(n, 1) + "h";

export type Summary = Omit<Signal, "proof" | "options">;
export function links(r: Discovery): Summary[] {
  return [...r.signals.slice(0, 100), ...(r.catalog || [])];
}
export function changeLabel(s: Summary) {
  if (
    s.priorMedian === null ||
    s.priorMedian === 0 ||
    s.priorCount < 5 ||
    s.count < 5
  )
    return "No reliable comparison";
  const change = (s.median / s.priorMedian - 1) * 100;
  return (change > 0 ? "+" : "") + fmt(change, 1) + "% vs prior";
}

// Adoption is controlled in whole percentage points. Check the same cash
// function the proposal uses, including build, recurring and non-labour costs.
export function breakEvenAdoption(inputs: Inputs) {
  const covers = (adoption: number) =>
    forecast({ ...inputs, adoption }).years[5] >= 0;
  if (!covers(100)) return null;
  let lo = 0,
    hi = 100;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (covers(mid)) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

import * as api from "./client";

type Source = {
  version: number;
  at: string;
  text: string;
  files: {
    id: string;
    name: string;
    size: number;
    sha256: string;
    characters: number;
  }[];
};
export type Guidance = {
  feedback_version?: number;
  id: number;
  kind: string;
  step: string;
  text: string;
  actor: string;
  reviewer?: string;
  status: string;
  rule: string;
  value: string;
  targets: string[];
};
export type CreativeBrief = {
  tone: "Direct" | "Reassuring" | "Editorial" | "Playful";
  latitude: "Conservative" | "Balanced" | "Exploratory";
  include: string;
  exclude: string;
  max_words: number;
};
type Draft = {
  creative_brief?: CreativeBrief;
  guidance?: number[];
  review_standards?: { id: number; label: string }[];
  checks?: string[];
  quality?: { label: string; passed: boolean; rule: number | "brief" | null }[];
  version: number;
  at: string;
  text: string;
  actor: string;
  provider: string;
  qa?: { failures: string[]; checks: string[] } | null;
  sha256?: string;
  decision?: string;
  note?: string;
  reviewer?: string;
  inputs: Record<string, number>;
  sources: Record<string, number>;
};
export type Territory = {
  style: string;
  typography: string;
  photo: string;
  ink: string;
  paper: string;
  accent: string;
  voice: string;
  positioning: string;
  headline: string;
};
export type Alternative = {
  id: string;
  actor: string;
  version: number;
  page: number;
  at: string;
  origin: string;
  value: string | Territory;
};
type Node = {
  alternatives?: Alternative[];
  assignee?: string;
  state: string;
  versions: Draft[];
  attempts: number;
  error?: string;
  ready: boolean;
  expired: boolean;
};
export type Totals = {
  cost: number;
  profit: number | null;
  delivery_reduction: number | null;
  labour_reduction: number | null;
  margin: number | null;
};
export type Commercial = {
  forecast: Totals;
  actual: Totals | null;
  rows: {
    department: string;
    projected: number;
    logged: number;
    rate: number;
    forecast_saved: number | null;
    actual_saved: number | null;
  }[];
  waits: { step: string; version: number; hours: number; result: string }[];
};
export type Project = {
  knowledge?: Guidance[];
  id: string;
  name: string;
  revision: number;
  owner: string;
  deadline: string;
  pages: string[];
  after: string;
  history: {
    event: string;
    detail: string;
    actor: string;
    at: string;
    revision: number;
  }[];
  sources: Record<string, Source[]>;
  nodes: Record<string, Node>;
  budget: {
    rates: Record<string, number>;
    estimates: Record<string, number>;
    reference: string;
    fee: number | null;
    extras: number;
    baseline_cost?: number | null;
    baseline: Record<string, number>;
  };
  time: {
    actor: string;
    department: string;
    hours: number;
    evidence: string;
    at: string;
  }[];
  closed?: { actor: string; evidence: string; revenue: number; extras: number };
  commercial: Commercial;
  proposals?: Record<
    string,
    {
      title: string;
      author: string;
      reviewer?: string;
      step: string;
      version: number;
      service: string;
      target: string;
      body: string;
      state: string;
      receipt?: string;
    }
  >;
};
export type Team = {
  tenant: string;
  writers: string[];
  identity: { role: string; actor: string; permissions: string[] };
  projects: Project[];
  ai: boolean;
  steps: Record<string, [string, string, number, string[]]>;
  capacity: {
    people: Record<string, number>;
    review_days: number;
    revision: number;
  };
  schedule: {
    origin: string;
    members: string[];
    loads: Record<string, number>;
    plans: Record<
      string,
      {
        hours: number;
        delivered: boolean;
        eta: string;
        late: number;
        tasks: {
          step: string;
          department: string;
          owner: string;
          hours: number;
          slots: [number, number][];
          capacity_wait: number;
          start: string;
          finish: string;
        }[];
      }
    >;
  };
};
export type Connections = Record<
  string,
  {
    configured: boolean;
    connected: boolean;
    at: string;
    error?: string;
    scopes: string;
    sync?: { at: string; items: Record<string, string> };
  }
>;
export type Desk = {
  team: Team;
  p: Project;
  canWrite: boolean;
  canReview: boolean;
  busy: boolean;
  send: (
    path: string,
    data: Record<string, unknown> | FormData,
  ) => Promise<boolean>;
  download: (path: string, name: string) => Promise<void>;
};
export const currency = (n: number | null) =>
  n == null
    ? "—"
    : n.toLocaleString("en-GB", {
        style: "currency",
        currency: "GBP",
        maximumFractionDigits: 2,
      });
export const when = (date: string) =>
  new Date(date).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
export const readTeam = (): Promise<Team> => api.request("team");
export async function postTeam(
  path: string,
  data: Record<string, unknown> | FormData,
) {
  return data instanceof FormData
    ? api.request("team/" + path, { method: "POST", body: data })
    : api.post("team/" + path, data);
}

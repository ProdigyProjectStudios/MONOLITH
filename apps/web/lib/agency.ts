import { discover, type Project } from "./portfolio";

export const defaults = {
  rate: 75,
  staff: 3,
  parallel: 3,
  window: 8,
  failure: 0,
};
export type Settings = typeof defaults;
export const controls: [keyof Settings, string, number, number][] = [
  ["rate", "Labour £/h", 0, 500],
  ["staff", "Available staff", 1, 6],
  ["parallel", "Concurrent tasks", 1, 6],
  ["window", "Review window (work h)", 0, 40],
  ["failure", "Failed builds", 0, 4],
];
export const ids = [
  "scope",
  "cost",
  "position",
  "map",
  "technical",
  "creative",
  "seo",
  "copy",
  "tasks",
  "build",
  "qa",
  "schedule",
  "mail",
  "review",
  "launch",
] as const;
export type Id = (typeof ids)[number];
type Step = {
  title: string;
  owner: string;
  deps: Id[];
  hours: number;
  gate?: string;
};
export const suggestible: Id[] = ["position", "creative", "seo", "copy"];
type Suggestion = { model: string; calls: number; text: string };
export type Version = {
  version: number;
  body: string;
  status: "draft" | "approved" | "rejected" | "failed" | "stale";
  inputs: Partial<Record<Id, number>>;
  attempt: number;
  reason?: string;
  digest?: string;
  checks?: string[];
  suggestion?: Omit<Suggestion, "text">;
  suggestionFailed?: boolean;
};
type Entry = {
  time: string;
  event: string;
  id?: Id;
  record?: Version;
  batch?: number;
  receipt?: Receipt;
  settings?: Settings;
};
type Receipt = { key: string; externalActionPerformed: false } & (
  | { adapter: "Drive"; file: string; content: string }
  | { adapter: "Asana"; tasks: { owner: string; description: string }[] }
  | { adapter: "Gmail"; draftFor: string; content: string }
);
export type Run = {
  project: Project;
  settings: Settings;
  versions: Partial<Record<Id, Version>>;
  log: Entry[];
  revisions: number;
  rework: number;
  batch: number;
  started: boolean;
  failNext?: Id;
};
export function storageKey(tenant: string, actor: string, project: string) {
  return "monolith:agency:1:" + JSON.stringify([tenant, actor, project]);
}
export function fresh(p: Project): Run {
  return {
    project: p,
    settings: { ...defaults },
    versions: {},
    log: [],
    revisions: 0,
    rework: 0,
    batch: 0,
    started: false,
  };
}

export function graph(p: Project): Record<Id, Step> {
  const { pages, owner, approver } = discover(p);
  const n = pages.length;
  return {
    scope: { title: "Project brief", owner, deps: [], hours: 4, gate: "scope" },
    cost: {
      title: "Cost & changes",
      owner,
      deps: ["scope"],
      hours: 2,
      gate: "cost",
    },
    position: {
      title: "Positioning",
      owner: "Aya · Strategy",
      deps: ["scope"],
      hours: 5,
    },
    map: { title: "Sitemap", owner: "Jules · UX", deps: ["scope"], hours: 3 },
    technical: {
      title: "Development brief",
      owner: "Kai · Engineering",
      deps: ["map"],
      hours: 5,
    },
    creative: {
      title: "Creative brief",
      owner: "Jules · UX",
      deps: ["position"],
      hours: 8,
    },
    seo: {
      title: "SEO plan",
      owner: "Sol · Search",
      deps: ["position", "map"],
      hours: n,
    },
    copy: {
      title: "Page copy",
      owner: "Bea · Editorial",
      deps: ["seo"],
      hours: n * 2,
    },
    tasks: {
      title: "Owned tasks",
      owner,
      deps: ["technical", "creative", "copy", "cost"],
      hours: 3,
    },
    build: {
      title: "Build handoff",
      owner: "Kai · Engineering",
      deps: ["tasks"],
      hours: n * 3,
    },
    qa: { title: "QA review", owner: "Rae · QA", deps: ["build"], hours: n },
    schedule: { title: "Delivery schedule", owner, deps: ["tasks"], hours: 2 },
    mail: {
      title: "Client email",
      owner,
      deps: ["schedule", "qa"],
      hours: 1,
      gate: "communication",
    },
    review: {
      title: "Client review",
      owner: approver,
      deps: ["mail"],
      hours: 2,
      gate: "client review",
    },
    launch: {
      title: "Launch checklist",
      owner,
      deps: ["review"],
      hours: 3,
      gate: "launch",
    },
  };
}

const day = 86400000;
export const kickoff = "2026-09-07";
export function workDate(hours: number) {
  const offset = Math.max(0, Math.ceil(hours / 8) - 1);
  return new Date(
    Date.parse(kickoff) + (offset + 2 * Math.floor(offset / 5)) * day,
  )
    .toISOString()
    .slice(0, 10);
}
// A predecessor can be a dependency, the last user of a resource or the
// previous assignment for the same owner. Waiting releases the resource.
type Finish = { end: number; id?: Id };
export function forecast(run: Run, baseline = false) {
  const { project: p, settings: s } = run,
    steps = graph(p);
  const width = baseline ? 1 : Math.min(s.staff, s.parallel);
  const lanes: Finish[] = Array.from({ length: width }, () => ({ end: 0 }));
  const owners = new Map<string, Finish>();
  const rows = [] as {
    id: Id;
    start: number;
    hours: number;
    wait: number;
    end: number;
    prev?: Id;
  }[];
  const byId = new Map<Id, Finish>();
  let active = 0,
    waiting = 0;
  for (const id of ids) {
    const step = steps[id];
    const lane = lanes.sort((a, b) => a.end - b.end)[0];
    const previous = [
      lane,
      owners.get(step.owner) ?? { end: 0 },
      ...step.deps.map((d) => byId.get(d)!),
    ].sort((a, b) => b.end - a.end)[0];
    const start = previous.end;
    const hours =
      step.hours +
      (id === "build" ? s.failure * 4 : 0) +
      (id === "scope" ? run.rework : 0);
    const wait = step.gate ? (baseline ? 16 : s.window) : 0;
    const end = start + hours + wait;
    rows.push({ id, start, hours, wait, end, prev: previous.id });
    active += hours;
    waiting += wait;
    const finish = { id, end: end - wait };
    lanes[0] = finish;
    owners.set(step.owner, finish);
    byId.set(id, { id, end });
  }
  const critical: Id[] = [];
  let next: Id | undefined = "launch";
  while (next) {
    critical.unshift(next);
    next = rows.find((row) => row.id === next)!.prev;
  }
  const elapsed = rows.at(-1)!.end,
    date = workDate(elapsed);
  const late = (Date.parse(date) - Date.parse(p.requested)) / day;
  const cost = active * s.rate;
  const capacity = s.staff * 40;
  const finishTime =
    String(9 + ((elapsed - 1) % 8) + 1).padStart(2, "0") + ":00";
  return {
    date,
    finishTime,
    late,
    active,
    waiting,
    cost,
    elapsed,
    critical,
    rows,
    capacity,
    exposure: Math.max(0, cost - p.budget),
    weekOne: rows.reduce(
      (sum, r) => sum + Math.max(0, Math.min(40 - r.start, r.hours)),
      0,
    ),
  };
}

export const revisionLimit = 2;

export function teamSummary(runs: Run[]) {
  const allocations = new Map<string, number>();
  let exposure = 0,
    late = 0;
  for (const run of runs) {
    const steps = graph(run.project);
    const plan = forecast(run);
    exposure += plan.exposure;
    if (plan.late > 0) late++;
    for (const row of plan.rows) {
      const owner = steps[row.id].owner;
      const hours = Math.max(0, Math.min(40 - row.start, row.hours));
      if (hours > 0)
        allocations.set(owner, (allocations.get(owner) ?? 0) + hours);
    }
  }
  return {
    exposure,
    late,
    owners: [...allocations].sort((a, b) => b[1] - a[1]),
  };
}

async function digest(text: string) {
  if (!globalThis.crypto?.subtle) return undefined;
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

export const launchChecks = [
  "QA evidence reviewed",
  "Client and cost versions confirmed",
  "Backup and rollback plan reviewed",
  "Release owner available",
];
function generate(r: Run, id: Id): string {
  const p = r.project,
    d = discover(p),
    plan = forecast(r),
    steps = graph(p);
  const read = (key: Id) => r.versions[key]!.body;
  const perPage = (fn: (page: string, index: number) => string) =>
    d.pages.map(fn).join("\n\n");
  const path = (page: string, i: number) =>
    i === 0 ? "/" : "/" + page.toLowerCase().replace(/\s+/g, "-");
  switch (id) {
    case "scope":
      if (
        !d.audience ||
        !d.promise ||
        !d.action ||
        !d.owner ||
        !d.approver ||
        !d.pages.length ||
        !d.brand ||
        !p.requested
      )
        throw Error("Incomplete discovery inputs");
      return `${p.client} · ${d.pages.length} pages for ${d.audience}\n${d.pages.join(" / ")}\nOwner · ${d.owner}   Client · ${d.approver}\nRequested by ${p.requested}. ${d.constraint}\nIncludes ${revisionLimit} revision rounds. Further changes require a new cost approval.`;
    case "cost":
      return `Estimate £${plan.cost} · ${plan.active} active hours × £${r.settings.rate}. Budget £${p.budget}.\n${r.revisions} revision rounds, ${revisionLimit} included. Rework allowance consumed · ${r.rework} h (£${r.rework * r.settings.rate} internal cost).\nExtra client authorisation · £${Math.max(0, r.revisions - revisionLimit) * r.settings.rate * 4} at 4 h per extra round. Waiting is excluded.`;
    case "position":
      return `${d.promise}.\nFor ${d.audience}. ${d.action}.\n${p.brand["voice.txt"]}`;
    case "map":
      return perPage((page, i) => `${page} · ${path(page, i)} → ${d.action}`);
    case "technical":
      return `Build responsive templates for these routes. Use semantic navigation, keyboard focus, metadata and a staging-only form. ${d.constraint}\n${read("map")}`;
    case "creative":
      return (
        read("position") +
        "\n\n" +
        d.brand +
        "\nLead with the promise, then a short proof point and a single action. Check contrast and mobile crops."
      );
    case "seo":
      return perPage(
        (page, i) =>
          `${path(page, i)} · ${page} | ${p.client}\n${page} for ${d.audience}. ${read("position").replaceAll("\n", " ").slice(0, 115)}`,
      );
    case "copy": {
      const paragraphs: Record<string, string> = {
        Home: "Start with a short conversation about your priorities. We’ll outline the next steps before you commit.",
        "Our firm":
          "Meet the York team who will listen to your concerns and explain your options without legal jargon.",
        "Family law":
          "Separation raises questions about children, money and home. We can help you prepare for a first discussion and identify what needs attention now.",
        "Employment law":
          "From a new contract to a workplace dispute, talk through the terms, important dates and choices with a solicitor.",
        Fees: "Ask for a written estimate covering our time, likely additional charges and when we will update you.",
        Insights:
          "Read our guide to preparing for your first appointment. Bring a timeline and a list of the questions that matter most.",
        Contact:
          "Leave your name and preferred callback time. Please keep confidential details for your conversation with a solicitor.",
      };
      return perPage(
        (page) =>
          `${page}\n${read("position").split("\n")[0]}\n${paragraphs[page] ?? "Explore " + page.toLowerCase() + " with " + p.client + ". Our team will help you find the right option."}\n${d.action} →`,
      );
    }
    case "tasks":
      return plan.rows
        .map(
          (row) =>
            `${steps[row.id].owner} · ${steps[row.id].title} · ${row.hours} h · after ${steps[row.id].deps.join(", ") || "intake"}`,
        )
        .join("\n");
    case "build":
      return `Staging handoff for ${p.client}. Assemble ${d.pages.length} routes using approved creative, copy and technical versions. No site has been published.\n${read("tasks")}`;
    case "qa": {
      const missing = d.pages.filter(
        (page) =>
          !(["copy", "seo", "map"] as Id[]).every((k) =>
            read(k).includes(page),
          ),
      );
      if (missing.length)
        throw Error(
          "Missing page coverage · " +
            missing.join(", ") +
            ". Correct the upstream versions.",
        );
      return `${d.pages.length} page names found in sitemap, SEO and copy.\nManual checks before release · keyboard navigation, phone layout, form privacy, broken links, title tags and client claims.\n${d.constraint}`;
    }
    case "schedule":
      return plan.rows
        .map(
          (row) =>
            `${workDate(row.end)} · ${steps[row.id].title} · ${steps[row.id].owner} · ${row.wait} h review`,
        )
        .join("\n");
    case "mail":
      return `Subject · ${p.client} website review\n\nHello ${d.approver},\nPlease review the ${d.pages.length} page drafts, confirm factual accuracy and return one consolidated list of changes. We project ${plan.date} with ${r.settings.window} working hours per approval. Please confirm the revised date if it differs from ${p.requested}.\n\n${d.owner}`;
    case "review":
      return `Simulated review by ${d.approver}. Confirm pages, costs, privacy wording and date ${plan.date}. Reject with feedback for a revision.\n${read("mail")}`;
    case "launch":
      return `${p.client} · ${plan.date} · ${d.owner}\n${launchChecks.join("\n")}\nSandbox only. No DNS, deployment or notifications.`;
  }
}

export type Command =
  | { type: "start"; failNext?: Id }
  | { type: "settings"; settings: Settings }
  | {
      type: "approve" | "retry" | "reject" | "edit" | "suggest";
      id: Id;
      version: number;
      text?: string;
      checks?: boolean[];
    };

function record(run: Run, event: string, id?: Id, receipt?: Receipt) {
  run.log.push({
    time: new Date().toISOString(),
    event,
    id,
    batch: run.batch,
    record: id ? structuredClone(run.versions[id]) : undefined,
    receipt,
    settings: !id ? { ...run.settings } : undefined,
  });
}

// A local adapter materialises a versioned file, task list or outbox draft
// in the same commit as the decision. There is no network transport.
function sandbox(r: Run, id: Id, version: Version): Receipt {
  const base = {
    key: [r.project.id, id, version.version].join("/"),
    externalActionPerformed: false as const,
  };
  const content = version.body;
  if (id === "mail")
    return {
      ...base,
      adapter: "Gmail",
      draftFor: discover(r.project).approver,
      content,
    };
  if (id === "tasks") {
    const tasks = content
      .split("\n")
      .filter((line) => line.trim())
      .map((line) => {
        const columns = line.split(" · ");
        const end = columns.findIndex((value) => /^\d+ h$/.test(value));
        const split = end >= 2 ? end - 1 : 1;
        const owner = columns.slice(0, split).join(" · ").trim(),
          description = columns.slice(split).join(" · ").trim();
        if (!owner || !description)
          throw Error(
            "Each task needs an owner and description separated by ·",
          );
        return { owner, description };
      });
    return { ...base, adapter: "Asana", tasks };
  }
  return {
    ...base,
    adapter: "Drive",
    file: graph(r.project)[id].title + ".txt",
    content,
  };
}
function invalidate(r: Run, roots: Id[]) {
  const changed = new Set(roots),
    steps = graph(r.project);
  for (const id of ids) {
    if (!changed.has(id) && !steps[id].deps.some((key) => changed.has(key)))
      continue;
    changed.add(id);
    const v = r.versions[id];
    if (!v || v.status === "stale") continue;
    v.status = "stale";
    record(r, "Invalidated", id);
  }
}
function revise(r: Run, id: Id) {
  if (id === "cost") return;
  r.revisions++;
  r.rework += 4;
  // Cost and its consumers depend on the change ledger in addition to scope.
  invalidate(r, ["cost"]);
}

export async function execute(
  previous: Run,
  cmd: Command,
  suggest?: (id: Id) => Promise<Suggestion>,
): Promise<Run> {
  const r = structuredClone(previous),
    steps = graph(r.project);
  if (cmd.type === "settings") {
    for (const [key, , min, max] of controls) {
      const n = cmd.settings[key];
      if (!Number.isInteger(n) || n < min || n > max)
        throw Error("Invalid assumption · " + key);
    }
    const changed = controls
      .filter(([key]) => cmd.settings[key] !== r.settings[key])
      .map(([key]) => key);
    if (!changed.length) return previous;
    r.settings = { ...cmd.settings };
    if (changed.includes("rate") || changed.includes("failure"))
      invalidate(r, ["cost"]);
    else invalidate(r, ["schedule"]);
    record(r, "Forecast updated");
  } else if (cmd.type === "start") {
    if (r.started) return previous;
    r.started = true;
    r.failNext = cmd.failNext;
    record(r, "Deterministic run started");
  } else {
    const { id, version } = cmd,
      v = r.versions[id];
    if (
      !v ||
      v.version !== version ||
      v.status === "stale" ||
      !steps[id].deps.every((dep) => {
        const parent = r.versions[dep];
        return (
          parent?.status === "approved" && parent.version === v.inputs[dep]
        );
      })
    )
      throw Error("This version is no longer current.");
    const text = cmd.text?.trim();
    if (cmd.type === "suggest") {
      if (!suggest || v.status !== "draft" || !suggestible.includes(id))
        throw Error("Model suggestion unavailable.");
      try {
        const { model, calls, text: alternative } = await suggest(id);
        if (!alternative?.trim() || !model || !Number.isInteger(calls))
          throw Error("Invalid draft");
        r.versions[id] = {
          ...v,
          version: version + 1,
          body: alternative,
          digest: await digest(alternative),
          suggestion: { model, calls },
          suggestionFailed: false,
        };
        record(r, "Local model draft", id);
      } catch {
        v.suggestionFailed = true;
        record(r, "Local suggestion failed", id);
      }
    } else if (cmd.type === "approve") {
      if (v.status === "approved") return previous;
      if (v.status !== "draft") throw Error("Review a current draft first.");
      if (
        id === "launch" &&
        !launchChecks.every((_, i) => cmd.checks?.[i] === true)
      )
        throw Error("Complete the launch checks.");
      if (id === "launch") v.checks = [...launchChecks];
      v.status = "approved";
      record(r, "Human approval", id, sandbox(r, id, v));
    } else if (cmd.type === "retry") {
      if (v.status !== "failed" || v.attempt >= 3)
        throw Error("Retry unavailable. Correct the upstream version.");
      v.status = "stale";
      record(r, "Retry requested", id);
    } else if (cmd.type === "reject") {
      if (!text || v.status !== "draft")
        throw Error("Add feedback to reject a draft.");
      v.status = "rejected";
      v.reason = text;
      record(r, "Rejected", id);
    } else {
      if (!text || text === v.body.trim() || v.status === "failed")
        throw Error("Change the draft before saving.");
      const revision = v.status === "approved" || v.status === "rejected";
      invalidate(r, [id]);
      if (revision) revise(r, id);
      // A late-stage change may require re-approval of cost before this
      // revision can be generated with fresh dependencies. Retain the edit.
      r.versions[id] = {
        ...v,
        version: v.version + 1,
        body: text,
        digest: await digest(text),
        status: "draft",
        reason: undefined,
        checks: undefined,
      };
      if (
        !steps[id].deps.every((dep) => r.versions[dep]?.status === "approved")
      ) {
        r.versions[id]!.status = "stale";
      }
      record(r, "Edited", id);
    }
  }
  if (!r.started) return r;
  const ready = ids.filter((id) => {
    const v = r.versions[id];
    return (
      (!v || v.status === "stale") &&
      steps[id].deps.every((dep) => r.versions[dep]?.status === "approved")
    );
  });
  const limit = Math.min(r.settings.parallel, r.settings.staff);
  while (ready.length) {
    const batch = ready.splice(0, limit);
    r.batch++;
    const results = await Promise.allSettled(
      batch.map(async (id) => {
        if (id === r.failNext) throw Error("Simulated sandbox timeout");
        const edited = r.log.findLast((entry) => entry.id === id);
        const pending =
          edited?.event === "Edited" && edited.record?.status === "stale";
        const generated = generate(r, id);
        const body = pending ? edited.record!.body : generated;
        return { body, digest: await digest(body) };
      }),
    );
    results.forEach((result, index) => {
      const id = batch[index],
        old = r.versions[id];
      const inputs = Object.fromEntries(
        steps[id].deps.map((dep) => [dep, r.versions[dep]!.version]),
      );
      const retry =
        r.log.findLast((e) => e.id === id)?.event === "Retry requested";
      const common = {
        version: (old?.version ?? 0) + 1,
        inputs,
        attempt: retry ? old!.attempt + 1 : 1,
      };
      if (id === r.failNext) delete r.failNext;
      if (result.status === "fulfilled") {
        r.versions[id] = { ...common, ...result.value, status: "draft" };
        record(r, "Generated", id);
      } else {
        r.versions[id] = {
          ...common,
          status: "failed",
          body: "",
          reason: String(result.reason),
        };
        record(r, "Failed", id);
      }
    });
  }
  return r;
}

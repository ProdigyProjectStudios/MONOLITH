import type { Team, Project } from "./team";

export const views = [
  "Portfolio",
  "My Work",
  "Schedule",
  "Execution",
  "Commercial value",
  "Evidence",
  "History",
  "Intake",
  "Connections",
] as const;
export type View = (typeof views)[number];
export type Target = {
  view: View;
  project?: string;
  step?: string;
  specialty?: string;
  queue?: string;
  workScope?: "project";
};
export type Visit = (target: Target) => void;
export type QueueOrigin = {
  project: string;
  queue: string;
  specialty?: string;
  workScope?: "project";
  focus: { project: string; step: string };
};
export function readTarget(): Target {
  const q = new URL(location.href).searchParams;
  return {
    view: views.find((v) => v === q.get("view")) ?? "Portfolio",
    project: q.get("project") || undefined,
    step: q.get("step") || undefined,
    specialty: q.get("specialty") || undefined,
    queue: q.get("queue") || undefined,
    workScope:
      q.get("workScope") === "project" && q.get("project")
        ? "project"
        : undefined,
  };
}
export function writeTarget(url: URL, target?: Target) {
  for (const key of [
    "view",
    "project",
    "step",
    "specialty",
    "queue",
    "workScope",
  ] as const) {
    const value = target?.[key];
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
}

// The same brief and standards can ground a later conversation. Never pass
// draft/rejected text or an unrelated project's sources as approved knowledge.
export const practices = [
  {
    name: "Brand strategy & positioning",
    keys: ["scope", "position"],
    method:
      "Turn the discovery evidence into an audience, a need and a promise.",
    standard:
      "Check each claim against the brief. Name exclusions and avoid unsupported promises.",
  },
  {
    name: "Identity & creative direction",
    keys: ["brand", "creative"],
    method:
      "Translate the brand constraints into a visual system and page direction.",
    standard:
      "Check type, colour contrast, asset rights and consistency with the approved message.",
  },
  {
    name: "Copywriting & content",
    keys: ["copy"],
    method:
      "Write one line per page in sitemap order, using the approved positioning and search intent.",
    standard:
      "Check factual claims, voice and a clear next action on every page.",
  },
  {
    name: "SEO",
    keys: ["seo"],
    method: "Map each page to one search intent in sitemap order.",
    standard:
      "Use a distinct title and description per page. Check relevance and avoid duplicate intent.",
  },
  {
    name: "Website development",
    keys: ["map", "build"],
    method:
      "Confirm the page hierarchy, then assemble the approved content and design into a site package.",
    standard:
      "Inspect the preview ZIP for navigation, breakpoints, page completeness and working destinations.",
  },
  {
    name: "Quality assurance",
    keys: ["qa"],
    method:
      "Test the saved build. Trace each finding to its page and correct the upstream material before retesting.",
    standard:
      "Inspect reported failures, keyboard access and form behaviour. Confirm live hosting separately.",
  },
  {
    name: "Project & resource management",
    keys: ["cost", "launch"],
    method:
      "Compare approved scope with the fee, active hours and shared schedule.",
    standard:
      "Confirm budget and change limits. Before release, verify acceptance, rights, hosting and rollback.",
  },
  {
    name: "Client communications",
    keys: ["review"],
    method: "Prepare the client review from the checked site and agreed copy.",
    standard:
      "Confirm recipient, claims, attachments and requested decision. Approval here sends nothing.",
  },
];
export function practice(key: string) {
  return practices.find((x) => x.keys.includes(key));
}
export function specialistContext(team: Team, p: Project, key: string) {
  // Follow the saved input versions, not just the current graph. A designer
  // needs the signed brand system behind positioning as well as positioning.
  const approved = new Map<
    string,
    {
      step: string;
      version: number;
      text: string;
      reviewer?: string;
    }
  >();
  function include(step: string, version?: number) {
    const node = p.nodes[step];
    const v = node?.versions.at(-1);
    if (
      !v ||
      node.state !== "approved" ||
      v.decision !== "approved" ||
      (version !== undefined && version !== v.version) ||
      approved.has(step)
    )
      return;
    approved.set(step, {
      step,
      version: v.version,
      text: v.text,
      reviewer: v.reviewer,
    });
    for (const [k, n] of Object.entries(v.inputs)) include(k, n);
  }
  for (const step of team.steps[key][3]) include(step);
  const materials: Record<string, string[]> = {
    scope: ["brief", "transcript"],
    brand: ["brand"],
    seo: ["seo"],
    position: ["brief", "transcript", "brand"],
    creative: ["brand"],
    copy: ["brief", "seo"],
    map: ["brief"],
    cost: ["brief"],
  };
  const sources = (materials[key] ?? []).map((kind) => ({
    kind,
    source: p.sources[kind]?.at(-1),
  }));
  return {
    tenant: team.tenant,
    project: p.id,
    revision: p.revision,
    step: key,
    version: p.nodes[key].versions.length,
    practice: practice(key),
    approved: [...approved.values()],
    sources,
  };
}

export const statuses = {
  blocked: "Blocked",
  ready: "Ready to begin",
  review: "Awaiting approval",
  approved: "Approved",
  failed: "Run failed",
  rejected: "Changes requested",
  running: "In progress",
  expired: "Retry available",
  qa: "QA failed",
};
type Status = keyof typeof statuses;

function requiredInputs(team: Team, p: Project, key: string) {
  const inputs = team.steps[key][3].map((step) => ({ p, key: step }));
  const predecessor =
    key === "build" && team.projects.find((x) => x.id === p.after);
  if (predecessor) inputs.push({ p: predecessor, key: "launch" });
  return inputs;
}

export function work(team: Team, p: Project, key: string) {
  const node = p.nodes[key];
  const [title] = team.steps[key];
  const blockers = requiredInputs(team, p, key).filter(
    (b) => b.p.nodes[b.key].state !== "approved",
  );
  const state: Status =
    node.state === "pending"
      ? node.ready
        ? "ready"
        : "blocked"
      : node.state === "blocked"
        ? "qa"
        : node.state === "running" && node.expired
          ? "expired"
          : (node.state as Status);
  const task = team.schedule.plans[p.id].tasks.find((t) => t.step === key);
  const target: Target = { view: "Execution", project: p.id, step: key };
  const action =
    state === "review"
      ? team.identity.permissions.includes("decisions:approve")
        ? "Review"
        : "Inspect"
      : state === "ready" && team.identity.permissions.includes("sources:write")
        ? "Start"
        : state === "blocked"
          ? "Unblock"
          : state === "approved"
            ? "View"
            : "Open";
  return {
    key,
    p,
    title,
    state,
    task,
    target,
    action,
    blockers,
    assignee: node.assignee,
    practice: practice(key),
    status: statuses[state],
  };
}
export type Work = ReturnType<typeof work>;
export function items(team: Team, p: Project) {
  return Object.keys(team.steps).map((k) => work(team, p, k));
}
export function nextStep(team: Team, p: Project) {
  const rows = items(team, p);
  const canApprove = team.identity.permissions.includes("decisions:approve");
  const canWrite = team.identity.permissions.includes("sources:write");
  // A read-only reviewer needs the review queue. Writers without approval
  // rights can continue an independent task while a review is outstanding.
  if (!canWrite && canApprove) {
    const review = rows.find((w) => w.state === "review");
    if (review) return review;
  }
  if (canWrite && !canApprove) {
    const actionable = rows.filter((w) =>
      ["ready", "failed", "qa", "expired", "rejected"].includes(w.state),
    );
    const mine = actionable.find((w) => w.assignee === team.identity.actor);
    if (mine || actionable.length) return mine ?? actionable[0];
  }
  return (
    rows.find((w) =>
      ["failed", "qa", "expired", "rejected", "review"].includes(w.state),
    ) ??
    rows.find((w) => w.state === "ready") ??
    rows.find((w) => w.state === "running") ??
    rows.find((w) => w.state === "blocked") ??
    rows.at(-1)!
  );
}
export function affected(team: Team, p: Project, key: string) {
  const downstream = new Set([key]);
  for (const [k, [, , , deps]] of Object.entries(team.steps)) {
    if (deps.some((d) => downstream.has(d))) downstream.add(k);
  }
  return [...downstream]
    .filter((k) => k !== key && p.nodes[k].state !== "pending")
    .map((k) => team.steps[k][0]);
}
export function ranked(team: Team) {
  const plans = team.schedule.plans;
  return [...team.projects].sort(
    (a, b) =>
      Number(plans[a.id].delivered) - Number(plans[b.id].delivered) ||
      plans[b.id].late - plans[a.id].late ||
      a.deadline.localeCompare(b.deadline),
  );
}

// A blocked stage points back to its outstanding inputs. Otherwise show the
// direct consumers, retaining their other prerequisites and project identity.
export function handoffs(team: Team, w: Work) {
  if (w.blockers.length)
    return {
      incoming: true,
      links: w.blockers.map((b) => work(team, b.p, b.key)),
    };
  return { incoming: false, links: recipients(team, w) };
}

function recipients(team: Team, w: Work) {
  const links = items(team, w.p).filter((x) =>
    team.steps[x.key][3].includes(w.key),
  );
  if (w.key === "launch") {
    for (const project of team.projects) {
      if (project.after === w.p.id && project.nodes.build)
        links.push(work(team, project, "build"));
    }
  }
  return links;
}

// A direct consumer may still need other work. Never count it as unblocked
// unless this review is its last outstanding input, including prior launches.
export function handoffFlow(team: Team, w: Work) {
  const inputs = requiredInputs(team, w.p, w.key).map((b) =>
    work(team, b.p, b.key),
  );
  const outputs = recipients(team, w);
  const remaining = (x: Work) =>
    x.blockers.filter((b) => b.p.id !== w.p.id || b.key !== w.key);
  const clears = outputs.filter(
    (x) =>
      w.state === "review" &&
      x.state === "blocked" &&
      x.blockers.length === 1 &&
      remaining(x).length === 0,
  );
  return { inputs, outputs, remaining, clears };
}

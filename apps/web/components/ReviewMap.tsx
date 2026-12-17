"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  LockKeyhole,
  Minus,
  RotateCcw,
} from "lucide-react";
import { handoffFlow, items, type Visit, type Work } from "../lib/teamWork";
import type { Team, Project } from "../lib/team";
import s from "./ReviewMap.module.css";

function status(w: Work) {
  const last = w.p.nodes[w.key].versions.at(-1);
  if (w.state === "approved") return "signed";
  if (
    ["failed", "qa", "expired", "rejected"].includes(w.state) ||
    (w.state === "review" && last?.quality?.some((q) => q.rule && !q.passed))
  )
    return "resolve";
  if (w.state === "review") return "waiting";
  if (w.state === "running" || w.state === "ready") return "active";
  return "future";
}
export function ReviewMap({
  team,
  projects,
  visit,
}: {
  team: Team;
  projects: Project[];
  visit: Visit;
}) {
  const [chosen, select] = useState("");
  const groups = projects.map((p) => items(team, p));
  const all = groups.flat();
  const address = (w: Work) => w.p.id + "." + w.key;
  const decisions = all.flatMap(
    (w) =>
      w.p.nodes[w.key].versions.find(
        (v) => v.decision === "approved" || v.decision === "rejected",
      ) ?? [],
  );
  const pending = all.filter((w) => status(w) === "waiting"),
    fixes = all.filter((w) => status(w) === "resolve");
  const focus =
    all.find((w) => address(w) === chosen) ??
    fixes[0] ??
    pending[0] ??
    all.find((w) => w.state === "ready") ??
    all[0];
  if (!focus) return null;
  const flow = handoffFlow(team, focus);
  const v = focus.p.nodes[focus.key].versions.at(-1);
  const failed = v?.quality?.find((q) => q.rule && !q.passed);
  const feedback =
    focus.state === "rejected"
      ? v?.note
      : focus.state === "review"
        ? failed?.label
        : undefined;
  const next = focus.blockers.length
    ? flow.inputs.filter((i) => i.state !== "approved")
    : flow.outputs;
  const first = decisions.filter((x) => x.decision === "approved").length;
  return (
    <section className={s.panel} aria-label="Portfolio review map">
      <div className={s.plot}>
        <header>
          <h3>Review map</h3>
          <span>
            {decisions.length
              ? first +
                " of " +
                decisions.length +
                " stages approved at first decision"
              : "No first decisions yet"}
          </span>
        </header>
        <div className={s.legend}>
          {[
            ["signed", "Approved"],
            ["waiting", pending.length + " waiting"],
            ["resolve", fixes.length + " to resolve"],
            ["active", "Ready or running"],
            ["future", "Locked"],
          ].map(([tone, label]) => (
            <span key={tone} data-tone={tone}>
              <i />
              {label}
            </span>
          ))}
        </div>
        <div className={s.rows}>
          {groups.map((group) => (
            <div key={group[0].p.id} className={s.row}>
              <b>{group[0].p.name}</b>
              <div>
                {group.map((w, i) => {
                  const mood = status(w);
                  const description =
                    w.p.name +
                    " · " +
                    w.title +
                    " · " +
                    (mood === "resolve" && w.state === "review"
                      ? "Standard failed"
                      : w.status);
                  return (
                    <button
                      type="button"
                      key={w.key}
                      title={description}
                      data-tone={mood}
                      aria-label={
                        "Inspect stage " + (i + 1) + " · " + description
                      }
                      aria-pressed={focus === w}
                      onClick={() => select(address(w))}
                    >
                      {mood === "signed" ? (
                        <Check />
                      ) : mood === "future" ? (
                        <Minus />
                      ) : mood === "resolve" ? (
                        <RotateCcw />
                      ) : (
                        String(i + 1).padStart(2, "0")
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className={s.detail} data-tone={status(focus)} aria-live="polite">
        <span>
          {focus.p.name}　/　{focus.status}
        </span>
        <h4>{focus.title}</h4>
        {feedback ? (
          <p>{feedback}</p>
        ) : focus.blockers.length ? (
          <p>
            <LockKeyhole size={13} /> Requires{" "}
            {next.map((w) => w.title).join(", ")}.
          </p>
        ) : focus.state === "review" ? (
          <p>
            {flow.clears.length
              ? "Sign-off would unlock " +
                flow.clears
                  .map(
                    (w) =>
                      w.title + (w.p !== focus.p ? " for " + w.p.name : ""),
                  )
                  .join(", ") +
                "."
              : flow.outputs.length
                ? "Other inputs are still needed before the next stage."
                : "Last review in this project."}
          </p>
        ) : (
          <p>
            {team.steps[focus.key][1]} · {focus.assignee || "Unassigned"}
            {v && focus.state === "approved" ? " · Signed v" + v.version : ""}
          </p>
        )}
        <button type="button" onClick={() => visit(focus.target)}>
          Open specialist work <ArrowUpRight size={14} />
        </button>
      </div>
    </section>
  );
}

"use client";
import { useState } from "react";
import { ArrowUpRight, ChartNoAxesCombined } from "lucide-react";
import type { Desk } from "../lib/team";
import s from "./Craft.module.css";

export type Signals = {
  basis: string;
  inputs: { step: string; version: number; signed: boolean }[];
  downstream: { step: string; remaining: string[]; department: string }[];
  records: { title: string; kind: string; step: string }[];
  version: number | null;
  comparable: number;
  changes: { label: string; passed: boolean }[];
  first_pass: number;
  reviewed: number;
};
export function ReviewSignals({
  desk,
  step,
  signals,
  dirty,
  link,
}: {
  desk: Desk;
  step: string;
  signals: Signals;
  dirty: boolean;
  link: (key: string) => void;
}) {
  const { team, p, send, busy, canWrite } = desk;
  const node = p.nodes[step];
  const previous = node.versions
    .filter((v) => v.decision === "rejected" && v.note)
    .reverse()
    .find(
      (v) =>
        !(p.knowledge || []).some(
          (m) =>
            m.step === step &&
            m.feedback_version === v.version &&
            ["pending", "approved"].includes(m.status),
        ),
    );
  const [proposal, change] = useState<string>();
  const [share, setShare] = useState(false);
  const suggestion = proposal ?? previous?.note?.slice(0, 600) ?? "";
  const signed = signals.inputs.filter((d) => d.signed).length;
  const fixed = signals.changes.filter((x) => x.passed).length;
  return (
    <details className={s.review}>
      <summary>
        <ChartNoAxesCombined size={17} /> Review signals{" "}
        <small>{signals.basis}</small>
      </summary>
      <div className={s.reveal}>
        <b>Decision evidence</b>
        <p>
          {signals.inputs.length
            ? signed + " of " + signals.inputs.length + " direct inputs signed."
            : "No prerequisite stages."}{" "}
          {signals.records.length
            ? "Trace the current sources and decisions below."
            : "Add project evidence before relying on a recommendation."}
        </p>
        {signals.inputs
          .filter((x) => !x.signed)
          .map((d) => (
            <button type="button" key={d.step} onClick={() => link(d.step)}>
              Review {team.steps[d.step][0]} <ArrowUpRight size={14} />
            </button>
          ))}
        {signals.records.map((r, i) => (
          <div key={i}>
            {r.step !== step ? (
              <button type="button" onClick={() => link(r.step)}>
                {r.title} <ArrowUpRight size={14} />
              </button>
            ) : (
              <small>{r.title}</small>
            )}
          </div>
        ))}
        {!!signals.downstream.length && (
          <>
            <b>Next handoffs</b>
            {signals.downstream.map((d) => (
              <button key={d.step} type="button" onClick={() => link(d.step)}>
                {d.department} · {team.steps[d.step][0]}{" "}
                <ArrowUpRight size={14} />
                <small>
                  {d.remaining.length
                    ? "Also needs " + d.remaining.join(", ")
                    : node.state === "approved"
                      ? "Input signed. Inspect the next task."
                      : "This is the last required sign-off."}
                </small>
              </button>
            ))}
          </>
        )}
        {signals.comparable > 0 && signals.version && (
          <>
            <b>
              v{signals.version - 1} → v{signals.version}
            </b>
            <p>
              {signals.comparable} matching checks · {fixed} improved ·{" "}
              {signals.changes.length - fixed} regressed
            </p>
            {signals.changes.map((q, i) => (
              <small key={i} data-alert={!q.passed}>
                {q.passed ? "Now passes" : "Now fails"} · {q.label}
              </small>
            ))}
          </>
        )}
        <b>First review · {team.steps[step][0]}</b>
        {signals.reviewed ? (
          <>
            <div className={s.meter}>
              <i
                style={{
                  width: (100 * signals.first_pass) / signals.reviewed + "%",
                }}
              />
            </div>
            <small>
              {signals.first_pass} of {signals.reviewed} projects approved at
              first decision in this workspace. Excludes drafts without a
              decision.
            </small>
          </>
        ) : (
          <small>No review decisions yet.</small>
        )}
        {previous && canWrite && p.nodes.launch.state !== "approved" && (
          <form
            key={previous.version}
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              if (
                await send("expert/propose", {
                  step,
                  kind: "correction",
                  feedback_version: previous.version,
                  text: suggestion,
                  share,
                })
              ) {
                form.removeAttribute("data-team-edited");
                change(undefined);
                setShare(false);
              }
            }}
          >
            <b>Learn from v{previous.version} feedback</b>
            <p>
              {previous.reviewer} · {previous.note}
            </p>
            <label>
              Proposed correction
              <textarea
                maxLength={600}
                rows={3}
                value={suggestion}
                onChange={(e) => change(e.target.value)}
              />
            </label>
            {!!signals.downstream.length && (
              <label>
                <input
                  type="checkbox"
                  checked={share}
                  onChange={(e) => setShare(e.target.checked)}
                />{" "}
                Share with all dependent stages if approved
              </label>
            )}
            <button
              type="submit"
              disabled={!suggestion.trim() || dirty || busy}
            >
              Propose correction
            </button>
            <small>
              Review this proposal in Expert memory before it can guide another
              draft.
            </small>
          </form>
        )}
      </div>
    </details>
  );
}

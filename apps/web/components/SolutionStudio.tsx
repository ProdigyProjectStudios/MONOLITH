"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Database,
  Download,
  GitBranch,
  ShieldCheck,
  Workflow,
  UserCheck,
  SlidersHorizontal,
} from "lucide-react";
import { can, server, request, post } from "../lib/client";
import type { State } from "../lib/types";
import {
  type Signal,
  type Discovery,
  type Entry,
  type Proposal,
  type Inputs,
  fields,
  keys,
  forecast,
  breakEvenAdoption,
  scenario,
  recommendation,
  fmt,
  money,
} from "../lib/solutions";
import { DecisionTrail, ProposalCover, Outcome } from "./DecisionTrail";
import d from "./DecisionTrail.module.css";
import { Architecture } from "./Architecture";
import { CashProjection } from "./CashProjection";
import styles from "./Investment.module.css";
import c from "./Discovery.module.css";

type Case = { r: Discovery; s: Signal; a: Inputs };
export function Economics({
  option,
  choose,
  children,
  r,
  s,
  a,
  edit,
  next,
}: Case & {
  option: number;
  choose: (i: number) => void;
  children: React.ReactNode;
  edit: (a: Inputs) => void;
  next: () => void;
}) {
  const f = forecast(a);
  const floor = breakEvenAdoption(a);
  const base = scenario(s.count, r.days, r.synthetic && !r.mixed);
  const presets = [
    ["Conservative", 50],
    ["Expected", 80],
    ["Optimistic", 95],
  ] as const;
  const primary = ["volume", "minutes", "coverage", "build"];
  const controls = (main: boolean) => (
    <div className={c.inputs}>
      {keys
        .filter((k) => k !== "adoption" && primary.includes(k) === main)
        .map((k) => (
          <label key={k}>
            {fields[k][0]}
            <input
              type="number"
              min={k === "volume" ? 1 : 0}
              max={fields[k][1]}
              step={k === "volume" ? 1 : "any"}
              value={a[k]}
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const n = Math.min(
                  fields[k][1],
                  Math.max(0, Number(e.target.value)),
                );
                edit({
                  ...a,
                  [k]: k === "volume" ? Math.max(1, Math.round(n)) : n,
                });
              }}
            />
          </label>
        ))}
    </div>
  );
  return (
    <>
      <div className={styles.investment}>
        <CashProjection
          title={
            <select
              aria-label="Intervention to model"
              value={option}
              onChange={(e) => choose(+e.target.value)}
            >
              {s.options.map((x, i) => (
                <option key={i} value={i}>
                  {x.title}
                </option>
              ))}
            </select>
          }
          a={a}
        />
        <section className={styles.model}>
          <div className={c.row}>
            <span className={c.kicker}>
              <SlidersHorizontal size={15} /> Assumptions · GBP
            </span>
            <button className={c.link} onClick={() => edit(base)}>
              Reset
            </button>
          </div>
          <h2>Test adoption</h2>
          <p>
            {s.count} occurrences over a {r.days}-day window give a starting run
            rate of {fmt(base.volume)} per year. Check seasonality.{" "}
            {r.synthetic && !r.mixed
              ? "Other starting values are fictional."
              : "Other inputs start at zero. Supply estimates before relying on the result."}
          </p>
          <div className={c.row}>
            {presets.map(([label, adoption]) => (
              <button
                key={label}
                className={c.chip}
                aria-pressed={a.adoption === adoption}
                onClick={() => edit({ ...a, adoption })}
              >
                {label} · {adoption}%
              </button>
            ))}
          </div>
          <label className={c.slider}>
            Adoption <strong>{a.adoption}%</strong>
            <input
              type="range"
              min="0"
              max="100"
              value={a.adoption}
              onChange={(e) => edit({ ...a, adoption: +e.target.value })}
            />
          </label>

          <div className={styles.floor}>
            <div>
              <small>Five-year break-even</small>
              <strong>
                {floor === null
                  ? "Out of reach"
                  : floor === 0
                    ? "Costs covered at 0%"
                    : floor + "% adoption"}
              </strong>
            </div>
            {floor !== null && floor > 0 && (
              <button
                className={c.chip}
                onClick={() => edit({ ...a, adoption: floor })}
              >
                Test threshold
              </button>
            )}
          </div>
          {controls(true)}
          <div className={c.row}>
            <button className={c.cta} onClick={next}>
              Compare solutions <ArrowRight size={16} />
            </button>
            <button
              className={c.link}
              onClick={() => document.getElementById("cost-inputs")?.focus()}
            >
              All costs ↓
            </button>
          </div>
        </section>
      </div>
      {children}
      <div className={c.grid}>
        <section className={c.panel}>
          <h2 id="cost-inputs" className={styles.cost} tabIndex={-1}>
            Costs &amp; cash conversion
          </h2>
          {controls(false)}
          <small>
            Edits stay in this session until proposed for review. Waiting time
            is excluded.
          </small>
        </section>
        <section className={c.panel}>
          <h2>Annual impact</h2>
          {[
            ["Capacity released", fmt(f.hours, 1) + "h · " + money(f.capacity)],
            ["Cashable labour", money((f.capacity * a.cash) / 100)],
            ["Avoided non-labour losses", money(f.avoided)],
            ["Operating costs", money(-f.annual)],
            ["Net cash", money(f.net)],
          ].map(([label, v]) => (
            <div key={label} className={c.line}>
              <span>{label}</span>
              <b>{v}</b>
            </div>
          ))}
          <details>
            <summary>Calculation & limits</summary>
            <p>
              Five-year ROI divides five-year net cash by total build and
              five-year running costs. Annual volume × eligibility × adoption
              gives affected occurrences. Multiply by active minutes removed and
              divide by 60 for hours. Apply loaded cost and the cashable share,
              add prevented errors × non-labour loss, then subtract recurring
              costs. Build cost is charged once. Break-even uses the first whole
              adoption percentage that covers all five years of costs. The cash
              chart spreads each annual flow evenly across twelve months. Flat
              annual cash flows exclude discounting, tax and ramp-up. Never sum
              overlapping handoffs.
            </p>
          </details>
        </section>
      </div>
    </>
  );
}
export function Design({
  evidence,
  s,
  option,
  choose,
  a,
  back,
  next,
}: {
  evidence: () => void;
  s: Signal;
  option: number;
  choose: (i: number) => void;
  a: Inputs;
  back: () => void;
  next: () => void;
}) {
  const [node, inspect] = useState(1);
  const [exception, test] = useState(false);
  const plan = s.options[option];
  const rec = recommendation(s);
  const stress = forecast({ ...a, adoption: a.adoption / 2, cash: 0 });
  const nodes = [
    {
      title: s.systems[0],
      label: "Intake",
      Icon: Database,
      failure: "Duplicate source event",
      response:
        "Hold the incoming event. Check the original case ID, event ID and timestamp. Resume only once the source owner confirms a single authoritative record.",
      detail:
        "Read " +
        s.start +
        " with its tenant, case ID, event ID and time. Reject malformed or duplicate events. Confirm source access and retention before a pilot.",
    },
    {
      title: plan.component,
      label: "Intervention",
      Icon: Workflow,
      failure: "Intervention blocked",
      response:
        plan.risk +
        " Keep the original task in the manual queue until the owner clears the exception.",
      detail: plan.action,
    },
    {
      title: s.departments[1] || "Case owner",
      label: "Human review",
      Icon: UserCheck,
      failure: "Review withheld",
      response:
        "Keep the proposal pending. Return the missing evidence to the case owner and request a new decision against the corrected version.",
      detail:
        "Show the source pair, unresolved exceptions and version to a named reviewer. Require an explicit recorded decision. Return incomplete work to the owner.",
    },
    {
      title: s.systems[1],
      label: "Reconcile",
      Icon: ShieldCheck,
      failure: "Records disagree",
      response:
        "Pause retries. Match case and event identifiers with the authoritative record in " +
        s.systems[1] +
        ". Escalate unresolved differences to the owner.",
      detail:
        "Confirm " +
        s.end +
        " against the authoritative record. Keep the decision, version and timestamp. Pause on conflicting state and reconcile before retry.",
    },
  ];
  return (
    <>
      <div className={c.options}>
        {s.options.map((o, i) => (
          <button
            key={i}
            aria-pressed={i === option}
            onClick={() => {
              choose(i);
              inspect(1);
            }}
          >
            <small>{i === rec.index ? "Suggested" : "0" + (i + 1)}</small>
            {o.title}
          </button>
        ))}
      </div>
      <div className={c.hero}>
        <div className={c.field}>
          <div className={c.row}>
            <span className={c.kicker}>
              <GitBranch size={16} /> Proposed architecture
            </span>
            <div className={c.segment} role="group" aria-label="Design path">
              <button aria-pressed={!exception} onClick={() => test(false)}>
                Normal flow
              </button>
              <button aria-pressed={exception} onClick={() => test(true)}>
                Exception
              </button>
            </div>
          </div>
          <h2>{exception ? "Where work stops" : plan.title}</h2>
          <Architecture
            nodes={nodes}
            inspect={inspect}
            active={node}
            exception={exception}
          />
        </div>
        <aside aria-live="polite" className={c.readout} data-risk={exception}>
          <div className={c.kicker}>
            0{node + 1} / 04 · {nodes[node].label}
          </div>
          <h2>{exception ? nodes[node].failure : nodes[node].title}</h2>
          <p>{exception ? nodes[node].response : nodes[node].detail}</p>
          {exception ? (
            <>
              <h3>Rollback</h3>
              <p>
                Keep existing manual steps available. Record who paused the
                change, which cases are affected and the checks required to
                resume.
              </p>
              <small>Design exercise only. No action has run.</small>
            </>
          ) : (
            <>
              <h3>Proposed contract</h3>
              <code>{plan.contract}</code>
              <h3>Failure mode</h3>
              <p>{plan.risk}</p>
            </>
          )}
          <div className={c.row}>
            <button className={c.cta} onClick={next}>
              Prepare review <ArrowRight size={16} />
            </button>
            <button
              className={c.link}
              onClick={() => inspect((node + 1) % nodes.length)}
            >
              {node === 3 ? "Back to intake" : "Next step"}{" "}
              <ArrowRight size={14} />
            </button>
          </div>
        </aside>
      </div>
      <button className={c.financial} onClick={back}>
        <span>{plan.title} · Simulation</span>
        <span>
          Build <b>{money(a.build)}</b>
        </span>
        <span>
          Capacity <b>{fmt(forecast(a).hours, 1)}h / yr</b>
        </span>
        <span>
          Five-year net <b>{money(forecast(a).years[5])}</b>
        </span>
        <span>Edit costs →</span>
      </button>
      <div className={c.grid}>
        <section className={c.panel}>
          <div className={c.kicker}>Operating change</div>
          <h3>Hold the current process</h3>
          <p>{s.basis?.baseline}</p>
          <p>{s.basis?.priority ?? rec.why}</p>
          {s.basis && (
            <>
              <button className={c.link} onClick={evidence}>
                Compare source pairs · fastest{" "}
                {fmt(s.basis.counterexample.hours, 3)}h / median{" "}
                {fmt(s.median, 3)}h <ArrowRight size={14} />
              </button>
              <p>{s.basis.measurement}</p>
            </>
          )}
          <p>
            {s.count} observed transitions from {s.systems[0]} to {s.systems[1]}
            . Confirm who carries out each step.
          </p>
          <h3>Proposed · {plan.title}</h3>
          <p>{plan.action}</p>
        </section>
        <section className={c.panel}>
          <div className={c.kicker}>Acceptance plan</div>
          <h3>What would change the decision?</h3>
          <p>{s.basis?.tests[option] ?? rec.why}</p>
          {option > 0 && (
            <button className={c.link} onClick={() => choose(0)}>
              Test process redesign <ArrowRight size={14} />
            </button>
          )}
          <h3>{money(stress.years[5])} · five-year downside</h3>
          <p>
            Halve adoption to {fmt(a.adoption / 2, 1)}% and convert no released
            time to cash. Prevented losses still count at the reduced adoption
            rate.
          </p>
          <p>{s.basis?.gate}</p>
          <p>
            Replay duplicates, missing keys and permission failures. Require
            zero duplicate actions and full traceability before a pilot. Keep
            the manual queue available for rollback.
          </p>
          <small>
            Proposed design only. Verify costs for the selected approach before
            saving.
          </small>
        </section>
      </div>
    </>
  );
}
export function Decisions({
  s,
  r,
  a,
  option,
  workspace,
  alternatives,
  edited,
  back,
  updated,
  restore,
}: Case & {
  workspace: State;
  alternatives: Record<number, Inputs>;
  option: number;
  edited: boolean;
  back: () => void;
  updated: () => void;
  restore: (
    a: Inputs,
    option: number,
    others?: Proposal["comparisons"],
  ) => void;
}) {
  const [history, show] = useState<Entry[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [loaded, ready] = useState(false),
    [seq, reload] = useState(0);
  const [owner, assign] = useState(""),
    [note, write] = useState("");
  const access =
    !!server && r.sample === "workspace" && !workspace.identity?.legacy;
  const propose = access && can(workspace, "sources:write");
  const review = access && can(workspace, "decisions:approve");
  const latest = history.at(-1),
    revision = history.length;
  const proposed = history.findLast((e) => e.kind === "proposed") as
    | Proposal
    | undefined;
  const selected = s.options[option];
  const url = "solutions/" + s.id;
  useEffect(() => {
    if (!access) return;
    let live = true;
    ready(false);
    fail("");
    request(url)
      .then((rows) => {
        if (live) {
          show(rows);
          ready(true);
        }
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [access, url, seq]);
  async function send(action: string, body: object) {
    wait(true);
    fail("");
    try {
      const rows = await post("solutions/" + action, {
        ...body,
        revision,
        signal: s.id,
        note,
      });
      show(rows);
      updated();
      write("");
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function download(readable = false) {
    wait(true);
    fail("");
    try {
      const doc = await request(url + "/blueprint?revision=" + revision);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([readable ? brief(doc) : JSON.stringify(doc, null, 2)], {
          type: readable ? "text/plain;charset=utf-8" : "application/json",
        }),
      );
      link.download =
        "MONOLITH-" +
        s.id +
        "-v" +
        latest?.version +
        (readable ? ".txt" : ".json");
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const blocked = busy || !loaded || note.trim().length < 4;
  const checklist = [
    true,
    edited,
    Object.keys(alternatives).some((k) => +k !== option),
    owner.trim().length >= 2,
    note.trim().length >= 4,
  ];
  const version = (proposed?.version || 0) + 1;
  const nextField =
    owner.trim().length < 2
      ? "draft-owner"
      : note.trim().length < 4
        ? "action-reason"
        : undefined;
  return (
    <>
      <DecisionTrail history={history} />
      <div className={d.desk}>
        <section className={d.draft}>
          <ProposalCover
            title={selected.title}
            source={r.mixed ? "Mixed" : r.synthetic ? "Fictional" : "Workspace"}
            a={a}
            version={access && loaded ? version : undefined}
          />
          <p>{selected.action}</p>
          <details>
            <summary>Proposed contract</summary>
            <code>{selected.contract}</code>
          </details>
          <button className={c.link} onClick={back}>
            Check financial inputs <ArrowRight size={15} />
          </button>
          {!access ? (
            <p>
              Practice only. To save and review a proposal, use the current
              workspace with a named server identity. Isolated examples stay
              separate.
            </p>
          ) : (
            <>
              {propose && (
                <label>
                  Accountable owner
                  <input
                    id="draft-owner"
                    value={owner}
                    onChange={(e) => assign(e.target.value)}
                    maxLength={100}
                  />
                </label>
              )}
              {(propose || review) && (
                <label>
                  Reason or evidence for your next action
                  <textarea
                    id="action-reason"
                    value={note}
                    onChange={(e) => write(e.target.value)}
                    placeholder="Reference an observation, decision or pilot record"
                    maxLength={1500}
                  />
                </label>
              )}
              {propose && (
                <>
                  {(!r.synthetic || r.mixed) && !edited && (
                    <small>
                      Set the economic assumptions before proposing a version.
                    </small>
                  )}
                  <button
                    className={c.cta}
                    disabled={
                      blocked ||
                      owner.trim().length < 2 ||
                      ((!r.synthetic || r.mixed) && !edited)
                    }
                    onClick={() =>
                      send("propose", {
                        days: r.days,
                        fingerprint: r.fingerprint,
                        inputs: a,
                        comparisons: Object.entries(alternatives)
                          .filter(([id]) => +id !== option)
                          .map(([id, inputs]) => ({ option: +id, inputs })),
                        option,
                        owner,
                      })
                    }
                  >
                    Propose version {version}
                    <ArrowRight size={16} />
                  </button>
                  <small>
                    A new proposal supersedes the current decision. Earlier
                    versions remain in history.
                  </small>
                </>
              )}
              {error && <p role="alert">{error}</p>}
              <button
                className={c.link}
                disabled={busy}
                onClick={() => reload(seq + 1)}
              >
                Refresh history
              </button>
            </>
          )}
        </section>
        <section className={d.saved}>
          <div className={c.kicker}>
            <ShieldCheck size={16} /> Human decision
          </div>
          {!proposed || !latest ? (
            <>
              <h2>
                {access && !loaded
                  ? "Loading decisions…"
                  : !propose
                    ? "Proposal checklist"
                    : nextField || ((!r.synthetic || r.mixed) && !edited)
                      ? "Prepare for review"
                      : "Ready to propose"}
              </h2>
              <p>
                Save a proposal to request a decision. A reviewer can approve
                the blueprint. Implementation and release require separate
                authorisation.
              </p>
              <div className={c.row}>
                <small>
                  {checklist.filter(Boolean).length} of 5 checks complete
                </small>
                {propose && nextField && (
                  <button
                    className={c.link}
                    onClick={() => document.getElementById(nextField)?.focus()}
                  >
                    {nextField === "draft-owner"
                      ? "Name an owner"
                      : "Add rationale"}{" "}
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
              <div className={d.ready} aria-hidden="true">
                {checklist.map((done, i) => (
                  <i key={i} data-met={done} />
                ))}
              </div>
              <div className={c.preflight}>
                {[
                  [
                    true,
                    "Source evidence",
                    fmt(s.count) +
                      " transitions · " +
                      fmt(s.cases) +
                      " cases in " +
                      r.days +
                      " days",
                  ],
                  [
                    edited,
                    "Economics",
                    edited
                      ? "Edited scenario · " +
                        money(forecast(a).net) +
                        " annual net"
                      : "Review the starting assumptions before saving.",
                  ],
                  [
                    Object.keys(alternatives).some((k) => +k !== option),
                    "Alternative designs",
                    Object.keys(alternatives).filter((k) => +k !== option)
                      .length + " other options modelled · optional",
                  ],
                  [
                    owner.trim().length >= 2,
                    "Accountable owner",
                    owner || "Assign the person responsible for the pilot.",
                  ],
                  [
                    note.trim().length >= 4,
                    "Decision rationale",
                    note.trim().length >= 4
                      ? "Included with your proposal."
                      : "Explain the operational change and how to test it.",
                  ],
                ].map(([ok, title, description]) => (
                  <div key={String(title)}>
                    {ok ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <CircleDashed size={18} />
                    )}
                    <span>
                      {title}
                      <small>{description}</small>
                    </span>
                  </div>
                ))}
              </div>
              <div className={d.reviewNote}>
                <span className={c.kicker}>Risk to test</span>
                <p>{selected.risk}</p>
              </div>
            </>
          ) : (
            <>
              <h2>
                Version {latest.version} · {latest.kind}
              </h2>
              <h3>
                {proposed.plan.title} · {proposed.owner}
              </h3>
              <p>{proposed.plan.action}</p>
              <div className={d.reviewNote}>
                <span className={c.kicker}>
                  Saved rationale · v{proposed.version}
                </span>
                <p>{proposed.note}</p>
              </div>
              {latest.kind === "rejected" && (
                <p role="status">Review declined · {latest.note}</p>
              )}
              <button
                className={c.link}
                onClick={() =>
                  restore(
                    proposed.inputs,
                    proposed.option,
                    proposed.comparisons,
                  )
                }
              >
                Use saved assumptions & design <ArrowRight size={14} />
              </button>
              <div className={c.facts}>
                <span>
                  Projected capacity / year
                  <b>{fmt(proposed.forecast.hours, 1)}h</b>
                </span>
                <span>
                  Projected net / year<b>{money(proposed.forecast.net)}</b>
                </span>
              </div>
              <details open={latest.kind === "proposed"}>
                <summary>Saved blueprint & assumptions</summary>
                <Snapshot p={proposed} />
              </details>
              {latest.kind === "proposed" && review && (
                <>
                  <small>Review applies to this saved version only.</small>
                  <button
                    className={c.link}
                    onClick={() =>
                      document.getElementById("action-reason")?.focus()
                    }
                  >
                    Enter review reason <ArrowRight size={14} />
                  </button>
                  <div className={c.row}>
                    <button
                      className={c.cta}
                      disabled={
                        blocked || r.fingerprint !== proposed.fingerprint
                      }
                      onClick={() => send("review", { decision: "approved" })}
                    >
                      Approve blueprint v{latest.version}
                    </button>
                    <button
                      className="btn"
                      disabled={blocked}
                      onClick={() => send("review", { decision: "rejected" })}
                    >
                      Reject
                    </button>
                  </div>
                  {r.fingerprint !== proposed.fingerprint && (
                    <p>
                      Evidence differs. Check the {proposed.days}-day window or
                      propose a new version.
                    </p>
                  )}
                </>
              )}
              {["approved", "pilot", "measured", "reconciled"].includes(
                latest.kind,
              ) && (
                <div className={c.row}>
                  <button
                    className={c.cta}
                    disabled={busy || !loaded}
                    onClick={() => download()}
                  >
                    <Download size={15} /> Export approved blueprint
                  </button>
                  <button
                    className="btn"
                    disabled={busy || !loaded}
                    onClick={() => download(true)}
                  >
                    Download readable brief
                  </button>
                </div>
              )}
              {latest.kind === "approved" && propose && (
                <button
                  className={c.link}
                  disabled={blocked}
                  onClick={() => send("progress", { stage: "pilot" })}
                >
                  Record pilot start
                </button>
              )}
              {latest.kind === "pilot" && propose && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    send("progress", {
                      stage: "measured",
                      volume: Number(f.get("volume")),
                      before: Number(f.get("before")),
                      after: Number(f.get("after")),
                      start: f.get("start"),
                      end: f.get("end"),
                    });
                  }}
                >
                  <h3>Matched pilot observations</h3>
                  <small>
                    Enter active minutes per occurrence. Reference the
                    underlying records in your action note.
                  </small>
                  <div className={c.inputs}>
                    {["start", "end"].map((k) => (
                      <label key={k}>
                        Period {k}
                        <input type="date" name={k} required />
                      </label>
                    ))}
                    {[
                      ["volume", "Occurrences"],
                      ["before", "Minutes before"],
                      ["after", "Minutes after"],
                    ].map(([k, label]) => (
                      <label key={k}>
                        {label}
                        <input
                          type="number"
                          min={k === "volume" ? 1 : 0}
                          step={k === "volume" ? 1 : "any"}
                          name={k}
                          required
                        />
                      </label>
                    ))}
                  </div>
                  <button disabled={blocked} className={c.cta}>
                    Record outcome
                  </button>
                </form>
              )}
              {latest.kind === "measured" &&
                review &&
                (workspace.identity?.actor === latest.actor ? (
                  <p>A different reviewer must check the pilot ledger.</p>
                ) : (
                  <form
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      const f = new FormData(ev.currentTarget);
                      send("reconcile", {
                        baseline: Number(f.get("baseline")),
                        actual: Number(f.get("actual")),
                        implementation: Number(f.get("implementation")),
                        reference: f.get("reference"),
                      });
                    }}
                  >
                    <h3>Reconcile matched spend</h3>
                    <p>
                      Use documented payments for the same volume and period.
                      Exclude released capacity. Record implementation once,
                      outside ongoing spend. Enter your decision reason in the
                      action field.
                    </p>
                    <div className={c.inputs}>
                      {[
                        ["baseline", "Comparable baseline (£)"],
                        ["actual", "Pilot running costs (£)"],
                        ["implementation", "Implementation paid (£)"],
                      ].map(([k, label]) => (
                        <label key={k}>
                          {label}
                          <input
                            required
                            type="number"
                            step=".01"
                            min="0"
                            max="1000000000"
                            name={k}
                          />
                        </label>
                      ))}
                    </div>
                    <label>
                      Ledger reference
                      <input
                        name="reference"
                        required
                        minLength={4}
                        maxLength={1500}
                      />
                    </label>
                    <button className={c.cta} disabled={blocked}>
                      Record finance review
                    </button>
                  </form>
                ))}
              {latest.kind === "reconciled" && (
                <>
                  <h3>Reviewed pilot net · {money(latest.net!)}</h3>
                  <p>
                    {money(latest.baseline!)} baseline less{" "}
                    {money(latest.actual!)} running costs and{" "}
                    {money(latest.implementation!)} implementation. Reviewed by{" "}
                    {latest.actor} against {latest.reference}.{" "}
                    {proposed.synthetic
                      ? "Fictional exercise."
                      : "Operator-entered ledger figures."}
                  </p>
                </>
              )}
              {["measured", "reconciled"].includes(latest.kind) && (
                <p>
                  Reported {fmt(latest.hours!, 1)}h released vs{" "}
                  {fmt(latest.expected!, 1)}h projected for {latest.volume}{" "}
                  occurrences · {latest.start} to {latest.end}.{" "}
                  {proposed.synthetic
                    ? "Fictional or mixed exercise."
                    : "Self-reported."}{" "}
                  No verified cash savings.
                </p>
              )}
              {["measured", "reconciled"].includes(latest.kind) && (
                <Outcome entry={latest} />
              )}
              <h3>Version history</h3>
              {history.toReversed().map((e) => (
                <details key={e.revision}>
                  <summary>
                    v{e.version} · {e.kind} · {e.actor}
                  </summary>
                  <small>{e.at}</small>
                  <p>{e.note}</p>
                  {e.kind === "proposed" && <Snapshot p={e as Proposal} />}
                </details>
              ))}
            </>
          )}
        </section>
      </div>
    </>
  );
}
function Snapshot({ p }: { p: Proposal }) {
  return (
    <>
      <p>
        {p.signal.start} → {p.signal.end} · {p.signal.count} occurrences over{" "}
        {p.days} days through {p.asof.slice(0, 10)} ·{" "}
        {p.synthetic ? "Fictional or mixed" : "Workspace"}
      </p>
      <h3>
        {p.plan.title} · {p.owner}
      </h3>
      <p>{p.plan.action}</p>
      <code>{p.plan.contract}</code>
      {!!p.comparisons?.length && (
        <>
          <h3>Alternatives considered</h3>
          {p.comparisons.map((x) => (
            <details key={x.option}>
              <summary>
                {x.title} · {money(x.forecast.years[5])} over five years
              </summary>
              {keys.map((k) => (
                <div key={k} className={c.line}>
                  <span>{fields[k][0]}</span>
                  <b>{x.inputs[k]}</b>
                </div>
              ))}
            </details>
          ))}
        </>
      )}
      {p.acceptance?.map((m) => (
        <p key={m.phase}>
          <b>
            {m.phase} · {m.owner}
          </b>
          <br />
          {m.check}
        </p>
      ))}
      <p>{p.plan.risk}</p>
      {p.controls.map((t) => (
        <p key={t}>{t}</p>
      ))}
      {keys.map((k) => (
        <div key={k} className={c.line}>
          <span>{fields[k][0]}</span>
          <b>{p.inputs[k]}</b>
        </div>
      ))}
      {p.signal.proof.map((x) => (
        <small key={x.end.id}>
          {x.start.id} → {x.end.id} · {x.end.case}
        </small>
      ))}
    </>
  );
}

type Summary = {
  id: string;
  start: string;
  end: string;
  title: string;
  owner: string;
  version: number;
  kind: Entry["kind"];
  days: number;
  net: number;
  synthetic: boolean;
  hours: number | null;
  expected: number | null;
};
export function Register({
  open,
  revision,
}: {
  open: (id: string, days: number) => void;
  revision: number;
}) {
  const [rows, load] = useState<Summary[]>([]),
    [error, fail] = useState(""),
    [status, filter] = useState("");
  useEffect(() => {
    let live = true;
    fail("");
    request("solutions/register")
      .then((x) => {
        if (live) load(x);
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [revision]);
  if (error) return <p role="alert">Decision register unavailable. {error}</p>;
  if (!rows.length) return null;
  return (
    <section className={c.panel}>
      <div className={c.row}>
        <span className={c.kicker}>Implementation tracking · all windows</span>
        <select
          aria-label="Decision status"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All decisions</option>
          {[
            "proposed",
            "approved",
            "rejected",
            "pilot",
            "measured",
            "reconciled",
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      <h2>Decision register</h2>
      <p>
        Open a proposal in its original analysis window. Projections may overlap
        across transitions. Pilot hours are self-reported.
      </p>
      {rows
        .filter((x) => !status || x.kind === status)
        .map((x) => (
          <button
            key={x.id}
            className={c.register}
            onClick={() => open(x.id, x.days)}
          >
            <span>
              {x.start} → {x.end}
              <small>
                {x.title} · {x.days} days ·{" "}
                {x.synthetic ? "Fictional or mixed" : "Workspace"}
              </small>
            </span>
            <span>
              <b>
                v{x.version} · {x.kind}
              </b>
              <small>{x.owner}</small>
            </span>
            <span>
              {money(x.net)}
              <small>Projected annual net</small>
            </span>
            <span>
              {x.hours === null
                ? "Pending"
                : fmt(x.hours, 1) + "h vs " + fmt(x.expected!, 1) + "h"}
              <small>Reported vs projected</small>
            </span>
          </button>
        ))}
      {status && !rows.some((x) => x.kind === status) && (
        <p>No records at this stage.</p>
      )}
    </section>
  );
}

export function Alternatives({
  s,
  option,
  choose,
  inputs,
  alternatives,
}: {
  s: Signal;
  option: number;
  choose: (n: number) => void;
  inputs: Inputs;
  alternatives: Record<number, Inputs>;
}) {
  const rows = s.options.map((x, i) => ({
    name: x.title,
    a: i === option ? inputs : alternatives[i],
  }));
  const scale = Math.max(
    1,
    ...rows.map((x) => (x.a ? Math.abs(forecast(x.a).years[5]) : 0)),
  );
  return (
    <section className={c.scenarios}>
      <div className={c.row}>
        <span className={c.kicker}>Five-year net by intervention</span>
        <small>
          Select an option to model it. New options copy the current inputs,
          then retain separate edits.
        </small>
      </div>
      <div className={c.values}>
        {rows.map(({ a, name }, i) => {
          const net = a ? forecast(a).years[5] : undefined;
          return (
            <button
              key={i}
              aria-label={"Model " + name}
              aria-pressed={i === option}
              onClick={() => choose(i)}
            >
              <small>{name}</small>
              {net === undefined ? (
                <span className={c.estimate}>
                  Add estimate <ArrowRight size={13} />
                </span>
              ) : (
                <b data-loss={net < 0}>{money(net)}</b>
              )}
              <span>
                <i
                  style={{
                    width:
                      net === undefined
                        ? 0
                        : (Math.abs(net) / scale) * 100 + "%",
                    background:
                      net !== undefined && net < 0 ? "#ffa66e" : undefined,
                  }}
                />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function brief({
  proposal: p,
  scope,
  warning,
  history,
}: {
  proposal: Proposal;
  scope: string;
  warning: string;
  history: Entry[];
}) {
  return [
    "MONOLITH   /   IMPLEMENTATION BRIEF   /   V" + p.version,
    scope,
    warning,
    "",
    p.signal.start + " → " + p.signal.end,
    p.plan.title + " · Owner " + p.owner,
    "Proposed by " + p.actor + " · " + p.at,
    p.note,
    "",
    "01   OBSERVED WORKFLOW",
    p.signal.systems.join(" → "),
    "Evidence window · " + p.days + " days through " + p.asof,
    p.signal.count +
      " occurrences in " +
      p.signal.cases +
      " cases. Median " +
      fmt(p.signal.median, 2) +
      " elapsed hours. This includes waiting.",
    ...p.signal.proof.map(
      (x) =>
        x.start.case +
        " · " +
        x.start.file +
        " row " +
        x.start.row +
        " → " +
        x.end.file +
        " row " +
        x.end.row +
        " · " +
        x.start.id +
        " → " +
        x.end.id,
    ),
    "",
    ...(p.basis
      ? [
          "Decision basis v" + p.basis.version,
          p.basis.baseline,
          p.basis.priority,
          "Fastest pair · " +
            p.basis.counterexample.start +
            " → " +
            p.basis.counterexample.end +
            " · " +
            p.basis.counterexample.hours +
            "h",
          p.basis.measurement,
          p.basis.tests[p.option],
          p.basis.gate,
          "",
        ]
      : []),
    "02   PROPOSED DESIGN",
    p.plan.action,
    p.plan.contract,
    p.plan.risk,
    "",
    "03   ASSUMPTIONS AND RETURNS",
    ...keys.map((k) => fields[k][0] + " · " + p.inputs[k]),
    "Annual capacity · " + fmt(p.forecast.hours, 1) + " hours",
    "Annual net cash · " + money(p.forecast.net),
    ...(p.downside
      ? [
          "Five-year net at half adoption and zero cashable labour · " +
            money(p.downside.years[5]),
        ]
      : []),
    "Five-year net · " + money(p.forecast.years[5]),
    ...(p.comparisons ?? []).map(
      (x) =>
        "Alternative · " +
        x.title +
        " · five-year net " +
        money(x.forecast.years[5]),
    ),
    "",
    "04   CONTROLS",
    ...p.controls,
    "",
    "05   ACCEPTANCE",
    ...(p.acceptance ?? []).map(
      (x) => x.phase + " · " + x.owner + " · " + x.check,
    ),
    "",
    "06   REVIEW HISTORY",
    ...history.map((x) =>
      [
        x.kind,
        x.actor,
        x.at,
        x.note,
        x.hours !== undefined ? fmt(x.hours, 1) + " reported hours" : "",
        x.net !== undefined ? money(x.net) + " reviewed pilot net" : "",
      ]
        .filter(Boolean)
        .join(" · "),
    ),
  ].join("\n");
}

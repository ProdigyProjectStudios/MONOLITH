"use client";
import { useState } from "react";
import { ArrowRight, Check, History, Play, RotateCcw } from "lucide-react";
import {
  controls,
  suggestible,
  defaults,
  forecast,
  graph,
  ids,
  kickoff,
  launchChecks,
  revisionLimit,
  workDate,
  type Command,
  type Run,
  type Id,
} from "../lib/agency";
import { Kicker, Tag, number } from "./UI";
import css from "./Executive.module.css";

type Props = {
  model?: boolean;
  run: Run;
  busy: boolean;
  send: (cmd: Command | "reset") => Promise<Run | undefined>;
};
export function Delivery({
  run,
  busy,
  send,
  next,
}: Props & { next: () => void }) {
  const [values, set] = useState(run.settings);
  const model = { ...run, settings: values };
  const base = forecast(model, true),
    plan = forecast(model);
  const steps = graph(run.project);
  const dirty = controls.some(([k]) => values[k] !== run.settings[k]);
  return (
    <div className={css.split}>
      <section className={css.surface}>
        <Kicker>Schedule comparison · projected working hours</Kicker>
        <h2>
          {base.date} → {plan.date}
        </h2>
        <p>
          Requested {run.project.requested} ·{" "}
          {plan.late > 0
            ? plan.late + " days late"
            : -plan.late + " days of buffer"}{" "}
          · {Math.abs(base.elapsed - plan.elapsed)} work hours{" "}
          {plan.elapsed <= base.elapsed ? "earlier" : "later"} than the
          single-lane baseline
        </p>
        <div className={css.legend}>
          <span>Baseline</span>
          <span>Proposed</span>
          <span>Review</span>
        </div>
        {plan.rows.map((row, i) => {
          const extent = Math.max(plan.elapsed, base.elapsed);
          return (
            <details key={row.id} className={css.track}>
              <summary>
                <span data-critical={plan.critical.includes(row.id)}>
                  {steps[row.id].title}
                </span>
                <span className={css.lanes}>
                  {[base.rows[i], row].map((r, j) => (
                    <span
                      key={j}
                      style={{
                        marginLeft: (r.start / extent) * 100 + "%",
                        width: ((r.hours + r.wait) / extent) * 100 + "%",
                      }}
                    >
                      <i
                        style={{
                          width: (r.wait / (r.wait + r.hours)) * 100 + "%",
                        }}
                      />
                    </span>
                  ))}
                </span>
                <span>{workDate(row.end).slice(5)}</span>
              </summary>
              <p>
                {steps[row.id].owner} · {row.hours} active h + {row.wait} review
                h · follows{" "}
                {steps[row.id].deps.map((k) => steps[k].title).join(", ") ||
                  "intake"}{" "}
                · baseline {workDate(base.rows[i].end)}
              </p>
            </details>
          );
        })}
        <p>
          Highlighted tasks set the finish date under the current resource
          limits. Select a row for its handoffs.
        </p>
      </section>
      <aside className={css.surface}>
        <Kicker>
          What if · {dirty ? "unsaved trial" : "current forecast"}
        </Kicker>
        <h2>Delivery assumptions</h2>
        {controls.map(([key, label, min, max]) => (
          <label key={key} className={css.slider}>
            {label}
            <input
              type="range"
              min={min}
              max={max}
              value={values[key]}
              onChange={(e) =>
                set({ ...values, [key]: Number(e.target.value) })
              }
            />
            <output>{values[key]}</output>
          </label>
        ))}
        <h3 aria-live="polite">
          £{number(plan.cost)} · {plan.active} active h × £{values.rate}
        </h3>
        <p>
          {plan.waiting} review hours across gates · {plan.elapsed} working
          hours elapsed. Review windows may overlap. £{number(plan.exposure)}{" "}
          over budget.
        </p>
        <div className={css.buttons}>
          <button className="btn" onClick={() => set(defaults)}>
            Defaults
          </button>
          <button
            className="btn primary"
            disabled={busy}
            onClick={async () => {
              if (
                !dirty ||
                (await send({ type: "settings", settings: values }))
              )
                next();
            }}
          >
            {dirty ? "Apply & review" : "Open execution"}{" "}
            <ArrowRight size={14} />
          </button>
        </div>
        {dirty && run.started && (
          <p>
            Applying changes reopens affected approvals. History retains prior
            versions.
          </p>
        )}
        <details>
          <summary>How the forecast works</summary>
          <p>
            Start {kickoff}. Eight-hour weekdays, no holidays. Baseline uses one
            lane and 16 working hours per gate. Independent work continues
            during cost review. Both paths use the same estimated effort. The
            proposal caps parallel work by staffing and concurrency and prevents
            double-booking an owner.
          </p>
          <p>
            SEO and QA take one hour each per page, copy two and build three.
            Other tasks use fixed estimates shown in the rows. Each failed build
            adds four active hours. Revisions add four hours to preparation. No
            payroll or realised savings are inferred.
          </p>
        </details>
      </aside>
    </div>
  );
}

function focusId(r: Run) {
  return (
    ids.find((id) =>
      ["failed", "rejected", "draft"].includes(r.versions[id]?.status ?? ""),
    ) ?? "launch"
  );
}
export function RunDesk({
  model,
  run,
  send,
  busy,
  history,
}: Props & { history: () => void }) {
  const [id, pick] = useState<Id>(() => focusId(run));
  const [inject, fail] = useState(false);
  const [reset, confirmReset] = useState(false);
  const steps = graph(run.project),
    v = run.versions[id];
  const count = ids.filter(
    (key) => run.versions[key]?.status === "approved",
  ).length;
  async function act(cmd: Command | "reset") {
    const result = await send(cmd);
    if (result) {
      confirmReset(false);
      if (cmd === "reset") fail(false);
      pick(
        cmd !== "reset" &&
          "id" in cmd &&
          cmd.type !== "approve" &&
          result.versions[cmd.id]?.status !== "stale"
          ? cmd.id
          : focusId(result),
      );
    }
    return result;
  }
  return (
    <div className={css.page}>
      <div className={css.bar}>
        <p>
          Deterministic templates{model ? " · optional local model" : ""} · no
          messages or deployment
        </p>
        <div className={css.buttons}>
          <button className="btn" onClick={history}>
            <History size={15} />
            Run history
          </button>
          {run.started && (
            <button
              className="btn"
              disabled={busy}
              onClick={() => (reset ? void act("reset") : confirmReset(true))}
            >
              <RotateCcw size={14} />
              {reset ? "Erase this project run" : "Reset run"}
            </button>
          )}
          {reset && (
            <button className="btn" onClick={() => confirmReset(false)}>
              Cancel
            </button>
          )}
        </div>
      </div>
      {!run.started ? (
        <section className={css.surface}>
          <Kicker>Guided execution · {ids.length} outputs</Kicker>
          <h2>Prepare the launch</h2>
          <p>
            Generate the scope from discovery, then review each version to
            unlock the next drafts. Independent branches run together. Approved
            versions are stored in sandbox Drive, Asana or Gmail in this
            browser.
          </p>
          <label>
            <input
              type="checkbox"
              checked={inject}
              onChange={(e) => fail(e.target.checked)}
            />{" "}
            Simulate one sitemap timeout
          </label>
          <button
            className="btn primary"
            disabled={busy}
            onClick={() =>
              void act({ type: "start", failNext: inject ? "map" : undefined })
            }
          >
            <Play size={14} />
            Generate launch package
          </button>
        </section>
      ) : (
        <>
          {count === ids.length && (
            <p role="status" className={css.forecast}>
              Launch approved in sandbox. Nothing published.
            </p>
          )}
          <div className={css.desk}>
            <section className={css.surface}>
              <Kicker>
                {count} / {ids.length} approved
              </Kicker>
              <div
                className={css.list}
                role="group"
                aria-label="Launch outputs"
              >
                {ids.map((key) => (
                  <button
                    key={key}
                    aria-pressed={id === key}
                    onClick={() => pick(key)}
                  >
                    {steps[key].title}
                    <small>{run.versions[key]?.status ?? "blocked"}</small>
                  </button>
                ))}
              </div>
            </section>
            <section className={css.surface} aria-live="polite">
              <Kicker>
                {steps[id].owner} · {steps[id].hours} h estimate
              </Kicker>
              <h2>
                {steps[id].title}{" "}
                {v && (
                  <Tag>
                    v{v.version} · {v.status}
                  </Tag>
                )}
              </h2>
              <p>
                Inputs ·{" "}
                {steps[id].deps
                  .map(
                    (k) =>
                      steps[k].title +
                      " v" +
                      (v?.inputs[k] ?? run.versions[k]?.version ?? "—"),
                  )
                  .join(" / ") ||
                  "Discovery transcript, request and brand files"}
              </p>
              {!v || v.status === "stale" ? (
                <p>
                  Waiting for{" "}
                  {steps[id].deps
                    .filter((k) => run.versions[k]?.status !== "approved")
                    .map((k) => steps[k].title)
                    .join(", ")}{" "}
                  approval.
                </p>
              ) : v.status === "failed" ? (
                <>
                  <p role="alert">
                    {v.reason} · attempt {v.attempt}/3
                  </p>
                  <button
                    className="btn"
                    disabled={busy || v.attempt >= 3}
                    onClick={() =>
                      void act({ type: "retry", id, version: v.version })
                    }
                  >
                    Retry step
                  </button>
                </>
              ) : (
                <Editor
                  model={model}
                  key={id + "/" + v.version + "/" + v.status}
                  id={id}
                  run={run}
                  send={act}
                  busy={busy}
                />
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Editor({ id, run, send, busy, model }: Props & { id: Id }) {
  const v = run.versions[id]!,
    { version } = v;
  const [text, set] = useState(v.body),
    [feedback, comment] = useState("");
  const [checks, tick] = useState(launchChecks.map(() => false));
  const dirty = text.trim() !== v.body.trim();
  const gate = graph(run.project)[id].gate;
  return (
    <>
      {v.reason && <p>Feedback · {v.reason}</p>}
      {id === "cost" && (
        <p>
          Current estimate £{number(forecast(run).cost)} · {run.revisions} of{" "}
          {revisionLimit} included changes used. Extra rounds require approval.
        </p>
      )}
      {v.suggestion && (
        <p>
          Local model draft · {v.suggestion.model} · {v.suggestion.calls} calls
          · review required
        </p>
      )}
      {v.suggestionFailed && (
        <p role="alert">
          Local drafting failed. The saved version is unchanged.
        </p>
      )}
      {model && v.status === "draft" && suggestible.includes(id) && (
        <div className={css.buttons}>
          <button
            className="btn"
            disabled={busy || dirty}
            onClick={() => void send({ type: "suggest", id, version })}
          >
            Draft with local model
          </button>
          <p>
            Uses only the original fictional transcript and brand notes. Prior
            drafts remain in History.
          </p>
        </div>
      )}
      <textarea
        disabled={busy}
        aria-label="Output draft"
        rows={10}
        value={text}
        onChange={(e) => set(e.target.value)}
      />
      {dirty && v.status !== "draft" && id !== "cost" && (
        <p>
          This revision adds four active hours (£{4 * run.settings.rate}). Cost
          and dependent approvals reopen.
        </p>
      )}
      {id === "launch" &&
        v.status === "draft" &&
        launchChecks.map((label, i) => (
          <label key={label}>
            <input
              type="checkbox"
              checked={checks[i]}
              onChange={() => tick(checks.map((c, j) => (i === j ? !c : c)))}
            />{" "}
            {label}
          </label>
        ))}
      <div className={css.buttons}>
        {dirty && (
          <button
            className="btn primary"
            disabled={busy || !text.trim()}
            onClick={() => void send({ type: "edit", id, version, text })}
          >
            Save new version
          </button>
        )}
        {v.status === "draft" && !dirty && (
          <button
            className="btn primary"
            disabled={busy || (id === "launch" && !checks.every(Boolean))}
            onClick={() => void send({ type: "approve", id, version, checks })}
          >
            <Check size={15} />
            Approve {gate ?? "version"}
          </button>
        )}
        {v.status === "approved" && !dirty && (
          <p>Edit the text to reopen this version.</p>
        )}
      </div>
      {v.status === "draft" && (
        <div className={css.buttons}>
          <input
            type="text"
            aria-label="Rejection reason"
            disabled={busy}
            placeholder="Reason for revision"
            value={feedback}
            onChange={(e) => comment(e.target.value)}
          />
          <button
            className="btn"
            disabled={busy || dirty || !feedback.trim()}
            onClick={() =>
              void send({ type: "reject", id, version, text: feedback })
            }
          >
            Reject
          </button>
        </div>
      )}
    </>
  );
}

export function Trace({ run, back }: { run: Run; back: () => void }) {
  const steps = graph(run.project);
  return (
    <section className={css.surface}>
      <div className={css.bar}>
        <h2>Run history</h2>
        <button className="btn" onClick={back}>
          Review outputs
        </button>
      </div>
      <p>
        {run.batch} batches · {run.log.length} events · local simulation only.
        Expand a record for its version, inputs and sandbox receipt.
      </p>
      {[...run.log].reverse().map((entry, i) => (
        <details key={run.log.length - i} className={css.receipt}>
          <summary>
            {entry.time.slice(11, 19)} UTC · batch {entry.batch} · {entry.event}{" "}
            {entry.id &&
              " / " + steps[entry.id].title + " v" + entry.record?.version}{" "}
            {entry.receipt?.adapter}
          </summary>
          <pre>{JSON.stringify(entry, null, 2)}</pre>
        </details>
      ))}
    </section>
  );
}

"use client";
import { useEffect, useState } from "react";
import { ReviewSignals, type Signals } from "./ReviewSignals";
import { FocusStream } from "./Overview";
import s from "./Specialist.module.css";
import {
  BookOpenCheck,
  MessageCircle,
  Orbit,
  ArrowUpRight,
  Quote,
} from "lucide-react";
import * as api from "../lib/client";
import { type Desk, type Guidance, when } from "../lib/team";
import type { Visit } from "../lib/teamWork";
import { confirmTeamExit } from "./teamEdits";
import css from "./Executive.module.css";

type Reference = {
  ref: string;
  title: string;
  kind: string;
  text: string;
  step: string;
};
type Turn = {
  id: string;
  actor: string;
  at: string;
  revision: number;
  provider: string;
  question: string;
  answer: string;
  citations: Reference[];
  recommendation: string;
  target: string;
};
type Consultation = {
  signals: Signals;
  cursor: string;
  turns: Turn[];
  references: number;
  method: string;
  recommendation: string;
  target: string;
  targets: string[];
};
type Props = { desk: Desk; step: string; visit: Visit; dirty: boolean };
const tests: Record<string, string> = {
  include: "Must include",
  exclude: "Must avoid",
  each: "Include on each line",
  length: "Maximum characters per line",
  confirm: "Reviewer confirmation",
};

function Memory({
  desk,
  step,
  dirty,
  visit,
  targets,
}: { targets: string[] } & Props) {
  const { p, team, busy, canWrite, canReview, send } = desk;
  const [kind, select] = useState("method");
  const memory = (p.knowledge || []).filter(
    (m) =>
      m.step === step || (m.targets.includes(step) && m.status === "approved"),
  );
  const frozen = p.nodes.launch.state === "approved";
  const textStep = [
    "scope",
    "brand",
    "position",
    "creative",
    "seo",
    "copy",
    "review",
  ].includes(step);
  const [rule, setRule] = useState(textStep ? "include" : "confirm");
  function decide(item: Guidance, action: string) {
    if (!confirmTeamExit()) return;
    if (
      action !== "reject" &&
      !window.confirm(
        "Recheck this step and reopen dependent work? Saved versions stay in history. A new review is required.",
      )
    )
      return;
    void send("expert/decide", { id: item.id, action });
  }
  return (
    <div className={css.page}>
      <div className={s.ledger}>
        {["approved", "pending", "retired", "rejected"]
          .map(
            (state) =>
              [state, memory.filter((m) => m.status === state).length] as const,
          )
          .filter(([, n]) => n)
          .map(([state, n]) => (
            <span key={state}>
              {n} {state}
            </span>
          ))}
      </div>
      <p>
        Approved guidance stays with this project. A change reopens this step
        and its dependent work for review.
      </p>
      {memory.length === 0 && (
        <small>No guidance saved for this step yet.</small>
      )}
      {[...memory].reverse().map((m) => (
        <div key={m.id} className={s.note} data-status={m.status}>
          <span className={css.index}>
            #{m.id} · {m.kind} · {m.status}
            {m.feedback_version &&
              " · reviewer feedback v" + m.feedback_version}
          </span>
          <p>{m.text}</p>
          {m.rule && (
            <p>
              {tests[m.rule]}
              {m.value && " · " + m.value}
            </p>
          )}
          <small>
            Proposed by {m.actor} {m.reviewer && " · reviewed by " + m.reviewer}
          </small>
          <div className={s.targets}>
            {m.targets.map((k) => (
              <button
                key={k}
                disabled={k === step}
                onClick={() =>
                  visit({ project: p.id, view: "Execution", step: k })
                }
              >
                {team.steps[k][0]}
                {k !== step && <ArrowUpRight size={12} />}
              </button>
            ))}
          </div>
          {m.step !== step ? (
            <button
              className={css.inline}
              onClick={() =>
                visit({ view: "Execution", step: m.step, project: p.id })
              }
            >
              From {team.steps[m.step][0]} →
            </button>
          ) : (
            canReview &&
            !frozen && (
              <div className={css.buttons}>
                {m.status === "pending" && (
                  <>
                    <button
                      className="btn primary"
                      disabled={busy || dirty}
                      onClick={() => decide(m, "approve")}
                    >
                      Approve guidance #{m.id}
                    </button>
                    <button
                      className="btn"
                      disabled={busy || dirty}
                      onClick={() => decide(m, "reject")}
                    >
                      Decline guidance #{m.id}
                    </button>
                  </>
                )}
                {m.status === "approved" && (
                  <button
                    className="btn"
                    disabled={busy || dirty}
                    onClick={() => decide(m, "retire")}
                  >
                    Retire guidance #{m.id}
                  </button>
                )}
              </div>
            )
          )}
        </div>
      ))}
      {canWrite && !frozen && (
        <form
          className={css.form}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              values = new FormData(form);
            const ok = await send("expert/propose", {
              step,
              kind,
              text: values.get("text"),
              share: values.has("share"),
              ...(kind === "standard"
                ? { rule, value: values.get("value") ?? "" }
                : {}),
            });
            if (ok) {
              form.reset();
              select("method");
              setRule(textStep ? "include" : "confirm");
            }
          }}
        >
          <h3>Propose a new rule or method</h3>
          <label>
            Guidance type
            <select value={kind} onChange={(e) => select(e.target.value)}>
              <option value="method">Methodology</option>
              <option value="preference">Preference</option>
              <option value="correction">Correction</option>
              <option value="standard">Quality standard</option>
            </select>
          </label>
          <label>
            Specialist guidance
            <textarea
              required
              name="text"
              maxLength={600}
              placeholder="What should the team do, and why?"
            />
          </label>
          {kind === "standard" && (
            <>
              <div className={css.fields}>
                <label>
                  Draft test
                  <select
                    value={rule}
                    onChange={(e) => setRule(e.target.value)}
                  >
                    {Object.entries(tests)
                      .filter(([k]) => textStep || k === "confirm")
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                  </select>
                </label>
                {rule !== "confirm" && (
                  <label>
                    {rule === "length" ? "Character limit" : "Phrase"}
                    <input
                      name="value"
                      key={rule}
                      type={rule === "length" ? "number" : "text"}
                      required
                      maxLength={120}
                      min={1}
                      max={16000}
                    />
                  </label>
                )}
              </div>
              <small>
                Applies to saved versions of {team.steps[step][0]}.{" "}
                {rule === "confirm"
                  ? "A reviewer must confirm this standard before signing off."
                  : "Text matching ignores case. Failed rules block approval."}
              </small>
            </>
          )}
          {targets.length > 1 && (
            <label className={css.check}>
              <input name="share" type="checkbox" /> Share as context with{" "}
              {targets
                .slice(1)
                .map((k) => team.steps[k][0])
                .join(", ")}
            </label>
          )}
          <button className="btn primary" disabled={busy || dirty}>
            Propose guidance
          </button>
        </form>
      )}
    </div>
  );
}

export function ExpertDesk(props: Props) {
  const { desk, step, visit } = props;
  const { team, p, busy } = desk;
  const canDiscuss = team.identity.permissions.includes("team:discuss");
  const [opened, open] = useState(false);
  const [mode, setMode] = useState("discussion");
  const [data, setData] = useState<Consultation>();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [reload, retry] = useState(0);
  const path = "team/projects/" + p.id + "/expert/";
  const memory = (p.knowledge || []).filter((m) => m.targets.includes(step));
  const pending = memory.filter(
    (m) => m.step === step && m.status === "pending",
  ).length;
  const count = memory.filter((m) => m.status === "approved").length;
  useEffect(() => {
    if (!opened) return;
    let current = true;
    setError("");
    api
      .request(path + step + "?revision=" + p.revision)
      .then((result) => {
        if (current) setData(result);
      })
      .catch((e) => {
        if (current) setError(String(e));
      });
    return () => {
      current = false;
    };
  }, [opened, path, p.revision, step, reload]);
  const destinations: Record<
    string,
    "Evidence" | "Schedule" | "Commercial value"
  > = {
    evidence: "Evidence",
    schedule: "Schedule",
    commercial: "Commercial value",
  };
  function link(k: string) {
    if (destinations[k]) return visit({ view: destinations[k], project: p.id });
    visit({ view: "Execution", step: k, project: p.id });
  }
  async function ask(question?: string, model = false) {
    if (!data || working) return false;
    if (
      model &&
      !window.confirm(
        "Send this question, your last question and answer at this revision and relevant project excerpts, including current drafts and feedback, to the configured model? Charges may apply.",
      )
    )
      return false;
    if (
      !question &&
      !window.confirm(
        "Clear this step’s discussion for everyone? Approved guidance stays in the project.",
      )
    )
      return false;
    setWorking(true);
    setError("");
    try {
      const change = { step, revision: p.revision, cursor: data.cursor };
      if (question) {
        const result = await api.post(path + "ask", {
          ...change,
          question,
          provider: model ? "agent" : "local",
        });
        setData({ ...data, ...result });
      } else {
        await api.post(path + "clear", change);
        retry((n) => n + 1);
      }
      return true;
    } catch (e) {
      setError(String(e));
      return false;
    } finally {
      setWorking(false);
    }
  }
  return (
    <details
      className={s.expert}
      onToggle={(e) => {
        if (e.currentTarget.open) open(true);
      }}
    >
      <summary>
        <FocusStream />
        <Orbit size={18} />
        Expert guidance
        <small>
          {count} active
          {pending > 0 ? " · " + pending + " awaiting review" : ""}
        </small>
      </summary>
      <div className={s.inner}>
        {error && <p role="alert">{error}</p>}
        {!data && !error && <small>Gathering current evidence…</small>}
        {data && (
          <>
            <div className={s.advice}>
              <span className={css.index}>Suggested next step</span>
              <p>{data.recommendation || data.method}</p>
              {data.target !== step && (
                <button
                  className={css.inline}
                  onClick={() => link(data.target)}
                >
                  Open{" "}
                  {team.steps[data.target]?.[0] || destinations[data.target]} →
                </button>
              )}
            </div>
            {data.signals && (
              <ReviewSignals
                key={step + ":" + p.id}
                desk={desk}
                step={step}
                signals={data.signals}
                dirty={props.dirty}
                link={link}
              />
            )}
            <div className={s.modes}>
              <button
                className="btn"
                aria-pressed={mode === "discussion"}
                onClick={() => setMode("discussion")}
              >
                <MessageCircle size={15} /> Discussion
              </button>
              <button
                className="btn"
                aria-pressed={mode === "memory"}
                onClick={() => setMode("memory")}
              >
                <BookOpenCheck size={15} /> Expert memory
              </button>
            </div>
            <div hidden={mode !== "memory"}>
              <Memory {...props} targets={data.targets} />
            </div>
            <div hidden={mode !== "discussion"}>
              <div className={css.page}>
                <small>
                  {data.references} project records · Search uses local
                  evidence.{" "}
                  {team.ai
                    ? "Model answers are optional."
                    : "Model answers require a configured provider and administrator."}{" "}
                  Your team sees the latest 24 exchanges.
                </small>
                {props.dirty && (
                  <p role="status">
                    Answers refer to the saved version. Save your changes before
                    checking the new wording.
                  </p>
                )}
                {canDiscuss && (
                  <form
                    className={css.form}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget,
                        model =
                          (
                            e.nativeEvent as SubmitEvent
                          ).submitter?.getAttribute("value") === "model";
                      const question = String(
                        new FormData(form).get("question") || "",
                      ).trim();
                      if (question && (await ask(question, model)))
                        form.reset();
                    }}
                  >
                    <label>
                      Ask about this work
                      <textarea
                        name="question"
                        required
                        maxLength={800}
                        readOnly={working}
                        placeholder="Which audience is in the brief? What’s blocking this step?"
                      />
                    </label>
                    <div className={css.buttons}>
                      <button
                        className="btn primary"
                        disabled={busy || working}
                      >
                        Search project
                      </button>
                      {team.ai && (
                        <button
                          className="btn"
                          value="model"
                          disabled={busy || working}
                        >
                          Ask configured model
                        </button>
                      )}
                    </div>
                  </form>
                )}
                <div className={css.buttons}>
                  {canDiscuss && (
                    <>
                      <button
                        disabled={working || busy}
                        className={css.inline}
                        onClick={() => ask("What should happen next?")}
                      >
                        Next action
                      </button>
                      <button
                        disabled={working || busy}
                        className={css.inline}
                        onClick={() => ask("Which quality checks passed?")}
                      >
                        Check quality
                      </button>
                    </>
                  )}
                  {team.identity.role === "admin" && !!data.turns.length && (
                    <button
                      className={css.inline}
                      disabled={working}
                      onClick={() => ask()}
                    >
                      Clear discussion
                    </button>
                  )}
                </div>
                <div aria-live="polite" className={s.thread}>
                  {!data.turns.length && !working && (
                    <small>
                      Start a discussion about{" "}
                      {team.steps[step][0].toLowerCase()}. Check each answer
                      against its sources.
                    </small>
                  )}
                  {working && <p>Checking project records…</p>}
                  {[...data.turns].reverse().map((turn) => (
                    <article key={turn.id} className={s.reply}>
                      <small>
                        {turn.actor} · {when(turn.at)} ·{" "}
                        {turn.revision !== p.revision
                          ? "Earlier project revision "
                          : "r"}
                        {turn.revision}
                      </small>
                      <h3>{turn.question}</h3>
                      <span className={css.index}>
                        {turn.provider === "agent"
                          ? "Model suggestion · verify against sources"
                          : "Local project search"}
                      </span>
                      <pre>{turn.answer}</pre>
                      {turn.citations.length > 0 && (
                        <strong className={s.cited}>
                          <Quote size={14} />
                          {turn.citations.length} cited{" "}
                          {turn.citations.length === 1 ? "record" : "records"}
                        </strong>
                      )}
                      {turn.citations.map((r, i) => (
                        <blockquote key={r.ref + i}>
                          <small>
                            {r.kind} · {r.title}
                          </small>
                          <pre>{r.text}</pre>
                          {turn.revision === p.revision &&
                            (r.kind === "source" ? (
                              <button
                                className={css.inline}
                                onClick={() =>
                                  visit({ view: "Evidence", project: p.id })
                                }
                              >
                                Open evidence →
                              </button>
                            ) : (
                              r.step !== step && (
                                <button
                                  className={css.inline}
                                  onClick={() => link(r.step)}
                                >
                                  Open {team.steps[r.step][0]} →
                                </button>
                              )
                            ))}
                        </blockquote>
                      ))}
                      {!turn.answer.includes(turn.recommendation) && (
                        <p>{turn.recommendation}</p>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
        <button
          className={css.inline}
          disabled={working}
          onClick={() => retry((n) => n + 1)}
        >
          Reload discussion
        </button>
      </div>
    </details>
  );
}

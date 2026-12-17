"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import * as api from "../lib/client";
import { CreativeBriefPanel, DirectionSummary } from "./CreativeBriefPanel";
import {
  type Desk,
  type Connections,
  type CreativeBrief,
  when,
} from "../lib/team";
import {
  affected,
  nextStep,
  work,
  handoffFlow,
  type Visit,
} from "../lib/teamWork";
import { confirmTeamExit } from "./teamEdits";
import {
  SpecialistField,
  SpecialistPath,
  RevisionCompare,
} from "./SpecialistPath";
import { ArrowDown, FileText, ShieldCheck, History } from "lucide-react";
import s from "./Specialist.module.css";
import rec from "./Records.module.css";
import { Mail, Folder, ListChecks, Shield, ArrowRight } from "lucide-react";
import { StudioEconomics } from "./DecisionViews";
import { WebsiteProof } from "./WebsiteProof";
import { CreativeStudio, CopyExercise } from "./CreativeStudio";
import { ExpertDesk } from "./ExpertDesk";
import { WorkContext } from "./WorkContext";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

export function Execution(desk: Desk & { step?: string; visit: Visit }) {
  const { team, p, send, canWrite, canReview, busy, download, step, visit } =
    desk;
  const list = Object.keys(team.steps);
  const ready = list.filter(
    (k) => p.nodes[k].ready && p.nodes[k].state === "pending",
  );
  const key = step || nextStep(team, p).key;
  const item = useMemo(() => work(team, p, key), [team, p, key]);
  const flow = useMemo(() => handoffFlow(team, item), [team, item]);
  const documentRef = useRef<HTMLElement>(null);
  const reopens = affected(team, p, key);
  const node = p.nodes[key],
    v = node.versions.at(-1),
    [title, dept] = team.steps[key];
  const [draft, setDraft] = useState<string>();
  useEffect(() => setDraft(undefined), [key, p.id, v?.version]);
  const field = useRef<HTMLTextAreaElement>(null);
  const [mapStep, showMap] = useState("");
  const expanded = mapStep === key;
  const studio = ["brand", "creative", "seo", "copy"].includes(key);
  const showProof =
    key === "build" &&
    (["approved", "review"].includes(node.state) ||
      (team.identity.role === "demo" && !v && item.state === "blocked"));
  function updateDraft(text: string) {
    const editor = field.current;
    if (!editor || busy || !canWrite || !editable) return;
    editor.value = text;
    editor.form?.toggleAttribute(
      "data-team-edited",
      editor.value !== editor.defaultValue,
    );
    setDraft(text);
  }
  const dirty = draft !== undefined && draft !== v?.text;
  const lines = (draft ?? v?.text ?? "").trim().split(/\r?\n/);
  const pageDraft = key === "seo" || key === "copy";
  const issue = (line: string) => {
    if (!line?.trim()) return "Missing text";
    if (key === "seo") {
      const [title, ...description] = line.split("|");
      if (!title.trim() || !description.join("|").trim())
        return "Use title | description";
    }
    return "";
  };
  const invalid =
    pageDraft && (lines.length !== p.pages.length || lines.some(issue));
  const editable =
    [
      "scope",
      "brand",
      "position",
      "creative",
      "seo",
      "copy",
      "review",
    ].includes(key) &&
    ["review", "approved", "rejected"].includes(node.state) &&
    p.nodes.launch.state !== "approved";
  const standardsFailed = v?.quality?.some((q) => q.rule && !q.passed);
  const retry =
    ["failed", "blocked", "rejected"].includes(node.state) || node.expired;
  async function run(provider: string, single = false, brief?: CreativeBrief) {
    if (
      provider === "agent" &&
      !window.confirm(
        brief
          ? "Send the creative brief, selected project excerpts, approved guidance and dependencies for one " +
              title +
              " draft? Charges may apply."
          : "Send selected project excerpts, approved guidance and approved dependencies to the configured model provider? Charges may apply.",
      )
    )
      return;
    if (!confirmTeamExit()) return;
    await send("run", {
      provider,
      ...(brief ? { creative_brief: brief } : {}),
      ...(single ? (retry ? { retry: key } : { step: key }) : {}),
    });
  }
  return (
    <div className={s.studio} data-art={studio || showProof}>
      <header className={s.hero}>
        <SpecialistField
          desk={desk}
          key={key}
          item={item}
          flow={flow}
          visit={visit}
          compact={(studio || showProof) && !expanded}
          expanded={expanded}
        >
          <div className={s.line}>
            <button onClick={() => visit({ view: "My Work", project: p.id })}>
              ← My Work
            </button>
            <span>
              {p.name} · revision {p.revision}
            </span>
          </div>
          <div className={css.bar}>
            <div>
              <Kicker>{item.practice?.name ?? dept}</Kicker>
              <h2>{title}</h2>
            </div>
            {v && node.state === "review" ? (
              <button
                type="button"
                className={s.signal}
                data-state={item.state}
                aria-label={
                  "Jump to " + title + " v" + v.version + " · " + item.status
                }
                onClick={() => {
                  documentRef.current?.focus({ preventScroll: true });
                  documentRef.current?.scrollIntoView({ block: "start" });
                }}
              >
                <i />
                {item.status} · v{v.version} <ArrowDown size={14} />
              </button>
            ) : (
              <div className={s.signal} data-state={item.state}>
                <i />
                {item.status}
                {v && node.state !== "pending" && node.state !== "rejected"
                  ? " · v" + v.version
                  : ""}
              </div>
            )}
          </div>
          <small>{item.practice?.method}</small>
          {(studio || showProof) && (
            <button
              className={s.revealMap}
              onClick={() => showMap(expanded ? "" : key)}
              aria-expanded={expanded}
            >
              {expanded ? (
                "Hide dependency map"
              ) : (
                <>
                  Show dependency map
                  <span>
                    {item.blockers.length
                      ? item.blockers.length +
                        (item.blockers.length === 1
                          ? " input needed"
                          : " inputs needed")
                      : flow.outputs.length +
                        (flow.outputs.length === 1 ? " handoff" : " handoffs")}
                  </span>
                </>
              )}
            </button>
          )}
        </SpecialistField>
        <SpecialistPath desk={desk} selected={key} visit={visit} />
      </header>
      {showProof && <WebsiteProof desk={desk} visit={visit} />}
      {studio &&
        v &&
        ["review", "approved", "blocked", "rejected"].includes(node.state) && (
          <>
            <StudioEconomics
              key={p.id + ":" + key + ":" + p.revision}
              p={p}
              visit={visit}
              department={dept}
            />
            <CreativeStudio
              key={"studio:" + key + ":" + p.id + ":" + v.version + node.state}
              desk={desk}
              step={key}
              text={draft ?? v.text}
              write={editable && canWrite ? updateDraft : undefined}
            />
          </>
        )}
      {team.identity.role === "demo" &&
        key === "copy" &&
        !v &&
        item.state === "blocked" && <CopyExercise key={p.id} />}
      {studio && dirty && (
        <div className={s.draftJump}>
          <span role="status">Draft changed · Review before saving</span>
          <button
            className="btn"
            type="button"
            onClick={() => {
              field.current?.focus({ preventScroll: true });
              field.current?.scrollIntoView({ block: "center" });
            }}
          >
            Review edits <ArrowRight size={14} />
          </button>
        </div>
      )}
      <div
        className={s.split}
        key={"review:" + key + ":" + p.id + ":" + v?.version + node.state}
      >
        <aside className={s.tools}>
          <ExpertDesk desk={desk} step={key} visit={visit} dirty={dirty} />
          <WorkContext w={item} desk={desk} visit={visit} reference />
          <div className={s.batch}>
            <Kicker>Project tools</Kicker>
            <div className={css.buttons}>
              {canWrite && ready.length > 0 && (
                <button
                  className="btn primary"
                  disabled={busy || dirty}
                  onClick={() => run("local")}
                >
                  Run ready steps ({ready.length})
                </button>
              )}
              {team.ai &&
                ready.some((k) =>
                  [
                    "scope",
                    "brand",
                    "position",
                    "creative",
                    "seo",
                    "copy",
                  ].includes(k),
                ) && (
                  <button
                    className="btn"
                    disabled={busy || dirty}
                    onClick={() => run("agent")}
                  >
                    Use configured model
                  </button>
                )}
              {["review", "approved"].includes(p.nodes.build.state) && (
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() =>
                    download(
                      "site?revision=" + p.revision,
                      "website-r" + p.revision + ".zip",
                    )
                  }
                >
                  Download{" "}
                  {p.nodes.launch.state === "approved" ? "release" : "preview"}{" "}
                  ZIP
                </button>
              )}
            </div>
            <p>
              {busy
                ? "Updating the project…"
                : ready.length
                  ? "Ready · " +
                    ready.map((k) => team.steps[k][0]).join(" / ") +
                    "."
                  : p.nodes.launch.state === "approved"
                    ? "Release authorised. Nothing was deployed."
                    : item.state === "qa" || item.state === "failed"
                      ? "Resolve the failed check below to continue."
                      : "Review saved versions to unlock the next work."}{" "}
              Local drafts use templates.{" "}
              {team.ai
                ? "Configured model use is optional."
                : "Model drafts require an enabled provider and administrator access."}{" "}
              Each approval is manual.
            </p>
          </div>
        </aside>
        <section
          className={s.document}
          ref={documentRef}
          tabIndex={-1}
          aria-label={title + " work surface"}
        >
          <WorkContext w={item} desk={desk} visit={visit} />
          {(!v || node.state === "pending") && (
            <div className={s.empty} data-study={studio ? key : undefined}>
              <FileText size={24} />
              {pageDraft && (
                <div className={s.plan} aria-label="Planned pages">
                  {p.pages.map((page, i) => (
                    <div key={i}>
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {page}
                    </div>
                  ))}
                </div>
              )}
              <h3>
                {item.state === "ready"
                  ? "Ready to prepare"
                  : "Delivery requirements"}
              </h3>
              <p>{item.practice?.method}</p>
              <p>{item.practice?.standard}</p>
            </div>
          )}
          {canWrite && item.state === "ready" && (
            <button
              className="btn primary"
              disabled={busy}
              onClick={() => run("local", true)}
            >
              {key === "qa"
                ? "Run website checks"
                : key === "build"
                  ? "Build preview ZIP"
                  : "Prepare " + title}
            </button>
          )}
          {team.ai &&
            canWrite &&
            studio &&
            (item.state === "ready" || retry) && (
              <CreativeBriefPanel
                key={key}
                title={title}
                pages={pageDraft}
                disabled={busy || dirty}
                run={(brief) => void run("agent", true, brief)}
              />
            )}
          {node.error && <p role="alert">{node.error}</p>}
          {v &&
            ["review", "approved", "blocked", "rejected"].includes(
              node.state,
            ) && (
              <>
                <div className={s.meta}>
                  <span>
                    <FileText size={15} /> Version {v.version} · {v.provider}
                  </span>
                  <small>
                    {when(v.at)} · {v.actor}
                  </small>
                </div>
                {v.creative_brief && (
                  <DirectionSummary brief={v.creative_brief} />
                )}
                {editable && canWrite ? (
                  <form
                    className={css.form + " " + css.editor}
                    onReset={() => setDraft(undefined)}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void send("edit", {
                        step: key,
                        text: new FormData(e.currentTarget).get("draft"),
                      });
                    }}
                  >
                    {pageDraft && (
                      <p>
                        One{" "}
                        {key === "seo" ? "title | description" : "line of copy"}{" "}
                        per page · {p.pages.join(" / ")}
                      </p>
                    )}
                    <label>
                      Editable draft
                      <textarea
                        ref={field}
                        name="draft"
                        required
                        maxLength={16000}
                        onChange={(e) => setDraft(e.currentTarget.value)}
                        aria-invalid={invalid}
                        readOnly={busy}
                        defaultValue={v.text}
                      />
                    </label>
                    <div className={s.line}>
                      <span>
                        {
                          (draft ?? v.text).trim().split(/\s+/).filter(Boolean)
                            .length
                        }{" "}
                        words
                      </span>
                      <span>
                        {dirty ? "Unsaved edits" : "Saved · v" + v.version}
                      </span>
                    </div>
                    {pageDraft && (
                      <details open={invalid || undefined}>
                        <summary>
                          {invalid ? "Check formatting" : "Page breakdown"} ·{" "}
                          {lines.length} lines for {p.pages.length} pages
                        </summary>
                        {p.pages.map((page, i) => (
                          <p key={page}>
                            <strong>
                              {i + 1}. {page}
                            </strong>{" "}
                            ·{" "}
                            {issue(lines[i]) ||
                              (key === "seo"
                                ? lines[i].split("|")[0].trim()
                                : lines[i].trim().split(/\s+/).length +
                                  " words")}
                          </p>
                        ))}
                        {lines.length > p.pages.length && (
                          <p>Remove extra lines after the final page.</p>
                        )}
                      </details>
                    )}
                    <small>
                      Saving opens a new review.{" "}
                      {reopens.length
                        ? "Reopens " + reopens.join(", ") + "."
                        : "No downstream drafts will reopen."}{" "}
                      Save or undo edits before approval.
                    </small>
                    {(draft?.length ?? 0) > 16000 && (
                      <p role="alert">
                        Shorten the draft to 16,000 characters before saving.
                      </p>
                    )}
                    {dirty && (
                      <button className="btn" type="reset">
                        Undo edits
                      </button>
                    )}
                    <button
                      className="btn"
                      disabled={
                        busy ||
                        !dirty ||
                        invalid ||
                        (draft?.length ?? 0) > 16000
                      }
                    >
                      Save new version
                    </button>
                  </form>
                ) : (
                  <pre>{v.text}</pre>
                )}
                <RevisionCompare
                  previous={dirty ? v.text : node.versions.at(-2)?.text}
                  current={draft ?? v.text}
                  version={v.version}
                  dirty={dirty}
                />
                {v.quality && (
                  <details
                    className={s.quality + " " + css.checks}
                    open={standardsFailed || undefined}
                  >
                    <summary>
                      Quality checks ·{" "}
                      {v.quality.filter((q) => q.passed).length}/
                      {v.quality.length} passed
                    </summary>
                    <small>
                      Saved v{v.version} ·{" "}
                      {dirty
                        ? "Save your edits to run checks again."
                        : "Advisory checks require human judgement."}
                    </small>
                    {v.quality.map((q, i) => (
                      <p
                        key={i}
                        data-check={
                          q.passed ? "pass" : q.rule ? "blocked" : "advisory"
                        }
                      >
                        {q.passed
                          ? "Pass"
                          : q.rule
                            ? "Approval blocked"
                            : "Check manually"}{" "}
                        · {q.label}
                        {q.rule ? " · standard #" + q.rule : " · advisory"}
                      </p>
                    ))}
                    {standardsFailed && (
                      <p>
                        Correct the draft and save a new version before
                        approval.
                      </p>
                    )}
                  </details>
                )}
                {v.decision && (
                  <p>
                    {v.decision} · {v.reviewer} {v.note}
                  </p>
                )}
                {canReview && node.state === "review" && (
                  <form
                    className={css.form + " " + css.approval}
                    aria-label={"Approval · " + title}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const decision = (
                        e.nativeEvent as SubmitEvent
                      ).submitter?.getAttribute("value");
                      void send("review", {
                        step: key,
                        version: v.version,
                        decision,
                        note: f.get("note"),
                        checks: f.getAll("check"),
                      });
                    }}
                  >
                    <div className={s.meta}>
                      <h3>
                        <ShieldCheck size={19} /> Review v{v.version}
                      </h3>
                      <small>Human decision</small>
                    </div>
                    <p>{item.practice?.standard}</p>
                    <label>
                      Reviewer note
                      <input
                        type="text"
                        name="note"
                        placeholder="Required for rejection"
                        maxLength={1000}
                      />
                    </label>
                    {v.review_standards?.map((rule) => (
                      <label key={rule.id} className={css.check}>
                        <input
                          type="checkbox"
                          name="check"
                          value={"standard:" + rule.id}
                          required
                        />{" "}
                        Confirm standard #{rule.id} · {rule.label}
                      </label>
                    ))}
                    {key === "launch" &&
                      [
                        ["client", "Client accepted this version"],
                        ["rights", "Rights and privacy reviewed"],
                        [
                          "technical",
                          "Hosting, form routing, backups and rollback reviewed",
                        ],
                      ].map(([value, label]) => (
                        <label className={css.check} key={value}>
                          <input
                            type="checkbox"
                            name="check"
                            value={value}
                            required
                          />{" "}
                          {label}
                        </label>
                      ))}
                    <details>
                      <summary>Saved version {v.version} for approval</summary>
                      <pre>{v.text}</pre>
                    </details>
                    <div className={css.buttons}>
                      <button
                        className="btn primary"
                        disabled={busy || dirty || standardsFailed}
                        value="approve"
                      >
                        Approve {title} v{v.version}
                      </button>
                      <button
                        className="btn"
                        formNoValidate
                        disabled={busy || dirty}
                        value="reject"
                      >
                        Reject
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          {canWrite && retry && (
            <button
              className="btn"
              disabled={busy || dirty}
              onClick={() => run("local", true)}
            >
              Retry {title}
            </button>
          )}
          {node.state === "running" && !node.expired && (
            <p>
              Running on the server. An interrupted attempt can be reclaimed
              after 150 seconds.
            </p>
          )}
          {node.versions.length > 0 && (
            <h3 className={s.history}>
              <History size={17} /> Version &amp; review history
            </h3>
          )}
          {[...node.versions].reverse().map((d) => (
            <details key={d.version} className={css.receipt}>
              <summary>
                v{d.version} · {d.decision || "awaiting review"} · {when(d.at)}
              </summary>
              <p>
                {d.actor} · {d.provider} · {node.attempts} total attempts
              </p>
              <p>
                Inputs ·{" "}
                {Object.entries({ ...d.inputs, ...d.sources })
                  .map(([k, n]) => k + " v" + n)
                  .join(", ") || "Project setup"}
              </p>
              {d.creative_brief && (
                <DirectionSummary brief={d.creative_brief} />
              )}
              {d.guidance?.length ? (
                <p>Guidance · {d.guidance.map((id) => "#" + id).join(", ")}</p>
              ) : null}
              {d.quality?.map((q, i) => (
                <p key={i}>
                  {q.passed ? "Pass" : "Check"} · {q.label}
                </p>
              ))}
              {d.review_standards?.map((rule) => (
                <p key={rule.id}>
                  {d.checks?.includes("standard:" + rule.id)
                    ? "Confirmed"
                    : "Unconfirmed"}{" "}
                  · {rule.label}
                </p>
              ))}
              <pre>{d.text}</pre>
              <p>
                {d.reviewer} {d.note}
              </p>
            </details>
          ))}
        </section>
      </div>
    </div>
  );
}

export function Accounts() {
  const [data, setData] = useState<Connections>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function update() {
    try {
      setData(await api.request("team/connections"));
    } catch (e) {
      setError(String(e));
    }
  }
  useEffect(() => {
    void update();
  }, []);
  async function action(service: string, op: string) {
    setError("");
    setBusy(true);
    try {
      if (op === "start" && api.server !== location.origin)
        throw Error(
          "Open MONOLITH and the API on the same HTTPS origin for OAuth.",
        );
      const result = await api.post(
        "team/connections/" + service + "/" + op,
        {},
      );
      if (op === "start") location.assign(result.url);
    } catch (e) {
      setError(String(e));
    } finally {
      await update();
      setBusy(false);
    }
  }
  return (
    <section className={css.surface + " " + rec.links}>
      <Kicker>Administrator · account access</Kicker>
      <h2>Connected accounts</h2>
      <p>
        Sync reads a limited metadata snapshot. Disconnect removes local access.
        Revoke the grant separately with the provider.
      </p>
      {!data && !error && <p role="status">Checking account access…</p>}
      {error && (
        <p role="alert">
          {error}{" "}
          <button
            className={css.inline}
            onClick={() => {
              setError("");
              void update();
            }}
          >
            Retry connection status
          </button>
        </p>
      )}
      {Object.entries(data || {}).map(([k, s]) => (
        <div key={k} className={rec.service} data-connected={s.connected}>
          <div className={css.bar}>
            <h3>
              {k === "gmail" ? (
                <Mail size={19} />
              ) : k === "drive" ? (
                <Folder size={19} />
              ) : (
                <ListChecks size={19} />
              )}
              {{ gmail: "Gmail", drive: "Google Drive", asana: "Asana" }[k]}
            </h3>
            <div className={css.buttons}>
              {s.connected ? (
                <>
                  <button
                    disabled={busy}
                    className="btn"
                    onClick={() => action(k, "sync")}
                  >
                    Sync {k}
                  </button>
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => action(k, "disconnect")}
                  >
                    Disconnect
                  </button>
                </>
              ) : (
                <button
                  className="btn"
                  disabled={!s.configured || busy}
                  onClick={() => action(k, "start")}
                >
                  Connect {k}
                </button>
              )}
            </div>
          </div>
          <p className={rec.state}>
            {s.connected
              ? "Connected " + when(s.at)
              : s.configured
                ? "Ready for consent"
                : "OAuth configuration needed"}{" "}
          </p>
          <details>
            <summary>Authorised scope requested</summary>
            <p>{s.scopes}</p>
          </details>
          {s.error && <p role="alert">{s.error}</p>}
          {s.sync && (
            <details>
              <summary>
                {Object.keys(s.sync.items).length} synced records ·{" "}
                {when(s.sync.at)}
              </summary>
              {Object.entries(s.sync.items).map(([id, name]) => (
                <p key={id}>
                  {name} · {id}
                </p>
              ))}
            </details>
          )}
        </div>
      ))}
    </section>
  );
}

export function Actions({ team, p, send, canReview, canWrite, busy }: Desk) {
  const [service, setService] = useState("gmail");
  const approved = Object.keys(p.nodes).filter(
    (k) =>
      p.nodes[k].state === "approved" &&
      (service !== "gmail" || k === "review"),
  );
  return (
    <section className={css.surface + " " + rec.links}>
      <Kicker>External actions · {p.name}</Kicker>
      <h2>Delivery approvals</h2>
      <div className={rec.route}>
        <span>
          <FileText size={17} /> Saved version
        </span>
        <ArrowRight size={16} />
        <span>
          <Shield size={17} /> Second reviewer
        </span>
        <ArrowRight size={16} />
        <span>
          <Mail size={17} /> External delivery
        </span>
      </div>
      {["demo", "guest"].includes(team.identity.role) && (
        <p className={css.notice}>
          This fictional workspace is isolated. You can review deliverables in
          Execution. No connected accounts or external actions are available.
        </p>
      )}
      {!Object.keys(p.proposals ?? {}).length && (
        <small>No delivery proposals for this project.</small>
      )}
      <p>
        Each proposal freezes the exact text and destination. A different
        approver must authorise delivery. Gmail requires approved client
        communication.
      </p>
      {canWrite && !["demo", "guest"].includes(team.identity.role) && (
        <form
          key={p.revision}
          className={css.form}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void send("proposals", {
              service,
              step: f.get("step"),
              title: f.get("title"),
              target: f.get("target"),
            });
          }}
        >
          <label>
            Destination service
            <select
              value={service}
              onChange={(e) => setService(e.target.value)}
            >
              <option value="gmail">Gmail message</option>
              <option value="drive">Drive text file</option>
              <option value="asana">Asana task</option>
            </select>
          </label>
          {!approved.length && (
            <p role="status">
              {service === "gmail"
                ? "Approve a client communication in Execution first."
                : "Approve a deliverable before preparing this proposal."}
            </p>
          )}
          <label>
            Approved text
            <select name="step" required>
              {approved.map((k) => (
                <option key={k} value={k}>
                  {team.steps[k][0]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {service === "gmail"
              ? "Recipient address"
              : service === "drive"
                ? "Drive folder ID"
                : "Asana project ID"}
            <input key={service} name="target" type="text" required />
          </label>
          <label>
            Subject or title
            <input type="text" name="title" required />
          </label>
          <button className="btn" disabled={busy || !approved.length}>
            Propose action
          </button>
        </form>
      )}
      {Object.entries(p.proposals || {}).map(([key, item]) => (
        <div key={key} className={css.receipt}>
          <Kicker>
            {item.service} · {item.state} · {item.author}
          </Kicker>
          <h3>{item.title}</h3>
          <p>
            {item.target} · {item.step} v{item.version}
          </p>
          <pre>{item.body}</pre>
          <p>
            {item.reviewer} {item.receipt}
          </p>
          {item.state === "pending" && canReview && (
            <div className={css.buttons}>
              <button
                className="btn primary"
                disabled={busy || item.author === team.identity.actor}
                onClick={() => {
                  if (
                    window.confirm(
                      "Send this exact content to " +
                        item.target +
                        " via " +
                        item.service +
                        " now?",
                    )
                  )
                    void send("proposals/" + key, { approve: true });
                }}
              >
                Approve &amp; send now
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() => send("proposals/" + key, { approve: false })}
              >
                Decline
              </button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

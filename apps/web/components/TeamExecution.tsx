"use client";
import { useEffect, useState } from "react";
import * as api from "../lib/client";
import { type Desk, type Connections, when } from "../lib/team";
import { affected, nextStep, work, type Visit } from "../lib/teamWork";
import { WorkContext } from "./WorkContext";
import { Kicker } from "./UI";
import css from "./Executive.module.css";

export function Execution(desk: Desk & { step?: string; visit: Visit }) {
  const { team, p, send, canWrite, canReview, busy, download, step, visit } =
    desk;
  const pick = (key: string) =>
    visit({ project: p.id, view: "Execution", step: key || undefined });
  const list = Object.keys(team.steps);
  const ready = list.filter(
    (k) => p.nodes[k].ready && p.nodes[k].state === "pending",
  );
  const key = step || nextStep(team, p).key;
  const item = work(team, p, key);
  const reopens = affected(team, p, key);
  const node = p.nodes[key],
    v = node.versions.at(-1),
    [title, dept] = team.steps[key];
  const [dirty, setDirty] = useState(false);
  useEffect(() => setDirty(false), [key, v?.version]);
  useEffect(() => {
    if (!dirty) return;
    const stop = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [dirty]);
  const safeVisit: Visit = (target) => {
    if (!dirty || window.confirm("Discard your unsaved draft edits?"))
      visit(target);
  };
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
  const retry =
    ["failed", "blocked", "rejected"].includes(node.state) || node.expired;
  async function run(provider: string, single = false) {
    if (
      provider === "agent" &&
      !window.confirm(
        "Send selected project excerpts and approved dependencies to the configured model provider? Charges may apply.",
      )
    )
      return;
    if (
      (await send("run", {
        provider,
        ...(single ? (retry ? { retry: key } : { step: key }) : {}),
      })) &&
      !single &&
      step
    )
      pick("");
  }
  return (
    <div className={css.page}>
      <section className={css.guide}>
        <div className={css.bar}>
          <Kicker>Execution · revision {p.revision}</Kicker>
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
                  disabled={busy}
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
        </div>
        <p>
          {busy
            ? "Saving work or running agents…"
            : ready.length
              ? "Ready together · " +
                ready.map((k) => team.steps[k][0]).join(" / ")
              : p.nodes.launch.state === "approved"
                ? "Release authorised. Nothing was deployed."
                : "Review the current versions to unlock dependent work."}{" "}
          Local drafts use deterministic templates.{" "}
          {team.ai
            ? "Configured model use is optional."
            : "Model drafts require an enabled provider and administrator access."}{" "}
          Every gate requires a human decision.
        </p>
      </section>
      <div className={css.desk + " " + css.production}>
        <section className={css.surface}>
          <Kicker>
            Intake to launch ·{" "}
            {list.filter((k) => p.nodes[k].state === "approved").length}/
            {list.length}
          </Kicker>
          <button
            className={css.inline}
            onClick={() => safeVisit({ view: "My Work", project: p.id })}
          >
            ← My Work
          </button>
          <div className={css.list}>
            {list.map((k) => (
              <button
                key={k}
                aria-pressed={key === k}
                onClick={() => safeVisit(work(team, p, k).target)}
              >
                {team.steps[k][0]}
                <small>{work(team, p, k).status}</small>
              </button>
            ))}
          </div>
        </section>
        <section
          className={css.surface}
          key={key + ":" + v?.version + node.state}
        >
          <Kicker>
            {dept} · {item.status} · {node.attempts} attempts
          </Kicker>
          <h2>{title}</h2>
          <WorkContext w={item} desk={desk} visit={safeVisit} />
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
          {node.error && <p role="alert">{node.error}</p>}
          {v &&
            ["review", "approved", "blocked", "rejected"].includes(
              node.state,
            ) && (
              <>
                <small>
                  Version {v.version} · {v.provider} · {when(v.at)} · {v.actor}
                </small>
                {editable && canWrite ? (
                  <form
                    className={css.form}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void send("edit", {
                        step: key,
                        text: new FormData(e.currentTarget).get("draft"),
                      });
                    }}
                  >
                    {(key === "seo" || key === "copy") && (
                      <p>
                        One{" "}
                        {key === "seo" ? "title | description" : "line of copy"}{" "}
                        per page · {p.pages.join(" / ")}
                      </p>
                    )}
                    <label>
                      Editable draft
                      <textarea
                        name="draft"
                        required
                        maxLength={16000}
                        onChange={(e) =>
                          setDirty(e.currentTarget.value !== v.text)
                        }
                        defaultValue={v.text}
                      />
                    </label>
                    <small>
                      Saving opens a new review.{" "}
                      {reopens.length
                        ? "Reopens " + reopens.join(", ") + "."
                        : "No downstream drafts will reopen."}{" "}
                      Save or undo edits before approval.
                    </small>
                    {dirty && (
                      <button
                        className="btn"
                        type="reset"
                        onClick={() => setDirty(false)}
                      >
                        Undo edits
                      </button>
                    )}
                    <button className="btn" disabled={busy || !dirty}>
                      Save new version
                    </button>
                  </form>
                ) : (
                  <pre>{v.text}</pre>
                )}
                {v.decision && (
                  <p>
                    {v.decision} · {v.reviewer} {v.note}
                  </p>
                )}
                {canReview && node.state === "review" && (
                  <form
                    className={css.form}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const decision = (
                        e.nativeEvent as SubmitEvent
                      ).submitter?.getAttribute("value");
                      if (
                        await send("review", {
                          step: key,
                          version: v.version,
                          decision,
                          note: f.get("note"),
                          checks: f.getAll("check"),
                        })
                      )
                        if (step && decision === "approve") pick("");
                    }}
                  >
                    <label>
                      Reviewer note
                      <input
                        type="text"
                        name="note"
                        placeholder="Required for rejection"
                        maxLength={1000}
                      />
                    </label>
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
                        disabled={busy || dirty}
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
          {[...node.versions].reverse().map((d) => (
            <details key={d.version} className={css.receipt}>
              <summary>
                v{d.version} · {d.decision || "awaiting review"} · {when(d.at)}
              </summary>
              <p>
                Inputs ·{" "}
                {Object.entries({ ...d.inputs, ...d.sources })
                  .map(([k, n]) => k + " v" + n)
                  .join(", ") || "Project setup"}
              </p>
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
    <section className={css.surface}>
      <Kicker>Administrator · account access</Kicker>
      <h2>Connected accounts</h2>
      <p>
        Sync reads a limited metadata snapshot. Disconnect removes local access.
        Revoke the grant separately with the provider.
      </p>
      {error && <p role="alert">{error}</p>}
      {Object.entries(data || {}).map(([k, s]) => (
        <div key={k} className={css.receipt}>
          <div className={css.bar}>
            <h3>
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
          <p>
            {s.connected
              ? "Connected " + when(s.at)
              : s.configured
                ? "Ready for consent"
                : "OAuth configuration needed"}{" "}
            · {s.scopes}
          </p>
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
    <section className={css.surface}>
      <Kicker>External actions · {p.name}</Kicker>
      <h2>Delivery approvals</h2>
      <p>
        Each proposal freezes the exact text and destination. A different
        approver must authorise delivery. Gmail requires approved client
        communication.
      </p>
      {canWrite && team.identity.role !== "demo" && (
        <form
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
            <input name="target" type="text" required />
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

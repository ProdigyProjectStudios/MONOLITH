"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MyWork } from "./MyWork";
import { ProjectProgress } from "./TeamPriorities";
import {
  ranked as rankProjects,
  readTarget,
  writeTarget,
  type Target,
  type Visit,
  type View,
} from "../lib/teamWork";
import { Route } from "lucide-react";
import * as api from "../lib/client";
import {
  type Team,
  type Desk,
  type Project,
  readTeam,
  postTeam,
  when,
  currency,
} from "../lib/team";
import { Kicker } from "./UI";
import { WorkspaceStage } from "./WorkspaceMotion";
import { Field } from "./ExecutiveField";
import { CommercialView } from "./TeamCommercial";
import { Execution, Actions, Accounts } from "./TeamExecution";
import skin from "./Overview.module.css";
import atlas from "./HandoffAtlas.module.css";
import css from "./Executive.module.css";

const files = (
  <label>
    Materials · up to six documents, 4 MiB each
    <input
      type="file"
      name="files"
      multiple
      required
      accept=".docx,.pdf,.txt,.md,.csv,.srt,.vtt,.json"
    />
  </label>
);
function Portfolio({
  desk,
  select,
  visit,
  go,
}: {
  go: Visit;
  desk: Desk;
  select: (id: string) => void;
  visit: (tab: View) => void;
}) {
  const { team, p } = desk;
  const plans = team.schedule.plans,
    plan = plans[p.id];
  const ranked = rankProjects(team);
  const names = Object.keys(p.budget.rates);
  const [picked, pick] = useState("Delivery");
  const work = plan.tasks.filter((t) => t.department === picked);
  const systems = names.map((name) => {
    const count = plan.tasks
      .filter((t) => t.department === name)
      .reduce((a, t) => a + t.hours, 0);
    return { name, id: name, count, detail: count + " active h" };
  });
  const links = new Map<
    string,
    { source: string; target: string; id: string; count: number }
  >();
  for (const [, target, , deps] of Object.values(team.steps)) {
    for (const d of deps) {
      const source = team.steps[d][1],
        id = source + "/" + target;
      if (source === target) continue;
      links.set(id, {
        source,
        target,
        id,
        count: (links.get(id)?.count ?? 0) + 1,
      });
    }
  }
  return (
    <>
      <ProjectProgress team={team} p={p} visit={go} />
      <Field
        label="Team capacity"
        title={p.name}
        systems={systems}
        links={[...links.values()]}
        selected={picked}
        choose={pick}
        unit="active h"
        metrics={[
          [plan.delivered ? "Authorised" : "Forecast release", plan.eta],
          ["Work remaining", plan.hours + " h"],
          ["Forecast profit", currency(p.commercial.forecast.profit)],
        ]}
        index={
          <>
            <header>
              <div className={atlas.eyeline}>
                <Route size={16} /> Shared portfolio
              </div>
              <h2>Delivery priorities</h2>
              <p>By release date against deadline</p>
            </header>
            <div className={atlas.list + " " + css.priorities}>
              {ranked.map((item, i) => (
                <button
                  key={item.id}
                  aria-pressed={p.id === item.id}
                  onClick={() => select(item.id)}
                >
                  <span>
                    {i + 1} · {item.name}
                  </span>
                  <b>
                    {plans[item.id].late > 0 ? "+" : ""}
                    {plans[item.id].late}d
                  </b>
                </button>
              ))}
            </div>
            <div className={css.focus}>
              <p>
                {p.owner} · requested {p.deadline}
              </p>
              <button className="btn" onClick={() => visit("Commercial value")}>
                Commercial value
              </button>
              <button
                className="btn primary"
                onClick={() => visit("Execution")}
              >
                Review production
              </button>
            </div>
          </>
        }
      >
        <div className={css.bar}>
          <span>
            <strong>{picked}</strong> ·{" "}
            {work.length
              ? work.map((t) => team.steps[t.step][0]).join(" / ")
              : "No remaining work"}
          </span>
          {work.length > 0 && (
            <button
              className="btn primary"
              onClick={() =>
                go({ view: "Execution", step: work[0].step, project: p.id })
              }
            >
              Open {team.steps[work[0].step][0]}
            </button>
          )}
          <button className="btn" onClick={() => visit("Schedule")}>
            Inspect schedule
          </button>
        </div>
      </Field>
    </>
  );
}

function Schedule({
  team,
  p,
  save,
  busy,
  go,
}: {
  go: Visit;
  team: Team;
  p: Project;
  save: (data: Record<string, unknown>) => void;
  busy: boolean;
}) {
  const capacity = team.capacity;
  const plan = team.schedule.plans[p.id];
  const [pool, setPool] = useState(Object.entries(capacity.people));
  return (
    <div className={css.split}>
      <section className={css.surface}>
        <Kicker>
          {p.owner} · requested {p.deadline}
        </Kicker>
        <h2>
          {p.name} · {plan.eta}
        </h2>
        <p className={css.forecast} data-risk={plan.late > 0}>
          {plan.late > 0
            ? plan.late + " calendar days late"
            : -plan.late + " days of buffer"}
        </p>
        {p.after && (
          <p>
            Build follows release of{" "}
            {team.projects.find((x) => x.id === p.after)?.name}.
          </p>
        )}
        <div className={css.table}>
          <table>
            <thead>
              <tr>
                <th>Remaining step</th>
                <th>Capacity pool</th>
                <th>Extra weekdays</th>
                <th>Active</th>
                <th>Starts</th>
                <th>Through review</th>
              </tr>
            </thead>
            <tbody>
              {plan.tasks.map((t) => (
                <tr key={t.step}>
                  <td>
                    <button
                      className={css.inline}
                      onClick={() =>
                        go({ view: "Execution", project: p.id, step: t.step })
                      }
                    >
                      {team.steps[t.step][0]} →
                    </button>
                  </td>
                  <td>{t.owner}</td>
                  <td>{t.capacity_wait}</td>
                  <td>{t.hours} h</td>
                  <td>{t.start}</td>
                  <td>{t.finish}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Weekdays from today in UTC. Earlier deadlines and their prerequisites
          take priority. Extra weekdays show the effect of other bookings on
          each task, excluding review time. An assigned contributor is reserved
          when their account name matches a pool member. Otherwise the forecast
          uses the available person who can finish soonest, with lighter
          workloads breaking ties. The pool assumes interchangeable staff, no
          holidays and one working-day boundary between dependent tasks. Each
          open review reserves the full window without using labour hours.
        </p>
      </section>
      <section className={css.surface}>
        <Kicker>All projects · shared hours</Kicker>
        <h2>Team workload</h2>
        {Object.entries(team.schedule.loads).map(([name, value]) => (
          <div className={css.receipt} key={name}>
            {name} · {value} h planned · {capacity.people[name]} h/day
          </div>
        ))}
        {team.identity.role === "admin" ? (
          <form
            className={css.form}
            onSubmit={(e) => {
              e.preventDefault();
              save({
                revision: capacity.revision,
                review_days: Number(
                  new FormData(e.currentTarget).get("review"),
                ),
                people: Object.fromEntries(pool),
              });
            }}
          >
            {pool.map(([name, value], i) => (
              <div className={css.fields} key={i}>
                <label>
                  Team member
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) =>
                      setPool(
                        pool.map((v, j) =>
                          j === i ? [e.target.value, value] : v,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Hours / day
                  <input
                    type="number"
                    required
                    min="1"
                    max="12"
                    value={value || ""}
                    onChange={(e) =>
                      setPool(
                        pool.map((v, j) =>
                          j === i ? [name, Number(e.target.value)] : v,
                        ),
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  className="btn"
                  disabled={pool.length === 1}
                  onClick={() => setPool(pool.filter((v, j) => j !== i))}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn"
              onClick={() => setPool([...pool, ["", 6]])}
            >
              Add person
            </button>
            <label>
              Review window · weekdays
              <input
                type="number"
                name="review"
                min="0"
                max="30"
                required
                defaultValue={capacity.review_days}
              />
            </label>
            <button
              className="btn primary"
              disabled={
                busy ||
                new Set(pool.map(([name]) => name.trim())).size !== pool.length
              }
            >
              Recalculate portfolio
            </button>
          </form>
        ) : (
          <p>
            {capacity.review_days} weekdays per review. Administrators manage
            capacity.
          </p>
        )}
      </section>
    </div>
  );
}

function Evidence({ p, send, busy, canWrite, download }: Desk) {
  return (
    <section className={css.surface}>
      <Kicker>Source history · {p.name}</Kicker>
      <h2>Project evidence</h2>
      <p>{p.pages.join(" / ")}</p>
      {Object.entries(p.sources).map(([kind, versions]) => (
        <div key={kind} className={css.receipt}>
          <h3>{kind}</h3>
          {[...versions].reverse().map((v) => (
            <details key={v.version}>
              <summary>
                v{v.version} · {when(v.at)} ·{" "}
                {v.files.map((f) => f.name).join(", ")}
              </summary>
              <pre>{v.text}</pre>
              {v.files.map((f) => (
                <div key={f.id}>
                  <button
                    className="btn"
                    onClick={() => download("files/" + f.id, f.name)}
                  >
                    {f.name} · {f.size} B
                  </button>
                  <p>SHA-256 · {f.sha256}</p>
                </div>
              ))}
            </details>
          ))}
        </div>
      ))}
      {canWrite && p.nodes.launch.state !== "approved" && (
        <form
          key={p.revision}
          className={css.form}
          onSubmit={(e) => {
            e.preventDefault();
            void send("sources", new FormData(e.currentTarget));
          }}
        >
          <label>
            Replace or add a source set
            <select name="category">
              <option value="brief">Project brief</option>
              <option value="brand">Brand materials</option>
              <option value="transcript">Discovery transcript</option>
              <option value="seo">Search research</option>
            </select>
          </label>
          {files}
          <p>
            Drafts use excerpts up to 6,000 characters per source set. Replacing
            a set reopens only affected work. Prior versions remain available.
          </p>
          <button className="btn primary" disabled={busy}>
            Save source version
          </button>
        </form>
      )}
    </section>
  );
}

export function TeamWorkspace({
  sandbox,
  executive,
}: {
  sandbox: () => void;
  executive: () => void;
}) {
  const [team, setTeam] = useState<Team>();
  const [target, setTarget] = useState<Target>(readTarget);
  const { project: selected, view: tab } = target;
  const [success, notify] = useState("");
  useEffect(() => {
    const sync = () => {
      setTarget(readTarget());
      setError("");
      notify("");
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const go: Visit = (to) => {
    const url = new URL(location.href);
    writeTarget(url, to);
    if (url.href !== location.href) history.pushState(history.state, "", url);
    setTarget(to);
    setError("");
    notify("");
  };
  const visit = (view: View) => go({ view, project: p?.id });
  const select = (project: string) =>
    go({
      project,
      view: tab === "Intake" || tab === "My Work" ? "Portfolio" : tab,
    });
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [changed, setChanged] = useState(false);
  const seq = useRef(0);
  const refresh = useCallback(
    async (automatic = false) => {
      if (!api.server) return;
      const id = ++seq.current;
      try {
        const data = await readTeam();
        if (id !== seq.current) return;
        if (automatic && team) {
          const signature = (t: Team) =>
            JSON.stringify([
              t.identity,
              t.capacity.revision,
              t.projects.map((x) => [x.id, x.revision]),
            ]);
          if (signature(team) !== signature(data)) {
            setChanged(true);
            return;
          }
        }
        setTeam(data);
        setChanged(false);
      } catch (e) {
        if (id === seq.current) setError(String(e));
      }
    },
    [team],
  );
  useEffect(() => {
    if (!team) {
      void refresh();
      return;
    }
    const timer = setInterval(() => {
      if (!busy && !document.hidden) void refresh(true);
    }, 12000);
    return () => clearInterval(timer);
  }, [refresh, busy, team]);
  const p = selected
    ? team?.projects.find((x) => x.id === selected)
    : team && rankProjects(team)[0];
  const missing =
    team &&
    ((selected && !p) ||
      (target.step && !Object.hasOwn(team.steps, target.step)));
  const canWrite = !!team?.identity.permissions.includes("sources:write");
  const canReview = !!team?.identity.permissions.includes("decisions:approve");
  async function save(path: string, data: Record<string, unknown> | FormData) {
    setError("");
    notify("");
    setBusy(true);
    seq.current++;
    try {
      const result = await postTeam(path, data);
      if (path === "projects") {
        go({ view: "Portfolio", project: result.id });
      }
      await refresh();
      const action = path.split("/").at(-1)!;
      const messages: Record<string, string> = {
        projects:
          "Project created. Check the intake and start the first draft.",
        assign: "Assignment saved. The resource plan has been recalculated.",
        edit: "New version saved for review. Dependent work has been recalculated.",
        sources: "Source version saved. Check the updated schedule.",
        review:
          data instanceof FormData
            ? "Decision saved."
            : data.decision === "reject"
              ? "Feedback saved. Revise or retry the rejected draft."
              : "Approval saved. The next open step is shown below.",
        capacity: "Team schedule recalculated.",
        run: "Run finished. Check the result before approving.",
      };
      notify(messages[action] ?? "Saved to the team workspace.");
      return true;
    } catch (e) {
      setError(String(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const prefix = "projects/" + p?.id + "/";
  const desk: Desk | undefined =
    team && p
      ? {
          p,
          team,
          busy,
          canWrite,
          canReview,
          send: (path, data) => {
            if (data instanceof FormData)
              data.set("revision", String(p.revision));
            else data = { ...data, revision: p.revision };
            return save(prefix + path, data);
          },
          download: async (path, name) => {
            try {
              const r = await api.response("team/" + prefix + path);
              const object = URL.createObjectURL(await r.blob());
              const a = document.createElement("a");
              a.href = object;
              a.download = name;
              a.click();
              setTimeout(() => URL.revokeObjectURL(object), 30000);
            } catch (e) {
              setError(String(e));
            }
          },
        }
      : undefined;
  const view = !p && tab !== "Connections" ? "Intake" : tab;
  const destination = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!p || !target.view) return;
    const id = requestAnimationFrame(() => {
      if (view === "Execution" || view === "My Work") {
        destination.current?.focus({ preventScroll: true });
        destination.current?.scrollIntoView({ block: "start" });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [p?.id, target.view, target.step]);
  return (
    <div className={skin.fieldTheme + " " + css.page}>
      <div className={css.bar}>
        <div className={css.buttons}>
          <button className="btn" onClick={executive}>
            ← Workspace metrics
          </button>
          <button className="btn" onClick={sandbox}>
            Fictional portfolio
          </button>
          {p && team && (
            <select
              aria-label="Team project"
              className="btn"
              value={p.id}
              onChange={(e) => {
                select(e.target.value);
              }}
            >
              {team.projects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          )}
        </div>
        {team && (
          <Kicker>
            {team.identity.actor} · {team.identity.role}
          </Kicker>
        )}
        {api.server && (
          <button
            className="btn"
            disabled={busy}
            onClick={() => {
              setError("");
              void refresh();
            }}
          >
            Refresh team
          </button>
        )}
      </div>
      {!api.server && (
        <section className={css.surface}>
          <Kicker>Team workspace</Kicker>
          <h2>Connect the Intelligence API</h2>
          <p>
            Use your organisation’s API and named workspace access token. The
            fictional portfolio remains available offline.
          </p>
          <form
            className={css.form}
            onSubmit={(e) => {
              e.preventDefault();
              api
                .attachRuntime(
                  String(new FormData(e.currentTarget).get("origin")),
                )
                .catch((e) => setError(String(e)));
            }}
          >
            <label>
              API address
              <input
                type="text"
                name="origin"
                required
                defaultValue={location.origin}
              />
            </label>
            <button className="btn primary">Connect workspace</button>
          </form>
        </section>
      )}
      {api.server && !team && !error && (
        <p role="status">Loading team projects and decisions…</p>
      )}
      {error && (
        <p role="alert" className={css.guide}>
          {error} Review your inputs or refresh the team to load the latest
          version.
        </p>
      )}
      {changed && (
        <p role="status" className={css.guide}>
          New work is available. Refresh team before saving. Keep a copy of
          unsaved edits.
        </p>
      )}
      {team?.identity.role === "demo" && (
        <p className={css.guide}>
          Temporary server demo · use fictional material only. External
          connections and model calls are disabled.
        </p>
      )}
      {team && (
        <>
          <div className={css.tabs} role="group" aria-label="Team views">
            {[
              ...(p
                ? [
                    "Portfolio",
                    "My Work",
                    "Schedule",
                    "Execution",
                    "Commercial value",
                    "Evidence",
                    "History",
                  ]
                : []),
              ...(canWrite ? ["Intake"] : []),
              ...(p || team.identity.role === "admin" ? ["Connections"] : []),
            ].map((name) => (
              <button
                key={name}
                aria-pressed={name === view}
                onClick={() => {
                  visit(name as View);
                  setError("");
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className={css.destination} tabIndex={-1} ref={destination}>
            {success && (
              <p role="status" className={css.guide}>
                {success}
              </p>
            )}
            {busy && <p role="status">Updating the team workspace…</p>}
            {missing ? (
              <div className={css.guide} role="alert">
                This project or deliverable isn’t available in your workspace.
                <button
                  className="btn"
                  onClick={() => go({ view: "Portfolio" })}
                >
                  Return to portfolio
                </button>
              </div>
            ) : (
              <WorkspaceStage motionKey={view + selected}>
                {view === "Intake" &&
                  (canWrite ? (
                    <section className={css.surface}>
                      <Kicker>Project intake</Kicker>
                      <h2>Start a shared project</h2>
                      <form
                        className={css.form}
                        onSubmit={(e) => {
                          e.preventDefault();
                          void save("projects", new FormData(e.currentTarget));
                        }}
                      >
                        <div className={css.fields}>
                          <label>
                            Project or client
                            <input
                              type="text"
                              name="name"
                              required
                              maxLength={100}
                            />
                          </label>
                          <label>
                            Project owner
                            <input
                              type="text"
                              name="owner"
                              required
                              maxLength={100}
                            />
                          </label>
                          <label>
                            Requested deadline
                            <input type="date" name="deadline" required />
                          </label>
                        </div>
                        <label>
                          Pages in order, comma separated
                          <input
                            type="text"
                            name="pages"
                            required
                            defaultValue="Home, About, Services, Contact"
                          />
                        </label>
                        {p && (
                          <label>
                            Website depends on release of
                            <select name="after">
                              <option value="">No prerequisite</option>
                              {team.projects.map((x) => (
                                <option key={x.id} value={x.id}>
                                  {x.name}
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        {files}
                        <p>
                          Upload an initial brief, transcript or related
                          materials in TXT, Markdown, CSV, JSON, SRT, VTT, text
                          PDF or DOCX. Add separate brand and SEO inputs in
                          Evidence.
                        </p>
                        <button className="btn primary" disabled={busy}>
                          Create project
                        </button>
                      </form>
                    </section>
                  ) : (
                    <p>Waiting for a project from a team analyst.</p>
                  ))}
                {p && desk && (
                  <div className={css.page} key={p.id}>
                    {view === "Portfolio" && (
                      <Portfolio
                        desk={desk}
                        select={select}
                        visit={visit}
                        go={go}
                      />
                    )}
                    {view === "My Work" && (
                      <MyWork team={team} target={target} visit={go} />
                    )}
                    {view === "Execution" && (
                      <Execution {...desk} step={target.step} visit={go} />
                    )}
                    {view === "Evidence" && <Evidence {...desk} />}
                    {view === "Commercial value" && (
                      <CommercialView {...desk} />
                    )}
                    {view === "Schedule" && (
                      <Schedule
                        key={team.capacity.revision}
                        team={team}
                        p={p}
                        busy={busy}
                        go={go}
                        save={(data) => save("capacity", data)}
                      />
                    )}
                    {view === "Connections" && <Actions {...desk} />}
                    {view === "History" && (
                      <section className={css.surface}>
                        <Kicker>Audit history</Kicker>
                        <h2>{p.name}</h2>
                        {[...p.history].reverse().map((h) => (
                          <div className={css.receipt} key={h.revision}>
                            r{h.revision} · {h.event} · {h.actor}
                            <p>
                              {when(h.at)} · {h.detail}
                            </p>
                          </div>
                        ))}
                      </section>
                    )}
                  </div>
                )}
                {view === "Connections" &&
                  (team.identity.role === "admin" ? (
                    <Accounts />
                  ) : (
                    <p>
                      Account connections are managed by a workspace
                      administrator.
                    </p>
                  ))}
              </WorkspaceStage>
            )}
          </div>
        </>
      )}
    </div>
  );
}

"use client";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { confirmTeamExit, markTeamEdit, useTeamHistory } from "./teamEdits";
import { DeliveryTimeline } from "./DeliveryTimeline";
import { CapacityCalendar } from "./CapacityCalendar";
import { AuditTrail, Evidence, Intake } from "./ProjectRecords";
import { PortfolioOutlook } from "./PortfolioOutlook";
import { MyWork } from "./MyWork";
import { DemoInvitations } from "./DemoInvitations";
import { Priorities, ProjectProgress } from "./TeamPriorities";
import {
  ranked as rankProjects,
  readTarget,
  views,
  writeTarget,
  type QueueOrigin,
  type Target,
  type Visit,
  type View,
} from "../lib/teamWork";
import {
  CalendarRange,
  Route,
  ArrowLeft,
  BriefcaseBusiness,
  RefreshCw,
} from "lucide-react";
import { TeamMenu } from "./TeamMenu";
import menu from "./TeamMenu.module.css";
import { FieldTitle, FocusStream } from "./Overview";
import ds from "./Delivery.module.css";
import * as api from "../lib/client";
import {
  type Team,
  type Desk,
  type Project,
  readTeam,
  postTeam,
  currency,
} from "../lib/team";
import { Kicker } from "./UI";
import { Basis } from "./Basis";
import { WorkspaceStage } from "./WorkspaceMotion";
import { Field } from "./ExecutiveField";
import { CommercialView } from "./TeamCommercial";
import { Execution, Actions, Accounts } from "./TeamExecution";
import skin from "./Overview.module.css";
import atlas from "./HandoffAtlas.module.css";
import css from "./Executive.module.css";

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
        title="Remaining work by department"
        systems={systems}
        links={[...links.values()]}
        selected={picked}
        choose={pick}
        unit="active h"
        metrics={[
          [
            plan.delivered ? "Authorised" : "Release",
            plan.eta,
            plan.delivered ? "measured" : "forecast",
          ],
          ["Work remaining", plan.hours + " h", "forecast"],
          ["Profit", currency(p.commercial.forecast.profit), "forecast"],
        ]}
        index={
          <>
            <header>
              <div className={atlas.eyeline}>
                <Route size={16} /> Shared portfolio
              </div>
              <h2>Delivery priorities</h2>
              <p>Open projects first, by days past deadline</p>
            </header>
            <div className={atlas.list + " " + css.priorities}>
              {ranked.map((item, i) => (
                <button
                  key={item.id}
                  data-risk={
                    !plans[item.id].delivered && plans[item.id].late > 0
                  }
                  aria-pressed={p.id === item.id}
                  onClick={() => select(item.id)}
                >
                  <span>
                    {i + 1} · {item.name}
                  </span>
                  <b>
                    {plans[item.id].delivered
                      ? "Authorised"
                      : plans[item.id].late === 0
                        ? "No buffer"
                        : Math.abs(plans[item.id].late) +
                          (plans[item.id].late > 0 ? "d late" : "d spare")}
                  </b>
                </button>
              ))}
            </div>
            <div className={css.focus}>
              <p>
                {p.owner} · requested {p.deadline}
              </p>
              <button className="btn" onClick={() => visit("Commercial value")}>
                Review commercial value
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
    <>
      {team.schedule.members && <CapacityCalendar team={team} p={p} go={go} />}
      <div className={ds.calendar}>
        <section className={css.surface}>
          <header className={skin.fieldHeader + " " + ds.planHeading}>
            <FieldTitle icon={CalendarRange} title={p.name + " · " + plan.eta}>
              {p.owner} · requested {p.deadline}
            </FieldTitle>
            {plan.late > 0 && <FocusStream />}
          </header>
          <p
            className={css.forecast + " " + css.projection}
            data-risk={plan.late > 0}
          >
            <Basis kind={plan.delivered ? "measured" : "forecast"} />
            {plan.delivered
              ? "Release authorised"
              : plan.late > 0
                ? plan.late + " calendar days late"
                : -plan.late + " days of buffer"}
          </p>
          {p.after && (
            <p>
              Build follows release of{" "}
              {team.projects.find((x) => x.id === p.after)?.name}.
            </p>
          )}
          <DeliveryTimeline team={team} p={p} go={go} />
          <details>
            <summary>How the forecast works</summary>
            <p>
              {capacity.review_days}{" "}
              {capacity.review_days === 1 ? "weekday" : "weekdays"} per review.{" "}
              Weekdays from today in UTC. Earlier deadlines and their
              prerequisites take priority. Extra weekdays show the effect of
              other bookings on each task, excluding review time. An assigned
              contributor is reserved when their account name matches a pool
              member. Otherwise the forecast uses the available person who can
              finish soonest, with lighter workloads breaking ties. The pool
              assumes interchangeable staff, no holidays and one working-day
              boundary between dependent tasks. Each open review reserves the
              full window without using labour hours.
            </p>
          </details>
        </section>
        <section className={css.surface}>
          <header className={skin.fieldHeader}>
            <FieldTitle title="Team workload">
              All projects · shared hours
            </FieldTitle>
          </header>
          <p>
            Contributors available for matching ·{" "}
            {team.writers.join(", ") || "None"}
          </p>
          {Object.entries(team.schedule.loads).map(([name, value]) => {
            const allocations = rankProjects(team)
              .map((project) => ({
                project,
                tasks: team.schedule.plans[project.id].tasks.filter(
                  (t) => t.owner === name && t.hours > 0,
                ),
              }))
              .map(({ project, tasks }) => ({
                project,
                tasks,
                hours: tasks.reduce((sum, t) => sum + t.hours, 0),
              }))
              .filter((a) => a.hours);
            return (
              <details key={name} className={ds.load}>
                <summary>
                  <div className={css.bar}>
                    <strong>{name}</strong>
                    <small>
                      {value} h planned · {capacity.people[name]} h/day
                    </small>
                  </div>
                  <div className={ds.loadline} aria-hidden="true">
                    {allocations.map(({ project, hours }) => (
                      <i
                        key={project.id}
                        data-current={project.id === p.id}
                        style={{
                          width:
                            (hours /
                              Math.max(
                                1,
                                ...Object.values(team.schedule.loads),
                              )) *
                              100 +
                            "%",
                        }}
                      />
                    ))}
                  </div>
                </summary>
                {allocations.map(({ project, hours, tasks }) => (
                  <button
                    key={project.id}
                    onClick={() =>
                      go({ view: "Schedule", project: project.id })
                    }
                  >
                    <span>
                      {project.name}
                      <small>
                        {tasks.length}{" "}
                        {tasks.length === 1 ? "assignment" : "assignments"}
                      </small>
                    </span>
                    {Number(hours.toFixed(2))} h →
                  </button>
                ))}
                {!allocations.length && <small>No booked effort.</small>}
              </details>
            );
          })}
          <small>
            Mint marks this project. Expand a person to see their bookings
            across the portfolio.
          </small>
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
              <datalist id="contributors">
                {team.writers.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {pool.map(([name, value], i) => (
                <div className={css.fields} key={i}>
                  <label>
                    Team member
                    <input
                      type="text"
                      list="contributors"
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
                    onClick={(event) => {
                      markTeamEdit(event);
                      setPool(pool.filter((v, j) => j !== i));
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="btn"
                onClick={(event) => {
                  markTeamEdit(event);
                  setPool([...pool, ["", 6]]);
                }}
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
                  new Set(pool.map(([name]) => name.trim())).size !==
                    pool.length
                }
              >
                Recalculate portfolio
              </button>
            </form>
          ) : (
            <p>Administrators manage capacity.</p>
          )}
        </section>
      </div>
    </>
  );
}

export function TeamWorkspace({
  sandbox,
  executive,
}: {
  sandbox?: () => void;
  executive?: () => void;
}) {
  const [team, setTeam] = useState<Team>();
  const [target, setTarget] = useState<Target>(readTarget);
  const { project: selected, view: tab } = target;
  const [success, notify] = useState("");
  const [reset, setReset] = useState(0);
  useTeamHistory(() => {
    setTarget(readTarget());
    setError("");
    notify("");
  });
  // Keep the queue on the browser entry, out of shared Execution URLs.
  // Only restore navigation identifiers still present in the current team.
  function returnQueue(): QueueOrigin | undefined {
    const origin: QueueOrigin | undefined = history.state?.workOrigin;
    if (
      tab !== "Execution" ||
      !origin ||
      !team?.projects.some((x) => x.id === origin.project) ||
      !team.projects.some((x) => x.id === origin.focus?.project) ||
      !Object.hasOwn(team.steps, origin.focus.step)
    )
      return;
    return origin;
  }
  const navigate = (
    to: Target,
    origin: QueueOrigin | null | undefined = to.view === "Execution"
      ? returnQueue()
      : undefined,
  ) => {
    const url = new URL(location.href);
    writeTarget(url, to);
    if (url.href !== location.href) {
      if (tab === "My Work" && origin) {
        history.replaceState({ ...history.state, workFocus: origin.focus }, "");
      }
      history.pushState(
        {
          ...history.state,
          workOrigin: to.view === "Execution" ? origin : undefined,
          workFocus: to.view === "My Work" ? origin?.focus : undefined,
        },
        "",
        url,
      );
    }
    setTarget(to);
    setError("");
    notify("");
  };
  const go = (to: Target, origin?: QueueOrigin) => {
    if (!confirmTeamExit()) return;
    const back =
      to.view === "My Work" && !to.specialty && !to.queue && returnQueue();
    if (back) {
      const { project, queue, specialty, workScope } = back;
      navigate({ view: "My Work", project, queue, specialty, workScope }, back);
    } else navigate(to, origin);
  };
  const visit = (view: View) => go({ view, project: p?.id });
  const select = (project: string) => {
    if (!confirmTeamExit()) return;
    if (tab === "Execution") {
      navigate({ view: tab, project, step: target.step }, null);
    } else
      navigate(
        tab === "My Work"
          ? { ...target, project, workScope: "project" }
          : { project, view: tab === "Intake" ? "Portfolio" : tab },
      );
  };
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
        return data;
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
    const from = location.href;
    seq.current++;
    try {
      const result = await postTeam(path, data);
      const updated = await refresh();
      if (from !== location.href) return true;
      if (!updated) {
        setChanged(true);
        notify(
          "Saved on the server. Refresh team before making another change.",
        );
        return true;
      }
      const action = path.split("/").at(-1)!;
      const fields = data instanceof FormData ? {} : data;
      if (path === "projects") {
        navigate({ view: "Portfolio", project: result.id });
      } else if (
        target.step &&
        (fields.decision === "approve" ||
          (action === "run" && !fields.step && !fields.retry))
      ) {
        navigate({ view: "Execution", project: p?.id });
      }
      const plan = p && updated.schedule.plans[p.id];
      const saved = updated.projects.find((x) => x.id === p?.id);
      const failures =
        action === "run" && saved
          ? result.steps.filter((key: string) =>
              ["failed", "blocked"].includes(saved.nodes[key].state),
            )
          : [];
      const timing =
        plan && !plan.delivered ? " Forecast release " + plan.eta + "." : "";
      const messages: Record<string, string> = {
        projects:
          "Project created. Check the intake and start the first draft.",
        alternatives:
          "Project library updated. Review an option before using it.",
        propose: "Guidance submitted for human review.",
        decide:
          "Guidance decision saved. Check the affected work and updated forecast." +
          timing,
        assign: "Assignment saved. Resource plan updated." + timing,
        edit: "New version saved for review. Dependent work updated." + timing,
        sources: "Source version saved. Check the updated schedule.",
        review:
          fields.decision === "reject"
            ? "Feedback saved. Revise or retry the rejected draft."
            : plan?.delivered
              ? "Release authorised. Download the approved ZIP below."
              : "Approval saved. The next open step is shown below." + timing,
        capacity: "Team schedule recalculated." + timing,
        budget: "Estimate saved. Review the updated figures." + timing,
        run: failures.length
          ? "Run finished. " +
            failures.map((key: string) => updated.steps[key][0]).join(", ") +
            " failed. Check the findings before retrying."
          : "Run finished. Check the result before approving.",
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
  const tabs = views.filter((name) => {
    if (name === "Intake") return canWrite;
    if (name === "Connections")
      return !api.guestMode && (!!p || team?.identity.role === "admin");
    return !!p;
  });
  const destination = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error || success)
      feedback.current?.scrollIntoView({ block: "nearest" });
  }, [error, success]);
  // Move focus at commit so a later frame cannot steal a user's first keystroke.
  useLayoutEffect(() => {
    if (!p && !missing) return;
    destination.current?.focus({ preventScroll: true });
    workspace.current?.scrollIntoView({ block: "start" });
  }, [p?.id, target.view, target.step, missing]);
  return (
    <div
      ref={workspace}
      style={{ scrollMarginTop: api.guestMode ? 0 : 56 }}
      className={skin.fieldTheme + " " + css.page}
      onChangeCapture={team ? markTeamEdit : undefined}
      onResetCapture={(e) =>
        (e.target as HTMLFormElement).removeAttribute("data-team-edited")
      }
      onSubmitCapture={(e) => {
        if (!confirmTeamExit(e.target as HTMLFormElement)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div className={menu.bar + (api.guestMode ? " " + menu.guest : "")}>
        {team && tabs.length > 0 && (
          <TeamMenu views={tabs} view={view} visit={visit} />
        )}
        {p && team && (
          <>
            <span className={menu.divider} />
            <select
              aria-label="Team project"
              className={menu.project}
              value={p.id}
              onChange={(e) => select(e.target.value)}
            >
              {team.projects.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </>
        )}
        <div className={menu.tools}>
          {team && (
            <span className={menu.actor}>
              {team.identity.role === "demo"
                ? "Demo"
                : team.identity.actor + " · " + team.identity.role}
            </span>
          )}
          {executive && (
            <button
              aria-label="← Workspace metrics"
              title="Executive intelligence"
              onClick={executive}
            >
              <ArrowLeft size={16} />
              <span>Executive</span>
            </button>
          )}
          {sandbox && (
            <button
              aria-label="Fictional portfolio"
              title="Fictional portfolio"
              onClick={sandbox}
            >
              <BriefcaseBusiness size={16} />
              <span>Fictional portfolio</span>
            </button>
          )}
          {api.server && (
            <button
              aria-label="Refresh team"
              title="Refresh team"
              disabled={busy}
              onClick={async () => {
                if (!confirmTeamExit()) return;
                setError("");
                notify("");
                if (await refresh()) {
                  setReset((v) => v + 1);
                  notify("Team workspace refreshed.");
                }
              }}
            >
              <RefreshCw size={16} />
            </button>
          )}
        </div>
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
        <p ref={feedback} role="alert" className={css.guide}>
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
      {team?.identity.role === "guest" && view === "Portfolio" && p && (
        <Priorities team={team} visit={go} />
      )}
      {team && (
        <>
          <div className={ds.workspace}>
            <div className={css.destination} tabIndex={-1} ref={destination}>
              {success && (
                <p ref={feedback} role="status" className={css.guide}>
                  {success}
                </p>
              )}
              {busy && <p role="status">Updating the team workspace…</p>}
              {!missing && p && view === "Portfolio" && (
                <PortfolioOutlook
                  team={team}
                  selected={p}
                  select={select}
                  visit={go}
                />
              )}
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
                <WorkspaceStage key={reset} motionKey={view + selected}>
                  {view === "Intake" &&
                    (canWrite ? (
                      <Intake
                        team={team}
                        busy={busy}
                        create={(data) => void save("projects", data)}
                      />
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
                        <MyWork
                          team={team}
                          project={p}
                          target={target}
                          visit={go}
                        />
                      )}
                      {view === "Execution" && (
                        <Execution {...desk} step={target.step} visit={go} />
                      )}
                      {view === "Evidence" && <Evidence {...desk} go={go} />}
                      {view === "Commercial value" && (
                        <CommercialView {...desk} go={go} />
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
                      {view === "History" && <AuditTrail p={p} />}
                    </div>
                  )}
                  {view === "Connections" &&
                    (team.identity.role === "admin" ? (
                      <>
                        <DemoInvitations />
                        <Accounts />
                      </>
                    ) : (
                      <p>
                        Account connections are managed by a workspace
                        administrator.
                      </p>
                    ))}
                </WorkspaceStage>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

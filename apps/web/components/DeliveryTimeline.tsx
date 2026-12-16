import { useState } from "react";
import { GanttChart, Table2 } from "lucide-react";
import type { Team, Project } from "../lib/team";
import type { Visit } from "../lib/teamWork";
import css from "./Delivery.module.css";

const formatter = (years: boolean) =>
  new Intl.DateTimeFormat("en-GB", {
    year: years ? "numeric" : undefined,
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const day = (s: string) => Date.parse(s + "T00:00:00Z") / 86400000;

export function DeliveryTimeline({
  team,
  p,
  go,
}: {
  team: Team;
  p: Project;
  go: Visit;
}) {
  const [wide, setWide] = useState(false);
  const { tasks } = team.schedule.plans[p.id];
  if (!tasks.length) return <p>No remaining steps.</p>;
  const start = Math.min(...tasks.map((t) => day(t.start)));
  const end = Math.max(...tasks.map((t) => day(t.finish)));
  const span = end - start + 1;
  const due = day(p.deadline);
  const date = formatter(
    new Set(
      tasks
        .flatMap((t) => [t.start.slice(0, 4), t.finish.slice(0, 4)])
        .concat(p.deadline.slice(0, 4)),
    ).size > 1,
  );
  const position = (d: number) => ((d - start) / span) * 100 + "%";
  return (
    <div className={css.timeline} data-wide={wide}>
      <div className={css.axis}>
        <span>
          {date.format(start * 86400000)} — {date.format(end * 86400000)}
        </span>
        <span>
          {due < start
            ? "Deadline before plan"
            : due > end
              ? "Deadline after plan"
              : "◆ Due " + date.format(due * 86400000)}
        </span>
        <button aria-pressed={wide} onClick={() => setWide(!wide)}>
          {wide ? (
            <>
              <Table2 size={14} /> Show assignments
            </>
          ) : (
            <>
              <GanttChart size={14} /> Focus on dates
            </>
          )}
        </button>
      </div>
      <table aria-label="Delivery schedule including review">
        <thead>
          <tr>
            <th>Deliverable</th>
            <th>Assigned to</th>
            <th>Capacity pool</th>
            <th>Extra weekdays</th>
            <th>Active</th>
            <th>Start to review</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => (
            <tr key={t.step}>
              <td>
                <button
                  onClick={() =>
                    go({ view: "Execution", project: p.id, step: t.step })
                  }
                >
                  {team.steps[t.step][0]} →
                </button>
              </td>
              <td data-field="Assigned">
                {p.nodes[t.step].assignee || "Unassigned"}
              </td>
              <td data-field="Pool">{t.owner}</td>
              <td data-field="Extra days" data-late={t.capacity_wait > 0}>
                {t.capacity_wait}
              </td>
              <td data-field="Active">{t.hours} h</td>
              <td>
                <div className={css.track} aria-hidden="true">
                  <i
                    data-late={day(t.finish) > due}
                    style={{
                      left: position(day(t.start)),
                      width:
                        ((day(t.finish) - day(t.start) + 1) / span) * 100 + "%",
                    }}
                  />
                  {due >= start && due <= end && (
                    <b style={{ left: position(due + 1) }} />
                  )}
                </div>
                <span>
                  <time dateTime={t.start}>
                    {date.format(Date.parse(t.start))}
                  </time>{" "}
                  –{" "}
                  <time dateTime={t.finish}>
                    {date.format(Date.parse(t.finish))}
                  </time>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

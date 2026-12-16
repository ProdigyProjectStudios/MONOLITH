"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { request } from "../lib/client";
import { type Team, type Project } from "../lib/team";
import { ranked, type Visit } from "../lib/teamWork";
import { calendar, matches, workday } from "../lib/capacity";
import s from "./Planning.module.css";

const format = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const dow = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  timeZone: "UTC",
});
const date = (d: string) => format.format(Date.parse(d));
const dayDiff = (a: string, b: string) =>
  (Date.parse(a) - Date.parse(b)) / 86400000;
type Snapshot = Parameters<typeof matches>[1];

export function CapacityCalendar({
  team,
  p,
  go,
}: {
  team: Team;
  p: Project;
  go: Visit;
}) {
  const live = team.capacity;
  const original = team.schedule;
  const names = original.members;
  const [person, pick] = useState(0);
  const [hours, setHours] = useState(live.people[names[0]]);
  const [review, setReview] = useState(live.review_days);
  const [start, page] = useState(0);
  const [selected, inspect] = useState<{ name: string; offset: number }>();
  const [answer, setAnswer] = useState<{
    team: Team;
    key: string;
    data?: Snapshot;
    error?: string;
  }>();
  const [retry, again] = useState(0);
  const changed =
    review !== live.review_days || hours !== live.people[names[person]];
  const key = new URLSearchParams({
    member: String(person),
    hours: String(hours),
    review_days: String(review),
    revision: String(live.revision),
  }).toString();
  const result =
    answer?.team === team && answer.key === key ? answer : undefined;
  useEffect(() => {
    if (!changed) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data: Snapshot = await request("team/scenario?" + key, {
          signal: ctrl.signal,
        });
        if (ctrl.signal.aborted) return;
        if (!matches(team, data))
          throw Error(
            "The shared plan changed. Refresh the team to compare dates.",
          );
        setAnswer({ team, key, data });
      } catch (e) {
        if (!ctrl.signal.aborted) setAnswer({ team, key, error: String(e) });
      }
    }, 175);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [team, key, changed, retry]);
  const trial = changed ? result?.data?.schedule : undefined;
  const plan = trial ?? original;
  const active = ranked(team).filter((x) => !original.plans[x.id].delivered);
  const slots = useMemo(() => calendar(team.projects, plan), [team, plan]);
  const [count, setCount] = useState(10);
  useEffect(() => {
    const media = matchMedia("(max-width:760px)");
    const sync = () => setCount(media.matches ? 5 : 10);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  if (!active.length) return null;
  const first = Math.min(start, Math.floor(slots.end / count) * count);
  const offsets = Array.from({ length: count }, (_, i) => first + i);
  const limit = (i: number) =>
    trial && i === person ? hours : live.people[names[i]];
  const used = (name: string, day: number) =>
    slots.get(name, day).reduce((n, b) => n + b.hours, 0);
  const total = names.reduce((n, _, i) => n + count * limit(i), 0);
  const booked = names.reduce(
    (n, name) => n + offsets.reduce((sum, d) => sum + used(name, d), 0),
    0,
  );
  const focus =
    selected && offsets.includes(selected.offset)
      ? selected
      : {
          name: names[person],
          offset:
            offsets.find((d) =>
              slots.get(names[person], d).some((b) => b.project.id === p.id),
            ) ?? first,
        };
  const info = slots.get(focus.name, focus.offset);
  const free =
    limit(names.indexOf(focus.name)) - used(focus.name, focus.offset);
  const status = trial ? "Simulation" : "Saved plan";
  const dateAt = (d: number) => workday(plan.origin, d);
  return (
    <section className={s.planner} aria-label="Shared capacity">
      <div className={s.calendar}>
        <header className={s.top}>
          <span className={s.label}>
            {status} · {count} weekdays
          </span>
          <div className={s.pager}>
            <button
              aria-label="Previous capacity window"
              disabled={!first}
              onClick={() => page(Math.max(0, first - count))}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              {date(dateAt(first))} – {date(dateAt(first + count - 1))} ·{" "}
              {dateAt(first).slice(0, 4)}
            </span>
            <button
              aria-label="Next capacity window"
              disabled={first + count > slots.end}
              onClick={() => page(first + count)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </header>
        <div className={s.headline}>
          <h2>
            {total - booked} h <span>available</span>
          </h2>
          <p>
            {booked} of {total} h booked
            <br />
            {active.length} open {active.length === 1 ? "project" : "projects"}
          </p>
        </div>
        <div
          className={s.grid}
          style={{
            gridTemplateColumns:
              "minmax(75px,1.9fr) repeat(" + count + ",minmax(0,1fr))",
          }}
          role="group"
          aria-label="Daily bookings"
        >
          <span className={s.axis}>Hours</span>
          {offsets.map((d) => (
            <span className={s.axis} key={d}>
              {dow.format(Date.parse(dateAt(d)))}
              <b>{Number(dateAt(d).slice(-2))}</b>
            </span>
          ))}
          {names.map((name, i) => (
            <div key={name} className={s.row}>
              <div className={s.name}>
                {name}
                <small>{limit(i)} h/day</small>
              </div>
              {offsets.map((d) => {
                const n = used(name, d);
                const own = slots
                  .get(name, d)
                  .filter((b) => b.project.id === p.id)
                  .reduce((v, b) => v + b.hours, 0);
                return (
                  <button
                    key={d}
                    aria-label={
                      name +
                      ", " +
                      dateAt(d) +
                      ", " +
                      n +
                      " of " +
                      limit(i) +
                      " hours booked"
                    }
                    aria-pressed={focus.name === name && focus.offset === d}
                    onClick={() => inspect({ name, offset: d })}
                  >
                    <i style={{ height: (100 * n) / limit(i) + "%" }} />
                    <i style={{ height: (100 * own) / limit(i) + "%" }} />
                    <b>{n || "–"}</b>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div className={s.legend}>
          <span>{p.name}</span>
          <span>Other projects</span>
          <span>Free</span>
        </div>
        <div className={s.inspect} aria-live="polite">
          <div>
            <b>
              {focus.name} · {date(dateAt(focus.offset))}
            </b>
            <small>{free ? free + " h available" : "Fully booked"}</small>
          </div>
          {info.map(({ project, step, hours }) => (
            <button
              key={project.id + step}
              onClick={() =>
                go({ view: "Execution", project: project.id, step })
              }
            >
              <span>
                {team.steps[step][0]}
                <small>{project.name}</small>
              </span>
              <b>
                {hours} h <ArrowUpRight size={14} />
              </b>
            </button>
          ))}
          {!info.length && <p>No active work booked.</p>}
        </div>
      </div>
      <div className={s.trial}>
        <header className={s.top}>
          <h3>
            <SlidersHorizontal size={17} /> Test capacity
          </h3>
          <button
            disabled={!changed}
            onClick={() => {
              setHours(live.people[names[person]]);
              setReview(live.review_days);
              page(0);
              inspect(undefined);
            }}
          >
            <RotateCcw size={14} /> Reset plan
          </button>
        </header>
        <select
          aria-label="Contributor to simulate"
          value={person}
          onChange={(e) => {
            const i = Number(e.target.value);
            pick(i);
            setHours(live.people[names[i]]);
            inspect(undefined);
          }}
        >
          {names.map((name, i) => (
            <option value={i} key={name}>
              {name} · {live.people[name]} h/day
            </option>
          ))}
        </select>
        <label>
          Daily capacity <b>{hours} h</b>
          <input
            type="range"
            min="1"
            max="12"
            value={hours}
            aria-label="Simulated hours per day"
            onChange={(e) => setHours(Number(e.target.value))}
          />
        </label>
        <label>
          Weekdays per approval <b>{review}</b>
          <input
            type="range"
            min="0"
            max="30"
            value={review}
            aria-label="Simulated approval weekdays"
            onChange={(e) => setReview(Number(e.target.value))}
          />
        </label>
        <div role="status" className={s.notice}>
          {changed && !trial ? (
            result?.error ? (
              <>
                {result.error}{" "}
                <button
                  onClick={() => {
                    setAnswer(undefined);
                    again(retry + 1);
                  }}
                >
                  Retry
                </button>
              </>
            ) : (
              "Calculating new release dates…"
            )
          ) : trial ? (
            "Simulation only · No changes saved"
          ) : (
            "Move a slider to compare release dates"
          )}
        </div>
        <div className={s.results}>
          {active.map((x) => {
            const a = original.plans[x.id],
              b = plan.plans[x.id],
              delta = dayDiff(b.eta, a.eta);
            return (
              <div key={x.id} data-late={b.late > 0}>
                <span>
                  {x.name}
                  <small>
                    {trial ? date(a.eta) + " → " : ""}
                    {date(b.eta)} · {b.eta.slice(0, 4)}
                  </small>
                </span>
                <span>
                  {b.late === 0
                    ? "On deadline"
                    : Math.abs(b.late) + (b.late > 0 ? "d late" : "d spare")}
                  {trial && (
                    <small>
                      {delta === 0
                        ? "Unchanged"
                        : Math.abs(delta) +
                          (delta > 0 ? "d later" : "d earlier")}
                    </small>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        <small>
          Reviews use calendar time only. Assignments below follow the saved
          plan.
        </small>
      </div>
    </section>
  );
}

import type { Team, Project } from "./team";
type Schedule = Team["schedule"];
export type Booking = { project: Project; step: string; hours: number };
export function workday(origin: string, offset: number) {
  const d = new Date(origin + "T00:00:00Z");
  d.setUTCDate(
    d.getUTCDate() + offset + 2 * Math.floor((d.getUTCDay() - 1 + offset) / 5),
  );
  return d.toISOString().slice(0, 10);
}
export function calendar(projects: Project[], schedule: Schedule) {
  const days = new Map<string, Map<number, Booking[]>>();
  let end = 0;
  for (const project of projects) {
    for (const task of schedule.plans[project.id].tasks) {
      if (!task.hours) continue;
      const person = days.get(task.owner) ?? new Map<number, Booking[]>();
      days.set(task.owner, person);
      for (const [offset, hours] of task.slots) {
        const entries = person.get(offset) ?? [];
        entries.push({ step: task.step, project, hours });
        person.set(offset, entries);
        end = Math.max(end, offset);
      }
    }
  }
  return {
    end,
    get: (person: string, day: number) => days.get(person)?.get(day) ?? [],
  };
}
export function matches(
  team: Team,
  trial: {
    capacity: number;
    projects: Record<string, { revision: number }>;
    schedule: Schedule;
  },
) {
  return (
    trial.capacity === team.capacity.revision &&
    trial.schedule.origin === team.schedule.origin &&
    Object.keys(trial.projects).length === team.projects.length &&
    team.projects.every(
      (p) =>
        trial.projects[p.id]?.revision === p.revision &&
        !!trial.schedule.plans[p.id],
    )
  );
}

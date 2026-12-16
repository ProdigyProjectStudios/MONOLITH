import { execute, fresh, storageKey, type Command, type Run } from "./agency";
import { discover, projects, type Project } from "./portfolio";
import type { State } from "./types";
import { post, server } from "./client";

function key(s: State, p: Project) {
  return storageKey(
    JSON.stringify([server || "browser", s.tenant]),
    s.identity?.actor ?? "local",
    p.id,
  );
}
export function portfolio(s: State) {
  return projects.map((p) => {
    const value = localStorage.getItem(key(s, p));
    if (!value) return fresh(p);
    const run: Run = JSON.parse(value);
    if (run.project.id !== p.id || !Array.isArray(run.log))
      throw Error("Invalid project ledger.");
    return run;
  });
}
export async function commit(s: State, run: Run, cmd: Command | "reset") {
  const name = key(s, run.project);
  const write = async () => {
    const before = localStorage.getItem(name);
    if ((before ?? JSON.stringify(fresh(run.project))) !== JSON.stringify(run))
      throw Error("Project changed in another tab. Reload before reviewing.");
    const fixture = projects.find((p) => p.id === run.project.id)!;
    // Only the bundled fictional intake is eligible. Never send edits, saved
    // versions, or the underlying workspace report to the drafting endpoint.
    const next =
      cmd === "reset"
        ? fresh(fixture)
        : await execute(
            run,
            cmd,
            s.agency_model && server
              ? (output) =>
                  post("agency/suggestion", {
                    output,
                    discovery: fixture.transcript,
                    brand: discover(fixture).brand,
                  })
              : undefined,
          );
    if (before !== localStorage.getItem(name))
      throw Error("Concurrent change. Reload before reviewing.");
    localStorage.setItem(name, JSON.stringify(next));
    return next;
  };
  return navigator.locks ? navigator.locks.request(name, write) : write();
}

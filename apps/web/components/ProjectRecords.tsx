"use client";
import { useState } from "react";
import {
  FileUp,
  ArrowUpRight,
  Check,
  Search,
  ScrollText,
  FileText,
  Layers,
  CalendarDays,
} from "lucide-react";
import { type Team, type Project, type Desk, when } from "../lib/team";
import { type Visit } from "../lib/teamWork";
import { FieldTitle } from "./Overview";
import HandoffBackdrop from "./HandoffBackdrop";
import { Kicker } from "./UI";
import css from "./Executive.module.css";
import s from "./Records.module.css";

function Materials() {
  const [selected, set] = useState<File[]>([]);
  const oversized =
    selected.length > 6 || selected.some((file) => file.size > 4194304);
  return (
    <div className={s.materials}>
      <label>
        <FileUp size={19} /> Materials · up to six documents, 4 MiB each
        <input
          type="file"
          name="files"
          multiple
          required
          accept=".docx,.pdf,.txt,.md,.csv,.srt,.vtt,.json"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            set(files);
            e.target.setCustomValidity(
              files.length > 6 || files.some((f) => f.size > 4194304)
                ? "Choose up to six files, 4 MiB each."
                : "",
            );
          }}
        />
      </label>
      {!selected.length && (
        <small>TXT, Markdown, CSV, JSON, SRT, VTT, text PDF or DOCX</small>
      )}
      {selected.map((file, i) => (
        <p key={i}>
          <FileText size={14} /> {file.name} · {Math.ceil(file.size / 1024)} KiB
        </p>
      ))}
      {oversized && (
        <p role="alert">Choose up to six files, each no larger than 4 MiB.</p>
      )}
    </div>
  );
}

export function Intake({
  team,
  busy,
  create,
}: {
  team: Team;
  busy: boolean;
  create: (data: FormData) => void;
}) {
  const [draft, set] = useState({
    name: "",
    owner: "",
    date: "",
    pages: "Home, About, Services, Contact",
    after: "",
  });
  const pages = draft.pages.split(",").map((v) => v.trim());
  const issue =
    pages.length > 20 ||
    new Set(pages).size !== pages.length ||
    pages.some((p) => !p || p.length > 80);
  return (
    <section className={s.panel}>
      <header>
        <HandoffBackdrop warm={false} />
        <FieldTitle icon={FileUp} title="Start a shared project">
          Project intake
        </FieldTitle>
        <p>
          Set the scope and add the initial brief. Your team can then review the
          schedule and prepare drafts.
        </p>
      </header>
      <div className={s.split}>
        <form
          className={css.form}
          onChange={(e) => {
            const f = new FormData(e.currentTarget);
            const read = (key: string) => String(f.get(key) ?? "");
            set({
              name: read("name"),
              owner: read("owner"),
              date: read("deadline"),
              pages: read("pages"),
              after: read("after"),
            });
          }}
          onSubmit={(e) => {
            e.preventDefault();
            create(new FormData(e.currentTarget));
          }}
        >
          <h3>
            01 <span>Ownership & timing</span>
          </h3>
          <label>
            Project or client
            <input
              type="text"
              name="name"
              placeholder="Client or launch name"
              required
              maxLength={100}
            />
          </label>
          <div className={css.fields}>
            <label>
              Project owner
              <input type="text" name="owner" required maxLength={100} />
            </label>
            <label>
              Requested deadline
              <input type="date" name="deadline" required />
            </label>
          </div>
          <h3>
            02 <span>Site structure</span>
          </h3>
          <label>
            Pages in order, comma separated
            <input
              type="text"
              name="pages"
              required
              maxLength={1200}
              defaultValue="Home, About, Services, Contact"
              aria-invalid={issue}
            />
          </label>
          {issue && (
            <p role="alert">
              Enter up to 20 unique page names, each 1–80 characters.
            </p>
          )}
          {team.projects.length > 0 && (
            <label>
              Website depends on release of
              <select name="after">
                <option value="">No prerequisite</option>
                {team.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <h3>
            03 <span>Discovery material</span>
          </h3>
          <Materials />
          <small>
            Separate brand files, transcripts and SEO research can be added in
            Evidence after intake.
          </small>
          <button className="btn primary" disabled={busy || issue}>
            Create project
          </button>
        </form>
        <aside>
          <Kicker>Scope preview</Kicker>
          <strong className={s.preview}>
            {draft.name || "Untitled project"}
          </strong>
          <p>
            {draft.owner || "Owner required"} · {draft.date || "Date required"}
          </p>
          <div className={s.tree}>
            <Layers size={17} />
            {pages.filter(Boolean).length} pages
            {pages.slice(0, 20).map((label, i) => (
              <span key={i}>{label || "Missing page name"}</span>
            ))}
          </div>
          {draft.after && (
            <p>
              Build follows release of{" "}
              {team.projects.find((p) => p.id === draft.after)?.name}.
            </p>
          )}
          <small>
            Creating a project saves the source material and forecasts the work.
            No drafts are approved or sent.
          </small>
        </aside>
      </div>
    </section>
  );
}
const origins: Record<string, string> = {
  brief: "scope",
  brand: "brand",
  transcript: "scope",
  seo: "seo",
};
export function Evidence({
  p,
  team,
  send,
  busy,
  canWrite,
  download,
  go,
}: Desk & { go: Visit }) {
  const [query, search] = useState("");
  const [kind, choose] = useState("brief");
  const q = query.trim().toLowerCase();
  const sets = Object.entries(p.sources)
    .map(([kind, versions]) => ({
      kind,
      versions: versions.filter((v) =>
        [kind, v.text, ...v.files.map((f) => f.name)]
          .join(" ")
          .toLowerCase()
          .includes(q),
      ),
    }))
    .filter((x) => x.versions.length);
  const writable = canWrite && p.nodes.launch.state !== "approved";
  return (
    <section className={s.panel}>
      <header>
        <HandoffBackdrop warm={false} />
        <FieldTitle title="Project evidence" icon={Layers}>
          {p.name} · {Object.keys(p.sources).length} source sets
        </FieldTitle>
        <p>
          Source excerpts are unverified. Follow each handoff to inspect the
          reviewed deliverable.
        </p>
      </header>
      <div className={s.split} data-wide={!writable}>
        <div className={s.library}>
          <label className={s.search}>
            <Search size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => search(e.target.value)}
              aria-label="Search evidence"
              placeholder="Search files and excerpts"
            />
          </label>
          {!sets.length && (
            <p role="status">
              No matching sources. Try a shorter phrase or file name.
            </p>
          )}
          {sets.map(({ kind, versions }) => (
            <article key={kind}>
              <div className={css.bar}>
                <h3>
                  <ScrollText size={16} /> {kind}
                </h3>
                <button
                  className={css.inline}
                  onClick={() =>
                    go({
                      view: "Execution",
                      project: p.id,
                      step: origins[kind],
                    })
                  }
                >
                  {team.steps[origins[kind]][0]} <ArrowUpRight size={15} />
                </button>
              </div>
              {[...versions].reverse().map((v) => (
                <details key={v.version} open={q ? true : undefined}>
                  <summary>
                    {v.files.map((f) => f.name).join(", ")} · v{v.version}
                    <small>
                      {v.version === p.sources[kind].at(-1)?.version
                        ? "Current"
                        : "Earlier version"}{" "}
                      · {when(v.at)}
                    </small>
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
            </article>
          ))}
          <details>
            <summary>Page scope · {p.pages.length} pages</summary>
            <p>{p.pages.join(" / ")}</p>
          </details>
        </div>
        {writable && (
          <aside>
            <Kicker>Version control</Kicker>
            <h3>Add source material</h3>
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
                <select
                  name="category"
                  value={kind}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="brief">Project brief</option>
                  <option value="brand">Brand materials</option>
                  <option value="transcript">Discovery transcript</option>
                  <option value="seo">Search research</option>
                </select>
              </label>
              <Materials />
              <p>
                Saving v{(p.sources[kind]?.length ?? 0) + 1} reopens{" "}
                {team.steps[origins[kind]][0]} and its dependent work. Earlier
                versions remain available.
              </p>
              <small>
                Drafts use excerpts up to 6,000 characters per source set.
              </small>
              <button className="btn primary" disabled={busy}>
                Save source version
              </button>
            </form>
          </aside>
        )}
      </div>
    </section>
  );
}

export function AuditTrail({ p }: { p: Project }) {
  const [actor, filter] = useState("");
  const [query, search] = useState("");
  const events = [...p.history]
    .reverse()
    .filter(
      (h) =>
        (!actor || actor === h.actor) &&
        [h.event, h.detail, h.actor, "r" + h.revision]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  return (
    <section className={s.panel}>
      <header>
        <HandoffBackdrop warm={false} />
        <FieldTitle icon={ScrollText} title={p.name}>
          Audit history · {p.history.length} events
        </FieldTitle>
        <div className={s.controls}>
          <label className={s.search}>
            <Search size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => search(e.target.value)}
              aria-label="Search history"
              placeholder="Search activity, notes or revision"
            />
          </label>
          <select
            aria-label="Filter by contributor"
            value={actor}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All contributors</option>
            {[...new Set(p.history.map((h) => h.actor))].map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
      </header>
      <ol className={s.events}>
        {events.map((h) => (
          <li key={h.revision}>
            <time dateTime={h.at}>{when(h.at)}</time>
            <span>
              {h.event === "approved" ? (
                <Check size={14} />
              ) : (
                <CalendarDays size={13} />
              )}
            </span>
            <div>
              <h3>
                {h.event}{" "}
                <small>
                  r{h.revision} · {h.actor}
                </small>
              </h3>
              <p>{h.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      {!events.length && (
        <p role="status">
          No matching activity. Clear the search or select all contributors.
        </p>
      )}
    </section>
  );
}

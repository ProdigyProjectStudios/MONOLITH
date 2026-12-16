"use client";
import { useEffect, useState } from "react";
import {
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  FileCheck2,
  ArrowRight,
} from "lucide-react";
import { request } from "../lib/client";
import type { Desk } from "../lib/team";
import type { Visit } from "../lib/teamWork";
import s from "./CreativeStudio.module.css";

const devices = [
  ["Full width", Monitor, "100%"],
  ["Tablet", Tablet, "768px"],
  ["Phone", Smartphone, "375px"],
] as const;
const studies = ["Editorial", "Modern", "Organic"];
type Response = { documents: Record<string, string>; sha256: string | null };

// Keep the saved document separate from the preview shell. Disable embedded
// navigation in the opaque frame. The page strip selects the other ZIP files.
function frame(html: string) {
  return html
    .replace(
      "<head>",
      `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">`,
    )
    .replaceAll("<a ", "<a inert ");
}

export function WebsiteProof({
  desk: { p, team },
  visit,
}: {
  desk: Desk;
  visit: Visit;
}) {
  const node = p.nodes.build;
  const build = node.versions.at(-1);
  const current =
    build && ["review", "approved"].includes(node.state) ? build : null;
  const sample =
    !current && team.identity.role === "demo" && !build && !node.ready;
  if (!current && !sample) return null;
  return (
    <Proof
      key={p.id + ":" + p.revision}
      pages={current ? p.pages : ["Home", "About", "Contact"]}
      url={
        current
          ? "team/projects/" +
            encodeURIComponent(p.id) +
            "/site?preview=true&revision=" +
            p.revision
          : null
      }
      digest={current?.sha256}
      version={current?.version}
      name={current ? p.name : "Willow Advisory"}
      inputs={
        current
          ? Object.entries(current.inputs).map(([step, v]) => ({
              label: team.steps[step][0] + " v" + v,
              open: () => visit({ view: "Execution", project: p.id, step }),
            }))
          : []
      }
    />
  );
}
function Proof({
  pages,
  url,
  digest,
  version,
  name,
  inputs,
}: {
  pages: string[];
  url: string | null;
  digest?: string;
  version?: number;
  name: string;
  inputs: { label: string; open: () => void }[];
}) {
  const [style, choose] = useState(studies[0]);
  const [index, select] = useState(0);
  const [device, resize] = useState(0);
  const [attempt, retry] = useState(0);
  const [result, set] = useState<{
    key: string;
    docs?: Record<string, string>;
    error?: string;
  }>();
  const key = url ?? "team/demo/site?style=" + style;
  useEffect(() => {
    const controller = new AbortController();
    request(key, { signal: controller.signal, cache: "no-store" })
      .then((data: Response) => {
        if (url && (!digest || digest !== data.sha256))
          throw Error(
            "The preview no longer matches this version. Refresh the project.",
          );
        if (!controller.signal.aborted) set({ key, docs: data.documents });
      })
      .catch((e) => {
        if (!controller.signal.aborted) set({ key, error: e.message });
      });
    return () => controller.abort();
  }, [key, digest, url, attempt]);
  const file = index === 0 ? "index.html" : "page-" + (index + 1) + ".html";
  const loaded = result?.key === key ? result : undefined;
  const html = loaded?.docs?.[file];
  return (
    <section className={s.studio} aria-label="Website proof">
      <header>
        <h3>
          <Globe size={21} />
          {name}
        </h3>
        {url ? (
          <span>Saved build · v{version}</span>
        ) : (
          <div
            role="group"
            aria-label="Practice site direction"
            className={s.devices}
          >
            {studies.map((d) => (
              <button
                key={d}
                aria-pressed={style === d}
                onClick={() => choose(d)}
              >
                {d}
              </button>
            ))}
          </div>
        )}
      </header>
      <div className={s.toolbar}>
        <div className={s.devices} role="group" aria-label="Website pages">
          {pages.map((page, i) => (
            <button
              key={i}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              {page}
            </button>
          ))}
        </div>
        <div className={s.devices} role="group" aria-label="Website viewport">
          {devices.map(([label, Icon], i) => (
            <button
              key={label}
              aria-label={label}
              title={label}
              aria-pressed={device === i}
              onClick={() => resize(i)}
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      </div>
      {!url && (
        <div className={s.kicker}>
          Practice site · Fictional example · No project changes
        </div>
      )}
      <div className={s.viewport}>
        {html ? (
          <iframe
            key={file}
            title={"Website proof · " + pages[index]}
            sandbox=""
            referrerPolicy="no-referrer"
            style={{ maxWidth: devices[device][2] }}
            srcDoc={frame(html)}
          />
        ) : loaded ? (
          <div role="alert">
            {loaded.error || "Page unavailable."}{" "}
            <button
              className={s.quiet}
              onClick={() => {
                set(undefined);
                retry((x) => x + 1);
              }}
            >
              Retry
            </button>
          </div>
        ) : (
          <span role="status">Loading proof…</span>
        )}
      </div>
      <div className={s.toolbar}>
        <small>
          Use the page controls above to navigate. Enquiries are disabled.
        </small>
        {url && digest && (
          <span className={s.kicker} title={digest}>
            <FileCheck2 size={16} /> Site SHA-256 · {digest.slice(0, 12)}
          </span>
        )}
      </div>
      {url && (
        <div className={s.devices}>
          <span className={s.kicker}>Approved inputs</span>
          {inputs.map((x) => (
            <button key={x.label} onClick={x.open}>
              {x.label}
              <ArrowRight size={14} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

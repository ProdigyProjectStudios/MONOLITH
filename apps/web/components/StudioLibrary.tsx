"use client";
import { useState } from "react";
import { BookmarkPlus, Layers, Sparkles } from "lucide-react";
import { type Desk, type Territory, when } from "../lib/team";
import { readable } from "../lib/studioTools";
import { typeStyle } from "../lib/brandKit";
import { Mark } from "./StudioProof";
import s from "./Craft.module.css";

export function StudioLibrary({
  desk,
  step,
  page = 0,
  concept,
  wording,
  selection = "",
  load,
  editable,
}: {
  desk: Desk;
  step: string;
  page?: number;
  concept?: Territory;
  wording?: string;
  selection?: string;
  load: (v: string | Territory) => void;
  editable: boolean;
}) {
  const { p, team, busy, send } = desk;
  const [open, toggle] = useState(false);
  const [focus, choose] = useState(concept ? "Distinctive" : "More concise");
  const node = p.nodes[step],
    version = node.versions.at(-1)!;
  const list = (node.alternatives ?? [])
    .filter((x) => x.page === page)
    .reverse();
  const duplicate = list.some((x) =>
    typeof x.value === "string"
      ? x.value === wording?.trim()
      : concept &&
        Object.entries(x.value).every(
          ([k, v]) => concept[k as keyof Territory] === v,
        ),
  );
  const original = version.text.split(/\r?\n/)[page];
  const saved = concept || original === wording;
  const unique = !selection || original?.split(selection).length === 2;
  async function save(model: boolean) {
    if (
      model &&
      !window.confirm(
        "Send the saved draft, project excerpts, approved inputs, guidance and selection to the configured provider? One request for three options. Charges may apply.",
      )
    )
      return;
    if (
      await send("alternatives", {
        step,
        page,
        ...(model
          ? { explore: focus, selection }
          : concept
            ? { concept }
            : { wording }),
      })
    )
      toggle(true);
  }
  return (
    <div className={s.library}>
      <div className={s.row}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <Layers size={15} />
          Project library · {list.length}
        </button>
        {editable && (
          <button
            type="button"
            disabled={busy || duplicate || (!concept && !wording?.trim())}
            onClick={() => void save(false)}
          >
            <BookmarkPlus size={15} />
            {duplicate
              ? "In library"
              : concept
                ? "Save concept"
                : "Save page option"}
          </button>
        )}
        {team.ai && editable && (
          <details className={s.expand}>
            <summary>
              <Sparkles size={14} /> Explore with AI
            </summary>
            <p>
              {!saved
                ? "Save this edited page as a draft version before refining it."
                : !unique
                  ? "Select a passage that occurs only once."
                  : selection
                    ? "Only this passage will change."
                    : "Explore three alternatives to the saved version."}
            </p>
            {selection && <blockquote>{selection}</blockquote>}
            <div className={s.row}>
              <label>
                Exploration goal{" "}
                <select value={focus} onChange={(e) => choose(e.target.value)}>
                  {[
                    "Closer to brief",
                    "Distinctive",
                    "More concise",
                    "More persuasive",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                disabled={busy || !saved || !unique || selection.length > 1500}
                onClick={() => void save(true)}
              >
                Generate three options
              </button>
            </div>
          </details>
        )}
      </div>
      {open && (
        <div className={s.reveal}>
          <small>
            {list.length
              ? "Shared with the project team · Latest 30 options · Check against current inputs before use."
              : "Save an option to compare it here across sessions. The approved version stays unchanged."}
          </small>
          <div className={s.options}>
            {list.map((opt) => {
              const v = opt.value;
              return (
                <div key={opt.id} className={s.option}>
                  {typeof v === "string" ? (
                    <>
                      <b>{v.trim().split(/\s+/).length} words</b>
                      <p>{v}</p>
                    </>
                  ) : (
                    <>
                      <div
                        className={s.thumbnail}
                        style={{
                          ...typeStyle(v.typography),
                          backgroundColor: v.ink,
                          color: readable(v.ink),
                        }}
                      >
                        <Mark
                          index={["Editorial", "Modern", "Organic"].indexOf(
                            v.style,
                          )}
                        />
                        {v.headline || p.name}
                        <i
                          style={{
                            background:
                              "linear-gradient(90deg," +
                              v.ink +
                              " 33%," +
                              v.paper +
                              " 33% 66%," +
                              v.accent +
                              " 66%)",
                          }}
                        />
                      </div>
                      <b>
                        {v.style} · {v.typography}
                      </b>
                      <p>{v.positioning}</p>
                      <small>{v.voice}</small>
                    </>
                  )}
                  <small>
                    From v{opt.version} · {opt.actor} · {when(opt.at)} ·{" "}
                    {opt.origin === "Studio" ? "Studio" : "AI · " + opt.origin}
                  </small>
                  {(concept || editable) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => load(v)}
                    >
                      {concept ? "Preview concept" : "Use this wording"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

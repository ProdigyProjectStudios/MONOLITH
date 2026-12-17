"use client";
import { useState } from "react";
import { BookmarkPlus, Replace, Undo2 } from "lucide-react";
import {
  type Passage,
  revisePassage,
  voiceProfile,
} from "../lib/editorialReview";
import { previewEdits } from "../lib/studioTools";
import s from "./StudioTools.module.css";

export function EditorialTools({
  text,
  write,
  pages,
  index,
  replace,
  seo,
  busy,
  passage,
  preview,
  clear,
}: {
  passage?: Passage;
  preview: (v?: string) => void;
  clear: () => void;
  text: string;
  write: (t: string) => void;
  pages: string[];
  index: number;
  replace: (line: string) => void;
  seo: boolean;
  busy: boolean;
}) {
  const [last, remember] = useState<{
    before: string;
    after: string;
    index: number;
  }>();
  const [library, pin] = useState<Record<number, string[]>>({});
  const [find, search] = useState("");
  const [replacement, substitute] = useState("");
  const [undo, setUndo] = useState<{ before: string; after: string }>();
  const lines = text.split(/\r?\n/);
  const line = lines[index] ?? "";
  const saved = library[index] ?? [];
  const edits = previewEdits(text, find, replacement, seo);
  const updated = [...lines];
  for (const row of edits) updated[row.index] = row.after;
  const merged = updated.join("\n");
  const invalid = edits.some(
    (e) =>
      !e.after.trim() ||
      (seo &&
        (!e.after.includes("|") ||
          e.after.split("|").some((part) => !part.trim()))),
  );
  return (
    <div className={s.tools}>
      {passage &&
      !seo &&
      line.slice(passage.start, passage.start + passage.text.length) ===
        passage.text ? (
        <PassageEditor
          key={JSON.stringify([index, passage])}
          preview={preview}
          range={passage}
          line={line}
          available={16000 - text.length + line.length}
          cancel={clear}
          busy={busy}
          apply={(next) => {
            remember({ before: line, after: next, index });
            replace(next);
          }}
        />
      ) : (
        !seo && (
          <small>Select a sentence or phrase to try an edit in context.</small>
        )
      )}
      {last && last.index === index && line === last.after && (
        <div className={s.actions}>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              replace(last.before);
              remember(undefined);
            }}
          >
            <Undo2 size={14} /> Undo passage edit
          </button>
        </div>
      )}
      <div className={s.actions}>
        <button
          type="button"
          disabled={
            busy || !line.trim() || saved.includes(line) || saved.length >= 3
          }
          onClick={() => pin({ ...library, [index]: [...saved, line] })}
        >
          <BookmarkPlus size={15} /> Pin variant
        </button>
        <small>
          {saved.length} / 3 · {pages[index]}
        </small>
      </div>
      {saved.length > 0 && (
        <div className={s.variants}>
          {saved.map((v, i) => (
            <div key={i}>
              <strong>
                Option {i + 1} · {v.trim().split(/\s+/).length} words
              </strong>
              <p>{v}</p>
              <div className={s.actions}>
                <button
                  type="button"
                  disabled={busy || v === line}
                  onClick={() => replace(v)}
                >
                  {v === line ? "In draft" : "Use option " + (i + 1)}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    pin({
                      ...library,
                      [index]: saved.filter((_, j) => j !== i),
                    })
                  }
                >
                  Remove option {i + 1}
                </button>
              </div>
            </div>
          ))}
          <small>
            Options stay on this page until you save or leave the studio.
          </small>
        </div>
      )}
      <details>
        <summary>
          <Replace size={15} /> Replace across pages
        </summary>
        <div className={s.fields}>
          <label>
            Find wording
            <input
              maxLength={150}
              value={find}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label>
            Replace with
            <input
              maxLength={240}
              value={replacement}
              onChange={(e) => substitute(e.target.value)}
            />
          </label>
        </div>
        <small>
          Exact, case-sensitive matches. Leave replacement empty to delete.
          {seo ? " Title separators stay locked." : ""}
        </small>
        {edits.map(({ index, before, after }) => (
          <div key={index} className={s.change}>
            <strong>{pages[index] ?? "Extra line"}</strong>
            <p>
              <del>{before}</del>
            </p>
            <p>{after}</p>
          </div>
        ))}
        {invalid && (
          <p role="alert">Keep each page and its required fields populated.</p>
        )}
        {merged.length > 16000 && (
          <p role="alert">Draft exceeds 16,000 characters.</p>
        )}
        <div className={s.actions}>
          <button
            type="button"
            disabled={busy || !edits.length || invalid || merged.length > 16000}
            onClick={() => {
              setUndo({ before: text, after: merged });
              clear();
              write(merged);
              search("");
              substitute("");
            }}
          >
            Apply to {edits.length} {edits.length === 1 ? "page" : "pages"}
          </button>
          {undo?.after === text && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                clear();
                write(undo.before);
                setUndo(undefined);
              }}
            >
              <Undo2 size={14} /> Undo replacement
            </button>
          )}
        </div>
      </details>
    </div>
  );
}

function PassageEditor({
  preview,
  range,
  line,
  available,
  apply,
  cancel,
  busy,
}: {
  range: Passage;
  preview: (v?: string) => void;
  line: string;
  available: number;
  apply: (v: string) => void;
  cancel: () => void;
  busy: boolean;
}) {
  const [edit, revise] = useState(range.text);
  const result = revisePassage(line, range, edit);
  const changed = result && result !== line;
  const before = voiceProfile(line),
    after = voiceProfile(result ?? line);
  return (
    <section className={s.passage} aria-label="Passage refinement">
      <label>
        Refine selection
        <textarea
          rows={2}
          value={edit}
          onChange={(e) => {
            const wording = e.target.value;
            revise(wording);
            const next = revisePassage(line, range, wording);
            preview(next !== line ? next : undefined);
          }}
        />
      </label>
      {changed && (
        <div className={s.redline}>
          {line.slice(0, range.start)}
          <del>{range.text}</del> <ins>{edit.trim()}</ins>
          {line.slice(range.start + range.text.length)}
        </div>
      )}
      <small aria-live="polite">
        {!result
          ? "Enter one line of wording."
          : result.length > available
            ? "Draft exceeds 16,000 characters."
            : changed
              ? "Page words " +
                before.words +
                " → " +
                after.words +
                " · Sentences with claims " +
                before.claims +
                " → " +
                after.claims +
                " · Invitations " +
                before.invitations +
                " → " +
                after.invitations
              : "Only the selected text will change."}
      </small>
      <div className={s.actions}>
        <button
          type="button"
          disabled={busy || !changed || !result || result.length > available}
          onClick={() => result && apply(result)}
        >
          Apply to draft
        </button>
        <button type="button" onClick={cancel}>
          Cancel edit
        </button>
      </div>
    </section>
  );
}

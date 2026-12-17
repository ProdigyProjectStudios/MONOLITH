import { useState } from "react";
import { ArrowUpRight, ScanLine } from "lucide-react";
import { reviewPages } from "../lib/editorialReview";
import s from "./Craft.module.css";

export function EditorialReview({
  pages,
  lines,
  index,
  select,
  locate,
  seo,
}: {
  pages: string[];
  lines: string[];
  index: number;
  select: (i: number) => void;
  locate: (v: string, start: number) => void;
  seo: boolean;
}) {
  const [expanded, show] = useState(false);
  const rows = reviewPages(lines, pages, seo);
  const selected = rows[index];
  const flagged = rows.filter((row) => row.issues.length);
  const longest = Math.max(1, ...rows.map((row) => row.words));
  return (
    <div className={s.audit}>
      <button
        type="button"
        className={s.auditTrigger}
        onClick={() => show(!expanded)}
        aria-expanded={expanded}
      >
        <ScanLine size={17} /> Review all pages{" "}
        <span>{flagged.length} to check</span>
        <i aria-hidden>
          {rows.slice(0, 36).map((r, i) => (
            <b
              key={i}
              data-alert={!!r.issues.length}
              style={{ height: Math.max(14, (r.words / longest) * 100) + "%" }}
            />
          ))}
        </i>
      </button>
      {expanded && (
        <div className={s.reveal}>
          <div className={s.auditGrid}>
            <div>
              {rows.map((r, i) => (
                <button
                  type="button"
                  key={i}
                  data-issue={!!r.issues.length}
                  onClick={() => select(i)}
                  aria-pressed={i === index}
                >
                  <span>
                    {r.name} · {r.words} words
                  </span>
                  <small>{r.issues.join(" · ") || "No flags"}</small>
                </button>
              ))}
            </div>
            <div>
              <h4>
                {selected.name} · {selected.average} words per sentence
              </h4>
              <div
                className={s.rhythm}
                aria-label="Sentence lengths"
                role="group"
              >
                {selected.parts.map((sentence, i) => {
                  const count = sentence.split(/\s+/).length;
                  return (
                    <button
                      type="button"
                      key={i}
                      onClick={() => locate(sentence, selected.starts[i])}
                      aria-label={
                        "Edit sentence " + (i + 1) + " · " + count + " words"
                      }
                      title={count + " words"}
                      data-alert={count > 25}
                      style={
                        {
                          "--length": Math.min(100, count * 3 + 5) + "%",
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
              </div>
              <p>
                Each bar is one sentence. Amber marks over 25 words. Select a
                bar or sentence to edit it.
              </p>
              {selected.parts.map((sentence, i) => (
                <button
                  type="button"
                  key={i}
                  onClick={() => locate(sentence, selected.starts[i])}
                >
                  <span>
                    {sentence} <ArrowUpRight size={13} />
                  </span>
                </button>
              ))}
            </div>
          </div>
          <small>
            English wording checks flag claims, long sentences, generic phrases,
            repeated openings and missing invitations. Review these signals with
            your brief. Conversion requires audience data.
          </small>
        </div>
      )}
    </div>
  );
}

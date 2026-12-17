import { useState } from "react";
import { type Desk } from "../lib/team";
import { compareLanguage, voiceProfile } from "../lib/editorialReview";
import { specialistContext } from "../lib/teamWork";
import s from "./Craft.module.css";

export function VoiceLens({
  desk,
  step,
  text,
  current,
  page,
}: {
  desk?: Desk;
  page?: string;
  current?: string;
  step: string;
  text: string;
}) {
  const p = desk?.p;
  const [whole, setWhole] = useState(false);
  const [reference, compare] = useState("");
  const visual = step === "creative" || step === "brand";
  const context = desk && specialistContext(desk.team, desk.p, step);
  const position = context?.approved.find((r) => r.step === "position");
  const source = p?.sources[step === "seo" ? "seo" : "brief"]?.at(-1);
  const basis = position?.text || source?.text || "";
  const caption = position
    ? "Signed positioning v" + position.version
    : source
      ? (step === "seo" ? "Search material" : "Intake brief") +
        " v" +
        source.version +
        " · source only"
      : "No project wording to compare";
  const selected = whole || current === undefined ? text : current;
  const result = compareLanguage(selected, basis, reference);
  const a = voiceProfile(selected),
    b = voiceProfile(reference);
  const traits = [
    ["Words per sentence", a.average, b.average],
    ["Reader address", a.addressed, b.addressed],
    ["Invitations", a.invitations, b.invitations],
    ["Claims to check", a.claims, b.claims],
  ] as const;
  const draft = p?.nodes[step].versions.at(-1);
  const brief = draft?.creative_brief;
  const controls =
    p?.knowledge?.filter(
      (g) => g.status === "approved" && g.targets.includes(step),
    ) || [];
  const flags = [...new Set([...result.generic, ...result.claims])];
  const words = (values: string[]) =>
    values.length ? values.slice(0, 12).join(" · ") : "None";
  return (
    <details className={s.lens}>
      <summary>
        {visual ? "Positioning comparison" : "Voice & evidence"}
        <small>
          {flags.length ? flags.length + " phrases to review" : caption}
        </small>
      </summary>
      {page && (
        <div
          className={s.scope}
          role="group"
          aria-label="Voice comparison scope"
        >
          <button
            type="button"
            aria-pressed={!whole}
            onClick={() => setWhole(false)}
          >
            {page}
          </button>
          <button
            type="button"
            aria-pressed={whole}
            onClick={() => setWhole(true)}
          >
            All pages
          </button>
        </div>
      )}
      <div className={s.lensBody}>
        <div>
          <b>{desk ? caption : "Willow Advisory · Practice"}</b>
          <p>
            {basis.slice(0, 400)}
            {basis.length > 400 ? "…" : ""}
          </p>
          {basis && (
            <>
              <small>Shared terms</small>
              <p>{words(result.matches)}</p>
            </>
          )}
          {page && (
            <div className={s.voice}>
              <small>
                Draft · {a.total} sentences{" "}
                {reference.trim() && <em>Sample · {b.total}</em>}
              </small>
              {traits.map(([label, left, right]) => (
                <div key={label}>
                  <span>
                    {label}{" "}
                    <b>
                      {left}
                      {reference.trim() && <em> / {right}</em>}
                    </b>
                  </span>
                  <i
                    style={{
                      width: (100 * left) / Math.max(1, left, right) + "%",
                    }}
                  />
                  {reference.trim() && (
                    <i
                      style={{
                        width: (100 * right) / Math.max(1, left, right) + "%",
                      }}
                    />
                  )}
                </div>
              ))}
              <small>
                Each pair compares counts on its own scale. The last three rows
                count sentences with a matching phrase. Check the context by
                reading the copy.
              </small>
            </div>
          )}
          {flags.length > 0 && (
            <>
              <small>Check for proof or replace with specific language</small>
              <p>{words(flags)}</p>
            </>
          )}
        </div>
        <div>
          <label>
            {visual
              ? "Compare with another positioning statement"
              : "Compare with a voice sample"}
            <textarea
              maxLength={1500}
              placeholder={
                visual
                  ? "Paste another promise to find repeated language"
                  : "Paste an example of the client’s writing"
              }
              rows={3}
              value={reference}
              onChange={(e) => compare(e.target.value)}
            />
          </label>
          {reference.trim() && (
            <>
              <small>In both</small>
              <p>{words(result.repeated)}</p>
              <small>Only in this {visual ? "direction" : "draft"}</small>
              <p>{words(result.separate)}</p>
            </>
          )}
          <small>
            Compares exact terms of four or more characters. Check meaning,
            originality and factual support separately. The comparison text
            stays local until you leave.
          </small>
        </div>
        {(controls.length > 0 || brief) && (
          <div>
            <b>Direction for this draft</b>
            {brief && (
              <p>
                {brief.tone} · {brief.latitude} · Up to {brief.max_words} words{" "}
                {visual ? "in the draft" : "per page"}
                {brief.include && " · Include “" + brief.include + "”"}
                {brief.exclude && " · Avoid “" + brief.exclude + "”"}
              </p>
            )}
            {controls.map((c) => (
              <p key={c.id}>
                #{c.id} · {c.kind} · {c.text}
              </p>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

"use client";
import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Check, Monitor, Smartphone, Type } from "lucide-react";
import { specialistContext } from "../lib/teamWork";
import type { Desk } from "../lib/team";
import s from "./CreativeStudio.module.css";

const directions = [
  {
    name: "Editorial",
    ink: "#152F32",
    paper: "#F5F0E4",
    accent: "#DEA361",
    face: "Georgia, serif",
    type: "Serif headlines",
    voice: "Measured and reassuring. Lead with the reader’s question.",
  },
  {
    name: "Modern",
    ink: "#202248",
    paper: "#F0EFFF",
    accent: "#B4ADFF",
    face: '"DM Sans Variable", sans-serif',
    type: "Sans serif headlines",
    voice: "Direct and confident. Open with one specific benefit.",
  },
  {
    name: "Organic",
    ink: "#382326",
    paper: "#FFF2EC",
    accent: "#ED927C",
    face: "Georgia, serif",
    type: "Italic serif headlines",
    voice:
      "Warm and conversational. Use plain words and a personal invitation.",
  },
];
type Change = (value: string) => void;
type Props = { desk: Desk; step: string; text: string; write?: Change };
const colourPattern = /#[a-fA-F0-9]{6}\b/;
const count = (words: string) =>
  words.trim().split(/\s+/).filter(Boolean).length;
function contrast(hex: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 1.05 / (rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 + 0.05);
}
function BrandBoard({ desk: { p, busy }, text, write, step }: Props) {
  const [chosen, pick] = useState<number>();
  const [compare, setCompare] = useState(false);
  const stored = text.match(/^Visual direction · (.*)$/m)?.[1];
  const [headline, change] = useState<string>();
  const sample = headline ?? stored?.split(" · Headline · ")[1] ?? "";
  const [custom, tint] = useState<string>();
  const match = (stored ?? text).match(colourPattern)?.[0];
  const idx =
    chosen ??
    Math.max(
      0,
      directions.findIndex((d) =>
        stored
          ? stored.startsWith(d.name + " direction")
          : d.ink === match?.toUpperCase(),
      ),
    );
  const d = directions[idx];
  const ink = custom ?? (chosen == null && match ? match : d.ink);
  const ratio = contrast(ink);
  const line = sample.trim() || p.name;
  const apply = () => {
    const specification = [
      d.name + " direction",
      ink + " primary",
      d.paper + " background",
      d.accent + " accent",
      d.type,
      d.voice,
      sample.trim() && "Headline · " + sample.trim(),
    ]
      .filter(Boolean)
      .join(" · ");
    const current = text.replace(/^Visual direction · .*$/m, "").trimEnd();
    const base =
      step === "creative" ? current.replace(colourPattern, ink) : current;
    write?.(base + "\nVisual direction · " + specification);
  };
  return (
    <div className={s.studio}>
      <header>
        <h3>Identity studies</h3>
        <button
          type="button"
          className={s.apply}
          aria-pressed={compare}
          onClick={() => setCompare(!compare)}
        >
          {compare ? "Single preview" : "Compare directions"}
        </button>
      </header>
      <div className={s.choices} role="group" aria-label="Visual directions">
        {directions.map((choice, i) => (
          <button
            type="button"
            key={choice.name}
            onClick={() => {
              pick(i);
              tint(undefined);
            }}
            aria-pressed={i === idx}
          >
            <span style={{ background: choice.ink }}>
              <i style={{ background: choice.paper }} />
              <i style={{ background: choice.accent }} />
            </span>
            {choice.name}
          </button>
        ))}
      </div>
      {compare && (
        <div className={s.samples}>
          {directions.map((choice, i) => (
            <button
              type="button"
              key={choice.name}
              aria-pressed={i === idx}
              aria-label={"Preview " + choice.name}
              style={{ background: choice.paper, color: choice.ink }}
              onClick={() => {
                pick(i);
                tint(undefined);
              }}
            >
              <span>{choice.name}</span>
              <strong
                style={{
                  fontFamily: choice.face,
                  fontStyle: i === 2 ? "italic" : "normal",
                }}
              >
                {line}
              </strong>
              <span>{choice.voice}</span>
              <i style={{ background: choice.accent }} />
            </button>
          ))}
        </div>
      )}
      <div
        className={s.board}
        style={
          {
            "--ink": ink,
            "--paper": d.paper,
            "--accent": d.accent,
            "--face": d.face,
            "--slant": idx === 2 ? "italic" : "normal",
            "--on-ink": ratio >= 4.5 ? "#fff" : "#000",
          } as CSSProperties
        }
      >
        <div className={s.poster}>
          <div>
            {p.name}
            <ArrowUpRight size={20} />
          </div>
          <strong>{line}</strong>
          <div>
            <span>{p.pages[0]}</span>
            <span>{p.pages.at(-1)}</span>
          </div>
        </div>
        <div className={s.card}>
          <svg viewBox="0 0 240 180" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => (
              <ellipse
                key={i}
                cx="120"
                cy="90"
                rx={50 + i * 2.35}
                ry={23 + i * 1.6}
                transform={`rotate(${i * (idx === 0 ? 6 : idx === 1 ? 10 : 4)} 120 90)`}
              />
            ))}
          </svg>
          <b>{p.name}</b>
        </div>
        <div className={s.swatches}>
          {[ink, d.paper, d.accent].map((hex, i) => (
            <span
              key={i}
              style={{
                background: hex,
                color: contrast(hex) >= 4.5 ? "white" : "black",
              }}
            >
              {hex}
            </span>
          ))}
        </div>
      </div>
      <div className={s.custom}>
        <label>
          Primary ink
          <input
            type="color"
            value={ink}
            onChange={(e) => tint(e.target.value.toUpperCase())}
          />
        </label>
        <label>
          Try a headline
          <input
            type="text"
            maxLength={140}
            placeholder={p.name}
            value={sample}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      </div>
      <div className={s.note}>
        <Type size={17} />
        <div>
          <b>{d.type}</b>
          <p>{d.voice}</p>
          <small>
            White on {ink} · {ratio.toFixed(2)}∶1 ·{" "}
            {ratio >= 4.5
              ? "Passes AA for normal text"
              : "Choose a darker colour for normal text"}
          </small>
        </div>
      </div>
      {write && (
        <button
          type="button"
          disabled={busy}
          className={s.apply}
          onClick={apply}
        >
          Use direction in draft <ArrowUpRight size={15} />
        </button>
      )}
      <small>
        Concepts stay local. Save the draft to submit the direction for review.
        The site builder uses the first colour in approved creative direction.
      </small>
    </div>
  );
}
function Editorial({ desk: { p, team, busy }, step, text, write }: Props) {
  const [index, select] = useState(0);
  const [phone, resize] = useState(false);
  const [compare, showOriginal] = useState(false);
  const page = p.pages[index];
  const versions = p.nodes[step].versions;
  const last = versions.at(-1);
  const reference = last?.text === text ? versions.at(-2) : last;
  const earlier = reference?.text.split(/\r?\n/)[index];
  const lines = text.split(/\r?\n/);
  const current = lines[index] ?? "";
  const context = specialistContext(team, p, step);
  const seo = step === "seo";
  const source = context.approved.find((x) => x.step === "seo");
  const metadata = seo ? current : (source?.text.split(/\r?\n/)[index] ?? "");
  const [title, ...rest] = metadata.split("|");
  const description = rest.join("|").trim();
  const target = seo ? description : current;
  const brand = context.approved.find((x) => x.step === "brand");
  const approvedDirection = brand?.text.match(
    /^Visual direction · (.*)$/m,
  )?.[1];
  const approvedColour = approvedDirection?.match(colourPattern)?.[0];
  const voice =
    approvedDirection?.split(" · ")[5] ??
    brand?.text.split(/Voice · /)[1]?.split("\n")[0];
  const claims = Array.from(
    new Set(
      target.match(
        /\b(?:guarantee(?:d|s)?|always|never|best|fastest|only|number one|proven)\b|\d+(?:\.\d+)?%/gi,
      ) ?? [],
    ),
  );
  const checks = [
    [!!current.trim(), "Page populated"],
    [
      !!title.trim() && !!description,
      seo ? "Title and description" : "Approved search metadata",
    ],
    [
      !!current.trim() &&
        lines.every(
          (x, j) =>
            j === index ||
            x.trim().toLowerCase() !== current.trim().toLowerCase(),
        ),
      "Distinct line",
    ],
    ...(seo
      ? []
      : [
          [
            /(contact|talk|call|book|visit|enquir|get in touch|request|explore|discover|start|find out|learn more)/i.test(
              target,
            ),
            "Invitation detected",
          ],
        ]),
  ] as const;
  function replace(line: string) {
    const next = Array.from(
      { length: Math.max(p.pages.length, lines.length) },
      (_, i) =>
        i === index ? line.replace(/[\r\n]+/g, " ") : (lines[i] ?? ""),
    );
    write?.(next.join("\n"));
  }
  return (
    <div className={s.studio}>
      <header>
        <h3>{seo ? "Search preview" : "Page studio"}</h3>
        <span>
          {lines.slice(0, p.pages.length).filter((x) => x.trim()).length} /{" "}
          {p.pages.length} populated
        </span>
      </header>
      <div role="group" className={s.pages} aria-label="Sitemap pages">
        {p.pages.map((name, i) => (
          <button
            key={i}
            type="button"
            onClick={() => select(i)}
            aria-pressed={i === index}
          >
            {lines[i]?.trim() && <Check size={12} />} {name}
          </button>
        ))}
      </div>
      <header>
        <strong>
          {page} · {count(target)} words
        </strong>
        <div className={s.devices}>
          {reference && (
            <button
              type="button"
              aria-pressed={compare}
              onClick={() => showOriginal(!compare)}
            >
              Compare v{reference.version}
            </button>
          )}
          <button
            type="button"
            aria-label="Desktop preview"
            aria-pressed={!phone}
            onClick={() => resize(false)}
          >
            <Monitor size={17} />
          </button>
          <button
            type="button"
            aria-label="Phone preview"
            aria-pressed={phone}
            onClick={() => resize(true)}
          >
            <Smartphone size={17} />
          </button>
        </div>
      </header>
      <div
        className={s.paper}
        data-phone={phone}
        style={
          approvedColour
            ? { borderTop: "8px solid " + approvedColour }
            : undefined
        }
      >
        <div>
          {p.name} <span> / {page}</span>
        </div>
        <strong>{seo ? title.trim() || "Add a page title" : page}</strong>
        <p>
          {target || (seo ? "Add a description" : "No copy for this page yet.")}
        </p>
        {!seo && <b>Contact us ↗</b>}
      </div>
      {reference && compare && (
        <div className={s.before}>
          <small>
            Earlier text · v{reference.version} · {page}
          </small>
          <p>{earlier || "No text"}</p>
          {write && earlier && earlier !== current && (
            <button
              type="button"
              className={s.apply}
              disabled={busy}
              onClick={() => replace(earlier)}
            >
              Restore this page in draft
            </button>
          )}
        </div>
      )}
      {write && (
        <label>
          Edit {page} {seo ? "search listing" : "copy"}
          <textarea
            aria-label={"Edit page " + (index + 1)}
            value={current}
            readOnly={busy}
            onChange={(e) => replace(e.target.value)}
          />
        </label>
      )}
      {source && (
        <div className={s.note}>
          <div>
            <small>Approved search strategy · v{source.version}</small>
            <p>
              {title.trim()} · {description}
            </p>
            {write && description && (
              <button
                type="button"
                className={s.apply}
                disabled={busy || current === description}
                onClick={() => replace(description)}
              >
                Use description as draft
              </button>
            )}
          </div>
        </div>
      )}
      {brand && voice && (
        <div className={s.note}>
          <div>
            <small>Approved brand voice · v{brand.version}</small>
            <p>{voice}</p>
          </div>
        </div>
      )}
      {claims.length > 0 && (
        <div className={s.caution}>
          Verify these phrases against the brief before approval.{" "}
          {claims.map((word) => (
            <mark key={word}>{word}</mark>
          ))}
        </div>
      )}
      <div className={s.checks}>
        {checks.map(([pass, label]) => (
          <span key={String(label)} data-pass={pass}>
            {pass ? "✓ " : "○ "}
            {label}
          </span>
        ))}
      </div>
      <small>
        Layout preview · suggestions are advisory. Review the saved version
        before approval.
      </small>
    </div>
  );
}
export function CreativeStudio(props: Props) {
  if (["brand", "creative"].includes(props.step))
    return <BrandBoard {...props} />;
  if (["copy", "seo"].includes(props.step)) return <Editorial {...props} />;
  return null;
}

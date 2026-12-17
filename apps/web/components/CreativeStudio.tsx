"use client";
import { useRef, useState, type CSSProperties } from "react";
import {
  ArrowUpRight,
  Check,
  Monitor,
  Smartphone,
  Palette,
  Layers,
  Maximize2,
  Minimize2,
  Columns2,
  Pipette,
  PenLine,
  ScanText,
  Clock3,
  CircleAlert,
} from "lucide-react";
import { specialistContext } from "../lib/teamWork";
import type { Desk, Territory } from "../lib/team";
import { compareLanguage, type Passage } from "../lib/editorialReview";
import { VoiceLens } from "./VoiceLens";
import { EditorialReview } from "./EditorialReview";
import { StudioLibrary } from "./StudioLibrary";
import { Moodboard } from "./Moodboard";
import {
  approaches,
  guideline,
  readStyle,
  typePairs,
  typeStyle,
} from "../lib/brandKit";
import craft from "./Craft.module.css";
import { EditorialTools } from "./EditorialTools";
import {
  adjustInk,
  contrast,
  readable,
  readColours,
  type Colours,
} from "../lib/studioTools";
import { StudioProof, Mark, photos } from "./StudioProof";
import s from "./CreativeStudio.module.css";

const directions = [
  {
    name: "Editorial",
    ink: "#152F32",
    paper: "#F5F0E4",
    accent: "#DEA361",
    face: '"Instrument Serif",Georgia,serif',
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
    face: '"Instrument Serif",Georgia,serif',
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
function palette(i: number, ink: string, colours: Colours = directions[i]) {
  const d = directions[i];
  return {
    "--ink": ink,
    "--paper": colours.paper,
    "--on-paper": readable(colours.paper),
    "--accent": colours.accent,
    "--face": d.face,
    "--slant": i === 2 ? "italic" : "normal",
    "--on-ink": contrast(ink) >= 4.5 ? "white" : "black",
  } as CSSProperties;
}
function DirectionComparison({
  desk,
  step,
  studies,
  chosen,
  pick,
  load,
}: {
  desk: Desk;
  step: string;
  studies: Territory[];
  chosen: number;
  pick: (i: number) => void;
  load: (v: Territory) => void;
}) {
  const { p, team } = desk;
  const [mode, show] = useState("Website");
  const [selected, select] = useState<Record<number, string>>({});
  const options = (p.nodes[step].alternatives ?? [])
    .filter((opt) => typeof opt.value !== "string")
    .reverse();
  const reference = specialistContext(team, p, step).approved.find(
    (x) => x.step === "position",
  );
  const evidence = reference?.text || p.sources.brief?.at(-1)?.text || "";
  const boards = studies.map((working, i) => {
    const option = options.find((opt) => opt.id === selected[i]);
    return {
      option,
      value:
        option && typeof option.value !== "string" ? option.value : working,
    };
  });
  const latest = Object.fromEntries(
    studies.map((d, i) => [
      i,
      options.find(
        (o) => typeof o.value !== "string" && o.value.style === d.style,
      )?.id ?? "",
    ]),
  );
  const language = boards.map(
    ({ value: v }) => v.headline + " " + v.positioning,
  );
  return (
    <div className={s.comparison}>
      <div className={s.toolbar}>
        <div className={s.devices} role="group" aria-label="Comparison format">
          {["Website", "Stationery", "Moodboard"].map((view) => (
            <button
              type="button"
              key={view}
              onClick={() => show(view)}
              aria-pressed={mode === view}
            >
              {view}
            </button>
          ))}
        </div>
        {options.length ? (
          <div className={s.devices}>
            <button
              type="button"
              onClick={() => select({})}
              aria-pressed={boards.every((b) => !b.option)}
            >
              Working directions
            </button>
            <button
              type="button"
              aria-pressed={boards.every(
                (b, i) => (b.option?.id ?? "") === latest[i],
              )}
              onClick={() => select(latest)}
            >
              <Layers size={15} /> Latest saved per style
            </button>
          </div>
        ) : (
          <small>
            Each direction keeps its own headline, imagery and palette.
          </small>
        )}
      </div>
      <div className={s.samples}>
        {boards.map(({ option, value: v }, slot) => {
          const i = directions.findIndex((d) => d.name === v.style);
          const ratio = contrast(v.ink, v.paper);
          const analysis = compareLanguage(
            language[slot],
            evidence,
            language.filter((_, k) => k !== slot).join(" "),
          );
          return (
            <div
              key={slot}
              className={s.study}
              style={{ ...palette(i, v.ink, v), ...typeStyle(v.typography) }}
            >
              {options.length > 0 && (
                <select
                  aria-label={"Source for direction " + (slot + 1)}
                  value={option?.id ?? ""}
                  onChange={(e) =>
                    select({ ...selected, [slot]: e.target.value })
                  }
                >
                  <option value="">Working · {studies[slot].style}</option>
                  {options.map((opt, n) => (
                    <option key={opt.id} value={opt.id}>
                      #{options.length - n} · {(opt.value as Territory).style} ·{" "}
                      {(opt.value as Territory).headline || "v" + opt.version}
                    </option>
                  ))}
                </select>
              )}
              <button
                type="button"
                className={s.chooseStudy}
                aria-pressed={!option && slot === chosen}
                aria-label={
                  option
                    ? "Preview saved direction " + (slot + 1)
                    : "Preview " + v.style
                }
                onClick={() => (option ? load(v) : pick(slot))}
              >
                <div className={s.art} key={mode + (option?.id ?? i)}>
                  {mode === "Moodboard" ? (
                    <Moodboard name={p.name} index={i} concept={v} />
                  ) : (
                    <StudioProof
                      index={i}
                      name={p.name}
                      headline={v.headline || p.name}
                      photo={photos.indexOf(v.photo)}
                      print={mode === "Stationery"}
                    />
                  )}
                </div>
                <div className={s.studyNote}>
                  <b>
                    0{slot + 1}　{v.style}{" "}
                    {option
                      ? "· v" + option.version
                      : slot === chosen
                        ? "· Selected"
                        : ""}
                  </b>
                  {mode !== "Moodboard" && (
                    <>
                      <span>{v.positioning}</span>
                      <small>{v.voice}</small>
                    </>
                  )}
                  <div className={s.proofKey}>
                    <i />
                    {v.typography} · {ratio.toFixed(2)}∶1 ·{" "}
                    {ratio >= 4.5 ? "AA" : "Check contrast"}
                  </div>
                </div>
              </button>
              <div className={s.words}>
                <small>Only in this direction</small>
                <span>
                  {analysis.separate.slice(0, 5).join(" · ") ||
                    "No distinct terms"}
                </span>
                <small>
                  {reference ? "In signed positioning" : "In the intake brief"}
                </small>
                <span>
                  {!evidence
                    ? "No reference supplied"
                    : analysis.matches.slice(0, 5).join(" · ") ||
                      "No exact matches"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <small>
        Wording compares headline and positioning terms across the three
        studies. Confirm any market claim with evidence. Contrast is measured
        for ink on paper.
      </small>
    </div>
  );
}

function BrandBoard({ desk, text, write, step }: Props) {
  const { p, team, busy } = desk;
  const [notes, setNotes] = useState<Record<number, Partial<Territory>>>({});
  const [mood, showMood] = useState(false);
  const brand =
    step === "creative"
      ? specialistContext(team, p, step).approved.find(
          (x) => x.step === "brand",
        )
      : undefined;
  const signed = brand?.text.match(/^Visual direction · (.*)$/m)?.[1];
  const baseStyle = directions.findIndex((d) =>
    signed?.startsWith(d.name + " direction"),
  );
  const [chosen, pick] = useState<number>();
  const [compare, setCompare] = useState(false);
  const stored = text.match(/^Visual direction · (.*)$/m)?.[1];

  const [custom, tint] = useState<Record<number, Colours>>({});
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
  function getPalette(i: number): Colours {
    const choice = directions[i];
    const original = stored?.startsWith(choice.name + " direction")
      ? readColours(stored)
      : undefined;
    return (
      custom[i] ??
      original ?? {
        ink: i === 0 && !stored && match ? match : choice.ink,
        paper: choice.paper,
        accent: choice.accent,
      }
    );
  }
  const colours = getPalette(idx);
  const { ink, paper, accent } = colours;
  const [print, setPrint] = useState(false);

  const [wide, enlarge] = useState(false);
  const ratio = contrast(ink, paper);
  function details(spec: string | undefined, i: number) {
    const parts = spec?.split(" · ");
    return {
      typography: readStyle(spec, i),
      voice: parts?.[5] || directions[i].voice,
      positioning:
        parts?.[6] === "Positioning"
          ? parts[7] || approaches[i]
          : approaches[i],
    };
  }
  function attributes(i: number) {
    return {
      ...details(
        stored?.startsWith(directions[i].name + " direction")
          ? stored
          : undefined,
        i,
      ),
      ...notes[i],
    };
  }
  const adjust = (patch: Partial<Territory>) =>
    setNotes({ ...notes, [idx]: { ...notes[idx], ...patch } });
  const { voice, positioning, typography } = attributes(idx);
  // Unedited studies audition the same headline. Each edited study retains
  // its own words, including an intentional empty headline.
  function study(i: number): Territory {
    const attrs = attributes(i);
    const original = stored?.startsWith(directions[i].name + " direction")
      ? stored
      : undefined;
    return {
      style: directions[i].name,
      photo: attrs.photo ?? photos[i],
      headline: (
        attrs.headline ??
        original?.split(" · Headline · ")[1] ??
        notes[idx]?.headline ??
        stored?.split(" · Headline · ")[1] ??
        ""
      ).trim(),
      ...getPalette(i),
      voice: attrs.voice.trim() || directions[i].voice,
      positioning: attrs.positioning.trim() || approaches[i],
      typography: attrs.typography,
    };
  }
  const concept = study(idx);
  const sample = notes[idx]?.headline ?? concept.headline;
  const photo = photos.indexOf(concept.photo);
  function chooseStudy(i: number) {
    if (
      notes[i]?.headline === undefined &&
      sample &&
      !stored?.startsWith(directions[i].name + " direction")
    ) {
      setNotes({ ...notes, [i]: { ...notes[i], headline: sample } });
    }
    pick(i);
  }
  function downloadGuide() {
    const a = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob([guideline(p.name, concept)], { type: "text/html" }),
    );
    a.href = url;
    a.download = "monolith-" + d.name.toLowerCase() + "-guidelines.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function load(v: Territory) {
    const i = directions.findIndex((x) => x.name === v.style);
    if (i < 0) return;
    pick(i);
    tint({ ...custom, [i]: { ink: v.ink, paper: v.paper, accent: v.accent } });
    setNotes({
      ...notes,
      [i]: {
        typography: v.typography,
        voice: v.voice,
        positioning: v.positioning,
        headline: v.headline,
        photo: v.photo,
      },
    });
    enlarge(false);
    setCompare(false);
    showMood(true);
  }
  const update = (patch: Partial<Colours>) =>
    tint({ ...custom, [idx]: { ...colours, ...patch } });
  function exportTokens() {
    const tokens = {
      direction: d.name,
      colours: { ink, paper, accent },
      type: typography + " / Sans",
      voice: concept.voice,
      positioning: concept.positioning,
      photo: concept.photo,
      headline: sample.trim(),
      status: "Concept",
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(tokens, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "monolith-" + d.name.toLowerCase() + "-concept.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const line = sample.trim() || p.name;
  const apply = () => {
    const specification = [
      d.name + " direction",
      ink + " primary",
      paper + " background",
      accent + " accent",
      typography + " / Sans",
      concept.voice,
      "Positioning",
      concept.positioning,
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
    <section
      className={s.studio}
      aria-label="Brand studio"
      style={{ ...palette(idx, ink, colours), ...typeStyle(typography) }}
    >
      <header>
        <h3>
          <Palette size={20} /> Identity studies
        </h3>
        <div className={s.devices}>
          {signed && baseStyle >= 0 && (
            <button
              type="button"
              onClick={() => {
                pick(baseStyle);
                setNotes({
                  ...notes,
                  [baseStyle]: {
                    ...details(signed, baseStyle),
                    headline: signed.split(" · Headline · ")[1] ?? "",
                  },
                });
                tint({
                  ...custom,
                  [baseStyle]: readColours(signed) ?? directions[baseStyle],
                });

                enlarge(false);
                setCompare(false);
              }}
            >
              Load approved brand v{brand?.version}
            </button>
          )}
          <button
            type="button"
            aria-pressed={compare}
            onClick={() => setCompare(!compare)}
          >
            <Columns2 size={16} />
            {compare ? "Single preview" : "Compare directions"}
          </button>
          {!compare && (
            <button
              type="button"
              aria-label="Expand artwork"
              aria-pressed={wide}
              onClick={() => enlarge(!wide)}
            >
              {wide ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>
          )}
        </div>
      </header>
      {compare ? (
        <DirectionComparison
          desk={desk}
          step={step}
          chosen={idx}
          studies={directions.map((_, i) => study(i))}
          pick={chooseStudy}
          load={load}
        />
      ) : (
        <div className={s.board} data-wide={wide}>
          <div className={s.canvas}>
            {mood ? (
              <Moodboard name={p.name} index={idx} concept={concept} />
            ) : (
              <StudioProof
                index={idx}
                name={p.name}
                headline={line}
                print={print}
                photo={photo}
              />
            )}
            <div className={s.toolbar}>
              <div className={s.devices}>
                <button
                  type="button"
                  aria-pressed={mood}
                  onClick={() => showMood(true)}
                >
                  <Palette size={16} /> Moodboard
                </button>
                <button
                  aria-pressed={!print && !mood}
                  onClick={() => {
                    setPrint(false);
                    showMood(false);
                  }}
                >
                  <Monitor size={16} />
                  Website
                </button>
                <button
                  aria-pressed={print && !mood}
                  onClick={() => {
                    setPrint(true);
                    showMood(false);
                  }}
                >
                  <Layers size={16} />
                  Stationery
                </button>
              </div>
              <div
                className={s.photos}
                role="group"
                aria-label="Study photography"
              >
                {photos.map((pic, i) => (
                  <button
                    key={pic}
                    aria-label={"Use " + pic + " photograph"}
                    aria-pressed={photo === i}
                    style={{ backgroundImage: `url(/studies/${pic}.jpg)` }}
                    onClick={() => adjust({ photo: pic })}
                  />
                ))}
              </div>
            </div>
          </div>
          {!wide && (
            <div className={s.inspector}>
              <div className={s.kicker}>Art direction</div>
              <div
                className={s.choices}
                role="group"
                aria-label="Visual directions"
              >
                {directions.map((choice, i) => (
                  <button
                    key={choice.name}
                    onClick={() => chooseStudy(i)}
                    aria-pressed={i === idx}
                    style={{
                      ...palette(i, getPalette(i).ink, getPalette(i)),
                      ...typeStyle(attributes(i).typography),
                    }}
                  >
                    <Mark index={i} />
                    {choice.name}
                  </button>
                ))}
              </div>
              <div className={s.specimen}>
                <span>Aa</span>
                <div>
                  <b>{typography} headlines</b>
                  <p>{concept.voice}</p>
                </div>
              </div>
              <div className={s.swatches}>
                {[ink, paper, accent].map((hex, i) => (
                  <span
                    key={i}
                    style={{
                      background: hex,
                      color: contrast(hex) >= 4.5 ? "white" : "black",
                    }}
                  >
                    {hex}
                    <>
                      <Pipette size={14} />
                      <input
                        aria-label={
                          ["Primary ink", "Background colour", "Accent colour"][
                            i
                          ]
                        }
                        type="color"
                        value={hex}
                        onInput={(e) =>
                          update({
                            [["ink", "paper", "accent"][i]]:
                              e.currentTarget.value.toUpperCase(),
                          })
                        }
                      />
                    </>
                  </span>
                ))}
              </div>
              <small>
                Ink on background · {ratio.toFixed(2)}∶1 ·{" "}
                {ratio >= 4.5
                  ? "Passes AA for normal text"
                  : "Below AA for normal text"}
              </small>
              <div className={s.devices}>
                {ratio < 4.5 && (
                  <button
                    type="button"
                    onClick={() => update({ ink: adjustInk(colours) })}
                  >
                    Adjust ink to AA
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    update({ ink: d.ink, paper: d.paper, accent: d.accent })
                  }
                >
                  Reset palette
                </button>
                <button type="button" onClick={exportTokens}>
                  Export concept
                </button>
                <button type="button" onClick={downloadGuide}>
                  Brand guidelines
                </button>
              </div>
              <label>
                Try a headline
                <input
                  type="text"
                  maxLength={140}
                  placeholder={p.name}
                  value={sample}
                  onChange={(e) =>
                    adjust({ headline: e.target.value.replaceAll("·", " ") })
                  }
                />
              </label>
              <details className={craft.expand}>
                <summary>Type, voice & positioning</summary>
                <label>
                  Type pairing
                  <select
                    value={typography}
                    onChange={(e) => adjust({ typography: e.target.value })}
                  >
                    {typePairs.map((t) => (
                      <option key={t} value={t}>
                        {t} + Sans
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Voice direction
                  <textarea
                    rows={2}
                    maxLength={220}
                    value={voice}
                    onChange={(e) =>
                      adjust({ voice: e.target.value.replace(/[·\r\n]/g, " ") })
                    }
                  />
                </label>
                <label>
                  Positioning hypothesis
                  <textarea
                    rows={3}
                    maxLength={220}
                    value={positioning}
                    onChange={(e) =>
                      adjust({
                        positioning: e.target.value.replace(/[·\r\n]/g, " "),
                      })
                    }
                  />
                </label>
                <small>
                  Compare the audience and promise with your brief. Validate any
                  claim to be different before sign-off.
                </small>
              </details>
              {write && (
                <button
                  type="button"
                  disabled={busy}
                  className={s.apply}
                  onClick={apply}
                >
                  Use direction in draft <ArrowUpRight size={16} />
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <VoiceLens
        desk={desk}
        step={step}
        text={[concept.headline, concept.positioning].join(" ")}
      />
      <StudioLibrary
        desk={desk}
        step={step}
        editable={!!write}
        concept={concept}
        load={(v) => {
          if (typeof v !== "string") load(v);
        }}
      />
      <small>
        {step === "brand"
          ? "Save for review. The approved identity can be loaded in Creative direction."
          : "New builds use the approved direction, colours and homepage headline."}{" "}
        Studio photography stays in the preview.
      </small>
    </section>
  );
}
type EditorialProps = Pick<Props, "text" | "write" | "step"> & {
  p: Pick<Desk["p"], "name" | "pages">;
  versions: Desk["p"]["nodes"][string]["versions"];
  approved: ReturnType<typeof specialistContext>["approved"];
  busy: boolean;
  sample?: boolean;
  desk?: Desk;
};

// A disconnected exercise for a locked demo. It receives no project, identity,
// version, provider, or save callback. Leaving the step discards it.
const practice = [
  "A first conversation can change how you see the path ahead. Book a consultation to talk through your next step.",
  "Our advisers always find a solution. Tell us what matters to you and we’ll outline your options.",
  "Request a call at a time that suits you. We’ll start with your questions.",
].join("\n");
export function CopyExercise() {
  const [text, change] = useState(practice);
  return (
    <Editorial
      p={{ name: "Willow Advisory", pages: ["Home", "About", "Contact"] }}
      versions={[]}
      approved={[]}
      busy={false}
      step="copy"
      text={text}
      write={change}
      sample
    />
  );
}
function Editorial({
  p,
  versions,
  approved,
  busy,
  step,
  text,
  write,
  sample,
  desk,
}: EditorialProps) {
  const [index, select] = useState(0);
  const [passage, mark] = useState<Passage>();
  const [proposal, suggest] = useState<{
    range: Passage;
    line: string;
    wording: string;
  }>();
  const [session, resetSession] = useState(0);
  const [phone, resize] = useState(false);
  const [compare, showOriginal] = useState(false);
  const page = p.pages[index];

  const last = versions.at(-1);
  const reference = last?.text === text ? versions.at(-2) : last;
  const earlier = reference?.text.split(/\r?\n/)[index];
  const lines = text.split(/\r?\n/);
  const current = lines[index] ?? "";

  const seo = step === "seo";
  const source = approved.find((x) => x.step === "seo");
  const metadata = seo ? current : (source?.text.split(/\r?\n/)[index] ?? "");
  const [title, ...rest] = metadata.split("|");
  const description = rest.join("|").trim();
  const target = seo ? description : current;
  const preview =
    proposal && passage === proposal.range && current === proposal.line
      ? proposal.wording
      : undefined;
  const brand = approved.find((x) => x.step === "brand");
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
    ...(sample
      ? []
      : [
          [
            !!title.trim() && !!description,
            seo ? "Title and description" : "Approved search metadata",
          ],
        ]),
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
    mark(undefined);
    const next = Array.from(
      { length: Math.max(p.pages.length, lines.length) },
      (_, i) =>
        i === index ? line.replace(/[\r\n]+/g, " ") : (lines[i] ?? ""),
    );
    write?.(next.join("\n"));
  }
  const field = useRef<HTMLTextAreaElement>(null);
  const direction = Math.max(
    0,
    directions.findIndex((d) =>
      approvedDirection?.startsWith(d.name + " direction"),
    ),
  );
  const words = count(target);
  const long = target
    .split(/[.!?]+\s*/)
    .filter((sentence) => count(sentence) > 25);
  const populated = lines
    .slice(0, p.pages.length)
    .filter((x) => x.trim()).length;
  function locate(phrase: string, start?: number) {
    const from =
      start ?? current.indexOf(phrase, seo ? current.indexOf("|") + 1 : 0);
    if (from < 0 || !field.current) return;
    if (!seo) mark({ text: phrase, start: from });
    field.current.focus();
    field.current.setSelectionRange(from, from + phrase.length);
  }
  return (
    <section
      className={s.studio}
      aria-label="Editorial desk"
      style={{
        ...palette(
          direction,
          approvedColour ?? directions[direction].ink,
          readColours(approvedDirection),
        ),
        ...typeStyle(readStyle(approvedDirection, direction)),
      }}
    >
      <header>
        <h3>
          {seo ? <ScanText size={21} /> : <PenLine size={21} />}
          {seo ? "Search preview" : "Page studio"}
        </h3>
        <span>
          {populated} / {p.pages.length} populated
        </span>
      </header>
      {sample && (
        <div className={s.exercise}>
          <div>
            <b>Practice · Willow Advisory</b>
            <p>
              Project copy is locked. Try this fictional example here. Edits
              disappear when you leave.
            </p>
          </div>
          <button
            className={s.quiet}
            onClick={() => {
              mark(undefined);
              write?.(practice);
              resetSession(session + 1);
            }}
          >
            Reset sample
          </button>
        </div>
      )}
      <div role="group" className={s.pages} aria-label="Sitemap pages">
        {p.pages.map((name, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              select(i);
              mark(undefined);
            }}
            aria-pressed={i === index}
          >
            <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
            {name}
            {lines[i]?.trim() && <Check size={13} />}
          </button>
        ))}
      </div>
      <EditorialReview
        pages={p.pages}
        lines={lines}
        index={index}
        select={(i) => {
          select(i);
          mark(undefined);
        }}
        locate={locate}
        seo={seo}
      />
      <div className={s.spread}>
        <div className={s.manuscript}>
          <header>
            <div className={s.kicker}>
              {page} · {words} words
            </div>
            {reference && (
              <button
                className={s.quiet}
                type="button"
                aria-pressed={compare}
                onClick={() => showOriginal(!compare)}
              >
                Compare v{reference.version}
              </button>
            )}
          </header>
          <div className={s.sheet}>
            <label>
              {seo ? "Page title | Description" : "Page copy"}
              <textarea
                ref={field}
                onSelect={(e) => {
                  const el = e.currentTarget;
                  if (seo) return;
                  const raw = el.value.slice(
                    el.selectionStart,
                    el.selectionEnd,
                  );
                  mark(
                    raw.trim()
                      ? {
                          text: raw.trim(),
                          start:
                            el.selectionStart +
                            raw.length -
                            raw.trimStart().length,
                        }
                      : undefined,
                  );
                }}
                aria-label={"Edit page " + (index + 1)}
                value={current}
                readOnly={busy || !write}
                rows={Math.min(
                  14,
                  Math.max(4, Math.ceil(current.length / 42) + 1),
                )}
                onChange={(e) => replace(e.target.value)}
              />
            </label>
            <div className={s.stats}>
              <span>
                <Clock3 size={14} />
                {Math.ceil((words * 60) / 200)}s read
              </span>
              <span>{target.length} characters</span>
            </div>
          </div>
          {write && (
            <EditorialTools
              key={session}
              passage={passage}
              preview={(wording) =>
                suggest(
                  passage && wording
                    ? { range: passage, line: current, wording }
                    : undefined,
                )
              }
              clear={() => mark(undefined)}
              text={text}
              pages={p.pages}
              index={index}
              replace={replace}
              write={write}
              seo={seo}
              busy={busy}
            />
          )}
          {desk && (
            <StudioLibrary
              key={index}
              desk={desk}
              step={step}
              editable={!!write}
              page={index}
              wording={current}
              selection={passage?.text}
              load={(value) => {
                if (typeof value === "string") replace(value);
              }}
            />
          )}
          {reference && compare && (
            <div className={s.before}>
              <small>
                Earlier text · v{reference.version} · {page}
              </small>
              <p>{earlier || "No text"}</p>
              {write && earlier && earlier !== current && (
                <button
                  type="button"
                  className={s.quiet}
                  disabled={busy}
                  onClick={() => replace(earlier)}
                >
                  Restore this page in draft
                </button>
              )}
            </div>
          )}
          <div className={s.lens}>
            <div className={s.kicker}>
              <ScanText size={16} />
              Editorial checks
            </div>
            {claims.length > 0 && (
              <div className={s.caution}>
                Verify these phrases against the brief before approval.{" "}
                {claims.map((word) => (
                  <button key={word} onClick={() => locate(word)}>
                    <mark>{word}</mark>
                  </button>
                ))}
              </div>
            )}
            {long.length > 0 && (
              <button className={s.caution} onClick={() => locate(long[0])}>
                Consider splitting{" "}
                {long.length === 1
                  ? "one sentence"
                  : long.length + " sentences"}{" "}
                over 25 words. Show first ↗
              </button>
            )}
            <div className={s.checks}>
              {checks.map(([pass, label]) => (
                <span key={String(label)} data-pass={pass}>
                  {pass ? <Check size={14} /> : <CircleAlert size={14} />}
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className={s.canvas}>
          <div className={s.toolbar}>
            <span className={s.kicker} role="status">
              {preview ? "Proposed edit · Preview only" : "Layout preview"}
            </span>
            <div className={s.devices}>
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
          </div>
          {seo ? (
            <div className={s.result} data-phone={phone}>
              <div>
                <Mark index={direction} />
                {p.name}
              </div>
              <strong>{title.trim() || "Add a page title"}</strong>
              <p>{description || "Add a description"}</p>
              <small>
                {title.trim().length} title characters · {description.length}{" "}
                description characters
              </small>
            </div>
          ) : (
            <StudioProof
              index={direction}
              name={p.name}
              headline={
                sample
                  ? ["Clarity starts here.", "Our approach", "Let’s talk."][
                      index
                    ]
                  : index === 0
                    ? approvedDirection?.split(" · Headline · ")[1] || page
                    : page
              }
              body={preview || target || "No copy for this page yet."}
              photo={direction}
              phone={phone}
            />
          )}
        </div>
      </div>
      <VoiceLens
        key={session}
        desk={desk}
        step={step}
        text={text}
        page={page}
        current={target}
      />
      {(source || (brand && voice)) && (
        <div className={s.sources}>
          {brand && voice && (
            <div>
              <div className={s.kicker}>
                Approved brand voice · v{brand.version}
              </div>
              <p>{voice}</p>
            </div>
          )}
          {source && (
            <div>
              <div className={s.kicker}>
                Approved search strategy · v{source.version}
              </div>
              <p>
                {title.trim()} · {description}
              </p>
              {write && description && (
                <button
                  type="button"
                  className={s.quiet}
                  disabled={busy || current === description}
                  onClick={() => replace(description)}
                >
                  Use description as draft
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <small>
        Local writing checks · Reading time assumes 200 words per minute. Review
        the saved version before approval.
      </small>
    </section>
  );
}
export function CreativeStudio(props: Props) {
  if (["brand", "creative"].includes(props.step))
    return <BrandBoard {...props} />;
  if (["copy", "seo"].includes(props.step)) {
    const {
      desk: { p, team, busy },
      step,
      text,
      write,
    } = props;
    return (
      <Editorial
        p={p}
        desk={props.desk}
        versions={p.nodes[step].versions}
        approved={specialistContext(team, p, step).approved}
        busy={busy}
        step={step}
        text={text}
        write={write}
      />
    );
  }
  return null;
}

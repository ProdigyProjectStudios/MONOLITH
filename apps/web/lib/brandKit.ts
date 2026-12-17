import type { Territory } from "./team";
import { contrast, readable } from "./studioTools";

export const typePairs = ["Serif", "Sans", "Italic"];
export const approaches = [
  "Make expertise tangible through a clear explanation of the process.",
  "Lead with one concrete outcome people can recognise and verify.",
  "Focus on the people behind the service and what a first visit feels like.",
];
export function typeStyle(face: string) {
  return {
    "--face":
      face === "Sans"
        ? '"DM Sans Variable",system-ui,sans-serif'
        : '"Instrument Serif",Georgia,serif',
    "--slant": face === "Italic" ? "italic" : "normal",
  };
}
export function readStyle(spec: string | undefined, style: number) {
  const name = spec?.split(" · ")[4]?.split(" / ")[0] ?? "";
  return typePairs.includes(name) ? name : typePairs[style];
}
export function guideline(name: string, c: Territory) {
  const esc = (text: string) =>
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const { ink, paper, accent } = c;
  if (![ink, paper, accent].every((hex) => /^#[a-f0-9]{6}$/i.test(hex)))
    throw Error("Invalid palette");
  const ratio = contrast(ink, paper);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline'">
<title>${esc(name)} · Brand concept</title><style>*{box-sizing:border-box;print-color-adjust:exact}body{margin:0 auto;max-width:1060px;font:18px/1.5 system-ui;background:${paper};color:${readable(paper)};overflow-wrap:anywhere}header,section,footer{padding:4vw}header{background:${ink};color:${readable(ink)}}h1{font:${c.typography === "Italic" ? "italic" : ""} 400 clamp(38px,6vw,82px)/1.04 ${c.typography === "Sans" ? "system-ui" : "Georgia,serif"};letter-spacing:-.04em}b,small{font:14px monospace;letter-spacing:.07em}div{display:flex;flex-wrap:wrap;border:1px solid #888}span{flex:1;padding:2em 1em;min-width:9em}footer{border-top:1px solid #888}</style>
<header><small>01　/　${esc(name)}　·　${esc(c.style)} concept</small><h1>${esc(c.headline || name)}</h1>${esc(c.positioning)}</header><section><b>02　/　Voice and type</b><p>${esc(c.voice)}</p><p>${esc(c.typography)} headlines with sans serif body text. Pair short headings with one clear action.</p><b>03　/　Colour</b><div>${[ink, paper, accent].map((hex, i) => `<span style="background:${hex};color:${readable(hex)}">${["Ink", "Paper", "Accent"][i]}<br>${hex}</span>`).join("")}</div><p>Ink on paper · ${ratio.toFixed(2)}∶1 · ${ratio >= 4.5 ? "Meets AA for normal text" : "Adjust contrast before use"}</p><b>04　/　Image direction</b><p>${esc(({ tide: "Soft horizons, quiet motion and negative space.", form: "Architectural details, geometry and crisp edges.", ridge: "Natural textures, open landscapes and scale." } as Record<string, string>)[c.photo] || c.photo)}</p></section><footer>Working concept · Confirm claims, image rights and accessibility before approval.</footer></html>`;
}

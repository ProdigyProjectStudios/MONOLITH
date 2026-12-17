const action =
  /\b(?:apply|ask|book|call|contact|discover|download|explore|find|join|learn|meet|order|read|request|shop|sign up|start|talk|view|visit|get in touch)\b/i;
const claim =
  /\b(?:always|every time|fastest|guarantee(?:d|s)?|never|number one|only|proven|best)\b|\d+(?:\.\d+)?%/i;
const generic =
  /\b(?:cutting.edge|world.class|best in class|game.chang(?:er|ing)|innovative solutions|state.of.the.art|seamless|unparalleled|market.leading|industry.leading)\b/i;
const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
export function sentenceSpans(text: string) {
  return Array.from(segmenter.segment(text), ({ segment, index }) => ({
    text: segment.trim(),
    start: index + segment.length - segment.trimStart().length,
  })).filter((s) => s.text);
}
export function sentences(text: string) {
  return sentenceSpans(text).map((span) => span.text);
}
export type Passage = { text: string; start: number };
export function revisePassage(line: string, range: Passage, wording: string) {
  const { start, text } = range;
  if (
    !text ||
    start < 0 ||
    line.slice(start, start + text.length) !== text ||
    !wording.trim() ||
    /[\r\n\u2028\u2029]/.test(wording)
  )
    return;
  return (
    line.slice(0, start) + wording.trim() + line.slice(start + text.length)
  );
}
export function voiceProfile(text: string) {
  const parts = sentences(text);
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return {
    words,
    average: parts.length ? Math.round(words / parts.length) : 0,
    addressed: parts.filter((line) => /\b(?:you|your|yours)\b/i.test(line))
      .length,
    invitations: parts.filter((line) => action.test(line)).length,
    claims: parts.filter((line) => claim.test(line)).length,
    total: parts.length,
  };
}
export function reviewPages(lines: string[], pages: string[], seo: boolean) {
  const values = pages.map((_, i) => lines[i]?.trim() || "");
  const leads = values.map((line) =>
    line.toLowerCase().split(/\s+/).slice(0, 5).join(" "),
  );
  return values.map((line, i) => {
    const text = seo ? line.slice(line.indexOf("|") + 1).trim() : line;
    const spans = sentenceSpans(text);
    const parts = spans.map((s) => s.text);
    const raw = lines[i] ?? "";
    const offset = raw.indexOf(text, seo ? raw.indexOf("|") + 1 : 0);
    const words = text.split(/\s+/).filter(Boolean).length;
    const issues: string[] = [];
    if (!line) issues.push("Add copy");
    else {
      if (!text || (seo && (!line.includes("|") || !line.split("|")[0].trim())))
        issues.push("Check metadata");
      if (!action.test(text)) issues.push("No clear next step");
      if (!seo && !/\b(you|your|yours|you’ll|you’re)\b/i.test(text))
        issues.push("Check reader focus");
      if (claim.test(text)) issues.push("Verify a claim");
      if (generic.test(text)) issues.push("Replace generic phrasing");
      if (parts.some((sentence) => sentence.split(/\s+/).length > 25))
        issues.push("Long sentence");
      if (leads[i] && leads.some((lead, j) => i !== j && lead === leads[i]))
        issues.push("Repeated opening");
    }
    return {
      name: pages[i],
      issues,
      words,
      average: Math.round(words / Math.max(1, parts.length)),
      parts,
      starts: spans.map((s) => offset + s.start),
    };
  });
}

const ignored = new Set(
  "that this with what your have into then been their from them when will each also more than here about they make another help first people".split(
    " ",
  ),
);
export function distinctiveWords(text: string) {
  return new Set(
    (text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).filter(
      (w) => !ignored.has(w),
    ),
  );
}
export function compareLanguage(
  text: string,
  evidence: string,
  reference: string,
) {
  const source = distinctiveWords(evidence);
  const other = distinctiveWords(reference);
  const draft = Array.from(distinctiveWords(text));
  return {
    matches: draft.filter((t) => source.has(t)),
    repeated: draft.filter((t) => other.has(t)),
    separate: draft.filter((t) => !other.has(t)),
    generic: text.match(new RegExp(generic, "gi")) ?? [],
    claims: text.match(new RegExp(claim, "gi")) ?? [],
  };
}

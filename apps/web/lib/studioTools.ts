export type Colours = { ink: string; paper: string; accent: string };

export function readColours(spec?: string): Colours | undefined {
  const match = spec?.match(
    /(#[0-9a-f]{6}) primary · (#[0-9a-f]{6}) background · (#[0-9a-f]{6}) accent/i,
  );
  if (match) return { ink: match[1], paper: match[2], accent: match[3] };
}
function luminance(hex: string) {
  const linear = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
export function contrast(a: string, b = "#FFFFFF") {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function readable(hex: string) {
  return contrast(hex) >= 4.5 ? "#FFFFFF" : "#000000";
}
export function adjustInk({ ink, paper }: Colours) {
  const end = readable(paper);
  for (let i = 0; i <= 100; i++) {
    const candidate =
      "#" +
      [1, 3, 5]
        .map((j) => {
          const x = parseInt(ink.slice(j, j + 2), 16),
            y = parseInt(end.slice(j, j + 2), 16);
          return Math.round(x + ((y - x) * i) / 100)
            .toString(16)
            .padStart(2, "0");
        })
        .join("")
        .toUpperCase();
    if (contrast(candidate, paper) >= 4.5) return candidate;
  }
  return end;
}

export function previewEdits(
  text: string,
  find: string,
  replacement: string,
  seo: boolean,
) {
  if (
    !find.trim() ||
    /[\r\n\u2028\u2029]/.test(find + replacement) ||
    (seo && (find + replacement).includes("|"))
  )
    return [];
  return text.split(/\r?\n/).flatMap((before, index) => {
    const after = before.replaceAll(find, () => replacement);
    return before === after ? [] : [{ index, before, after }];
  });
}

/** Encode the nine tested chapter and detail frames with a local FFmpeg installation. */
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const input = process.argv[2];
if (!input) throw new Error("Provide the MONOLITH_TOUR_FRAMES directory.");
const output = resolve(input, "MONOLITH-90s.mp4");
const dir = await mkdtemp(join(tmpdir(), "monolith-film-"));
const encode = (...args) =>
  execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-n", ...args], {
    cwd: dir,
    stdio: "inherit",
  });
try {
  const chapters = [];
  for (let i = 1; i <= 9; i++) {
    const name = "0" + i;
    const frame = (suffix) => [
      "-loop",
      "1",
      "-framerate",
      "1",
      "-i",
      resolve(input, name + suffix + ".png"),
    ];
    const scene = name + ".mp4";
    // Let the viewer read the question, then enlarge the capture for inspection.
    encode(
      ...frame(""),
      ...frame("-detail"),
      "-filter_complex_threads",
      "1",
      "-filter_complex",
      "[0:v]fps=24[chapter];[1:v]fps=24[detail];[chapter][detail]xfade=transition=fade:duration=0.5:offset=6.5,fade=out:st=9.75:d=0.25,format=yuv420p",
      "-frames:v",
      "240",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "15",
      "-threads",
      "2",
      "-tune",
      "stillimage",
      scene,
    );
    chapters.push("file " + scene);
    console.log("Rendered chapter", i);
  }
  await writeFile(join(dir, "chapters.txt"), chapters.join("\n"));
  encode(
    "-f",
    "concat",
    "-i",
    "chapters.txt",
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    output,
  );
  console.log(output);
} finally {
  await rm(dir, { recursive: true, force: true });
}

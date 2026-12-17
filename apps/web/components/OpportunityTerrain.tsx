"use client";
import { useEffect, useRef } from "react";
import d from "./InvestigationDesk.module.css";

type Peak = {
  id: string;
  name: string;
  level: number;
  label: string;
  rank: string;
};

// The central cross-section passes through the measured values. The surface
// either side is a projection for depth, never an interpolation over time.
function draw(
  canvas: HTMLCanvasElement,
  peaks: Peak[],
  focus: number,
  pin: number,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: w, height: h } = canvas.getBoundingClientRect();
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = w * scale;
  canvas.height = h * scale;
  ctx.scale(scale, scale);
  const dx = w / peaks.length;
  const cx = (i: number) => (i + 0.5) * dx;
  const palette = (i: number) =>
    i === focus ? "255,170,92" : i === pin ? "164,182,255" : "99,249,210";
  const mist = ctx.createRadialGradient(
    cx(focus),
    h * 0.6,
    0,
    cx(focus),
    h * 0.6,
    w * 0.34,
  );
  mist.addColorStop(0, "#ff974028");
  mist.addColorStop(1, "#ff974000");
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);
  // Projection grid and scale ticks.
  ctx.strokeStyle = "#98ffd81a";
  ctx.lineWidth = 0.75;
  for (let j = 0; j <= 4; j++) {
    const y = h * (0.75 - j * 0.135);
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let k = 0; k < peaks.length; k++) {
    const x = cx(k);
    ctx.strokeStyle = "rgba(" + palette(k) + ",0.16)";
    ctx.beginPath();
    ctx.moveTo(x, h * 0.17);
    ctx.lineTo(x, h * 0.92);
    ctx.stroke();
  }
  // Sweep back to front so a ridge occludes the lines behind it.
  const rows = 68,
    columns = Math.max(150, peaks.length * 48);
  for (let row = 0; row <= rows; row++) {
    const z = row / (rows / 2) - 1;
    const gradient = ctx.createLinearGradient(0, 0, w, 0);
    peaks.forEach((_, i) => {
      const strength = i === focus ? 1 : 0.8;
      gradient.addColorStop(i / peaks.length, "rgba(39,135,118,.35)");
      gradient.addColorStop(
        (i + 0.5) / peaks.length,
        "rgba(" + palette(i) + "," + strength + ")",
      );
    });
    gradient.addColorStop(1, "rgba(39,135,118,.35)");
    const dots = [];
    ctx.beginPath();
    for (let col = 0; col <= columns; col++) {
      const x = (w * col) / columns;
      const u = (col / columns) * peaks.length;
      const j = Math.min(peaks.length - 1, Math.floor(u));
      const offset = u - j - 0.5;
      const shift = z * 0.14 * Math.sin(j + z * 4);
      const ripple = Math.sin(9 * u + z * 8) * Math.cos(14 * z - 5 * u);
      const ridge = Math.max(0, Math.cos((offset - shift) * Math.PI));
      const height =
        peaks[j].level *
        Math.pow(ridge, 2.4 + Math.sin(z * 3 + j) * 0.9) *
        Math.exp(-4.8 * z * z) *
        (1 + 0.17 * z * ripple);
      const floor =
        0.75 +
        0.21 * z +
        0.038 * Math.sin(u * 3 + z * 6) * z +
        0.026 * z * ripple;
      const y = h * (floor - 0.54 * height);
      if (col === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      if (col % 3 === 0) dots.push([x, y]);
    }
    ctx.strokeStyle = gradient;
    ctx.lineWidth = row === rows / 2 ? 2 : row % 5 === 0 ? 1.05 : 0.65;
    ctx.globalAlpha = row === rows / 2 ? 1 : 0.94 - 0.62 * Math.abs(z);
    ctx.stroke();
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.globalAlpha = 0.076;
    ctx.fillStyle = "#041514";
    ctx.fill();
    ctx.fillStyle = gradient;
    ctx.globalAlpha = (1 - Math.abs(z)) * 0.94;
    for (const [x, y] of dots) ctx.fillRect(x, y, 1.35, 1.35);
  }
  ctx.globalAlpha = 1;
}
export function OpportunityTerrain({
  peaks,
  active,
  pinned,
  pick,
}: {
  peaks: Peak[];
  active: string;
  pinned?: string;
  pick: (id: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const focus = peaks.findIndex((p) => p.id === active),
    pin = peaks.findIndex((p) => p.id === pinned);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const render = () => draw(canvas, peaks, focus, pin);
    const observer = new ResizeObserver(render);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [peaks, focus, pin]);
  return (
    <div
      className={d.terrain}
      role="group"
      aria-label="Ranked transitions by height"
    >
      <canvas ref={ref} aria-hidden="true" />
      {peaks.map((p, i) => (
        <button
          type="button"
          key={p.id}
          onClick={() => pick(p.id)}
          aria-pressed={i === focus}
          data-pinned={i === pin}
          aria-label={"Rank " + p.rank + ", " + p.name + ", " + p.label}
        >
          <span style={{ top: 75 - 54 * p.level + "%" }}>
            <b>{p.label}</b>
          </span>
          <em>{p.rank}</em>
        </button>
      ))}
    </div>
  );
}

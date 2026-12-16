"use client";
import { useEffect, useRef } from "react";

// Sculpted 3D perspective-warped particle membrane matching MONOLITH's
// Operational Field and HandoffBackdrop visual language.
function hash(a: number, b: number) {
  let n = Math.imul(a, 1597334677) ^ Math.imul(b, 3812015801);
  n = Math.imul(n ^ (n >>> 16), 2246822507);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

export default function OpportunitiesCardCanvas({
  className,
}: {
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 220;
    let h = 280;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(120, rect.width);
      h = Math.max(140, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();

    const ROWS = 26;
    const COLS = 48;

    const draw = (now: number) => {
      const t = now * 0.00055;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Soft emerald-teal volumetric glow behind the membrane
      const aura = ctx.createRadialGradient(
        w * (0.48 + Math.sin(t * 0.7) * 0.07),
        h * (0.34 + Math.cos(t * 0.55) * 0.05),
        8,
        w * 0.5,
        h * 0.36,
        w * 0.78,
      );
      aura.addColorStop(0, "rgba(74, 214, 172, 0.16)");
      aura.addColorStop(0.55, "rgba(22, 86, 74, 0.07)");
      aura.addColorStop(1, "rgba(7, 18, 17, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Sculpted perspective-warped particle sheet filling the upper/mid card
      const crestRows = [5, 13, 21];
      const crestPaths: [number, number][][] = crestRows.map(() => []);

      for (let r = 0; r < ROWS; r++) {
        const v = r / (ROWS - 1);
        const crestIdx = crestRows.indexOf(r);

        for (let c = 0; c < COLS; c++) {
          const u = c / (COLS - 1);
          // Organic double-harmonic fold in 3D sheet space
          const fold1 = Math.sin(u * 5.4 + t * 1.15 + v * 2.2);
          const fold2 = Math.cos(u * 3.1 - t * 0.85 - v * 3.4);
          const ridge = Math.exp(-Math.pow((v - 0.48 - fold1 * 0.14) * 3.8, 2));

          // Perspective projection filling ~10%..66% of card height
          const persp = 0.78 + v * 0.34;
          const px =
            w * 0.5 +
            ((u - 0.5) * w * 1.08 + fold2 * 8 * (v - 0.4)) * persp;
          const py =
            h * (0.14 + v * 0.46) -
            (fold1 * 15 + fold2 * 9) * (0.45 + 0.55 * Math.sin(u * Math.PI)) -
            ridge * 12;

          if (crestIdx >= 0) {
            crestPaths[crestIdx].push([px, py]);
          }

          const grain = hash(c, r);
          const edgeFade =
            Math.sin(u * Math.PI) * (0.25 + 0.75 * Math.sin(v * Math.PI));
          const alpha =
            (0.06 + grain * 0.22 + ridge * 0.46 + (1 - v) * 0.1) *
            Math.min(1, edgeFade * 1.35);

          if (alpha < 0.03) continue;

          // Subtle warm amber whisper along the highest crest, mint-teal everywhere else
          const warm = ridge > 0.72 && u > 0.45 && u < 0.78;
          ctx.fillStyle = warm
            ? `rgba(242, 198, 132, ${alpha * 0.92})`
            : `rgba(138, 236, 208, ${alpha})`;

          const radius = 0.45 + v * 0.42 + ridge * 0.45;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3 razor-thin luminous contour iso-lines riding the sculpted membrane
      crestPaths.forEach((pts, idx) => {
        if (pts.length < 2) return;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const [x, y] = pts[i];
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        const peak = idx === 1 ? 0.42 : 0.24;
        grad.addColorStop(0, "rgba(130, 238, 206, 0)");
        grad.addColorStop(0.28, `rgba(148, 246, 218, ${peak})`);
        grad.addColorStop(
          0.62,
          idx === 1
            ? `rgba(246, 206, 146, ${peak * 0.95})`
            : `rgba(138, 236, 216, ${peak})`,
        );
        grad.addColorStop(1, "rgba(130, 238, 206, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = idx === 1 ? 0.95 : 0.65;
        ctx.stroke();
      });

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    // Resizing clears the canvas, including the observer's initial delivery.
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(2200);
    });
    ro.observe(canvas);
    if (reduced) {
      draw(2200);
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

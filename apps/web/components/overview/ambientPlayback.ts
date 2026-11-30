// Decorative canvases share a small frame budget. Preserve elapsed time across
// pauses, and draw a still frame for resize and motion-preference changes.
export function ambientPlayback(host: HTMLElement, draw: (seconds: number) => void) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let elapsed = 0;
  let last = 0;
  let paused = false;
  let visible = false;
  const interval = 1000 / 30;

  function tick(now: number) {
    if (now - last >= interval - 0.5) {
      elapsed += Math.min(now - last, 64) / 1000;
      last = now;
      draw(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    draw(elapsed);
    last = performance.now();
    if (!paused && !reduced.matches) frame = requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(host);
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("resize", sync);
  return {
    pause(value: boolean) {
      if (value === paused) return;
      paused = value;
      sync();
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("resize", sync);
    },
  };
}

"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type RefObject,
  type ReactNode,
} from "react";
import { AnimatePresence, usePresence } from "motion/react";

export { AnimatePresence };
type Kind = "drawer" | "search" | "dialog" | "side" | "menu";
const reduce = "(prefers-reduced-motion: reduce)";

// AnimatePresence keeps the original subtree alive for its exit. Inertness
// prevents a retiring overlay from intercepting a click or keyboard focus.
export function usePanelMotion(kind: Kind) {
  const [present, remove] = usePresence();
  useEffect(() => {
    if (present || !remove) return;
    const preference = matchMedia(reduce);

    const changed = () => {
      if (preference.matches) remove();
    };
    preference.addEventListener("change", changed);
    // Also release when an ancestor hides the element and no animationend fires.
    const timeout = window.setTimeout(remove, preference.matches ? 0 : 280);
    return () => {
      clearTimeout(timeout);
      preference.removeEventListener("change", changed);
    };
  }, [present, remove]);
  return {
    "data-motion-surface": kind,
    "data-motion-phase": present ? "enter" : "exit",
    inert: !present,
    onAnimationEnd: (e: React.AnimationEvent<HTMLElement>) => {
      if (
        !present &&
        e.target === e.currentTarget &&
        e.animationName === "workspace-surface-out"
      )
        remove?.();
    },
  };
}

export function MotionPanel({
  kind,
  as: Tag = "div",
  ...props
}: ComponentPropsWithoutRef<"div"> & { kind: Kind; as?: "div" | "aside" }) {
  const motion = usePanelMotion(kind);
  return <Tag {...props} {...motion} />;
}

const MAX_GROUPS = 7;
const SKIP =
  "canvas,dialog,[data-motion-surface],[aria-live],script,style,template";

// Pick a handful of shallow content groups: descend through single-child
// wrappers (max 3 levels), then take direct element children. Never pairs an
// ancestor with its descendant, so no compounded transforms.
function groups(host: HTMLElement): HTMLElement[] {
  let root: HTMLElement = host;
  for (let depth = 0; depth < 3; depth++) {
    const kids = [...root.children].filter(
      (c): c is HTMLElement => c instanceof HTMLElement && !c.matches(SKIP),
    );
    if (kids.length !== 1 || kids[0].tagName === "CANVAS") break;
    root = kids[0];
  }
  const kids = [...root.children].filter(
    (c): c is HTMLElement =>
      c instanceof HTMLElement &&
      !c.matches(SKIP) &&
      c.getClientRects().length > 0 &&
      getComputedStyle(c).position !== "fixed",
  );
  return kids.length ? kids.slice(0, MAX_GROUPS) : root === host ? [] : [root];
}

export function WorkspaceStage({
  children,
  motionKey,
}: {
  children: ReactNode;
  motionKey?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = ref.current;
    if (!host || !Element.prototype.animate || document.hidden) return;
    const preference = matchMedia(reduce);
    if (preference.matches) return;
    const animations: Animation[] = [];
    groups(host).forEach((el, i) => {
      const a = el.animate(
        [
          { opacity: 0, translate: "0 14px" },
          { opacity: 1, translate: "0 0" },
        ],
        {
          id: "workspace-page-enter",
          duration: 420,
          delay: i * 55,
          easing: "cubic-bezier(.16,.84,.24,1)",
          fill: "backwards", // pre-delay hidden only; nothing persists after
        },
      );
      animations.push(a);
    });
    if (!animations.length) return;
    // Cancel removes the effect entirely, so content is always left visible.
    const stop = () => animations.forEach((a) => a.cancel());
    const onPref = () => preference.matches && stop();
    const onVis = () => document.hidden && stop();
    preference.addEventListener("change", onPref);
    document.addEventListener("visibilitychange", onVis);
    let done = 0;
    const release = () => {
      if (++done < animations.length) return;
      preference.removeEventListener("change", onPref);
      document.removeEventListener("visibilitychange", onVis);
    };
    animations.forEach((a) => a.finished.then(release, release));
    return () => {
      stop();
      preference.removeEventListener("change", onPref);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [motionKey]);
  return (
    <div className="page-content" ref={ref} data-entry-key={motionKey}>
      {children}
    </div>
  );
}

/** Keep the pressed segment of a horizontally scrolling tab group in view,
 * without moving the page vertically. */
export function useRevealPressed(
  group: RefObject<HTMLElement | null>,
  key: string,
) {
  useEffect(() => {
    const host = group.current;
    const on = host?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!host || !on || host.scrollWidth <= host.clientWidth) return;
    const left =
      on.getBoundingClientRect().left -
      host.getBoundingClientRect().left +
      host.scrollLeft;
    const right = left + on.offsetWidth;
    if (left < host.scrollLeft || right > host.scrollLeft + host.clientWidth)
      host.scrollTo({
        left: left - 12,
        behavior: matchMedia(reduce).matches ? "auto" : "smooth",
      });
  }, [group, key]);
}

"use client";
import { AnimatePresence, MotionPanel } from "./WorkspaceMotion";
import {
  Activity,
  BrainCircuit,
  ChevronDown,
  ChevronUp,
  Database,
  FlaskConical,
  GitFork,
  LayoutDashboard,
  Layers3,
  Menu,
  Orbit,
  Pin,
  Radio,
  ScanLine,
  Search,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Page, Rec } from "../lib/types";
import { Mark } from "./UI";

import styles from "./WorkspaceNav.module.css";

/** Primary workspace destinations in the bottom drawer. */
const dockSections: { page: Page; label: string; icon: LucideIcon }[] = [
  { page: "Overview", label: "Overview", icon: LayoutDashboard },
  { page: "Business map", label: "Map", icon: Orbit },
  { page: "Process explorer", label: "Explorer", icon: GitFork },
  { page: "Intelligence studio", label: "Studio", icon: BrainCircuit },
];
const destinations = [
  {
    title: "Discover",
    icon: Orbit,
    items: [
      {
        page: "Operations intelligence",
        label: "Operations intelligence",
        stage: "Pulse",
        icon: Activity,
      },
      { page: "Business map", label: "Business map", icon: Orbit },
      { page: "Process explorer", label: "Process explorer", icon: GitFork },
      { page: "Data sources", label: "Data sources", icon: Database },
    ],
  },
  {
    title: "Intelligence",
    icon: BrainCircuit,
    items: [
      {
        page: "Operations intelligence",
        label: "Opportunity landscape",
        stage: "Opportunities",
        icon: ScanLine,
      },
      {
        page: "Intelligence studio",
        label: "Intelligence studio",
        icon: BrainCircuit,
      },
      {
        page: "Continuous intelligence",
        label: "Continuous intelligence",
        icon: Radio,
      },
      { page: "Agent activity", label: "Agent activity", icon: Activity },
    ],
  },
  {
    title: "Solutions",
    icon: Layers3,
    items: [
      {
        page: "Operations intelligence",
        label: "Investment case",
        stage: "Economics",
        icon: Activity,
      },
      {
        page: "Operations intelligence",
        label: "Solution studio",
        stage: "Solution",
        icon: Layers3,
      },
      {
        page: "Operations intelligence",
        label: "Decision history",
        stage: "Decisions",
        icon: GitFork,
      },
      { page: "Opportunities", label: "Opportunity register", icon: ScanLine },
      {
        page: "Technical blueprint",
        label: "Technical blueprint",
        icon: Layers3,
      },
    ],
  },
  {
    title: "Workspaces",
    icon: LayoutDashboard,
    items: [
      { page: "Agency operations", label: "Agency operations", icon: GitFork },
      { page: "Overview", label: "Overview", icon: LayoutDashboard },
    ],
  },
] as const;
/** Closes a popup on outside pointer, Escape, or when focus leaves it. */
function useDismiss(
  open: boolean,
  close: () => void,
  ref: React.RefObject<HTMLElement | null>,
  dismissOutside = true,
) {
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (
        dismissOutside &&
        ref.current &&
        !ref.current.contains(e.target as Node)
      )
        close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        ref.current?.querySelector<HTMLElement>("[aria-expanded]")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open, close, ref, dismissOutside]);
}

export function TopBar({
  page,
  navigate,
  discover,
  recs,
  openRec,
  datasetLabel,
  org,
  openSearch,
}: {
  page: Page;
  navigate: (p: Page) => void;
  discover: (stage: string) => void;
  recs: Rec[];
  openRec: (r: Rec) => void;
  datasetLabel?: string;
  org: string;
  openSearch: () => void;
}) {
  const [opps, setOpps] = useState("");
  const [more, setMore] = useState(false);
  const oppsRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const oppsId = useId();
  const moreId = useId();
  const closeOpps = () => setOpps("");
  const closeMore = () => setMore(false);
  useDismiss(!!opps, closeOpps, oppsRef);
  useDismiss(more, closeMore, moreRef);
  const go = (p: Page) => {
    setOpps("");
    setMore(false);
    navigate(p);
  };
  const pick = (item: (typeof destinations)[number]["items"][number]) => {
    closeMore();
    closeOpps();
    if ("stage" in item) discover(item.stage);
    else go(item.page);
  };
  return (
    <header className={styles.topbar}>
      <button
        className={styles.brand}
        aria-label={`MONOLITH overview, ${org}`}
        onClick={() => go("Overview")}
      >
        <Mark />
        <b>MONOLITH</b>
      </button>
      <span className={styles.divider} aria-hidden="true" />
      <nav
        className={styles.links}
        aria-label="More workspaces"
        data-workspace-nav=""
      >
        <button
          className={styles.link}
          data-active={page === "Executive intelligence" || undefined}
          onClick={() => go("Executive intelligence")}
        >
          <Layers3 size={15} /> Executive
        </button>
        {destinations.map((d, i) => {
          const expanded = opps === d.title;
          return (
            <div
              key={d.title}
              className={styles.menuWrap}
              ref={expanded ? oppsRef : null}
              onBlur={(e) => {
                if (
                  expanded &&
                  e.relatedTarget &&
                  !e.currentTarget.contains(e.relatedTarget)
                )
                  closeOpps();
              }}
            >
              <button
                className={styles.link}
                aria-expanded={expanded}
                aria-controls={oppsId + i}
                data-active={
                  d.items.some(
                    (l) =>
                      l.page === page &&
                      (page !== "Operations intelligence" ||
                        d.title === "Discover"),
                  ) || undefined
                }
                onClick={() => setOpps(expanded ? "" : d.title)}
              >
                <d.icon size={15} />
                {d.title}
                <ChevronDown size={13} className={styles.chev} />
              </button>
              <AnimatePresence>
                {expanded && (
                  <MotionPanel
                    kind="menu"
                    id={oppsId + i}
                    className={styles.moreMenu}
                  >
                    {d.items.map((l) => (
                      <button key={l.label} onClick={() => pick(l)}>
                        <l.icon size={15} />
                        {l.label}
                      </button>
                    ))}
                    {d.title === "Intelligence" && recs.length > 0 && (
                      <>
                        <div className={styles.megaLabel}>Top findings</div>
                        {recs.slice(0, 3).map((r) => (
                          <button
                            key={r.id}
                            onClick={() => {
                              closeOpps();
                              openRec(r);
                            }}
                          >
                            <ScanLine size={15} />
                            {r.title}
                          </button>
                        ))}
                      </>
                    )}
                  </MotionPanel>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>
      <div className={styles.right}>
        {datasetLabel && (
          <span className={styles.dataset}>
            <FlaskConical size={12} />
            {datasetLabel}
          </span>
        )}
        <button
          className={styles.search}
          aria-label="Search workspace"
          aria-haspopup="dialog"
          aria-keyshortcuts="Control+K Meta+K"
          onClick={openSearch}
        >
          <Search size={14} />
          <span>Search workspace</span>
          <kbd>⌘ K</kbd>
        </button>
        <div className={styles.moreWrap} ref={moreRef}>
          <button
            className={styles.moreBtn}
            aria-label="More workspaces"
            aria-expanded={more}
            aria-controls={moreId}
            onClick={() => setMore((v) => !v)}
          >
            <Menu size={18} />
          </button>
          <AnimatePresence>
            {more && (
              <MotionPanel
                kind="menu"
                className={styles.moreMenu}
                id={moreId}
                data-workspace-nav=""
              >
                <button onClick={() => go("Executive intelligence")}>
                  <Layers3 size={15} />
                  Executive intelligence
                </button>
                {destinations.map((d) => (
                  <div key={d.title}>
                    <span className={styles.megaLabel}>{d.title}</span>
                    {d.items.map((l) => (
                      <button key={l.label} onClick={() => pick(l)}>
                        <l.icon size={15} />
                        {l.label}
                      </button>
                    ))}
                  </div>
                ))}
              </MotionPanel>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export function WorkspaceSwitcher({
  page,
  navigate,
}: {
  page: Page;
  navigate: (p: Page) => void;
}) {
  const [mode, setMode] = useState<"closed" | "preview" | "pinned">("closed");
  const ref = useRef<HTMLElement>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const tray = useRef<HTMLDivElement>(null);
  const id = useId();
  const open = mode !== "closed";
  const selectedIndex = dockSections.findIndex((item) => item.page === page);
  const label = dockSections[selectedIndex]?.label ?? "Sections";
  const handleLabel = open
    ? "Pin navigation"
    : label + " · Show primary sections";
  const cancelLeave = () => clearTimeout(leaveTimer.current);
  useEffect(
    () => () => {
      clearTimeout(leaveTimer.current);
    },
    [],
  );
  useDismiss(open, () => setMode("closed"), ref, mode !== "pinned");

  return (
    <nav
      ref={ref}
      className={styles.dock}
      aria-label="Primary sections"
      data-workspace-nav=""
      data-mode={mode}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        cancelLeave();
        setMode((previous) => (previous === "closed" ? "preview" : previous));
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        cancelLeave();
        leaveTimer.current = setTimeout(() => {
          if (!tray.current?.querySelector(":focus-visible"))
            setMode((previous) =>
              previous === "preview" ? "closed" : previous,
            );
        }, 200);
      }}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget as Node) &&
          !event.currentTarget.matches(":hover")
        )
          setMode((previous) => (previous === "preview" ? "closed" : previous));
      }}
    >
      <span className={styles.collapsedBadge} aria-hidden="true">
        {label}
        <ChevronUp
          size={11}
          strokeWidth={2.1}
          className={styles.collapsedCue}
        />
      </span>
      <button
        className={styles.handle}
        aria-controls={id}
        aria-expanded={open}
        aria-label={handleLabel}
        aria-pressed={open ? mode === "pinned" : undefined}
        title={
          open
            ? mode === "pinned"
              ? "Unpin navigation"
              : "Pin navigation"
            : handleLabel
        }
        onClick={() => {
          cancelLeave();
          setMode((previous) =>
            previous === "preview" ? "pinned" : "preview",
          );
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          setMode((previous) => (previous === "closed" ? "preview" : previous));
          requestAnimationFrame(() => {
            const buttons =
              tray.current?.querySelectorAll<HTMLButtonElement>("button");
            buttons?.[Math.max(0, selectedIndex)]?.focus();
          });
        }}
      >
        <span className={styles.pinGlyph} aria-hidden="true">
          <Pin size={13} />
        </span>
      </button>
      <div
        ref={tray}
        id={id}
        className={styles.dockTray}
        inert={!open}
        onKeyDown={(event) => {
          const direction =
            event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!direction) return;
          const buttons = Array.from(
            event.currentTarget.querySelectorAll("button"),
          );
          const index = buttons.indexOf(
            document.activeElement as HTMLButtonElement,
          );
          if (index < 0) return;
          event.preventDefault();
          buttons[
            (index + direction + buttons.length) % buttons.length
          ].focus();
        }}
      >
        <div className={styles.dockItems}>
          <div
            className={styles.selectionPlate}
            aria-hidden="true"
            data-active={selectedIndex >= 0 || undefined}
            style={{
              transform: `translateX(${Math.max(0, selectedIndex) * 100}%)`,
            }}
          />
          {dockSections.map((item) => (
            <button
              key={item.page}
              className={styles.dockItem}
              title={item.page}
              aria-label={item.page}
              aria-current={page === item.page ? "page" : undefined}
              onClick={() => navigate(item.page)}
            >
              <span className={styles.destinationIcon}>
                <item.icon size={15} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

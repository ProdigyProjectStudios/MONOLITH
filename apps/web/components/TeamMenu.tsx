"use client";
import { useEffect, useLayoutEffect, useId, useRef, useState } from "react";
import {
  LayoutGrid,
  Inbox,
  CalendarRange,
  Layers3,
  ChartNoAxesCombined,
  Files,
  History,
  FilePlus2,
  Cable,
  ChevronDown,
  Check,
  PanelsTopLeft,
} from "lucide-react";
import type { View } from "../lib/teamWork";
import s from "./TeamMenu.module.css";

const destinations = {
  Portfolio: [LayoutGrid, "Priorities and capacity"],
  "My Work": [Inbox, "Tasks and reviews"],
  Schedule: [CalendarRange, "Dates and bookings"],
  Execution: [Layers3, "Drafts and approvals"],
  "Commercial value": [ChartNoAxesCombined, "Hours, costs and margin"],
  Evidence: [Files, "Source documents"],
  History: [History, "Decisions and changes"],
  Intake: [FilePlus2, "Start a project"],
  Connections: [Cable, "Integrations and access"],
} as const;
export function TeamMenu({
  views,
  view,
  visit,
}: {
  views: View[];
  view: View;
  visit: (name: View) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const current = views.includes(view);
  const Icon = current ? destinations[view][0] : PanelsTopLeft;
  const firstFocus = useRef<"first" | "last" | null>(null);
  const links = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open || !firstFocus.current) return;
    links.current
      ?.querySelector<HTMLButtonElement>(
        "button:" + firstFocus.current + "-child",
      )
      ?.focus();
    firstFocus.current = null;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  return (
    <div
      ref={root}
      className={s.root}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          close();
          return;
        }
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const key = e.key;
        if (!open) {
          firstFocus.current =
            key === "End" || key === "ArrowUp" ? "last" : "first";
          setOpen(true);
          return;
        }
        const buttons = Array.from(
          links.current?.querySelectorAll("button") ?? [],
        );
        const i = buttons.findIndex((b) => b === document.activeElement);
        const last = buttons.length - 1;
        if (key === "Home") buttons[0]?.focus();
        if (key === "End") buttons[last]?.focus();
        if (key === "ArrowDown") buttons[i >= last ? 0 : i + 1]?.focus();
        if (key === "ArrowUp") buttons[i <= 0 ? last : i - 1]?.focus();
      }}
    >
      <button
        ref={trigger}
        className={s.trigger}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={"Team views · " + (current ? view : "Agency")}
        onClick={() => setOpen(!open)}
      >
        <Icon size={17} />
        <span>{current ? view : "Agency"}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className={s.menu} id={id} role="group" aria-label="Team views">
          <div className={s.heading}>Agency operations</div>
          <div ref={links} className={s.links}>
            {views.map((name) => {
              const [Symbol, detail] = destinations[name];
              return (
                <button
                  key={name}
                  aria-label={name}
                  aria-pressed={name === view}
                  onClick={() => {
                    close();
                    visit(name);
                  }}
                >
                  <Symbol size={18} />
                  <span>
                    {name}
                    <small>{detail}</small>
                  </span>
                  {view === name && <Check size={15} />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

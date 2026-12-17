"use client";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { ArrowRight } from "lucide-react";
import { clamp, makeScene, type FieldLink, type FieldSystem } from "./field/scene";
import {
  FieldEngine,
  type FieldAnchors,
  type FieldPick,
  type FieldSystem as EngineSystem,
  type FieldLink as EngineLink,
} from "./overview/fieldEngine";
import { fieldLabelPosition } from "./overview/fieldLabelPosition";
import fieldStyles from "./overview/OperationalField.module.css";

const fmt = new Intl.NumberFormat("en-US");

export type WebGLTopologyProps = {
  systems: FieldSystem[];
  overviewLayout?: boolean;
  links: FieldLink[];
  selected?: string;
  selectedLink?: string;
  onSelect?: (id: string) => void;
  onSelectLink?: (id: string) => void;
  labels?: boolean;
  paused?: boolean;
  ariaLabel?: string;
  unit?: string;
  onUnavailable: () => void;
};

export default function WebGLTopology({
  systems,
  overviewLayout = false,
  links,
  selected,
  selectedLink,
  onSelect,
  onSelectLink,
  labels = true,
  paused = false,
  ariaLabel = "Business topology. Select a system to inspect its events.",
  unit = "events",
  onUnavailable,
}: WebGLTopologyProps) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<FieldEngine | null>(null);

  const [anchors, setAnchors] = useState<FieldAnchors | null>(null);
  const [hovered, setHovered] = useState<FieldPick>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [stageSize, setStageSize] = useState({ width: 1000, height: 600 });
  const [measured, setMeasured] = useState(false);

  const unavailable = useRef(onUnavailable);
  unavailable.current = onUnavailable;

  // Map Topology's FieldSystem/FieldLink to FieldEngine's exact contract.
  // Use unique id ?? name as the engine key so duplicate display names (e.g.
  // Department "Finance" vs System "Finance" in Ownership view) never collide.
  const { engineSystems, engineLinks, byKey, linkById } = useMemo(() => {
    const useSceneLayout = systems.length > 4;
    const compact = stageSize.width < 600;
    const layoutScene = useSceneLayout && !compact
      ? makeScene(systems, links, stageSize.width, stageSize.height)
      : null;
    const posByKey = new Map<string, [number, number]>();
    if (overviewLayout && stageSize.width < 490) {
      // One touch label per cell, above its sheet. Keep names and targets
      // aligned even when the active project's titles wrap to two lines.
      const rows = Math.ceil(systems.length / 2);
      systems.forEach((system, i) => {
        posByKey.set(system.id ?? system.name, [
          i % 2 ? 0.78 : 0.22,
          0.5 + ((Math.floor(i / 2) + 0.67) / rows - 0.5) / 0.86,
        ]);
      });
    } else if (useSceneLayout && compact) {
      const rows = Math.ceil(systems.length / 2);
      const ordered = systems.slice().sort((a, b) =>
        (a.id ?? a.name).localeCompare(b.id ?? b.name, "en"),
      );
      ordered.forEach((system, i) => {
        const row = Math.floor(i / 2);
        posByKey.set(system.id ?? system.name, [
          i % 2 ? 0.72 : 0.28,
          rows === 1 ? 0.5 : 0.16 + (row / (rows - 1)) * 0.68,
        ]);
      });
    } else if (layoutScene) {
      for (const n of layoutScene.nodes) {
        posByKey.set(n.key, [
          clamp(n.x / stageSize.width, 0.1, 0.9),
          clamp(n.y / stageSize.height, 0.14, 0.86),
        ]);
      }
    }

    const byKey = new Map<string, FieldSystem>();
    const engineSystems: EngineSystem[] = systems.map((s, i) => {
      const key = s.id ?? s.name;
      byKey.set(key, s);
      return {
        name: key,
        count: Math.max(1, s.count),
        pressure: s.tone === "pressure",
        color: s.tone === "investigation" ? "#a88ff8" : undefined,
        formIndex: i,
        pos: posByKey.get(key),
      };
    });

    const linkById = new Map<string, FieldLink & { sourceName: string; targetName: string }>();
    const engineLinks: EngineLink[] = [];
    for (const l of links) {
      if (!byKey.has(l.source) || !byKey.has(l.target) || l.source === l.target) continue;
      const id = l.id ?? `${l.source}→${l.target}`;
      const src = byKey.get(l.source)!;
      const tgt = byKey.get(l.target)!;
      linkById.set(id, { ...l, id, sourceName: src.name, targetName: tgt.name });
      engineLinks.push({
        id,
        source: l.source,
        target: l.target,
        count: Math.max(1, l.count),
        pressure: l.tone === "pressure" || tgt.tone === "pressure",
      });
    }

    return { engineSystems, engineLinks, byKey, linkById };
  }, [systems, links, stageSize, overviewLayout]);

  const composition = overviewLayout && systems.length <= 4 ? "overview" : "topology";
  // Share the overview's orbits and full-size forms for small decision fields.
  useEffect(() => {
    const el = canvas.current;
    const box = host.current;
    if (!el || !box) return;
    let fx: FieldEngine;
    try {
      fx = new FieldEngine(el, composition);
    } catch {
      unavailable.current();
      return;
    }
    engine.current = fx;
    fx.onAnchors = setAnchors;
    const fail = (error: unknown) => {
      console.error("3D map failed; using the compatibility renderer.", error);
      fx.setActive(false);
      unavailable.current();
    };
    fx.onError = fail;
    const lost = (event: Event) => {
      event.preventDefault();
      unavailable.current();
    };
    el.addEventListener("webglcontextlost", lost);
    const size = () => {
      try {
        // A collapsed agency handoff has no projection. Publishing 1 × 1
        // anchors here stacks the touch labels when the map reopens.
        if (overviewLayout && (!box.clientWidth || !box.clientHeight)) {
          setMeasured(false);
          setAnchors(null);
          return;
        }
        const width = Math.max(1, box.clientWidth);
        const height = Math.max(1, box.clientHeight);
        fx.resize(width, height);
        setStageSize((current) =>
          current.width === width && current.height === height
            ? current
            : { width, height },
        );
        setMeasured(true);
      } catch (error) {
        fail(error);
      }
    };
    const ro = new ResizeObserver(size);
    ro.observe(box);
    size();
    const io = new IntersectionObserver(([entry]) =>
      fx.setActive(entry.isIntersecting && !document.hidden),
    );
    io.observe(box);
    const vis = () =>
      fx.setActive(!document.hidden && box.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", vis);
    fx.setActive(true);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      el.removeEventListener("webglcontextlost", lost);
      ro.disconnect();
      io.disconnect();
      fx.onAnchors = undefined;
      fx.onError = undefined;
      fx.dispose();
      engine.current = null;
    };
  }, [composition, overviewLayout]);

  useEffect(() => {
    if (!measured) return;
    try {
      engine.current?.setData(engineSystems, engineLinks);
    } catch (error) {
      console.error("3D map data failed; using the compatibility renderer.", error);
      unavailable.current();
    }
  }, [engineSystems, engineLinks, measured]);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    engine.current?.setPlaying(!paused && !reduced);
  }, [paused, composition]);

  const activePick: FieldPick = useMemo(() => {
    if (selectedLink && linkById.has(selectedLink)) {
      return { kind: "link", id: selectedLink };
    }
    if (selected && byKey.has(selected)) {
      return { kind: "system", name: selected };
    }
    return null;
  }, [selected, selectedLink, byKey, linkById]);

  const emptyEmphasis = useMemo(() => new Set<string>(), []);

  useEffect(() => {
    try {
      engine.current?.setFocus({
        selected: activePick,
        hovered,
        emphasis: emptyEmphasis,
      });
    } catch (error) {
      console.error("3D map focus failed; using the compatibility renderer.", error);
      unavailable.current();
    }
  }, [activePick, hovered, emptyEmphasis, composition]);

  const same = (a: FieldPick, b: FieldPick) => {
    if (!a || !b) return a === b;
    if (a.kind === "system") return b.kind === "system" && a.name === b.name;
    return b.kind === "link" && a.id === b.id;
  };

  const local = (e: MouseEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const hoverLink = hovered?.kind === "link" ? linkById.get(hovered.id) : undefined;

  return (
    <div
      ref={host}
      className={fieldStyles.field}
      style={{ height: "100%", minHeight: "100%", width: "100%" }}
      data-selected={activePick ? "true" : undefined}
      data-density={systems.length > 6 ? "high" : undefined}
    >
      <canvas
        ref={canvas}
        className={fieldStyles.canvas}
        data-hover={hovered ? "true" : undefined}
        role="img"
        aria-label={ariaLabel}
        onPointerMove={(e) => {
          if (e.pointerType === "touch") return;
          const p = local(e);
          const pick = engine.current?.pick(p.x, p.y) ?? null;
          setPointer(p);
          setHovered((cur) => (same(cur, pick) ? cur : pick));
        }}
        onClick={(e) => {
          const p = local(e);
          const pick = engine.current?.pick(p.x, p.y) ?? null;
          if (pick?.kind === "system") onSelect?.(pick.name);
          else if (pick?.kind === "link") onSelectLink?.(pick.id);
        }}
        onPointerLeave={() => {
          setHovered(null);
          setPointer(null);
        }}
      />

      {labels &&
        (!overviewLayout || (measured && anchors?.width === stageSize.width && anchors?.height === stageSize.height)) &&
        anchors?.systems.map((a, index) => {
          const s = byKey.get(a.name);
          if (!s) return null;
          const active = activePick?.kind === "system" && activePick.name === a.name;
          const pressure = s.tone === "pressure";
          const tiled = overviewLayout && anchors.width < 490;
          const { left, top } = tiled ? {
            left: (index % 2) * anchors.width / 2 + 3,
            top: Math.floor(index / 2) * anchors.height / Math.ceil(systems.length / 2) + 2,
          } : fieldLabelPosition(a, anchors.width, anchors.height);
          const sub = s.detail ?? `${fmt.format(s.count)} ${unit}`;
          return (
            <button
              key={a.name}
              type="button"
              className={fieldStyles.label}
              data-tiled={tiled || undefined}
              data-active={active || undefined}
              data-pressure={pressure || undefined}
              style={{ transform: `translate(${left}px, ${top}px)` }}
              aria-pressed={active}
              aria-label={`${s.name}, ${sub}${pressure ? ", bottleneck" : ""}. Inspect`}
              onClick={() => onSelect?.(a.name)}
              onPointerEnter={() => setHovered({ kind: "system", name: a.name })}
              onPointerLeave={() => setHovered(null)}
            >
              <strong>{s.name}</strong>
              <span>
                {sub}
                {pressure && <em>Bottleneck</em>}
              </span>
            </button>
          );
        })}

      {onSelectLink &&
        anchors?.links.map((l) => {
          const h = linkById.get(l.id);
          if (!h) return null;
          const active = activePick?.kind === "link" && activePick.id === l.id;
          const pressure = h.tone === "pressure" || byKey.get(h.target)?.tone === "pressure";
          return (
            <button
              key={l.id}
              type="button"
              className={fieldStyles.route}
              data-active={active || undefined}
              data-pressure={pressure || undefined}
              style={{ transform: `translate(${l.x}px, ${l.y}px)` }}
              aria-pressed={active}
              aria-label={`${h.sourceName} to ${h.targetName}, ${h.label ?? `${fmt.format(h.count)} ${unit}`}. Inspect`}
              onClick={() => onSelectLink(l.id)}
              onPointerEnter={() => setHovered({ kind: "link", id: l.id })}
              onPointerLeave={() => setHovered(null)}
            >
              <i aria-hidden="true" />
            </button>
          );
        })}

      {hoverLink && pointer && (
        <div
          className={fieldStyles.tip}
          style={{ transform: `translate(${pointer.x + 14}px, ${pointer.y - 12}px)` }}
          aria-hidden="true"
        >
          {hoverLink.sourceName} <ArrowRight size={11} /> {hoverLink.targetName}
          <b>{hoverLink.label ?? fmt.format(hoverLink.count)}</b>
        </div>
      )}

    </div>
  );
}

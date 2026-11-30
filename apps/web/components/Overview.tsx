import {
  Activity,
  ArrowUpRight,
  ArrowRight,
  AudioLines,
  ChevronRight,
  Clock3,
  Crosshair,
  Focus,
  GitFork,
  LayoutGrid,
  Layers3,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import styles from "./Overview.module.css";
import work from "./WorkAreas.module.css";
import { type EventRow, type Page, type Rec, type Report, type Source } from "../lib/types";
import { number, RecGlyph, Spark, Tag } from "./UI";
import { ambientPlayback } from "./overview/ambientPlayback";
import { paintAtmosphere } from "./overview/atmosphere";
import { paintFocusStream } from "./overview/focusStream";
import { buildFieldEvidence, linkId, systemsForEvidence } from "./overview/fieldEvidence";

export const Topology = dynamic(() => import("./Topology"), {
  ssr: false,
  loading: () => (
    <div className="map-load" role="status">
      Rendering business map…
    </div>
  ),
});
const OperationalField = dynamic(() => import("./overview/OperationalField"), {
  ssr: false,
  loading: () => (
    <div className={styles.fieldLoading} role="status">
      Rendering operational field…
    </div>
  ),
});

export function Register({
  recs,
  open,
  variant,
}: {
  recs: Rec[];
  open: (r: Rec) => void;
  variant?: "overview";
}) {
  const [filter, setFilter] = useState("All signals");
  const filtered = recs.filter(
    (r) =>
      filter === "All signals" ||
      (filter === "Automation"
        ? r.kind !== "Human-led"
        : r.kind === "Human-led"),
  );
  const overview = variant === "overview";
  return (
    <section
      className={`panel register ${styles.register} ${work.register} ${overview ? styles.registerOverview : ""}`}
      aria-labelledby={overview ? "opportunity-register-title" : undefined}
    >
      <div className="panel-head">
        <div className={overview ? styles.registerTitle : undefined}>
          {overview && <LayoutGrid size={18} strokeWidth={1.6} aria-hidden="true" />}
          <h2 id={overview ? "opportunity-register-title" : undefined}>Opportunity register</h2>
        </div>
        <label className="select-wrap">
          <SlidersHorizontal size={14} />
          <select
            aria-label="Filter opportunities"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["All signals", "Automation", "Human-led"].map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Opportunity</th>
              <th>Disposition</th>
              <th>Suitability</th>
              <th>Cases</th>
              <th>Median interval</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id}>
                <td>
                  <button className="table-title" onClick={() => open(r)}>
                    <RecGlyph r={r} />
                    <span>
                      <strong>{r.title}</strong>
                      <small>{r.area}</small>
                    </span>
                  </button>
                </td>
                <td>
                  <Tag
                    color={
                      r.kind === "Automate"
                        ? "lime"
                        : r.kind === "Assist"
                          ? "blue"
                          : "orange"
                    }
                  >
                    {r.kind}
                  </Tag>
                </td>
                <td>
                  <div className="score">
                    <i>
                      <b style={{ width: r.score + "%" }} />
                    </i>
                    {r.score}
                    <em>/100</em>
                  </div>
                </td>
                <td className="mono">{number(r.cases)}</td>
                <td className={work.intervalValue}>{r.hours}h</td>
                <td>
                  <button
                    className="icon-btn"
                    aria-label={"Inspect " + r.title}
                    onClick={() => open(r)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <p className="empty">No opportunities match this filter.</p>
        )}
      </div>
    </section>
  );
}

function describeSignal(rec: Rec) {
  switch (rec.id) {
    case "refund":
      return {
        label: "Bottleneck",
        title: "Refund approval delays",
        measure: rec.hours + "h median approval interval",
        tone: "copper",
      };
    case "entry":
      return {
        label: "Repeated work",
        title: "Duplicate data entry",
        measure: rec.cases + " cases with manual re-entry",
        tone: "ice",
      };
    case "review":
      return {
        label: "Human boundary",
        title: "Dispute review boundary",
        measure: rec.cases + " cases with human review",
        tone: "violet",
      };
    default:
      return {
        label: rec.kind === "Human-led" ? "Human boundary" : "Opportunity",
        title: rec.title,
        measure: rec.cases + " matched cases",
        tone: "mint",
      };
  }
}

/** The finding card's particles flow rather than merely shimmering in place. */
function FocusStream() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The featured stream follows the display refresh rate.
    return ambientPlayback(el, (time) => paintFocusStream(el, time), 0).dispose;
  }, []);
  return <canvas ref={ref} className={styles.focusFilament} aria-hidden="true" />;
}

/** Page-level atmosphere mounted behind the workspace shell:
    ribbons of fine light behind the header and along the bottom edge. */
export function OverviewBackdrop({ variant = "overview", paused = false }: { variant?: "overview" | "map" | "process" | "studio" | "opportunities" | "blueprint" | "monitor" | "agents" | "sources"; paused?: boolean }) {
  const top = useRef<HTMLCanvasElement>(null);
  const bottom = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const playback = useRef<ReturnType<typeof ambientPlayback> | null>(null);
  useEffect(() => {
    if (!host.current) return;
    const controller = ambientPlayback(host.current, (time) => {
      if (top.current) paintAtmosphere(top.current, "top", time);
      if (bottom.current) paintAtmosphere(bottom.current, "bottom", time);
    });
    playback.current = controller;
    return () => {
      controller.dispose();
      playback.current = null;
    };
  }, []);
  useEffect(() => playback.current?.pause(paused), [paused]);
  return (
    <div ref={host} className={styles.backdrop} data-atmosphere={variant} aria-hidden="true">
      <canvas ref={top} className={styles.aurora} />
      <canvas ref={bottom} className={styles.auroraLow} />
    </div>
  );
}

export function Overview({
  r,
  events = [],
  sources = [],
  navigate,
  open,
  selectSystem,
  openStudio,
}: {
  r: Report;
  events?: EventRow[];
  sources?: Source[];
  navigate: (p: Page) => void;
  open: (r: Rec) => void;
  selectSystem: (s: string) => void;
  openStudio: () => void;
}) {
  const metrics = [
    {
      name: "Observed events",
      value: number(r.events),
      note: number(r.cases) + " linked cases",
      color: "#75e3c2",
      icon: Layers3,
    },
    {
      name: "Process variants",
      value: number(r.variants),
      note: "Distinct paths",
      color: "#c8b5f4",
      icon: GitFork,
    },
    {
      name: "Opportunities",
      value: number(r.auto),
      note: "Automation candidates",
      color: "#f0b27e",
      icon: Crosshair,
    },
    {
      name: "Median cycle time",
      value: r.cases ? number(r.cycle) : "—",
      unit: r.cases ? "h" : undefined,
      note: "First to last event",
      color: "#87d2ea",
      icon: Clock3,
    },
  ];
  const feed = useMemo(
    () =>
      [
        ...["refund", "entry", "review"].flatMap((id) =>
          r.recommendations.filter((rec) => rec.id === id),
        ),
        ...r.recommendations.filter(
          (rec) => !["refund", "entry", "review"].includes(rec.id),
        ),
      ].slice(0, 3),
    [r.recommendations],
  );
  const busiest = r.links.reduce<(typeof r.links)[number] | undefined>(
    (top, route) => (!top || route.count > top.count ? route : top),
    undefined,
  );

  const [featuredId, setFeaturedId] = useState<string>();
  const primary = feed.find((rec) => rec.id === featuredId);

  const evidence = useMemo(
    () => buildFieldEvidence(r, events, sources),
    [r, events, sources],
  );
  const emphasis = useMemo(
    () => (primary ? systemsForEvidence(primary.evidence, events) : new Set<string>()),
    [primary, events],
  );
  const links = useMemo(
    () => r.links.map((link) => ({ ...link, id: linkId(link.source, link.target) })),
    [r.links],
  );
  const legacySystems = useMemo(
    () =>
      r.systems.map((system) =>
        evidence.pressure.has(system.name) ? { ...system, tone: "pressure" as const } : system,
      ),
    [r.systems, evidence.pressure],
  );

  const [webgl, setWebgl] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [resetKey, setResetKey] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);
  return (
    <div className={styles.overview}>
      <section className={styles.brief} aria-labelledby="intelligence-feed-title">
        <header className={styles.briefHeader}>
          <AudioLines size={18} strokeWidth={1.6} aria-hidden="true" />
          <h2 id="intelligence-feed-title">Intelligence feed</h2>
          {feed.length > 0 && (
            <span className={styles.count}>
              <i aria-hidden="true" />
              {feed.length} findings
            </span>
          )}
        </header>
        {feed.length ? (
          <div className={styles.signalGrid}>
            {feed.map((rec) => {
              const signal = describeSignal(rec);
              const refund = rec.id === "refund";
              const focused = rec === primary;
              return (
                <article key={rec.id} className={styles.signalCard} data-tone={signal.tone} data-focused={focused || undefined}>
                  {refund && <FocusStream />}
                  <header>
                    <span className={styles.kind}><span />{signal.label}</span>
                    <button className={styles.focusToggle} aria-pressed={focused}
                      aria-label={`Focus ${signal.label.toLowerCase()} in operational field`} aria-describedby={`finding-title-${rec.id}`}
                      onClick={() => setFeaturedId(focused ? undefined : rec.id)}>
                      <Focus size={13} aria-hidden="true" /> {focused ? "In focus" : "Focus in field"}
                    </button>
                  </header>
                  <h3 id={`finding-title-${rec.id}`}>{signal.title}</h3>
                  <div className={styles.reading}>
                    <strong>{number(refund ? rec.hours : rec.cases)}{refund && <small>h</small>}</strong>
                    <span>{refund ? `median across ${number(rec.cases)} refund cases` : rec.id === "entry" ? "cases with manual re-entry" : rec.id === "review" ? "cases with human review" : "matched cases"}</span>
                  </div>
                  <footer>
                    <button onClick={() => open(rec)} aria-label={`Inspect ${signal.title}`}>
                      Inspect evidence <ChevronRight size={13} aria-hidden="true" />
                    </button>
                    {refund && <button onClick={openStudio}>Open investigation <ArrowRight size={13} aria-hidden="true" /></button>}
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.empty}>
            <Focus size={22} />
            <p>No evidence-supported opportunities in this reporting window.</p>
          </div>
        )}
        <div className={styles.briefFoot}>
          {busiest && (
            <button
              className={styles.handoff}
              onClick={() => selectSystem(busiest.target)}
              aria-label={`Inspect ${busiest.target} in business map. Highest-volume handoff: ${busiest.source} to ${busiest.target}, ${number(busiest.count)} handoffs`}
            >
              <span>
                <small>Highest-volume handoff</small>
                <strong>
                  <span title={busiest.source}>{busiest.source}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                  <span title={busiest.target}>{busiest.target}</span>
                </strong>
              </span>
              <span className={styles.handoffCount}>
                {number(busiest.count)} <ArrowUpRight size={13} />
              </span>
            </button>
          )}
          <button className={styles.trace} onClick={() => navigate("Agent activity")}>
            <Activity size={14} />
            View analysis trace <ChevronRight size={14} />
          </button>
        </div>
      </section>

      <section className={styles.field} aria-labelledby="operational-field-title">
        <header className={styles.fieldHeader}>
          <div className={styles.fieldTitle}>
            <span className={styles.fieldIcon} aria-hidden="true">
              <Orbit size={19} strokeWidth={1.5} />
            </span>
            <div>
              <h2 id="operational-field-title">Operational field</h2>
              <p>
                {number(r.systems.length)} systems <span aria-hidden="true">/</span>{" "}
                {number(r.links.length)} directed links
              </p>
            </div>
          </div>
          <div className={styles.fieldTools} role="group" aria-label="Field controls">
            <button className={styles.tool} onClick={() => setPlaying((value) => !value)}>
              {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              {playing ? "Pause motion" : "Resume motion"}
            </button>
            <button className={styles.mapLink} onClick={() => navigate("Business map")}>
              Open business map <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className={styles.surface}>
          {webgl ? (
            <OperationalField
              evidence={evidence}
              systems={r.systems}
              links={links}
              emphasis={emphasis}
              playing={playing}
              resetKey={resetKey}
              onOpenSystem={selectSystem}
              onUnavailable={() => setWebgl(false)}
            />
          ) : (
            <Topology
              paused={!playing}
              systems={legacySystems}
              links={links}
              onSelect={selectSystem}
              onSelectLink={(id) => {
                const route = links.find((link) => link.id === id);
                if (route) selectSystem(route.target);
              }}
            />
          )}
        </div>
        <footer className={styles.fieldFoot}>
          <div className={styles.legend} role="group" aria-label="Field legend">
            <span>
              <i className={styles.nodeKey} /> System volume
            </span>
            <span>
              <i className={styles.flowKey} /> Handoffs
            </span>
            {evidence.pressure.size > 0 && (
              <span>
                <i className={styles.pressureKey} /> Bottleneck
              </span>
            )}
          </div>
          <span className={styles.hint}>Select a system or route to see its evidence</span>
          {primary && (
            <button className={styles.tool} onClick={() => {
              setFeaturedId(undefined);
              setResetKey((key) => key + 1);
            }}>
              <RotateCcw size={14} aria-hidden="true" /> Clear finding focus
            </button>
          )}
        </footer>
      </section>

      <section className={styles.metrics} aria-label="Operational metrics" data-playing={playing}>
        {metrics.map((m, i) => (
          <div
            className={styles.metric}
            key={m.name}
            style={{ "--metric-color": m.color } as CSSProperties}
          >
            <span className={styles.metricIcon} aria-hidden="true">
              <m.icon size={18} strokeWidth={1.5} />
            </span>
            <div className={styles.metricBody}>
              <span className={styles.metricName}>{m.name}</span>
              <strong className={styles.metricValue}>
                {m.value}
                {m.unit && <em>{m.unit}</em>}
              </strong>
              <span className={styles.metricNote}>{m.note}</span>
            </div>
            {r.cases > 0 && r.series[i]?.length > 1 && (
              <Spark values={r.series[i]} color={m.color} id={"spark" + i} metric={m.name} />
            )}
          </div>
        ))}
      </section>

      <div className={styles.registerRow}>
        <Register recs={r.recommendations} open={open} variant="overview" />
      </div>
    </div>
  );
}

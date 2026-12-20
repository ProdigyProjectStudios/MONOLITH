"use client";
import { commerce } from "../lib/domains";
import {
  CalendarDays,
  Check,
  ChevronDown,
  FlaskConical,
  Focus,
  LoaderCircle,
  Play,
  Clapperboard,
  Route,
  Layers3,
  Network,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, MotionPanel, WorkspaceStage } from "./WorkspaceMotion";
import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "../lib/client";
import { type Page, pages, type Rec, type State } from "../lib/types";
import { confirmTeamExit } from "./teamEdits";
import { TeamWorkspace } from "./TeamWorkspace";
import { GuestWorkspace } from "./GuestWorkspace";
import { writeTarget, type Target } from "../lib/teamWork";
import { Operations } from "./Operations";
import { Executive, Agency } from "./Executive";
import { Detail } from "./Detail";
import HandoffAtlas from "./HandoffAtlas";
import { Overview, OverviewBackdrop } from "./Overview";
import { menu } from "./UI";
import { TopBar, WorkspaceSwitcher } from "./WorkspaceNav";
import { LoginScreen } from "./LoginScreen";
import { useInvestigation } from "../lib/useInvestigation";
import Continuous from "./Continuous";
import { CheckpointTimeline } from "./ContinuousTimeline";
import { useContinuous } from "../lib/useContinuous";
import Studio from "./Studio";
import GuidedDemo from "./GuidedDemo";
import LiveRunArchive from "./LiveRunArchive";
import Twin from "./Twin";
import BlueprintDossier from "./BlueprintDossier";
import Processes from "./ProcessExplorer";
import { Agents, Blueprint, MapView, Opportunities, Sources } from "./Workspaces";
const workAtmospheres = {
  "Operations intelligence": "monitor",
  "Executive intelligence": "monitor",
  "Agency operations": "blueprint",
  Opportunities: "opportunities",
  "Technical blueprint": "blueprint",
  "Continuous intelligence": "monitor",
  "Agent activity": "agents",
  "Data sources": "sources",
} as const;
const copy: Record<Page, [string, string]> = {
  "Operations intelligence": ["Operations intelligence", "Trace delays to source records, estimate value and design a better workflow."],
  "Executive intelligence": [
    "Executive intelligence",
    "See which deadlines are at risk, where costs are rising and what you can change.",
  ],
  "Agency operations": [
    "Agency operations",
    "Review delivery risk, test a schedule and prepare a launch for human approval.",
  ],
  Overview: [
    "Intelligence overview",
    "Operational signals, process patterns and evidence-backed opportunities.",
  ],
  "Business map": [
    "Business map",
    "Explore the observed handoffs between business systems.",
  ],
  "Process explorer": [
    "Process explorer",
    "Trace discovered paths from individual events to operational bottlenecks.",
  ],
  Opportunities: [
    "Automation opportunities",
    "Evaluate measured patterns, suitability and human decision boundaries.",
  ],
  "Technical blueprint": [
    "Technical blueprint",
    "Inspect proposed architectures, dependencies and implementation roadmaps.",
  ],
  "Intelligence studio": [
    "Agent Intelligence Studio",
    "Investigate refund approval delays from source records through to a verified design.",
  ],
  "Continuous intelligence": [
    "Continuous intelligence",
    "Follow changes in observed workflows and inspect the investigations they trigger.",
  ],
  "Agent activity": [
    "Agent activity",
    "Inspect specialist tool executions and workspace decisions.",
  ],
  "Data sources": [
    "Data sources",
    "Manage source records, provenance and read-only integrations.",
  ],
};
const mapViews = [
  { mode: "atlas", title: "Handoff atlas", Icon: Route },
  { mode: "twin", title: "Operational twin", Icon: Layers3 },
  { mode: "topology", title: "System topology", Icon: Network },
] as const;
type MapMode = (typeof mapViews)[number]["mode"];
function initialPage(): Page {
  const p = decodeURIComponent(location.hash.slice(1)).replaceAll("-", " ");
  return pages.find((x) => x.toLowerCase() === p) || "Overview";
}
export default function Workspace() {
  const [guest, setGuest] = useState(false);
  useEffect(() => setGuest(api.guestMode), []);
  return guest ? <GuestWorkspace /> : <FullWorkspace />;
}
function FullWorkspace() {
  const [s, setS] = useState<State | null>(null),
    [page, setPage] = useState<Page>("Overview"),
    [routeReady, setRouteReady] = useState(false),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(""),
    [notice, setNotice] = useState(""),
    [drawer, setDrawer] = useState<(Rec & {initialTab?: string}) | null>(null),
    [search, setSearch] = useState(false),
    [query, setQuery] = useState(""),
    [system, setSystem] = useState(""),
    [bp, setBp] = useState(""),
    [variant, setVariant] = useState(0),
    [mapMode, setMapMode] = useState<MapMode>("atlas"),
    [blueprintMode, setBlueprintMode] = useState<"register" | "dossier">(
      "dossier",
    ),
    [range, setRange] = useState(false),
    [tourId, setTourId] = useState("");
  const investigation = useInvestigation(s, setErr);
  const continuous = useContinuous(
    s,
    setS,
    [
      investigation.run?.id,
      investigation.run?.status,
      investigation.run?.approval?.at,
    ].join("/"),
  );
  const [selectedSignal, setSelectedSignal] = useState<string>();
  const [selectedSnapshot, setSelectedSnapshot] = useState<string>();
  const [monitorRun, setMonitorRun] = useState<string>();
  const selectedRun = continuous.view?.investigations.find(
    (r) => r.id === monitorRun,
  );
  function openMonitor(signalId?: string, snapshotId?: string) {
    setSelectedSignal(signalId);
    setSelectedSnapshot(snapshotId);
    navigate("Continuous intelligence");
  }
  function openStudio(id?: string) {
    const triggered = continuous.view?.investigations.some((r) => r.id === id);
    setMonitorRun(triggered ? id : undefined);
    if (id && !triggered) investigation.choose(id);
    navigate("Intelligence studio");
  }
  const atmosphere = workAtmospheres[page as keyof typeof workAtmospheres];
  const lock = useRef(false);
  const reload = useCallback(() => {
    if (api.guestMode) return;
    setErr("");
    api
      .load()
      .then(setS)
      .catch((e) => setErr(e.message));
  }, []);
  useEffect(() => {
    if (api.guestMode) return;
    reload();
    const fn = () => {
      const next = initialPage();
      const url = new URL(location.href);
      if (next !== "Operations intelligence") for (const k of ["stage","sample","signal","window"]) url.searchParams.delete(k);
      if (next !== "Agency operations") writeTarget(url);
      if (next === "Business map") {
        setMapMode(mapViews.find(v => v.mode === url.searchParams.get("map"))?.mode ?? "atlas");
      } else {
        url.searchParams.delete("map");
      }
      if (next !== "Intelligence studio") url.searchParams.delete("studio");
      if (url.href !== location.href) history.replaceState(history.state, "", url);
      setPage(next);
      setRouteReady(true);
      setDrawer(null);
    };
    fn();
    window.addEventListener("hashchange", fn);
    window.addEventListener("popstate", fn);
    return () => {
      window.removeEventListener("hashchange", fn);
      window.removeEventListener("popstate", fn);
    };
  }, [reload]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (document.querySelector('dialog[open], .overlay:not([inert]) [role="dialog"]:not(.command)')) return;
        e.preventDefault();
        setSearch((v) => !v);
        setQuery("");
      }
      if (e.key === "Escape") {
        setSearch(false);
        setDrawer(null);
        setRange(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!search && !drawer) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLElement>(search ? ".overlay:not([inert]) .command" : ".overlay:not([inert]) .drawer");
    if (!dialog) return;
    const main = document.querySelector("main");
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],summary,[tabindex="0"]',
    )).filter(el => el.checkVisibility({ visibilityProperty: true }));
    controls()[0]?.focus();
    if (main) main.inert = true;
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const list = controls();
      const outside = !dialog.contains(document.activeElement);
      if (outside || (event.shiftKey ? document.activeElement === list[0] : document.activeElement === list.at(-1))) {
        event.preventDefault();
        (event.shiftKey ? list.at(-1) : list[0])?.focus();
      }
    };
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", trap);
    return () => {
      document.removeEventListener("keydown", trap);
      document.body.style.overflow = priorOverflow;
      if (main) main.inert = false;
      if (previous?.isConnected && previous.checkVisibility()) previous.focus({preventScroll:true});
    };
  }, [search, drawer]);
  useEffect(() => {
    if (!notice) return;
    const to = setTimeout(() => setNotice(""), 4200);
    return () => clearTimeout(to);
  }, [notice]);
  const showMap = (mode: MapMode) => {
    const url = new URL(location.href);
    writeTarget(url);
    url.hash = "business-map";
    url.searchParams.delete("studio");
    if (mode === "atlas") url.searchParams.delete("map");
    else url.searchParams.set("map", mode);
    if (url.href !== location.href) history.pushState(history.state, "", url);
    setMapMode(mode);
  };
  const navigate = (p: Page, mode: MapMode = mapMode) => {
    if (p !== page && !confirmTeamExit()) return;
    setTourId("");
    setPage(p);
    if (p === "Business map") showMap(mode);
    else location.hash = p.toLowerCase().replaceAll(" ", "-");
    setSearch(false);
    setDrawer(null);
    setRange(false);
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => document.getElementById("workspace-heading")?.focus({preventScroll:true}));
  };
  const act = async (
    label: string,
    fn: () => Promise<State>,
    message: string,
  ) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(label);
    setErr("");
    try {
      const next = await fn();
      setS(next);
      setNotice(message);
    } catch (e) {
      setErr(
        e instanceof Error ? e.message : "Operation failed. Please retry.",
      );
    } finally {
      lock.current = false;
      setBusy("");
    }
  };
  const startInvestigation = () => {
    navigate("Intelligence studio");
    setErr("");
    if(api.can(s,"investigations:run"))void investigation.start();
  };
  const openTour = async () => {
    setErr("");
    const existing = investigation.run;
    if (
      existing &&
      ["queued", "running", "completed"].includes(existing.status)
    ) {
      setTourId(existing.id);
      return;
    }
    const next = await investigation.start("deterministic");
    if (next) setTourId(next.id);
  };
  const tourRun = investigation.run?.id === tourId ? investigation.run : null;
  const openSearch = () => {
    setQuery("");
    setSearch(true);
    setDrawer(null);
  };
  const [shared, setShared] = useState(false);
  useEffect(()=>{
    const sync = () => setShared(new URL(location.href).searchParams.get("agency")==="team");
    sync();
    window.addEventListener("popstate", sync);
    return ()=>window.removeEventListener("popstate", sync);
  },[]);
  const switchAgency = (team:boolean, target?:Target) => {
    const url = new URL(location.href);
    if (!team && !confirmTeamExit()) return;
    writeTarget(url,target);
    if(team) url.searchParams.set("agency","team");
    else url.searchParams.delete("agency");
    url.hash="agency-operations";
    history.pushState(null,"",url);
    setShared(team);
    navigate("Agency operations");
  };
  const agency = page === "Agency operations";
  const isShowcase = s?.tenant === "demo:showcase";
  const org = agency
    ? shared
      ? isShowcase
        ? "Demo workspace"
        : s?.tenant || "Team workspace"
      : "Studio Meridian"
    : s && s.tenant !== "northstar" && !isShowcase
      ? s.tenant
      : "Northstar Commerce";
  const sources = s?.data.sources ?? [];
  const datasetLabel = !sources.length
    ? "No sources"
    : sources.every((source) => source.synthetic)
      ? "Reference dataset"
      : sources.some((source) => source.synthetic)
        ? "Mixed sources"
        : "Imported data";
  if (!s && api.server && err && err.includes("access token")) {
    return <LoginScreen onAuthenticated={reload} />;
  }
  return (
    <div className="shell" data-workspace={page} data-field-skin={atmosphere}>
      <OverviewBackdrop
        variant={atmosphere ?? (page === "Intelligence studio" ? "studio" : page === "Business map" ? "map" : page === "Process explorer" ? "process" : "overview")}
      />
      <a className="skip-link" href="#workspace-heading" onClick={event => {
        event.preventDefault(); document.getElementById("workspace-heading")?.focus();
      }}>Skip to workspace</a>
      <main>
        <TopBar
          page={page}
          navigate={navigate}
          discover={(stage) => {
            if (page !== "Operations intelligence" && !confirmTeamExit()) return;
            const url = new URL(location.href);
            writeTarget(url);
            url.hash = "operations-intelligence";
            url.searchParams.set("stage", stage);
            history.pushState(null, "", url);
            window.dispatchEvent(new PopStateEvent("popstate"));
            window.scrollTo(0,0);
          }}
          recs={agency ? [] : s?.report.recommendations ?? []}
          openRec={(r) => { setSearch(false); setDrawer(r); }}
          datasetLabel={agency ? shared ? "Team workspace" : "Agency portfolio" : s ? datasetLabel : undefined}
          org={org}
          openSearch={openSearch}
        />
        <WorkspaceSwitcher page={page} navigate={navigate} />
        <div className="content">
          <div className={agency && shared ? "team-heading" : "screenhead"} data-route-ready={routeReady || undefined} style={routeReady ? undefined : { visibility: "hidden" }}>
            <div>
              <div className="crumb-row">
                <nav className="crumb" aria-label="Breadcrumb">
                  <span>{org}</span>
                  <i aria-hidden="true">/</i>
                  <b aria-current="page">{page}</b>
                </nav>
                {!agency && page !== "Operations intelligence" && s?.report.asof && <div className="eyebrow report-stamp">
                  <span className="stamp-line" aria-hidden="true" />
                  Evidence through <time dateTime={s.report.asof}>{s.report.asof.slice(0, 10)}</time>
                </div>}
              </div>
              <div className="heading-row">
                <h1 key={page} id="workspace-heading" tabIndex={-1}>{copy[page][0]}</h1>
                {page === "Business map" && s && (
                  <div
                    className="map-view-switch"
                    role="group"
                    aria-label="Map view"
                  >
                    {mapViews.map(({ mode, title, Icon }) => (
                      <button key={mode} aria-pressed={mapMode === mode} onClick={() => showMap(mode)}>
                        <Icon size={16} aria-hidden="true" />{title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {page !== "Business map" && <p>{copy[page][1]}</p>}
            </div>
            {s && page === "Intelligence studio" && !selectedRun && (
              <div className="head-actions" style={{ flexWrap: "wrap" }}>
                <LiveRunArchive key={s.tenant} tenant={s.tenant} />
                <button
                  className="btn tour-launch"
                  onClick={() => void openTour()}
                  disabled={
                    investigation.busy ||
                    (!investigation.run && !api.can(s,"investigations:run")) ||
                    (!investigation.run &&
                      !s.report.recommendations.some((r) => commerce.investigates(r)))
                  }
                >
                  <Clapperboard size={15} />
                  90-second walkthrough
                </button>
              </div>
            )}
            {s &&
              !agency && page !== "Operations intelligence" && page !== "Intelligence studio" &&
              page !== "Continuous intelligence" && (
                <div className="head-actions">
                  <div className="range-wrap">
                    <button
                      className="btn range-btn"
                      disabled={!!busy}
                      aria-expanded={range}
                      onClick={() => setRange(!range)}
                    >
                      <CalendarDays size={15} /> Last {s.report.days} days{" "}
                      <ChevronDown size={13} />
                    </button>
                    {range && (
                        <button
                          className="menu-dismiss"
                          aria-label="Dismiss time range menu"
                          onClick={() => setRange(false)}
                        />
                    )}
                    <AnimatePresence>
                      {range && (
                        <MotionPanel kind="menu" className="popover">
                          <small>Through {s.report.asof?.slice(0, 10) || "latest event"}</small>
                          {[7, 14, 30, 90].map((n) => (
                            <button
                              key={n}
                              onClick={() => {
                                setRange(false);
                                void act(
                                  "Updating window",
                                  () => api.run(s, n),
                                  "Analysis window updated",
                                );
                              }}
                            >
                              Last {n} days {n === s.report.days && <Check size={14} />}
                            </button>
                          ))}
                        </MotionPanel>
                      )}
                    </AnimatePresence>
                  </div>
                  <button
                    className="btn primary"
                    disabled={!!busy}
                    onClick={() =>
                      void act(
                        "Running analysis",
                        () => api.run(s, s.report.days, s.ai),
                        "Analysis complete",
                      )
                    }
                  >
                    {busy ? (
                      <LoaderCircle className="spin" size={14} />
                    ) : (
                      <Play size={13} fill="currentColor" />
                    )}
                    {busy || "Run analysis"}
                  </button>
                </div>
              )}
          </div>
          {tourRun &&
            page === "Intelligence studio" &&
            (!tourRun.result || !investigation.snapshot) && (
              <div className="tour-preparing" role="status">
                {tourRun.status === "failed" || tourRun.status === "interrupted"
                  ? "The run ended before the walkthrough was ready. Inspect its trace below."
                  : "Preparing the walkthrough from this investigation’s recorded events…"}{" "}
                <button onClick={() => setTourId("")}>Dismiss</button>
              </div>
            )}
          {err && (
            <section className="error" role="alert">
              <span>{!s && api.server && err.includes("access token") ? "Sign in to open MONOLITH." : err}</span>
              {!s && api.server && (err.includes("access token") || err.includes("Invalid username") || err.includes("Sign-in")) && (
                <form
                  className="auth"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = e.currentTarget;
                    const data = new FormData(f);
                    const username = String(data.get("username") || "").trim();
                    const password = String(data.get("password") || "");
                    try {
                      await api.login(username, password);
                      f.reset();
                      reload();
                    } catch (loginErr) {
                      setErr(
                        loginErr instanceof Error
                          ? loginErr.message
                          : "Sign-in failed.",
                      );
                    }
                  }}
                >
                  <input
                    autoComplete="username"
                    aria-label="Username"
                    name="username"
                    type="text"
                    required
                    placeholder="Username"
                  />
                  <input
                    autoComplete="current-password"
                    aria-label="Password"
                    name="password"
                    type="password"
                    required
                    placeholder="Password"
                  />
                  <button type="submit">Sign in</button>
                </form>
              )}
              {!s && api.server && !api.productionRuntime && (
                <button onClick={api.useBrowserRuntime}>
                  Use browser workspace
                </button>
              )}
              <button onClick={() => (s ? setErr("") : reload())}>
                {s ? "Dismiss" : "Retry"}
              </button>
            </section>
          )}
          {!s && !err && (
            <div className="loading" role="status">
              <LoaderCircle className="spin" /> Loading workspace…
            </div>
          )}
          {s && (
            <WorkspaceStage key={page} motionKey={page === "Business map" ? mapMode : undefined}>
              {page === "Operations intelligence" ? (
                <Operations key={JSON.stringify([s.tenant,s.identity?.actor])} s={s} navigate={navigate} />
              ) : agency && shared ? (
                <TeamWorkspace sandbox={()=>switchAgency(false)} executive={()=>navigate("Executive intelligence")} />
              ) : agency ? (
                <Agency myWork={()=>switchAgency(true,{view:"My Work"})} teamWorkspace={()=>switchAgency(true)} key={JSON.stringify([s.tenant,s.identity?.actor])} s={s} navigate={navigate} />
              ) : page === "Executive intelligence" ? (
                <Executive openAgency={switchAgency} s={s} runs={investigation.runs} navigate={navigate} open={(rec,initialTab)=>setDrawer({...rec,initialTab})}
                  inspect={name=>{setSystem(name);navigate("Business map","topology")}}
                  map={mode=>navigate("Business map",mode)} />
              ) : page === "Overview" ? (
                <Overview
                  events={s.data.events}
                  sources={s.data.sources}
                  r={s.report}
                  navigate={target => navigate(target, "atlas")}
                  open={setDrawer}
                  openStudio={() => openStudio()}
                  selectSystem={(name) => {
                    setSystem(name);
                    navigate("Business map", "topology");
                  }}
                />
              ) : page === "Continuous intelligence" ? (
                <Continuous
                  s={s}
                  continuous={continuous}
                  selectedSignal={selectedSignal}
                  selectedSnapshot={selectedSnapshot}
                  onOpenStudio={openStudio}
                  onOpenMap={(id, snap) => {
                    setSelectedSignal(id);
                    setSelectedSnapshot(snap);
                    navigate("Business map", "twin");
                  }}
                />
              ) : page === "Intelligence studio" && selectedRun ? (
                <section>
                  <div
                    className="head-actions"
                    style={{ marginBottom: 16, flexWrap: "wrap" }}
                  >
                    <button
                      className="btn"
                      onClick={() =>
                        openMonitor(
                          selectedRun.signal_id,
                          selectedRun.snapshot_id,
                        )
                      }
                    >
                      View triggering signal
                    </button>
                    <button
                      className="btn"
                      onClick={() => setMonitorRun(undefined)}
                    >
                      Open refund investigation
                    </button>
                  </div>
                  <CheckpointTimeline run={selectedRun} s={s} />
                </section>
              ) : page === "Intelligence studio" ? (
                <Studio
                  snapshot={investigation.snapshot}
                  s={s}
                  run={investigation.run}
                  runs={investigation.runs}
                  busy={investigation.busy}
                  onStart={startInvestigation}
                  onDeterministic={() =>
                    void investigation.start("deterministic")
                  }
                  onRepeat={api.can(s,investigation.run?.mode==="live"?"models:run":"investigations:run") ? ()=>void investigation.repeat() : undefined}
                  onResume={() => void investigation.resume()}
                  onSelectRun={investigation.choose}
                  onApprove={(approach) => void investigation.approve(approach)}
                  onBlueprint={() => {
                    setBlueprintMode("dossier");
                    navigate("Technical blueprint");
                  }}
                />
              ) : page === "Business map" ? (
                <>

                  {mapMode === "atlas" ? (
                    <HandoffAtlas key={s.tenant} s={s}
                      openSystem={name => { setSystem(name); showMap("topology"); }} />
                  ) : mapMode === "topology" ? (
                    <MapView s={s} selected={system} select={setSystem} />
                  ) : (
                    <Twin
                      continuous={continuous}
                      selectedSignal={selectedSignal}
                      selectedSnapshot={selectedSnapshot}
                      onOpenContinuous={openMonitor}
                      onOpenInvestigation={openStudio}
                      s={s}
                      selected={system}
                      select={setSystem}
                      onProcess={(v) => {
                        setVariant(v);
                        navigate("Process explorer");
                      }}
                      onOpportunity={setDrawer}
                      onInvestigate={() => openStudio()}
                    />
                  )}
                </>
              ) : page === "Process explorer" ? (
                <Processes key={s.tenant} s={s} initialVariant={variant} />
              ) : page === "Opportunities" ? (
                <Opportunities recs={s.report.recommendations} open={setDrawer} />
              ) : page === "Technical blueprint" ? (
                <>
                  {investigation.run?.approval && (
                    <div
                      className="blueprint-switch"
                      aria-label="Blueprint view"
                    >
                      <button
                        aria-pressed={blueprintMode === "dossier"}
                        onClick={() => setBlueprintMode("dossier")}
                      >
                        Approved investigation
                      </button>
                      <button
                        aria-pressed={blueprintMode === "register"}
                        onClick={() => setBlueprintMode("register")}
                      >
                        Opportunity blueprints
                      </button>
                    </div>
                  )}
                  {blueprintMode === "dossier" &&
                  investigation.run?.approval ? (
                    <BlueprintDossier
                      s={investigation.snapshot || s}
                      run={investigation.run}
                    />
                  ) : (
                    <Blueprint s={s} id={bp} pick={setBp} open={setDrawer} />
                  )}
                </>
              ) : page === "Agent activity" ? (
                <Agents s={s} />
              ) : (
                <Sources
                  s={s}
                  busy={!!busy}
                  upload={(f) =>
                    void act(
                      "Importing source",
                      () => api.ingest(s, f),
                      "Source processed",
                    )
                  }
                  sync={() =>
                    act(
                      "Syncing deals",
                      () => api.syncHubSpot(s),
                      "HubSpot sync checkpoint saved",
                    )
                  }
                />
              )}
            </WorkspaceStage>
          )}
          {s && (
            <footer className="page-foot">
              <div>
                <FlaskConical size={13} />
                {agency ? shared ? "Team workspace" : "Agency portfolio" : datasetLabel}
                <i> / </i>
                {agency ? shared ? "Team workspace" : "Local sandbox" : s.report.engine === "Deterministic"
                  ? (api.server ? "Core Intelligence API" : "Core Intelligence Engine")
                  : "OpenAI Agents SDK"}
              </div>
              <span>
                MONOLITH <i>/</i> v9.6
              </span>
            </footer>
          )}
        </div>
      </main>
      <AnimatePresence>
        {page === "Intelligence studio" &&
          tourRun?.result &&
          investigation.snapshot && (
            <GuidedDemo
              s={investigation.snapshot}
              run={tourRun}
              onClose={() => setTourId("")}
            />
          )}
      </AnimatePresence>
      <AnimatePresence>
        {drawer && s && (
          <Detail
            key={drawer.id}
            initialTab={drawer.initialTab}
            r={drawer}
            s={s}
            close={() => setDrawer(null)}
            busy={!!busy}
            approve={(dec) =>
              void act(
                "Saving decision",
                () => api.review(s, drawer.id, dec),
                "Review decision recorded",
              )
            }
            investigate={startInvestigation}
            blueprint={() => {
              setBlueprintMode("register");
              setBp(drawer.id);
              navigate("Technical blueprint");
            }}
          />
        )}
      </AnimatePresence>
      {notice && (
        <div className="toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
      <AnimatePresence>
        {search && (
          <MotionPanel
            kind="search"
            className="overlay search-layer"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setSearch(false);
            }}
          >
            <section
              className="command"
              role="dialog"
              aria-label="Search workspace"
              aria-modal="true"
            >
              <div className="command-input">
                <Search size={20} aria-hidden="true" />
                <input
                  aria-label="Search views and opportunities"
                  placeholder="Search views and opportunities…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button
                  className="icon-btn"
                  aria-label="Close search"
                  onClick={() => setSearch(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="command-results">
                {menu
                  .filter((m) => m.page.toLowerCase().includes(query.toLowerCase()))
                  .map((m) => (
                    <button key={m.page} onClick={() => navigate(m.page)}>
                      <m.icon size={15} />
                      {m.page}
                      <small>View</small>
                    </button>
                  ))}
                {!agency && s?.report.recommendations
                  .filter((r) =>
                    r.title.toLowerCase().includes(query.toLowerCase()),
                  )
                  .map((r) => (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSearch(false);
                        setDrawer(r);
                      }}
                    >
                      <Focus size={15} />
                      {r.title}
                      <small>Opportunity</small>
                    </button>
                  ))}
                {!menu.some((m) =>
                  m.page.toLowerCase().includes(query.toLowerCase()),
                ) &&
                  !s?.report.recommendations.some((r) =>
                    r.title.toLowerCase().includes(query.toLowerCase()),
                  ) && (
                    <p className="empty" role="status">
                      No matching views or opportunities.
                    </p>
                  )}
              </div>
            </section>
          </MotionPanel>
        )}
      </AnimatePresence>
    </div>
  );
}

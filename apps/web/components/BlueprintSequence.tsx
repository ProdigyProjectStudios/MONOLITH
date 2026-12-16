"use client";
import { useState, useMemo } from "react";
import { ArrowRight } from "lucide-react";
import RoutePassage from "./RoutePassage";
import HandoffBackdrop from "./HandoffBackdrop";
import css from "./OperationalWork.module.css";

export default function BlueprintSequence({ nodes }: { nodes: string[] }) {
  const [index, pick] = useState(0);
  const selected = Math.min(index, Math.max(0, nodes.length - 2));
  const from = nodes[selected],
    to = nodes[selected + 1];
  // Component labels can repeat. Stable position keys keep the two stations distinct.
  const systems = useMemo(
    () => [
      {
        name: "from",
        count: 0,
        pressure: false,
        formIndex: selected,
        color: "#96dec5",
      },
      {
        name: "to",
        count: 0,
        pressure: false,
        formIndex: selected + 1,
        color: "#b6a7ec",
      },
    ],
    [selected],
  );
  const route = useMemo(
    () => ({
      id: "contract-" + selected,
      source: "from",
      target: "to",
      count: 0,
      pressure: false,
    }),
    [selected],
  );
  if (nodes.length < 2)
    return (
      <p className={css.single}>{from || "No proposed steps recorded."}</p>
    );
  return (
    <section
      role="group"
      aria-label="Proposed architecture flow"
      className={css.sequence}
    >
      <div className={css.sequenceStage}>
        <HandoffBackdrop warm={false} />
        <header>
          <span>
            Proposed transfer · {selected + 1} / {nodes.length - 1}
          </span>

        </header>
        <RoutePassage systems={systems} route={route} paused={false} />
        <div className={css.transferNames}>
          <strong>{from}</strong>
          <ArrowRight size={16} />
          <strong>{to}</strong>
        </div>
      </div>
      <div className={css.steps}>
        <h3>Implementation path</h3>
        <ol>
          {nodes.map((node, i) => (
            <li key={i}>
              {i < nodes.length - 1 ? (
                <button
                  aria-label={
                    "Inspect transfer from " + node + " to " + nodes[i + 1]
                  }
                  aria-pressed={i === selected}
                  onClick={() => pick(i)}
                >
                  <code>{String(i + 1).padStart(2, "0")}</code>
                  <span>{node}</span>
                  <ArrowRight size={13} />
                </button>
              ) : (
                <span>
                  <code>{String(i + 1).padStart(2, "0")}</code>
                  {node}
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

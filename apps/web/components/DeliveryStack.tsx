import { useId } from "react";
import styles from "./Delivery.module.css";

// Stages run from the foundation up. Keep all labels in the adjacent HTML.
export function DeliveryStack({
  states,
  highlight,
}: {
  states: string[];
  highlight?: number;
}) {
  const id = useId().replace(/:/g, "");
  const paint = (name: string) => "url(#" + id + name + ")";
  return (
    <svg className={styles.stack} viewBox="0 0 360 320" aria-hidden="true">
      <defs>
        <radialGradient id={id + "aura"}>
          <stop stopColor="#52fdd0" stopOpacity=".29" />
          <stop offset="1" stopColor="#2ff4c2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "glass"} x2=".95" y2=".6">
          <stop stopColor="#467f77" />
          <stop offset=".35" stopColor="#1c463f" />
          <stop offset=".78" stopColor="#10312e" />
          <stop offset="1" stopColor="#397569" />
        </linearGradient>
        <linearGradient id={id + "edge"}>
          <stop stopColor="#86fbe0" stopOpacity=".6" />
          <stop offset=".38" stopColor="#59ae99" stopOpacity=".24" />
          <stop offset=".5" stopColor="#b2ffec" />
          <stop offset=".51" stopColor="#55d5b9" stopOpacity=".25" />
          <stop offset="1" stopColor="#cafff1" stopOpacity=".6" />
        </linearGradient>
      </defs>
      <ellipse cx="180" cy="205" rx="178" ry="115" fill={paint("aura")} />
      <g fill="none" stroke="#8ae7cf" strokeWidth=".72" opacity=".48">
        <path d="M47 108V74l30 -15 M283 59l30 15v34 M47 208v28l30 15 M283 251l30 -15v-28" />
        {states.map((state, i) => (
          <path
            key={i}
            opacity={i === highlight ? 1 : 0.72}
            d={`M42 ${228 - (i * 138) / Math.max(1, states.length - 1)}h${i === highlight ? 22 : state === "review" ? 12 : 5}`}
            stroke={state === "review" ? "#ffc683" : "#b6fff2"}
            strokeWidth={highlight === i ? 4 : 2}
          />
        ))}
      </g>
      <g stroke="#8ae7cf" opacity=".16" strokeWidth=".7">
        {Array.from({ length: 11 }, (_, i) => (
          <path
            key={i}
            d={`M${i * 30 - 120} 297l300 -150 M${480 - i * 30} 297l-300 -150`}
          />
        ))}
      </g>
      {states.map((state, i) => {
        const colour =
          highlight === i
            ? "#c0fff4"
            : state === "approved"
              ? "#67f6cc"
              : state === "review"
                ? "#ffbd77"
                : state === "ready"
                  ? "#83cefc"
                  : null;
        return (
          <g
            key={i}
            className={styles.layer}
            style={{
              transform:
                "translate(180px," +
                (228 -
                  i * Math.min(12.5, 138 / Math.max(1, states.length - 1)) +
                  (highlight == null ? 0 : Math.sign(highlight - i) * 19)) +
                "px)",
              opacity: highlight == null || highlight === i ? 1 : 0.43,
            }}
          >
            <g
              className={styles.plate}
              style={{ animationDelay: i * 27 + "ms" }}
            >
              {colour && (
                <path
                  d="M-112 0 L0 -56 112 0 0 56Z"
                  stroke={colour}
                  strokeWidth="14"
                  opacity=".54"
                  style={{ filter: "blur(8px)" }}
                />
              )}
              <path
                d="M-106 0v5L0 58 106 5v-5"
                fill={colour ?? "#0a2724"}
                stroke={colour ?? "#4c8679"}
                strokeWidth=".6"
              />
              <path
                d="M-106 0L0 -53 106 0 0 53Z"
                fill={colour ?? paint("glass")}
                fillOpacity={colour ? ".86" : ".94"}
                stroke={colour ? "#ffffec" : paint("edge")}
              />
              <path d="M-106 0L0 53v5L-106 5Z" fill="#030f10" opacity=".29" />
              <path
                d="M-105 3L0 55.5 105 3"
                stroke={colour ?? paint("edge")}
                strokeWidth=".9"
                fill="none"
                opacity=".8"
              />
              <path
                d="M-6 51L0 54 6 51"
                stroke="#d7fff7"
                strokeWidth="1.2"
                fill="none"
              />
              {i === states.length - 1 && (
                <g
                  transform="scale(1 .5) rotate(45)"
                  fill="none"
                  stroke="#adfce6"
                >
                  {Array.from({ length: 15 }, (_, j) => (
                    <rect
                      key={j}
                      x={-70 + j * 3}
                      y={-70 + j * 3}
                      width={140 - j * 6}
                      height={140 - j * 6}
                      opacity={0.32 - j * 0.015}
                      strokeWidth=".85"
                    />
                  ))}
                  <path
                    d="M-19 14l14 -28h7l-14 28zm11 0L6 -14h7L-1 14zm11 0 9-18 7 18Z"
                    fill="#c1ffee"
                    stroke="none"
                  />
                </g>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

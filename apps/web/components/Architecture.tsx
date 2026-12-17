"use client";
import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import d from "./Architecture.module.css";

type Module = { label: string; title: string; Icon: LucideIcon };
export function Architecture({
  nodes,
  active,
  inspect,
  exception,
}: {
  nodes: Module[];
  active: number;
  inspect: (i: number) => void;
  exception: boolean;
}) {
  const uid = useId().replaceAll(":", "");
  const href = (name: string) => "url(#" + uid + name + ")";
  const tone = exception ? "#ffb367" : "#8affdd";
  // The panel labels and the projected glass plates share one coordinate system.
  const y = (i: number) => 66 + i * 105;
  const surface =
    "M-163 0 Q-166 -4 -157 -8 L-9 -67 Q0 -71 9 -67 L157 -8 Q169 -2 157 4 L9 63 Q0 67 -9 63 L-157 4 Z";
  return (
    <div className={d.scheme} data-exception={exception}>
      <svg viewBox="0 0 760 478" aria-hidden="true" preserveAspectRatio="none">
        <defs>
          <radialGradient id={uid + "halo"}>
            <stop stopColor={tone} stopOpacity=".4" />
            <stop offset="1" stopColor={tone} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={uid + "edge"}>
            <stop stopColor="#0d4640" />
            <stop offset=".04" stopColor="#498d7a" />
            <stop offset=".09" stopColor="#135647" />
            <stop offset=".48" stopColor="#082d2b" />
            <stop offset=".5" stopColor="#1c7264" />
            <stop offset=".52" stopColor="#113932" />
            <stop offset=".9" stopColor="#071e20" />
            <stop offset="1" stopColor="#1c5144" />
          </linearGradient>
          <linearGradient id={uid + "glass"} x1="0" x2=".8" y1="0" y2="1">
            <stop stopColor="#6dffe5" stopOpacity=".28" />
            <stop offset=".48" stopColor="#0c382f" stopOpacity=".9" />
            <stop offset="1" stopColor="#278976" stopOpacity=".75" />
          </linearGradient>
          <pattern
            id={uid + "board"}
            patternUnits="userSpaceOnUse"
            width="32"
            height="13"
          >
            <path
              d="M0 0L32 13M0 13L32 0"
              fill="none"
              stroke="#92ffdf"
              opacity=".24"
              strokeWidth=".6"
            />
            <circle cx="16" cy="6.5" r=".92" fill="#b3ffea" opacity=".7" />
          </pattern>
        </defs>
        <g transform="translate(220 390)" fill="none" stroke="#88efce">
          {[60, 85, 110, 135, 166, 193, 201, 240, 272].map((r, i) => (
            <ellipse
              key={r}
              rx={r}
              ry={r * 0.37}
              opacity={i === 5 ? 0.42 : 0.15}
              strokeDasharray={i % 3 === 0 ? "2 5" : undefined}
            />
          ))}
        </g>
        <ellipse
          cx="220"
          cy={y(active)}
          rx="253"
          ry="155"
          fill={href("halo")}
        />
        {nodes.map(({ label }, i) => {
          const on = active === i;
          const color = on ? tone : "#83d2bd";
          return (
            <g
              transform={"translate(220 " + y(i) + ")"}
              key={label}
              stroke={color}
              fill="none"
            >
              <path
                opacity={on ? 1 : 0.52}
                d="M154 1H198L218 -16H258"
                strokeWidth={on ? 1.8 : 1}
              />
              <circle cx="258" cy="-16" r="3" fill={color} />
              {on && (
                <path
                  className={d.pulse}
                  strokeDasharray="4 32"
                  strokeWidth="3"
                  d="M154 1H198L218 -16H258"
                />
              )}
            </g>
          );
        })}
        {nodes.map((_, j) => {
          const i = nodes.length - j - 1;
          const on = active === i;
          const color = on ? tone : "#80d9bf";
          return (
            <g
              key={i}
              style={{ cursor: "pointer" }}
              onClick={() => inspect(i)}
              transform={"translate(220 " + y(i) + ")"}
            >
              {i !== 3 &&
                [-126, -96, 0, 96, 126].map((x) => (
                  <g
                    key={x}
                    transform={
                      "translate(" + x + " " + (62 - Math.abs(x) * 0.39) + ")"
                    }
                  >
                    <path
                      d="M0 0v100"
                      stroke={color}
                      opacity=".35"
                      strokeDasharray="2 4"
                    />
                    <path
                      d="M0 0v100"
                      stroke={color}
                      opacity={on ? 0.94 : 0.4}
                      strokeWidth={on ? 2 : 1.5}
                      className={d.pulse}
                      strokeDasharray="5 31"
                    />
                  </g>
                ))}
              <g className={d.plate} data-active={on}>
                <path
                  d={surface}
                  transform="translate(0 26)"
                  fill="#051411"
                  stroke={color}
                  strokeOpacity=".6"
                />
                <path
                  d="M-163 -1 L-163 18 Q-163 25 -157 27 L-8 88 Q0 91 8 88 L157 27 Q163 25 163 18 V-1 L0 60Z"
                  fill={href("edge")}
                  stroke={color}
                  strokeWidth=".7"
                />
                {[4, 9, 15, 20].map((n) => (
                  <path
                    key={n}
                    d={`M-162 ${n} L0 ${66 + n}L162 ${n}`}
                    stroke={n === 9 ? color : "#060f10"}
                    strokeWidth={n === 9 && on ? 3 : 1.2}
                    opacity={on ? 1 : 0.68}
                    fill="none"
                  />
                ))}
                <path
                  d={surface}
                  fill={href("glass")}
                  stroke={color}
                  strokeWidth={on ? 2.2 : 1.1}
                />
                <path d={surface} fill={href("board")} />
                {on && <path d={surface} fill={tone} opacity=".22" />}
                <g fill="none" stroke={color}>
                  <path
                    d={surface}
                    transform="scale(.88)"
                    strokeDasharray="3 4"
                  />
                  {[-1, 1].map((side) => (
                    <g key={side} transform={"scale(" + side + " 1)"}>
                      {[-1, 0, 1].map((k) => (
                        <path
                          key={k}
                          d={`M14 ${5 + k * 5}l42 17 24 -10h24l24 -10`}
                          strokeWidth=".9"
                        />
                      ))}
                      <circle cx="128" cy="2" r="3" fill={color} />
                      {Array.from({ length: 11 }, (_, k) => (
                        <path
                          key={k}
                          d={`M${18 + k * 5} ${71 - k * 2}v5`}
                          opacity={k % 3 === 0 ? 1 : 0.42}
                          strokeWidth="2"
                        />
                      ))}
                    </g>
                  ))}
                </g>
                <ellipse rx="96" ry="43" fill={href("halo")} />
                <path
                  d={surface}
                  transform="scale(.31)"
                  stroke={color}
                  strokeWidth="4"
                  fill="#061a19"
                />
                <path
                  d={surface}
                  transform="translate(0 -5) scale(.235)"
                  fill={on ? "#fff7dd" : "#73e8cd"}
                  stroke={color}
                  strokeWidth="4"
                />
                <path d="M-22 -5L0 -14L22 -5L0 4Z" fill={color} />
              </g>
            </g>
          );
        })}
      </svg>
      {nodes.map(({ Icon, label, title }, i) => (
        <button
          key={label}
          aria-pressed={i === active}
          onClick={() => inspect(i)}
          style={{ top: ((y(i) - 16) / 478) * 100 + "%" }}
        >
          <Icon size={20} aria-hidden="true" />
          <span>
            <small>
              0{i + 1} · {label}
            </small>
            {title}
          </span>
        </button>
      ))}
    </div>
  );
}

"use client";
import { useId, useState } from "react";
import { ChartSpline } from "lucide-react";
import { type Inputs, fmt, money, sensitivity } from "../lib/solutions";
import c from "./Discovery.module.css";
import f from "./Investment.module.css";

export function CashProjection({
  a,
  title,
}: {
  a: Inputs;
  title: React.ReactNode;
}) {
  const [month, seek] = useState(60);
  const id = useId().replaceAll(":", "");
  const scenarios = [-20, 0, 20].map((delta, i) => {
    const result = sensitivity(a, delta);
    return {
      ...result,
      amount: (result.net * month) / 12 - a.build,
      adoption: Math.max(0, Math.min(100, a.adoption + delta)),
      color: ["#ffb476", "#9cffdb", "#84c8ff"][i],
    };
  });
  const current = scenarios[1];
  const costs = a.build + 5 * current.annual;
  const low = Math.min(0, ...scenarios.flatMap((x) => x.years)),
    high = Math.max(1, ...scenarios.flatMap((x) => x.years));
  const x = (m: number) => (m / 60) * 800;
  const y = (n: number) => 24 + (210 * (high - n)) / (high - low);
  const [down, base, up] = scenarios.map((x) => y(x.years[5]));
  const start = y(-a.build);
  const px = x(month),
    py = y(current.amount);
  const payback = current.payback;
  const positive = current.amount >= 0;
  const zero = y(0);
  return (
    <section className={f.chart}>
      <div className={c.row}>
        <span className={c.kicker}>
          <ChartSpline size={16} /> Simulation {title}
        </span>
        <div className={c.segment} role="group" aria-label="Forecast horizon">
          {[12, 36, 60].map((m) => (
            <button key={m} aria-pressed={month === m} onClick={() => seek(m)}>
              {m / 12}Y
            </button>
          ))}
        </div>
      </div>
      <div className={f.amount}>
        <div>
          <h2>Cumulative net cash</h2>
          <strong data-loss={!positive}>{money(current.amount)}</strong>
        </div>
        <div>
          <small>Month {month} / 60</small>
          <span>Build {money(a.build)}</span>
        </div>
      </div>
      <div className={f.plot}>
        <svg
          viewBox="0 0 800 260"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id + "flow"} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#92ffe2" stopOpacity=".4" />
              <stop offset="1" stopColor="#6be1d8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={id + "mix"} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#54aeff" stopOpacity=".34" />
              <stop offset=".52" stopColor="#57c3aa" stopOpacity=".07" />
              <stop offset="1" stopColor="#ef9661" stopOpacity=".21" />
            </linearGradient>
            <linearGradient
              id={id + "line"}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={zero - 1}
              y2={zero + 1}
            >
              <stop stopColor="#abffde" />
              <stop offset="1" stopColor="#ffba7d" />
            </linearGradient>
          </defs>
          {Array.from({ length: 61 }, (_, m) => (
            <line
              key={m}
              x1={x(m)}
              x2={x(m)}
              y1="4"
              y2="252"
              stroke={m % 12 === 0 ? "#588c7966" : "#7bc6ad13"}
              strokeDasharray={m % 12 === 0 ? "3 6" : "1 7"}
            />
          ))}
          <path
            d={"M0 " + zero + "H800"}
            stroke="#bfead38c"
            strokeDasharray="6 6"
          />
          <path
            d={`M0 ${start}L800 ${up}V${down}Z`}
            fill={"url(#" + id + "mix)"}
          />
          <path
            d={`M0 ${start}L${px} ${py}V256H0Z`}
            fill={"url(#" + id + "flow)"}
            opacity={positive ? 0.85 : 0.22}
          />
          {[down, up].map((end, i) => (
            <path
              key={i}
              d={`M0 ${start}L800 ${end}`}
              stroke={scenarios[i * 2].color}
              strokeDasharray="5 6"
              strokeWidth="1.7"
              fill="none"
            />
          ))}
          <path
            d={`M0 ${start}L800 ${base}`}
            stroke={"url(#" + id + "line)"}
            strokeWidth="4"
            className={f.beam}
          />
          <path d={`M${px} 0V255`} stroke="#e1fff7" opacity=".7" />
        </svg>
        <span className={f.zero} style={{ top: (100 * zero) / 260 + "%" }}>
          £0
        </span>
        {payback !== null && payback > 0 && payback <= 60 && (
          <span
            className={f.cross}
            style={{
              top: (100 * zero) / 260 + "%",
              left: (100 * payback) / 60 + "%",
            }}
            data-end={payback > 48}
          >
            Payback
          </span>
        )}
        <i
          style={{
            left: (100 * month) / 60 + "%",
            top: (100 * py) / 260 + "%",
            color: positive ? "#adffda" : "#ffba88",
          }}
        />
        <input
          type="range"
          min="0"
          max="60"
          step="1"
          value={month}
          onChange={(ev) => seek(+ev.target.value)}
          aria-label="Inspect cash by month"
          aria-valuetext={"Month " + month + ", " + money(current.amount)}
        />
      </div>
      <div className={f.axis}>
        {current.years.map((n, i) => (
          <button
            key={i}
            aria-pressed={month === i * 12}
            aria-label={"Year " + i + ", " + money(n)}
            onClick={() => seek(i * 12)}
          >
            {i ? "Y" + i : "Y0"}
          </button>
        ))}
      </div>
      <div className={f.key}>
        {scenarios.map((v, i) => (
          <div key={i} style={{ color: v.color }}>
            <small>{fmt(v.adoption, 1)}% adoption</small>
            <b>{money(v.amount)}</b>
          </div>
        ))}
      </div>
      <div className={f.outlook}>
        <span>
          Three-year net<b>{money(current.years[3])}</b>
        </span>
        <span>
          Five-year ROI
          <b>
            {costs
              ? fmt((100 * current.years[5]) / costs, 1) + "%"
              : "No costs"}
          </b>
        </span>
        <span>
          Payback<b>{payback === null ? "None" : fmt(payback, 1) + " mo"}</b>
        </span>
      </div>
    </section>
  );
}

import css from "./Executive.module.css";

/**
 * Evidence basis for a figure. Measured and reconciled values come from
 * recorded events or operator-confirmed actuals. Forecast and simulated values
 * are projections and are always drawn in the dashed "projection" register.
 */
export type BasisKind = "measured" | "reconciled" | "forecast" | "simulated";

const labels: Record<BasisKind, string> = {
  measured: "Measured",
  reconciled: "Reconciled",
  forecast: "Forecast",
  simulated: "Simulated",
};

export function Basis({
  kind,
  children,
}: {
  kind: BasisKind;
  children?: React.ReactNode;
}) {
  return (
    <span className={css.basis} data-basis={kind}>
      <i aria-hidden="true" />
      {children ?? labels[kind]}
    </span>
  );
}

export function BasisLegend() {
  return (
    <div className={css.basisLegend} aria-label="How figures are sourced">
      <Basis kind="measured">Measured from records</Basis>
      <Basis kind="forecast">Forecast or simulated</Basis>
    </div>
  );
}

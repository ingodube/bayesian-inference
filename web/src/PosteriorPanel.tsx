import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chart } from "./Chart";
import { createCurveEvaluator } from "./engine";
import { array, posteriorFigure } from "./figures.mjs";
import { formatNumber as fmt, formatInterval } from "./format.mjs";
import type { Panel, Summary, CurveResult } from "./types";
import type { View } from "./touch-navigation";
import type { CSSProperties } from "react";

function modeText(s: Summary) {
  if (s.mode.status === "all_values") return "All values in [0, 1]";
  return array(s.mode.values).map((v: number) => fmt(v)).join(" and ") + (s.mode.status.includes("boundary") ? " (boundary)" : "");
}
function distributionText(d: Record<string, unknown>) {
  const n = (k: string) => fmt(d[k] as number);
  switch (d.type) {
    case "beta": return `Beta(α = ${n("a")}, β = ${n("b")})`;
    case "gamma": return `Gamma(shape α = ${n("a")}, rate β = ${n("b")})`;
    case "ig": return `Inverse-Gamma(shape α = ${n("a")}, scale β = ${n("b")})`;
    case "sqrtig": return `Square root of Inverse-Gamma(α = ${n("a")}, β = ${n("b")})`;
    case "normal": return `Normal(location = ${n("m")}, variance = ${n("v")})`;
    case "student": return `Student-t(df = ${n("df")}, location = ${n("m")}, squared scale = ${n("v")})`;
    default: return "";
  }
}
export function PosteriorPanel({ panel, defs, bindings, viewKey }: { panel: Panel; defs: any; bindings: any; viewKey: string }) {
  const [expanded, setExpanded] = useState(true);
  const [viewRevision, setViewRevision] = useState(0);
  const [drawing, setDrawing] = useState<{ key: string; data: CurveResult } | null>(null);
  const [plotError, setPlotError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [visible, setVisible] = useState(panel.expanded);
  const evaluator = useMemo(() => createCurveEvaluator(), []);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const serial = useRef(0);
  const requested = useRef(JSON.stringify(panel.expanded));
  const key = `${viewKey}:${expanded ? "overview" : "focus"}:${viewRevision}`;
  useEffect(() => () => { serial.current++; clearTimeout(timer.current); evaluator.cancel(); }, [evaluator]);
  const onView = useCallback((view: View) => {
    const signature = JSON.stringify(view.x);
    setVisible(view.x);
    if (requested.current === signature) return;
    requested.current = signature;
    const ticket = ++serial.current;
    clearTimeout(timer.current);
    setUpdating(true); setPlotError("");
    timer.current = setTimeout(() => {
      evaluator({ posterior: panel.posterior, prior: panel.prior, interval: panel.summary.interval, range: view.x })
        .then((data: CurveResult) => {
          if (ticket !== serial.current) return;
          if (data.status === "error") throw Error(data.message);
          setDrawing({ key, data });
        }).catch((error: Error) => {
          if (ticket === serial.current) { setPlotError(error.message); requested.current = ""; }
        }).finally(() => { if (ticket === serial.current) setUpdating(false); });
    }, 180);
  }, [panel, evaluator, key]);
  function changeView(next: boolean) {
    serial.current++; clearTimeout(timer.current); requested.current = "";
    setDrawing(null); setExpanded(next); setPlotError(""); setUpdating(false);
    setViewRevision(value => value + 1);
  }
  const curves = drawing?.key === key ? drawing.data : panel;
  const figure = useMemo(() => posteriorFigure(defs, bindings, panel, expanded, curves, selected), [defs, bindings, panel, expanded, curves, selected]);
  const ci = panel.summary.interval;
  const [lower, upper] = formatInterval(ci.lower, ci.upper);
  const cards = [
    { kind: "truth", available: Number.isFinite(panel.truth), label: "True generating value", value: fmt(panel.truth), help: "Used to simulate the observations." },
    { kind: "mean", available: panel.summary.mean.value !== null && Number.isFinite(panel.summary.mean.value), label: "Posterior mean", value: fmt(panel.summary.mean.value), help: panel.summary.mean.reason || "The posterior average." },
    { kind: "median", available: panel.summary.median.value !== null && Number.isFinite(panel.summary.median.value), label: "Posterior median", value: fmt(panel.summary.median.value), help: "Half the posterior probability lies on each side." },
    { kind: "mode", available: array(panel.summary.mode.values).some(Number.isFinite), label: "Posterior mode", value: modeText(panel.summary), help: "Where posterior density is greatest." },
  ];
  const notes = [...new Set([curves.curve.note, curves.prior_curve?.note].filter(Boolean))];
  return <article className="posterior-panel">
    <div className="plot-heading"><h3>{panel.target}</h3></div>
    <p className="small-note estimate-hint">Select a card to highlight its line. Select it again to show all lines equally.</p>
    <div className="estimate-cards">{cards.map(card => <button type="button" className="estimate-card" key={card.kind}
      style={{ "--estimate-color": defs.markers[card.kind].line.color } as CSSProperties}
      disabled={!card.available} aria-pressed={selected === card.kind}
      onClick={() => setSelected(value => value === card.kind ? null : card.kind)}>
      <svg width="42" height="10" aria-hidden="true"><line x1="0" x2="42" y1="5" y2="5" stroke="currentColor" strokeWidth="2.5" strokeDasharray={defs.markers[card.kind].line.dash} /></svg>
      <span>{card.label}</span><strong>{card.value}</strong><small>{card.help}</small>
    </button>)}</div>
    <div className="interval-card">
      <div><span>{Math.round(ci.level * 100)}% credible interval</span><small>Equal-tailed · posterior probability</small></div>
      <div><span>Lower limit</span><strong>{lower}</strong></div>
      <div><span>Upper limit</span><strong>{upper}</strong></div>
      <div><span>Width</span><strong>{fmt(ci.width)}</strong></div>
    </div>
    <div className="view-switch" role="group" aria-label={`View of ${panel.target}`}>
      <button aria-pressed={expanded} onClick={() => changeView(true)}>Overview</button>
      <button aria-pressed={!expanded} onClick={() => changeView(false)}>Focus on posterior</button>
    </div>
    <Chart figure={figure} viewKey={key} onViewChange={onView} />
    <p className="small-note density-note">Densities are rescaled to compare shapes: each finite peak is shown at 1. Displayed heights and shaded areas are not probabilities. The credible interval above is calculated from the original posterior.</p>
    <div className="plot-status" role="status">{updating ? "Updating curves for this view…" : ""}</div>
    {plotError && <p className="error" role="alert">{plotError} <button onClick={() => onView({ x: visible as [number, number], y: [0, 1.05] })}>Retry curves</button></p>}
    {(panel.truth < visible[0] || panel.truth > visible[1]) && <p className="notice">The true generating value is outside this view. Choose Overview to include it.</p>}
    {notes.map(note => <p className="notice" key={note}>{note}</p>)}
    {panel.plot_note && <p className="notice">{panel.plot_note}</p>}
    {!panel.prior && <p className="notice">This reference prior is improper. No normalized prior curve or prior moments are available.</p>}
    <details><summary>Prior summaries and distribution details</summary>
      {panel.prior_summary && <div className="prior-summary">
        <p><strong>Prior mean:</strong> {fmt(panel.prior_summary.mean.value)}. {panel.prior_summary.mean.reason}</p>
        <p><strong>Prior variance:</strong> {fmt(panel.prior_summary.variance.value)}. {panel.prior_summary.variance.reason}</p>
        <p><strong>Prior median:</strong> {fmt(panel.prior_summary.median.value)}. {panel.prior_summary.median.reason}</p>
        <p><strong>Prior mode:</strong> {modeText(panel.prior_summary)}</p>
        <p><strong>Prior interval:</strong> {panel.prior_summary.interval.lower === null || panel.prior_summary.interval.upper === null ? "Beyond numerical range" : formatInterval(panel.prior_summary.interval.lower, panel.prior_summary.interval.upper).join(" – ")}</p>
        {panel.prior_concentration !== null && <p><strong>Prior concentration α + β:</strong> {fmt(panel.prior_concentration)}</p>}
      </div>}
      <p><strong>Posterior:</strong> {distributionText(panel.posterior)}</p>
      {panel.prior && <p><strong>Prior:</strong> {distributionText(panel.prior)}</p>}
      <p><strong>Posterior variance:</strong> {fmt(panel.summary.variance.value)}. {panel.summary.variance.reason}</p>
      <p>{panel.boundary_note} A Student-t scale is not its standard deviation. Overview uses finite tail quantiles on unbounded supports; these are viewing limits, not distribution boundaries.</p>
    </details>
  </article>;
}

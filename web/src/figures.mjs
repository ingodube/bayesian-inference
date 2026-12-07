// Presentation-only binding of R output into Python-authored Plotly definitions.
export const array = (value) =>
  value == null ? [] : Array.isArray(value) ? value : [value];
const read = (object, path) => path.split(".").reduce((v, k) => v?.[k], object);
export function bindFigure(template, bindings, source) {
  const f = structuredClone(template);
  for (const [path, key] of Object.entries(bindings)) {
    const parts = path.split(".");
    const leaf = parts.pop();
    let target = f;
    for (const part of parts) target = target[part];
    target[leaf] = array(read(source, key));
  }
  return f;
}
/** @param {string | null} selected */
export function posteriorFigure(definitions, bindings, panel, expanded, curves = panel, selected = null) {
  const f = bindFigure(definitions.posterior, bindings.posterior, curves);
  f.layout.xaxis.title = { ...f.layout.xaxis.title, text: panel.target };
  f.layout.xaxis.range = curves === panel ? (expanded ? panel.expanded : panel.focus) : curves.range;
  if (panel.support?.lower != null) f.layout.xaxis.minallowed = panel.support.lower;
  if (panel.support?.upper != null) f.layout.xaxis.maxallowed = panel.support.upper;
  f.layout.meta = { ...f.layout.meta, support: panel.support, fixedY: [0, 1.05] };
  f.data[0].name = `${Math.round(panel.summary.interval.level * 100)}% credible interval`;
  f.layout.yaxis.range = [0, 1.05];
  const mode = array(panel.summary.mode.values);
  const marks = [
    ["truth", panel.truth, "True generating value"],
    ["mean", panel.summary.mean.value, "Mean"],
    ["median", panel.summary.median.value, "Median"],
    ...mode.map((v) => ["mode", v, "Mode"]),
  ];
  // Keep coincident estimates at their exact values; draw the selected kind last.
  const ordered = [...marks.filter(([kind]) => kind !== selected), ...marks.filter(([kind]) => kind === selected)];
  for (const [kind, value, label] of ordered) {
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const trace = structuredClone(definitions.markers[kind]);
    trace.x = [value, value];
    trace.y = [0, 1];
    trace.name = `${label}: ${Number(value.toPrecision(5))}`;
    trace.legendgroup = kind;
    trace.legendrank = ["truth", "mean", "median", "mode"].indexOf(kind) + 10;
    trace.opacity = selected && selected !== kind ? 0.2 : 1;
    if (selected === kind) trace.line.width = 3.5;
    f.data.push(trace);
  }
  return f;
}

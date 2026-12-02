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
export function posteriorFigure(definitions, bindings, panel, expanded, curves = panel) {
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
  const groups = [];
  for (const [kind, value, label] of marks) {
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const group = groups.find(
      (g) => (g.kind === "truth") === (kind === "truth") &&
        Math.abs(g.value - value) <= 1e-9 * Math.max(1, Math.abs(value)),
    );
    if (group) group.labels.push(label);
    else groups.push({ kind, value, labels: [label] });
  }
  for (const g of groups) {
    const trace = structuredClone(definitions.markers[g.kind]);
    trace.x = [g.value, g.value];
    trace.y = [0, 1];
    trace.name = `${g.labels.join(" / ")}: ${Number(g.value.toPrecision(5))}`;
    f.data.push(trace);
  }
  if (definitions.interval_boundary) for (const [name, value] of [["Lower credible limit", panel.summary.interval.lower], ["Upper credible limit", panel.summary.interval.upper]]) {
    if (!Number.isFinite(value)) continue;
    const trace = structuredClone(definitions.interval_boundary);
    trace.x = [value, value]; trace.y = [0, 1]; trace.name = `${name}: ${value.toPrecision(9)}`;
    f.data.push(trace);
  }
  return f;
}

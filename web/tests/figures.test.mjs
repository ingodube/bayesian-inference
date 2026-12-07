import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { bindFigure, posteriorFigure } from "../src/figures.mjs";
const defs = JSON.parse(
  await readFile(new URL("../public/figures.json", import.meta.url)),
);
const bindings = JSON.parse(
  await readFile(new URL("../public/bindings.json", import.meta.url)),
);
test("Python definitions bind R arrays without changing the source design", () => {
  const before = JSON.stringify(defs);
  const f = bindFigure(defs.observed, bindings.observed, {
    x: [1, 2],
    y: [0.4, 0.6],
    width: [0.8, 0.8],
    theory_x: [1, 2],
    theory_y: [0.5, 0.5],
  });
  assert.deepEqual(f.data[0].y, [0.4, 0.6]);
  assert.equal(f.data.length, 1, "Generating parameters cannot add a theoretical trace to the observed chart");
  assert.equal(JSON.stringify(defs), before);
});
test("undefined prior omitted, coincident summaries retain exact values, range controllable", () => {
  const panel = {
    target: "mu",
    truth: 2,
    summary: {
      interval: { level: 0.95, lower: 0.5, upper: 1.5 },
      mean: { value: 1 },
      median: { value: 1 },
      mode: { values: 1 },
    },
    focus: [0, 2],
    expanded: [-5, 5],
    shade: { x: [0, 2], y: [0, 0], relative_y: [0, 0] },
    curve: { x: [0, 1, 2], y: [0, 1, 0], relative_y: [0, 1, 0] },
    prior_curve: null,
  };
  const f = posteriorFigure(defs, bindings, panel, true);
  assert.deepEqual(f.data[1].x, []);
  assert.deepEqual(f.layout.xaxis.range, [-5, 5]);
  assert.equal(f.data.length, 7, "Three curves/shade plus four point markers, with no interval boundary lines");
  assert.deepEqual(f.data.slice(4).map(t => t.x), [[1, 1], [1, 1], [1, 1]]);
  panel.truth = 1;
  const coincident = posteriorFigure(defs, bindings, panel, true);
  assert.equal(coincident.data.length, 7);
  assert.match(coincident.data[3].name, /True generating value/);
  assert.match(coincident.data[4].name, /Mean/);
  const highlighted = posteriorFigure(defs, bindings, panel, true, panel, "median");
  assert.match(highlighted.data.at(-1).name, /Median/);
  assert.equal(highlighted.data.at(-1).opacity, 1);
  assert.equal(highlighted.data.at(-1).line.width, 3.5);
  assert.deepEqual(highlighted.data.at(-1).x, [1, 1]);
  assert.ok(highlighted.data.slice(3, -1).every(t => t.opacity === 0.2));
  assert.deepEqual(highlighted.layout.xaxis.range, [-5, 5]);
  assert.equal(panel.summary.mean.value, 1);
});

test("multiple modes are highlighted together and undefined estimators add no marker", () => {
  const panel = { target: "p", truth: 0.5, expanded: [0, 1], focus: [0, 1],
    summary: { interval: { level: 0.95, lower: 0, upper: 1 }, mean: { value: null }, median: { value: 0.5 }, mode: { values: [0, 1] } },
    shade: { x: [0, 1], relative_y: [0, 0] }, curve: { x: [0, 1], relative_y: [1, 1] }, prior_curve: null };
  const f = posteriorFigure(defs, bindings, panel, true, panel, "mode");
  assert.equal(f.data.filter(t => t.legendgroup === "mean").length, 0);
  assert.deepEqual(f.data.slice(-2).map(t => t.x), [[0, 0], [1, 1]]);
  assert.ok(f.data.slice(-2).every(t => t.opacity === 1 && t.line.width === 3.5));
  assert.ok(f.data.every(t => !/credible limit/.test(t.name)));
});

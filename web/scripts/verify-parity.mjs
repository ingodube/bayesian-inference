import { createRequire } from "node:module";
import { Worker as NodeWorker } from "node:worker_threads";
import { fileURLToPath } from "node:url";
const { WebR } = createRequire(import.meta.url)("webr");
import { readFile, writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { curveInput } from "../src/r-input.mjs";
// webR 0.6.1 uses an absolute Windows path for dynamic import in its Node worker.
// Use file URLs for this test adapter; the shipped browser runtime is unchanged.
if (process.platform === "win32") {
  const original = await readFile(
    new URL("../node_modules/webr/dist/webr-worker.js", import.meta.url),
    "utf8",
  );
  const patched = original.replace(
    'await import((await import("path")).default.resolve(e))',
    'await import((await import("url")).pathToFileURL((await import("path")).default.resolve(e)).href)',
  );
  if (patched === original)
    throw Error(
      "Review the Windows webR test adapter for this runtime version.",
    );
  const worker = new URL("../../artifacts/webr-worker.cjs", import.meta.url);
  await writeFile(worker, patched);
  globalThis.Worker = class extends NodeWorker {
    constructor(file, options) {
      super(fileURLToPath(worker), options);
    }
  };
}
const r = new WebR({ interactive: false });
await r.init();
await r.evalRVoid(await readFile("../research-pipeline/engine.R", "utf8"));
const fixtures = JSON.parse(
  await readFile(process.argv[2] ?? "../artifacts/parity-fixtures.json", "utf8"),
);
let comparisons = 0;
// Quantile grids may contain numerically coincident vertices on one runtime only.
// Collapse only adjacent (x,y) duplicates, not distinct density or interval values.
function vertices(curve) {
  const out = [];
  const same = (a,b) => Math.abs(a-b) <= 1e-12 * Math.max(Math.abs(a),Math.abs(b),Number.MIN_VALUE);
  for (let i=0;i<curve.x.length;i++) {
    const pair=[curve.x[i],curve.y[i],curve.relative_y[i]], last=out.at(-1);
    if (!last || !pair.every((v,j)=>same(v,last[j]))) out.push(pair);
  }
  return out;
}
function compare(a, b, path = "result") {
  if (path.endsWith("r_version")) return;
  if (a && b && /\.(curve|prior_curve|shade)$/.test(path)) {
    compare(vertices(a),vertices(b),`${path}.vertices`);
    if (a.normalization) compare(a.normalization,b.normalization,`${path}.normalization`);
    if (a.note != null) compare(a.note,b.note,`${path}.note`);
    return;
  }
  if (Array.isArray(a) && (!Array.isArray(b) || a.length !== b.length))
    throw Error(`${path}: array length ${a.length} != ${b?.length}`);
  if (typeof a === "number") {
    if (!Number.isFinite(b) || Math.abs(a - b) > 1e-8 + 1e-6 * Math.abs(a))
      throw Error(`${path}: ${a} != ${b}`);
    comparisons++;
  } else if (a && typeof a === "object") {
    for (const key of Object.keys(a))
      compare(a[key], b?.[key], `${path}.${key}`);
  } else if (a !== b) throw Error(`${path}: ${a} != ${b}`);
}
const timings = [];
try {
  for (const fixture of fixtures) {
    const started = performance.now();
    const shelter = await new r.Shelter();
    try {
      const input = await new shelter.RList(fixture.operation === "plot" ? curveInput(fixture.request) : fixture.request);
      await r.objs.globalEnv.bind("lab_request", input);
      const out = JSON.parse(
        await (await shelter.evalR(fixture.operation === "plot" ? "plot_json(lab_request)" : "run_json(lab_request)")).toString(),
      );
      try {
        compare(fixture.result, out);
      } catch (error) {
        await writeFile('../artifacts/parity-failure.json', JSON.stringify({request: fixture.request, expected: fixture.result, actual: out}));
        throw new Error(`${JSON.stringify(fixture.request)}: ${error.message}`);
      }
      timings.push({
        model: fixture.request.model ?? "viewport",
        mode: fixture.request.mode,
        prior: fixture.request.prior?.family,
        milliseconds: Math.round(performance.now() - started),
      });
    } finally {
      await shelter.purge();
    }
  }
  await writeFile(
    process.argv[2] ? "../artifacts/stress-parity-report.json" : "../artifacts/parity-report.json",
    JSON.stringify(
      { cases: fixtures.length, numeric_comparisons: comparisons, timings },
      null,
      2,
    ),
  );
  console.log(
    `${fixtures.length} R/webR cases passed; ${comparisons} numeric comparisons (atol 1e-8, rtol 1e-6).`,
  );
} finally {
  await r.close();
}

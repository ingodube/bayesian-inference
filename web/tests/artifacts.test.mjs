import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { loadArtifact, loadDefinitions } from "../src/artifacts.mjs";

function manifestFor(files) {
  return { schema_version: 2, commit: "new-build", files: Object.fromEntries(Object.entries(files).map(([name, text]) =>
    [name, { bytes: Buffer.byteLength(text), sha256: createHash("sha256").update(text).digest("hex") }])) };
}

test("chart files and the R kernel use content-specific URLs from the bundled manifest", async () => {
  const files = { "figures.json": '{"observed_discrete":{"data":[]}}', "bindings.json": '{"observed":{}}', "engine.R": 'value <- "σ²"\n' };
  const manifest = manifestFor(files), calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, options });
    const name = new URL(url, "https://example.test").pathname.split("/").at(-1);
    return new Response(files[name]);
  };
  const [figures, bindings, embedded] = await loadDefinitions("/bayesian-inference/", manifest, fetcher);
  assert.deepEqual(figures.observed_discrete.data, []);
  assert.deepEqual(bindings.observed, {});
  assert.strictEqual(embedded, manifest);
  assert.equal(await loadArtifact("/bayesian-inference/", manifest, "engine.R", fetcher), files["engine.R"]);
  for (const [index, name] of Object.keys(files).entries()) {
    assert.equal(calls[index].url, `/bayesian-inference/${name}?v=${manifest.files[name].sha256}`);
    assert.equal(calls[index].options.cache, "no-cache");
  }
});

test("a stale cached artifact is rejected even when HTTP succeeds and byte lengths match", async () => {
  const manifest = manifestFor({ "figures.json": '{"version":2}' });
  await assert.rejects(loadArtifact("/", manifest, "figures.json", async () => new Response('{"version":1}')), /do not match this version/);
  await assert.rejects(loadArtifact("/", manifest, "figures.json", async () => new Response('{}')), /do not match this version/);
});

test("failed downloads never become valid chart definitions or executable R", async () => {
  const manifest = manifestFor({ "engine.R": "valid R source" });
  await assert.rejects(loadArtifact("/", manifest, "engine.R", async () => new Response("Not found", { status: 404 })), /Could not load engine.R/);
  await assert.rejects(loadArtifact("/", manifest, "unknown"), /Missing build metadata/);
});

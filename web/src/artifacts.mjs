// Keep the browser bundle, Python chart definitions and R kernel on one build.
export async function loadArtifact(base, manifest, name, fetcher = fetch) {
  const expected = manifest.files[name];
  if (!expected) throw Error(`Missing build metadata for ${name}.`);
  const response = await fetcher(`${base}${name}?v=${expected.sha256}`, { cache: "no-cache" });
  if (!response.ok) throw Error(`Could not load ${name}. Reload the page and try again.`);
  const bytes = await response.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const actual = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
  if (bytes.byteLength !== expected.bytes || actual !== expected.sha256)
    throw Error("The dashboard files do not match this version. Reload the page and try again.");
  return new TextDecoder().decode(bytes);
}

export async function loadDefinitions(base, manifest, fetcher = fetch) {
  const [figures, bindings] = await Promise.all(["figures.json", "bindings.json"].map(async name =>
    JSON.parse(await loadArtifact(base, manifest, name, fetcher))));
  return [figures, bindings, manifest];
}

import { useEffect, useRef, useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { Chart } from "./Chart";
import { catalog, priorFamily } from "./catalog";
import { compute, restartEngine } from "./engine";
import { bindFigure } from "./figures.mjs";
import { formatNumber as fmt } from "./format.mjs";
import { parseFields, parseNumber, priorFields } from "./inputs.mjs";
import { NumberField } from "./NumberField";
import { Learning } from "./Learning";
import { Methodology } from "./Methodology";
import { PosteriorPanel } from "./PosteriorPanel";
import { loadDefinitions } from "./artifacts.mjs";
import { buildManifest } from "./build-manifest";
import type { Model, Request, Result, Field } from "./types";
import "./style.css";

const base = import.meta.env.BASE_URL;
const sizes = [10, 20, 30, 100, 200, 500, 1000, 2500, 5000, 10000];
const seedField: Field = { key: "seed", label: "Random seed", integer: true, min: 0, max: 2147483646, help: "An integer seed reproduces the same simulated sequence." };
let assets: Promise<any>;
function definitions() {
  return assets ??= loadDefinitions(base, buildManifest);
}
function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Author() {
  return <section className="author-card" aria-label="About the author">
    <img src={base + "images/ingo-dube-souza.png"} width="144" height="144" loading="lazy" alt="Portrait of Ingo Dube Souza" />
    <div className="author-copy"><p className="step-label">CREATED BY</p><h2>Ingo Dube Souza</h2>
      <div className="author-credentials"><p>M.Sc. candidate in Statistics and Data Science<br className="credential-break" /> at the <strong>Federal University of Bahia</strong></p>
        <p>Data Scientist at <strong>SENAI CIMATEC</strong></p></div>
      <blockquote>A strong prior is like a stubborn friend: it takes a lot of data to change its mind.</blockquote>
      <div className="author-links"><a href="https://github.com/ingodube" target="_blank" rel="noreferrer">Explore my GitHub ↗</a>
        <a href="https://www.linkedin.com/in/ingo-dube-ab5b68234/" target="_blank" rel="noreferrer">Connect on LinkedIn ↗</a></div>
    </div><span className="author-symbol" aria-hidden="true">∝</span>
  </section>;
}
function App() {
  const [model, setModel] = useState<Model | "">("");
  const [genDraft, setGenDraft] = useState<Record<string, string>>({});
  const [mode, setMode] = useState("");
  const [n, setN] = useState(100);
  const [seedDraft, setSeedDraft] = useState("2026");
  const [generated, setGenerated] = useState(false);
  const [family, setFamily] = useState("");
  const [priorDraft, setPriorDraft] = useState<Record<string, string>>({});
  const [level, setLevel] = useState(.95);
  const [scale, setScale] = useState("variance");
  const [result, setResult] = useState<Result | null>(null);
  const [completedKey, setCompletedKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [presentation, setPresentation] = useState<any>(null);
  const [assetError, setAssetError] = useState("");
  const [method, setMethod] = useState(false);
  const ticket = useRef(0);
  useEffect(() => { definitions().then(setPresentation).catch(e => setAssetError(e.message)); }, []);
  const familyLabel = model ? priorFamily(model, mode) : "";
  const hyperFields: Field[] = priorFields(familyLabel);
  const hyper = parseFields(hyperFields, priorDraft);
  const priorReady = family === "reference" || (family === "conjugate" && hyper !== null);
  const gen = model ? parseFields(catalog[model].fields, genDraft) : null;
  const seed = parseNumber(seedDraft, seedField).value;
  const desired: Request | null = model && mode && generated && gen && seed !== null ? {
    model, gen, mode, n, seed, level, scale,
    prior: priorReady ? { family, ...(family === "conjugate" ? hyper : {}) } : { family: "" },
  } : null;
  const requestKey = desired ? JSON.stringify(desired) : "";
  useEffect(() => {
    const id = ++ticket.current;
    if (!requestKey) { setBusy(false); return; }
    setBusy(true); setError("");
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      timeout = setTimeout(() => {
        if (ticket.current !== id) return;
        ticket.current++; restartEngine(); setBusy(false); setResult(null);
        setError("The R engine took too long. Restart it and try again.");
      }, 60000);
      compute(JSON.parse(requestKey))
        .then(next => {
          if (ticket.current !== id) return;
          if (next.status === "error") throw Error(next.message ?? "The calculation failed.");
          setResult(next); setCompletedKey(requestKey);
        }).catch(e => {
          if (ticket.current === id) { setResult(null); setError(e.message); }
        }).finally(() => {
          clearTimeout(timeout);
          if (ticket.current === id) setBusy(false);
        });
    }, 250);
    return () => { clearTimeout(timer); clearTimeout(timeout); };
  }, [requestKey]);
  function choose(value: Model | "") {
    ticket.current++; setModel(value);
    setGenDraft(value ? Object.fromEntries(catalog[value].fields.map(f => [f.key, String(f.value)])) : {});
    setMode(value && value !== "normal" ? "unknown" : "");
    setGenerated(false); setFamily(""); setPriorDraft({}); setResult(null); setError(""); setScale("variance");
  }
  function reset() { choose(""); setN(100); setSeedDraft("2026"); setLevel(.95); }
  function choosePrior(value: string) { setFamily(value); setPriorDraft({}); }
  function editGenerator(key: string, value: string) {
    setGenDraft({ ...genDraft, [key]: value }); setGenerated(false); setResult(null); setError("");
  }
  const likelihoodSelect = <label className="field"><span>Likelihood</span>
    <select aria-label="Choose a likelihood" value={model} onChange={e => choose(e.target.value as Model | "")}>
      <option value="">Choose a likelihood</option>
      <optgroup label="Discrete">{(["bernoulli", "binomial", "geometric", "poisson"] as Model[]).map(k => <option key={k} value={k}>{catalog[k].label}</option>)}</optgroup>
      <optgroup label="Continuous">{(["normal", "exponential", "rayleigh"] as Model[]).map(k => <option key={k} value={k}>{catalog[k].label}</option>)}</optgroup>
    </select></label>;
  const observedFigure = useMemo(() => {
    if (!result || !presentation) return null;
    const kind = result.observed.discrete ? "observed_discrete" : "observed";
    const figure = bindFigure(presentation[0][kind], presentation[1].observed, result.observed);
    figure.layout.meta = { discrete: result.observed.discrete };
    return figure;
  }, [result, presentation]);
  const sampleKey = result ? JSON.stringify([result.request.model, result.request.gen, result.request.n, result.request.seed]) : "";
  const expectedSampleKey = desired ? JSON.stringify([desired.model, desired.gen, desired.n, desired.seed]) : "";
  const sampleReady = result && generated && sampleKey === expectedSampleKey;
  const ready = sampleReady && !busy && !error && completedKey === requestKey;
  const posteriorReady = ready && priorReady;
  return <>
    <header className="site-header"><a className="brand" href={base} onClick={e => { e.preventDefault(); reset(); }}>
      <span className="brand-mark">β</span><span>Bayesian <strong>Prior Lab</strong></span></a>
      <nav aria-label="Main navigation"><button className={"text-button " + (method ? "active" : "")} onClick={() => setMethod(!method)}>Methodology</button>
        <a href="https://github.com/ingodube/bayesian-inference" target="_blank" rel="noreferrer">GitHub ↗</a></nav></header>
    <main><div className="page-heading"><div><p className="eyebrow">An interactive introduction to Bayesian inference</p>
      <h1>How much does your prior matter?</h1><p className="lead">Build a model. Observe the data. Watch your beliefs update.</p></div>
      </div>
      {method && <Methodology />}
      {assetError && <div className="error" role="alert"><strong>Dashboard files could not be loaded</strong><p>{assetError}</p>
        <button onClick={() => location.reload()}>Reload dashboard</button></div>}
      {!model ? <section className="welcome"><div className="start-rule" />
        <h2>Your experiment begins here.</h2><p>Choose a distribution, generate a sample, then explore how a prior shapes what you learn.</p>
        <div className="initial-select">{likelihoodSelect}</div><p className="small-note">No coding required. All calculations run on your device.</p></section>
      : <div className="workspace"><aside className="controls" aria-label="Experiment settings">
        <section><p className="step-label">01 / THE DATA MODEL</p>{likelihoodSelect}
          <p className="help">{catalog[model].description}</p>
          {catalog[model].fields.map(field => <NumberField key={model + field.key} field={field} value={genDraft[field.key] ?? ""} onChange={value => editGenerator(field.key, value)} />)}
          {model === "normal" ? <label className="field"><span>What is known in the inference?</span>
            <select aria-label="What is known in the inference?" value={mode} onChange={e => { setMode(e.target.value); setFamily(""); setPriorDraft({}); setResult(null); }}>
              <option value="">Declare parameter knowledge</option><option value="mean">Variance σ² known · infer mean μ</option>
              <option value="variance">Mean μ known · infer variance σ²</option><option value="both">Neither known · infer μ and σ²</option>
            </select></label> : <p className="inference-target">Infer {catalog[model].parameter}</p>}
          {model === "gamma" && <p className="help">Shape k is fixed at the known value above. This lab infers rate λ.</p>}
          {model === "binomial" && <p className="help">Trials m are fixed at the known value above. This lab infers probability p.</p>}
          <p className="help">Generating values create the simulated data. Unknown parameters are inferred from the observations; the true values are shown for comparison.</p>
        </section>
        <section><p className="step-label">02 / THE SAMPLE</p><label className="field"><span>Sample size n</span>
          <select aria-label="Sample size n" value={n} onChange={e => setN(Number(e.target.value))}>{sizes.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          <details><summary>Reproducibility options</summary><NumberField field={seedField} value={seedDraft} onChange={value => { setSeedDraft(value); setGenerated(false); setResult(null); }} />
            <small>The same seed and generating model give the same 10,000-observation sequence. Each sample uses its first n observations.</small></details>
          <button className="primary" disabled={!mode || !gen || seed === null || busy} onClick={() => {
            if (generated && seed !== null) setSeedDraft(String((seed + 1) % 2147483647));
            setGenerated(true);
          }}>{generated ? "New sample" : "Generate sample"}<span>→</span></button>
          {sampleReady && <a className="sample-link" href="#observed-data">View observed data ↓</a>}
        </section>
        <section className={!generated || !mode ? "locked" : ""}><p className="step-label">03 / THE PRIOR</p>
          <label className="field"><span>Compatible prior</span><select aria-label="Compatible prior" value={family} disabled={!generated || !mode} onChange={e => choosePrior(e.target.value)}>
            <option value="">Choose a prior</option>{familyLabel && <option value="conjugate">{familyLabel}</option>}
            {family === "reference" && <option value="reference">Reference prior</option>}
          </select></label>
          {!generated ? <p className="help">Generate a sample to explore a prior.</p> : <>
            {family === "conjugate" && <div className="prior-inputs">
              {hyperFields.map(field => <NumberField key={familyLabel + ":" + field.key} field={field} value={priorDraft[field.key] ?? ""} onChange={value => setPriorDraft({ ...priorDraft, [field.key]: value })} />)}
              <p className="help">Specify every hyperparameter to see your prior summaries and posterior. These beliefs are not estimated from the sample.</p>
              {!priorReady && <p className="small-note">Waiting for valid hyperparameters.</p>}
            </div>}
            <details><summary>Reference priors · advanced</summary><p>Reference priors have no editable hyperparameters. Some are improper and have no normalized curve; the posterior must still be proper.</p>
              <button className="text-button" onClick={() => choosePrior("reference")}>Use model reference prior</button></details>
          </>}
          {priorReady && <><label className="field"><span>Credible level <strong>{Math.round(level * 100)}%</strong></span>
            <input aria-label="Credible level" type="range" min="50" max="99" value={Math.round(level * 100)} onChange={e => setLevel(Number(e.target.value) / 100)} /></label>
            {model === "rayleigh" && <label className="field"><span>Display parameter</span><select aria-label="Display parameter" value={scale} onChange={e => setScale(e.target.value)}>
              <option value="variance">Squared scale σ²</option><option value="sigma">Scale σ</option></select></label>}
          </>}
        </section></aside>
        <div className="results">
          <Learning model={model} />
          {busy && <div className="status" role="status"><span className="spinner" />Calculating in R… The first run loads the local R engine.</div>}
          {error && <div className="error" role="alert"><strong>Check this experiment</strong><p>{error}</p>
            <button className="text-button" onClick={() => { restartEngine(); setGenerated(false); setResult(null); setError(""); }}>Restart engine</button></div>}
          {!sampleReady && !busy && !error && <div className="result-placeholder"><span className="outline-symbol">∿</span><h2>First, let’s observe some data.</h2>
            <p>{model === "normal" ? "Set the generating parameters, declare what is known, and generate a sample." : "Set the generating parameters and generate a sample."}</p>
            <p className="small-note">Your data stay fixed while you explore different priors.</p></div>}
          {sampleReady && presentation && <>
            <section className="data-section" id="observed-data"><div className="section-heading"><div><h2>Observed data</h2></div>
              <span className="model-label">{catalog[model].label} · seed {result.request.seed}</span></div>
              <div className="metric-strip"><div><span>Observations</span><strong>{result.sample.n}</strong></div><div><span>Sample mean</span><strong>{fmt(result.sample.mean)}</strong></div><div><span>Sample variance</span><strong>{fmt(result.sample.variance)}</strong></div></div>
              <Chart figure={observedFigure} viewKey={sampleKey} /><p className="small-note">{result.observed.note} Sample variance uses n − 1.</p>
            </section>
            {posteriorReady && result.status === "improper" && <p className="error" role="alert">{result.note}</p>}
            {posteriorReady && result.panels.length > 0 ? <section className="posterior-section"><div className="section-heading"><div><p className="step-label">BELIEFS, UPDATED</p><h2>Prior and posterior</h2></div></div>
              <p className="section-intro">Compare where the curves are centered and how widely they spread. The posterior combines your prior with these same {result.sample.n} observations.</p>
              {result.note && <p className="notice">{result.note}</p>}
              <div className={"panels " + (result.panels.length > 1 ? "joint" : "")}>{result.panels.map(panel => <PosteriorPanel key={completedKey + panel.target} panel={panel} defs={presentation[0]} bindings={presentation[1]} viewKey={completedKey + panel.target} />)}</div>
              <details><summary>See the conjugate update</summary><p className="formula">{result.formula}</p></details>
            </section> : !busy && result.status !== "improper" && <section className="next-step"><h3>What do you believe before seeing these data?</h3><p>{family === "conjugate" ? "Complete the prior hyperparameters to see how your beliefs update." : "Choose a compatible prior to begin."}</p></section>}
            <div className="export-row"><span>Keep this experiment</span><button disabled={!ready} onClick={() => download("bayesian-sample.csv", "observation,value\n" + result.sample.values.map((value, i) => String(i + 1) + "," + value).join("\n"), "text/csv")}>Download data CSV ↓</button>
              <button disabled={!ready} onClick={() => download("bayesian-experiment.json", JSON.stringify({ manifest: presentation[2], ...result }, null, 2), "application/json")}>Download results JSON ↓</button></div>
          </>}
        </div></div>}
      {model && <div className="reset-row"><button className="reset" onClick={() => { reset(); window.scrollTo({ top: 0, behavior: "instant" }); requestAnimationFrame(() => document.querySelector<HTMLSelectElement>('select[aria-label="Choose a likelihood"]')?.focus()); }}><span aria-hidden="true">↺</span> Reset experiment</button></div>}
      <Author />
      <footer><span>Bayesian Prior Lab</span><span>Statistics in R · Graphics authored in Python · Runs in your browser</span></footer>
    </main>
  </>;
}
createRoot(document.getElementById("root")!).render(<App />);

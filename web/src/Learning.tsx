import katex from "katex";
import "katex/dist/katex.min.css";
import type { Model } from "./types";
import { catalog } from "./catalog";

type Lesson = { variable: string; formula: string; support: string; parameters: string; examples: string[]; assumptions: string;
  prior?: string[]; update?: string; worked?: string[]; sources?: { title: string; url: string }[] };
const betaPrior = [
  "A Beta prior describes uncertainty about the probability p, rather than the observed outcomes. Its mean α / (α + β) is your starting expected success probability. The concentration α + β controls how strongly that expectation influences the posterior mean.",
  "Think of α and β as equivalent weights for prior successes and failures in the posterior-mean update. They can be fractional and need not describe actual historical trials. Beta(2, 8) and Beta(20, 80) both have mean 0.2, but the second is more concentrated and carries more weight when data arrive.",
];
const betaSources = [{ title: "Duke University · Beta priors and pseudo-counts", url: "https://www2.stat.duke.edu/~scs/Courses/Stat340/LectureSlides/Lec11_BayesianStats_Handouts.pdf" }];
const lessons: Record<Model, Lesson> = {
  bernoulli: {
    variable: "X records one outcome: 1 for success and 0 for failure. Success simply means the event you chose to count.",
    formula: String.raw`P(X=x\mid p)=p^x(1-p)^{1-x}`,
    support: String.raw`x\in\{0,1\}`, parameters: "p is the probability of success, between 0 and 1.",
    examples: ["Whether a manufactured item passes inspection.", "Whether a visitor clicks a button or completes a purchase.", "Whether an independent test detects a defect: define detection as success, even when the event is undesirable."],
    assumptions: "Observations are independent and share the same success probability. A Beta prior describes uncertainty about p.",
    prior: [...betaPrior, "Each observation adds one success to α or one failure to β."],
    update: String.raw`p\mid x\sim\operatorname{Beta}(\alpha+s,\;\beta+n-s)`,
    worked: ["Illustrative example: start with Beta(2, 8). In 10 independent observations, 3 successes and 7 failures give Beta(5, 15). The posterior mean is 0.25, between the prior mean 0.2 and the observed proportion 0.3.", "The pseudo-count interpretation here concerns the posterior mean. Reading the powers in the Beta density instead gives α − 1 and β − 1; those are a different convention, not literal counts that must be nonnegative."],
    sources: betaSources,
  },
  binomial: {
    variable: "X counts successes in a group of m trials. Each observation is one group; n is the number of groups, so the experiment contains n × m trials.",
    formula: String.raw`P(X=x\mid m,p)=\binom{m}{x}p^x(1-p)^{m-x}`,
    support: String.raw`x\in\{0,1,\ldots,m\}`, parameters: "m is a known whole number of trials per observation; p is the unknown success probability.",
    examples: ["The number of defective items among m independently produced parts in each batch.", "Purchases among a fixed number m of independent visitors in each group.", "Successful transmissions among m independent attempts, under stable conditions."],
    assumptions: "Trials are independent, with the same success probability. This model infers p with a Beta prior; it does not infer m.",
    prior: [...betaPrior, "Add all successes to α and all failures to β across the n groups. There are n × m individual trials, not just n trials."],
    update: String.raw`p\mid x\sim\operatorname{Beta}\!\left(\alpha+\sum_i x_i,\;\beta+nm-\sum_i x_i\right)`,
    worked: ["Illustrative example: Beta(2, 8), with n = 2 groups of m = 10 trials. Observing 3 and 5 successes gives 8 successes and 12 failures in total, so the posterior is Beta(10, 20).", "Pseudo-counts describe the posterior-mean update. The exponents α − 1 and β − 1 in the prior density provide a different convention."],
    sources: [...betaSources, { title: "Penn State · Discrete data and Binomial counts", url: "https://online.stat.psu.edu/stat504/Lesson01" }],
  },
  geometric: {
    variable: "X counts failures before the first success. If the first attempt succeeds, X = 0.",
    formula: String.raw`P(X=x\mid p)=(1-p)^x p`,
    support: String.raw`x\in\{0,1,2,\ldots\}`, parameters: "p is the chance of success on each attempt, with 0 < p ≤ 1.",
    examples: ["Failed connection attempts before the first successful connection.", "Nondefective items inspected before the first defect, defining a defect as success.", "Unsuccessful independent sales contacts before the first conversion, with a stable conversion probability."],
    assumptions: "Attempts are independent and have constant success probability. Some sources count total attempts; this lab counts failures instead.",
    prior: [...betaPrior, "Each observed waiting count ends with one success. Therefore n observations add n successes to α and the sum of the recorded failures to β. The evidence weight depends on all attempts, not just the number of waiting counts."],
    update: String.raw`p\mid x\sim\operatorname{Beta}\!\left(\alpha+n,\;\beta+\sum_i x_i\right)`,
    worked: ["Illustrative example: start with Beta(2, 8). Waiting counts 0, 2 and 1 contain 3 successes and 3 failures altogether. The posterior is Beta(5, 11). A zero count means the very first attempt succeeded.", "The lab counts failures before success. If a source counts total attempts instead, subtract one from each count before using this convention. Pseudo-counts describe the posterior mean; α − 1 and β − 1 are the separate density-exponent convention."],
    sources: [...betaSources, { title: "OpenStax · Geometric distribution and counting conventions", url: "https://openstax.org/books/introductory-statistics-2e/pages/4-4-geometric-distribution" }],
  },
  poisson: {
    variable: "X counts events during one unit of exposure, such as one hour or one square meter.",
    formula: String.raw`P(X=x\mid\lambda)=\frac{e^{-\lambda}\lambda^x}{x!}`,
    support: String.raw`x\in\{0,1,2,\ldots\}`, parameters: "λ > 0 is the expected event count per unit of exposure.",
    examples: ["Calls arriving at a service desk per hour.", "Surface defects per square meter of material.", "Customers entering a shop during equal time intervals at a stable arrival rate.", "Particles detected during equal exposure intervals, when independent-event assumptions are reasonable."],
    assumptions: "Events occur independently at a constant rate; observations use equal unit exposure. The Poisson mean and variance both equal λ.",
    prior: ["Here the unknown parameter is an event rate λ, not a probability p. A Gamma(shape α, rate β) prior represents uncertainty about that rate. α is equivalent event weight and β is equivalent exposure; the prior mean rate is α / β.", "Each observation covers one unit of exposure. Add the total observed events to α and n exposure units to β. A Beta prior is used for the probability models above, not for this unbounded rate."],
    update: String.raw`\lambda\mid x\sim\operatorname{Gamma}\!\left(\alpha+\sum_i x_i,\;\beta+n\right)`,
    worked: ["Illustrative example: Gamma(4, 2) expresses a mean rate of 2 calls per hour with 2 equivalent hours of exposure. Counts of 1 and 3 in two further one-hour intervals give Gamma(8, 4). Its mean is still 2 calls per hour, with more concentrated uncertainty."],
    sources: [{ title: "INL / NRC · Bayesian inference for event rates", url: "https://inldigitallibrary.inl.gov/content/uploads/50/2026/04/Sort_1016.pdf" }],
  },
  normal: {
    variable: "X is a continuous measurement that varies symmetrically around a central value.",
    formula: String.raw`f(x\mid\mu,\sigma^2)=\frac{1}{\sqrt{2\pi\sigma^2}}\exp\!\left[-\frac{(x-\mu)^2}{2\sigma^2}\right]`,
    support: String.raw`x\in\mathbb{R}`, parameters: "μ is the mean; σ² > 0 is the variance. The standard deviation is σ, not σ².",
    examples: ["Measurement errors around a calibrated value.", "Dimensions of parts from a stable manufacturing process."],
    assumptions: "Observations are independent and approximately bell-shaped. Choose which parameter is known, or infer both. The joint model uses dependent Normal–Inverse-Gamma priors and reports marginal intervals.",
  },
  exponential: {
    variable: "X measures the waiting time between events, or until the next event, in a process with a constant event rate.",
    formula: String.raw`f(x\mid\lambda)=\lambda e^{-\lambda x}`,
    support: String.raw`x\geq 0`, parameters: "λ > 0 is the rate: the expected number of events per unit of time. The mean waiting time is 1 / λ. For example, λ = 2 per hour means a mean wait of 0.5 hours.",
    examples: ["Time between customer arrivals when the arrival rate stays constant.", "Time until a component fails during a period with constant failure rate.", "Time until the next independent event, such as a detected particle, under a constant-rate model."],
    assumptions: "Waiting times are independent and memoryless: elapsed time does not change the remaining waiting-time distribution. Aging components often need a different model.",
    prior: ["Choose λ ∼ Gamma(shape α, rate β). The prior mean rate is α / β. Think of α as equivalent prior event weight and β as equivalent accumulated time of exposure. These are prior information weights, possibly fractional, rather than necessarily events that were actually recorded.", "Each complete waiting time ends in one event. New data add n events to α and the total waiting time to β. β has time units: with hours on the X axis, β is in equivalent hours, not simply a count of people or components. Total component-hours can also measure exposure."],
    update: String.raw`\lambda\mid x\sim\operatorname{Gamma}\!\left(\alpha+n,\;\beta+\sum_i x_i\right)`,
    worked: ["Illustrative example: Gamma(4, 2) has prior mean 2 events per hour. If 3 complete waits total 1 hour, the posterior is Gamma(7, 3), with mean 7 / 3 ≈ 2.33 events per hour.", "The numerator combines equivalent prior events and new events; the denominator combines prior exposure and new elapsed time. This event-weight convention describes the mean update. The prior density has exponent α − 1, so a literal history reconstructed from its kernel depends on the chosen baseline prior. The simulator uses complete waiting times; censored lifetimes require separate exposure handling."],
    sources: [{ title: "NIST · Exponential waiting times and constant failure rate", url: "https://www.itl.nist.gov/div898/handbook/apr/section1/apr161.htm" }, { title: "INL / NRC · Exponential–Gamma conjugate update", url: "https://inldigitallibrary.inl.gov/content/uploads/50/2026/04/Sort_1016.pdf#page=107" }],
  },
  gamma: {
    variable: "X is a positive duration or amount. For integer shape k, it can represent the waiting time until the kth event in a constant-rate process.",
    formula: String.raw`f(x\mid k,\lambda)=\frac{\lambda^k}{\Gamma(k)}x^{k-1}e^{-\lambda x}`,
    support: String.raw`x>0`, parameters: "k > 0 is the known shape; λ > 0 is the unknown rate. The mean is k / λ.",
    examples: ["Time to complete several independent exponential stages.", "Positive, right-skewed amounts such as rainfall on wet days."],
    assumptions: "Observations are independent with common shape and rate. This lab fixes k and infers λ; unknown-shape inference requires a different method. Rate is the reciprocal of scale.",
  },
  rayleigh: {
    variable: "X is the length of a two-dimensional vector: X = √(Z₁² + Z₂²). Its coordinates Z₁ and Z₂ are independent Gaussian variables, each with mean zero and the same variance σ².",
    formula: String.raw`f(x\mid\sigma)=\frac{x}{\sigma^2}\exp\!\left[-\frac{x^2}{2\sigma^2}\right]`,
    support: String.raw`x\geq 0`, parameters: "σ > 0 is the scale in the same units as X. σ² is the squared scale and the variance of each coordinate, measured in squared units. Changing σ stretches or compresses distances; the distribution of X / σ keeps the same shape. Here the location is fixed at zero.",
    examples: ["Telecommunications: signal envelopes in rich multipath propagation without a dominant line-of-sight component.", "Radar: envelopes of diffuse echoes or noise under Gaussian-component assumptions.", "Sonar: reverberation envelopes when many small scatterers support the Rayleigh approximation.", "Meteorology: a simple wind-speed approximation when horizontal wind components are centered, independent and have equal variance.", "Physics: displacement lengths over a fixed time in isotropic, two-dimensional Brownian diffusion.", "Medical imaging: noise-only regions of magnitude MRI with independent, equal-variance Gaussian quadrature noise. With a nonzero signal, the corresponding model is Rician."],
    assumptions: "Magnitudes are independent. You can display σ² or σ; changing this display transforms the density and summaries correctly without changing observations.",
    prior: ["The conjugate prior is on the squared scale: σ² ∼ Inverse-Gamma(α, β). It describes uncertainty about the common coordinate variance and therefore the typical size of a measured vector. It does not say that the distances themselves are Inverse-Gamma.", "Each distance x contributes one measurement and half its squared length, x² / 2. The update adds n to α and half the sum of squared lengths to β. As an equivalent-evidence analogy, α is prior measurement weight and 2β is the corresponding sum of squared lengths. β itself is half that sum, in squared measurement units."],
    update: String.raw`\sigma^2\mid x\sim\operatorname{Inverse\text{-}Gamma}\!\left(\alpha+n,\;\beta+\frac12\sum_i x_i^2\right)`,
    worked: ["Illustrative example: start with Inverse-Gamma(3, 12). Its weights can be read as 3 equivalent measurements with squared lengths summing to 24. Two new measurements whose squares sum to 10 give Inverse-Gamma(5, 17). Larger squared distances increase the evidence for a larger scale.", "A helpful transformation is Y = X² / 2: Y has an Exponential distribution with mean σ². You are learning the typical half-squared length. Under the prior, the mean of σ² is β / (α − 1), only when α > 1; β / α is not that prior mean. The equivalent-measurement analogy uses the 1 / σ² reference kernel as its baseline and need not represent a literal historical sample.", "σ has distance units and σ² has squared-distance units. Increasing both prior weights by the same factor preserves β / α while making the prior more concentrated. Showing σ takes the square root transformation of the distribution, including its Jacobian; it does not change the underlying inference."],
    sources: [{ title: "NIST · Rayleigh definition and scale", url: "https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/raypdf.htm" }, { title: "MathWorks · Rayleigh fading channels", url: "https://ch.mathworks.com/help/comm/ug/fading-channels.html" }, { title: "Radar tutorial · Rayleigh echo amplitudes", url: "https://www.radartutorial.eu/01.basics/en/rb72.en.html" }, { title: "Applied Sciences · Sonar reverberation envelopes", url: "https://www.mdpi.com/2076-3417/13/1/595" }, { title: "Wolfram · Rayleigh wind-speed example", url: "https://reference.wolframcloud.com/language/ref/RayleighDistribution.html" }, { title: "New Journal of Physics · Two-dimensional diffusion", url: "https://arxiv.org/pdf/1302.2968" }, { title: "Gudbjartsson & Patz · Noise in magnitude MRI", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2254141/" }],
  },
};
export function MathFormula({ formula }: { formula: string }) {
  return <div className="math-formula" dangerouslySetInnerHTML={{ __html: katex.renderToString(formula, { displayMode: true, output: "htmlAndMathml", throwOnError: false, trust: false }) }} />;
}
export function Learning({ model }: { model: Model }) {
  const lesson = lessons[model];
  const discrete = ["bernoulli", "binomial", "geometric", "poisson"].includes(model);
  return <section className="learning" aria-label="About this distribution">
    <h2>What does {catalog[model].label} describe?</h2>
    <p>{lesson.variable}</p>
    <div className="formula-label">{discrete ? "Probability mass function" : "Probability density function"}</div>
    <MathFormula formula={lesson.formula} />
    <p className="support"><strong dangerouslySetInnerHTML={{ __html: katex.renderToString(lesson.support, { output: "htmlAndMathml", throwOnError: false, trust: false }) }} /><span>{lesson.parameters}</span></p>
    <div className="applications"><strong>Where you might use it</strong><ul>{lesson.examples.map(example => <li key={example}>{example}</li>)}</ul></div>
    {lesson.prior && <div className="prior-lesson"><h3>How to interpret your prior</h3>{lesson.prior.map(text => <p key={text}>{text}</p>)}
      {lesson.update && <MathFormula formula={lesson.update} />}
    </div>}
    {lesson.worked && <details><summary>Worked example</summary>{lesson.worked.map(text => <p key={text}>{text}</p>)}</details>}
    <details><summary>Assumptions and sources</summary><p>{lesson.assumptions}</p>
      <p>{discrete ? "The formula gives the probability of one possible outcome." : "A density height is not a probability. Probabilities are areas over intervals of possible measurements."} The observed-data chart shows only your sample; a likelihood instead treats the observed data as fixed and varies a parameter.</p>
      {lesson.sources && <ul className="lesson-sources">{lesson.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a></li>)}</ul>}
    </details>
  </section>;
}

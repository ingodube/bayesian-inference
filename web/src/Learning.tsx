import katex from "katex";
import "katex/dist/katex.min.css";
import type { Model } from "./types";
import { catalog } from "./catalog";

const lessons: Record<Model, { variable: string; formula: string; support: string; parameters: string; examples: string[]; assumptions: string }> = {
  bernoulli: {
    variable: "X records one outcome: 1 for success and 0 for failure. Success simply means the event you chose to count.",
    formula: String.raw`P(X=x\mid p)=p^x(1-p)^{1-x}`,
    support: "x ∈ {0, 1}", parameters: "p is the probability of success, between 0 and 1.",
    examples: ["Whether a manufactured item passes inspection.", "Whether a visitor clicks a button."],
    assumptions: "Observations are independent and share the same success probability. A Beta prior describes uncertainty about p.",
  },
  binomial: {
    variable: "X counts successes in a group of m trials. Each observation is one group; n is the number of groups, so the experiment contains n × m trials.",
    formula: String.raw`P(X=x\mid m,p)=\binom{m}{x}p^x(1-p)^{m-x}`,
    support: "x ∈ {0, 1, …, m}", parameters: "m is a known whole number of trials per observation; p is the unknown success probability.",
    examples: ["The number of defective items in a batch of fixed size.", "The number of successful attempts in a fixed set of trials."],
    assumptions: "Trials are independent, with the same success probability. This model infers p with a Beta prior; it does not infer m.",
  },
  geometric: {
    variable: "X counts failures before the first success. If the first attempt succeeds, X = 0.",
    formula: String.raw`P(X=x\mid p)=(1-p)^x p`,
    support: "x ∈ {0, 1, 2, …}", parameters: "p is the chance of success on each attempt, with 0 < p ≤ 1.",
    examples: ["Failed attempts before a successful connection.", "Nonwinning plays before the first win in independent trials."],
    assumptions: "Attempts are independent and have constant success probability. Some sources count total attempts; this lab counts failures instead.",
  },
  poisson: {
    variable: "X counts events during one unit of exposure, such as one hour or one square meter.",
    formula: String.raw`P(X=x\mid\lambda)=\frac{e^{-\lambda}\lambda^x}{x!}`,
    support: "x ∈ {0, 1, 2, …}", parameters: "λ > 0 is the expected event count per unit of exposure.",
    examples: ["Calls arriving at a service desk per hour.", "Surface defects per square meter of material."],
    assumptions: "Events occur independently at a constant rate; observations use equal unit exposure. The Poisson mean and variance both equal λ.",
  },
  normal: {
    variable: "X is a continuous measurement that varies symmetrically around a central value.",
    formula: String.raw`f(x\mid\mu,\sigma^2)=\frac{1}{\sqrt{2\pi\sigma^2}}\exp\!\left[-\frac{(x-\mu)^2}{2\sigma^2}\right]`,
    support: "x ∈ ℝ", parameters: "μ is the mean; σ² > 0 is the variance. The standard deviation is σ, not σ².",
    examples: ["Measurement errors around a calibrated value.", "Dimensions of parts from a stable manufacturing process."],
    assumptions: "Observations are independent and approximately bell-shaped. Choose which parameter is known, or infer both. The joint model uses dependent Normal–Inverse-Gamma priors and reports marginal intervals.",
  },
  exponential: {
    variable: "X measures the waiting time until the next event in a process with constant event rate.",
    formula: String.raw`f(x\mid\lambda)=\lambda e^{-\lambda x}`,
    support: "x ≥ 0", parameters: "λ > 0 is the rate. The mean waiting time is 1 / λ.",
    examples: ["Time between independent arrivals at a constant rate.", "Lifetime of a component with constant failure rate."],
    assumptions: "Waiting times are independent and memoryless: elapsed time does not change the remaining waiting-time distribution. Aging components often need a different model.",
  },
  gamma: {
    variable: "X is a positive duration or amount. For integer shape k, it can represent the waiting time until the kth event in a constant-rate process.",
    formula: String.raw`f(x\mid k,\lambda)=\frac{\lambda^k}{\Gamma(k)}x^{k-1}e^{-\lambda x}`,
    support: "x > 0", parameters: "k > 0 is the known shape; λ > 0 is the unknown rate. The mean is k / λ.",
    examples: ["Time to complete several independent exponential stages.", "Positive, right-skewed amounts such as rainfall on wet days."],
    assumptions: "Observations are independent with common shape and rate. This lab fixes k and infers λ; unknown-shape inference requires a different method. Rate is the reciprocal of scale.",
  },
  rayleigh: {
    variable: "X is a nonnegative magnitude formed from two independent, centered Normal components with equal variance.",
    formula: String.raw`f(x\mid\sigma)=\frac{x}{\sigma^2}\exp\!\left[-\frac{x^2}{2\sigma^2}\right]`,
    support: "x ≥ 0", parameters: "σ > 0 is the scale. The model fixes the location at zero and performs conjugate inference on σ².",
    examples: ["Magnitude of a two-dimensional isotropic measurement error.", "Signal amplitude under an idealized multipath propagation model."],
    assumptions: "Magnitudes are independent. You can display σ² or σ; changing this display transforms the density and summaries correctly without changing observations.",
  },
};
export function MathFormula({ formula }: { formula: string }) {
  return <div className="math-formula" dangerouslySetInnerHTML={{ __html: katex.renderToString(formula, { displayMode: true, output: "htmlAndMathml", throwOnError: false, trust: false }) }} />;
}
export function Learning({ model }: { model: Model }) {
  const lesson = lessons[model];
  const discrete = ["bernoulli", "binomial", "geometric", "poisson"].includes(model);
  return <section className="learning" aria-label="About this distribution">
    <p className="step-label">UNDERSTAND YOUR MODEL</p>
    <h2>What does {catalog[model].label} describe?</h2>
    <p>{lesson.variable}</p>
    <div className="formula-label">{discrete ? "Probability mass function" : "Probability density function"}</div>
    <MathFormula formula={lesson.formula} />
    <p className="support"><strong>{lesson.support}</strong><span>{lesson.parameters}</span></p>
    <div className="applications"><strong>Where you might use it</strong><ul>{lesson.examples.map(example => <li key={example}>{example}</li>)}</ul></div>
    <details><summary>Assumptions and interpretation</summary><p>{lesson.assumptions}</p>
      <p>{discrete ? "The formula gives the probability of one possible outcome." : "A density height is not a probability. Probabilities are areas over intervals of possible measurements."} The observed-data chart shows your sample and its generating distribution; a likelihood instead treats the observed data as fixed and varies a parameter.</p>
    </details>
  </section>;
}

export function Methodology() {
  return (
    <section className="method">
      <h2>How this laboratory works</h2>
      <div className="method-grid">
        <div>
          <h3>From belief to evidence</h3>
          <p>
            A prior describes uncertainty about a parameter before seeing these
            data. The likelihood describes how the observed data depend on that
            parameter. Their product, normalized, gives the posterior.
          </p>
          <p className="equation">posterior ∝ likelihood × prior</p>
          <p>
            Here, conjugate families give analytic posterior updates. R computes
            all statistical quantities; numerical quantile functions give
            medians and credible limits. No MCMC is used.
          </p>
        </div>
        <div>
          <h3>A controlled experiment</h3>
          <p>
            Every sample is simulated. The true generating value is available
            for learning, but only parameters declared known are used as known
            quantities in inference. Known values equal their generating values
            in this experiment.
          </p>
          <p>
            A sequence of 10,000 observations is generated from a recorded seed.
            Changing n takes its first n values. Changing the prior keeps
            exactly the same data.
          </p>
        </div>
        <div>
          <h3>Read intervals carefully</h3>
          <p>
            A 95% credible interval contains 95% posterior probability under the
            chosen model and prior. This app uses equal-tailed intervals. In the
            joint Normal model each displayed interval is marginal, not a 95%
            joint region.
          </p>
          <p>
            A wider prior is not universally noninformative. A strong
            conflicting prior can influence inference even with many
            observations. A larger realized sample need not give a closer
            estimate every time.
          </p>
        </div>
        <div>
          <h3>Conventions and boundaries</h3>
          <p>
            Gamma uses shape and rate; Inverse-Gamma uses shape and scale.
            Geometric data count failures before the first success. Binomial n
            counts observations, each with m trials. Rayleigh location is zero.
          </p>
          <p>
            Reference priors can be improper and cannot then be drawn as
            normalized densities. Estimates require a proper posterior; some
            proper distributions still have undefined means or variances.
          </p>
          <p>
            <a
              href="https://www.cs.ubc.ca/~murphyk/Papers/bayesGauss.pdf"
              target="_blank"
              rel="noreferrer"
            >
              Normal conjugate analysis ↗
            </a>{" "}
            ·{" "}
            <a
              href="https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Distributions.html"
              target="_blank"
              rel="noreferrer"
            >
              R distributions ↗
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

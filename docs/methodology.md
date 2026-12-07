# Statistical and data contracts

## Ownership of calculations

All sampling, sufficient statistics, histograms, densities, posterior updates, moments, quantiles and propriety checks live in R. Python owns Plotly chart designs. TypeScript owns controls, request scheduling, figure bindings and downloads; it must not implement alternative Bayesian formulas.

The browser uses typed R objects through webR, never interpolation of input values into R source. The kernel has no non-base R runtime dependencies. The tiny JSON writer serializes only engine-created lists and primitive values; it is not a general JSON parser.

## Parametrizations

Plotting must not reject a valid posterior merely because a proper prior has unrepresentable tail quantiles. Prior intervals expose `status: numerical_limit` with null endpoints where needed; posterior intervals must remain finite. Curves are evaluated across both displayed distributions, and the expanded domain includes the generating truth even for improper reference priors. See the [stress audit](audit-2026-11-16.md) for regressions protecting these rules.

- Normal(m, v) uses variance; R functions receive `sd=sqrt(v)`.
- Gamma(a, b) is shape/rate with mean a/b.
- Inverse-Gamma(a, b) is proportional to v^(-a-1) exp(-b/v), with mean b/(a-1) only for a>1 and finite variance only for a>2.
- Geometric observations count failures before one success, with support 0,1,2,…
- Binomial m is known trials per observation; n counts independent observations, not trials.
- Gamma likelihood support remains internal for schema-2 compatibility, with known shape k and inferred rate. It is no longer offered in the UI selector. Gamma priors for Poisson and Exponential remain available.
- Rayleigh location is zero, density x/sigma² exp(-x²/(2sigma²)). The conjugate update is on v=sigma². The density on sigma includes Jacobian 2sigma. E[sigma]=sqrt(b) Gamma(a-1/2)/Gamma(a) for a>1/2; mode=sqrt(2b/(2a+1)).

## Normal models

Known variance: posterior precision 1/V0+n/v; posterior mean is (m0/V0+sum(x)/v) divided by posterior precision.

Known mean: Inverse-Gamma(a+n/2, b+sum((x-mu)²)/2).

Both unknown: v~IG(a,b), mu|v~N(m0,v/k). Update k'=k+n, m'=(k*m0+n*xbar)/k', a'=a+n/2, b'=b+SSE/2+k*n*(xbar-m0)²/(2k'). The marginal mean distribution is Student-t with df=2a', location=m' and scale sqrt(b'/(a'k')). Plots show marginals, not a joint credible region. The joint prior is not a pair of independent priors.

## Reference priors

Bernoulli/Binomial use proper Beta(1/2,1/2). Geometric uses the improper kernel p^(-1)(1-p)^(-1/2), giving Beta(n,S+1/2). Poisson uses lambda^(-1/2), giving Gamma(S+1/2,n). Exponential and known-shape Gamma use 1/lambda. Rayleigh squared scale and known-mean Normal variance use 1/v. Known-variance Normal mean uses a flat prior. Joint Normal uses p(mu,v) proportional to 1/v, giving IG((n-1)/2,SSE/2) and marginal t_(n-1)(xbar,s/sqrt(n)). This joint reference is not joint Jeffreys.

Improper priors are implemented as explicit limits, not tiny positive hyperparameters, and have no plotted normalized prior density. Posterior parameters must define a proper distribution before quantiles or estimates are returned. Constant observations make the joint Normal reference posterior improper when SSE=0. Means, variances and modes have explicit existence or boundary states.

## Simulation and state

R uses Mersenne-Twister/Inversion/Rejection and a recorded integer seed to generate exactly 10,000 iid observations. Each n uses a prefix. Generating parameters and the seed determine sample identity; prior and credible level determine inference identity. Normal parameters become known only after the corresponding user declaration. Binomial trials and Gamma shape are explicitly labeled as known design inputs; all other selectable models automatically infer their single supported target. No all-known inference mode is accepted. Prior hyperparameters are never silently estimated from the sample or set to its true generating parameter.

All primary priors are proper. Broadness is not labeled universally noninformative. A single realized sample cannot demonstrate frequentist bias, error or coverage. Sample variance divides by n-1. Credible intervals use exact-family quantiles with equal tail probability and default probability .95 (allowed .50–.99). HPD is outside v1.

## Version 2 interfaces

`ModelSpec` describes fields, support conventions and allowed prior families. `ScenarioRequest` contains model, gen, mode, n, seed, level, prior and display scale. `SampleState` is implicit in the request and deterministically regenerated; results include active observations, sufficient statistics, RNG and R version. This avoids long-lived sample caches while preserving identical data.

`ScenarioResult` has `schema_version: 2` and contains request, sample, observed histogram, marginal panels, formula, notes and status: sample, posterior, improper or error. Each summary includes a numeric value or null plus status/reason. Mode has a list of values and state (finite, boundary, boundary_multiple, all_values). Single numeric vectors may serialize as scalars; presentation bindings normalize these to arrays. No nonfinite numbers are serialized as zero.

`BuildManifest` records schema version, commit, Python/Plotly/R/webR versions, file sizes and SHA-256 hashes of charts, bindings and kernel. The self-hosted runtime has a separate integrity manifest. JSON downloads include both build provenance and scenario results.

Vite embeds the Python-generated build manifest in the application bundle. Chart definitions, bindings and the R kernel are fetched with their SHA-256 in the URL and checked against the embedded byte count and digest before use. Do not return to independent unversioned fetches: GitHub Pages/browser caches can otherwise pair a new bundle with old chart definitions or an old kernel after deployment. An integrity failure displays a reload action instead of rendering mixed artifacts or evaluating an unverified kernel. Run `dashboard/build.py` before starting Vite so the embedded manifest describes the generated artifacts.

## References

- [Murphy: Conjugate Bayesian analysis of the Gaussian distribution](https://www.cs.ubc.ca/~murphyk/Papers/bayesGauss.pdf)
- [R distribution reference](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/Distributions.html)
- [NIST Rayleigh parametrization](https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/raypdf.htm)
- [webR self-hosting and PostMessage](https://docs.r-wasm.org/webr/latest/serving.html)

## Reusable workflow

Preserve this R → Python/Plotly → webR → GitHub Pages boundary for later methods. After the workflow stabilizes, a repository-local skill is recommended to encode the statistical extension checklist, artifact generation, parity checks and release procedure.

## Relative-height comparisons and view-only computation

The displayed prior and posterior are shape comparisons, not normalized density plots. R retains original densities in `curve.y` and supplies `curve.relative_y`. For finite maxima, relative height is `exp(log_density(x) - log_density(mode))`; including the mode in the grid avoids missing narrow peaks at large n. The reference is the distribution's global peak, so focusing on a tail does not turn that tail into a new peak. A uniform Beta curve has relative height one throughout [0,1]. Raw overflow is serialized as null, never a fabricated zero; the log-based relative curve can remain representable.

The user-facing axis and hover label read `Density`. A footnote below each posterior chart explicitly explains that densities are rescaled to a finite peak of one and that the displayed heights/shaded areas are not probabilities. Keep that explanation below the chart when adjusting layouts; the density label does not change the scaling or the exact posterior interval.

For a Beta or Gamma with infinite boundary height, the reference is the largest finite log-density evaluated in the visible segment. If the viewport touches the singular boundary, samples closer than 1/2048 of the viewport span to that boundary are omitted. When the boundary is outside the viewport no inset is applied. This deterministic display convention avoids making machine-epsilon samples the scale reference. It is disclosed beside the chart and encoded as `normalization.kind: visible_finite_peak`; finite-peak curves use `distribution_peak`. These are rendering choices, not modifications to distributions, intervals or estimators. Interval cards retain the exact statistical endpoints even where the shaded finite curve is inset. Credible intervals use light-blue shading only, with no endpoint lines. Improper reference priors remain undrawn.

Beta Overview is exactly [0,1]. Unbounded Overview combines the 0.001 and 0.999 quantiles of both distributions, the truth and a 5% margin, clipped only to mathematical support. Focus uses posterior quantiles, credible endpoints and a margin. Infinite prior quantiles are omitted with an explicit numerical-limit notice; they never invalidate an otherwise valid posterior. Numerical viewing endpoints are not finite support boundaries.

`Panel.support` has nullable `lower` and `upper` bounds (null means unbounded). `plot_curves` / `plot_json` accepts only posterior/prior distribution descriptors, a credible interval and a finite visible range. It returns original and relative curves, normalization metadata, interval shading and range. It does not sample, update a posterior or consume RNG state. Quantile and regular grids, modes and credible endpoints supply detail across the whole visible range. Dynamic drawing results are local presentation state: they never replace the immutable scenario exported to JSON. Main inference and view requests share serialized webR access; each panel drops obsolete view responses.

At the webR 0.6.1 boundary, JavaScript `null` inside `RList` becomes an atomic R `NA`, not R `NULL`. The shared `curveInput` adapter omits a missing prior before constructing the R list, so `r$prior` is R `NULL`. Browser inference and native/webR view-only parity use the same adapter. Preserve this conversion when changing the bridge; improper reference priors must support navigation without attempting to evaluate a nonexistent prior density.

## Inputs and observed-data display

Native prior hyperparameters are required and initially blank. Mean, variance and Beta concentration are derived in R only after complete valid input. Decimal parsing in the interface is explicit and locale independent: dot decimals and scientific notation are accepted, commas and incomplete numbers are rejected, and an empty field is never zero. Changing an input to an invalid value removes stale posterior results while preserving valid observed data.

Observed-data charts contain only sample bars, without a theoretical generating density or PMF overlay. Continuous histograms keep density heights `count / (n * class_width)`. Their hover data carry the actual class interval and `count / n`; the first interval includes its lower endpoint and subsequent intervals are left-open/right-closed, following R's histogram convention. Discrete charts retain individual integer values without grouping; unobserved gaps are not expanded into huge arrays. Their bar heights are relative frequencies; hover rows are `[value_label, count / n, count]`, with the exact integer count calculated in R. Integer ticks adapt to the visible range. Legacy `theory_x`/`theory_y` fields remain in schema-2 exports for compatibility, but no presentation bindings reference them. Generating truth remains available in the posterior comparison cards and markers.

Keep the kernel LF-delimited in the working tree and published assets: webR evaluates it as a source string, which rejects embedded CR line endings even when native R sources the same file. Git attributes and the Python artifact check protect this boundary.

## Prior teaching conventions and marker presentation

The seven UI likelihoods are Bernoulli, Binomial, Geometric, Poisson, Normal, Exponential and Rayleigh. Gamma likelihood support remains internal for compatibility; Gamma prior families are unaffected. Distribution lessons distinguish the data distribution from the prior on its unknown parameter. Fixed numerical examples are illustrative and never populate controls or derive hyperparameters from the current sample.

Beta α and β are success/failure weights for the posterior-mean update, with mean α/(α+β) and concentration α+β. The density-exponent convention α−1, β−1 is identified separately. Binomial sums over n*m trials; Geometric counts failures before success and adds n successes plus sum(x) failures. Exponential Gamma(shape α, rate β) uses event weight and time exposure, with update (α+n, β+sum(x)); β has time units, not merely a number of subjects. Equivalent evidence need not be literal historical data and can be fractional.

For Rayleigh, σ is the distance scale while v=σ² is the coordinate variance/squared scale. With v~IG(α,β), the update is IG(α+n, β+sum(x²)/2). Thus β is half an equivalent sum of squared lengths, not the entire sum: interpreting α as prior measurement weight implies squared lengths totaling 2β, relative to the 1/v baseline. The transform Y=X²/2 is Exponential with mean v. This analogy must not be confused with E[v]=β/(α−1), existing only for α>1. Application examples explicitly state the Gaussian-component assumptions, including the noise-only MRI restriction. Sources are linked in the lesson details.

Marker colors and dash arrays are authored in Python and shared with the card swatches. Cards select a local marker kind; rendering attenuates other markers and draws the selected kind last at its unchanged value. Coincident estimates remain separate traces so each can be highlighted; multiple modes highlight together. No card selection changes R results, sample state, exported data or the navigation view. Selection is scoped to a panel/scenario, and undefined estimates have no selectable marker. Interval endpoints remain in cards only; the plot uses light-blue interval fill without boundary lines.

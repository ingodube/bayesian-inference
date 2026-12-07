# Validation and release record

## Automated gates

- Native R tests cover hand-calculated updates, Normal joint marginals, distribution equivalences, density normalization, credible mass, boundary modes, undefined moments, reference posterior propriety, Rayleigh transformation and preservation of sample prefixes.
- Cross-runtime checks use 40 seeded inference scenarios at n=10 and n=10,000 (every likelihood, each Normal mode and conjugate/reference priors), a Rayleigh scale transformation, two numerical-limit regressions and eight view-only cases. A separate 400-case stress matrix covers all ten sample sizes. Absolute tolerance is 1e-8 plus relative tolerance 1e-6. R version strings are intentionally excluded.
- Python verifies published kernel identity and SHA-256 hashes, Plotly trace designs and binding contracts.
- Node verifies chart binding without mutation of the Python definitions, missing prior curves, coincident estimator labels, support constraints, fixed relative heights, integer ticks, explicit decimal parsing and narrow-interval formatting.
- TypeScript checks and the production build must pass before deployment.

On Windows only, the Node parity runner copies the webR worker into ignored artifacts and fixes its absolute-path dynamic import to a file URL. This isolated adapter is necessary for webR 0.6.1 on Windows/Node and does not alter the shipped browser runtime or statistical code. Linux CI uses the original runtime.

## Browser acceptance

### Browser annotation corrections, 2026-12-02

Removed the opening `START WITH A MODEL` label and the `YOUR SIMULATED SAMPLE` label above observed data. Both observed chart templates now contain a single sample-bar trace, with no generating PMF/density. Discrete tooltips show the value, absolute frequency and relative frequency, with integer counts supplied by R. Continuous tooltips retain class intervals and relative frequencies. Posterior axes and tooltips read `Density`; the explanation of peak rescaling and probability areas sits below each chart, including both Normal marginals. Posterior truth cards/markers remain available for comparison.

Local production-browser checks exercised all eight likelihoods at n=100, all three Normal inference modes, and Rayleigh on σ² and σ. Every posterior panel used the new density label and had its scale note after the chart; no observed-data plot contained a scatter overlay. The four discrete tooltips were inspected directly: the first values showed counts 63 (Bernoulli), 3 (Binomial), 29 (Geometric) and 5 (Poisson), with matching percentages out of 100. A Normal histogram tooltip showed class `[-10, -5]` and relative frequency 3.00%. No browser console errors were observed.

Overview/Focus and zoom worked; JSON downloaded before and after navigation was byte-identical. Layouts were inspected at the default desktop width, 784×774 and 390×844; the narrow layouts had no horizontal page overflow, separated bottom legends/axis labels, and readable scale notes below the plots. Temporary viewport overrides were reset. This verifies desktop browser responsiveness, not physical-device touch behavior.

828 native R checks, the 400-scenario statistical audit, three Python artifact checks, 23 Node tests and the TypeScript/production build passed. The native regressions include manually specified absolute/relative frequencies for all four discrete models and an unobserved Bernoulli outcome; the Node stress check verifies sample-only chart binding and exact count/proportion consistency across all 400 scenarios.

Native R/webR parity also passed: 51 main cases with 699,864 numeric comparisons and 400 stress cases with 5,388,353 comparisons, at the existing absolute/relative tolerances.

### Deployment cache regression, 2026-12-02

The first visit after pushing the dashboard revision still served commit `b715b19` while the `b3cd61f` Actions run was deploying. After that run succeeded, reloading obtained the new JavaScript bundle, but generating a Bernoulli sample caused `Cannot read properties of undefined (reading 'data')` in the figure binder and a blank page. The new discrete chart template was unavailable in the loaded presentation definitions, consistent with stale unversioned JSON held by the browser. GitHub Pages advertises a 600-second cache lifetime for these files.

Vite now embeds the Python manifest; chart JSON and the R kernel use SHA-256 query versions and must match both the recorded byte length and digest before use. Presentation-loading failures remain visible with a reload action, including before selecting a model. This closes the boundary that previously allowed incompatible chart definitions to reach React rendering.

Three loader regressions cover content-specific requests, stale content with the same byte length, truncated files and HTTP failures. All 22 Node tests, three Python artifact checks and TypeScript/production build passed. A local production-browser run generated n=10,000 Bernoulli observations, Beta(2,3) posterior cards and both Overview/Focus views without console errors. The R kernel and posterior formulas are unchanged; the deployment workflow repeats the full native/statistical parity gates before publication.

For future releases, wait for both Actions jobs to succeed and verify the published manifest commit before opening/reloading the dashboard. Test a sample in the existing browser session to catch cache transitions; a clean preview alone does not establish upgrade behavior.

### Dashboard revision, 2026-11-27

Implemented the requested sample sizes, inference-mode restrictions, blank native hyperparameters, mathematical notation, distribution lessons, relative-height curves, support-constrained Overview/Focus navigation, estimator and interval cards, histogram tooltips, and author portrait/links. The initial interface remains empty and entirely English. Curves are reevaluated by R across the visible domain; statistical outputs and exported experiments remain separate from view state.

Automated results for this revision:

- 819 native R checks passed, including old seeded-prefix compatibility, all ten sample sizes, relative-height normalization, singular boundaries, support, view-only RNG invariance and histogram frequencies.
- 400 native stress scenarios passed with zero failures.
- 51 native R/webR cases passed with 699,750 numeric comparisons; the separate 400-case stress parity passed with 5,385,121 comparisons.
- Three Python artifact checks, 19 Node tests, TypeScript checking and the production build passed.
- The production build reports a 1.63 MB minified JavaScript chunk (about 539 KB gzip), above Vite's configured 1.5 MB warning threshold. This warning does not fail the build; physical-device loading and memory remain unverified.
- Python artifacts match the LF-delimited R kernel and manifest hashes. The CI upload now retains both parity reports rather than overwriting the main report with stress results.

Browser checks used the production build at `/bayesian-inference/` on localhost. All eight likelihoods produced posteriors; Bernoulli, Gamma and joint Normal were exercised with n=10,000, and the other five with n=10. Rayleigh rendered both σ² and σ. Normal showed only its three valid inference modes and independent marginal views. Blank priors withheld summaries/results; a comma-decimal input displayed an error and removed stale posterior output. Prior/credible-level changes preserved observed sample summaries. A JSON download before and after navigation was byte-identical.

Bernoulli displayed only integer observed-data ticks and retained posterior support [0,1] under keyboard/zoom controls. Gamma navigation remained nonnegative, disclosed its singular prior peak, and supported focus/zoom with an improper reference prior and no prior curve. The continuous histogram showed `Class: (1, 1.2]` and `Relative frequency: 3.65%` on the inspected Gamma bar. Clicking an active Overview preset restored the overview after zooming. Reset returned to the empty opening state. The supplied author portrait rendered and both profile links had the supplied destinations. No browser console errors were observed; webR's expected PostMessage-channel warning remained.

Responsive checks at 390, 768 and 1,440 px found no horizontal page overflow. At 390 px, posterior axis ticks, axis title and wrapped bottom legends occupied separate regions; estimator/interval cards remained readable and navigation targets were at least 44×44 px. Wide layouts also kept legends below the plot. These checks use a desktop browser with viewport overrides, not physical devices; no claim is made about Android/iOS performance or multitouch arbitration. Temporary viewport overrides were reset after verification.

This record covers the local implementation and production build. Publication to GitHub Pages was not performed as part of this revision.

### Earlier acceptance records

Touch navigation is specified in [chart-navigation.md](chart-navigation.md). Controller simulations cover pan/pinch anchoring, zoom bounds, tap threshold, one/two/one contact transitions, extra contacts, momentum decay/interruption, reduced motion, cancellation, reset, independent panels and serialized/coalesced updates. These tests do not simulate a physical browser's touch arbitration.

Implementation verification (2026-11-17): 14 Node tests, two Python artifact checks and the TypeScript/production build passed. Desktop browser checks exercised Normal joint marginals with a prior location of -100, Bernoulli with 20 failures and Jeffreys prior, Poisson at n=2,500 and Rayleigh at n=2,500 on both sigma² and sigma. Zoom buttons, arrow-key pan, reset and focused/expanded changes worked independently per panel, without console errors. The observed-data zoom survived a prior change. JSON exported before/after navigation was byte-identical, and observations agreed across the prior change. At 390 px (375 px content), all navigation targets were at least 44x44 px, page width did not overflow, and computed touch-action was `none` only on the drawing surface; legends and containers remained `auto`. A 390→844 px orientation check preserved the Rayleigh zoom (horizontal span approximately 0.09885, 80% of its original span). These are desktop/browser-controller checks, not physical Android/iOS multitouch results.

Check empty opening; required knowledge declaration; sample generation; correct compatible prior; posterior rendering; fixed observations across prior/level changes; prefix stability across n changes; Normal modes; Rayleigh transformation; reference priors; downloads; reset and reload. Check keyboard operation and widths 1440, 768 and 390 px. Validate the production build on the actual project subpath and verify same-origin runtime resources.

Initial implementation verification (2026-11-16): 83 native statistical checks passed; 21 native R/webR cases passed with 175,751 numeric comparisons; two Python artifact checks and three JavaScript presentation/scheduling checks passed. In-browser runs at n=2,500 succeeded for all eight likelihoods and all three Normal modes. The joint Normal displayed two marginal panels; changing its prior location and credible level preserved the sample summaries. Reference-prior rendering, all-known mode, empty reset and downloads were verified. Exported JSON and CSV contained identical 2,500-observation samples and agreed with independently recomputed sample mean/variance. Responsive checks at 1440 px and 390 px (375 px content area after the scrollbar) found no horizontal page overflow. These are desktop-browser checks, not physical-device results.

### Visual and teaching revision, 2026-12-07

Removed credible-limit marker traces, retained exact interval cards and added light-blue interval shading. Four distinct Python-authored colors/dash arrays now appear in marker lines and card swatches. Each card toggles its marker highlight; coincident estimates retain their values and multiple modes share highlighting. Gamma is absent from the UI likelihood selector while internal compatibility and Gamma priors remain. Prior interpretations/examples/sources, author credentials/quotation and the bottom reset button were updated.

Local production-browser checks exercised all seven visible likelihoods at n=100, all three Normal modes and both Rayleigh scales. Each posterior had the expected seven drawing traces, no credible-limit lines, and a Density axis. Card clicks and Enter/Space toggled selection; focus/zoom retained the displayed ticks. Joint Normal panels held independent selections. The two JSON downloads before/after highlighting and navigation were byte-identical. The bottom reset returned to an empty experiment, scrolled to the top and focused the likelihood selector. No console errors or KaTeX errors were observed.

Visual inspection used the normal 784-pixel in-app viewport, 1440×1000 and 390×844 overrides. Cards, legends, interval fill, lower footnotes and author credentials/quotation were inspected. The 390-pixel view had 375-pixel content and scroll widths, with no horizontal page overflow; card targets exceeded 44 pixels and footnotes followed each chart. Author/profile links and bottom reset remained readable. Temporary viewport overrides were reset. These are desktop browser viewport checks, not physical Android/iOS tests.

All six fixed teaching examples (Bernoulli, Binomial, Geometric, Poisson, Exponential and Rayleigh) were checked against `posterior_models` in native R. Native validation passed 828 checks and 400 stress scenarios with zero failures. Native R/webR parity passed 51 main cases (699,864 numeric comparisons) and 400 stress cases (5,388,353 comparisons). Three Python artifact checks, 24 Node tests, TypeScript and the production build passed. Node regressions cover absent interval lines, coincident markers without offsets, highlight ordering/opacity, multiple modes and undefined estimates. The existing approximately 1.64 MB minified bundle warning remains nonfatal.

### Opening copy and shared controls, 2026-12-07

Applied the browser annotations across all visible likelihoods: removed the header repository link, introductory eyebrow, coding/device note, control section numerals and distribution lesson eyebrow. The H1 now reads “An interactive introduction to Bayesian inference”. The opening text explains that the likelihood fixes the observed data and compares parameter values, and combines with the prior to form the posterior. The seed is a permanently visible labeled field alongside sample size. Support expressions render with KaTeX/MathML, and PMF/PDF labels use the same computed font family, 14-pixel size and color as the preceding lesson text. The support layout targets only its direct explanatory span, leaving nested KaTeX spans intact.

The production preview was inspected at desktop size, 778×774 (the annotated layout) and 390×844. All seven likelihood lessons had rendered mathematical support, no KaTeX errors, visible seed controls and unnumbered section headings. The 390-pixel view had equal 375-pixel content/scroll widths. Editing the seed to 4321 generated the matching observed-data metadata; a fractional seed was rejected and disabled generation. Bernoulli sample generation and Beta posterior rendering worked after the control changes, as did reset to the empty opening state. There were no console errors. Temporary viewport overrides were reset; physical-device validation remains pending.

All 24 Node tests, three Python artifact checks, TypeScript and the production build passed. The R kernel, posterior schemas and calculations are unchanged; the publication workflow repeats its native R and R/webR gates.

## Real-device release gate

The earlier [functional stress audit](audit-2026-11-16.md) records 200 scenarios, deliberate prior conflicts, graphical regressions, numerical-limit handling and native/webR parity. The current suite expands this to 400 scenarios and remains a deployment gate.

Physical Android Chrome and iOS Safari performance/memory checks are **pending until executed on those devices**. A desktop browser narrowed to 390 px validates responsive layout only. Do not describe emulation or desktop webR timings as real-device validation.

Physical Android/iOS multitouch acceptance for the navigation is also pending. The November 17 desktop orientation regression corrected a wrapped legend overlapping the curve through explicit height and serialized resizing. The November 27 revision moves posterior legends below the plot with dedicated responsive margins; see the current acceptance record above. Native mouse dragging remains supported.

Record device, OS/browser version, cold-load time, n=10,000 update time, memory if observable, touch scrolling, layout, and pass/fail for all likelihoods. The initial webR download is substantially larger than a typical static page; lazy filesystem files remain on the same origin. A calculation timeout offers a worker restart and never silently switches to another inference implementation.

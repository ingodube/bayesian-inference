# Bayesian Prior Lab statistical kernel. Runtime dependencies: base and stats only.
# Gamma: shape/rate. Inverse-Gamma: b^a/Gamma(a) v^(-a-1) exp(-b/v).
scalar <- function(x, name, lower=-Inf, upper=Inf, integer=FALSE) {
  if (!is.numeric(x) || length(x)!=1L || !is.finite(x) || x<lower || x>upper ||
      (integer && x!=floor(x))) stop(paste("Invalid", name), call.=FALSE)
  as.numeric(x)
}
positive <- function(x, name) { x <- scalar(x,name); if(x<=0) stop(paste(name,"must be positive"),call.=FALSE); x }
sample_sizes <- c(10,20,30,100,200,500,1000,2500,5000,10000)
distribution <- function(type, a=NA_real_, b=NA_real_, m=0, v=1, df=NA_real_) list(type=type,a=a,b=b,m=m,v=v,df=df)
dq <- function(d,p) switch(d$type,
  beta=qbeta(p,d$a,d$b), gamma=qgamma(p,d$a,rate=d$b),
  ig=1/qgamma(1-p,d$a,rate=d$b), sqrtig=sqrt(1/qgamma(1-p,d$a,rate=d$b)),
  normal=qnorm(p,d$m,sqrt(d$v)), student=d$m+sqrt(d$v)*qt(p,d$df))
dd <- function(d,x) switch(d$type,
  beta=dbeta(x,d$a,d$b), gamma=dgamma(x,d$a,rate=d$b),
  ig=exp(d$a*log(d$b)-lgamma(d$a)-(d$a+1)*log(x)-d$b/x),
  sqrtig=exp(log(2)+d$a*log(d$b)-lgamma(d$a)-(2*d$a+1)*log(x)-d$b/x^2),
  normal=dnorm(x,d$m,sqrt(d$v)), student=dt((x-d$m)/sqrt(d$v),d$df)/sqrt(d$v))
moment <- function(value, status="finite", reason="") {
  if(is.infinite(value)) return(list(value=NULL,status="numerical_limit",reason="The value exceeds numerical precision."))
  if(!is.finite(value)) return(list(value=NULL,status="undefined",reason=reason))
  list(value=value,status=status,reason="")
}
summarize_distribution <- function(d,level,strict=TRUE) {
  mean <- switch(d$type,beta=d$a/(d$a+d$b),gamma=d$a/d$b,
    ig=if(d$a>1) d$b/(d$a-1) else NA_real_,
    sqrtig=if(d$a>0.5) exp(0.5*log(d$b)+lgamma(d$a-0.5)-lgamma(d$a)) else NA_real_,
    normal=d$m,student=if(d$df>1) d$m else NA_real_)
  variance <- switch(d$type,beta=d$a*d$b/((d$a+d$b)^2*(d$a+d$b+1)),gamma=d$a/d$b^2,
    ig=if(d$a>2) d$b^2/((d$a-1)^2*(d$a-2)) else NA_real_,
    sqrtig=if(d$a>1) d$b/(d$a-1)-mean^2 else NA_real_,normal=d$v,
    student=if(d$df>2) d$v*d$df/(d$df-2) else NA_real_)
  mode_status <- "finite"; modes <- numeric()
  if(d$type=="beta") {
    if(d$a==1 && d$b==1) mode_status <- "all_values"
    else if(d$a<1 && d$b<1) { modes<-c(0,1); mode_status<-"boundary_multiple" }
    else if(d$a<=1) {modes<-0;mode_status<-"boundary"}
    else if(d$b<=1) {modes<-1;mode_status<-"boundary"}
    else modes<-(d$a-1)/(d$a+d$b-2)
  } else if(d$type=="gamma") {
    modes<-max(0,(d$a-1)/d$b); if(d$a<=1) mode_status<-"boundary"
  } else modes<-switch(d$type,ig=d$b/(d$a+1),sqrtig=sqrt(2*d$b/(2*d$a+1)),normal=d$m,student=d$m)
  ci<-dq(d,c((1-level)/2,(1+level)/2))
  if(strict && any(!is.finite(ci)))stop("Credible limits exceed numerical precision. Use less extreme hyperparameters.")
  list(mean=moment(mean,reason="The mean does not exist for these parameters."),
       median=moment(dq(d,0.5)),variance=moment(variance,reason="The variance is not finite for these parameters."),
       mode=list(values=unname(modes),status=mode_status),interval=list(lower=ci[1],upper=ci[2],width=diff(ci),level=level,method="equal_tailed",status=if(all(is.finite(ci)))"finite" else "numerical_limit"))
}
parameter_support <- function(d) list(lower=if(d$type %in% c("normal","student"))NULL else 0,
                                     upper=if(d$type=="beta")1 else NULL)
log_density <- function(d,x) {
  if(d$type %in% c("ig","sqrtig")) {
    y<-rep(-Inf,length(x));i<-x>0;z<-x[i]
    y[i]<-if(d$type=="ig")d$a*log(d$b)-lgamma(d$a)-(d$a+1)*log(z)-d$b/z else
      log(2)+d$a*log(d$b)-lgamma(d$a)-(2*d$a+1)*log(z)-d$b/z^2
    return(y)
  }
  switch(d$type,beta=dbeta(x,d$a,d$b,log=TRUE),gamma=dgamma(x,d$a,rate=d$b,log=TRUE),
    normal=dnorm(x,d$m,sqrt(d$v),log=TRUE),student=dt((x-d$m)/sqrt(d$v),d$df,log=TRUE)-log(d$v)/2)
}
plot_range <- function(values,d,padding=TRUE) {
  values<-values[is.finite(values)]; bounds<-range(values)
  if(length(values)<2 || !is.finite(diff(bounds)) || diff(bounds)<=0) stop("Plot range exceeds numerical precision.")
  if(padding)bounds<-bounds+c(-1,1)*diff(bounds)*.05
  support<-parameter_support(d)
  if(!is.null(support$lower))bounds[1]<-max(bounds[1],support$lower)
  if(!is.null(support$upper))bounds[2]<-min(bounds[2],support$upper)
  unname(bounds)
}
curve <- function(d, extra=numeric(), viewport=NULL) {
  if(is.null(viewport))viewport<-plot_range(c(dq(d,c(.001,.999)),extra),d)
  q<-dq(d,seq(.0005,.9995,length.out=401)); q<-q[is.finite(q)&q>=viewport[1]&q<=viewport[2]]
  modes<-summarize_distribution(d,.95,strict=FALSE)$mode$values
  x<-sort(unique(c(viewport,seq(viewport[1],viewport[2],length.out=801),q,modes,extra)))
  x<-x[is.finite(x)&x>=viewport[1]&x<=viewport[2]]
  # Infinite boundary peaks are displayed only on a finite interior segment.
  # A deterministic 1/2048 viewport inset prevents machine-epsilon samples dominating the drawing.
  singular_left<-(d$type=="beta" || d$type=="gamma") && d$a<1
  singular_right<-d$type=="beta" && d$b<1
  inset<-diff(viewport)/2048
  if(singular_left && viewport[1]==0)x<-x[x>=inset]
  if(singular_right && viewport[2]==1)x<-x[x<=1-inset]
  ly<-log_density(d,x);ok<-!is.na(ly)&ly!=Inf;x<-x[ok];ly<-ly[ok]
  singular<-singular_left || singular_right
  peak<-if(singular)max(ly) else max(log_density(d,if(length(modes))modes else .5))
  relative<-if(is.finite(peak))exp(pmin(0,ly-peak)) else rep(0,length(ly))
  y<-exp(ly);y[!is.finite(y)]<-NA_real_
  list(x=unname(x),y=unname(y),relative_y=unname(relative),
       normalization=list(kind=if(singular)"visible_finite_peak" else "distribution_peak",log_height=if(is.finite(peak))peak else NULL),
       note=if(singular)"This curve diverges at a support boundary. Its finite visible segment is scaled to 1; that reference changes with the view. The infinite endpoint is omitted." else "")
}
# Presentation-only reevaluation: no RNG, observations, or posterior updates.
plot_curves <- function(r) {
  d<-r$posterior
  if(!is_proper(d))stop("A proper posterior is required for plotting.")
  viewport<-unlist(r$range,use.names=FALSE)
  if(length(viewport)!=2 || any(!is.finite(viewport)) || !is.finite(diff(viewport)) || diff(viewport)<=0)stop("Invalid plot range.")
  support<-parameter_support(d)
  if((!is.null(support$lower)&&viewport[1]<support$lower)||(!is.null(support$upper)&&viewport[2]>support$upper))stop("Plot range is outside the parameter support.")
  extra<-c(r$interval$lower,r$interval$upper)
  pc<-curve(d,extra,viewport)
  prior<-if(is.null(r$prior))NULL else curve(r$prior,c(extra,pc$x),viewport)
  if(!is.null(prior))pc<-curve(d,c(extra,prior$x),viewport)
  mask<-pc$x>=r$interval$lower & pc$x<=r$interval$upper
  list(curve=pc,prior_curve=prior,shade=list(x=pc$x[mask],y=pc$y[mask],relative_y=pc$relative_y[mask]),range=unname(viewport))
}
simulate <- function(model,g,seed) {
  RNGkind("Mersenne-Twister","Inversion","Rejection"); set.seed(seed)
  switch(model,bernoulli=rbinom(10000,1,g$p),binomial=rbinom(10000,g$m,g$p),
    geometric=rgeom(10000,g$p),poisson=rpois(10000,g$rate),normal=rnorm(10000,g$mean,sqrt(g$variance)),
    exponential=rexp(10000,g$rate),gamma=rgamma(10000,g$shape,rate=g$rate),
    rayleigh=sqrt(-2*g$scale^2*log1p(-runif(10000))))
}
validate_request <- function(r) {
  if(!r$model %in% c("bernoulli","binomial","geometric","poisson","normal","exponential","gamma","rayleigh")) stop("Choose a valid likelihood.")
  scalar(r$n,"sample size",10,10000,TRUE); if(!r$n %in% sample_sizes) stop("Unsupported sample size.")
  scalar(r$seed,"seed",0,2147483646,TRUE); scalar(r$level,"credible level",0.50,0.99)
  g<-r$gen
  if(r$model %in% c("bernoulli","binomial","geometric")) {
    scalar(g$p,"generating probability",0,1); if(r$model=="geometric" && g$p==0) stop("Geometric probability must be positive.")
  }
  if(r$model=="binomial") scalar(g$m,"trials per observation",1,100000,TRUE)
  if(r$model %in% c("poisson","exponential","gamma")) positive(g$rate,"Generating rate")
  if(r$model=="gamma") positive(g$shape,"Known shape")
  if(r$model=="rayleigh") positive(g$scale,"Generating scale")
  if(r$model=="normal") {scalar(g$mean,"generating mean");positive(g$variance,"Generating variance")}
  if(r$model=="normal" && !r$mode %in% c("mean","variance","both")) stop("Declare which Normal parameters are known.")
  if(r$model!="normal" && !identical(r$mode,"unknown")) stop("This model requires an unknown inference parameter.")
  invisible(r)
}
observed_plot <- function(model,g,x) {
  discrete<-model %in% c("bernoulli","binomial","geometric","poisson")
  if(discrete) {
    bx<-sort(unique(c(x,if(model=="bernoulli")0:1 else numeric())))
    counts<-tabulate(match(x,bx),length(bx));by<-counts/length(x);widths<-rep(.82,length(bx))
    upper<-switch(model,bernoulli=1,binomial=g$m,geometric=qgeom(.999,g$p),poisson=qpois(.999,g$rate))
    lower<-if(model=="poisson")qpois(.001,g$rate) else 0
    tx<-if(upper-lower<=150)seq(lower,upper) else sort(unique(c(bx,floor(seq(min(c(lower,x)),max(c(upper,x)),length.out=301)))))
    ty<-switch(model,bernoulli=dbinom(tx,1,g$p),binomial=dbinom(tx,g$m,g$p),geometric=dgeom(tx,g$p),poisson=dpois(tx,g$rate))
    hover<-lapply(seq_along(bx),function(i)list(format(bx[i],scientific=FALSE,trim=TRUE),by[i],counts[i]))
    note<-"Bars show the relative frequency of each observed integer value. Hover for its absolute and relative frequency."
  } else {
    h<-hist(x,breaks="FD",plot=FALSE);bx<-h$mids;by<-h$density;widths<-diff(h$breaks)
    tx<-seq(min(h$breaks),max(h$breaks),length.out=501)
    ty<-switch(model,normal=dnorm(tx,g$mean,sqrt(g$variance)),exponential=dexp(tx,g$rate),gamma=dgamma(tx,g$shape,rate=g$rate),rayleigh=ifelse(tx>=0,tx/g$scale^2*exp(-tx^2/(2*g$scale^2)),0))
    hover<-lapply(seq_along(bx),function(i)list(paste0(if(i==1)"[" else "(",format(h$breaks[i],digits=8,trim=TRUE),", ",format(h$breaks[i+1],digits=8,trim=TRUE),"]"),h$counts[i]/length(x)))
    note<-"Bar area is relative frequency; bar height is density (frequency divided by class width). Hover for the class interval and its relative frequency."
  }
  good<-is.finite(ty)
  list(x=unname(bx),y=unname(by),width=unname(widths),hover=hover,theory_x=unname(tx[good]),theory_y=unname(ty[good]),discrete=discrete,note=note)
}
posterior_models <- function(r,x) {
  n<-length(x);S<-sum(x);g<-r$gen;h<-r$prior;ref<-identical(h$family,"reference");p<-NULL;post<-NULL
  if(!h$family %in% c("reference","conjugate")) stop("Choose a compatible prior.")
  if(!ref) {
    if(r$model=="normal" && r$mode=="mean") {scalar(h$m,"prior mean");positive(h$v,"Prior variance")}
    else {positive(h$a,"Prior shape a");positive(h$b,"Prior rate or scale b")}
    if(r$model=="normal" && r$mode=="both") {scalar(h$m,"prior location");positive(h$k,"Prior strength kappa")}
  }
  a<-if(ref) 0 else h$a;b<-if(ref) 0 else h$b
  target<-"";truth<-0;prior_note<-"";formula<-""
  if(r$model %in% c("bernoulli","binomial","geometric")) {
    if(ref) {a<-if(r$model=="geometric") 0 else 0.5;b<-0.5}
    post<-if(r$model=="geometric") distribution("beta",a+n,b+S) else distribution("beta",a+S,b+n*(if(r$model=="binomial")g$m else 1)-S)
    if(!ref || r$model!="geometric") p<-distribution("beta",a,b)
    target<-"Success probability p";truth<-g$p
    formula<-if(r$model=="geometric") "a' = a + n; b' = b + sum(x)" else "a' = a + successes; b' = b + failures"
    if(ref) prior_note<-if(r$model=="geometric") "Improper Jeffreys reference: p^(-1) (1-p)^(-1/2). No normalized prior density." else "Jeffreys prior: Beta(1/2, 1/2), a proper distribution."
  } else if(r$model %in% c("poisson","exponential","gamma")) {
    if(ref && r$model=="poisson") a<-0.5
    post<-if(r$model=="poisson") distribution("gamma",a+S,b+n) else distribution("gamma",a+n*(if(r$model=="gamma")g$shape else 1),b+S)
    if(!ref)p<-distribution("gamma",a,b)
    target<-"Rate lambda";truth<-g$rate
    formula<-if(r$model=="poisson") "a' = a + sum(x); b' = b + n" else if(r$model=="gamma") "a' = a + n*k; b' = b + sum(x)" else "a' = a + n; b' = b + sum(x)"
    if(ref) prior_note<-if(r$model=="poisson") "Improper Jeffreys reference: lambda^(-1/2). No normalized prior density." else "Improper reference: 1/lambda. No normalized prior density."
  } else if(r$model=="rayleigh") {
    post<-distribution("ig",a+n,b+sum(x^2)/2);if(!ref)p<-distribution("ig",a,b)
    if(identical(r$scale,"sigma")) {post$type<-"sqrtig";if(!is.null(p))p$type<-"sqrtig"}
    target<-if(post$type=="sqrtig") "Rayleigh scale sigma" else "Squared Rayleigh scale sigma^2"
    truth<-if(post$type=="sqrtig")g$scale else g$scale^2
    formula<-"a' = a + n; b' = b + sum(x^2)/2, on sigma^2"
    if(ref)prior_note<-"Improper reference on v = sigma^2: 1/v. No normalized prior density."
  } else if(r$mode=="mean") {
    vn<-if(ref)g$variance/n else 1/(1/h$v+n/g$variance)
    mn<-if(ref)mean(x) else vn*(h$m/h$v+sum(x)/g$variance)
    post<-distribution("normal",m=mn,v=vn);if(!ref)p<-distribution("normal",m=h$m,v=h$v)
    target<-"Normal mean mu";truth<-g$mean;formula<-"V' = 1/(1/V0 + n/sigma^2); m' = V'*(m0/V0 + sum(x)/sigma^2)"
    if(ref)prior_note<-"Improper flat reference for mu. No normalized prior density."
  } else if(r$mode=="variance") {
    post<-distribution("ig",a+n/2,b+sum((x-g$mean)^2)/2);if(!ref)p<-distribution("ig",a,b)
    target<-"Normal variance sigma^2";truth<-g$variance;formula<-"a' = a + n/2; b' = b + sum((x-mu)^2)/2"
    if(ref)prior_note<-"Improper reference for v = sigma^2: 1/v. No normalized prior density."
  } else {
    if(ref) {an<-(n-1)/2;bn<-sum((x-mean(x))^2)/2;kn<-n;mn<-mean(x)}
    else {kn<-h$k+n;mn<-(h$k*h$m+S)/kn;an<-a+n/2;bn<-b+sum((x-mean(x))^2)/2+h$k*n/(2*kn)*(mean(x)-h$m)^2}
    pd<-distribution("ig",an,bn)
    md<-distribution("student",m=mn,v=bn/(an*kn),df=2*an)
    pp<-if(ref)NULL else distribution("ig",a,b)
    pm<-if(ref)NULL else distribution("student",m=h$m,v=b/(a*h$k),df=2*a)
    note<-if(ref) "Improper joint reference p(mu,v) proportional to 1/v; this is not joint Jeffreys. No normalized prior marginals." else "A joint Normal-Inverse-Gamma prior; mu and variance are not independent. Intervals below are marginal, not a joint credible region."
    return(list(items=list(list(prior=pm,posterior=md,target="Normal mean mu",truth=g$mean),list(prior=pp,posterior=pd,target="Normal variance sigma^2",truth=g$variance)),note=note,formula=if(ref) "Reference p(mu,v) proportional to 1/v: v|x ~ IG((n-1)/2, SSE/2); mu|x ~ t(n-1, xbar, s/sqrt(n))" else "k' = k+n; m' = (k*m0+n*xbar)/k'; a' = a+n/2; b' = b+SSE/2+k*n*(xbar-m0)^2/(2*k')"))
  }
  list(items=list(list(prior=p,posterior=post,target=target,truth=truth)),note=prior_note,formula=formula)
}
is_proper <- function(d) {
  if(d$type %in% c("beta","gamma","ig","sqrtig")) return(is.finite(d$a)&&is.finite(d$b)&&d$a>0&&d$b>0)
  is.finite(d$v)&&d$v>0&&(d$type!="student"||d$df>0)
}
run_request <- function(r, observations=NULL) {
  validate_request(r)
  sequence<-if(is.null(observations)) simulate(r$model,r$gen,r$seed) else observations
  if(length(sequence)<r$n || any(!is.finite(sequence)))stop("Simulation exceeded numerical limits. Use less extreme parameters.")
  x<-sequence[seq_len(r$n)]
  if(any(!is.finite(c(mean(x),var(x),sum(x),sum(x^2)))))stop("Sample summaries exceed numerical precision. Use less extreme generating parameters.")
  result<-list(schema_version=2,request=r,sample=list(values=unname(x),n=length(x),mean=mean(x),variance=var(x),sum=sum(x),sum_squares=sum(x^2),rng="Mersenne-Twister / Inversion / Rejection",r_version=as.character(getRversion())),observed=observed_plot(r$model,r$gen,x),panels=list(),note="",formula="",status="sample")
  if(is.null(r$prior) || identical(r$prior$family,""))return(result)
  mods<-posterior_models(r,x)
  if(!all(vapply(mods$items,function(z)is_proper(z$posterior),logical(1)))) {
    result$status<-"improper";result$note<-"This reference prior and these data do not produce a proper posterior. Estimates and credible intervals are unavailable.";return(result)
  }
  result$panels<-lapply(mods$items,function(z) {
    summary<-summarize_distribution(z$posterior,r$level)
    bounds<-plot_range(c(dq(z$posterior,c(.001,.999)),summary$interval$lower,summary$interval$upper),z$posterior)
    prior_summary<-if(is.null(z$prior))NULL else summarize_distribution(z$prior,r$level,strict=FALSE)
    prior_bounds<-if(is.null(z$prior))numeric() else dq(z$prior,c(.001,.999))
    plot_note<-if(any(!is.finite(prior_bounds)))"The prior has tails beyond numerical plotting precision. The posterior remains valid; unavailable prior limits are marked below." else ""
    expanded<-if(z$posterior$type=="beta")c(0,1) else plot_range(c(bounds,prior_bounds[is.finite(prior_bounds)],z$truth),z$posterior)
    curves<-plot_curves(list(posterior=z$posterior,prior=z$prior,interval=summary$interval,range=expanded))
    c(list(target=math_symbols(z$target),truth=z$truth,posterior=z$posterior,prior=z$prior,summary=summary,prior_summary=prior_summary,
      prior_concentration=if(!is.null(z$prior)&&z$prior$type=="beta")z$prior$a+z$prior$b else NULL,
      support=parameter_support(z$posterior),focus=bounds,expanded=expanded,plot_note=plot_note,
      boundary_note=if(z$posterior$type %in% c("beta","gamma"))"Boundary modes may be limiting maxima." else ""),curves)

  })
  result$status<-"posterior";result$note<-math_symbols(mods$note);result$formula<-formula_symbols(mods$formula);result
}
# Small JSON encoder keeps the browser engine free of downloaded R packages.
# Only engine-created lists, numeric vectors, booleans and strings are serialized.
encode_json <- function(x) {
  quote_string<-function(s) {
    s<-gsub("\\", "\\\\",s,fixed=TRUE);s<-gsub('"','\\"',s,fixed=TRUE)
    s<-gsub("\n","\\n",s,fixed=TRUE);s<-gsub("\r","\\r",s,fixed=TRUE);s<-gsub("\t","\\t",s,fixed=TRUE)
    paste0('"',s,'"')
  }
  if(is.null(x))return("null")
  if(is.list(x)) {
    if(!is.null(names(x))) return(paste0("{",paste(paste0(vapply(names(x),quote_string,character(1)),":",vapply(x,encode_json,character(1))),collapse=","),"}"))
    return(paste0("[",paste(vapply(x,encode_json,character(1)),collapse=","),"]"))
  }
  if(length(x)!=1L)return(paste0("[",paste(vapply(as.list(x),encode_json,character(1)),collapse=","),"]"))
  if(is.na(x))return("null")
  if(is.character(x))return(quote_string(x))
  if(is.logical(x))return(if(x)"true" else "false")
  if(!is.finite(x))return("null")
  sprintf("%.17g",x)
}
run_json <- function(request) tryCatch(encode_json(run_request(request)),error=function(e)encode_json(list(status="error",message=conditionMessage(e))))

math_symbols <- function(s) {
  for(pair in list(c("sigma^2","σ²"),c("sigma","σ"),c("lambda","λ"),c("mu","μ"),c("kappa","κ")))s<-gsub(pair[1],pair[2],s,fixed=TRUE)
  s
}
formula_symbols <- function(s) {
  s<-math_symbols(s)
  s<-gsub("\\ba\\b","α",s);s<-gsub("\\bb\\b","β",s)
  s
}
plot_json <- function(request) tryCatch(encode_json(plot_curves(request)),error=function(e)encode_json(list(status="error",message=conditionMessage(e))))

source("research-pipeline/engine.R")
count<-0
check<-function(value,label){if(!isTRUE(value))stop(label);count<<-count+1}
near<-function(a,b,label,tol=1e-8)check(isTRUE(all.equal(a,b,tolerance=tol,check.attributes=FALSE)),label)
req<-function(model="bernoulli",mode="unknown",family="conjugate",n=20)list(model=model,mode=mode,n=n,seed=2026,level=.95,scale="variance",gen=list(p=.4,m=10,rate=2,shape=3,mean=5,variance=30,scale=2),prior=list(family=family,a=2,b=3,m=0,v=10,k=1))
x<-c(rep(1,6),rep(0,14));r<-run_request(req(),x);p<-r$panels[[1]]$posterior
near(c(p$a,p$b),c(8,17),"Beta-Bernoulli update")
b<-req("binomial");b$gen$m<-1;near(run_request(b,x)$panels[[1]]$summary$mean$value,r$panels[[1]]$summary$mean$value,"Bernoulli equals binomial m=1")
x<-seq(.1,2,length.out=20)
e<-req("exponential");g<-req("gamma");g$gen$shape<-1
near(run_request(e,x)$panels[[1]]$posterior,run_request(g,x)$panels[[1]]$posterior,"Exponential equals gamma shape 1")
near(run_request(req("geometric"),rep(2,20))$panels[[1]]$posterior$a,22,"Geometric successes count observations")
near(run_request(req("geometric"),rep(2,20))$panels[[1]]$posterior$b,43,"Geometric failures sum")
near(run_request(req("poisson"),rep(3,20))$panels[[1]]$posterior$a,62,"Poisson update")
near(run_request(req("rayleigh"),x)$panels[[1]]$posterior$b,3+sum(x^2)/2,"Rayleigh factor 1/2")
normal<-req("normal","mean");z<-run_request(normal,rep(4,20))$panels[[1]]
near(z$posterior$v,1/(.1+20/30),"Normal known variance")
normal$mode<-"variance";z<-run_request(normal,rep(4,20))$panels[[1]]
near(c(z$posterior$a,z$posterior$b),c(12,13),"Normal known mean")
normal$mode<-"both";z<-run_request(normal,seq(1,20))$panels
near(z[[1]]$posterior$m,210/21,"NIG mean")
near(z[[2]]$posterior$a,12,"NIG variance shape")
near(z[[2]]$posterior$b,3+sum((seq(1,20)-10.5)^2)/2+20/42*10.5^2,"NIG scale")
for(model in c("bernoulli","binomial","geometric","poisson","normal","exponential","gamma","rayleigh")){
 for(reference in c(FALSE,TRUE)){
  q<-req(model,if(model=="normal")"both" else "unknown",if(reference)"reference" else "conjugate")
  out<-run_request(q);check(out$status=="posterior",paste(model,reference,"proper"))
  for(panel in out$panels){d<-panel$posterior;ci<-panel$summary$interval
   cdf<-function(t)switch(d$type,beta=pbeta(t,d$a,d$b),gamma=pgamma(t,d$a,rate=d$b),ig=1-pgamma(1/t,d$a,rate=d$b),student=pt((t-d$m)/sqrt(d$v),d$df),normal=pnorm(t,d$m,sqrt(d$v)))
   near(cdf(ci$upper)-cdf(ci$lower),.95,paste(model,"interval mass"))
   near(integrate(function(t)dd(d,t),if(d$type%in%c("normal","student"))-Inf else 0,if(d$type=="beta")1 else Inf)$value,1,paste(model,"normalization"),tol=1e-6)
  }
 }
}
for(model in c("bernoulli","binomial"))for(value in c(0,1))check(run_request(req(model),rep(value,20))$status=="posterior","all successes or failures")
check(run_request(req("poisson",family="reference"),rep(0,20))$status=="posterior","Poisson zero counts reference")
check(run_request(req("normal","both","reference"),rep(5,20))$status=="improper","constant Normal joint reference")
check(run_request(req("normal","variance","reference"),rep(5,20))$status=="improper","constant Normal known mean reference")
check(is.null(summarize_distribution(distribution("ig",.7,2),.95)$mean$value),"IG undefined mean")
check(summarize_distribution(distribution("beta",1,1),.95)$mode$status=="all_values","Uniform nonunique mode")
check(summarize_distribution(distribution("beta",.5,.5),.95)$mode$status=="boundary_multiple","Beta two boundary modes")
d<-distribution("sqrtig",4,3);s<-summarize_distribution(d,.95)
near(s$mean$value,integrate(function(t)t*dd(d,t),0,Inf)$value,"Transformed Rayleigh mean")
near(s$mode$values,sqrt(6/9),"Transformed Rayleigh mode")
near(dq(d,.5),sqrt(dq(distribution("ig",4,3),.5)),"Transformed Rayleigh median")
q<-req();q$n<-100;a<-run_request(q)$sample$values;q$n<-20;b<-run_request(q)$sample$values
near(a[1:20],b,"nested sample prefixes",tol=0)
q$prior$a<-100;near(run_request(q)$sample$values,b,"prior preserves observations",tol=0)
q$level<-.8;near(run_request(q)$sample$values,b,"level preserves observations",tol=0)
near(run_request(q)$sample$variance,var(b),"sample variance n-1")
check(grepl('"panels":',run_json(req()),fixed=TRUE),"JSON result serialized")
bad<-req();bad$prior$a<--1;check(grepl('"status":"error"',run_json(bad),fixed=TRUE),"Invalid hyperparameters error")
q<-req('normal','variance');q$prior$a<-.001;q$prior$b<-.001
out<-run_request(q)
check(out$status=='posterior','Heavy-tailed proper prior must not hide valid posterior')
check(nzchar(out$panels[[1]]$plot_note),'Numerical prior tail truncation disclosed')
q$prior$a<-1e-8;out<-run_request(q)
check(out$status=='posterior','Unrepresentable prior quantiles still allow posterior-domain plotting')
check(out$panels[[1]]$prior_summary$median$status=='numerical_limit','Unrepresentable median is not an undefined moment')
q<-req('normal','mean');q$prior$m<--100;q$prior$v<-.0001
out<-run_request(q);p<-out$panels[[1]]
check(min(p$prior_curve$x)<=min(p$focus)&&max(p$prior_curve$x)>=max(p$focus),'Prior evaluated across posterior viewport')
q$prior$family<-'reference';out<-run_request(q);p<-out$panels[[1]]
check(p$expanded[1]<=p$truth&&p$expanded[2]>=p$truth,'Expanded reference view includes truth')


# Version 2: sample prefixes, relative curves, view-only evaluation and hover data.
for(model in c("bernoulli","binomial","geometric","poisson","normal","exponential","gamma","rayleigh")) {
  q<-req(model,if(model=="normal")"both" else "unknown")
  full<-simulate(model,q$gen,q$seed)
  check(length(full)==10000,paste(model,"10000 observations"))
  RNGkind("Mersenne-Twister","Inversion","Rejection");set.seed(q$seed);g<-q$gen
  legacy<-switch(model,bernoulli=rbinom(2500,1,g$p),binomial=rbinom(2500,g$m,g$p),geometric=rgeom(2500,g$p),poisson=rpois(2500,g$rate),normal=rnorm(2500,g$mean,sqrt(g$variance)),exponential=rexp(2500,g$rate),gamma=rgamma(2500,g$shape,rate=g$rate),rayleigh=sqrt(-2*g$scale^2*log1p(-runif(2500))))
  near(full[1:2500],legacy,paste(model,"legacy sequence preserved"),tol=0)
  for(size in sample_sizes) {
    q$n<-size;out<-run_request(q)
    near(out$sample$values,full[seq_len(size)],paste(model,size,"prefix"),tol=0)
    near(sum(vapply(out$observed$hover,function(row)row[[2]],numeric(1))),1,"Relative frequencies sum to one")
    for(p in out$panels) {
      check(all(p$curve$relative_y>=0 & p$curve$relative_y<=1),"Relative heights bounded")
      near(max(p$curve$relative_y),1,"Finite posterior peak equals one")
      check(all(diff(p$curve$x)>0),"Curve vertices increase")
      before<-encode_json(out);rng<-.Random.seed
      visible<-plot_curves(list(posterior=p$posterior,prior=p$prior,interval=p$summary$interval,range=p$focus))
      check(identical(rng,.Random.seed),"Navigation does not consume randomness")
      check(identical(before,encode_json(out)),"Navigation leaves exported result unchanged")
      near(range(visible$curve$x),p$focus,"Finite curve spans viewport")
    }
  }
}
q<-req();q$mode<-"known";check(grepl('"status":"error"',run_json(q),fixed=TRUE),"Removed all-known mode rejected")
q<-req("normal","known");check(grepl('"status":"error"',run_json(q),fixed=TRUE),"Removed Normal all-known mode rejected")
q<-req();p<-run_request(q)$panels[[1]];near(p$expanded,c(0,1),"Beta overview is exact support")
check(inherits(try(plot_curves(list(posterior=p$posterior,prior=p$prior,interval=p$summary$interval,range=c(-.1,1))),silent=TRUE),"try-error"),"Out-of-support plot rejected")
for(d in list(distribution("beta",.5,.5),distribution("gamma",.5,2))) {
  v<-if(d$type=="beta")c(0,1)else c(0,5);c<-curve(d,viewport=v)
  check(c$normalization$kind=="visible_finite_peak" && nzchar(c$note),"Infinite peak disclosed")
  near(max(c$relative_y),1,"Finite segment normalized")
}
c<-curve(distribution("beta",1,1),viewport=c(0,1));near(range(c$relative_y),c(1,1),"Uniform relative curve")
q<-req("poisson");obs<-observed_plot("poisson",list(rate=10000),c(1,1000,10000))
near(obs$x,c(1,1000,10000),"Wide discrete observations remain ungrouped")
near(obs$y,rep(1/3,3),"Discrete frequencies are probabilities")
obs<-observed_plot("normal",list(mean=0,variance=1),seq(-2,2,length.out=10))
near(sum(obs$y*obs$width),1,"Continuous histogram area is one")
check(startsWith(obs$hover[[1]][[1]],"["),"First histogram class includes lower endpoint")
c<-curve(distribution("gamma",.5,2),viewport=c(1,10000))
near(range(c$x),c(1,10000),"Singular distribution covers a viewport away from the singularity")
for(case in list(
  list(model="bernoulli",x=c(0,1,1,1),counts=c(1,3)),
  list(model="binomial",x=c(0,2,2,5),counts=c(1,2,1)),
  list(model="geometric",x=c(0,1,1,3),counts=c(1,2,1)),
  list(model="poisson",x=c(0,0,1,4),counts=c(2,1,1)))) {
  obs<-observed_plot(case$model,list(p=.4,m=10,rate=2),case$x)
  near(vapply(obs$hover,function(row)row[[3]],numeric(1)),case$counts,paste(case$model,"absolute hover frequencies"))
  near(vapply(obs$hover,function(row)row[[2]],numeric(1)),case$counts/length(case$x),paste(case$model,"relative hover frequencies"))
}
obs<-observed_plot("bernoulli",list(p=0),rep(0,10))
near(vapply(obs$hover,function(row)row[[3]],numeric(1)),c(10,0),"Unobserved Bernoulli outcome has count zero")
cat(count,"statistical checks passed.\n")

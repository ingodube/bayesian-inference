source("research-pipeline/engine.R")
dir.create("artifacts",showWarnings=FALSE)
requests<-list()
for(model in c("bernoulli","binomial","geometric","poisson","normal","exponential","gamma","rayleigh"))for(mode in if(model=="normal")c("mean","variance","both")else "unknown")for(family in c("conjugate","reference"))for(size in c(10,10000)) {
 requests[[length(requests)+1L]]<-list(model=model,mode=mode,n=size,seed=2026,level=.95,scale="variance",gen=list(p=.4,m=10,rate=2,shape=3,mean=5,variance=30,scale=2),prior=list(family=family,a=2,b=3,m=0,v=10,k=1))
}
requests[[length(requests)+1L]]<-within(requests[[length(requests)-1L]],scale<-"sigma")
for(shape in c(.001,1e-8)) requests[[length(requests)+1L]]<-list(model="normal",mode="variance",n=100,seed=2026,level=.95,scale="variance",gen=list(mean=5,variance=30),prior=list(family="conjugate",a=shape,b=.001,m=0,v=10,k=1))
fixtures<-lapply(requests,function(r)list(request=r,result=run_request(r)))
for(d in list(distribution("beta",.5,.5),distribution("gamma",.5,2),distribution("normal",m=0,v=1),distribution("ig",2,3))) {
 for(view in if(d$type=="beta")list(c(0,1),c(.2,.8))else if(d$type=="normal")list(c(-10,10),c(20,30))else list(c(0,10),c(1,10000))) {
  r<-list(posterior=d,prior=NULL,range=view,interval=summarize_distribution(d,.95)$interval)
  fixtures[[length(fixtures)+1L]]<-list(operation="plot",request=r,result=plot_curves(r))
 }
}
writeLines(encode_json(fixtures),"artifacts/parity-fixtures.json",useBytes=TRUE)
cat(length(fixtures),"native R parity fixtures generated.\n")

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bindFigure,posteriorFigure} from '../src/figures.mjs';
test('every audited posterior has finite axes, aligned curves and exact interval endpoints',async()=>{
 const cases=JSON.parse(await readFile('../artifacts/stress-fixtures.json','utf8'));
 const defs=JSON.parse(await readFile('public/figures.json','utf8'));
 const bindings=JSON.parse(await readFile('public/bindings.json','utf8'));
 for(const {result} of cases)for(const panel of result.panels)for(const expanded of [false,true]){
  const f=posteriorFigure(defs,bindings,panel,expanded);
  assert(f.layout.xaxis.range.every(Number.isFinite));assert(f.layout.yaxis.range.every(Number.isFinite));
  assert(f.layout.yaxis.range[1]>0);
  for(const trace of f.data){assert.equal(trace.x.length,trace.y.length);assert(trace.x.every(Number.isFinite));assert(trace.y.every(Number.isFinite));}
  if(panel.curve.normalization.kind==='distribution_peak') {
    assert.equal(f.data[0].x[0],panel.summary.interval.lower);
    assert.equal(f.data[0].x.at(-1),panel.summary.interval.upper);
  } else {
    assert(panel.curve.note.includes('infinite endpoint'));
    assert(f.data[0].x[0]>=panel.summary.interval.lower);
    assert(f.data[0].x.at(-1)<=panel.summary.interval.upper);
  }
  assert.equal(f.data.at(-2).x[0],panel.summary.interval.lower);
  assert.equal(f.data.at(-1).x[0],panel.summary.interval.upper);
  assert.deepEqual(f.layout.yaxis.range,[0,1.05]);
  assert(f.data[2].y.every(y=>y>=0 && y<=1));
  if(expanded)assert(panel.truth>=f.layout.xaxis.range[0]&&panel.truth<=f.layout.xaxis.range[1]);
 }
});

test('every observed chart contains sample bars only, with discrete counts and frequencies',async()=>{
 const cases=JSON.parse(await readFile('../artifacts/stress-fixtures.json','utf8'));
 const defs=JSON.parse(await readFile('public/figures.json','utf8'));
 const bindings=JSON.parse(await readFile('public/bindings.json','utf8'));
 for(const {result} of cases){
  const discrete=result.observed.discrete;
  const f=bindFigure(defs[discrete?'observed_discrete':'observed'],bindings.observed,result.observed);
  assert.equal(f.data.length,1);
  assert.equal(f.data[0].name,'Observed data');
  assert.equal(f.data[0].type,'bar');
  if(discrete){
   const rows=f.data[0].customdata;
   assert.equal(rows.reduce((sum,row)=>sum+row[2],0),result.sample.n);
   for(const row of rows){
    assert(Number.isInteger(row[2]));
    assert.equal(row[1],row[2]/result.sample.n);
   }
  }
 }
});

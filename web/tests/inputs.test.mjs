import test from 'node:test';
import assert from 'node:assert/strict';
import {parseNumber, parseFields, priorFields} from '../src/inputs.mjs';
import {formatInterval} from '../src/format.mjs';

test('decimal inputs preserve explicit missing and invalid values', () => {
  for (const input of ['', ' ', '0,5', '1,000', 'NaN', 'Infinity', '1e', '-', '0x10', '1.2.3'])
    assert.equal(parseNumber(input).value, null, input);
  for (const [input,value] of [['0.5',.5],['.5',.5],['-0.5',-.5],['1e-3',.001],['2.',2]])
    assert.equal(parseNumber(input).value, value);
  assert.equal(parseNumber('0',{positive:true}).value,null);
  assert.equal(parseNumber('1.5',{integer:true}).value,null);
  assert.equal(parseNumber('1.1',{max:1}).value,null);
  assert.equal(parseNumber('1e-12',{positive:true}).value,1e-12);
});
test('all required native hyperparameters must be entered', () => {
  for (const family of ['Beta','Gamma','Inverse-Gamma','Normal','Normal–Inverse-Gamma']) {
    const fields=priorFields(family);
    assert.equal(parseFields(fields,{}),null);
    const draft=Object.fromEntries(fields.map(field=>[field.key,'2']));
    assert(parseFields(fields,draft));
    for(const field of fields) assert.equal(parseFields(fields,{...draft,[field.key]:''}),null);
  }
  assert.deepEqual(priorFields('Beta').map(f=>f.key),['a','b']);
  assert.deepEqual(priorFields('Gamma').map(f=>f.key),['a','b']);
});
test('narrow credible intervals retain distinct printed endpoints', () => {
  const [a,b]=formatInterval(1.000000001,1.000000002);
  assert.notEqual(a,b);
});

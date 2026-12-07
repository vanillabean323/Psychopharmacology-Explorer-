import test from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog, filterMedications, filterOptions, toggleComparison, comparisonRows } from '../app/catalog.mjs';

const claim = {sourceUrl:'https://example.org/evidence', evidenceType:'Synthetic fixture',verifiedOn:'2026-12-07'};
const record = (id, more = {}) => ({
  id, name:'Fixture ' + id, brands:['Brand ' + id], className:'Fixture class',
  reviewStatus:'reviewed', indications:[{...claim, label:'Fixture condition',status:'fda-approved'}],effects:[], ...more,
});
const sample = readCatalog({medications:[
  record('a', {effects:[{...claim, label:'Weight gain',level:'Higher'}, {...claim, label:'Sedation',level:'Lower'}]}),
  record('b', {effects:[{...claim,label:'Weight gain',level:'Unknown'}]}),
  record('c', {indications:[{...claim, label:'Other condition (with original qualifier)',group:'Other condition',status:'off-label'}]}),
  record('d', {reviewStatus:'draft'}),
  record('e', {indications:[],effects:[]}),
  record('f', {indications:[{...claim, label:'Rejected', status:'fda-approved', sourceUrl:'javascript:alert(1)'}]}),
  record('g', {indications:[{...claim,label:'Rejected',status:'off-label',verifiedOn:'2026-02-30'}]}),
]});
const ids = (records) => records.map((r) => r.id);
test('owner review and source verification are both required', () => {
  assert.deepEqual(ids(sample), ['a','b','c']);
  assert.throws(() => readCatalog({}), TypeError);
  assert.equal(readCatalog({medications:[record('bad',{indications:[null]})]}).length, 0);
});
test('name, brand and class search is case-insensitive', () => {
  assert.deepEqual(ids(filterMedications(sample,{query:'  BRAND B  '})), ['b']);
  assert.deepEqual(ids(filterMedications(sample,{query:'fixture class'})), ['a','b','c']);
});
test('filters combine across facets but require the same effect entry to match level', () => {
  assert.deepEqual(ids(filterMedications(sample,{indication:'fixture condition',effect:'Weight gain',level:'Higher'})), ['a']);
  assert.deepEqual(ids(filterMedications(sample,{effect:'Weight gain',level:'Lower'})), []);
  assert.deepEqual(ids(filterMedications(sample,{effect:'Weight gain'})), ['a']);
  assert.deepEqual(ids(filterMedications(sample,{indication:'Other condition'})), ['c']);
  assert.ok(filterOptions(sample).indications.includes('Other condition'));
  assert.equal(sample[2].indications[0].label, 'Other condition (with original qualifier)');
  assert.deepEqual(filterOptions(sample,'Weight gain').levels,['Higher']);
});
test('comparison requires 2 reviewed records, caps at 3, and reports unknown per effect', () => {
  assert.deepEqual(comparisonRows(sample,['a','d']),[]);
  assert.deepEqual(comparisonRows(sample,['a','a']),[]);
  assert.deepEqual(toggleComparison(['a','b','c'],'d'),['a','b','c']);
  assert.deepEqual(toggleComparison(['a','b','c'],'b'),['a','c']);
  const [a,b] = comparisonRows(sample,['a','b']);
  assert.equal(a.comparisonEffects.length,2);
  assert.deepEqual(b.comparisonEffects.map((e)=>e.evidence),[[],[]]);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog, filterMedications, filterOptions, toggleComparison, comparisonMatrix, selectedMedications } from '../app/catalog.mjs';

const claim = {sourceUrl:'https://example.org/evidence', evidenceType:'Synthetic fixture',verifiedOn:'2026-12-07'};
const record = (id, more = {}) => ({
  id, name:'Fixture ' + id, brands:['Brand ' + id], className:'Fixture class',
  reviewStatus:'reviewed', indications:[{...claim, label:'Fixture condition',status:'fda-approved'}],effects:[], ...more,
});
const sample = readCatalog({medications:[
  record('a', {pharmacology:[
    {...claim, label:'Fixture action at target A', category:'Receptor',target:'Target A'},
    {...claim, label:'Fixture action at target B', category:'Metabolism',target:'Target B'},
    {...claim, label:'Excluded unsupported action', category:'Receptor',target:'Rejected',sourceUrl:'http://example.org'},
  ], effects:[{...claim, label:'Weight gain',level:'Higher'}, {...claim, label:'Sedation',level:'Lower'}]}),
  record('b', {effects:[{...claim,label:'Weight gain',level:'Unknown'}]}),
  record('c', {indications:[{...claim, label:'Other condition (with original qualifier)',group:'Other condition',status:'off-label'}, {...claim,label:'Fixture condition',status:'fda-approved'}]}),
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
test('indication status and pharmacology facets match on the same respective claim', () => {
  assert.deepEqual(ids(filterMedications(sample,{indication:'Other condition',status:'fda-approved'})), []);
  assert.deepEqual(ids(filterMedications(sample,{indication:'Other condition',status:'off-label'})), ['c']);
  assert.deepEqual(ids(filterMedications(sample,{className:'Fixture class',pharmacologyCategory:'Receptor',target:'target a'})), ['a']);
  assert.deepEqual(ids(filterMedications(sample,{pharmacologyCategory:'Receptor',target:'Target B'})), []);
  assert.deepEqual(filterOptions(sample,'','Receptor').targets,['Target A']);
});
test('comparison selects reviewed records and aligns exact evidence with missing cells', () => {
  assert.deepEqual(ids(selectedMedications(sample,['a','d','a','b','c'])),['a','b','c']);
  assert.deepEqual(toggleComparison(['a','b','c'],'d'),['a','b','c']);
  assert.deepEqual(toggleComparison(['a','b','c'],'b'),['a','c']);
  const [indications, effects, pharmacology] = comparisonMatrix(selectedMedications(sample,['a','b','c']), 'Other condition');
  assert.deepEqual(indications.rows.map((row) => row.label),['Other condition']);
  assert.deepEqual(indications.rows[0].cells.map((cell) => cell[0]?.label),
    [undefined, undefined, 'Other condition (with original qualifier)']);
  assert.equal(effects.rows.length,2);
  assert.deepEqual(effects.rows.map((row) => row.cells[1]),[[],[]]);
  assert.deepEqual(pharmacology.rows.map((row) => row.label),['Metabolism · Target B','Receptor · Target A']);
});

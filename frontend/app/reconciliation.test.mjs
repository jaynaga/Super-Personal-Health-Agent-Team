import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conditions, expandRecordRows, groupCitations, issues, medications, recordSources, restoreReconciliation } from './data.ts';

test('all eight Grace findings and all unified medications cite existing resources', () => {
 assert.equal(issues.length, 8);
 for (const item of [...issues, ...medications]) {
  assert.ok(item.sources.length);
  assert.deepEqual(groupCitations(recordSources.raj, item.sources).flatMap(group => group.resources).sort(), [...item.sources].sort());
 }
});

test('demographic evidence preserves the recorded name and exact patient IDs', () => {
 const source = recordSources.raj[0];
 assert.equal(source.patientName, 'Grace Sebastien');
 assert.equal(source.patientId, '1-0');
 assert.deepEqual(groupCitations(recordSources.raj, issues.find(issue => issue.id === 'name').sources), [
  { facility:0, resources:['1-0'] },
  { facility:1, resources:['2-0'] },
  { facility:2, resources:['3-0'] },
 ]);
 assert.match(source.resources.find(resource => resource.id === '1-6').value, /bronchitis/i);
 assert.match(source.resources.find(resource => resource.id === '1-7').value, /diabetes/i);
});

test('resource lookup groups several entries in one source and ignores unknown IDs', () => {
 assert.deepEqual(groupCitations(recordSources.leo, ['1-1', '1-2', '9-9']), [
  { facility:0, resources:['1-1', '1-2'] },
 ]);
 assert.deepEqual(groupCitations(recordSources.leo, ['3-1']), []);
});

test('legacy reviews preserve progress without inferring a choice or marking other profiles built', () => {
 assert.deepEqual(restoreReconciliation({ reviewed:['dose', 'invalid', 'brand'], built:true }), {
  decisions:{ dose:'reviewed', brand:'reviewed' },
  builtMembers:['raj'],
 });
});

test('modern decisions and builds take precedence over legacy values after Undo', () => {
 assert.deepEqual(restoreReconciliation({ reviewed:['dose'], built:true, decisions:{}, builtMembers:[] }), {
  decisions:{},
  builtMembers:[],
 });
 assert.deepEqual(restoreReconciliation({ decisions:{ brand:'kept-separate' }, builtMembers:['maya'] }), {
  decisions:{ brand:'kept-separate' },
  builtMembers:['maya'],
 });
});

test('keeping a duplicate separate expands only that grouping with one citation per row', () => {
 const drugs = expandRecordRows(medications, { brand:'kept-separate', code:'accepted' });
 assert.deepEqual(drugs.slice(1, 3).map(row => [row.name, row.sources]), [
  ['Lipitor', ['1-2']],
  ['Atorvastatin', ['2-2']],
 ]);
 assert.equal(drugs.length, medications.length + 1);
 assert.equal(expandRecordRows(conditions, { brand:'kept-separate' }).length, conditions.length);

 const diagnoses = expandRecordRows(conditions, { code:'kept-separate' });
 assert.deepEqual(diagnoses.slice(0, 2).map(row => [row.detail, row.sources]), [
  ['ICD-10 E11.9', ['1-7']],
  ['SNOMED 44054006', ['3-5']],
 ]);
 assert.equal(diagnoses.length, conditions.length + 1);
 for (const row of [...drugs, ...diagnoses]) {
  assert.deepEqual(groupCitations(recordSources.raj, row.sources).flatMap(group => group.resources), row.sources);
 }
});

test('accepting or undoing offers the original combined rows with both citations', () => {
 assert.deepEqual(expandRecordRows(medications, { brand:'accepted' }), expandRecordRows(medications, {}));
 assert.deepEqual(expandRecordRows(conditions, { code:'accepted' }), expandRecordRows(conditions, {}));
 assert.deepEqual(expandRecordRows(medications, { brand:'accepted' })[1].sources, ['1-2', '2-2']);
 assert.deepEqual(expandRecordRows(conditions, { code:'accepted' })[0].sources, ['1-7', '3-5']);
});

test('restored reviews keep grouped rows merged and survive another restore', () => {
 const restored = restoreReconciliation({ reviewed:['brand', 'code'] });
 assert.deepEqual(restoreReconciliation(restored), restored);
 assert.deepEqual(expandRecordRows(medications, restored.decisions), expandRecordRows(medications, {}));
 assert.deepEqual(expandRecordRows(conditions, restored.decisions), expandRecordRows(conditions, {}));
});

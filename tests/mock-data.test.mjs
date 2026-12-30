import test from 'node:test';
import assert from 'node:assert/strict';
import * as api from '@nuxt-layers/error-normalisation';
import { makeAllFixtures } from './fixtures/error-normalisation-mock-data.ts';

// Supplemental contract vectors: no implementation aliases or mock operations.
// Recreate the fixture set for each assertion so a mutation bug in one test
// cannot contaminate the inputs or expectations for another.
const cases = makeAllFixtures();
test('mock fixture inventory: unique identifiers and all seven operations', () => {
  assert.equal(new Set(cases.map(({ id }) => id)).size, cases.length);
  assert.deepEqual([...new Set(cases.map(({ operation }) => operation))].sort(), [
    'classifyError', 'formatStandardError', 'normaliseError',
    'prepareMessageReference', 'qualifyRetryAdvice', 'resolveDefinition',
    'sanitiseError',
  ]);
  for (let i = 1; i <= 21; i += 1) {
    assert.ok(cases.some(({ id }) => id === 'V' + String(i).padStart(2, '0')));
  }
  assert.equal(cases.filter(({ id }) => id.startsWith('R-')).length, 96);
});

for (const [index, { id, requirement, operation }] of cases.entries()) {
  test(`mock ${id}: ${operation} (${requirement})`, () => {
    const fixture = makeAllFixtures()[index];
    assert.equal(fixture.id, id);
    assert.equal(typeof api[operation], 'function');
    assert.deepEqual(Reflect.apply(api[operation], undefined, fixture.args), fixture.expected);
  });
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { weekOf } from '../src/features/home/week-dates.ts';

test('the week runs Sunday to Saturday around the given day', () => {
  assert.deepEqual(weekOf('2026-10-14'), [
    '2026-10-11', '2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17',
  ]);
  assert.equal(weekOf('2026-10-11')[0], '2026-10-11'); // a Sunday starts its own week
  assert.equal(weekOf('2026-10-17')[6], '2026-10-17'); // a Saturday ends it
});

test('weeks cross month and year edges', () => {
  assert.deepEqual(weekOf('2026-12-31'), [
    '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
  ]);
  assert.equal(weekOf('2028-03-01')[0], '2028-02-27'); // leap year
});

test('an invalid date throws instead of guessing', () => {
  assert.throws(() => weekOf('2026-02-30'));
});

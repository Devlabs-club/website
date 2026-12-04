import assert from 'node:assert/strict';
import test from 'node:test';
import { isConfirm, teaserLines } from './present.js';

test('Enter confirms and only an explicit no cancels', () => {
  assert.equal(isConfirm(''), true);
  assert.equal(isConfirm('   '), true);
  assert.equal(isConfirm('y'), true);
  assert.equal(isConfirm('YES'), true);
  assert.equal(isConfirm('n'), false);
  assert.equal(isConfirm('no'), false);
  assert.equal(isConfirm('maybe'), false);
});

test('teasers use real counters and skip missing ones', () => {
  const lines = teaserLines({
    usage: {
      windowDays: 30,
      activeHours: { last30: 38, allTime: 384 },
      tokens: { total: 9_800_000_000 },
      models: [{ id: 'claude-sonnet-4-5', percent: 96 }],
    },
  });
  assert.deepEqual(lines, ['38 hours in the last 30 days', '9.8B tokens']);
});

test('teasers do not invent hours or tokens', () => {
  assert.deepEqual(teaserLines({ usage: { activeHours: { last30: 0, allTime: 0 }, tokens: { total: 0 } } }), []);
  assert.deepEqual(
    teaserLines({
      usage: { models: [{ id: 'Opus', percent: 47 }] },
    }),
    ['Opus · 47% of sessions']
  );
});

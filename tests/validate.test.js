'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateCampaign } = require('../lib/validate');

const validInput = {
  goalAmount: '100000',
  collectedAmount: '45000.50',
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  today: '2026-12-10',
};

test('accepts valid fields and converts numeric strings after checking them', () => {
  const result = validateCampaign(validInput);
  assert.equal(result.ok, true);
  assert.equal(result.values.goalAmount, 100000);
  assert.equal(result.values.collectedAmount, 45000.5);
  assert.equal(result.values.startDate, '2026-12-01');
  assert.deepEqual(result.errors, {});
});

test('reports every missing required field in one response', () => {
  const result = validateCampaign({});
  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors), ['goalAmount', 'collectedAmount', 'startDate', 'endDate', 'today']);
});

test('does not turn an empty amount into zero', () => {
  const result = validateCampaign({ ...validInput, goalAmount: '' });
  assert.equal(result.ok, false);
  assert.equal(result.errors.goalAmount, 'Fundraising goal is required');
});

test('rejects negative amounts, excess precision, and values above the maximum', () => {
  const result = validateCampaign({
    ...validInput,
    goalAmount: '1000000000001',
    collectedAmount: '-1',
  });
  assert.equal(result.ok, false);
  assert.match(result.errors.goalAmount, /at most/);
  assert.match(result.errors.collectedAmount, /at least/);

  const precisionResult = validateCampaign({ ...validInput, collectedAmount: '12.345' });
  assert.match(precisionResult.errors.collectedAmount, /increments of/);
});

test('rejects impossible dates and an end date that is not after the start date', () => {
  const invalidDate = validateCampaign({ ...validInput, startDate: '2026-02-30' });
  assert.match(invalidDate.errors.startDate, /valid date/);

  const invalidRange = validateCampaign({ ...validInput, endDate: validInput.startDate });
  assert.equal(invalidRange.errors.endDate, 'End date must be after the start date');
});

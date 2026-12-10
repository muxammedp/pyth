'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateCampaignProgress } = require('../lib/calculator');

const startDate = '2026-12-01';
const endDate = '2026-12-31';

test('calculates progress and daily target for a typical on-track campaign', () => {
  const result = calculateCampaignProgress({
    goalAmount: 100_000,
    collectedAmount: 45_000,
    startDate,
    endDate,
    today: '2026-12-10',
  });

  assert.equal(result.progressPercent, 45);
  assert.equal(result.daysLeft, 21);
  assert.equal(result.requiredDailyAmount, 55_000 / 21);
  assert.equal(result.status, 'on track');
});

test('marks a campaign behind when donations are below the elapsed-time target', () => {
  const result = calculateCampaignProgress({
    goalAmount: 100_000,
    collectedAmount: 10_000,
    startDate,
    endDate,
    today: '2026-12-10',
  });

  assert.equal(result.progressPercent, 10);
  assert.equal(result.requiredDailyAmount, 90_000 / 21);
  assert.equal(result.status, 'behind');
});

test('campaign is on track at its start date when no amount is due yet', () => {
  const result = calculateCampaignProgress({
    goalAmount: 100,
    collectedAmount: 0,
    startDate: '2026-01-01',
    endDate: '2026-01-11',
    today: '2026-01-01',
  });

  assert.equal(result.daysLeft, 10);
  assert.equal(result.requiredDailyAmount, 10);
  assert.equal(result.status, 'on track');
});

test('the full target is due on the final campaign date', () => {
  const result = calculateCampaignProgress({
    goalAmount: 100,
    collectedAmount: 75,
    startDate: '2026-01-01',
    endDate: '2026-01-11',
    today: '2026-01-11',
  });

  assert.equal(result.daysLeft, 0);
  assert.equal(result.requiredDailyAmount, 25);
  assert.equal(result.status, 'behind');
});

test('an exact goal reached before the end is completed', () => {
  const result = calculateCampaignProgress({
    goalAmount: 250,
    collectedAmount: 250,
    startDate,
    endDate,
    today: '2026-12-10',
  });

  assert.equal(result.progressPercent, 100);
  assert.equal(result.requiredDailyAmount, 0);
  assert.equal(result.status, 'completed');
});

test('an incomplete campaign is ended after its end date', () => {
  const result = calculateCampaignProgress({
    goalAmount: 100,
    collectedAmount: 40,
    startDate: '2026-01-01',
    endDate: '2026-01-11',
    today: '2026-01-12',
  });

  assert.equal(result.progressPercent, 40);
  assert.equal(result.daysLeft, 0);
  assert.equal(result.requiredDailyAmount, null);
  assert.equal(result.status, 'ended');
});

test('a campaign that has not started yet is on track', () => {
  const result = calculateCampaignProgress({
    goalAmount: 100,
    collectedAmount: 0,
    startDate: '2026-02-01',
    endDate: '2026-03-01',
    today: '2026-01-20',
  });

  assert.equal(result.status, 'on track');
});

test('overfunding keeps the actual percentage and requires no more donations', () => {
  const result = calculateCampaignProgress({
    goalAmount: 100,
    collectedAmount: 150,
    startDate,
    endDate,
    today: '2026-12-10',
  });

  assert.equal(result.progressPercent, 150);
  assert.equal(result.requiredDailyAmount, 0);
  assert.equal(result.status, 'completed');
});

test('rejects zero goals and invalid campaign date ranges', () => {
  assert.throws(() => calculateCampaignProgress({
    goalAmount: 0,
    collectedAmount: 0,
    startDate,
    endDate,
    today: '2026-12-10',
  }), RangeError);

  assert.throws(() => calculateCampaignProgress({
    goalAmount: 100,
    collectedAmount: 0,
    startDate: endDate,
    endDate,
    today: '2026-12-10',
  }), RangeError);

  assert.throws(() => calculateCampaignProgress({
    goalAmount: 100,
    collectedAmount: 0,
    startDate: '2026-02-30',
    endDate,
    today: '2026-12-10',
  }), RangeError);
});

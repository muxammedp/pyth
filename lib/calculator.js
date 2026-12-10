'use strict';

const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(isoDate) {
  if (typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return NaN;
  const timestamp = Date.parse(`${isoDate}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== isoDate) return NaN;
  return Math.floor(timestamp / DAY_MS);
}

function calculateCampaignProgress({ goalAmount, collectedAmount, startDate, endDate, today }) {
  if (!(Number.isFinite(goalAmount) && goalAmount > 0)) {
    throw new RangeError('goalAmount must be a positive finite number');
  }
  if (!(Number.isFinite(collectedAmount) && collectedAmount >= 0)) {
    throw new RangeError('collectedAmount must be a non-negative finite number');
  }
  if (![startDate, endDate, today].every((value) => typeof value === 'string')) {
    throw new TypeError('startDate, endDate, and today must be date strings');
  }

  const startDay = dayNumber(startDate);
  const endDay = dayNumber(endDate);
  const todayDay = dayNumber(today);
  const durationDays = endDay - startDay;
  if (![startDay, endDay, todayDay].every(Number.isFinite) || durationDays <= 0) {
    throw new RangeError('endDate must be after startDate and all dates must be valid');
  }

  const remainingAmount = Math.max(0, goalAmount - collectedAmount);
  const elapsedDays = Math.min(Math.max(0, todayDay - startDay), durationDays);
  const expectedCollected = goalAmount * elapsedDays / durationDays;
  const daysLeft = Math.max(0, endDay - todayDay);

  let status;
  if (collectedAmount >= goalAmount) {
    status = 'completed';
  } else if (todayDay > endDay) {
    status = 'ended';
  } else if (collectedAmount < expectedCollected) {
    status = 'behind';
  } else {
    status = 'on track';
  }

  let requiredDailyAmount;
  if (remainingAmount === 0) {
    requiredDailyAmount = 0;
  } else if (todayDay > endDay) {
    requiredDailyAmount = null;
  } else if (daysLeft === 0) {
    // On the final date, the remaining amount must be collected that day.
    requiredDailyAmount = remainingAmount;
  } else {
    requiredDailyAmount = remainingAmount / daysLeft;
  }

  return {
    progressPercent: collectedAmount / goalAmount * 100,
    daysLeft,
    requiredDailyAmount,
    status,
  };
}

module.exports = { calculateCampaignProgress };

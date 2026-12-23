'use strict';

const { randomUUID } = require('node:crypto');
const { calculateCampaignProgress } = require('../lib/calculator');
const { validateCampaign } = require('../lib/validate');
const { NotFound, ValidationError } = require('../lib/errors');
const repository = require('../models/history.repository');

function calculate(raw) {
  const { ok, values, errors } = validateCampaign(raw);
  if (!ok) throw new ValidationError(errors);
  return repository.append({
    id: randomUUID(),
    input: values,
    result: calculateCampaignProgress(values),
    createdAt: new Date().toISOString(),
  });
}

async function recent(limit) {
  const records = await repository.findAll();
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
}

async function get(id) {
  const records = await repository.findAll();
  const record = records.find(item => item.id === id);
  if (!record) throw new NotFound('Calculation not found.');
  return record;
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function historyAsCsv(history) {
  const columns = [
    'id', 'goalAmount', 'collectedAmount', 'startDate', 'endDate', 'today',
    'progressPercent', 'daysLeft', 'requiredDailyAmount', 'status', 'createdAt',
  ];
  const rows = history.map((record) => {
    const { input = {}, result = {} } = record;
    return [
      record.id,
      input.goalAmount,
      input.collectedAmount,
      input.startDate,
      input.endDate,
      input.today,
      result.progressPercent,
      result.daysLeft,
      result.requiredDailyAmount,
      result.status,
      record.createdAt,
    ].map(csvCell).join(',');
  });
  return `${columns.join(',')}\r\n${rows.join('\r\n')}${rows.length ? '\r\n' : ''}`;
}

async function csv() {
  return historyAsCsv(await repository.findAll());
}

module.exports = { calculate, recent, get, csv, clear: repository.clear };

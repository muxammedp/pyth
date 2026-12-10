'use strict';

const NUMBER_PATTERN = /^-?(?:\d+\.?\d*|\.\d+)$/;
const { fields } = require('./fields');

function readField(raw, field) {
  if (field.type === 'boolean') {
    if (raw === undefined || raw === '' || raw === 'false') return false;
    if (raw === 'true' || raw === 'on' || raw === '1') return true;
    return { error: `${field.label} must be true or false` };
  }

  if (raw === undefined || raw === null || raw === '') {
    if (field.optional) return { value: field.defaultValue };
    return { error: `${field.label} is required` };
  }

  const value = String(raw).trim();
  if (!value) {
    if (field.optional) return { value: field.defaultValue };
    return { error: `${field.label} is required` };
  }

  if (field.type === 'number' || field.type === 'integer') {
    if (!NUMBER_PATTERN.test(value)) return { error: `${field.label} must be a number` };
    const number = Number(value);
    if (!Number.isFinite(number)) return { error: `${field.label} must be a finite number` };
    if (field.type === 'integer' && !Number.isInteger(number)) {
      return { error: `${field.label} must be a whole number` };
    }
    if (field.min !== undefined && number < resolveLimit(field.min)) {
      return { error: `${field.label} must be at least ${resolveLimit(field.min)}${field.unit || ''}` };
    }
    if (field.max !== undefined && number > resolveLimit(field.max)) {
      return { error: `${field.label} must be at most ${resolveLimit(field.max)}${field.unit || ''}` };
    }
    if (field.step !== undefined && field.min !== undefined) {
      const units = (number - Number(resolveLimit(field.min))) / field.step;
      if (Math.abs(units - Math.round(units)) > 1e-8) {
        return { error: `${field.label} must use increments of ${field.step}${field.unit || ''}` };
      }
    }
    return { value: number };
  }

  if (field.type === 'enum') {
    if (!field.options.includes(value)) {
      return { error: `${field.label} must be one of: ${field.options.join(', ')}` };
    }
    return { value };
  }

  if (field.type === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return { error: `${field.label} must be a valid date` };
    }
    const timestamp = Date.parse(`${value}T00:00:00.000Z`);
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
      return { error: `${field.label} must be a valid date` };
    }
    if (field.min !== undefined && timestamp < dateLimit(field.min)) {
      return { error: `${field.label} must be on or after ${dateLabel(field.min)}` };
    }
    if (field.max !== undefined && timestamp > dateLimit(field.max)) {
      return { error: `${field.label} must be on or before ${dateLabel(field.max)}` };
    }
    return { value };
  }

  if (field.maxLength !== undefined && value.length > field.maxLength) {
    return { error: `${field.label} must be ${field.maxLength} characters or fewer` };
  }
  if (field.pattern && !field.pattern.test(value)) {
    return { error: field.patternMessage || `${field.label} has an invalid format` };
  }
  return { value };
}

function resolveLimit(limit) {
  return typeof limit === 'function' ? limit() : limit;
}

function dateLimit(limit) {
  const value = typeof limit === 'function' ? limit() : limit;
  if (value instanceof Date) return Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate());
  return Date.parse(`${value}T00:00:00.000Z`);
}

function dateLabel(limit) {
  const value = typeof limit === 'function' ? limit() : limit;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value;
}

function validateInput(rawInput, fields) {
  const values = {};
  const errors = {};
  for (const field of fields) {
    const outcome = readField(rawInput[field.name], field);
    if (Object.hasOwn(outcome, 'error')) errors[field.name] = outcome.error;
    else if (outcome.value !== undefined) values[field.name] = outcome.value;
  }
  return { ok: Object.keys(errors).length === 0, values, errors };
}

function validateCampaign(rawInput) {
  const outcome = validateInput(rawInput, fields);
  const { startDate, endDate } = outcome.values;
  if (startDate && endDate && endDate <= startDate) {
    outcome.errors.endDate = 'End date must be after the start date';
    outcome.ok = false;
  }
  return outcome;
}

module.exports = { validateCampaign, validateInput };

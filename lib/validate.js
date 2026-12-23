'use strict';

const { calculatorSchema } = require('./fields');

function readField(raw, rule, name) {
  const label = rule.label || name;
  if (raw === undefined && rule.default !== undefined) return { value: rule.default };
  const value = typeof raw === 'string' ? raw.trim() : raw;
  if (value === undefined || value === null || value === '') {
    if (rule.required || (raw !== undefined && rule.rejectEmpty)) {
      return { error: label + ' is required' };
    }
    return {};
  }

  const { type, min, max } = rule;
  if (type === 'number' || type === 'integer') {
    const pattern = type === 'integer' ? /^-?\d+$/ : /^-?(?:\d+\.?\d*|\.\d+)$/;
    if (!['string', 'number'].includes(typeof value) || !pattern.test(value)) {
      return { error: label + (type === 'integer' ? ' must be a whole number' : ' must be a number') };
    }
    const number = Number(value);
    if (!Number.isFinite(number) || (type === 'integer' && !Number.isSafeInteger(number))) {
      return { error: label + ' is out of range' };
    }
    if (number < min) return { error: label + ' must be at least ' + min };
    if (number > max) return { error: label + ' must be at most ' + max };
    if (rule.step === 0.01 && /\.\d{2}\d*[1-9]/.test(value)) {
      return { error: label + ' must use increments of 0.01' };
    }
    return { value: number };
  }

  if (typeof value !== 'string') return { error: label + ' must be a single text value' };
  if (type === 'string') {
    if (value.length < min) return { error: label + ' must have at least ' + min + ' characters' };
    if (value.length > max) return { error: label + ' must have at most ' + max + ' characters' };
  }
  if (type === 'enum' && !rule.options.includes(value)) {
    return { error: label + ' must be one of ' + rule.options.join(', ') };
  }
  if (type === 'date') {
    const time = Date.parse(value + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(time)
        || new Date(time).toISOString().slice(0, 10) !== value) {
      return { error: label + ' must be a valid date' };
    }
    if (value < min) return { error: label + ' must be on or after ' + min };
    if (value > max) return { error: label + ' must be on or before ' + max };
  }
  return { value };
}

function validateInput(raw, schema) {
  const values = {};
  const errors = {};
  for (const [name, rule] of Object.entries(schema)) {
    const result = readField(raw[name], rule, name);
    if (result.error) errors[name] = result.error;
    else if (result.value !== undefined) values[name] = result.value;
  }
  return { ok: Object.keys(errors).length === 0, values, errors };
}

function validateCampaign(raw) {
  const outcome = validateInput(raw, calculatorSchema);
  const { startDate, endDate } = outcome.values;
  if (startDate && endDate && endDate <= startDate) {
    outcome.errors.endDate = 'End date must be after the start date';
    outcome.ok = false;
  }
  return outcome;
}

module.exports = { validateCampaign, validateInput };

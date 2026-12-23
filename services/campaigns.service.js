'use strict';

const { randomUUID } = require('node:crypto');
const repository = require('../models/campaigns.repository');
const { ValidationError, NotFound } = require('../lib/errors');

function checkDates({ startDate, endDate }) {
  if (endDate <= startDate) {
    throw new ValidationError({ endDate: 'End date must be after the start date.' });
  }
}

function requireCampaign(campaign) {
  if (!campaign) throw new NotFound('Campaign not found.');
  return campaign;
}

async function list({ q, category, status, sort, order, page, limit }) {
  const all = await repository.findAll();
  const search = q?.toLowerCase();
  const matches = all.filter(campaign => {
    if (category && category !== campaign.category) return false;
    if (status && status !== campaign.status) return false;
    const text = [campaign.title, campaign.category, campaign.status, campaign.currency];
    return !search || text.some(value => value.toLowerCase().includes(search));
  });

  matches.sort((a, b) => {
    const result = sort === 'goalAmount'
      ? a.goalAmount - b.goalAmount
      : a[sort].localeCompare(b[sort], 'en', { sensitivity: 'base' });
    return order === 'desc' ? -result : result;
  });

  const offset = (page - 1) * limit;
  return {
    campaigns: limit ? matches.slice(offset, offset + limit) : matches,
    total: matches.length,
  };
}

async function get(id) {
  return requireCampaign(await repository.findById(id));
}

function create(values) {
  checkDates(values);
  const now = new Date().toISOString();
  return repository.insert({ id: randomUUID(), ...values, createdAt: now, updatedAt: now });
}

async function update(id, values) {
  checkDates(values);
  const updatedAt = new Date().toISOString();
  return requireCampaign(await repository.update(id, { ...values, updatedAt }));
}

async function remove(id) {
  return requireCampaign(await repository.remove(id));
}

module.exports = { list, get, create, update, remove };

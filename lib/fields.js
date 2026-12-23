'use strict';

const amount = { type: 'number', required: true, min: 0.01, max: 1_000_000_000_000, step: 0.01 };
const date = { type: 'date', required: true, min: '1900-01-01', max: '2100-12-31' };
const goalAmount = { ...amount, label: 'Fundraising goal' };
const startDate = { ...date, label: 'Start date' };
const endDate = { ...date, label: 'End date' };

const calculatorSchema = {
  goalAmount,
  collectedAmount: { ...amount, min: 0, label: 'Amount collected' },
  startDate,
  endDate,
  today: { ...date, label: 'Evaluation date' },
};

const campaignSchema = {
  title: { label: 'Campaign title', type: 'string', required: true, min: 2, max: 150 },
  category: {
    label: 'Category', type: 'enum', required: true,
    options: ['animals', 'community', 'education', 'environment', 'health'],
  },
  status: {
    label: 'Status', type: 'enum', required: true,
    options: ['planned', 'active', 'completed'],
  },
  goalAmount,
  currency: { label: 'Currency', type: 'enum', required: true, options: ['KZT', 'USD', 'EUR'] },
  startDate,
  endDate,
};

const sortFields = {
  title: 'Title', goalAmount: 'Goal amount', startDate: 'Start date',
  endDate: 'End date', createdAt: 'Date added',
};

const listSchema = {
  q: { label: 'Search', type: 'string', max: 150 },
  category: { ...campaignSchema.category, required: false },
  status: { ...campaignSchema.status, required: false },
  sort: { type: 'enum', options: Object.keys(sortFields), default: 'title', rejectEmpty: true },
  order: { type: 'enum', options: ['asc', 'desc'], default: 'asc', rejectEmpty: true },
  page: { type: 'integer', min: 1, max: 1000000, default: 1, rejectEmpty: true },
  limit: { type: 'integer', min: 1, max: 100, rejectEmpty: true },
};

module.exports = { calculatorSchema, campaignSchema, listSchema, sortFields };

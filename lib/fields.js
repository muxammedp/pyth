'use strict';

const MAX_AMOUNT = 1_000_000_000_000;
const DATE_MIN = '1900-01-01';
const DATE_MAX = '2100-12-31';

const fields = [
  {
    name: 'goalAmount',
    label: 'Fundraising goal',
    type: 'number',
    min: 0.01,
    max: MAX_AMOUNT,
    step: 0.01,
    unit: '',
    inputType: 'number',
    inputMin: '0.01',
    inputMax: String(MAX_AMOUNT),
    inputStep: '0.01',
    hint: 'Use the same currency and units as the collected amount.',
  },
  {
    name: 'collectedAmount',
    label: 'Amount collected',
    type: 'number',
    min: 0,
    max: MAX_AMOUNT,
    step: 0.01,
    inputType: 'number',
    inputMin: '0',
    inputMax: String(MAX_AMOUNT),
    inputStep: '0.01',
    hint: 'Enter zero if the campaign has not received donations yet.',
  },
  {
    name: 'startDate',
    label: 'Campaign start date',
    type: 'date',
    min: DATE_MIN,
    max: DATE_MAX,
    inputType: 'date',
    inputMin: DATE_MIN,
    inputMax: DATE_MAX,
  },
  {
    name: 'endDate',
    label: 'Campaign end date',
    type: 'date',
    min: DATE_MIN,
    max: DATE_MAX,
    inputType: 'date',
    inputMin: DATE_MIN,
    inputMax: DATE_MAX,
    hint: 'Must be after the start date.',
  },
  {
    name: 'today',
    label: 'Today / evaluation date',
    type: 'date',
    min: DATE_MIN,
    max: DATE_MAX,
    inputType: 'date',
    inputMin: DATE_MIN,
    inputMax: DATE_MAX,
    hint: 'Defaults to the current date in Kazakhstan. Change it to check another date.',
  },
];

module.exports = { DATE_MAX, DATE_MIN, MAX_AMOUNT, fields };

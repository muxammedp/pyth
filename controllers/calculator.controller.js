'use strict';

const calculator = require('../services/calculator.service');
const campaigns = require('../services/campaigns.service');
const { calculatorSchema } = require('../lib/fields');

function today() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Qyzylorda',
    year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

async function page(req, res) {
  const { historyId, campaignId, msg } = req.query;
  if (historyId) {
    const record = await calculator.get(historyId);
    return res.render('result', { record, recent: await calculator.recent(10), saved: msg === 'saved' });
  }

  if (Object.keys(calculatorSchema).some(key => Object.hasOwn(req.query, key))) {
    return calculate(req, res);
  }

  const values = { today: today() };
  if (campaignId) {
    const { goalAmount, startDate, endDate } = await campaigns.get(campaignId);
    Object.assign(values, { goalAmount, startDate, endDate });
  }
  res.render('calculator', { values, errors: {}, recent: await calculator.recent(10) });
}

async function calculate(req, res) {
  const values = req.method === 'POST' ? req.body || {} : req.query;
  if (!res.locals.api) {
    res.locals.form = { view: 'calculator', values, recent: await calculator.recent(10) };
  }
  const record = await calculator.calculate(values);
  if (res.locals.api) {
    return res.json({ input: record.input, result: record.result, calculatedAt: record.createdAt });
  }
  if (req.method === 'POST' && req.baseUrl === '/calculator') {
    return res.redirect(303, '/calculator?historyId=' + record.id + '&msg=saved');
  }
  res.render('result', { record, recent: await calculator.recent(10), saved: true });
}

async function history(req, res) {
  res.json(await calculator.recent(req.validated.limit || 20));
}

async function clear(req, res) {
  await calculator.clear();
  res.status(204).end();
}

async function csv(req, res) {
  res.attachment('history.csv').type('text/csv').send(await calculator.csv());
}

module.exports = { page, calculate, history, clear, csv };

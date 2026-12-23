'use strict';

const campaigns = require('../services/campaigns.service');

async function list(req, res) {
  const filters = req.validated;
  const api = res.locals.api;
  if (!api || req.query.page !== undefined) filters.limit ??= 6;
  const result = await campaigns.list(filters);
  if (api) return res.json(result.campaigns);

  const pageUrl = page => '/campaigns?' + new URLSearchParams({ ...filters, page });
  const { page, limit } = filters;
  res.render('campaigns/list', {
    ...result, filters,
    previous: page > 1 ? pageUrl(page - 1) : null,
    next: page * limit < result.total ? pageUrl(page + 1) : null,
    deleted: req.query.msg === 'deleted',
  });
}

function show(req, res) {
  if (res.locals.api) return res.json(req.item);
  const { msg } = req.query;
  const message = msg === 'created' ? 'Campaign created.' : msg === 'updated' ? 'Campaign updated.' : '';
  res.render('campaigns/show', { campaign: req.item, message });
}

function form(req, res, next) {
  const id = req.item?.id;
  if (req.method === 'POST') {
    res.locals.form = { view: 'campaigns/form', id, values: req.body || {} };
    return next();
  }
  const values = req.item || { currency: 'KZT', status: 'planned' };
  res.render('campaigns/form', { id, values, errors: {} });
}

async function create(req, res) {
  const campaign = await campaigns.create(req.validated);
  res.redirect(303, '/campaigns/' + campaign.id + '?msg=created');
}

async function update(req, res) {
  const campaign = await campaigns.update(req.item.id, req.validated);
  res.redirect(303, '/campaigns/' + campaign.id + '?msg=updated');
}

async function remove(req, res) {
  await campaigns.remove(req.item.id);
  res.redirect(303, '/campaigns?msg=deleted');
}

module.exports = { list, show, form, create, update, remove };

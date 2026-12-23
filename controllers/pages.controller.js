'use strict';

const campaigns = require('../services/campaigns.service');

async function home(req, res) {
  if (req.query.historyId) {
    return res.redirect('/calculator?historyId=' + encodeURIComponent(req.query.historyId));
  }
  const result = await campaigns.list({ status: 'active', sort: 'endDate', order: 'asc', page: 1, limit: 3 });
  res.render('home', result);
}

function about(req, res) {
  res.render('about');
}

module.exports = { home, about };

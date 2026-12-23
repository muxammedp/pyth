'use strict';

const campaigns = require('../services/campaigns.service');

async function loadItem(req, res, next) {
  req.item = await campaigns.get(req.params.id);
  next();
}

module.exports = loadItem;

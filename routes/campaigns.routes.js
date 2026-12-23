'use strict';

const router = require('express').Router();
const campaigns = require('../controllers/campaigns.controller');
const { campaignSchema, listSchema } = require('../lib/fields');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const methodNotAllowed = require('../middlewares/method-not-allowed');

const validateCampaign = validate(campaignSchema);

router.route('/')
  .get(validate(listSchema, 'query'), campaigns.list)
  .post(campaigns.form, validateCampaign, campaigns.create)
  .all(methodNotAllowed);

router.route('/new').get(campaigns.form).all(methodNotAllowed);
router.route('/:id/edit').get(loadItem, campaigns.form).all(methodNotAllowed);
router.route('/:id/delete').post(loadItem, campaigns.remove).all(methodNotAllowed);
router.route('/:id')
  .get(loadItem, campaigns.show)
  .post(loadItem, campaigns.form, validateCampaign, campaigns.update)
  .all(methodNotAllowed);

module.exports = router;

'use strict';

const router = require('express').Router();
const campaigns = require('../controllers/campaigns.controller');
const calculator = require('../controllers/calculator.controller');
const { listSchema } = require('../lib/fields');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const methodNotAllowed = require('../middlewares/method-not-allowed');

router.use((req, res, next) => {
  res.locals.api = true;
  next();
});

router.route('/campaigns').get(validate(listSchema, 'query'), campaigns.list).all(methodNotAllowed);
router.route('/campaigns/:id').get(loadItem, campaigns.show).all(methodNotAllowed);
router.route('/calculate').get(calculator.calculate).all(methodNotAllowed);
router.route('/history')
  .get(validate({ limit: listSchema.limit }, 'query'), calculator.history)
  .delete(calculator.clear)
  .all(methodNotAllowed);
router.route('/history.csv').get(calculator.csv).all(methodNotAllowed);

module.exports = router;

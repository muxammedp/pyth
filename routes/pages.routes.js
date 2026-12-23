'use strict';

const router = require('express').Router();
const pages = require('../controllers/pages.controller');
const calculator = require('../controllers/calculator.controller');
const methodNotAllowed = require('../middlewares/method-not-allowed');

router.route('/').get(pages.home).all(methodNotAllowed);
router.route('/about').get(pages.about).all(methodNotAllowed);
router.route('/calculate').post(calculator.calculate).all(methodNotAllowed);

module.exports = router;

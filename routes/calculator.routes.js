'use strict';

const router = require('express').Router();
const calculator = require('../controllers/calculator.controller');
const methodNotAllowed = require('../middlewares/method-not-allowed');

router.route('/').get(calculator.page).post(calculator.calculate).all(methodNotAllowed);

module.exports = router;

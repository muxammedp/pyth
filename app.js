'use strict';

const express = require('express');
const { join } = require('node:path');
const logger = require('./middlewares/logger');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');
const fields = require('./lib/fields');

const app = express();
app.set('view engine', 'ejs');
app.set('views', join(__dirname, 'views'));
app.disable('x-powered-by');

Object.assign(app.locals, fields, {
  student: { name: 'Zhuman Mukhammed', id: '250485' },
  capitalize: value => value.charAt(0).toUpperCase() + value.slice(1),
  amount: value => value.toLocaleString('en-US', { maximumFractionDigits: 2 }),
  date: value => new Date(value).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }),
});

app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(express.static(join(__dirname, 'public')));
app.use(logger);

app.use('/', require('./routes/pages.routes'));
app.use('/campaigns', require('./routes/campaigns.routes'));
app.use('/api', require('./routes/api.routes'));
app.use('/calculator', require('./routes/calculator.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;

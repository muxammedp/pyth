'use strict';

const { createServer } = require('node:http');
const { performance } = require('node:perf_hooks');
const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const { calculateCampaignProgress } = require('./lib/calculator');
const { parseQuery, readBody, sendHtml, sendJson } = require('./lib/http-utils');
const {
  currentDateInKazakhstan,
  renderAboutPage,
  renderHomePage,
  renderMessagePage,
  renderResultPage,
} = require('./lib/pages');
const { appendHistory, clearHistory, ensureHistory, readHistory } = require('./lib/storage');
const { validateCampaign } = require('./lib/validate');

const stylePath = join(__dirname, 'public', 'style.css');

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function historyAsCsv(history) {
  const columns = [
    'id', 'goalAmount', 'collectedAmount', 'startDate', 'endDate', 'today',
    'progressPercent', 'daysLeft', 'requiredDailyAmount', 'status', 'createdAt',
  ];
  const rows = history.map((record) => {
    const { input = {}, result = {} } = record;
    return [
      record.id,
      input.goalAmount,
      input.collectedAmount,
      input.startDate,
      input.endDate,
      input.today,
      result.progressPercent,
      result.daysLeft,
      result.requiredDailyAmount,
      result.status,
      record.createdAt,
    ].map(csvCell).join(',');
  });
  return `${columns.join(',')}\r\n${rows.join('\r\n')}${rows.length ? '\r\n' : ''}`;
}

function apiInputError(errors) {
  return { error: 'ValidationError', details: errors };
}

async function handleHome(_req, res, url) {
  const history = await readHistory();
  const historyId = url.searchParams.get('historyId');
  if (historyId) {
    const record = history.find((entry) => entry.id === historyId);
    if (!record) {
      return sendHtml(res, 404, renderMessagePage(404, 'Calculation not found', 'That saved calculation is no longer available.'));
    }
    return sendHtml(res, 200, renderResultPage(record, history));
  }
  return sendHtml(res, 200, await renderHomePage(history));
}

function handleAbout(_req, res) {
  return sendHtml(res, 200, renderAboutPage());
}

async function handleCalculateForm(req, res) {
  const params = await readBody(req);
  const raw = Object.fromEntries(params.entries());
  const outcome = validateCampaign(raw);
  const history = await readHistory();
  if (!outcome.ok) {
    const html = await renderHomePage(history, { errors: outcome.errors, values: raw });
    return sendHtml(res, 400, html);
  }

  const result = calculateCampaignProgress(outcome.values);
  const record = await appendHistory({ input: outcome.values, result });
  const updatedHistory = await readHistory();
  return sendHtml(res, 200, renderResultPage(record, updatedHistory));
}

async function handleApiCalculate(_req, res, url) {
  const raw = parseQuery(url);
  const outcome = validateCampaign(raw);
  if (!outcome.ok) return sendJson(res, 400, apiInputError(outcome.errors));

  const result = calculateCampaignProgress(outcome.values);
  const record = await appendHistory({ input: outcome.values, result });
  return sendJson(res, 200, {
    input: record.input,
    result: record.result,
    calculatedAt: record.createdAt,
  });
}

async function handleApiHistory(_req, res, url) {
  const rawLimit = url.searchParams.get('limit');
  let limit = 20;
  if (rawLimit !== null) {
    if (!/^\d+$/.test(rawLimit)) {
      return sendJson(res, 400, apiInputError({ limit: 'Limit must be an integer between 1 and 100' }));
    }
    limit = Number(rawLimit);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return sendJson(res, 400, apiInputError({ limit: 'Limit must be an integer between 1 and 100' }));
    }
  }

  const history = await readHistory();
  const newestFirst = history
    .slice()
    .sort((left, right) => String(right.createdAt || '').localeCompare(String(left.createdAt || '')))
    .slice(0, limit);
  return sendJson(res, 200, newestFirst);
}

async function handleDeleteHistory(_req, res) {
  await clearHistory();
  res.writeHead(204, { 'X-Content-Type-Options': 'nosniff' });
  res.end();
}

async function handleHistoryCsv(_req, res) {
  const history = await readHistory();
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="history.csv"',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(historyAsCsv(history));
}

async function handleStylesheet(_req, res) {
  const css = await readFile(stylePath, 'utf8');
  res.writeHead(200, {
    'Content-Type': 'text/css; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(css);
}

const routes = new Map([
  ['GET /', handleHome],
  ['GET /about', handleAbout],
  ['POST /calculate', handleCalculateForm],
  ['GET /api/calculate', handleApiCalculate],
  ['GET /api/history', handleApiHistory],
  ['DELETE /api/history', handleDeleteHistory],
  ['GET /api/history.csv', handleHistoryCsv],
  ['GET /style.css', handleStylesheet],
]);

function allowedMethods(pathname) {
  return [...routes.keys()]
    .filter((key) => key.slice(key.indexOf(' ') + 1) === pathname)
    .map((key) => key.slice(0, key.indexOf(' ')));
}

function createAppServer() {
  return createServer((req, res) => {
    const startedAt = performance.now();
    let pathname = '/';
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch {
      pathname = '/';
    }

    res.on('finish', () => {
      const elapsedMs = performance.now() - startedAt;
      console.log(`${new Date().toISOString()} ${req.method} ${pathname} ${res.statusCode} ${elapsedMs.toFixed(1)}ms`);
    });

    void (async () => {
      let url;
      try {
        url = new URL(req.url, 'http://localhost');
        pathname = url.pathname;
      } catch {
        return sendHtml(res, 400, renderMessagePage(400, 'Invalid request', 'The request URL could not be read.'));
      }

      const key = `${req.method} ${pathname}`;
      const handler = routes.get(key);
      if (handler) return await handler(req, res, url);

      const methods = allowedMethods(pathname);
      if (methods.length) {
        const allow = methods.join(', ');
        if (pathname.startsWith('/api/')) {
          return sendJson(res, 405, { error: 'Method not allowed', allowedMethods: methods }, { Allow: allow });
        }
        return sendHtml(res, 405, renderMessagePage(405, 'Method not allowed', `Use ${allow} for this path.`), { Allow: allow });
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Not found' });
      }
      return sendHtml(res, 404, renderMessagePage(404, 'Page not found', 'The requested page does not exist.'));
    })().catch((error) => {
      if (res.headersSent || res.writableEnded) return;
      if (error.statusCode === 413) {
        return sendHtml(res, 413, renderMessagePage(413, 'Request too large', 'Form submissions must be 10 KB or smaller.'));
      }
      console.error('Request failed:', error);
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 500, { error: 'The server could not complete this request.' });
      }
      return sendHtml(res, 500, renderMessagePage(500, 'Something went wrong', 'The server could not complete this request. Please try again.'));
    });
  });
}

async function startServer() {
  await ensureHistory();
  const server = createAppServer();
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, () => {
    console.log(`Campaign Progress is running at http://localhost:${port}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Unable to start the server:', error);
    process.exitCode = 1;
  });
}

module.exports = { createAppServer, historyAsCsv, startServer };

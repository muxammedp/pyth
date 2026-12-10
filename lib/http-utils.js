'use strict';

const MAX_BODY_BYTES = 10 * 1024;

function sendHtml(res, statusCode, html, headers = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(html);
}

function sendJson(res, statusCode, value, headers = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(JSON.stringify(value, null, 2));
}

function parseQuery(url) {
  return Object.fromEntries(url.searchParams.entries());
}

async function readBody(req, limitBytes = MAX_BODY_BYTES) {
  const chunks = [];
  let byteLength = 0;

  for await (const chunk of req) {
    byteLength += chunk.length;
    if (byteLength > limitBytes) {
      req.pause();
      const error = new Error('Request body is too large');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

module.exports = { MAX_BODY_BYTES, parseQuery, readBody, sendHtml, sendJson };

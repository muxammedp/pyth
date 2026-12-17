'use strict';

const { readFile } = require('node:fs/promises');
const { join } = require('node:path');

const indexPath = join(__dirname, '..', 'public', 'index.html');
const STUDENT_NAME = 'Zhuman Mukhammed';
const STUDENT_ID = '250485';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function currentDateInKazakhstan(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Qyzylorda',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatAmount(value) {
  if (!Number.isFinite(Number(value))) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Number(value));
}

function formatDate(value) {
  if (typeof value !== 'string') return 'Unknown date';
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime())) return escapeHtml(value);
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

function renderHistoryList(history) {
  const recent = [...history]
    .filter((record) => record && record.id && record.input && record.result)
    .sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)))
    .slice(0, 10);
  if (recent.length === 0) return '<p class="empty-state">No calculations saved yet. Submit the form to create the first one.</p>';

  return `<ol class="history-list">${recent.map((record) => {
    const input = record.input;
    const result = record.result;
    const href = `/?historyId=${encodeURIComponent(record.id)}#calculation`;
    const label = `${formatDate(input.today)} · ${escapeHtml(result.status || 'calculated')}`;
    const summary = `${formatAmount(input.collectedAmount)} collected of ${formatAmount(input.goalAmount)} · ${Number(result.progressPercent).toFixed(1)}%`;
    return `<li class="history-item"><a href="${href}"><span><strong>${label}</strong><br><span class="history-meta">${summary}</span></span><span class="text-link">View result</span></a></li>`;
  }).join('')}</ol>`;
}

async function renderHomePage(history, { errors = {}, values = {} } = {}) {
  let html = await readFile(indexPath, 'utf8');
  const defaults = { today: currentDateInKazakhstan() };
  for (const name of ['goalAmount', 'collectedAmount', 'startDate', 'endDate', 'today']) {
    html = html.replaceAll(`{{${name}}}`, escapeHtml(values[name] ?? defaults[name] ?? ''));
    html = html.replaceAll(`{{${name}Error}}`, escapeHtml(errors[name] || ''));
  }

  const errorNames = Object.keys(errors);
  const errorSummary = errorNames.length
    ? `<div class="error-summary" role="alert"><h3>Please correct these fields</h3><ul>${errorNames.map((name) => `<li>${escapeHtml(errors[name])}</li>`).join('')}</ul></div>`
    : '';
  html = html.replace('{{errorSummary}}', errorSummary);
  html = html.replace('{{historyList}}', renderHistoryList(history));
  return html;
}

function pageShell(title, content) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · Campaign Progress</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header class="site-header"><a class="brand" href="/">Campaign Progress</a><span class="variant-label">WT2 · Variant 23</span></header>
  <main class="page-content">${content}</main>
  <footer class="site-footer"><span>${escapeHtml(STUDENT_NAME)}</span><span>Student ID: ${escapeHtml(STUDENT_ID)}</span></footer>
</body>
</html>`;
}

function renderResultPage(record, history) {
  const { input, result } = record;
  const statusClass = {
    'on track': 'status-on-track',
    behind: 'status-behind',
    completed: 'status-completed',
    ended: 'status-ended',
  }[result.status] || 'status-on-track';
  const requiredDailyAmount = result.requiredDailyAmount === null
    ? 'Unavailable after the end date'
    : formatAmount(result.requiredDailyAmount);
  const progressBar = Math.max(0, Math.min(100, Number(result.progressPercent) || 0));
  const categoryLabel = escapeHtml(result.status);
  const createdAt = new Date(record.createdAt || currentDateInKazakhstan());
  const recordDate = Number.isFinite(createdAt.getTime())
    ? escapeHtml(new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(createdAt))
    : escapeHtml(record.createdAt || currentDateInKazakhstan());
  const body = `<section class="result-card" id="calculation" aria-labelledby="result-title">
    <p class="eyebrow">Campaign result · ${recordDate}</p>
    <h1 id="result-title">Campaign progress</h1>
    <span class="status-pill ${statusClass}">Status: ${categoryLabel}</span>
    <div class="progress-track" role="meter" aria-label="Campaign progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progressBar}"><span style="width: ${progressBar}%"></span></div>
    <dl class="metrics">
      <div class="metric"><dt>Goal reached</dt><dd>${Number(result.progressPercent).toFixed(1)}%</dd></div>
      <div class="metric"><dt>Days left</dt><dd>${result.daysLeft} ${result.daysLeft === 1 ? 'day' : 'days'}</dd></div>
      <div class="metric"><dt>Needed each day</dt><dd>${requiredDailyAmount}</dd></div>
      <div class="metric"><dt>Collected</dt><dd>${formatAmount(input.collectedAmount)} / ${formatAmount(input.goalAmount)}</dd></div>
    </dl>
    <dl class="detail-list">
      <dt>Campaign dates</dt><dd>${formatDate(input.startDate)} to ${formatDate(input.endDate)}</dd>
      <dt>Evaluated on</dt><dd>${formatDate(input.today)}</dd>
      <dt>Calculation ID</dt><dd><code>${escapeHtml(record.id)}</code></dd>
    </dl>
    <p class="result-explanation">The expected collected amount is proportional to the elapsed campaign days. Displayed amounts and percentages are rounded for readability; the calculation uses the original values.</p>
    <div class="actions"><a class="button-primary" href="/">Calculate again</a><a class="button-secondary" href="/#recent-calculations">Latest 10 calculations</a><a class="button-secondary" href="/api/history.csv">Download CSV</a></div>
  </section>
  <section class="panel history-panel" id="recent-calculations" aria-labelledby="history-title"><h2 id="history-title">Latest calculations</h2>${renderHistoryList(history)}</section>`;
  return pageShell('Campaign result', body);
}

function renderMessagePage(statusCode, title, message) {
  const body = `<section class="message-card" role="status"><p class="eyebrow">${statusCode}</p><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><a class="button-secondary" href="/">Return to the calculator</a></section>`;
  return pageShell(title, body);
}

function renderAboutPage() {
  const body = `<section class="message-card" aria-labelledby="about-title">
    <p class="eyebrow">WT2 Assignment 1 · Variant 23</p>
    <h1 id="about-title">About this project</h1>
    <dl class="detail-list">
      <dt>Student</dt><dd>${escapeHtml(STUDENT_NAME)}</dd>
      <dt>Student ID</dt><dd>${escapeHtml(STUDENT_ID)}</dd>
      <dt>Variant</dt><dd>23</dd>
      <dt>Domain</dt><dd>Charity Campaigns and Volunteering</dd>
    </dl>
    <a class="button-secondary" href="/">Return to the calculator</a>
  </section>`;
  return pageShell('About', body);
}

module.exports = {
  STUDENT_ID,
  STUDENT_NAME,
  currentDateInKazakhstan,
  escapeHtml,
  formatAmount,
  renderHistoryList,
  renderAboutPage,
  renderHomePage,
  renderMessagePage,
  renderResultPage,
};

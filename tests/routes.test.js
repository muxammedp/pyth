'use strict';

const { test, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync } = require('node:fs');
const { readFile, writeFile, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const request = require('supertest');

const directory = mkdtempSync(join(tmpdir(), 'wt2-a2-'));
process.env.DATA_DIR = directory;
const app = require('../app');
const campaignsFile = join(directory, 'campaigns.json');

const campaign = {
  title: 'Mobile library', category: 'education', goalAmount: 50000, currency: 'KZT',
  startDate: '2027-01-01', endDate: '2027-02-01', status: 'active',
};
const calculation = {
  goalAmount: 100000, collectedAmount: 45000,
  startDate: '2026-12-01', endDate: '2026-12-31', today: '2026-12-10',
};

beforeEach(async () => {
  await writeFile(campaignsFile, '[]');
  await writeFile(join(directory, 'history.json'), '[]');
});
after(() => rm(directory, { recursive: true, force: true }));

async function create(values = {}) {
  const response = await request(app).post('/campaigns').type('form')
    .send({ ...campaign, ...values }).expect(303);
  assert.match(response.headers.location, /^\/campaigns\/[a-f0-9-]{36}\?msg=created$/);
  return response.headers.location.split('?')[0];
}

test('home, about, calculator and new campaign show the student footer', async () => {
  for (const path of ['/', '/about', '/calculator', '/campaigns/new']) {
    const response = await request(app).get(path).expect('Content-Type', /html/).expect(200);
    assert.match(response.text, /<footer[^>]*>[^]*Zhuman Mukhammed[^]*250485/);
  }
});

test('campaign forms create, update and delete a persistent record', async () => {
  const path = await create();
  const original = (await request(app).get('/api' + path).expect(200)).body;
  assert.equal(original.goalAmount, 50000);
  assert.equal(original.updatedAt, original.createdAt);
  assert.deepEqual(JSON.parse(await readFile(campaignsFile, 'utf8')), [original]);
  await request(app).get(path + '/edit').expect(200, /value="Mobile library"/);
  await request(app).post(path).type('form').send({ ...campaign, goalAmount: 75000 })
    .expect('Location', path + '?msg=updated').expect(303);
  const updated = (await request(app).get('/api' + path).expect(200)).body;
  assert.equal(updated.id, original.id);
  assert.equal(updated.createdAt, original.createdAt);
  assert.equal(updated.goalAmount, 75000);
  await request(app).get(path + '?msg=updated').expect(200, /Campaign updated/);
  await request(app).post(path + '/delete').expect('Location', '/campaigns?msg=deleted').expect(303);
  await request(app).get('/api/campaigns').expect(200, []);
  await request(app).get(path).expect(404);
});

test('the schema reports all field errors together and keeps the title', async () => {
  const response = await request(app).post('/campaigns').type('form')
    .send({ ...campaign, category: 'invalid', goalAmount: '12.345', startDate: '2027-02-29', status: '' })
    .expect(400);
  assert.match(response.text, /value="Mobile library"/);
  for (const field of ['category', 'goalAmount', 'startDate', 'status']) {
    assert.ok(response.text.includes('id="' + field + '-error"'));
  }
  await request(app).get('/api/campaigns').expect(200, []);
});

test('create and update reject an end date on or before the start date', async () => {
  const path = await create();
  for (const target of ['/campaigns', path]) {
    await request(app).post(target).type('form').send({ ...campaign, endDate: campaign.startDate })
      .expect(400, /End date must be after/);
    await request(app).post(target).type('form').send({ ...campaign, title: 'x' })
      .expect(400, /at least 2 characters/);
  }
  const response = await request(app).get('/api/campaigns').expect(200);
  assert.equal(response.body.length, 1);
  assert.equal(response.body[0].endDate, campaign.endDate);
});

test('HTML escapes the title on detail, edit and list pages', async () => {
  const title = '<script>alert(1)</script>';
  const path = await create({ title });
  for (const target of [path, path + '/edit', '/campaigns', '/']) {
    const { text } = await request(app).get(target).expect(200);
    assert.ok(text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.ok(!text.includes(title));
  }
  assert.equal((await request(app).get('/api' + path)).body.title, title);
});

test('search combines text, category and status, then sorts numbers', async () => {
  await Promise.all([
    create({ goalAmount: 900 }), create({ title: 'Library books', goalAmount: 1000 }),
    create({ title: 'Library garden', category: 'environment' }),
    create({ status: 'planned' }), create({ title: 'Winter coats' }),
  ]);
  const all = await request(app).get('/api/campaigns').expect(200);
  assert.equal(all.body.length, 5);
  const response = await request(app).get('/api/campaigns')
    .query({ q: 'LiBrArY', category: 'education', status: 'active', sort: 'goalAmount', order: 'desc' })
    .expect(200);
  assert.deepEqual(response.body.map(item => item.goalAmount), [1000, 900]);
});

test('page links retain all filters and the list matches the API', async () => {
  await create({ title: 'Library A' });
  await create({ title: 'Library B' });
  const query = { q: 'library', category: 'education', sort: 'title', order: 'asc', limit: '1' };
  const first = await request(app).get('/campaigns').query(query).expect(200);
  assert.match(first.text, /Library A/);
  const link = first.text.match(/href="([^"]+)" rel="next"/)[1].replaceAll('&amp;', '&');
  const params = new URL(link, 'http://localhost').searchParams;
  assert.deepEqual(Object.fromEntries(params), { ...query, page: '2' });
  await request(app).get(link).expect(200, /rel="prev"/);
  const second = await request(app).get('/api' + link).expect(200);
  assert.deepEqual(second.body.map(item => item.title), ['Library B']);
});

test('invalid enum, order, sort and pagination return 400 in both formats', async () => {
  for (const query of ['sort=x', 'order=', 'order=up', 'page=1.5', 'limit=0', 'limit=101',
    'category=unknown', 'status=x', 'sort=title&sort=goalAmount']) {
    await request(app).get('/campaigns?' + query).expect(400).expect('Content-Type', /html/);
    const { body } = await request(app).get('/api/campaigns?' + query).expect(400);
    assert.equal(body.error, 'ValidationError');
    assert.ok(body.details[query.split('=')[0]]);
  }
});

test('missing ids and unknown routes use the right 404 format', async () => {
  for (const path of ['/api/campaigns/missing', '/api/missing']) {
    const { body } = await request(app).get(path).expect(404);
    assert.equal(body.error, 'NotFound');
    assert.ok(body.message);
  }
  await request(app).get('/missing').expect(404, /Page not found/);
  await request(app).get('/campaigns/missing/edit').expect(404);
  await request(app).post('/campaigns/missing').expect(404);
  await request(app).post('/campaigns/missing/delete').expect(404);
});

test('the API preserves the A1 result, history, CSV and clear operation', async () => {
  const { body } = await request(app).get('/api/calculate').query(calculation).expect(200);
  assert.equal(body.result.progressPercent, 45);
  assert.equal(body.result.daysLeft, 21);
  const history = await request(app).get('/api/history?limit=1').expect(200);
  assert.equal(history.body[0].createdAt, body.calculatedAt);
  await request(app).get('/api/history.csv').expect('Content-Type', /text\/csv/).expect(200, /45000/);
  await request(app).delete('/api/history').expect(204);
  await request(app).get('/api/history').expect(200, []);
});

test('the calculator redirect can be refreshed without another calculation', async () => {
  const response = await request(app).post('/calculator').type('form').send(calculation).expect(303);
  await request(app).get(response.headers.location).expect(200, /45\.0%/);
  await request(app).get(response.headers.location).expect(200);
  assert.equal((await request(app).get('/api/history')).body.length, 1);
  await request(app).post('/calculate').type('form').send(calculation).expect(200, /45\.0%/);
});

test('invalid calculator requests, unsupported methods and oversized forms', async () => {
  const response = await request(app).get('/api/calculate').expect(400);
  assert.equal(Object.keys(response.body.details).length, 5);
  await request(app).post('/calculate').type('form').send({}).expect(400);
  await request(app).get('/api/history?limit=').expect(400);
  await request(app).post('/api/campaigns').expect('Allow', 'GET').expect(405);
  await request(app).post('/calculate').type('form').send({ title: 'x'.repeat(10240) }).expect(413);
});

test('invalid JSON on disk returns a generic 500 and logs the error', async t => {
  const log = t.mock.method(console, 'error', () => {});
  await writeFile(campaignsFile, 'broken JSON');
  const response = await request(app).get('/api/campaigns').expect(500);
  assert.equal(response.body.error, 'InternalServerError');
  assert.doesNotMatch(response.text, /broken JSON|SyntaxError|repository/);
  await request(app).get('/campaigns').expect(500, /could not complete/);
  assert.equal(log.mock.callCount(), 2);
});

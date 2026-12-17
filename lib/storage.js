'use strict';

const { randomUUID } = require('node:crypto');
const { mkdir, open, readFile, writeFile } = require('node:fs/promises');
const { dirname, join } = require('node:path');

const historyPath = join(__dirname, '..', 'data', 'history.json');
let writeQueue = Promise.resolve();

async function readHistory() {
  try {
    const contents = await readFile(historyPath, 'utf8');
    const history = JSON.parse(contents);
    if (!Array.isArray(history)) {
      throw new TypeError('History data must be a JSON array');
    }
    return history;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function ensureHistory() {
  await mkdir(dirname(historyPath), { recursive: true });
  try {
    const handle = await open(historyPath, 'wx');
    try {
      await handle.writeFile('[]\n', 'utf8');
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}

function appendHistory({ input, result, createdAt = new Date().toISOString() }) {
  const record = { id: randomUUID(), input, result, createdAt };
  const operation = writeQueue.then(async () => {
    const history = await readHistory();
    history.push(record);
    await mkdir(dirname(historyPath), { recursive: true });
    await writeFile(historyPath, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
    return record;
  });

  writeQueue = operation.catch(() => undefined);
  return operation;
}

function clearHistory() {
  const operation = writeQueue.then(async () => {
    await mkdir(dirname(historyPath), { recursive: true });
    await writeFile(historyPath, '[]\n', 'utf8');
  });

  writeQueue = operation.catch(() => undefined);
  return operation;
}

module.exports = { appendHistory, clearHistory, ensureHistory, historyPath, readHistory };

'use strict';

const { constants, copyFile, mkdir, readFile, rename, writeFile } = require('node:fs/promises');
const { join } = require('node:path');

const directory = process.env.DATA_DIR || join(__dirname, '..', 'data');

function jsonStore(filename, { seed = false } = {}) {
  const file = join(directory, filename);
  let pending = Promise.resolve();
  let initializing;

  async function copySeed() {
    await mkdir(directory, { recursive: true });
    try {
      await copyFile(join(__dirname, '..', 'seeds', filename), file, constants.COPYFILE_EXCL);
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }

  async function read() {
    if (seed) {
      initializing ??= copySeed();
      await initializing;
    }
    try {
      const records = JSON.parse(await readFile(file, 'utf8'));
      if (!Array.isArray(records)) throw new Error(filename + ' must contain an array');
      return records;
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  }

  // Queue the whole read-modify-write cycle. Readers only see complete files.
  function change(edit) {
    const operation = pending.then(async () => {
      const records = await read();
      const result = edit(records);
      await mkdir(directory, { recursive: true });
      await writeFile(file + '.tmp', JSON.stringify(records, null, 2) + '\n');
      await rename(file + '.tmp', file);
      return result;
    });
    pending = operation.catch(() => {});
    return operation;
  }

  return { read, change };
}

module.exports = jsonStore;

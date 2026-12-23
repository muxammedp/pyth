'use strict';

const jsonStore = require('./json-store');
const store = jsonStore('history.json');

function append(record) {
  return store.change(history => {
    history.push(record);
    return record;
  });
}

function clear() {
  return store.change(history => { history.length = 0; });
}

module.exports = { findAll: store.read, append, clear };

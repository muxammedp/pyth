'use strict';

const jsonStore = require('./json-store');
const store = jsonStore('campaigns.json', { seed: true });

async function findById(id) {
  const campaigns = await store.read();
  return campaigns.find(campaign => campaign.id === id);
}

function insert(campaign) {
  return store.change(campaigns => {
    campaigns.push(campaign);
    return campaign;
  });
}

function update(id, changes) {
  return store.change(campaigns => {
    const campaign = campaigns.find(item => item.id === id);
    if (!campaign) return null;
    return Object.assign(campaign, changes);
  });
}

function remove(id) {
  return store.change(campaigns => {
    const index = campaigns.findIndex(campaign => campaign.id === id);
    if (index === -1) return null;
    return campaigns.splice(index, 1)[0];
  });
}

module.exports = { findAll: store.read, findById, insert, update, remove };

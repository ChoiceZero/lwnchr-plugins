#!/usr/bin/env node
// Checks how plugins read what stores and launchers answer, with made-up answers in place of lwnchr and the network.
// Usage: node scripts/test-plugins.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const load = (id, LW = {}) => {
  let plugin;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, `../plugins/${id}/main.js`), 'utf8'), { LW, lwnchr: { register: p => { plugin = p; } } });
  return plugin;
};
const LW = { norm: s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, ''), decodeEntities: String, steamLang: () => 'english' };
const plain = v => JSON.parse(JSON.stringify(v));

(async () => {
  // Epic's list of free games also has games that are only discounted.
  const promo = (title, percent, more) => ({ id: title, title, promotions: { promotionalOffers: [{ promotionalOffers: [{ startDate: '2026-01-01', endDate: '2026-01-08', discountSetting: { discountPercentage: percent } }] }] }, ...more });
  const epic = elements => ({ fetchJSON: async () => ({ data: { Catalog: { searchStore: { elements } } } }), region: 'jp', lang: 'en' });
  const free = await load('epic-store').trending(epic([promo('Free', 0, { productSlug: '[]', urlSlug: 'free-game' }), promo('Cheaper', 50), { id: 'x', title: 'Later', promotions: null }]));
  assert.deepEqual(plain(free.map(g => [g.name, g.url])), [['Free', 'https://store.epicgames.com/p/free-game']]);

  // Yen have no smaller unit, and lwnchr takes prices in hundredths.
  const price = (originalPrice, currencyCode, decimals) => ({ price: { totalPrice: { originalPrice, currencyCode, currencyInfo: { decimals } } } });
  const offers = await load('game-giveaways', LW).offers({ ...epic([promo('Yen', 0, price(3520, 'JPY', 0)), promo('Dollars', 0, price(1999, 'USD', 2)), promo('No price', 0)]), config: { epic: true } });
  assert.deepEqual(plain(offers.items.map(o => o.price)), [{ cents: 0, base: 352000, discount: 100, currency: 'JPY' }, { cents: 0, base: 1999, discount: 100, currency: 'USD' }, { cents: 0 }]);

  // Two installs of one game in Lutris share a slug; the same game in a second Lutris folder is listed once.
  const row = (id, name) => ({ id, name, slug: 'quake', installed: 1, playtime: id }), dbs = { '/h/.local/share/lutris/pga.db': [row(1, 'Quake'), row(2, 'Quake (mods)')], '/h/.var/app/net.lutris.Lutris/data/lutris/pga.db': [row(7, 'Quake')] };
  const lutris = load('lutris', { sqliteRows: (db, table) => table === 'games' ? db : [] });
  const ctx = { home: '/h', config: {}, lines: () => [], join: (...p) => p.join('/'), fs: { readBytes: async p => dbs[p] } };
  assert.deepEqual(plain((await lutris.scan(ctx)).map(g => g.path)), ['lutris:rungameid/1', 'lutris:rungameid/2']);
  assert.equal((await lutris.playtime({ ...ctx, game: { path: 'lutris:rungameid/2' } })).minutes, 120);

  // Titles that only differ in letters outside a-z are different games; accents and trademark signs don't count.
  const want = '龍が如く5', other = 'ペルソナ5';
  const steam = (name, ...names) => load('steam-store', LW).details({ lang: 'en', game: { name }, fetchJSON: async url => url.includes('storesearch')
    ? { items: names.map((n, id) => ({ name: n, id: id + 1 })) } : Object.fromEntries(names.map((n, id) => [id + 1, { success: true, data: { name: n } }])) });
  assert.equal(await steam(want, other), null);
  assert.equal((await steam(want, other, want)).steamAppId, '2');
  assert.equal((await steam('Pokemon Quest', 'Pokémon™ Quest')).steamAppId, '1');

  const xbox = names => load('openxbl', LW).achievements({ config: { apiKey: 'k' }, game: { name: want }, fetchJSON: async url => url.endsWith('/achievements')
    ? { titles: names.map(name => ({ name, titleId: name })) } : { achievements: [{ id: 1, name: decodeURIComponent(url.split('/').pop()) }] } });
  assert.equal(await xbox([other]), null);
  assert.equal((await xbox([other, want])).list[0].name, want);

  const rpcs3 = sets => load('rpcs3', { ...LW, parseTrophyXml: t => ({ title: t, trophies: [{ id: 0, name: t }] }), parseTropusr: () => ({}) }).achievements({ platform: 'linux', lang: 'en', home: '/h', config: {}, lines: () => [], join: (...p) => p.join('/'),
    game: { platform: 'emulator', name: want }, fs: { list: async () => sets, read: async p => p.endsWith('TROPCONF.SFM') ? p.split('/').at(-2) : null, readBytes: async () => [1] } });
  assert.equal(await rpcs3([other]), null);
  assert.equal((await rpcs3([other, want])).list[0].name, want);

  console.log('plugins: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });

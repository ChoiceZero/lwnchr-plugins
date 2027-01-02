#!/usr/bin/env node
// Checks what the Advanced statistics plugin records and reports, with a made-up library and clock.
// Usage: node scripts/test-advanced-stats.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

process.env.TZ = 'UTC';
let now = 0, plugin;
class Clock extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../plugins/advanced-stats/main.js'), 'utf8'), { Date: Clock, Intl, lwnchr: { register: p => { plugin = p; } } });

const at = s => Date.parse(`${s}Z`), H = 3600e3;
const game = (id, more) => ({ id, name: id.toUpperCase(), platform: 'local', genres: 'Action, Indie', tags: [], playMs: 0, launches: 0, sessions: [], recorded: null, achievements: null, hidden: false, ...more });
let saved = null;
// Each run gets the last run's record as JSON, as lwnchr keeps it.
async function run(when, games, { owned = null, lang = 'en', config = {} } = {}) {
  now = at(when);
  const r = await plugin.stats({ lang, config, saved, library: async () => ({ games: JSON.parse(JSON.stringify(games)), owned }) });
  saved = JSON.parse(JSON.stringify(r.save));
  return r;
}
const block = (r, page, title) => r.pages.find(p => p.id === page).blocks.find(b => b.title === title);
const tile = (r, page, label) => r.pages.find(p => p.id === page).blocks.flatMap(b => b.type === 'tiles' ? b.items : []).find(i => i.label === label);
const mins = (map, key) => Object.values(map[key] || {}).reduce((a, b) => a + b, 0);

(async () => {
  const own = (...keys) => keys.map(k => ({ key: `steam:${k}`, service: 'steam', name: `Game ${k}` }));
  // Crosses midnight and the Wrapped year (30 November to 1 December).
  const a = game('a', { playMs: 5 * H, launches: 3, sessions: [{ t: at('2025-06-10T10:00:00'), ms: 2 * H }, { t: at('2025-11-30T23:00:00'), ms: 2 * H }, { t: at('2025-12-05T10:00:00'), ms: H }] });
  const b = game('b', { platform: 'steam', recorded: { minutes: 600, lastPlayed: at('2025-12-01T10:00:00'), at: at('2025-12-06T09:00:00') } });
  let r = await run('2025-12-06T09:00:00', [a, b], { owned: own(1, 2) });
  assert.equal(mins(saved.days, '2025-11-30'), 60);
  assert.equal(mins(saved.days, '2025-12-01'), 60);
  assert.deepEqual(saved.extra, {}, 'time from before the first run has no day');
  assert.equal(tile(r, 'overview', 'Total playtime').value, '15 h');
  assert.equal(saved.fresh.length, 0, 'what is owned at the first look is not new');
  assert.deepEqual([...r.wrapped].map(w => w.year), [2025]);
  assert.equal(r.wrapped[0].slides.find(s => s.title === 'You played for').value, '3 h', 'December belongs to the next Wrapped');

  // The same platform total read again adds nothing; growth goes to the day the platform names.
  await run('2025-12-06T10:00:00', [a, b]);
  assert.deepEqual(saved.extra, {});
  b.recorded = { minutes: 690, lastPlayed: at('2025-12-06T20:00:00'), at: at('2025-12-07T09:00:00') };
  r = await run('2025-12-07T09:00:00', [a, b], { owned: own(1, 2, 3) });
  assert.equal(mins(saved.extra, '2025-12-06'), 90);
  assert.deepEqual(saved.fresh.map(g => g.name), ['Game 3']);
  assert.equal(tile(r, 'overview', 'Current streak').value, '2 days');

  // Time lwnchr tracked itself isn't counted twice when the platform's total includes it, and a store that fails to
  // load once doesn't make its games new.
  b.sessions = [{ t: at('2025-12-07T18:00:00'), ms: H }];
  b.recorded = { minutes: 750, lastPlayed: at('2025-12-07T19:00:00'), at: at('2025-12-08T09:00:00') };
  await run('2025-12-07T20:00:00', [a, { ...b, recorded: null }], { owned: [] });
  await run('2025-12-08T09:00:00', [a, b], { owned: own(1, 2, 3) });
  assert.equal(mins(saved.extra, '2025-12-07'), 0);
  assert.equal(mins(saved.days, '2025-12-07'), 60);
  assert.equal(saved.fresh.length, 1);

  // After a long break the day is unknown, so the time counts for the month and for no day.
  b.recorded = { minutes: 1350, lastPlayed: at('2026-02-20T19:00:00'), at: at('2026-03-01T09:00:00') };
  r = await run('2026-03-01T09:00:00', [a, b]);
  assert.equal(mins(saved.extra, '2026-02'), 600);
  assert.equal([...block(r, 'overview', 'Playtime, last 30 days').items].reduce((x, i) => x + i.value, 0), 0);

  // A removed game keeps its history; a hidden one counts only when asked. No Wrapped for 2026 before 1 December.
  r = await run('2026-11-30T12:00:00', [{ ...b, hidden: true }]);
  assert.deepEqual([...block(r, 'games', 'Most played ever').items].map(i => i.label), ['A']);
  assert.deepEqual([...r.wrapped].map(w => w.year), [2025]);
  r = await run('2026-12-01T00:00:00', [b], { lang: 'es', config: { goal: '10' } });
  assert.deepEqual([...r.wrapped].map(w => [w.year, w.title]), [[2026, 'Tu resumen de 2026'], [2025, 'Tu resumen de 2025']]);
  assert.ok(tile(r, 'overview', 'Objetivo semanal'));

  // Launchers that close at once leave sessions of seconds. Games or months that only add up to a minute together don't fail.
  const brief = (id, ...days) => game(id, { sessions: days.map(d => ({ t: at(`${d}T10:00:00`), ms: 36e3 })) });
  saved = null;
  r = await run('2026-12-02T00:00:00', [brief('a', '2026-05-01'), brief('b', '2026-05-01')]);
  assert.equal(r.wrapped.length, 0);
  saved = null;
  r = await run('2026-12-02T00:00:00', [brief('a', '2026-05-01', '2026-06-01')]);
  assert.equal(r.wrapped[0].slides.find(s => s.title === 'Your biggest month').value, 'May');

  // An empty library doesn't fail, in either language.
  saved = null;
  for (const lang of ['en', 'es', 'fr']) { r = await run('2026-12-02T00:00:00', [], { lang, owned: [] }); assert.equal(r.wrapped.length, 0); }
  console.log('advanced-stats: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });

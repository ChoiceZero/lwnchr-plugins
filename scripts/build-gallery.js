#!/usr/bin/env node
// Regenerates gallery.json from plugins/*/plugin.json, themes/*.json, bigthemes/*.json and languages/*.json, and checks each one.
// Usage: node scripts/build-gallery.js        (writes gallery.json)
//        node scripts/build-gallery.js --check (fails if gallery.json is out of date)
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const ID = /^[a-z0-9][a-z0-9-]{0,40}$/; // lwnchr skips longer ids
const LANG_ID = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;
const TYPES = ['library', 'achievements', 'metadata', 'apps', 'emulators', 'stats', 'database', 'offers', 'pages', 'keys'];
const META_HOOKS = ['details', 'trending', 'search', 'items', 'live', 'prices', 'wishlist'];
const PERMS = ['fs', 'registry', 'network', 'library'];
const POLICY_KEYS = ['collects', 'purpose', 'storage', 'sharing', 'retention', 'control'];
const policyOk = d => d && POLICY_KEYS.every(k => k === 'collects' ? Array.isArray(d[k]) && d[k].length && d[k].every(v => typeof v === 'string' && v.trim()) : typeof d[k] === 'string' && d[k].trim());
const META = ['id', 'name', 'version', 'author', 'description', 'license', 'repository'];
const errors = [];
const need = (cond, where, msg) => { if (!cond) errors.push(`${where}: ${msg}`); };
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined).map(k => [k, obj[k]]));
const dirs = dir => fs.readdirSync(path.join(root, dir)).sort();

const plugins = dirs('plugins').filter(d => fs.existsSync(path.join(root, 'plugins', d, 'plugin.json'))).map(d => {
  const where = `plugins/${d}/plugin.json`, m = read(where);
  need(m.id === d, where, `id "${m.id}" must match the folder name`);
  need(ID.test(m.id || ''), where, 'id must be lowercase letters, digits and dashes');
  for (const k of META) need(typeof m[k] === 'string' && m[k], where, `${k} is missing`);
  need(TYPES.includes(m.type), where, `type must be one of: ${TYPES.join(', ')}`);
  need(/^[\w.-]+\.js$/.test(m.entry || '') && fs.existsSync(path.join(root, 'plugins', d, m.entry || '')), where, 'entry must name a .js file in the folder');
  need(Array.isArray(m.permissions) && m.permissions.every(p => PERMS.includes(p)), where, `permissions must be a list of: ${PERMS.join(', ')}`);
  need(!m.hosts || (Array.isArray(m.hosts) && m.hosts.every(h => /^[a-z0-9.-]+$/i.test(h))), where, 'hosts must be a list of host names');
  need(m.type !== 'metadata' || (Array.isArray(m.provides) && m.provides.length && m.provides.every(h => META_HOOKS.includes(h))), where, `provides must be a list of: ${META_HOOKS.join(', ')}`);
  need(m.tab == null || (typeof m.tab === 'object' && [m.tab.label, m.tab.before].every(v => v == null || typeof v === 'string')), where, 'tab must be { "label": text, "before": page }');
  need(m.keys == null || (Array.isArray(m.keys) && m.keys.length <= 20 && new Set(m.keys.map(k => k?.id)).size === m.keys.length
    && m.keys.every(k => ID.test(k?.id || '') && typeof k.label === 'string' && k.label.trim() && (k.key == null || typeof k.key === 'string'))), where, 'keys must be a list of up to 20 { "id", "label", "key" }');
  need(m.type !== 'keys' || m.keys?.length, where, 'a plugin of type "keys" must list its keys');
  need(m.priority == null || Number.isFinite(m.priority), where, 'priority must be a number');
  need(m.dataPolicy == null || (policyOk(m.dataPolicy.en) && Object.values(m.dataPolicy).every(policyOk)), where, `dataPolicy needs, for "en" and any other language: ${POLICY_KEYS.join(', ')}`);
  need(!m.permissions?.includes('library') || m.dataPolicy, where, 'a plugin with the "library" permission needs a dataPolicy');
  return { ...pick(m, [...META, 'type', 'platform', 'platforms', 'permissions', 'hosts', 'provides', 'keys', 'priority', 'requires', 'conflicts', 'minAppVersion']), path: `plugins/${d}` };
});

const themesIn = dir => dirs(dir).filter(f => f.endsWith('.json')).map(f => {
  const where = `${dir}/${f}`, t = read(where);
  need(t.id === f.slice(0, -5), where, `id "${t.id}" must match the file name`);
  need(ID.test(t.id || ''), where, 'id must be lowercase letters, digits and dashes');
  for (const k of META) need(typeof t[k] === 'string' && t[k], where, `${k} is missing`);
  return { ...pick(t, [...META, 'scheme']), path: where };
});
const themes = themesIn('themes'), bigThemes = themesIn('bigthemes'); // bigThemes: for big screen only

const languages = dirs('languages').filter(f => f.endsWith('.json')).map(f => {
  const where = `languages/${f}`, l = read(where);
  need(l.id === f.slice(0, -5), where, `id "${l.id}" must match the file name`);
  need(LANG_ID.test(l.id || ''), where, 'id must be a language code, like fr or pt-BR');
  for (const k of META) need(typeof l[k] === 'string' && l[k], where, `${k} is missing`);
  need(l.strings && typeof l.strings === 'object', where, 'strings is missing');
  return { ...pick(l, META), path: where };
});

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const out = JSON.stringify({
  name: 'lwnchr default gallery',
  description: 'The plugins, themes and languages made for lwnchr. Nearly all of them ship with it.',
  plugins,
  themes,
  bigThemes,
  languages,
}, null, 2) + '\n';
const file = path.join(root, 'gallery.json');

if (process.argv.includes('--check')) {
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (current !== out) {
    console.error('gallery.json is out of date: run node scripts/build-gallery.js');
    process.exit(1);
  }
  console.log(`gallery.json is up to date (${plugins.length} plugins, ${themes.length} themes, ${bigThemes.length} big screen themes, ${languages.length} languages)`);
} else {
  fs.writeFileSync(file, out);
  console.log(`Wrote gallery.json (${plugins.length} plugins, ${themes.length} themes, ${bigThemes.length} big screen themes, ${languages.length} languages)`);
}

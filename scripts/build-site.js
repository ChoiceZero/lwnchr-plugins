#!/usr/bin/env node
// Builds the gallery site into _site from gallery.json, the plugin and theme files, and site/ (styles, script, icon).
// Usage: node scripts/build-site.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..'), out = path.join(root, '_site');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const json = f => JSON.parse(read(f));
const gallery = json('gallery.json');
const LOGO = vm.runInNewContext(`${read('site/logos.js')};LOGO`);
const REPO = 'https://github.com/ChoiceZero/lwnchr-plugins', APP = 'https://github.com/ChoiceZero/lwnchr';
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const https = v => /^https:\/\//.test(v || '') ? v : REPO;

/* ---------- wording ---------- */
const TYPES = {
  library: ['Game libraries', 'Find the games you installed and the ones you own.', '<path d="M7 11h4M9 9v4M15.5 12h.01M18 10h.01"/><path d="M17 6H7a4 4 0 0 0-3.9 3.2l-1 5.3a2.5 2.5 0 0 0 4.3 2.1L8 15h8l1.6 1.6a2.5 2.5 0 0 0 4.3-2.1l-1-5.3A4 4 0 0 0 17 6z"/>'],
  achievements: ['Achievements', 'Bring in achievements and trophies.', '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M10 17h4"/>'],
  metadata: ['Artwork and prices', 'Fetch covers, descriptions, charts and prices.', '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>'],
  apps: ['Apps', 'List the programs on your computer.', '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'],
  emulators: ['Emulators', 'Choose from more emulators to run your games.', '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M8 10.5h4M10 8.5v4M15.5 10.5h.01"/>'],
  stats: ['Statistics', 'See how, when and what you play.', '<path d="M4 20h16M7 16v-5M12 16V5M17 16V9"/>'],
  database: ['Databases', 'Look up charts, prices, players and everything else about a game.', '<path d="M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>'],
  offers: ['Deals and giveaways', 'See what shops give away or sell for less.', '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-4-6-4-6-1.5S9 7 12 7c3 0 6 .5 6-1.5S13.5 3 12 7z"/>'],
  keys: ['Keys', 'Add actions you start with a key.', '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M8 14h8"/>'],
  pages: ['Pages', 'Add a tab with pages of their own.', '<path d="M4 6h16M4 12h16M4 18h16"/>'],
};
const SYSTEMS = { windows: 'Windows', linux: 'Linux', macos: 'macOS' };
const systems = p => (p.platforms?.length ? p.platforms : Object.keys(SYSTEMS)).map(s => SYSTEMS[s] || s);
const access = p => {
  const list = [p.permissions?.includes('fs') && 'Reads files on your computer', p.permissions?.includes('registry') && 'Reads the Windows registry',
    p.permissions?.includes('library') && 'Reads your lwnchr library, playtime and sessions', p.permissions?.includes('network') && `Connects to ${(p.hosts || []).join(', ')}`].filter(Boolean);
  return list.length ? list : ['No special access'];
};

// A plugin's data usage policy, with the same headings as in lwnchr's install dialog.
const POLICY = [['collects', 'What it collects'], ['purpose', 'What for'], ['storage', 'Where it is kept'], ['sharing', 'Who it is shared with'], ['retention', 'How long it is kept'], ['control', 'How to stop it and delete the data']];
const policy = d => d ? `<section aria-labelledby="h-policy"><div class="head"><div><h2 id="h-policy">Data usage policy</h2><p>lwnchr shows this before it installs the plugin, and the plugin doesn't run until you accept it.</p></div></div>
<div class="text policy">${POLICY.map(([k, l]) => `<h3>${l}</h3>${k === 'collects' ? `<ul>${d[k].map(v => `<li>${esc(v)}</li>`).join('')}</ul>` : `<p>${esc(d[k])}</p>`}`).join('')}</div></section>` : '';

/* ---------- parts ---------- */
const svg = body => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const WARN = svg('<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>');
const icon = p => LOGO[p.platform] ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${LOGO[p.platform]}"/></svg>` : svg(TYPES[p.type][2]);
const add = (kind, e) => `<a class="btn primary" data-add="${esc(e.name)}" href="lwnchr://install?kind=${kind}&amp;id=${esc(e.id)}" aria-label="Add ${esc(e.name)} to lwnchr">Add to lwnchr</a>`;

const notice = up => `<aside class="notice" aria-labelledby="notice-h">${WARN}<div>
  <h2 id="notice-h">No third-party plugins on this site</h2>
  <p>Plugins by other people can't be listed here, for legal and safety reasons. If one held malware or a scam, the person who runs this site would be responsible for it.</p>
  <p>Feel free to create a community marketplace of your own, at your own risk. lwnchr can install from it, and warns people that it is third-party. <a href="${up}community.html">How community galleries work</a></p>
</div></aside>`;

// A theme as this site's CSS variables. The accent is moved towards the text color until it can be read as text.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => rgb(h).map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
const DARK = json('themes/dark.json').colors;
function vars(t) {
  const c = { ...DARK, 'on-accent': '#ffffff', ...t.colors };
  for (const k of ['bg', 'raise', 'text', 'accent']) if (!/^#[\da-f]{6}$/i.test(c[k])) throw new Error(`themes/${t.id}.json: ${k} must be #rrggbb for the site's preview`);
  let text = c.accent;
  for (let i = 1; i <= 20 && Math.min(contrast(text, c.bg), contrast(text, c.raise)) < 4.6; i++) text = mix(c.accent, c.text, i / 20);
  return { ...Object.fromEntries(Object.entries(c).map(([k, v]) => [`--${k}`, v])), '--accent-text': text, 'color-scheme': t.scheme === 'light' ? 'light' : 'dark' };
}
const CORE = ['dark', 'light', 'studio'];
const themes = gallery.themes.map(e => { const t = json(e.path); return { ...e, ...t, path: e.path, vars: vars(t) }; })
  // Palettes first, then the themes lwnchr has had from the start.
  .sort((a, b) => CORE.includes(a.id) - CORE.includes(b.id) || a.name.localeCompare(b.name));

// lwnchr's window in miniature: the theme's colors, corners and layout.
function shot(t) {
  const L = t.layout || {}, right = L.sidebar === 'right', r = t.radius || {};
  const row = (on, w) => `<div class="s-row${on ? ' on' : ''}"><b></b><span><i style="width:${w}%"></i><i class="dim" style="width:${w * 0.6}%"></i></span></div>`;
  const css = [...Object.entries(t.vars), ['--radius', `${r.large ?? 10}px`]].map(([k, v]) => `${k}:${v}`).join(';') + (t.wallpaper ? `;background:${t.wallpaper.image.startsWith('data:') ? `center / cover url(${t.wallpaper.image})` : t.wallpaper.image}` : '');
  return `<div class="shot${right ? ' right' : ''}${L.panel === 'bottom' ? ' bottom' : ''}${L.toolbar === 'bottom' ? ' bar-end' : ''}${L.sidebar === 'hidden' ? ' tabs' : ''}${L.toolbar === 'left' ? ' bar-left' : ''}" style="${esc(css)}" aria-hidden="true">
    <div class="s-bar"><i></i><i></i><i class="dot"></i></div>
    <div class="s-side"><i></i><i class="on"></i><i></i><i></i></div>
    <div class="s-list">${row(0, 62)}${row(1, 48)}${row(0, 70)}${row(0, 54)}</div>
    <div class="s-panel"><div class="art"></div><i style="width:70%"></i><i class="dim" style="width:90%"></i><i class="dim" style="width:55%"></i><b></b></div>
  </div>`;
}
const themeCard = t => `<li class="theme" data-item data-type="${t.vars['color-scheme']}" data-text="${esc(`${t.name} ${t.description}`.toLowerCase())}">
  ${shot(t)}
  <div class="theme-t"><h3>${esc(t.name)}</h3><span class="meta">v${esc(t.version)}</span></div>
  <p>${esc(t.description)}</p>
  <div class="acts">${add('theme', t)}<button class="btn" type="button" data-try="${esc(t.id)}" aria-pressed="false" hidden>Try on this page</button></div>
</li>`;

const pluginCard = (p, up = '') => `<li class="plugin" data-item data-type="${esc(p.type)}" data-systems="${esc((p.platforms?.length ? p.platforms : Object.keys(SYSTEMS)).join(' '))}" data-text="${esc(`${p.name} ${p.description} ${TYPES[p.type][0]}`.toLowerCase())}">
  <div class="plugin-h"><span class="ico">${icon(p)}</span><h3><a href="${up}plugins/${esc(p.id)}.html">${esc(p.name)}</a></h3></div>
  <p>${esc(p.description)}</p>
  <div class="plugin-f"><span class="meta">${esc(systems(p).join(', '))}</span>${add('plugin', p)}</div>
</li>`;

function page(file, { title, description, nav, body }) {
  const up = '../'.repeat(file.split('/').length - 1);
  const link = (href, label, key, cls = '') => `<a href="${href}"${cls && ` class="${cls}"`}${nav === key ? ' aria-current="page"' : ''}>${label}</a>`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="dark light">
<link rel="icon" href="${up}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}site.css">
<script src="${up}themes.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="in">
  <a class="brand" href="${up}index.html"><img src="${up}icon.svg" alt="" width="26" height="26"><span>lwnchr <span class="sub">gallery</span></span></a>
  <nav aria-label="Site">
    ${link(`${up}plugins.html`, 'Plugins', 'plugins')}
    ${link(`${up}themes.html`, 'Themes', 'themes')}
    ${link(`${up}bigscreen.html`, 'Big screen', 'big')}
    ${link(`${up}community.html`, 'Community', 'community')}
    <a class="btn hide-sm" href="https://choicezero.github.io/lwnchr/">Get lwnchr</a>
  </nav>
</div></header>
<main id="main" class="wrap">
${body(up)}
</main>
<footer class="foot"><div class="in">
  <p>The default plugin and theme gallery for <a href="${APP}">lwnchr</a>, a quiet launcher for games and apps. GPL-3.0-or-later. lwnchr does not endorse piracy.</p>
  <ul><li><a href="${REPO}">Gallery source</a></li><li><a href="${up}community.html">Community galleries</a></li><li><a href="${APP}/issues">Report a problem</a></li><li>${link(`${up}report.html`, 'DMCA takedowns and reports', 'report')}</li></ul>
</div></footer>
<div class="bar" id="trying" hidden><span><b></b> on this page</span><button class="btn" type="button">Back to Dark</button></div>
<div class="bar" id="sent" role="status" hidden></div>
<script src="${up}site.js"></script>
</body>
</html>
`;
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
  fs.writeFileSync(path.join(out, file), html);
}

const search = (label, ph) => `<label class="search"><span class="sr-only">${label}</span>${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>')}<input type="search" id="q" name="q" placeholder="${ph}" autocomplete="off" spellcheck="false"></label>`;
const chips = (name, label, list) => `<div class="chips" role="group" aria-label="${label}">${list.map(([v, l], i) => `<button type="button" data-filter="${name}" data-v="${v}" aria-pressed="${!i}">${l}</button>`).join('')}</div>`;

/* ---------- pages ---------- */
fs.rmSync(out, { recursive: true, force: true });
const byType = type => gallery.plugins.filter(p => p.type === type);
const HOME = { library: ['steam', 'epic', 'gog'], achievements: ['retroachievements', 'rpcs3', 'steam-web'], metadata: ['steam-store', 'steamgriddb', 'cheapshark'] };

page('index.html', {
  title: 'lwnchr gallery: plugins and themes',
  description: 'Plugins and themes for the lwnchr game and app launcher. Pick one and add it with one click.',
  body: () => `<section class="intro">
  <h1>Make lwnchr yours</h1>
  <p>${gallery.plugins.length} plugins that connect your stores and services, and ${gallery.themes.length} themes to change how it looks. Press <b>Add to lwnchr</b> and confirm in the app.</p>
  <form class="find" action="plugins.html">${search('Search plugins', 'Search plugins, such as Steam or trophies')}<button class="btn primary">Search</button></form>
</section>
<section aria-labelledby="h-themes"><div class="head"><h2 id="h-themes">Themes</h2><a href="themes.html">All ${themes.length} themes</a></div>
<ul class="themes">${['moss', 'midnight', 'paper'].map(id => themes.find(t => t.id === id)).filter(Boolean).map(themeCard).join('')}</ul></section>
${Object.entries(HOME).map(([type, ids]) => `<section aria-labelledby="h-${type}"><div class="head"><div><h2 id="h-${type}">${TYPES[type][0]}</h2><p>${TYPES[type][1]}</p></div><a href="plugins.html?type=${type}">All ${byType(type).length}</a></div>
<ul class="plugins">${ids.map(id => gallery.plugins.find(p => p.id === id)).filter(Boolean).map(p => pluginCard(p)).join('')}</ul></section>`).join('\n')}
${notice('')}`,
});

page('plugins.html', {
  title: 'Plugins for lwnchr',
  description: 'Game libraries, achievements, artwork, prices, apps and statistics for the lwnchr launcher.',
  nav: 'plugins',
  body: () => `<div class="title"><h1>Plugins</h1><p>Every plugin runs in a sandbox and can only use the access its page lists. All but the statistics plugin also ship inside lwnchr, so adding one of those matters when this gallery has a newer version.</p></div>
<div class="tools">${search('Search plugins', 'Search plugins')}
${chips('type', 'Kind of plugin', [['', 'All'], ...Object.entries(TYPES).map(([k, [l]]) => [k, l])])}
${chips('system', 'System', [['', 'Any system'], ...Object.entries(SYSTEMS)])}</div>
<ul class="plugins">${gallery.plugins.map(p => pluginCard(p)).join('')}</ul>
<p class="none" role="status" hidden>No plugin matches. Try another word or filter.</p>
${notice('')}`,
});

page('themes.html', {
  title: 'Themes for lwnchr',
  description: 'Colors and layouts for the lwnchr launcher. Try each one on the page before you add it.',
  nav: 'themes',
  body: () => `<div class="title"><h1>Themes</h1><p>Each preview is drawn in the theme's own colors, corners and layout. <span data-js hidden>Try one to recolor this whole site.</span></p></div>
<div class="tools">${chips('type', 'Light or dark', [['', 'All'], ['dark', 'Dark'], ['light', 'Light']])}</div>
<ul class="themes">${themes.map(themeCard).join('')}</ul>
${notice('')}`,
});

page('bigscreen.html', {
  title: 'Big screen themes for lwnchr',
  description: 'Layouts for big screen in the lwnchr launcher, for a TV or a handheld.',
  nav: 'big',
  body: () => `<div class="title"><h1>Big screen themes</h1><p>Layouts for big screen, for a TV or a handheld. They work beside any app theme. They need a lwnchr newer than 1.1.1, which already includes them: add one here to get a newer version of it.</p></div>
<ul class="themes">${gallery.bigThemes.map(t => `<li class="theme">
  <img class="big-img" src="big/${esc(t.id)}.webp" width="960" height="540" loading="lazy" alt="lwnchr's big screen with the ${esc(t.name)} theme.">
  <div class="theme-t"><h2>${esc(t.name)}</h2><span class="meta">v${esc(t.version)}</span></div>
  <p>${esc(t.description)}</p>
  <div class="acts">${add('big', t)}</div>
</li>`).join('')}</ul>
${notice('')}`,
});

for (const p of gallery.plugins) {
  const m = json(`${p.path}/plugin.json`);
  const row = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  page(`plugins/${p.id}.html`, {
    title: `${p.name}, a plugin for lwnchr`,
    description: p.description,
    nav: 'plugins',
    body: up => `<nav class="crumb" aria-label="Breadcrumb"><a href="${up}plugins.html">Plugins</a> / <a href="${up}plugins.html?type=${p.type}">${TYPES[p.type][0]}</a></nav>
<article class="item"><div class="item-h"><span class="ico">${icon(p)}</span><div><h1>${esc(p.name)}</h1><span class="meta">Version ${esc(p.version)} by ${esc(p.author)}</span></div>${add('plugin', p)}</div>
<p class="lead">${esc(p.description)}</p>
<div class="cols"><section><h2>What it can access</h2><ul>${access(p).map(a => `<li>${esc(a)}</li>`).join('')}</ul>
<p class="meta">The sandbox refuses everything else. lwnchr shows this list again before it installs the plugin.</p>
${m.settings?.length ? `<h2>Settings</h2><ul>${m.settings.map(s => `<li>${esc(s.label || s.key)}${s.secret ? ' <span class="meta">(kept out of exports unless you include it)</span>' : ''}</li>`).join('')}</ul>` : ''}</section>
<dl>${row('Works on', esc(systems(p).join(', ')))}${row('Needs', esc([p.minAppVersion && `lwnchr ${p.minAppVersion} or newer`, ...(p.requires || [])].filter(Boolean).join(', ')))}${row('Can\'t run beside', esc((p.conflicts || []).join(', ')))}${row('License', esc(p.license))}${row('Code', `<a href="${esc(https(p.repository))}/tree/main/${esc(p.path)}">Read it on GitHub</a>`)}</dl></div></article>
${policy(m.dataPolicy?.en)}
<section aria-labelledby="h-more"><div class="head"><h2 id="h-more">More ${byType(p.type).length > 1 ? TYPES[p.type][0].toLowerCase() : 'plugins'}</h2></div><ul class="plugins">${gallery.plugins.filter(q => q.id !== p.id && q.type === p.type).slice(0, 3).map(q => pluginCard(q, up)).join('') || gallery.plugins.filter(q => q.id !== p.id).slice(0, 3).map(q => pluginCard(q, up)).join('')}</ul></section>`,
  });
}

page('community.html', {
  title: 'Community galleries for lwnchr',
  description: 'Why this site lists no third-party plugins, and how to run a gallery of your own.',
  nav: 'community',
  body: () => `<article class="text"><h1>Community galleries</h1>
<h2>Why third-party plugins aren't here</h2>
<p>Third-party plugins can't be added to this site, for legal and safety reasons. A plugin is code that runs on other people's computers. If one listed here held malware or a scam, the person who runs this site would be responsible, and nobody can check every update of someone else's code.</p>
<h2>Make your own marketplace</h2>
<p>Feel free to create a community marketplace. You run it at your own risk: you are responsible for what it lists, and the lwnchr developers don't review, control or endorse it.</p>
<ol><li>Put your plugins and themes in a public GitHub repository or any <code>https://</code> folder, with a <code>gallery.json</code> at its root. The <a href="${REPO}#make-a-gallery">README</a> describes the format.</li>
<li>Tell people to paste its address in <b>Settings → Gallery</b> in lwnchr.</li>
<li>Or put install links on your own site.</li></ol>
<h2>Install links</h2>
<p>The buttons on this site are links that open lwnchr. They work for any gallery:</p>
<pre><code>lwnchr://install?kind=plugin&amp;id=<b>my-plugin</b>&amp;gallery=<b>https%3A%2F%2Fgithub.com%2Fyou%2Fyour-gallery</b></code></pre>
<p>Fill in your gallery to get a link:</p>
<form class="maker" id="maker" hidden><label>Gallery address<input class="input" name="gallery" type="url" placeholder="https://github.com/you/your-gallery" required></label>
<label>Kind<select class="input" name="kind"><option value="plugin">Plugin</option><option value="theme">Theme</option><option value="big">Big screen theme</option><option value="lang">Language</option></select></label>
<label>Id in gallery.json<input class="input" name="id" pattern="[A-Za-z0-9\\-]+" placeholder="my-plugin" required></label>
<output class="input"></output></form>
<h2>If you install from one</h2>
<p>lwnchr shows a warning before it installs anything that isn't from this gallery, with its address and the access it asks for. Read both. Install only from people you trust: a plugin that may read files can read any file you can, and one that may use the network can send data to the hosts it lists.</p>
</article>`,
});

const reportable = [['Plugins', gallery.plugins], ['Themes', gallery.themes], ['Big screen themes', gallery.bigThemes], ['Languages', gallery.languages]];
page('report.html', {
  title: 'DMCA takedowns and reports: lwnchr gallery',
  description: 'Ask for a plugin, theme or language to be taken down from the lwnchr gallery, or report a problem with one.',
  nav: 'report',
  body: () => `<article class="text"><h1>DMCA takedowns and reports</h1>
<p>If something in this gallery infringes your copyright or trademark, is unsafe or is wrong, report it here. Say which plugin, theme or language should be taken down.</p>
<h2>Formal DMCA notice</h2>
<p>GitHub hosts this gallery. Send the notice through <a href="https://github.com/contact/dmca">GitHub's form</a>, which asks for everything the law requires. Its <a href="https://docs.github.com/en/site-policy/content-removal-policies/dmca-takedown-policy">takedown policy</a> explains the steps.</p>
<h2>Any other report</h2>
<p>This form opens a GitHub issue for you to check and send, so you need a GitHub account. <b>Issues are public:</b> don't put your address, phone number or signature in one. For a security problem, or a report you can't make in public, use the contact details on <a href="https://github.com/ChoiceZero">ChoiceZero's GitHub profile</a>.</p>
<form class="maker report" action="${REPO}/issues/new"><label>What to take down<select class="input" name="title" required><option value="">Choose a plugin, theme or language</option>
${reportable.map(([label, list]) => `<optgroup label="${label}">${list.map(e => `<option value="Report: ${esc(e.name)} (${esc(e.path)})">${esc(e.name)}</option>`).join('')}</optgroup>`).join('\n')}
<optgroup label="Other"><option value="Report: the gallery website">This website</option></optgroup></select></label>
<label>Details<textarea class="input" name="body" rows="9" required>
What is wrong with it, and which part (file or link):

Your work, if it is a copyright or trademark report (name or link):

Your role (owner, representative, user):
</textarea></label>
<button class="btn primary">Continue on GitHub</button></form>
<h2>What this gallery doesn't hold</h2>
<p>To report the lwnchr app or its website, use <a href="https://choicezero.github.io/lwnchr/docs/legal.html#takedowns">lwnchr's Legal page</a>. <a href="community.html">Community galleries</a> belong to the people who run them, so report their content to them or to their host.</p>
</article>`,
});

fs.cpSync(path.join(root, 'site', 'big'), path.join(out, 'big'), { recursive: true });
for (const f of ['site.css', 'site.js', 'icon.svg']) fs.copyFileSync(path.join(root, 'site', f), path.join(out, f));
fs.writeFileSync(path.join(out, 'themes.js'), `${read('site/try.js')}\nconst THEMES = ${JSON.stringify(Object.fromEntries(themes.map(t => [t.id, { name: t.name, vars: t.vars }])))};\napplyTry();\n`);
console.log(`Built _site (${gallery.plugins.length} plugins, ${themes.length} themes)`);

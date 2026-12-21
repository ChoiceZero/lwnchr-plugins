// Filters, trying a theme on, and the note after an install link. The pages work without it.
/* global THEMES, tried, applyTry */
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

/* ---------- search and filters, kept in the address ---------- */
const items = $$('.tools ~ ul [data-item]'), q = $('.tools #q'), params = new URLSearchParams(location.search);
const picked = { type: params.get('type') || '', system: params.get('system') || '' };
if (q) q.value = params.get('q') || '';
function filter() {
  const words = (q?.value || '').toLowerCase().split(/\s+/).filter(Boolean);
  for (const b of $$('[data-filter]')) b.setAttribute('aria-pressed', b.dataset.v === picked[b.dataset.filter]);
  for (const el of items) {
    const d = el.dataset;
    el.hidden = !((!picked.type || d.type === picked.type) && (!picked.system || !d.systems || d.systems.split(' ').includes(picked.system)) && words.every(w => d.text.includes(w)));
  }
  if ($('.none')) $('.none').hidden = items.some(el => !el.hidden);
  const now = Object.entries({ q: q?.value.trim(), ...picked }).filter(([, v]) => v);
  history.replaceState(null, '', location.pathname + (now.length ? `?${new URLSearchParams(now)}` : ''));
}
if (items.length) {
  q?.addEventListener('input', filter);
  for (const b of $$('[data-filter]')) b.addEventListener('click', () => { picked[b.dataset.filter] = b.dataset.v; filter(); });
  filter();
}

/* ---------- try a theme on ---------- */
for (const el of $$('[data-try], [data-js]')) el.hidden = false;
function setTry(id) {
  try { id ? sessionStorage.setItem('lwnchr-try', id) : sessionStorage.removeItem('lwnchr-try'); } catch { /* private mode: lasts until the next page */ }
  applyTry(id);
  showTry(id);
}
function showTry(id = tried()) {
  const t = Object.hasOwn(THEMES, id || '') && THEMES[id];
  $('#trying').hidden = !t;
  if (t) $('#trying b').textContent = t.name;
  for (const b of $$('[data-try]')) {
    b.setAttribute('aria-pressed', b.dataset.try === id);
    b.textContent = b.dataset.try === id ? 'Stop trying' : 'Try on this page';
  }
}
for (const b of $$('[data-try]')) b.addEventListener('click', () => setTry(b.dataset.try === tried() ? null : b.dataset.try));
$('#trying button').addEventListener('click', () => setTry(null));
showTry();

/* ---------- install links ---------- */
// The browser doesn't say whether lwnchr opened, so the note covers both.
let timer;
for (const a of $$('[data-add]')) a.addEventListener('click', () => {
  const note = $('#sent');
  note.textContent = `Confirm ${a.dataset.add} in lwnchr. Nothing opened? Install or update lwnchr, or add it from Settings → Gallery.`;
  note.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { note.hidden = true; }, 12000);
});

const maker = $('#maker');
if (maker) {
  maker.hidden = false;
  const make = () => {
    const f = maker.elements, ok = maker.checkValidity();
    maker.querySelector('output').textContent = ok ? `lwnchr://install?${new URLSearchParams({ kind: f.kind.value, id: f.id.value, gallery: f.gallery.value })}` : 'The link shows up here.';
  };
  maker.addEventListener('input', make);
  maker.addEventListener('submit', e => e.preventDefault());
  make();
}

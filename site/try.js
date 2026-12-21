// Runs before the page is drawn, so a theme being tried doesn't flash. THEMES is added by scripts/build-site.js.
'use strict';
const tried = () => { try { return sessionStorage.getItem('lwnchr-try'); } catch { return null; } };
function applyTry(id = tried()) {
  const root = document.documentElement;
  root.removeAttribute('style');
  if (Object.hasOwn(THEMES, id || '')) for (const [k, v] of Object.entries(THEMES[id].vars)) root.style.setProperty(k, v);
}

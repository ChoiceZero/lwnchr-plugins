// Installed apps plugin for lwnchr: the apps on this computer for the Apps tab. Linux: the application menu, with icons
// from the desktop's icon theme (GNOME, KDE, Xfce, Cinnamon, MATE, LXQt or GTK settings). Windows: Start menu shortcuts,
// with their programs' icons. macOS: .app bundles. An icon pack folder replaces icons by name. Never uses the network.
/* global lwnchr, LW */

const IMG = /^(.+)\.(svg|png|ico)$/i;
const MIME = { svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon' };

// The icon pack folder from the settings: file names (compared without case or punctuation) to paths.
// shortcut: the folder and its subfolders one level down, first match wins; search deeper if packs nest further.
async function packIcons(ctx) {
  const dir = String(ctx.config.iconPack || '').trim(), out = new Map();
  if (!dir) return out;
  const add = (d, f) => { const m = IMG.exec(f); if (m && !out.has(LW.norm(m[1]))) out.set(LW.norm(m[1]), ctx.join(d, f)); };
  const top = await ctx.fs.list(dir);
  top.forEach(f => add(dir, f));
  for (const f of top.filter(f => !/\.\w{2,4}$/.test(f))) (await ctx.fs.list(ctx.join(dir, f))).forEach(g => add(ctx.join(dir, f), g));
  return out;
}
const fromPack = (pack, ...names) => names.map(n => n && pack.get(LW.norm(n))).find(Boolean) || '';

// A path the app can show. lwnchr can't show files under dot folders (~/.local, ~/.icons) by path, so those come inline.
// shortcut: not .icns, which only WebKit draws; take the PNG inside it if Macs keep apps under dot folders.
async function viewable(ctx, path) {
  if (!path || ctx.platform === 'windows') return path || '';
  const real = await ctx.fs.realpath(path); // icon themes link icons to each other with relative links
  if (!/\/\./.test(real)) return real;
  const bytes = await ctx.fs.readBytes(real), ext = real.split('.').pop().toLowerCase();
  if (!bytes || bytes.length > 300000 || !MIME[ext]) return '';
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${MIME[ext]};base64,${btoa(s)}`;
}

/* ---------- Linux ---------- */
// The icon theme the desktop uses: the setting, then the desktop's own configuration, then GTK's, then hicolor.
async function themeName(ctx, d) {
  if (String(ctx.config.iconTheme || '').trim()) return ctx.config.iconTheme.trim();
  const de = String(d.desktop || '').toUpperCase(), cfg = f => ctx.fs.read(`${ctx.home}/.config/${f}`);
  const kde = async () => LW.iniValue(await cfg('kdeglobals'), 'Icons', 'Theme') || (de.includes('KDE') ? 'breeze' : '');
  const xfce = async () => /name="IconThemeName"[^>]*value="([^"]+)"/.exec(await cfg('xfce4/xfconf/xfce-perchannel-xml/xsettings.xml') || '')?.[1];
  const lxqt = async () => LW.iniValue(await cfg('lxqt/lxqt.conf'), 'General', 'icon_theme');
  const gtk = async () => LW.iniValue(await cfg('gtk-3.0/settings.ini'), 'Settings', 'gtk-icon-theme-name') || LW.iniValue(await cfg('gtk-4.0/settings.ini'), 'Settings', 'gtk-icon-theme-name');
  const own = de.includes('KDE') ? kde : de.includes('XFCE') ? xfce : de.includes('LXQT') ? lxqt
    : de.includes('CINNAMON') ? () => d.cinnamon : de.includes('MATE') ? () => d.mate : () => d.gnome;
  for (const f of [own, gtk, () => d.gnome, kde]) { const v = await f(); if (v) return v; }
  return 'hicolor';
}

// Icon names to files, from the theme, the themes it inherits, hicolor and pixmaps, the best size first (icon theme spec).
async function themeIcons(ctx, theme, bases) {
  const icons = new Map(), seen = new Set();
  const visit = async name => {
    if (seen.has(name) || seen.size > 12) return;
    seen.add(name);
    const roots = [];
    let index = '';
    // The theme's folders in every base that has one; index.theme from the first that has it.
    for (const b of bases) {
      if (!await ctx.fs.exists(`${b}/${name}`)) continue;
      roots.push(`${b}/${name}`);
      index ||= await ctx.fs.read(`${b}/${name}/index.theme`) || '';
    }
    const th = LW.parseIconTheme(index);
    const dirs = th.dirs.flatMap(x => roots.map(r => `${r}/${x.path}`));
    for (const [dir, files] of await Promise.all(dirs.map(async dir => [dir, await ctx.fs.list(dir)]))) {
      for (const f of files) { const m = /^(.+)\.(svg|png)$/.exec(f); if (m && !icons.has(m[1])) icons.set(m[1], `${dir}/${f}`); }
    }
    for (const parent of th.inherits) await visit(parent);
  };
  await visit(theme);
  await visit('hicolor');
  for (const f of await ctx.fs.list('/usr/share/pixmaps')) { const m = /^(.+)\.(svg|png)$/.exec(f); if (m && !icons.has(m[1])) icons.set(m[1], `/usr/share/pixmaps/${f}`); }
  return icons;
}

async function linuxApps(ctx, pack) {
  const d = await ctx.desktop() || {};
  const shares = [...new Set([d.dataHome || `${ctx.home}/.local/share`, ...String(d.dataDirs || '/usr/local/share:/usr/share').split(':'),
    `${ctx.home}/.local/share/flatpak/exports/share`, '/var/lib/flatpak/exports/share', '/var/lib/snapd/desktop'].filter(Boolean).map(s => s.replace(/\/+$/, '')))];
  // shortcut: .desktop files directly in each applications folder, not in subfolders (rare, and named with a prefix).
  const files = (await Promise.all(shares.map(async s => (await ctx.fs.list(`${s}/applications`)).map(f => [`${s}/applications`, f])))).flat().filter(([, f]) => f.endsWith('.desktop'));
  const texts = await Promise.all(files.map(([dir, f]) => ctx.fs.read(`${dir}/${f}`)));
  const apps = new Map();
  files.forEach(([dir, f], i) => {
    if (apps.has(f)) return; // the same desktop id in an earlier folder overrides this one, hidden or not
    const e = LW.parseDesktopEntry(texts[i], ctx.lang), argv = e && LW.desktopExec(e.exec);
    apps.set(f, argv?.[0] ? { id: f, name: e.name, category: LW.appCategory(e.categories), path: argv[0], args: argv.slice(1), iconName: e.icon } : null);
  });
  const list = [...apps.values()].filter(Boolean);
  const icons = await themeIcons(ctx, await themeName(ctx, d), [`${ctx.home}/.icons`, ...shares.map(s => `${s}/icons`)]);
  return Promise.all(list.map(async ({ iconName, ...a }) => {
    const file = fromPack(pack, iconName, a.id.replace(/\.desktop$/, ''), a.name)
      || (iconName.startsWith('/') ? iconName : icons.get(iconName.replace(/\.(svg|png|xpm)$/, '')));
    return { ...a, icon: await viewable(ctx, file).catch(() => '') };
  }));
}

/* ---------- Windows ---------- */
async function windowsApps(ctx, pack) {
  const roots = [ctx.join(ctx.programdata, 'Microsoft', 'Windows', 'Start Menu', 'Programs'), ctx.join(ctx.appdata, 'Microsoft', 'Windows', 'Start Menu', 'Programs')];
  const apps = new Map();
  const add = (dir, f, category) => {
    const name = f.replace(/\.lnk$/i, '');
    if (/\.lnk$/i.test(f) && !/uninstall/i.test(name) && !apps.has(name)) apps.set(name, { id: ctx.join(dir, f), name, category, path: ctx.join(dir, f), args: [] });
  };
  // Start menu folders are the only grouping Windows gives: one level deep, Startup skipped.
  for (const root of roots) {
    const top = await ctx.fs.list(root);
    top.forEach(f => add(root, f, 'Other'));
    for (const f of top.filter(f => !/\.(lnk|url|ini|exe)$/i.test(f) && f !== 'Startup')) (await ctx.fs.list(ctx.join(root, f))).forEach(g => add(ctx.join(root, f), g, f));
  }
  const list = [...apps.values()];
  let info = {};
  try { info = JSON.parse(await ctx.icons(list.map(a => a.path)) || '{}') || {}; } catch { /* no icons */ }
  return list.map(a => {
    const i = info[a.path] || {}, exe = String(i.target || '').split('\\').pop().replace(/\.exe$/i, '');
    return { ...a, icon: fromPack(pack, exe, a.name) || (i.png ? `data:image/png;base64,${i.png}` : '') };
  });
}

/* ---------- macOS ---------- */
async function macApps(ctx, pack) {
  const dirs = ['/Applications', '/Applications/Utilities', '/System/Applications', `${ctx.home}/Applications`];
  const found = (await Promise.all(dirs.map(async d => (await ctx.fs.list(d)).map(f => [d, f])))).flat().filter(([, f]) => f.endsWith('.app'));
  const apps = new Map();
  for (const [d, f] of found) {
    if (apps.has(f)) continue;
    const path = `${d}/${f}`, plist = await ctx.fs.read(`${path}/Contents/Info.plist`) || '', name = f.slice(0, -4);
    const icon = /<key>CFBundleIconFile<\/key>\s*<string>([^<]+)<\/string>/.exec(plist)?.[1];
    apps.set(f, { id: path, name, category: LW.macCategory(plist), path, args: [],
      icon: fromPack(pack, name) || (icon ? `${path}/Contents/Resources/${/\.icns$/.test(icon) ? icon : `${icon}.icns`}` : '') });
  }
  return Promise.all([...apps.values()].map(async a => ({ ...a, icon: await viewable(ctx, a.icon).catch(() => '') })));
}

lwnchr.register({
  // [{ id, name, category, path, args, icon }]
  async apps(ctx) {
    const pack = await packIcons(ctx);
    return ctx.platform === 'linux' ? linuxApps(ctx, pack) : ctx.platform === 'windows' ? windowsApps(ctx, pack) : ctx.platform === 'macos' ? macApps(ctx, pack) : [];
  },
});

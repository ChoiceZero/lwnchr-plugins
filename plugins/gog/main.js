// GOG plugin for lwnchr: GOG Galaxy's registry entries (Windows) and Heroic (any system).
/* global lwnchr, LW */

const heroicRoots = ctx => [
  ...(ctx.platform === 'linux'
    ? [`${ctx.home}/.config/heroic`, `${ctx.home}/.var/app/com.heroicgameslauncher.hgl/config/heroic`]
    : [ctx.join(ctx.appdata, 'heroic')]),
  ...ctx.lines(ctx.config.heroicPath),
];

// Heroic keeps titles in its store cache; the file name changed across Heroic versions.
async function heroicLibrary(ctx, root) {
  return ((await ctx.fs.readJSON(ctx.join(root, 'store_cache', 'gog_library.json'))) || (await ctx.fs.readJSON(ctx.join(root, 'gog_store', 'library.json'))))?.games || [];
}

// Heroic's play record for a game it launches (store/timestamp.json, by app name): { minutes, lastPlayed (ms) }.
async function playtime(ctx) {
  const app = /^heroic:\/\/launch\/gog\/([^/?#]+)/.exec(ctx.game.path || '')?.[1];
  if (!app) return null;
  for (const root of heroicRoots(ctx)) {
    const t = (await ctx.fs.readJSON(ctx.join(root, 'store', 'timestamp.json')))?.[decodeURIComponent(app)];
    if (+t?.totalPlayed > 0) return { minutes: +t.totalPlayed, lastPlayed: Date.parse(t.lastPlayed) || undefined };
  }
  return null;
}

lwnchr.register({
  playtime,
  async scan(ctx) {
    const out = [];
    if (ctx.platform === 'windows') {
      const keys = LW.parseRegQuery(await ctx.reg('HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\Games', '/s'));
      for (const k of keys) if (k.gameName && k.exe && !k.dependsOn) out.push({ name: k.gameName, path: k.exe, platform: 'gog' });
    }
    for (const root of heroicRoots(ctx)) {
      const installed = (await ctx.fs.readJSON(ctx.join(root, 'gog_store', 'installed.json')))?.installed || [];
      if (!installed.length) continue;
      const titles = Object.fromEntries((await heroicLibrary(ctx, root)).map(g => [g.app_name, g.title]));
      for (const g of installed) {
        const name = titles[g.appName] || String(g.install_path || g.appName).split(/[\\/]/).pop();
        if (g?.appName && !g.is_dlc) out.push({ name, path: `heroic://launch/gog/${g.appName}`, platform: 'gog' });
      }
    }
    return out;
  },
  async owned(ctx) {
    const out = [];
    for (const root of heroicRoots(ctx)) {
      for (const g of await heroicLibrary(ctx, root)) {
        if (!g?.app_name || !g.title || g.install?.is_dlc || g.app_name === 'gog-redist') continue;
        out.push({ id: g.app_name, name: g.title, platform: 'gog', installed: !!g.is_installed, image: g.art_cover || g.art_square, url: g.store_url, developer: g.developer });
      }
    }
    return out;
  },
});

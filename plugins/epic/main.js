// Epic Games plugin for lwnchr: the Epic Games Launcher's manifests (Windows, macOS) and Heroic (any system).
/* global lwnchr */

const heroicRoots = ctx => [
  ...(ctx.platform === 'linux'
    ? [`${ctx.home}/.config/heroic`, `${ctx.home}/.var/app/com.heroicgameslauncher.hgl/config/heroic`]
    : [ctx.join(ctx.appdata, 'heroic')]),
  ...ctx.lines(ctx.config.heroicPath),
];

const manifestDir = ctx => ctx.platform === 'windows' ? ctx.join(ctx.programdata, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests')
  : ctx.platform === 'macos' ? `${ctx.home}/Library/Application Support/Epic/EpicGamesLauncher/Data/Manifests` : null;

async function launcherGames(ctx) {
  const dir = manifestDir(ctx), out = [];
  if (!dir) return out;
  for (const f of await ctx.fs.list(dir)) {
    if (!f.endsWith('.item')) continue;
    const m = await ctx.fs.readJSON(ctx.join(dir, f));
    if (!m?.AppName || !(m.AppCategories || []).includes('games')) continue;
    const id = [m.CatalogNamespace, m.CatalogItemId, m.AppName].map(encodeURIComponent).join('%3A');
    out.push({ name: m.DisplayName || m.AppName, path: `com.epicgames.launcher://apps/${id}?action=launch&silent=true`, platform: 'epic' });
  }
  return out;
}

// App names in Heroic's Favorites (games.favourites in its settings).
const favorites = async (ctx, root) => {
  const list = (await ctx.fs.readJSON(ctx.join(root, 'store', 'config.json')))?.games?.favourites;
  return new Set((Array.isArray(list) ? list : []).map(f => f?.appName));
};

// Heroic's play record for a game it launches (store/timestamp.json, by app name): { minutes, lastPlayed (ms) }.
async function playtime(ctx) {
  const app = /^heroic:\/\/launch\/legendary\/([^/?#]+)/.exec(ctx.game.path || '')?.[1];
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
    const out = await launcherGames(ctx);
    for (const root of heroicRoots(ctx)) {
      const favs = await favorites(ctx, root);
      const installed = await ctx.fs.readJSON(ctx.join(root, 'legendaryConfig', 'legendary', 'installed.json'));
      for (const g of Object.values(installed || {}))
        if (g?.app_name && !g.is_dlc && !g.install?.is_dlc) out.push({ name: g.title || g.app_name, path: `heroic://launch/legendary/${g.app_name}`, platform: 'epic', favorite: favs.has(g.app_name) });
    }
    return out;
  },
  // Heroic caches the whole Epic library, installed or not. The Epic Games Launcher keeps no readable list.
  async owned(ctx) {
    const out = [];
    for (const root of heroicRoots(ctx)) {
      for (const g of (await ctx.fs.readJSON(ctx.join(root, 'store_cache', 'legendary_library.json')))?.library || []) {
        if (!g?.app_name || !g.title || (g.install?.is_dlc && !ctx.dlc)) continue;
        out.push({
          id: g.app_name, name: g.title, platform: 'epic', dlc: !!g.install?.is_dlc, installed: !!g.is_installed, image: g.art_cover || g.art_square,
          url: g.store_url, description: g.extra?.about?.shortDescription || g.extra?.about?.description || '', developer: g.developer,
        });
      }
    }
    return out;
  },
});

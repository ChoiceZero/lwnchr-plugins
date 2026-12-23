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

// App names in Heroic's Favorites (games.favourites in its settings).
const favorites = async (ctx, root) => {
  const list = (await ctx.fs.readJSON(ctx.join(root, 'store', 'config.json')))?.games?.favourites;
  return new Set((Array.isArray(list) ? list : []).map(f => f?.appName));
};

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

// GOG achievements Heroic fetched when you opened the game's page (store_cache/gog_achievements.json, by product id):
// { "<id>": { locale, achievements: [{ achievement_key, name, description, image_url_unlocked, image_url_locked, visible, rarity, date_unlocked }] } }.
async function achievements(ctx) {
  const id = /^heroic:\/\/launch\/gog\/([^/?#]+)/.exec(ctx.game.path || '')?.[1];
  if (!id) return null;
  for (const root of heroicRoots(ctx)) {
    const list = (await ctx.fs.readJSON(ctx.join(root, 'store_cache', 'gog_achievements.json')))?.[decodeURIComponent(id)]?.achievements;
    if (!Array.isArray(list) || !list.length) continue;
    return {
      kind: 'achievements',
      list: list.map(a => ({
        id: a.achievement_key || a.achievement_id, name: a.name, description: a.description, hidden: a.visible === false,
        icon: a.date_unlocked ? a.image_url_unlocked : a.image_url_locked || a.image_url_unlocked,
        unlocked: !!a.date_unlocked, unlockedAt: Date.parse(String(a.date_unlocked).replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) || undefined, percent: a.rarity != null && a.rarity !== '' && Number.isFinite(+a.rarity) ? +a.rarity : undefined,
      })),
    };
  }
  return null;
}

lwnchr.register({
  playtime,
  achievements,
  async scan(ctx) {
    const out = [];
    if (ctx.platform === 'windows') {
      const keys = LW.parseRegQuery(await ctx.reg('HKLM\\SOFTWARE\\WOW6432Node\\GOG.com\\Games', '/s'));
      for (const k of keys) if (k.gameName && k.exe && !k.dependsOn) out.push({ name: k.gameName, path: k.exe, platform: 'gog' });
    }
    for (const root of heroicRoots(ctx)) {
      const installed = (await ctx.fs.readJSON(ctx.join(root, 'gog_store', 'installed.json')))?.installed || [];
      if (!installed.length) continue;
      const favs = await favorites(ctx, root);
      const titles = Object.fromEntries((await heroicLibrary(ctx, root)).map(g => [g.app_name, g.title]));
      for (const g of installed) {
        const name = titles[g.appName] || String(g.install_path || '').split(/[\\/]/).filter(Boolean).pop() || g.appName;
        if (g?.appName && !g.is_dlc) out.push({ name, path: `heroic://launch/gog/${g.appName}`, platform: 'gog', favorite: favs.has(g.appName) });
      }
    }
    return out;
  },
  async owned(ctx) {
    const out = [];
    for (const root of heroicRoots(ctx)) {
      // Heroic's library cache can be out of date about installs; installed.json is what scan reads too.
      const installed = new Set(((await ctx.fs.readJSON(ctx.join(root, 'gog_store', 'installed.json')))?.installed || []).map(g => g?.appName));
      const info = (await ctx.fs.readJSON(ctx.join(root, 'store_cache', 'gog_api_info.json'))) || {};
      for (const g of await heroicLibrary(ctx, root)) {
        if (!g?.app_name || !g.title || (g.install?.is_dlc && !ctx.dlc) || g.app_name === 'gog-redist') continue;
        // The covers Heroic lists are on GOG's servers, which lwnchr asks nothing. Heroic also saves the game's Steam id, and lwnchr gets the cover from there.
        const steam = info[`gog_${g.app_name}`]?.game?.releases?.find(r => r?.platform_id === 'steam')?.external_id;
        out.push({ id: g.app_name, name: g.title, platform: 'gog', dlc: !!g.install?.is_dlc, installed: installed.has(g.app_name), steamAppId: steam, url: g.store_url, developer: g.developer });
      }
    }
    return out;
  },
});

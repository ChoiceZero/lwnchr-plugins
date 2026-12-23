// Heroic plugin for lwnchr: Amazon Prime Gaming games and sideloaded apps in Heroic. Epic and GOG have their own plugins.
/* global lwnchr */

const roots = ctx => [
  ...(ctx.platform === 'linux'
    ? [`${ctx.home}/.config/heroic`, `${ctx.home}/.var/app/com.heroicgameslauncher.hgl/config/heroic`]
    : [ctx.join(ctx.appdata, 'heroic')]),
  ...ctx.lines(ctx.config.heroicPath),
];

// App names in Heroic's Favorites (games.favourites in its settings).
const favorites = async (ctx, root) => {
  const list = (await ctx.fs.readJSON(ctx.join(root, 'store', 'config.json')))?.games?.favourites;
  return new Set((Array.isArray(list) ? list : []).map(f => f?.appName));
};

// Heroic's Amazon (nile) and sideload libraries share its game record shape.
async function games(ctx) {
  const out = [];
  for (const root of roots(ctx)) {
    const favs = await favorites(ctx, root);
    const nile = await ctx.fs.readJSON(ctx.join(root, 'store_cache', 'nile_library.json'));
    for (const g of nile?.library || nile?.games || []) if (g?.app_name && g.title && (!g.install?.is_dlc || ctx.dlc)) out.push({ g, runner: 'nile', platform: 'amazon', favorite: favs.has(g.app_name) });
    const side = await ctx.fs.readJSON(ctx.join(root, 'sideload_apps', 'library.json'));
    for (const g of side?.games || []) if (g?.app_name && g.title) out.push({ g, runner: 'sideload', platform: 'heroic', favorite: favs.has(g.app_name) });
  }
  return out;
}

const entry = ({ g, runner, platform, favorite }) => ({ name: g.title, path: `heroic://launch/${runner}/${g.app_name}`, platform, favorite });

// Heroic's play record for a game it launches (store/timestamp.json, by app name).
async function playtime(ctx) {
  const app = /^heroic:\/\/launch\/(?:nile|sideload)\/([^/?#]+)/.exec(ctx.game.path || '')?.[1];
  if (!app) return null;
  for (const root of roots(ctx)) {
    const t = (await ctx.fs.readJSON(ctx.join(root, 'store', 'timestamp.json')))?.[decodeURIComponent(app)];
    if (+t?.totalPlayed > 0) return { minutes: +t.totalPlayed, lastPlayed: Date.parse(t.lastPlayed) || undefined };
  }
  return null;
}

lwnchr.register({
  scan: async ctx => (await games(ctx)).filter(x => x.g.is_installed).map(entry),
  // Amazon games you own but haven't installed, for the Not installed tab.
  owned: async ctx => (await games(ctx)).filter(x => x.runner === 'nile').map(({ g }) => ({
    id: g.app_name, name: g.title, platform: 'amazon', dlc: !!g.install?.is_dlc, installed: !!g.is_installed, image: g.art_cover || g.art_square, url: g.store_url, developer: g.developer,
  })),
  playtime,
});

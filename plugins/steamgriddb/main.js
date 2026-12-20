// SteamGridDB metadata plugin for lwnchr: community artwork (wide covers and hero banners) for any game. Needs a free API key.
/* global lwnchr */

const API = 'https://www.steamgriddb.com/api/v2';
const fold = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

lwnchr.register({
  async details(ctx) {
    const key = String(ctx.config.apiKey || '').trim();
    // Not set up: stay quiet so the next provider answers.
    if (!key) return null;
    const get = async path => (await ctx.fetchJSON(API + path, { headers: { Authorization: `Bearer ${key}` } }))?.data;
    let game = ctx.game.steamAppId ? await get(`/games/steam/${ctx.game.steamAppId}`).catch(() => null) : null;
    if (!game) {
      const hits = await get(`/search/autocomplete/${encodeURIComponent(ctx.game.name)}`) || [];
      game = hits.find(h => fold(h.name) === fold(ctx.game.name)) || hits[0];
    }
    if (!game?.id) return null;
    const [grids, heroes] = await Promise.all([
      get(`/grids/game/${game.id}?dimensions=460x215,920x430&types=static`).catch(() => []),
      get(`/heroes/game/${game.id}?types=static`).catch(() => []),
    ]);
    const image = grids?.[0]?.url, hero = heroes?.[0]?.url;
    if (!image && !hero) return null;
    return { image, hero, meta: { source: 'SteamGridDB', url: `https://www.steamgriddb.com/game/${game.id}` } };
  },
});

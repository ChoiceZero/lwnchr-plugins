// RAWG metadata plugin for lwnchr: descriptions, artwork and details from the RAWG video game database. Needs a free API key.
/* global lwnchr */

const API = 'https://api.rawg.io/api';
const fold = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const names = list => list?.map(x => x.name).join(', ') || undefined;

lwnchr.register({
  async details(ctx) {
    const key = encodeURIComponent(String(ctx.config.apiKey || '').trim());
    if (!key) return null;
    const s = await ctx.fetchJSON(`${API}/games?key=${key}&page_size=5&search_precise=true&search=${encodeURIComponent(ctx.game.name)}`);
    const hit = (s?.results || []).find(h => fold(h.name) === fold(ctx.game.name)) || s?.results?.[0];
    if (!hit) return null;
    const g = await ctx.fetchJSON(`${API}/games/${hit.id}?key=${key}`);
    return {
      name: g.name, description: String(g.description_raw || '').slice(0, 4000),
      image: g.background_image, hero: g.background_image_additional || g.background_image,
      // RAWG's terms ask for a link back to the game's page.
      meta: {
        source: 'RAWG', url: `https://rawg.io/games/${g.slug}`, developer: names(g.developers), publisher: names(g.publishers),
        release: g.released || undefined, genres: names(g.genres), metacritic: g.metacritic || undefined,
      },
    };
  },
});

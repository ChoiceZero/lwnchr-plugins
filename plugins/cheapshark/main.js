// CheapShark metadata plugin for lwnchr: prices by store and the lowest recorded price for a Steam game.
/* global lwnchr */

const API = 'https://www.cheapshark.com/api/1.0';

lwnchr.register({
  async live(ctx) {
    const id = ctx.game.steamAppId;
    if (!id) return null;
    const [hit] = await ctx.fetchJSON(`${API}/games?steamAppID=${id}`);
    if (!hit) return null;
    const [stores, g] = await Promise.all([ctx.fetchJSON(`${API}/stores`), ctx.fetchJSON(`${API}/games?id=${hit.gameID}`)]);
    const name = Object.fromEntries(stores.map(s => [s.storeID, s.storeName]));
    // CheapShark tracks US prices only.
    return {
      currency: 'USD',
      lowest: g.cheapestPriceEver ? { cents: Math.round(g.cheapestPriceEver.price * 100), t: g.cheapestPriceEver.date * 1000 } : null,
      deals: (g.deals || []).map(d => ({
        store: name[d.storeID] || `Store ${d.storeID}`, cents: Math.round(d.price * 100), retail: Math.round(d.retailPrice * 100), savings: Math.round(+d.savings),
      })),
    };
  },
});

// CheapShark metadata plugin for lwnchr: prices by store and the lowest recorded price for a Steam game, and the Epic
// Games Store for Explore. Epic has no public API for its catalog and its robots.txt blocks searches, so this is the
// list CheapShark keeps. CheapShark asks that people reach a deal through its links.
/* global lwnchr */

const API = 'https://www.cheapshark.com/api/1.0';

// CheapShark's number for the Epic Games Store. Games also on Steam get their cover from there, as it is larger.
const epic = async (ctx, params) => (await ctx.fetchJSON(`${API}/deals?storeID=25&pageSize=60&${params}`)).map(d => {
  const cents = Math.round(d.salePrice * 100), base = Math.round(d.normalPrice * 100);
  return {
    id: `cs-${d.gameID}`, service: 'epic', name: d.title, steamAppId: d.steamAppID, image: d.steamAppID ? '' : d.thumb, url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
    price: { cents, base, discount: base > cents ? Math.round((1 - cents / base) * 100) : 0, currency: 'USD' },
  };
});

lwnchr.register({
  // Well-reviewed games with the best discounts, without the free ones, which the Epic Games Store plugin lists.
  // CheapShark doesn't know what is most played.
  trending: async ctx => ctx.kind === 'popular' ? [] : (await epic(ctx, 'sortBy=DealRating&steamRating=80')).filter(g => g.price.cents),
  search: ctx => epic(ctx, `title=${encodeURIComponent(ctx.query)}`),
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

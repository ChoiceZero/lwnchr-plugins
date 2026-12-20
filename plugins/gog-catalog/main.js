// GOG catalog metadata plugin for lwnchr: trending and bestselling games for Explore, and GOG store search.
/* global lwnchr */

const money = m => m ? Math.round(+m.amount * 100) : 0;

function item(p) {
  return {
    id: String(p.id), service: 'gog', name: p.title, image: p.coverHorizontal, hero: p.coverHorizontal, url: p.storeLink,
    meta: { developer: p.developers?.join(', '), genres: p.genres?.map(g => g.name).join(', '), release: p.releaseDate?.replace(/\./g, '-') },
    price: p.price?.finalMoney ? { cents: money(p.price.finalMoney), base: money(p.price.baseMoney), discount: Math.abs(parseInt(p.price.discount, 10)) || 0, currency: p.price.finalMoney.currency } : null,
  };
}

const catalog = async (ctx, params) =>
  ((await ctx.fetchJSON(`https://catalog.gog.com/v1/catalog?limit=48&productType=in:game,pack&countryCode=${(ctx.region || 'us').toUpperCase()}&locale=en-US&currencyCode=${ctx.currency || 'USD'}&${params}`)).products || []).map(item);

lwnchr.register({
  trending: ctx => catalog(ctx, ctx.kind === 'popular' ? 'order=desc:bestselling' : 'order=desc:trending'),
  search: ctx => catalog(ctx, `query=like:${encodeURIComponent(ctx.query)}&order=desc:score`),
});

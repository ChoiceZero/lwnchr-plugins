// Epic Games Store metadata plugin for lwnchr: the week's free games, the only Epic list available without signing in.
/* global lwnchr */

lwnchr.register({
  async trending(ctx) {
    if (ctx.kind === 'popular') return [];
    const get = async c => (await ctx.fetchJSON(`https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=${c}&allowCountries=${c}`)).data?.Catalog?.searchStore?.elements || [];
    // Some regions (Germany, for one) get an empty list; the US list is the fallback.
    const C = (ctx.region || 'us').toUpperCase();
    let list = await get(C);
    if (!list.length && C !== 'US') list = await get('US');
    // The list also has games that are only discounted: discountPercentage is the share of the price left to pay.
    return list
      .filter(e => (e.promotions?.promotionalOffers || []).some(x => x.promotionalOffers?.some(o => o.discountSetting?.discountPercentage === 0)))
      .map(e => {
        const img = type => e.keyImages?.find(k => k.type === type)?.url;
        const slug = e.catalogNs?.mappings?.[0]?.pageSlug || (e.productSlug !== '[]' && e.productSlug) || e.urlSlug;
        return {
          id: e.id, service: 'epic', name: e.title, description: e.description, badge: 'freeNow',
          image: img('OfferImageWide') || img('DieselStoreFrontWide') || e.keyImages?.[0]?.url, hero: img('DieselStoreFrontWide') || img('OfferImageWide'),
          url: slug ? `https://store.epicgames.com/p/${slug}` : `https://store.epicgames.com/browse?q=${encodeURIComponent(e.title)}`,
          meta: { publisher: e.seller?.name }, price: { cents: 0, currency: e.price?.totalPrice?.currencyCode || 'USD' },
        };
      });
  },
});

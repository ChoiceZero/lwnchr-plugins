// Epic Games Store metadata plugin for lwnchr: the week's free games, the only Epic list available without signing in.
/* global lwnchr */

lwnchr.register({
  async trending(ctx) {
    if (ctx.kind === 'popular') return [];
    const j = await ctx.fetchJSON('https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US');
    return (j.data?.Catalog?.searchStore?.elements || [])
      .filter(e => e.promotions?.promotionalOffers?.[0]?.promotionalOffers?.length)
      .map(e => {
        const img = type => e.keyImages?.find(k => k.type === type)?.url;
        const slug = e.catalogNs?.mappings?.[0]?.pageSlug || e.productSlug || e.urlSlug;
        return {
          id: e.id, service: 'epic', name: e.title, description: e.description, badge: 'freeNow',
          image: img('OfferImageWide') || img('DieselStoreFrontWide') || e.keyImages?.[0]?.url, hero: img('DieselStoreFrontWide') || img('OfferImageWide'),
          url: slug ? `https://store.epicgames.com/p/${slug}` : `https://store.epicgames.com/browse?q=${encodeURIComponent(e.title)}`,
          meta: { publisher: e.seller?.name }, price: { cents: 0, currency: e.price?.totalPrice?.currencyCode || 'USD' },
        };
      });
  },
});

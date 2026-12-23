// Game deals plugin for lwnchr: PC game discounts, one game's price in every shop, and links to the console stores.
// CheapShark's API is free on the condition that its links are used to send people to a deal (apidocs.cheapshark.com), so
// every price opens through its redirect. itch.io documents an RSS feed for every browse page. The terms of PlayStation,
// Microsoft and Nintendo forbid programs from reading their stores, so those are links and no price is shown for them.
/* global lwnchr, LW */

const API = 'https://www.cheapshark.com/api/1.0';
const TEXT = {
  en: { note: 'Prices from CheapShark are in US dollars, and the shop\'s final price may differ.', console: 'Console prices aren\'t shown: PlayStation, Xbox and Nintendo don\'t let programs read them. The links search for the game in each store.', deals: '{0} deals', store: 'Console store' },
  es: { note: 'Los precios de CheapShark están en dólares estadounidenses, y el precio final de la tienda puede variar.', console: 'No se muestran precios de consola: PlayStation, Xbox y Nintendo no dejan que los programas los lean. Los enlaces buscan el juego en cada tienda.', deals: 'Ofertas de {0}', store: 'Tienda de consola' },
};
const words = ctx => TEXT[ctx.lang] || TEXT.en;

// The language each store region uses.
const LANG = { us: 'en', ca: 'en', gb: 'en', ie: 'en', au: 'en', nz: 'en', in: 'en', de: 'de', ch: 'de', fr: 'fr', es: 'es', mx: 'es', it: 'it', nl: 'nl', pt: 'pt', br: 'pt', pl: 'pl', no: 'no', jp: 'ja', kr: 'ko' };
function consoles(region) {
  const r = LANG[region] ? region : 'us', l = LANG[r], ps = `https://store.playstation.com/${l}-${r}`, xbox = `https://www.xbox.com/${l === 'no' ? 'nb' : l}-${r.toUpperCase()}`;
  // Nintendo's American store serves the Americas. Elsewhere its British and Spanish sites are the ones with a known address.
  const nin = ['us', 'ca', 'mx', 'br'].includes(r) ? { deals: 'https://www.nintendo.com/us/store/sales-and-deals/', find: 'https://www.nintendo.com/us/search/?q=' }
    : { deals: 'https://www.nintendo.com/en-gb/Search/Search-299117.html?f=147394-5-82-6955', find: r === 'es' ? 'https://www.nintendo.com/es-es/Buscar/Buscar-299117.html?q=' : 'https://www.nintendo.com/en-gb/Search/Search-299117.html?q=' };
  return [
    { id: 'ps', name: 'PlayStation Store', deals: `${ps}/pages/deals`, find: `${ps}/search/` },
    { id: 'xbox', name: 'Xbox', deals: `${xbox}/games/browse/DynamicChannel.GameDeals`, find: `${xbox}/Search/Results?q=` },
    { id: 'nintendo', name: 'Nintendo eShop', ...nin },
  ];
}

const usd = (now, was) => { const cents = Math.round(now * 100), base = Math.round(was * 100); return { cents, currency: 'USD', ...(base > cents ? { base, discount: Math.round((1 - cents / base) * 100) } : {}) }; };
// A deal id comes already encoded.
const link = id => `https://www.cheapshark.com/redirect?dealID=${id}`;
async function shops(ctx) {
  const had = await ctx.cache.get('shops');
  if (had) return had;
  const names = Object.fromEntries((await ctx.fetchJSON(`${API}/stores`)).map(s => [s.storeID, s.storeName]));
  await ctx.cache.set('shops', names, 86400);
  return names;
}
// One entry per game, at its lowest price in the list.
function games(deals, names) {
  const by = new Map();
  for (const d of deals) { const had = by.get(d.gameID); if (!had || +d.salePrice < +had.salePrice) by.set(d.gameID, d); }
  return [...by.values()].map(d => ({ id: `cs:${d.gameID}`, title: d.title, shop: names[d.storeID] || 'CheapShark', image: d.thumb, url: link(d.dealID), price: usd(d.salePrice, d.normalPrice), platforms: 'PC' }));
}

const field = (x, k) => LW.decodeEntities(((new RegExp(`<${k}>([\\s\\S]*?)</${k}>`)).exec(x) || [])[1] || '');
const cents = s => Math.round(+s.replace(/[^\d.]/g, '') * 100) || 0;
async function itch(ctx) {
  const r = await ctx.fetch('https://itch.io/games/on-sale.xml');
  if (r.status !== 200) throw new Error(`itch.io: HTTP ${r.status}`);
  return r.text.split('<item>').slice(1).filter(x => cents(field(x, 'fullPrice')) > cents(field(x, 'price'))).map(x => ({
    id: field(x, 'link'), title: field(x, 'plainTitle'), shop: 'itch.io', image: field(x, 'imageurl'), url: field(x, 'link'), end: Date.parse(field(x, 'saleends')) || undefined,
    platforms: [...(/<platforms>(.*?)<\/platforms>/.exec(x)?.[1] || '').matchAll(/<(\w+)>yes/g)].map(m => m[1]).join(', '),
    price: { cents: cents(field(x, 'price')), base: cents(field(x, 'fullPrice')), discount: +field(x, 'discountpercent'), currency: field(x, 'currency') },
  }));
}

const CREDIT = { label: 'CheapShark', url: 'https://www.cheapshark.com' };
lwnchr.register({
  async offers(ctx) {
    const w = words(ctx), [deals, names, indie] = await Promise.all([
      ctx.fetchJSON(`${API}/deals?onSale=1&pageSize=60&sortBy=${encodeURIComponent(ctx.config.sort || 'Deal Rating')}`), shops(ctx), ctx.config.itch ? itch(ctx).catch(() => []) : [],
    ]);
    return {
      items: [...games(deals, names), ...indie, ...consoles(ctx.region).map(c => ({ id: c.id, title: w.deals.replace('{0}', c.name), shop: c.name, kind: w.store, url: c.deals, page: true }))],
      credit: [CREDIT, ...(indie.length ? [{ label: 'itch.io', url: 'https://itch.io/games/on-sale' }] : [])], note: w.note,
    };
  },
  async search(ctx) {
    const [deals, names] = await Promise.all([ctx.fetchJSON(`${API}/deals?pageSize=60&title=${encodeURIComponent(ctx.query)}`), shops(ctx)]);
    return { items: games(deals, names), credit: [CREDIT], note: words(ctx).note };
  },
  async compare(ctx) {
    const w = words(ctx), { id, title } = ctx.offer, name = encodeURIComponent(title), links = consoles(ctx.region).map(c => ({ label: c.name, url: c.find + name }));
    // Deku Deals compares console prices, and is a page for people: no API.
    const out = { deals: [], links: [...links, { label: 'Deku Deals', url: `https://www.dekudeals.com/search?q=${name}` }], note: w.console };
    // An itch.io game is looked up by its name, and only the same name counts.
    const game = id.startsWith('cs:') ? id.slice(3) : (await ctx.fetchJSON(`${API}/games?title=${name}&limit=10`)).find(g => LW.norm(g.external) === LW.norm(title))?.gameID;
    if (!game) return out;
    const [g, names] = await Promise.all([ctx.fetchJSON(`${API}/games?id=${encodeURIComponent(game)}`), shops(ctx)]);
    return { ...out, deals: (g.deals || []).map(d => ({ store: names[d.storeID] || `Store ${d.storeID}`, url: link(d.dealID), price: usd(d.price, d.retailPrice) })),
      lowest: g.cheapestPriceEver && { price: usd(g.cheapestPriceEver.price, 0), t: g.cheapestPriceEver.date * 1000 } };
  },
});

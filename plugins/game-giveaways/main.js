// Game giveaways plugin for lwnchr: games that shops give away now or soon.
// Sources and why they may be read: GamerPower's API is free to use with a link back (gamerpower.com/api-read), and itch.io
// documents an RSS feed for every browse page. Epic documents nothing for its public list of free games and doesn't forbid
// reading it; it is the only source of upcoming and mystery games, and the user can turn it off.
// Amazon's Conditions of Use forbid robots and data gathering tools, so nothing is requested from Luna: LUNA only links to it.
/* global lwnchr, LW */

const TEXT = {
  en: { account: 'Needs an account: {0}.', region: 'Offered in: {0}.', check: 'Country and age limits: see its page.', listed: 'GamerPower gives days, not times, and the day it listed a giveaway instead of the day it began.', free: '100% off',
    luna: 'Claim Prime games', prime: 'Needs an Amazon Prime membership. Games vary by country.', lunaText: 'Amazon gives Prime members PC games to keep. Some need an account at another shop, such as GOG or Epic Games. Amazon doesn\'t let programs read its site, so the games aren\'t listed here: open the page to see and claim them.' },
  es: { account: 'Necesita una cuenta: {0}.', region: 'Se ofrece en: {0}.', check: 'Límites de país y edad: mira su página.', listed: 'GamerPower da días, no horas, y el día en que publicó cada sorteo en vez del día en que empezó.', free: '100 % de descuento',
    luna: 'Reclamar juegos de Prime', prime: 'Necesita una suscripción a Amazon Prime. Los juegos varían según el país.', lunaText: 'Amazon da a los miembros de Prime juegos de PC para siempre. Algunos necesitan una cuenta en otra tienda, como GOG o Epic Games. Amazon no deja que los programas lean su web, así que los juegos no aparecen aquí: abre la página para verlos y reclamarlos.' },
};
const words = ctx => TEXT[ctx.lang] || TEXT.en;
const fill = (s, v) => s.replace('{0}', v);

async function epic(ctx) {
  const w = words(ctx);
  const get = async c => (await ctx.fetchJSON(`https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=${ctx.lang === 'es' ? 'es-ES' : 'en-US'}&country=${c}&allowCountries=${c}`)).data?.Catalog?.searchStore?.elements || [];
  // Some regions get an empty list; the US list is the fallback.
  let region = ctx.region.toUpperCase(), list = await get(region);
  if (!list.length && region !== 'US') list = await get(region = 'US');
  return list.flatMap(e => {
    const offers = k => (e.promotions?.[k] || []).flatMap(x => x.promotionalOffers || []).filter(o => o.discountSetting?.discountPercentage === 0);
    const o = [...offers('promotionalOffers'), ...offers('upcomingPromotionalOffers')].sort((a, b) => Date.parse(a.startDate) - Date.parse(b.startDate))[0];
    if (!o) return [];
    const img = t => e.keyImages?.find(k => k.type === t)?.url, mystery = /mystery game/i.test(e.title);
    const slug = !mystery && (e.catalogNs?.mappings?.[0]?.pageSlug || (typeof e.productSlug === 'string' && e.productSlug !== '[]' && e.productSlug));
    // Epic counts in the currency's smallest unit, which for yen and won is the whole one; lwnchr always takes hundredths.
    const total = e.price?.totalPrice, base = Math.round((total?.originalPrice || 0) * 10 ** (2 - (total?.currencyInfo?.decimals ?? 2)));
    return [{
      id: `epic:${e.id}`, title: e.title, shop: 'Epic Games Store', mystery, start: Date.parse(o.startDate), end: Date.parse(o.endDate),
      image: img('OfferImageWide') || img('DieselStoreFrontWide') || e.keyImages?.[0]?.url, url: slug ? `https://store.epicgames.com/p/${slug}` : 'https://store.epicgames.com/free-games',
      price: { cents: 0, base: base || undefined, discount: base ? 100 : undefined, currency: total?.currencyCode }, description: mystery ? '' : e.description,
      platforms: 'PC', eligibility: `${fill(w.account, 'Epic Games')} ${fill(w.region, region)}`,
    }];
  });
}

const SHOPS = ['Steam', 'Epic Games Store', 'GOG', 'Itch.io', 'Ubisoft', 'Battle.net', 'Origin', 'Playstation 5', 'Playstation 4', 'Xbox Series X|S', 'Xbox One', 'Xbox 360', 'Nintendo Switch'];
const ACCOUNTS = { Steam: 'Steam', 'Epic Games Store': 'Epic Games', GOG: 'GOG', Ubisoft: 'Ubisoft', 'Battle.net': 'Battle.net', Origin: 'EA', 'Playstation 5': 'PlayStation', 'Playstation 4': 'PlayStation', 'Xbox Series X|S': 'Xbox', 'Xbox One': 'Xbox', 'Xbox 360': 'Xbox', 'Nintendo Switch': 'Nintendo' };
// Its times have no zone. Read as local ones, the day shown is the day it lists.
const when = s => Date.parse(String(s).replace(' ', 'T')) || undefined;
async function gamerpower(ctx) {
  const w = words(ctx), r = await ctx.fetch('https://www.gamerpower.com/api/giveaways');
  if (r.status === 201) return []; // no giveaways now
  if (r.status !== 200) throw new Error(`GamerPower: HTTP ${r.status}`);
  return JSON.parse(r.text).filter(g => g.type === 'Game' || g.type === 'Early Access').map(g => {
    const on = String(g.platforms).split(', '), known = SHOPS.find(s => on.includes(s)), accounts = [...new Set(on.map(p => ACCOUNTS[p]).filter(Boolean))];
    const [, title, shop] = /^(.*?)\s*(?:\(([^)]*)\))?\s*(?:Steam )?(?:Key )?Giveaway$/i.exec(g.title) || [0, g.title];
    const base = Math.round(+String(g.worth).replace(/[^\d.]/g, '') * 100);
    return {
      id: `gp:${g.id}`, title, shop: known || shop || 'GamerPower', kind: g.type === 'Game' ? '' : g.type, image: g.image, url: g.gamerpower_url, description: g.description, platforms: g.platforms,
      start: when(g.published_date), end: when(g.end_date), approx: true, price: { cents: 0, base: base || undefined, discount: base ? 100 : undefined, currency: 'USD' },
      eligibility: `${accounts.length ? `${fill(w.account, accounts.join(', '))} ` : ''}${w.check}`,
    };
  });
}

const field = (x, k) => LW.decodeEntities(((new RegExp(`<${k}>([\\s\\S]*?)</${k}>`)).exec(x) || [])[1] || '');
const cents = s => Math.round(+s.replace(/[^\d.]/g, '') * 100) || 0;
async function itch(ctx) {
  const w = words(ctx), pages = await Promise.all([1, 2, 3].map(n => ctx.fetch(`https://itch.io/games/on-sale.xml?page=${n}`)));
  if (pages.every(r => r.status !== 200)) throw new Error(`itch.io: HTTP ${pages[0].status}`);
  return pages.filter(r => r.status === 200).flatMap(r => r.text.split('<item>').slice(1)).filter(x => field(x, 'discountpercent') === '100' && cents(field(x, 'fullPrice'))).map(x => ({
    id: field(x, 'link'), title: field(x, 'plainTitle'), shop: 'Itch.io', kind: '', image: field(x, 'imageurl'), url: field(x, 'link'), end: Date.parse(field(x, 'saleends')) || undefined,
    platforms: [...(/<platforms>(.*?)<\/platforms>/.exec(x)?.[1] || '').matchAll(/<(\w+)>yes/g)].map(m => m[1]).join(', '),
    price: { cents: 0, base: cents(field(x, 'fullPrice')), discount: 100, currency: field(x, 'currency') }, eligibility: w.check,
  }));
}

const LUNA = 'https://luna.amazon.com/claims';

lwnchr.register({
  async offers(ctx) {
    const on = [['epic', epic], ['itch', itch], ['gamerpower', gamerpower]].filter(([k]) => ctx.config[k]);
    const rs = await Promise.allSettled(on.map(([, f]) => f(ctx)));
    if (on.length && rs.every(r => r.status === 'rejected')) throw rs[0].reason;
    const got = k => { const r = rs[on.findIndex(([x]) => x === k)]; return r?.status === 'fulfilled' ? r.value : []; };
    // GamerPower lists some of the others' games too, with less exact dates.
    const seen = new Set();
    const items = ['epic', 'itch', 'gamerpower'].flatMap(got).filter(o => { const k = LW.norm(o.title) || o.id; return !seen.has(k) && seen.add(k); });
    // What ends first comes first, and what has no end date goes last.
    items.sort((a, b) => (a.end || Infinity) - (b.end || Infinity) || (b.start || 0) - (a.start || 0));
    if (ctx.config.luna) { const w = words(ctx); items.push({ id: 'luna', title: w.luna, shop: 'Amazon Luna', url: LUNA, page: true, eligibility: w.prime, description: w.lunaText }); }
    const credit = { gamerpower: { label: 'GamerPower.com', url: 'https://www.gamerpower.com' }, itch: { label: 'itch.io', url: 'https://itch.io/games/on-sale' }, epic: { label: 'Epic Games Store', url: 'https://store.epicgames.com/free-games' } };
    return { items, credit: on.map(([k]) => credit[k]), note: ctx.config.gamerpower ? words(ctx).listed : '' };
  },
});

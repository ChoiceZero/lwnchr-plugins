// Steam Store metadata plugin for lwnchr: game details, Explore charts, store search, store items and live player counts.
/* global lwnchr, LW */

const STORE = 'https://store.steampowered.com';
const API = 'https://api.steampowered.com';
const CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/';
const REQ = { include_assets: true, include_basic_info: true, include_release: true, include_reviews: true };

// LW.norm keeps only a-z and 0-9, so two titles in Japanese would count as the same name.
const fold = s => String(s ?? '').replace(/[™®©]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const lang = ctx => LW.steamLang(ctx.lang);
// The store region (ctx.region, like 'us') and its currency (ctx.currency) pick the prices.
const cc = ctx => ctx.region || 'us';
const names = list => list?.map(x => x.name).join(', ') || undefined;
const asset = (it, k) => it.assets?.[k] ? CDN + it.assets.asset_url_format.replace('${FILENAME}', it.assets[k]) : '';
const call = (ctx, method, input) => ctx.fetchJSON(`${API}/${method}/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`);

// One IStoreBrowseService item as a store item. Its prices are in the request's currency.
function item(it, currency = 'USD') {
  const bp = it.best_purchase_option, rv = it.reviews?.summary_filtered;
  return {
    // Steam's content descriptors 3 (adult only sexual content) and 4 (frequent nudity or sexual content).
    adult: (it.content_descriptorids || []).some(d => d === 3 || d === 4) || undefined,
    id: String(it.appid), service: 'steam', steamAppId: String(it.appid), name: it.name,
    image: asset(it, 'header') || `${CDN}steam/apps/${it.appid}/header.jpg`,
    hero: asset(it, 'library_hero') || asset(it, 'header'),
    url: `${STORE}/app/${it.appid}/`,
    description: LW.decodeEntities(it.basic_info?.short_description),
    meta: {
      developer: names(it.basic_info?.developers), publisher: names(it.basic_info?.publishers),
      release: it.release?.steam_release_date ? new Date(it.release.steam_release_date * 1000).toISOString().slice(0, 10) : undefined,
      reviews: rv?.review_score_label ? `${rv.review_score_label} · ${rv.percent_positive}%` : undefined,
    },
    price: it.is_free ? { cents: 0, currency }
      : bp ? { cents: +bp.final_price_in_cents, base: +bp.original_price_in_cents, discount: bp.discount_pct || 0, currency } : null,
  };
}
const isGame = it => it?.success === 1 && it.type === 0 && it.name;
const isDlc = it => it?.success === 1 && it.type === 4 && !!it.name;

// Store items for many app ids, 100 per request, in the order given. DLC only when dlc is set.
async function items(ctx, ids, dlc) {
  const out = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const r = await call(ctx, 'IStoreBrowseService/GetItems', {
      ids: ids.slice(i, i + 100).map(appid => ({ appid: +appid })), context: { language: lang(ctx), country_code: cc(ctx).toUpperCase() }, data_request: REQ,
    });
    for (const it of r.response?.store_items || []) if (isGame(it) || (dlc && isDlc(it))) out.set(String(it.appid), { ...item(it, ctx.currency), dlc: isDlc(it) });
  }
  return ids.map(id => out.get(String(id))).filter(Boolean);
}

async function appDetails(ctx, id) {
  const j = await ctx.fetchJSON(`${STORE}/api/appdetails?appids=${id}&cc=${cc(ctx)}&l=${lang(ctx)}`);
  return j?.[id]?.success ? j[id].data : null;
}
const priceOf = (d, currency) => d.price_overview ? { cents: d.price_overview.final, currency: d.price_overview.currency } : d.is_free ? { cents: 0, currency } : null;

lwnchr.register({
  async details(ctx) {
    let id = ctx.game.steamAppId;
    if (!id) {
      const s = await ctx.fetchJSON(`${STORE}/api/storesearch/?term=${encodeURIComponent(ctx.game.name)}&l=english&cc=${cc(ctx)}`);
      // The search is fuzzy, so only the same name counts.
      id = (s.items || []).find(i => fold(i.name) === fold(ctx.game.name))?.id;
    }
    const d = id && await appDetails(ctx, id);
    if (!d) return null;
    return {
      steamAppId: String(id), name: d.name, description: LW.decodeEntities(d.short_description), image: d.header_image,
      hero: `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_hero.jpg`,
      meta: {
        source: 'Steam', url: `${STORE}/app/${id}/`, developer: d.developers?.join(', '), publisher: d.publishers?.join(', '),
        release: d.release_date?.date, genres: d.genres?.map(g => g.description).join(', '),
        metacritic: d.metacritic?.score, reviews: d.recommendations?.total,
      },
      price: priceOf(d, ctx.currency),
    };
  },

  // ctx.kind: 'trending' (weekly top sellers) or 'popular' (most played right now).
  async trending(ctx) {
    if (ctx.kind === 'popular') {
      const ranks = (await ctx.fetchJSON(`${API}/ISteamChartsService/GetMostPlayedGames/v1/`)).response?.ranks || [];
      const peak = Object.fromEntries(ranks.map(r => [String(r.appid), r.peak_in_game]));
      return (await items(ctx, ranks.slice(0, 100).map(r => r.appid))).map(g => ({ ...g, players: peak[g.steamAppId] }));
    }
    const top = await call(ctx, 'IStoreTopSellersService/GetWeeklyTopSellers', {
      country_code: cc(ctx).toUpperCase(), context: { language: lang(ctx), country_code: cc(ctx).toUpperCase() }, data_request: REQ, page_count: 100,
    });
    return (top.response?.ranks || []).map(r => r.item).filter(isGame).map(it => item(it, ctx.currency));
  },

  async search(ctx) {
    const s = await ctx.fetchJSON(`${STORE}/api/storesearch/?term=${encodeURIComponent(ctx.query)}&l=english&cc=${cc(ctx)}`);
    return items(ctx, (s.items || []).filter(i => i.type === 'app').map(i => i.id));
  },

  // Store items for owned Steam games that a library plugin listed by app id only.
  items: ctx => items(ctx, ctx.steamAppIds || [], ctx.dlc),

  // Today's price of many Steam games: { app id: price }. From the same place as live's, 100 per request.
  async prices(ctx) {
    const out = {};
    for (let i = 0; i < ctx.steamAppIds.length; i += 100) {
      const j = await ctx.fetchJSON(`${STORE}/api/appdetails?appids=${ctx.steamAppIds.slice(i, i + 100).join(',')}&cc=${cc(ctx)}&filters=price_overview`);
      for (const [id, r] of Object.entries(j || {})) if (r.data?.price_overview) out[id] = priceOf(r.data, ctx.currency);
    }
    return out;
  },

  async live(ctx) {
    const id = ctx.game.steamAppId;
    if (!id) return null;
    const [players, d] = await Promise.allSettled([
      ctx.fetchJSON(`${API}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${id}`),
      appDetails(ctx, id),
    ]);
    return { players: players.value?.response?.player_count ?? null, price: d.value ? priceOf(d.value, ctx.currency) : null };
  },
});

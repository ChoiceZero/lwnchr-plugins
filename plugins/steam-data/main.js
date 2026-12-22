// Steam data database plugin for lwnchr: the kind of facts SteamDB lists, for the Database tab and game details.
// SteamDB has no API and forbids automated reading (https://steamdb.info/faq/), so nothing is requested from it: the data
// comes from Steam's own services, from the SteamCMD API (depots, branches) and from SteamSpy (estimates).
/* global lwnchr, LW */

const API = 'https://api.steampowered.com', STORE = 'https://store.steampowered.com';
const CDN = 'https://shared.akamai.steamstatic.com/store_item_assets/';
const REQ = { include_assets: true, include_release: true, include_reviews: true, include_basic_info: true, include_platforms: true, include_all_purchase_options: true };

const TEXT = {
  en: {
    now: 'Playing now', trending: 'Trending', week: 'Most played', sellers: 'Top sellers', fresh: 'New releases', soon: 'Coming soon', sales: 'On sale',
    peakDay: 'Peak today', peakWeek: 'Peak this week', lastWeek: 'Last week', climbed: 'Climbed', newIn: 'New', price: 'Price', reviews: 'Reviews', released: 'Released', release: 'Release', free: 'Free',
    trendNote: 'Games that climbed Steam\'s weekly most-played chart, biggest climb first.',
    overview: 'Overview', prices: 'Prices', players: 'Players', dlc: 'DLC', depots: 'Depots', achievements: 'Achievements', updates: 'Updates', config: 'Setup',
    owners: 'Owners (estimate)', deck: 'Steam Deck', build: 'Last update', details: 'Details', appid: 'App ID', type: 'Type', developer: 'Developer', publisher: 'Publisher', franchise: 'Franchise',
    firstRelease: 'First release', systems: 'Systems', genres: 'Genres', features: 'Features', metacritic: 'Metacritic', website: 'Website', change: 'Change number', buildId: 'Build', controller: 'Controller', rating: 'Rating',
    tags: 'Top tags', langs: 'Languages', lang: 'Language', ui: 'Interface', audio: 'Audio', subs: 'Subtitles', yes: 'Yes', no: 'No',
    byRegion: 'Price by region', region: 'Region', base: 'Base price', discount: 'Discount', packages: 'Packages and bundles', name: 'Name', id: 'ID', until: 'Offer ends',
    rankDay: 'Rank today', rankWeek: 'Rank this week', rankLast: 'Rank last week', spy: 'SteamSpy estimates', avgAll: 'Average playtime', avg2: 'Average, last 2 weeks', medAll: 'Median playtime', med2: 'Median, last 2 weeks', ccu: 'Peak yesterday',
    spyNote: 'Owners and playtime are SteamSpy estimates.', notTop: 'Steam publishes peaks only for its 100 most-played games.',
    branches: 'Branches', branch: 'Branch', updated: 'Updated', password: 'Password', depot: 'Depot', size: 'On disk', download: 'Download', shared: 'From app {0}',
    launch: 'Launch options', program: 'Program', args: 'Arguments', system: 'System', folder: 'Install folder', cloud: 'Steam Cloud', cloudQuota: '{0} in {1} files',
    achNote: 'Share of players who unlocked each one.', hidden: 'Hidden', deckState: ['Unknown', 'Unsupported', 'Playable', 'Verified'], openStore: 'Steam store', openHub: 'Community', openDb: 'SteamDB',
    noDepots: 'Turn on the SteamCMD API in this plugin\'s settings, or try again later, to see depots and branches.',
  },
  es: {
    now: 'Jugando ahora', trending: 'En tendencia', week: 'Más jugados', sellers: 'Más vendidos', fresh: 'Novedades', soon: 'Próximamente', sales: 'En oferta',
    peakDay: 'Pico de hoy', peakWeek: 'Pico semanal', lastWeek: 'Semana pasada', climbed: 'Sube', newIn: 'Nuevo', price: 'Precio', reviews: 'Reseñas', released: 'Lanzamiento', release: 'Lanzamiento', free: 'Gratis',
    trendNote: 'Juegos que suben en la lista semanal de los más jugados de Steam, primero los que más suben.',
    overview: 'Resumen', prices: 'Precios', players: 'Jugadores', dlc: 'DLC', depots: 'Depots', achievements: 'Logros', updates: 'Noticias', config: 'Instalación',
    owners: 'Propietarios (estimación)', deck: 'Steam Deck', build: 'Última actualización', details: 'Detalles', appid: 'App ID', type: 'Tipo', developer: 'Desarrollador', publisher: 'Editor', franchise: 'Franquicia',
    firstRelease: 'Primer lanzamiento', systems: 'Sistemas', genres: 'Géneros', features: 'Características', metacritic: 'Metacritic', website: 'Sitio web', change: 'Número de cambio', buildId: 'Compilación', controller: 'Mando', rating: 'Clasificación',
    tags: 'Etiquetas principales', langs: 'Idiomas', lang: 'Idioma', ui: 'Interfaz', audio: 'Voces', subs: 'Subtítulos', yes: 'Sí', no: 'No',
    byRegion: 'Precio por región', region: 'Región', base: 'Precio base', discount: 'Descuento', packages: 'Paquetes y lotes', name: 'Nombre', id: 'ID', until: 'Fin de la oferta',
    rankDay: 'Puesto de hoy', rankWeek: 'Puesto semanal', rankLast: 'Semana pasada', spy: 'Estimaciones de SteamSpy', avgAll: 'Tiempo medio', avg2: 'Media, últimas 2 semanas', medAll: 'Tiempo mediano', med2: 'Mediana, últimas 2 semanas', ccu: 'Pico de ayer',
    spyNote: 'Los propietarios y el tiempo de juego son estimaciones de SteamSpy.', notTop: 'Steam solo publica los picos de sus 100 juegos más jugados.',
    branches: 'Ramas', branch: 'Rama', updated: 'Actualizada', password: 'Contraseña', depot: 'Depot', size: 'En disco', download: 'Descarga', shared: 'De la app {0}',
    launch: 'Opciones de inicio', program: 'Programa', args: 'Argumentos', system: 'Sistema', folder: 'Carpeta', cloud: 'Steam Cloud', cloudQuota: '{0} en {1} archivos',
    achNote: 'Parte de los jugadores que consiguió cada uno.', hidden: 'Oculto', deckState: ['Desconocido', 'No compatible', 'Jugable', 'Verificado'], openStore: 'Tienda de Steam', openHub: 'Comunidad', openDb: 'SteamDB',
    noDepots: 'Activa SteamCMD API en los ajustes de este plugin, o inténtalo más tarde, para ver depots y ramas.',
  },
};

const words = ctx => TEXT[ctx.lang] || TEXT.en;
const fill = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);
const num = (ctx, n) => Number.isFinite(n) ? n.toLocaleString(ctx.lang) : '';
const date = (ctx, secs) => +secs > 0 ? new Date(secs * 1000).toLocaleDateString(ctx.lang, { dateStyle: 'medium' }) : '';
const bytes = (ctx, n) => { let v = +n, u = 0; if (!(v > 0)) return ''; while (v >= 1000 && u < 4) { v /= 1000; u++; } return `${v.toLocaleString(ctx.lang, { maximumFractionDigits: v < 10 ? 1 : 0 })} ${['B', 'kB', 'MB', 'GB', 'TB'][u]}`; };
const hours = (ctx, mins) => mins > 0 ? `${(mins / 60).toLocaleString(ctx.lang, { maximumFractionDigits: 1 })} h` : '';
const names = list => (list || []).map(x => x.name).join(', ');
// A column that no row fills is left out.
const table = (title, columns, rows, text) => {
  const used = i => rows.some(r => r[i] || r[i] === 0);
  return { type: 'table', title, text, columns: columns.filter((_, i) => used(i)), rows: rows.map(r => r.filter((_, i) => used(i))) };
};
// Rows of a two-column list, without the ones that have no value.
const facts = (title, rows) => table(title, [], rows.filter(r => r[1] !== '' && r[1] != null).map(r => r.map(String)));
const tiles = items => ({ type: 'tiles', items: items.filter(i => i[1]).map(([label, value, text]) => ({ label, value: String(value), text })) });
// A part of the page whose service fails is left out; the rest still shows.
const maybe = p => p.catch(() => null);

const call = (ctx, method, input) => ctx.fetchJSON(`${API}/${method}/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`);
const context = (ctx, region = ctx.region) => ({ language: LW.steamLang(ctx.lang), country_code: (region || 'us').toUpperCase() });

// Store items for app ids, 100 per request: Map(app id: item).
async function getItems(ctx, ids, region, data_request = REQ) {
  const out = new Map(), parts = [];
  for (let i = 0; i < ids.length; i += 100) parts.push(ids.slice(i, i + 100));
  for (const r of await Promise.all(parts.map(part => call(ctx, 'IStoreBrowseService/GetItems', { ids: part.map(appid => ({ appid: +appid })), context: context(ctx, region), data_request })))) {
    for (const it of r.response?.store_items || []) if (it.success === 1 && it.name) out.set(String(it.appid), it);
  }
  return out;
}
const image = it => it.assets?.header ? CDN + it.assets.asset_url_format.replace('${FILENAME}', it.assets.header) : `${CDN}steam/apps/${it.appid}/header.jpg`;
const price = (ctx, it) => {
  const b = it.best_purchase_option;
  return it.is_free ? words(ctx).free : b ? b.formatted_final_price + (b.discount_pct ? ` (−${b.discount_pct}%)` : '') : '';
};
const reviews = (ctx, it) => { const r = it.reviews?.summary_filtered; return r?.review_count ? `${r.percent_positive}% (${num(ctx, r.review_count)})` : ''; };
const release = (ctx, it) => date(ctx, it.release?.steam_release_date) || it.release?.custom_release_date_message || '';
// Steam's content descriptors 3 (adult only sexual content) and 4 (frequent nudity or sexual content).
const row = (it, cells) => ({ id: String(it.appid), name: it.name, image: image(it), adult: (it.content_descriptorids || []).some(d => d === 3 || d === 4), cells });

/* ---------- charts ---------- */
const live = ctx => ctx.fetchJSON(`${API}/ISteamChartsService/GetGamesByConcurrentPlayers/v1/`).then(r => r.response?.ranks || []);
const weekly = ctx => ctx.fetchJSON(`${API}/ISteamChartsService/GetMostPlayedGames/v1/`).then(r => r.response?.ranks || []);
async function ranked(ctx, ranks, cells) {
  const items = await getItems(ctx, ranks.map(r => r.appid));
  return ranks.filter(r => items.has(String(r.appid))).map(r => row(items.get(String(r.appid)), cells(r, items.get(String(r.appid)))));
}
// Games that climbed the weekly chart, most places first. One that wasn't on last week's list counts as coming from 200.
const climbers = ranks => ranks.map(r => ({ ...r, climb: (r.last_week_rank > 0 ? r.last_week_rank : 200) - r.rank })).filter(r => r.climb > 0).sort((a, b) => b.climb - a.climb);
const featured = key => async ctx => {
  const w = words(ctx), f = await ctx.fetchJSON(`${STORE}/api/featuredcategories?cc=${ctx.region || 'us'}&l=${LW.steamLang(ctx.lang)}`);
  const ids = [...new Set((f[key]?.items || []).filter(i => i.type === 0).map(i => i.id))];
  return { columns: [w.release, w.reviews, w.price], items: await ranked(ctx, ids.map(appid => ({ appid })), (r, it) => [release(ctx, it), reviews(ctx, it), price(ctx, it)]) };
};
const CHARTS = {
  trending: async ctx => {
    const w = words(ctx);
    return { note: w.trendNote, columns: [w.climbed, w.peakWeek, w.price], items: await ranked(ctx, climbers(await weekly(ctx)), (r, it) => [r.last_week_rank > 0 ? `▲ ${r.climb}` : w.newIn, num(ctx, r.peak_in_game), price(ctx, it)]) };
  },
  now: async ctx => {
    const w = words(ctx);
    return { columns: [w.now, w.peakDay, w.price], items: await ranked(ctx, await live(ctx), (r, it) => [num(ctx, r.concurrent_in_game), num(ctx, r.peak_in_game), price(ctx, it)]) };
  },
  week: async ctx => {
    const w = words(ctx);
    return { columns: [w.peakWeek, w.lastWeek, w.price], items: await ranked(ctx, await weekly(ctx), (r, it) => [num(ctx, r.peak_in_game), r.last_week_rank > 0 ? `#${r.last_week_rank}` : w.newIn, price(ctx, it)]) };
  },
  sellers: async ctx => {
    const w = words(ctx), r = await call(ctx, 'IStoreTopSellersService/GetWeeklyTopSellers', { country_code: context(ctx).country_code, context: context(ctx), data_request: REQ, page_count: 100 });
    return { columns: [w.lastWeek, w.reviews, w.price], items: (r.response?.ranks || []).filter(x => x.item?.name).map(x => row(x.item, [x.last_week_rank > 0 ? `#${x.last_week_rank}` : w.newIn, reviews(ctx, x.item), price(ctx, x.item)])) };
  },
  fresh: featured('new_releases'),
  soon: featured('coming_soon'),
  sales: featured('specials'),
};

/* ---------- one app ---------- */
const players = (ctx, id) => ctx.fetchJSON(`${API}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${id}`).then(r => r.response?.player_count);
const pics = async (ctx, id) => ctx.config.steamcmd ? (await ctx.fetchJSON(`https://api.steamcmd.net/v1/info/${id}`)).data?.[id] : null;
const spy = async (ctx, id) => ctx.config.steamspy ? ctx.fetchJSON(`https://steamspy.com/api.php?request=appdetails&appid=${id}`) : null;
const owners = (ctx, s) => s?.owners && s.owners !== '0 .. 20,000' ? s.owners.split(' .. ').map(v => (+v.replace(/,/g, '')).toLocaleString(ctx.lang, { notation: 'compact' })).join(' – ') : '';
const deck = (ctx, it) => { const c = it.platforms?.steam_deck_compat_category; return c ? words(ctx).deckState[c] || '' : ''; };
const published = pi => pi?.depots?.branches?.public;

// The facts next to a game's description.
function headline(ctx, it, { count, pi, sp, top }) {
  const w = words(ctx), rv = it.reviews?.summary_filtered, off = it.best_purchase_option?.discount_pct;
  return tiles([
    [w.now, num(ctx, count)], [w.peakDay, num(ctx, top?.peak_in_game), top && `#${top.rank}`], [w.reviews, rv?.review_count && `${rv.percent_positive}%`, num(ctx, rv?.review_count)], [w.owners, owners(ctx, sp)],
    [w.deck, deck(ctx, it)], [w.build, date(ctx, published(pi)?.timeupdated)], [w.price, price(ctx, it).split(' (−')[0], off ? `−${off}%` : ''], [w.appid, it.appid],
  ]);
}
const sources = async (ctx, id) => {
  const [count, pi, sp, ranks] = await Promise.all([maybe(players(ctx, id)), maybe(pics(ctx, id)), maybe(spy(ctx, id)), maybe(live(ctx))]);
  return { count, pi, sp, top: ranks?.find(r => String(r.appid) === id) };
};

const regionName = (ctx, r) => { try { return new Intl.DisplayNames([ctx.lang], { type: 'region' }).of(r.toUpperCase()); } catch { return r.toUpperCase(); } };
// Steam's own language names, such as "koreana", in the user's language.
const langName = (ctx, l) => {
  const code = Object.keys(LW.steamLangs).find(k => LW.steamLangs[k] === l);
  try { if (code) return new Intl.DisplayNames([ctx.lang], { type: 'language' }).of(code); } catch { /* shown as Steam names it */ }
  return l.charAt(0).toUpperCase() + l.slice(1);
};
const systems = list => String(list || '').split(',').filter(Boolean).map(o => ({ windows: 'Windows', macos: 'macOS', linux: 'Linux' })[o] || o).join(', ');

function overviewPage(ctx, it, s, d) {
  const w = words(ctx), c = s.pi?.common || {}, b = it.basic_info || {}, langs = Object.entries(c.supported_languages || {}).filter(([, v]) => v.supported === 'true');
  const has = v => v === 'true' ? w.yes : w.no;
  const tags = Object.entries(s.sp?.tags || {}).slice(0, 12);
  return [
    headline(ctx, it, s),
    facts(w.details, [
      [w.type, d?.type || c.type], [w.developer, names(b.developers)], [w.publisher, names(b.publishers)], [w.franchise, names(b.franchises)],
      [w.released, release(ctx, it)], [w.firstRelease, date(ctx, it.release?.original_steam_release_date)],
      [w.systems, systems(c.oslist) || systems(['windows', it.platforms?.mac && 'macos', it.platforms?.steamos_linux && 'linux'].filter(Boolean).join())],
      [w.genres, (d?.genres || []).map(g => g.description).join(', ')], [w.features, (d?.categories || []).map(x => x.description).join(', ')], [w.controller, c.controller_support],
      [w.metacritic, d?.metacritic?.score ?? c.metacritic_score], [w.rating, Object.entries(d?.ratings || {}).filter(([k]) => ['esrb', 'pegi', 'usk'].includes(k)).map(([k, v]) => `${k.toUpperCase()} ${v.rating || ''}`).join(', ')],
      [w.website, d?.website], [w.buildId, published(s.pi)?.buildid], [w.change, s.pi?._change_number],
    ]),
    { type: 'bars', title: w.tags, items: tags.map(([label, value]) => ({ label, value })) },
    table(w.langs, [w.lang, w.ui, w.audio, w.subs], langs.map(([l, v]) => [langName(ctx, l), w.yes, has(v.full_audio), has(v.subtitles)])),
  ];
}

// One region per currency, the user's first.
async function pricesPage(ctx, id, it) {
  const w = words(ctx), seen = new Set(), regions = [ctx.region, ...Object.keys(LW.STORE_REGIONS)].filter(r => LW.STORE_REGIONS[r] && !seen.has(LW.STORE_REGIONS[r]) && seen.add(LW.STORE_REGIONS[r]));
  const list = await Promise.all(regions.map(async r => [r, r === ctx.region ? it : (await maybe(getItems(ctx, [id], r, { include_all_purchase_options: false })))?.get(id)]));
  const rows = list.filter(([, x]) => x?.best_purchase_option).map(([r, { best_purchase_option: b }]) => [`${regionName(ctx, r)} · ${LW.STORE_REGIONS[r]}`, b.formatted_final_price, b.formatted_original_price || b.formatted_final_price, b.discount_pct ? `−${b.discount_pct}%` : '']);
  const until = Math.max(0, ...(it.best_purchase_option?.active_discounts || []).map(x => x.discount_end_date || 0));
  return [
    tiles([[w.price, price(ctx, it)], [w.until, date(ctx, until)]]),
    table(w.byRegion, [w.region, w.price, w.base, w.discount], rows),
    table(w.packages, [w.name, w.price, w.id], (it.purchase_options || []).map(o => [o.purchase_option_name, o.formatted_final_price + (o.discount_pct ? ` (−${o.discount_pct}%)` : ''), o.packageid ? `sub ${o.packageid}` : `bundle ${o.bundleid}`])),
  ];
}

async function playersPage(ctx, id, s) {
  const w = words(ctx), wk = (await maybe(weekly(ctx)))?.find(r => String(r.appid) === id), sp = s.sp;
  return [
    tiles([[w.now, num(ctx, s.count)], [w.peakDay, num(ctx, s.top?.peak_in_game)], [w.rankDay, s.top && `#${s.top.rank}`], [w.peakWeek, num(ctx, wk?.peak_in_game)], [w.rankWeek, wk && `#${wk.rank}`], [w.rankLast, wk?.last_week_rank > 0 && `#${wk.last_week_rank}`]]),
    !s.top && !wk && { type: 'text', text: w.notTop },
    sp && facts(w.spy, [[w.owners, owners(ctx, sp)], [w.ccu, sp.ccu ? num(ctx, sp.ccu) : ''], [w.avgAll, hours(ctx, sp.average_forever)], [w.medAll, hours(ctx, sp.median_forever)], [w.avg2, hours(ctx, sp.average_2weeks)], [w.med2, hours(ctx, sp.median_2weeks)]]),
  ];
}

const ROWS = 400; // lwnchr shows this many rows of a table
async function dlcPage(ctx, s, d) {
  const w = words(ctx), ids = [...new Set([...(d?.dlc || []).map(String), ...String(s.pi?.extended?.listofdlc || '').split(',').filter(Boolean)])];
  const items = ids.length ? await maybe(getItems(ctx, ids.slice(0, ROWS))) : null;
  if (!items) return [];
  const rows = ids.filter(i => items.has(i)).map(i => { const x = items.get(i); return [x.name, release(ctx, x), price(ctx, x), i]; });
  return [table(w.dlc, [w.name, w.release, w.price, w.appid], rows, ids.length > ROWS ? `${num(ctx, rows.length)} / ${num(ctx, ids.length)}` : '')];
}

function depotsPage(ctx, s) {
  const w = words(ctx), all = s.pi?.depots;
  if (!all) return [{ type: 'text', text: w.noDepots }];
  const branches = Object.entries(all.branches || {}).sort(([a, x], [b, y]) => (b === 'public') - (a === 'public') || (y.timeupdated || 0) - (x.timeupdated || 0));
  return [
    table(w.branches, [w.branch, w.buildId, w.updated, w.password], branches.map(([n, b]) => [b.description ? `${n} · ${b.description}` : n, b.buildid, date(ctx, b.timeupdated), b.pwdrequired === '1' ? w.yes : ''])),
    table(w.depots, [w.depot, w.system, w.size, w.download], Object.entries(all).filter(([k]) => /^\d+$/.test(k)).map(([k, v]) => {
      const m = v.manifests?.public;
      return [k, [systems(v.config?.oslist), v.config?.osarch && `${v.config.osarch}-bit`, v.config?.language, v.dlcappid && `DLC ${v.dlcappid}`, v.depotfromapp && fill(w.shared, v.depotfromapp)].filter(Boolean).join(' · '), bytes(ctx, m?.size), bytes(ctx, m?.download)];
    })),
  ];
}

function configPage(ctx, s) {
  const w = words(ctx), c = s.pi?.config, u = s.pi?.ufs;
  if (!c) return [];
  return [
    facts(w.details, [[w.folder, c.installdir], [w.cloud, u?.quota && fill(w.cloudQuota, bytes(ctx, u.quota), u.maxnumfiles)]]),
    // Launch options of private test branches carry a betakey.
    table(w.launch, [w.name, w.program, w.args, w.system], Object.values(c.launch || {}).filter(l => !l.config?.betakey).map(l => [l.description || '', l.executable, l.arguments || '', systems(l.config?.oslist)])),
  ];
}

async function achievementsPage(ctx, id) {
  const w = words(ctx), r = await maybe(ctx.fetchJSON(`${API}/IPlayerService/GetGameAchievements/v1/?appid=${id}&language=${LW.steamLang(ctx.lang)}`)), list = r?.response?.achievements || [];
  return [table(w.achievements, [w.name, '', '%'], list.map(a => [a.localized_name, a.hidden ? w.hidden : a.localized_desc, a.player_percent_unlocked]), w.achNote)].filter(b => b.rows.length);
}

async function updatesPage(ctx, id) {
  const r = await maybe(ctx.fetchJSON(`${API}/ISteamNews/GetNewsForApp/v2/?appid=${id}&count=30&maxlength=1&feeds=steam_community_announcements`));
  return [{ type: 'links', title: words(ctx).updates, items: (r?.appnews?.newsitems || []).map(n => ({ label: n.title, text: date(ctx, n.date), url: n.url })) }];
}

lwnchr.register({
  // ctx.chart is the id of the chart to fill; the first one when it is empty.
  async charts(ctx) {
    const w = words(ctx), id = Object.hasOwn(CHARTS, ctx.chart) ? ctx.chart : 'trending';
    return { charts: Object.keys(CHARTS).map(k => ({ id: k, title: w[k] })), chart: id, ...await CHARTS[id](ctx) };
  },

  // By name, or by app id.
  async search(ctx) {
    const w = words(ctx), q = ctx.query.trim();
    const found = await ctx.fetchJSON(`${STORE}/api/storesearch/?term=${encodeURIComponent(q)}&l=${LW.steamLang(ctx.lang)}&cc=${ctx.region || 'us'}`);
    const ids = [...new Set([...(/^\d{1,10}$/.test(q) ? [q] : []), ...(found.items || []).filter(i => i.type === 'app').map(i => String(i.id))])];
    return { columns: [w.release, w.reviews, w.price], items: await ranked(ctx, ids.map(appid => ({ appid })), (r, it) => [release(ctx, it), reviews(ctx, it), price(ctx, it)]) };
  },

  // The facts lwnchr shows with a game's description. ctx.game: { name, platform, steamAppId }.
  async summary(ctx) {
    const id = String(ctx.game?.steamAppId || '');
    if (!/^\d+$/.test(id)) return null;
    const [items, s] = await Promise.all([getItems(ctx, [id]), sources(ctx, id)]), it = items.get(id);
    return it ? { id, blocks: [headline(ctx, it, s)] } : null;
  },

  // Everything about one app. ctx.id is an id from charts, search or summary.
  async info(ctx) {
    const id = String(ctx.id), w = words(ctx);
    if (!/^\d+$/.test(id)) return null;
    const [items, s, d] = await Promise.all([getItems(ctx, [id]), sources(ctx, id),
      maybe(ctx.fetchJSON(`${STORE}/api/appdetails?appids=${id}&cc=${ctx.region || 'us'}&l=${LW.steamLang(ctx.lang)}`).then(r => r?.[id]?.success ? r[id].data : null))]);
    const it = items.get(id);
    if (!it) return null;
    const pages = { overview: () => overviewPage(ctx, it, s, d), prices: () => pricesPage(ctx, id, it), players: () => playersPage(ctx, id, s), dlc: () => dlcPage(ctx, s, d), depots: () => depotsPage(ctx, s), achievements: () => achievementsPage(ctx, id), updates: () => updatesPage(ctx, id), config: () => configPage(ctx, s) };
    return {
      id, name: it.name, image: image(it), description: LW.decodeEntities(it.basic_info?.short_description),
      links: [{ label: w.openStore, url: `${STORE}/app/${id}/` }, { label: w.openHub, url: `https://steamcommunity.com/app/${id}` }, { label: w.openDb, url: `https://steamdb.info/app/${id}/` }],
      pages: await Promise.all(Object.entries(pages).map(async ([k, page]) => ({ id: k, title: w[k], blocks: (await maybe((async () => page())()) || []).filter(Boolean) }))),
    };
  },
});

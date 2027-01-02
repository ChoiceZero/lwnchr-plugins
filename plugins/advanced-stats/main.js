// Advanced statistics for lwnchr: the Statistics tab and a yearly Wrapped, from the library lwnchr hands over.
// It has no network or file access. What it records goes back to lwnchr as "save" and comes in again as ctx.saved:
// {
//   v: 1, since, at,                        first and last run, in ms
//   games: { id: { n, name, platform, genres, added } },   added is 0 for games that were there on the first run
//   days: { 'YYYY-MM-DD': { n: minutes } },  time in lwnchr's own sessions
//   extra: { 'YYYY-MM-DD' | 'YYYY-MM': { n: minutes } },   time only the platform recorded, from the change in its totals;
//                                            by month when the last run was too long ago to know the day
//   seen: { n: [minutes, at] },              the platform's last total, and when it was read
//   owned: { service: [keys] }, fresh: [{ name, service, at }]   owned games, and the ones that came after the first look
// }
/* global lwnchr */

const DAY = 864e5, KEEP_YEARS = 5;
const STR = {
  en: {
    overview: 'Overview', games: 'Games', habits: 'Habits', owned: 'New games',
    total: 'Total playtime', last30: 'Last 30 days', vsPrev: '{0} vs the 30 before', played: 'Games played', ofAll: 'of {0}', launches: 'Launches', streak: 'Current streak', best: 'best {0}',
    days: '{0} days', day1: '1 day', ach: 'Achievements', ofN: '{0} of {1}', perDay: 'Playtime, last 30 days', most30: 'Most played, last 30 days', goal: 'Weekly goal', goalOf: 'of {0} h',
    mostEver: 'Most played ever', genres: 'By genre', platforms: 'By platform', never: 'Never played', avg: 'Average per game played', nearly: 'Closest to every achievement', months: 'Playtime by month',
    weekday: 'By day of the week', hour: 'By hour of the day', longest: 'Longest session', average: 'Average session', busiest: 'Busiest day', activeDays: 'Days played, last 30',
    habitsNote: 'Sessions and hours only cover games lwnchr starts and tracks itself. Steam and other platforms only report totals.',
    ownedTotal: 'Games you own', newYear: 'New this year', new30: 'New, last 30 days', newest: 'Newest games', byStore: 'Owned by store',
    ownedNote: 'A game counts as new when it first shows up in a store library after {0}. The stores don\'t tell bought games from free ones, or what they cost.', ownedNone: 'No new games since {0}.',
    wrapped: 'Your {0} Wrapped', wIntro: 'Your year in games', wIntroText: 'From 1 December {0} to 30 November {1}.', wTime: 'You played for', wTimeText: 'That is {0} full days.', wMore: '{0} more than the year before.', wLess: '{0} less than the year before.',
    wGames: 'Different games', wGamesText: 'You kept coming back to {0}.', wTop: 'Your top games', wTopOne: 'Your game of the year', wTopText: '{0}, which is {1}% of everything you played. You came back on {2}.',
    wMonths: 'Your biggest month', wDay: 'Your biggest day', wDayText: '{0} in one day, most of it in {1}.', wStreak: 'Longest streak', wStreakText: 'That many days in a row with at least one game.', wWeek: 'Your favorite day', wWeekText: '{0}% of your playtime.',
    wGenre: 'Your genre', wAch: 'Achievements unlocked', wAchText: 'Most of them in {0}.', wNew: 'New in your libraries', wNewText: 'Bought, claimed or gifted since lwnchr started counting.', wEnd: 'That was {0}', wEndText: 'See you next 1 December.', noGenre: 'Unknown', h: '{0} h', min: '{0} min',
  },
  es: {
    overview: 'Resumen', games: 'Juegos', habits: 'Hábitos', owned: 'Juegos nuevos',
    total: 'Tiempo total', last30: 'Últimos 30 días', vsPrev: '{0} vs. los 30 anteriores', played: 'Juegos jugados', ofAll: 'de {0}', launches: 'Inicios', streak: 'Racha actual', best: 'mejor: {0}',
    days: '{0} días', day1: '1 día', ach: 'Logros', ofN: '{0} de {1}', perDay: 'Tiempo de juego, últimos 30 días', most30: 'Más jugados, últimos 30 días', goal: 'Objetivo semanal', goalOf: 'de {0} h',
    mostEver: 'Más jugados de siempre', genres: 'Por género', platforms: 'Por plataforma', never: 'Sin jugar', avg: 'Media por juego jugado', nearly: 'Más cerca de todos los logros', months: 'Tiempo de juego por mes',
    weekday: 'Por día de la semana', hour: 'Por hora del día', longest: 'Sesión más larga', average: 'Sesión media', busiest: 'Día con más juego', activeDays: 'Días jugados, últimos 30',
    habitsNote: 'Las sesiones y las horas solo cubren los juegos que lwnchr inicia y sigue. Steam y otras plataformas solo dan totales.',
    ownedTotal: 'Juegos que tienes', newYear: 'Nuevos este año', new30: 'Nuevos, últimos 30 días', newest: 'Juegos más nuevos', byStore: 'Juegos por tienda',
    ownedNote: 'Un juego cuenta como nuevo cuando aparece por primera vez en la biblioteca de una tienda después del {0}. Las tiendas no distinguen los comprados de los gratuitos ni dicen lo que costaron.', ownedNone: 'Ningún juego nuevo desde el {0}.',
    wrapped: 'Tu resumen de {0}', wIntro: 'Tu año en juegos', wIntroText: 'Del 1 de diciembre de {0} al 30 de noviembre de {1}.', wTime: 'Has jugado', wTimeText: 'Son {0} días enteros.', wMore: '{0} más que el año anterior.', wLess: '{0} menos que el año anterior.',
    wGames: 'Juegos distintos', wGamesText: 'Al que más has vuelto es {0}.', wTop: 'Tus juegos favoritos', wTopOne: 'Tu juego del año', wTopText: '{0}, el {1}% de todo lo que has jugado. Has vuelto en {2}.',
    wMonths: 'Tu mes más fuerte', wDay: 'Tu día más fuerte', wDayText: '{0} en un día, casi todo en {1}.', wStreak: 'Racha más larga', wStreakText: 'Esos días seguidos con al menos un juego.', wWeek: 'Tu día favorito', wWeekText: 'El {0}% de tu tiempo de juego.',
    wGenre: 'Tu género', wAch: 'Logros desbloqueados', wAchText: 'La mayoría en {0}.', wNew: 'Nuevos en tus bibliotecas', wNewText: 'Comprados, reclamados o regalados desde que lwnchr empezó a contar.', wEnd: 'Así fue {0}', wEndText: 'Nos vemos el próximo 1 de diciembre.', noGenre: 'Desconocido', h: '{0} h', min: '{0} min',
  },
};

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
const dayKey = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const keyDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const addDays = (key, n) => { const d = keyDate(key); d.setDate(d.getDate() + n); return dayKey(d); };

// Adds up the minutes of a session on each day it covers.
function split(s, add) {
  for (let at = s.t, end = s.t + s.ms; at < end;) {
    const next = new Date(at); next.setHours(24, 0, 0, 0);
    const to = Math.min(end, next.getTime());
    add(dayKey(at), (to - at) / 6e4);
    at = to;
  }
}

/* ---------- recording ---------- */
// The saved record brought up to date with the library.
function record(saved, lib, now) {
  const s = saved?.v === 1 ? saved : { v: 1, since: now, at: 0, games: {}, days: {}, extra: {}, seen: {}, owned: {}, fresh: [] };
  const first = !s.at;
  let next = Math.max(0, ...Object.values(s.games).map(g => g.n)) + 1;
  for (const g of lib.games) {
    const known = s.games[g.id] ??= { n: next++, added: first ? 0 : now }, n = known.n;
    Object.assign(known, { name: g.name, platform: g.platform, genres: g.genres });
    const today = {};
    let tracked = 0;
    for (const x of g.sessions) {
      split(x, (d, m) => { today[d] = (today[d] || 0) + m; });
      if (x.t + x.ms > (s.seen[n]?.[1] || 0)) tracked += x.ms / 6e4;
    }
    // lwnchr keeps a game's last 500 sessions, so a day never goes down when old ones leave.
    for (const [d, m] of Object.entries(today)) (s.days[d] ??= {})[n] = Math.max(s.days[d][n] || 0, Math.round(m * 10) / 10);
    // The platform only gives a total. What it grew by since the last run, less what lwnchr tracked, was played outside
    // lwnchr: on the day the platform says when that is certain, else some time in that month.
    const total = g.recorded?.minutes, was = s.seen[n];
    if (Number.isFinite(total) && g.recorded.at !== was?.[1]) {
      const grew = was ? Math.round(total - was[0] - tracked) : 0;
      if (grew > 0) {
        const when = Math.min(g.recorded.lastPlayed || now, now), sure = g.recorded.at - was[1] < 2 * DAY && grew <= 1440;
        const key = sure ? dayKey(when) : dayKey(when).slice(0, 7);
        (s.extra[key] ??= {})[n] = (s.extra[key][n] || 0) + grew;
      }
      s.seen[n] = [total, g.recorded.at];
    }
  }
  if (lib.owned) {
    const by = {};
    for (const g of lib.owned) (by[g.service] ??= []).push(g);
    for (const [service, list] of Object.entries(by)) {
      // The first look at a store is where counting starts: nothing in it is new.
      const had = s.owned[service] && new Set(s.owned[service]);
      if (had) for (const g of list) if (!had.has(g.key)) s.fresh.push({ name: g.name, service, at: now });
      // A game that is missing once (a store that failed to load) isn't new when it comes back.
      s.owned[service] = [...new Set([...(had || []), ...list.map(g => g.key)])];
    }
  }
  const old = `${new Date(now).getFullYear() - KEEP_YEARS}-`;
  for (const map of [s.days, s.extra]) for (const k of Object.keys(map)) if (k < old) delete map[k];
  s.at = now;
  return s;
}

const service = p => ({ gog: 'GOG', itch: 'itch.io' })[p] || p[0].toUpperCase() + p.slice(1);

/* ---------- numbers ---------- */
// Playtime between two day keys (to is not included), without the games in skip. Time known only by month counts when
// the whole month up to now is in the range. { min, games: Map(n: min), days: Map(key: min), months: Map(key: min) }.
function range(s, from, to, skip = new Set()) {
  const r = { min: 0, games: new Map(), days: new Map(), months: new Map() };
  const add = (map, k, m) => map.set(k, (map.get(k) || 0) + m);
  for (const map of [s.days, s.extra]) for (const [k, games] of Object.entries(map)) {
    const month = k.length === 7;
    const start = month ? `${k}-01` : k;
    if (start < from || start >= to) continue;
    for (const [n, m] of Object.entries(games)) {
      if (skip.has(+n)) continue;
      r.min += m; add(r.games, +n, m); add(r.months, k.slice(0, 7), m);
      if (!month) add(r.days, k, m);
    }
  }
  return r;
}
const top = (map, n = Infinity) => [...map].filter(([, m]) => m >= 1).sort((a, b) => b[1] - a[1]).slice(0, n);

// The longest run of days played in a set of day keys, and the run that ends today or yesterday.
function streaks(keys, today) {
  let best = 0;
  for (const k of keys) {
    if (keys.has(addDays(k, -1))) continue;
    let n = 1;
    while (keys.has(addDays(k, n))) n++;
    best = Math.max(best, n);
  }
  let now = 0;
  for (let k = keys.has(today) ? today : addDays(today, -1); keys.has(k); k = addDays(k, -1)) now++;
  return { best, now };
}

function build(s, whole, ctx, now) {
  const lang = ctx.lang || 'en', L = STR[lang.split('-')[0]] || STR.en;
  const t = (k, ...a) => L[k].replace(/\{(\d)\}/g, (_, i) => a[i]);
  const nf = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 });
  const dur = m => m < 60 ? t('min', nf.format(m)) : t('h', (m < 6000 ? nf1 : nf).format(m / 60));
  const date = (k, opts) => keyDate(k).toLocaleDateString(lang, opts);
  const days = n => n === 1 ? t('day1') : t('days', nf.format(n));
  const short = k => date(k, { month: 'short', day: 'numeric' }), long = k => date(k, { month: 'long', day: 'numeric' }), month = k => date(k, { month: 'long' });

  // Hidden games are recorded, but only counted when the user asks for it.
  const lib = { ...whole, games: whole.games.filter(g => ctx.config?.hidden || !g.hidden) }, shown = new Set(lib.games.map(g => g.id));
  const skip = new Set(whole.games.filter(g => !shown.has(g.id)).map(g => s.games[g.id].n)), between = (from, to) => range(s, from, to, skip);
  const today = dayKey(now), byN = new Map(Object.entries(s.games).map(([id, g]) => [g.n, { id, ...g }]));
  const inLib = new Map(lib.games.map(g => [g.id, g]));
  const item = (n, m) => { const g = byN.get(n); return { id: g?.id || '', label: g?.name || '?', text: dur(m), value: m, platform: g?.platform || '' }; };
  const genresOf = g => String(g?.genres || '').split(',').map(x => x.trim()).filter(Boolean);
  // A game's time counts for each of its genres.
  const byGenre = games => { const map = new Map(); for (const [n, m] of games) for (const x of genresOf(byN.get(n))) map.set(x, (map.get(x) || 0) + m); return map; };
  const bars = (map, n) => top(map, n).map(([label, m]) => ({ label, value: m, text: dur(m) }));

  // All time: the larger of what lwnchr tracked and what the platform says, for games still in the library or recorded.
  const all = between('0', '9999-99-99'), ever = new Map();
  for (const [n, g] of byN) {
    if (skip.has(n)) continue;
    const m = Math.max((inLib.get(g.id)?.playMs || 0) / 6e4, s.seen[n]?.[0] || 0, all.games.get(n) || 0);
    if (m >= 1) ever.set(n, m);
  }
  const total = [...ever.values()].reduce((a, b) => a + b, 0), launches = lib.games.reduce((a, g) => a + g.launches, 0);
  const last30 = between(addDays(today, -29), addDays(today, 1)), prev30 = between(addDays(today, -59), addDays(today, -29));
  const run = streaks(new Set([...all.days].filter(([, m]) => m >= 1).map(([k]) => k)), today);
  const ach = lib.games.filter(g => g.achievements), done = ach.reduce((a, g) => a + g.achievements.done, 0), possible = ach.reduce((a, g) => a + g.achievements.total, 0);
  const goal = parseFloat(String(ctx.config?.goal || '').replace(',', '.')), week = between(addDays(today, -((new Date(now).getDay() + 6) % 7)), addDays(today, 1));

  /* ----- Overview ----- */
  const diff = last30.min - prev30.min;
  const overview = [
    { type: 'tiles', items: [
      { label: t('total'), value: dur(total) },
      { label: t('last30'), value: dur(last30.min), text: prev30.min >= 1 ? t('vsPrev', `${diff < 0 ? '−' : '+'}${dur(Math.abs(diff))}`) : '' },
      { label: t('played'), value: nf.format(ever.size), text: t('ofAll', nf.format(lib.games.length)) },
      { label: t('launches'), value: nf.format(launches) },
      { label: t('streak'), value: days(run.now), text: t('best', days(run.best)) },
      ...(goal > 0 ? [{ label: t('goal'), value: dur(week.min), text: t('goalOf', nf1.format(goal)) }] : []),
      ...(possible ? [{ label: t('ach'), value: nf.format(done), text: t('ofAll', nf.format(possible)) }] : []),
    ] },
    { type: 'columns', title: t('perDay'), items: Array.from({ length: 30 }, (_, i) => { const k = addDays(today, i - 29), m = last30.days.get(k) || 0; return { label: short(k), value: m, text: dur(m) }; }) },
    { type: 'games', title: t('most30'), items: top(last30.games, 5).map(([n, m]) => item(n, m)) },
  ];

  /* ----- Games ----- */
  const plats = new Map();
  for (const [n, m] of ever) { const p = byN.get(n).platform; plats.set(p, (plats.get(p) || 0) + m); }
  const nearly = ach.filter(g => g.achievements.done && g.achievements.done < g.achievements.total).sort((a, b) => b.achievements.done / b.achievements.total - a.achievements.done / a.achievements.total).slice(0, 5);
  const games = [
    { type: 'tiles', items: [
      { label: t('never'), value: nf.format(lib.games.filter(g => !ever.has(s.games[g.id].n) && !g.launches).length), text: t('ofAll', nf.format(lib.games.length)) },
      ...(ever.size ? [{ label: t('avg'), value: dur(total / ever.size) }] : []),
    ] },
    { type: 'games', title: t('mostEver'), items: top(ever, 10).map(([n, m]) => item(n, m)) },
    { type: 'bars', title: t('genres'), items: bars(byGenre(ever), 10) },
    { type: 'bars', title: t('platforms'), items: bars(new Map([...plats].map(([p, m]) => [service(p), m])), 10) },
    { type: 'games', title: t('nearly'), items: nearly.map(g => ({ id: g.id, label: g.name, platform: g.platform, text: t('ofN', g.achievements.done, g.achievements.total) })) },
  ];

  /* ----- Habits ----- */
  const sessions = lib.games.flatMap(g => g.sessions.filter(x => x.ms >= 6e4).map(x => ({ ...x, g }))), hours = Array(24).fill(0), dow = Array(7).fill(0);
  for (const x of sessions) for (let at = x.t, end = x.t + x.ms; at < end;) { const d = new Date(at), to = Math.min(end, d.setMinutes(60, 0, 0)); hours[new Date(at).getHours()] += (to - at) / 6e4; at = to; }
  for (const [k, m] of all.days) dow[keyDate(k).getDay()] += m;
  const week7 = [1, 2, 3, 4, 5, 6, 0], dayName = (i, w = 'short') => new Date(2024, 0, 7 + i).toLocaleDateString(lang, { weekday: w }); // 7 January 2024 was a Sunday
  const longest = sessions.reduce((a, x) => !a || x.ms > a.ms ? x : a, null), busiest = top(all.days, 1)[0];
  const year = Array.from({ length: 12 }, (_, i) => { const d = new Date(now); d.setDate(1); d.setMonth(d.getMonth() - 11 + i); const k = dayKey(d).slice(0, 7), m = all.months.get(k) || 0; return { label: date(k, { month: 'short', year: '2-digit' }), value: m, text: dur(m) }; });
  const habits = all.min < 1 && !sessions.length ? [] : [
    { type: 'tiles', items: [
      ...(longest ? [{ label: t('longest'), value: dur(longest.ms / 6e4), text: longest.g.name }, { label: t('average'), value: dur(sessions.reduce((a, x) => a + x.ms, 0) / sessions.length / 6e4) }] : []),
      ...(busiest ? [{ label: t('busiest'), value: dur(busiest[1]), text: date(busiest[0], { dateStyle: 'medium' }) }] : []),
      { label: t('activeDays'), value: nf.format(top(last30.days).length) },
    ] },
    { type: 'columns', title: t('months'), items: year },
    { type: 'columns', title: t('weekday'), items: week7.map(i => ({ label: dayName(i), value: dow[i], text: dur(dow[i]) })) },
    ...(sessions.length ? [{ type: 'columns', title: t('hour'), items: hours.map((m, h) => ({ label: `${pad(h)}:00`, value: m, text: dur(m) })) }] : []),
    { type: 'text', text: t('habitsNote') },
  ];

  /* ----- New games ----- */
  const since = date(dayKey(s.since), { dateStyle: 'medium' }), fresh = s.fresh.slice().sort((a, b) => b.at - a.at), jan1 = new Date(new Date(now).getFullYear(), 0, 1).getTime();
  const freshItem = g => ({ label: g.name, platform: g.service, text: date(dayKey(g.at), { dateStyle: 'medium' }) });
  const stores = Object.entries(s.owned).filter(([, l]) => l.length).sort((a, b) => b[1].length - a[1].length);
  const owned = !stores.length ? [] : [
    { type: 'tiles', items: [
      { label: t('ownedTotal'), value: nf.format(stores.reduce((a, [, l]) => a + l.length, 0)) },
      { label: t('new30'), value: nf.format(fresh.filter(g => g.at > now - 30 * DAY).length) },
      { label: t('newYear'), value: nf.format(fresh.filter(g => g.at >= jan1).length) },
    ] },
    fresh.length ? { type: 'games', title: t('newest'), items: fresh.slice(0, 25).map(freshItem) } : { type: 'text', title: t('newest'), text: t('ownedNone', since) },
    { type: 'bars', title: t('byStore'), items: stores.map(([p, l]) => ({ label: service(p), value: l.length, text: nf.format(l.length) })) },
    { type: 'text', text: t('ownedNote', since) },
  ];

  /* ----- Wrapped: 1 December to 30 November, ready on 1 December ----- */
  // Two years are compared only when both were recorded in full.
  const firstMonth = [...all.months.keys()].sort()[0];
  const wrapFor = y => {
    const from = `${y - 1}-12-01`, to = `${y}-12-01`, r = between(from, to), best = top(r.games);
    // Several games can add up to a minute without one of them reaching it.
    if (!best.length) return null;
    const a = keyDate(from).getTime(), b = keyDate(to).getTime(), within = at => at >= a && at < b;
    const before = between(`${y - 2}-12-01`, from), [n1, m1] = best[0], g1 = byN.get(n1);
    const active = top(r.days), run = streaks(new Set(active.map(([k]) => k)), to).best, mon = [...r.months].sort((x, z) => z[1] - x[1])[0];
    const daysOf = n => new Set([s.days, s.extra].flatMap(map => Object.entries(map).filter(([k, g]) => k.length === 10 && k >= from && k < to && g[n] >= 1).map(([k]) => k))).size;
    const wd = Array(7).fill(0); for (const [k, m] of r.days) wd[keyDate(k).getDay()] += m;
    const wdSum = wd.reduce((x, m) => x + m, 0), wdTop = wd.indexOf(Math.max(...wd));
    const genres = bars(byGenre(r.games), 5), news = fresh.filter(g => within(g.at));
    const unlocked = ach.map(g => ({ g, n: g.achievements.unlockedAt.filter(within).length })).filter(x => x.n).sort((x, z) => z.n - x.n), unlocks = unlocked.reduce((x, u) => x + u.n, 0);
    const months = Array.from({ length: 12 }, (_, i) => { const k = dayKey(new Date(y - 1, 11 + i, 1)).slice(0, 7), m = r.months.get(k) || 0; return { label: date(k, { month: 'short' }), value: m, text: dur(m) }; });
    const change = r.min - before.min, biggest = active[0];
    const inDay = biggest && [s.days, s.extra].flatMap(map => Object.entries(map[biggest[0]] || {})).filter(([n]) => !skip.has(+n)).sort((x, z) => z[1] - x[1])[0];
    return { year: y, title: t('wrapped', y), slides: [
      { title: t('wIntro'), value: String(y), text: t('wIntroText', y - 1, y), game: g1?.id },
      { title: t('wTime'), value: dur(r.min), text: [r.min >= 1440 && t('wTimeText', nf1.format(r.min / 1440)), firstMonth <= `${y - 2}-12` && Math.abs(change) >= 60 && t(change > 0 ? 'wMore' : 'wLess', dur(Math.abs(change)))].filter(Boolean).join(' ') },
      ...(best.length > 1 ? [{ title: t('wGames'), value: nf.format(best.length), text: t('wGamesText', [...best].map(([n]) => [n, daysOf(n)]).sort((x, z) => z[1] - x[1]).map(([n]) => byN.get(n)?.name)[0]) }] : []),
      ...(best.length > 1 ? [{ title: t('wTop'), blocks: [{ type: 'games', items: best.slice(0, 5).map(([n, m]) => item(n, m)) }] }] : []),
      { title: t('wTopOne'), value: g1?.name, text: daysOf(n1) ? t('wTopText', dur(m1), nf.format(m1 / r.min * 100), days(daysOf(n1))) : dur(m1), game: g1?.id },
      { title: t('wMonths'), value: month(mon[0]), blocks: [{ type: 'columns', title: t('months'), items: months }] },
      ...(biggest ? [{ title: t('wDay'), value: long(biggest[0]), text: t('wDayText', dur(biggest[1]), byN.get(+inDay[0])?.name), game: byN.get(+inDay[0])?.id }] : []),
      ...(run > 1 ? [{ title: t('wStreak'), value: days(run), text: t('wStreakText') }] : []),
      ...(active.length > 6 ? [{ title: t('wWeek'), value: dayName(wdTop, 'long'), text: t('wWeekText', nf.format(wd[wdTop] / wdSum * 100)) }] : []),
      ...(genres.length ? [{ title: t('wGenre'), value: genres[0].label, blocks: [{ type: 'bars', items: genres }] }] : []),
      ...(unlocks ? [{ title: t('wAch'), value: nf.format(unlocks), text: t('wAchText', unlocked[0].g.name), game: unlocked[0].g.id }] : []),
      ...(news.length ? [{ title: t('wNew'), value: nf.format(news.length), text: t('wNewText'), blocks: [{ type: 'games', items: news.slice(0, 3).map(freshItem) }] }] : []),
      { title: t('wEnd', y), text: t('wEndText'), blocks: [{ type: 'tiles', items: [
        { label: t('total'), value: dur(r.min) }, { label: t('played'), value: nf.format(best.length) }, { label: t('wTopOne'), value: g1?.name },
        ...(run > 1 ? [{ label: t('wStreak'), value: days(run) }] : []), ...(genres.length ? [{ label: t('wGenre'), value: genres[0].label }] : []),
        ...(unlocks ? [{ label: t('ach'), value: nf.format(unlocks) }] : []), ...(news.length ? [{ label: t('owned'), value: nf.format(news.length) }] : []),
      ] }] },
    ] };
  };
  const d = new Date(now), lastYear = d.getFullYear() - (d.getMonth() === 11 ? 0 : 1);
  const wrapped = [];
  if (firstMonth) for (let y = lastYear; y >= +firstMonth.slice(0, 4); y--) { const w = wrapFor(y); if (w) wrapped.push(w); }

  return { pages: [{ id: 'overview', title: t('overview'), blocks: overview }, { id: 'games', title: t('games'), blocks: games },
    { id: 'habits', title: t('habits'), blocks: habits }, { id: 'owned', title: t('owned'), blocks: owned }], wrapped };
}

lwnchr.register({
  async stats(ctx) {
    const lib = await ctx.library(), now = Date.now();
    const save = record(ctx.saved, lib, now);
    return { save, ...build(save, lib, ctx, now) };
  },
});

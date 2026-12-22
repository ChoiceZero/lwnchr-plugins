// Steam library plugin for lwnchr: installed games, owned games and achievements. Reads Steam's own files; never contacts the network.
/* global lwnchr, LW */

async function roots(ctx) {
  const h = ctx.home;
  const list = ctx.platform === 'windows'
    ? [LW.parseRegQuery(await ctx.reg('HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'))[0]?.SteamPath?.replace(/\//g, '\\'), 'C:\\Program Files (x86)\\Steam']
    : ctx.platform === 'macos' ? [`${h}/Library/Application Support/Steam`]
    : [`${h}/.local/share/Steam`, `${h}/.steam/steam`, `${h}/.var/app/com.valvesoftware.Steam/.local/share/Steam`];
  list.push(...ctx.lines(ctx.config.extraRoots));
  // ~/.steam/steam is usually a link to ~/.local/share/Steam: one entry per real folder. Older lwnchr builds have no realpath.
  const out = new Map();
  for (const p of list) if (p && await ctx.fs.exists(p)) { const real = await ctx.fs.realpath(p).catch(() => p); if (!out.has(real)) out.set(real, p); }
  return [...out.values()];
}

// Every steamapps folder: each Steam root and the libraries its libraryfolders.vdf lists.
async function libraries(ctx) {
  const dirs = new Set();
  for (const root of await roots(ctx)) {
    const lf = LW.parseVdf(await ctx.fs.read(ctx.join(root, 'steamapps', 'libraryfolders.vdf'))).libraryfolders || {};
    for (const lib of [root, ...Object.values(lf).map(l => l.path).filter(Boolean)]) dirs.add(ctx.join(lib, 'steamapps'));
  }
  return [...dirs];
}

async function installed(ctx) {
  const games = new Map(), favs = await favorites(ctx);
  for (const dir of await libraries(ctx)) {
    for (const f of await ctx.fs.list(dir)) {
      if (!/^appmanifest_\d+\.acf$/.test(f)) continue;
      const a = LW.parseVdf(await ctx.fs.read(ctx.join(dir, f))).AppState;
      if (a?.appid && a.name && !LW.isSteamTool(a.name))
        games.set(a.appid, { name: a.name, path: `steam://rungameid/${a.appid}`, steamAppId: a.appid, platform: 'steam', favorite: favs.has(a.appid) });
    }
  }
  return [...games.values()];
}

// The account id (SteamID64 minus the base) of the user who signed in last.
async function recentAccount(ctx, root) {
  const users = LW.parseVdf(await ctx.fs.read(ctx.join(root, 'config', 'loginusers.vdf'))).users || {};
  const recent = Object.keys(users).find(id => users[id].MostRecent === '1') || Object.keys(users)[0];
  return recent && /^\d+$/.test(recent) ? String(BigInt(recent) - 76561197960265728n) : null;
}

// App ids in the recent account's Favorites. Steam keeps its collections in a JSON file; older clients tagged apps in sharedconfig.vdf.
async function favorites(ctx) {
  const ids = new Set();
  for (const root of await roots(ctx)) {
    const account = await recentAccount(ctx, root);
    if (!account) continue;
    const user = ctx.join(root, 'userdata', account);
    const list = await ctx.fs.readJSON(ctx.join(user, 'config', 'cloudstorage', 'cloud-storage-namespace-1.json'));
    if (Array.isArray(list)) {
      const e = list.find(x => x?.[0] === 'user-collections.favorite')?.[1];
      try { for (const id of e && !e.is_deleted && JSON.parse(e.value).added || []) ids.add(String(id)); } catch { /* not a collection */ }
      continue;
    }
    const cfg = LW.parseVdf(await ctx.fs.read(ctx.join(user, '7', 'remote', 'sharedconfig.vdf')));
    const steam = cfg.UserRoamingConfigStore?.Software?.Valve?.Steam || {};
    for (const [id, a] of Object.entries(steam.apps || steam.Apps || {})) if (Object.values(a?.tags || {}).includes('favorite')) ids.add(id);
  }
  return ids;
}

// Achievements from Steam's own cache in appcache/stats, written when the game runs on this computer.
async function achievements(ctx) {
  const app = ctx.game.steamAppId;
  if (!app) return null;
  for (const root of await roots(ctx)) {
    const dir = ctx.join(root, 'appcache', 'stats');
    const schema = await ctx.fs.readBytes(ctx.join(dir, `UserGameStatsSchema_${app}.bin`));
    if (!schema) continue;
    const files = (await ctx.fs.list(dir)).filter(f => f.startsWith('UserGameStats_') && f.endsWith(`_${app}.bin`));
    const account = await recentAccount(ctx, root);
    // Only the recent account's stats, or a single file; another account's unlocks must not show.
    const file = files.find(f => f === `UserGameStats_${account}_${app}.bin`) || (files.length === 1 && !account ? files[0] : null);
    const user = file ? await ctx.fs.readBytes(ctx.join(dir, file)) : null;
    const list = LW.steamAchievements(LW.parseBinaryVdf(schema), user && LW.parseBinaryVdf(user), app, LW.steamLang(ctx.lang));
    if (list.length) return { kind: 'achievements', list };
  }
  return null;
}

// Per-app play records of the most recent account: { appid: { Playtime (minutes), LastPlayed (unix seconds) } }.
async function localApps(ctx, root) {
  const account = await recentAccount(ctx, root);
  if (!account) return {};
  const cfg = LW.parseVdf(await ctx.fs.read(ctx.join(root, 'userdata', account, 'config', 'localconfig.vdf')));
  const steam = cfg.UserLocalConfigStore?.Software?.Valve?.Steam || cfg.UserLocalConfigStore?.Software?.valve?.Steam || {};
  return steam.apps || steam.Apps || {};
}

// Without a Web API key Steam has no offline list of owned games, so this combines the apps Steam cached
// library art for with the apps the most recent account has played. lwnchr fills in names and art.
async function ownedIds(ctx) {
  const ids = new Set();
  for (const root of await roots(ctx)) {
    for (const f of await ctx.fs.list(ctx.join(root, 'appcache', 'librarycache'))) if (/^\d+$/.test(f)) ids.add(f);
    for (const [id, a] of Object.entries(await localApps(ctx, root))) if (+a?.LastPlayed > 0 || +a?.Playtime > 0) ids.add(id);
  }
  return [...ids];
}

// The playtime Steam recorded for a game: { minutes, lastPlayed (ms) }.
async function playtime(ctx) {
  const app = ctx.game.steamAppId;
  if (!app) return null;
  for (const root of await roots(ctx)) {
    const a = (await localApps(ctx, root))[app];
    if (+a?.Playtime > 0) return { minutes: +a.Playtime, lastPlayed: +a.LastPlayed * 1000 || undefined };
  }
  return null;
}

lwnchr.register({
  scan: installed,
  achievements,
  playtime,
  async owned(ctx) {
    // Installed means an appmanifest exists; the file names are enough, so no manifest is parsed here.
    const have = new Set();
    for (const dir of await libraries(ctx)) for (const f of await ctx.fs.list(dir)) { const m = /^appmanifest_(\d+)\.acf$/.exec(f); if (m) have.add(m[1]); }
    return (await ownedIds(ctx)).map(id => ({ platform: 'steam', steamAppId: id, installed: have.has(id) }));
  },
});

// Steam library plugin for lwnchr. Reads Steam's own files; never contacts the network.
/* global lwnchr, LW */

async function roots(ctx) {
  const h = ctx.home;
  const list = ctx.platform === 'windows'
    ? [LW.parseRegQuery(await ctx.reg('HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'))[0]?.SteamPath?.replace(/\//g, '\\'), 'C:\\Program Files (x86)\\Steam']
    : ctx.platform === 'macos' ? [`${h}/Library/Application Support/Steam`]
    : [`${h}/.local/share/Steam`, `${h}/.steam/steam`, `${h}/.var/app/com.valvesoftware.Steam/.local/share/Steam`];
  list.push(...ctx.lines(ctx.config.extraRoots));
  const out = [];
  for (const p of list) if (p && await ctx.fs.exists(p)) out.push(p);
  return out;
}

async function installed(ctx) {
  const games = new Map();
  for (const root of await roots(ctx)) {
    const lf = LW.parseVdf(await ctx.fs.read(ctx.join(root, 'steamapps', 'libraryfolders.vdf'))).libraryfolders || {};
    for (const lib of new Set([root, ...Object.values(lf).map(l => l.path).filter(Boolean)])) {
      const dir = ctx.join(lib, 'steamapps');
      for (const f of await ctx.fs.list(dir)) {
        if (!/^appmanifest_\d+\.acf$/.test(f)) continue;
        const a = LW.parseVdf(await ctx.fs.read(ctx.join(dir, f))).AppState;
        if (a?.appid && a.name && !LW.isSteamTool(a.name))
          games.set(a.appid, { name: a.name, path: `steam://rungameid/${a.appid}`, steamAppId: a.appid, platform: 'steam' });
      }
    }
  }
  return [...games.values()];
}

// Without a Web API key Steam has no offline list of owned games, so this combines the apps Steam cached
// library art for with the apps the most recent account has played. lwnchr fills in names and art.
async function ownedIds(ctx) {
  const ids = new Set();
  for (const root of await roots(ctx)) {
    for (const f of await ctx.fs.list(ctx.join(root, 'appcache', 'librarycache'))) if (/^\d+$/.test(f)) ids.add(f);
    const users = LW.parseVdf(await ctx.fs.read(ctx.join(root, 'config', 'loginusers.vdf'))).users || {};
    const recent = Object.keys(users).find(id => users[id].MostRecent === '1') || Object.keys(users)[0];
    if (!recent) continue;
    const account = String(BigInt(recent) - 76561197960265728n);
    const cfg = LW.parseVdf(await ctx.fs.read(ctx.join(root, 'userdata', account, 'config', 'localconfig.vdf')));
    const steam = cfg.UserLocalConfigStore?.Software?.Valve?.Steam || cfg.UserLocalConfigStore?.Software?.valve?.Steam || {};
    for (const [id, a] of Object.entries(steam.apps || steam.Apps || {})) if (a?.LastPlayed || a?.Playtime) ids.add(id);
  }
  return [...ids];
}

lwnchr.register({
  scan: installed,
  async owned(ctx) {
    const have = new Set((await installed(ctx)).map(g => g.steamAppId));
    return (await ownedIds(ctx)).map(id => ({ platform: 'steam', steamAppId: id, installed: have.has(id) }));
  },
});

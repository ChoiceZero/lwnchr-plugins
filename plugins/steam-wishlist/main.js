// Steam wishlist plugin for lwnchr: the app ids on the user's Steam wishlist. lwnchr fills in the rest from the Steam store.
/* global lwnchr, LW */

// The SteamID64 from the settings, which may be inside a profile link, or that of the last account that signed in to Steam here.
async function steamId(ctx) {
  const set = String(ctx.config.steamId || '').trim();
  if (set) {
    const id = set.match(/(?<!\d)\d{17}(?!\d)/)?.[0];
    if (!id) throw new Error(`"${set}" is not a SteamID64: the 17-digit number that Steam shows under Account details`);
    return id;
  }
  const h = ctx.home, roots = ctx.platform === 'windows'
    ? [LW.parseRegQuery(await ctx.reg('HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath'))[0]?.SteamPath?.replace(/\//g, '\\'), 'C:\\Program Files (x86)\\Steam']
    : ctx.platform === 'macos' ? [`${h}/Library/Application Support/Steam`]
    : [`${h}/.local/share/Steam`, `${h}/.steam/steam`, `${h}/.var/app/com.valvesoftware.Steam/.local/share/Steam`];
  for (const root of roots.filter(Boolean)) {
    const users = LW.parseVdf(await ctx.fs.read(ctx.join(root, 'config', 'loginusers.vdf'))).users || {};
    const ids = Object.keys(users).filter(id => /^\d{17}$/.test(id)), id = ids.find(x => users[x].MostRecent === '1') || ids[0];
    if (id) return id;
  }
  return null;
}

lwnchr.register({
  // In the order the user ranked it. Games without a rank have priority 0 and go last, newest first.
  // Steam answers the same for an empty wishlist and a private one: without items.
  async wishlist(ctx) {
    const id = await steamId(ctx);
    if (!id) return [];
    const items = (await ctx.fetchJSON(`https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${id}`))?.response?.items || [];
    return items.sort((a, b) => (a.priority || 1e9) - (b.priority || 1e9) || b.date_added - a.date_added).map(x => ({ steamAppId: String(x.appid) }));
  },
});

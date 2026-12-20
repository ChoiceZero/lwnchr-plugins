// Steam Web API achievements plugin for lwnchr: unlocks for any computer, plus each achievement's global rarity.
/* global lwnchr, LW */

const API = 'https://api.steampowered.com';

// A SteamID64 as is, or a custom profile name through ResolveVanityURL.
async function steamId(ctx, key) {
  const v = String(ctx.config.steamId || '').trim().replace(/^.*\/(id|profiles)\//, '').replace(/\/$/, '');
  if (/^\d{17}$/.test(v)) return v;
  const r = await ctx.fetchJSON(`${API}/ISteamUser/ResolveVanityURL/v1/?key=${key}&vanityurl=${encodeURIComponent(v)}`);
  if (r?.response?.success !== 1) throw new Error(`No Steam profile named "${v}"`);
  return r.response.steamid;
}

lwnchr.register({
  async achievements(ctx) {
    const app = ctx.game.steamAppId, key = encodeURIComponent(String(ctx.config.apiKey || '').trim());
    // Not set up: stay quiet instead of failing for every game.
    if (!app || !key || !String(ctx.config.steamId || '').trim()) return null;
    const id = await steamId(ctx, key), l = LW.steamLang(ctx.lang);
    const [player, schema, global] = await Promise.all([
      ctx.fetchJSON(`${API}/ISteamUserStats/GetPlayerAchievements/v1/?key=${key}&steamid=${id}&appid=${app}&l=${l}`),
      ctx.fetchJSON(`${API}/ISteamUserStats/GetSchemaForGame/v2/?key=${key}&appid=${app}&l=${l}`).catch(() => null),
      ctx.fetchJSON(`${API}/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/?gameid=${app}`).catch(() => null),
    ]);
    const mine = new Map((player?.playerstats?.achievements || []).map(a => [a.apiname, a]));
    const rarity = new Map((global?.achievementpercentages?.achievements || []).map(a => [a.name, Number(a.percent)]));
    const defs = schema?.game?.availableGameStats?.achievements || [...mine.values()].map(a => ({ name: a.apiname, displayName: a.name, description: a.description }));
    if (!defs.length) return null;
    return {
      kind: 'achievements',
      url: `https://steamcommunity.com/profiles/${id}/stats/${app}/achievements`,
      list: defs.map(d => {
        const a = mine.get(d.name), unlocked = a?.achieved === 1;
        return {
          id: d.name, name: d.displayName || a?.name || d.name, description: d.description || a?.description, icon: d.icon, hidden: d.hidden === 1,
          unlocked, unlockedAt: unlocked && a.unlocktime ? a.unlocktime * 1000 : undefined, percent: rarity.get(d.name),
        };
      }),
    };
  },
});

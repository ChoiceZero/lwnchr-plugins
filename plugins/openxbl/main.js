// Xbox network achievements plugin for lwnchr, through the OpenXBL API (xbl.io). Matches games on your Xbox profile by name.
/* global lwnchr, LW */

const API = 'https://xbl.io/api/v2';

lwnchr.register({
  async achievements(ctx) {
    const key = String(ctx.config.apiKey || '').trim();
    if (!key) return null; // not set up: stay quiet instead of failing for every game
    const opts = { headers: { 'X-Authorization': key, Accept: 'application/json' } };
    const titles = (await ctx.fetchJSON(`${API}/achievements`, opts))?.titles || [];
    const want = LW.norm(ctx.game.name);
    const title = titles.find(x => LW.norm(x.name) === want);
    if (!title) return null;
    const list = (await ctx.fetchJSON(`${API}/achievements/title/${encodeURIComponent(title.titleId)}`, opts))?.achievements || [];
    return {
      kind: 'achievements',
      list: list.map(a => {
        const unlocked = a.progressState === 'Achieved', at = Date.parse(a.progression?.timeUnlocked || '');
        return {
          id: String(a.id), name: a.name, description: unlocked ? a.description : a.lockedDescription || a.description,
          icon: (a.mediaAssets || []).find(m => m.type === 'Icon')?.url, hidden: !!a.isSecret,
          unlocked, unlockedAt: unlocked && at > 0 ? at : undefined, percent: a.rarity?.currentPercentage,
        };
      }),
    };
  },
});

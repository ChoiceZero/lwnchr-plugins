// Xbox network achievements plugin for lwnchr, through the OpenXBL API (xbl.io). Matches games on your Xbox profile by name.
/* global lwnchr */

const API = 'https://xbl.io/api/v2';
// LW.norm keeps only a-z and 0-9, so two titles in Japanese would count as the same name.
const fold = s => String(s ?? '').replace(/[™®©]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

lwnchr.register({
  async achievements(ctx) {
    const key = String(ctx.config.apiKey || '').trim();
    if (!key) return null; // not set up: stay quiet instead of failing for every game
    const opts = { headers: { 'X-Authorization': key, Accept: 'application/json' } };
    const titles = (await ctx.fetchJSON(`${API}/achievements`, opts))?.titles || [];
    const want = fold(ctx.game.name);
    const title = titles.find(x => fold(x.name) === want);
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

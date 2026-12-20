// RetroAchievements plugin for lwnchr: finds the game among the ones you have played on RetroAchievements.org, by name.
/* global lwnchr, LW */

const API = 'https://retroachievements.org/API';
// RetroAchievements titles look like "Legend of Zelda, The - A Link to the Past": compare without articles and punctuation.
const key = name => LW.norm(String(name).replace(/~[^~]*~/g, '').replace(/,\s*the\b/i, '').replace(/^the\s+/i, ''));
// Dates come as "2024-01-31 18:04:11" in UTC.
const when = s => s ? Date.parse(String(s).replace(' ', 'T') + 'Z') || undefined : undefined;

lwnchr.register({
  async achievements(ctx) {
    const u = encodeURIComponent(String(ctx.config.username || '').trim()), y = encodeURIComponent(String(ctx.config.apiKey || '').trim());
    if (!u || !y) return null; // not set up: stay quiet instead of failing for every game
    const want = key(ctx.game.name);
    let found = null;
    // The user's played games, 500 at a time.
    for (let o = 0; o < 5000 && !found; o += 500) {
      const page = await ctx.fetchJSON(`${API}/API_GetUserCompletionProgress.php?z=${u}&y=${y}&u=${u}&c=500&o=${o}`);
      const results = page?.Results || [];
      found = results.find(g => key(g.Title) === want);
      if (results.length < 500) break;
    }
    if (!found) return null;
    const g = await ctx.fetchJSON(`${API}/API_GetGameInfoAndUserProgress.php?z=${u}&y=${y}&u=${u}&g=${found.GameID}`);
    const players = Number(g?.NumDistinctPlayers) || 0;
    return {
      kind: 'achievements',
      url: `https://retroachievements.org/game/${found.GameID}`,
      list: Object.values(g?.Achievements || {}).sort((a, b) => (a.DisplayOrder || 0) - (b.DisplayOrder || 0)).map(a => {
        const at = when(ctx.config.hardcore ? a.DateEarnedHardcore : a.DateEarned || a.DateEarnedHardcore);
        return {
          id: String(a.ID), name: a.Title, description: a.Description, icon: a.BadgeName ? `https://media.retroachievements.org/Badge/${a.BadgeName}.png` : undefined,
          unlocked: !!at, unlockedAt: at, percent: players ? (Number(a.NumAwarded) || 0) / players * 100 : undefined,
        };
      }),
    };
  },
});

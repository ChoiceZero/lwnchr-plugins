// Xbox plugin for lwnchr (Windows only).
// Finds GDK games (MicrosoftGame.config) and older UWP games with Xbox services (xboxservices.config).
// shortcut: a UWP game without Xbox services has nothing that marks it as a game, so it isn't found; add it by hand.
/* global lwnchr */

lwnchr.register({
  async scan(ctx) {
    let list;
    try { list = JSON.parse(await ctx.windows.query('xbox') || '[]'); } catch { return []; }
    return [].concat(list).filter(g => g?.pfn && g.app)
      .map(g => ({ name: g.name, path: `shell:AppsFolder\\${g.pfn}!${g.app}`, platform: 'xbox' }));
  },
});

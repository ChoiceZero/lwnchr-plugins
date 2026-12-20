// Xbox plugin for lwnchr (Windows only).
// shortcut: only finds PC Game Pass / Microsoft Store games that ship a MicrosoftGame.config (GDK titles).
/* global lwnchr */

lwnchr.register({
  async scan(ctx) {
    let list;
    try { list = JSON.parse(await ctx.windows.query('xbox') || '[]'); } catch { return []; }
    return [].concat(list).filter(g => g?.pfn && g.app)
      .map(g => ({ name: g.name, path: `shell:AppsFolder\\${g.pfn}!${g.app}`, platform: 'xbox' }));
  },
});

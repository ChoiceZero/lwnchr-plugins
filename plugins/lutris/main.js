// Lutris plugin for lwnchr: games installed in Lutris (Linux), with their titles and playtime. Reads Lutris's files; never contacts the network.
/* global lwnchr, LW */

// Lutris's database, native or Flatpak, plus any folder from the settings.
const dataDirs = ctx => [`${ctx.home}/.local/share/lutris`, `${ctx.home}/.var/app/net.lutris.Lutris/data/lutris`, ...ctx.lines(ctx.config.extraDirs)];

// Installed games from pga.db: [{ id, name, slug, playtime (hours), lastplayed (unix seconds) }].
async function dbGames(ctx) {
  const out = new Map();
  for (const dir of dataDirs(ctx)) {
    const rows = LW.sqliteRows(await ctx.fs.readBytes(ctx.join(dir, 'pga.db')), 'games') || [];
    for (const g of rows) if (g.installed && g.name && g.slug && !out.has(g.slug)) out.set(g.slug, g);
  }
  return [...out.values()];
}

// Without a database, the game files (<slug>-<unix time>.yml) still list the games, named from their slug.
async function ymlGames(ctx) {
  const dirs = [`${ctx.home}/.local/share/lutris/games`, `${ctx.home}/.config/lutris/games`,
    `${ctx.home}/.var/app/net.lutris.Lutris/data/lutris/games`, `${ctx.home}/.var/app/net.lutris.Lutris/config/lutris/games`];
  const out = new Map();
  for (const dir of dirs) {
    for (const f of await ctx.fs.list(dir)) {
      const slug = /^(.+?)(-\d{9,})?\.ya?ml$/.exec(f)?.[1];
      if (slug) out.set(slug, { slug, name: slug.split('-').map(w => w && w[0].toUpperCase() + w.slice(1)).join(' ') });
    }
  }
  return [...out.values()];
}

lwnchr.register({
  async scan(ctx) {
    const db = await dbGames(ctx);
    return (db.length ? db : await ymlGames(ctx)).map(g => ({
      name: g.name, path: g.id ? `lutris:rungameid/${g.id}` : `lutris:rungame/${g.slug}`, platform: 'lutris',
    }));
  },
  async playtime(ctx) {
    const m = /^lutris:rungame(id)?\/([^/?#]+)/.exec(ctx.game.path || '');
    if (!m) return null;
    const g = (await dbGames(ctx)).find(x => (m[1] ? String(x.id) : x.slug) === decodeURIComponent(m[2]));
    return g?.playtime > 0 ? { minutes: Math.round(g.playtime * 60), lastPlayed: g.lastplayed * 1000 || undefined } : null;
  },
});

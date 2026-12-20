// Lutris plugin for lwnchr: games set up in Lutris (Linux). Reads Lutris's game files; never contacts the network.
/* global lwnchr */

// Lutris moved its game files from ~/.config to ~/.local/share in 0.5.13; the Flatpak keeps both under ~/.var.
const dirs = ctx => [
  `${ctx.home}/.local/share/lutris/games`, `${ctx.home}/.config/lutris/games`,
  `${ctx.home}/.var/app/net.lutris.Lutris/data/lutris/games`, `${ctx.home}/.var/app/net.lutris.Lutris/config/lutris/games`,
  ...ctx.lines(ctx.config.extraDirs),
];

// shortcut: names come from the file's slug ("the-witcher-3" → "The Witcher 3"); Lutris keeps real titles in an SQLite database lwnchr can't read.
const title = slug => slug.split('-').map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(' ');

lwnchr.register({
  async scan(ctx) {
    const games = new Map();
    for (const dir of dirs(ctx)) {
      for (const f of await ctx.fs.list(dir)) {
        // Files are named <slug>-<unix time>.yml.
        const slug = /^(.+?)(-\d{9,})?\.ya?ml$/.exec(f)?.[1];
        if (slug && !games.has(slug)) games.set(slug, { name: title(slug), path: `lutris:rungame/${slug}`, platform: 'lutris' });
      }
    }
    return [...games.values()];
  },
});

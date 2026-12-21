// itch.io plugin for lwnchr: games installed with the itch app, with playtime. Reads the app's own files; never contacts the network.
/* global lwnchr, LW */

const appDir = ctx => ctx.platform === 'windows' ? ctx.join(ctx.appdata, 'itch')
  : ctx.platform === 'macos' ? `${ctx.home}/Library/Application Support/itch` : `${ctx.home}/.config/itch`;

// Launch flavors butler (the itch app's helper) gives each candidate program, by system.
const FLAVORS = { windows: ['windows', 'windows-script'], linux: ['linux', 'script'], macos: ['app-macos', 'macos', 'script'] };

// Installed games from butler.db: [{ caveId, title, folder, program?, seconds, lastRun }]. butler already picked the
// programs it would launch (the cave's "verdict"); the first one for this system wins.
async function caves(ctx) {
  const bytes = await ctx.fs.readBytes(ctx.join(appDir(ctx), 'db', 'butler.db'));
  const rows = t => LW.sqliteRows(bytes, t) || [];
  const games = new Map(rows('games').map(g => [g.id, g])), places = new Map(rows('install_locations').map(l => [l.id, l.path]));
  return rows('caves').map(c => {
    let verdict = {};
    try { verdict = JSON.parse(c.verdict || '{}') || {}; } catch { /* no verdict yet */ }
    const folder = c.custom_install_folder || verdict.basePath || (places.get(c.install_location_id) && ctx.join(places.get(c.install_location_id), c.install_folder_name || ''));
    const list = verdict.candidates || [], ok = FLAVORS[ctx.platform] || [];
    const pick = list.find(x => ok.includes(x.flavor)) || list[0];
    const touched = typeof c.last_touched_at === 'string' ? Date.parse(c.last_touched_at) : NaN;
    return { caveId: c.id, title: games.get(c.game_id)?.title, folder, program: pick?.path, seconds: +c.seconds_run || 0, lastRun: touched || undefined };
  }).filter(c => c.title && c.folder);
}

// Install folders butler.db doesn't list yet (it keeps recent changes in a -wal file): .itch/receipt.json.gz names the game.
async function receipt(ctx, dir) {
  const bytes = await ctx.fs.readBytes(ctx.join(dir, '.itch', 'receipt.json.gz'));
  if (!bytes?.length) return null;
  const text = await new Response(new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  try { return JSON.parse(text); } catch { return null; }
}
// shortcut: without butler's verdict, the program is picked by name and depth.
// Helper programs by file name only, so CrashCourse.exe or a "redist" parent folder doesn't hide the game.
const SKIP = /^(unins\d*|uninstall(er)?|.*crash.?(handler|reporter|pad)|vc_?redist.*|setup|.*helper)(32|64|\d{3})?(\.[a-z0-9]+)?$/i;
// Extensionless files that are documents, not Linux programs.
const DOCS = /^(license|licence|readme|changelog|changes|copying|authors|credits|notice|version|install)$/i;
function guess(files, platform) {
  const ok = platform === 'windows' ? f => /\.exe$/i.test(f) : platform === 'macos' ? f => /\.app(\/|$)/i.test(f)
    : f => /\.(x86_64|x86|sh|AppImage)$/i.test(f) || (!/[./]/.test(f.split('/').pop()) && !DOCS.test(f.split('/').pop()));
  const f = (files || []).filter(x => ok(x) && !SKIP.test(x.split(/[\\/]/).pop())).sort((a, b) => a.split('/').length - b.split('/').length)[0];
  return platform === 'macos' && f ? f.replace(/(\.app)\/.*$/i, '$1') : f;
}

const launchPath = (ctx, folder, program) => program ? ctx.join(folder, ...program.split('/')) : folder;

lwnchr.register({
  async scan(ctx) {
    const known = await caves(ctx), out = known.map(c => ({ name: c.title, path: launchPath(ctx, c.folder, c.program), platform: 'itch' }));
    const seen = new Set(known.map(c => c.folder));
    for (const root of [ctx.join(appDir(ctx), 'apps'), ...ctx.lines(ctx.config.extraDirs)]) {
      for (const name of await ctx.fs.list(root)) {
        const dir = ctx.join(root, name);
        if (seen.has(dir)) continue;
        const r = await receipt(ctx, dir).catch(() => null);
        if (r?.game?.title) out.push({ name: r.game.title, path: launchPath(ctx, dir, guess(r.files, ctx.platform)), platform: 'itch' });
      }
    }
    return out;
  },
  // The time the itch app recorded for the game the shortcut starts.
  async playtime(ctx) {
    const path = ctx.game.path || '';
    const c = (await caves(ctx)).find(x => path === launchPath(ctx, x.folder, x.program) || (path.startsWith(x.folder) && /^[\\/]/.test(path.slice(x.folder.length))));
    return c?.seconds > 0 ? { minutes: Math.round(c.seconds / 60), lastPlayed: c.lastRun } : null;
  },
});

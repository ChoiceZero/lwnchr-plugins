// itch.io plugin for lwnchr: games installed with the itch app. Reads the app's install receipts; never contacts the network.
/* global lwnchr */

const appsDirs = ctx => [
  ctx.platform === 'windows' ? ctx.join(ctx.appdata, 'itch', 'apps')
    : ctx.platform === 'macos' ? `${ctx.home}/Library/Application Support/itch/apps` : `${ctx.home}/.config/itch/apps`,
  ...ctx.lines(ctx.config.extraDirs),
];

// Each install folder has .itch/receipt.json.gz: { game: { title, url }, files: [relative paths] }.
async function receipt(ctx, dir) {
  const bytes = await ctx.fs.readBytes(ctx.join(dir, '.itch', 'receipt.json.gz'));
  if (!bytes?.length) return null;
  const text = await new Response(new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  try { return JSON.parse(text); } catch { return null; }
}

// shortcut: picks the program by name and depth; the itch app decides with its own manifest (.itch.toml), which few games ship.
const SKIP = /unins|crash|redist|setup|vcredist|dxsetup|unitycrash|helper/i;
function program(files, platform) {
  const ok = platform === 'windows' ? f => /\.exe$/i.test(f)
    : platform === 'macos' ? f => /\.app\/?$/i.test(f) || /\.app\//i.test(f)
    : f => /\.(x86_64|x86|sh|AppImage)$/i.test(f) || !/[./]/.test(f.split('/').pop());
  const depth = f => f.split('/').length;
  const hits = (files || []).filter(f => ok(f) && !SKIP.test(f)).sort((a, b) => depth(a) - depth(b));
  const f = hits[0];
  return platform === 'macos' && f ? f.replace(/(\.app)\/.*$/i, '$1') : f;
}

lwnchr.register({
  async scan(ctx) {
    const out = [];
    for (const root of appsDirs(ctx)) {
      for (const name of await ctx.fs.list(root)) {
        const dir = ctx.join(root, name), r = await receipt(ctx, dir).catch(() => null);
        if (!r?.game?.title) continue;
        const exe = program(r.files, ctx.platform);
        // Without a known program the folder opens instead, so the game is still reachable.
        out.push({ name: r.game.title, path: exe ? ctx.join(dir, ...exe.split('/')) : dir, platform: 'itch' });
      }
    }
    return out;
  },
});

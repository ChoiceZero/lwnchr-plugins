// Battle.net plugin for lwnchr: Blizzard games installed with Battle.net (Windows), from their uninstall entries in the registry.
/* global lwnchr, LW */

const UNINSTALL = 'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall';
const exeOf = v => /^"?(.+?\.exe)"?(,\s*-?\d+)?$/i.exec(String(v || '').trim())?.[1];

lwnchr.register({
  async scan(ctx) {
    const out = [];
    for (const k of LW.parseRegQuery(await ctx.reg(UNINSTALL, '/s'))) {
      if (!/^Blizzard Entertainment$/i.test(k.Publisher || '') || !k.DisplayName || /^Battle\.net/i.test(k.DisplayName)) continue;
      // shortcut: starts the game's own launcher exe (from DisplayIcon), which hands over to Battle.net; battlenet:// product codes are not in the registry.
      // DisplayIcon can be the uninstaller's icon; that is not something to start.
      const exe = exeOf(k.DisplayIcon), uninstaller = /(^|[\\/])unins[^\\/]*\.exe$/i.test(exe || '');
      if (uninstaller) continue;
      // Without an exe there is nothing to start (a folder would only open the file manager).
      if (exe) out.push({ name: k.DisplayName, path: exe, platform: 'battlenet' });
    }
    return out;
  },
});

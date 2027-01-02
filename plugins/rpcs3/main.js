// RPCS3 trophies plugin for lwnchr: reads the emulator's trophy folders and matches the trophy set's title to the game's name.
/* global lwnchr, LW */

// PS3 language numbers used in TROP_xx.SFM file names.
const PS3_LANGS = { ja: '00', en: '01', fr: '02', es: '03', de: '04', it: '05', nl: '06', pt: '07', ru: '08', ko: '09', 'zh-TW': '10', 'zh-CN': '11', fi: '12', sv: '13', da: '14', no: '15', pl: '16', 'pt-BR': '17', tr: '19' };

// LW.norm keeps only a-z and 0-9, so two titles in Japanese would count as the same name.
const fold = s => String(s ?? '').replace(/[™®©]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

function roots(ctx) {
  const h = ctx.home;
  const list = ctx.lines(ctx.config.rpcs3Path);
  if (ctx.platform === 'linux') list.push(`${h}/.config/rpcs3`, `${h}/.var/app/net.rpcs3.RPCS3/config/rpcs3`);
  if (ctx.platform === 'macos') list.push(`${h}/Library/Application Support/rpcs3`);
  if (ctx.platform === 'windows') list.push(ctx.join(ctx.appdata, 'rpcs3'), 'C:\\rpcs3', ctx.join(ctx.home, 'rpcs3'));
  return list;
}

lwnchr.register({
  async achievements(ctx) {
    if (ctx.game.platform !== 'emulator') return null;
    const want = fold(ctx.game.name);
    for (const root of roots(ctx)) {
      const dir = ctx.join(root, 'dev_hdd0', 'home', '00000001', 'trophy');
      for (const set of await ctx.fs.list(dir)) {
        const base = ctx.join(dir, set);
        const conf = LW.parseTrophyXml(await ctx.fs.read(ctx.join(base, 'TROPCONF.SFM')) || '');
        if (!conf.title || fold(conf.title) !== want) continue;
        // Names in the user's language when the set has them, else the set's default language.
        const code = PS3_LANGS[ctx.lang] || PS3_LANGS[ctx.lang.split('-')[0]];
        const text = (code && await ctx.fs.read(ctx.join(base, `TROP_${code}.SFM`))) || await ctx.fs.read(ctx.join(base, 'TROP.SFM'));
        const names = new Map((text ? LW.parseTrophyXml(text).trophies : conf.trophies).map(x => [x.id, x]));
        const bytes = await ctx.fs.readBytes(ctx.join(base, 'TROPUSR.DAT'));
        // Without the state file there is no telling what is unlocked, so nothing is reported as locked either.
        const state = bytes && LW.parseTropusr(bytes);
        if (!state) throw new Error(`Could not read ${ctx.join(base, 'TROPUSR.DAT')}`);
        return {
          kind: 'trophies',
          list: conf.trophies.map(x => ({
            id: String(x.id), name: names.get(x.id)?.name || x.name, description: names.get(x.id)?.description || x.description,
            hidden: x.hidden, grade: x.grade, icon: ctx.join(base, `TROP${String(x.id).padStart(3, '0')}.PNG`),
            unlocked: !!state[x.id]?.unlocked, unlockedAt: state[x.id]?.at,
          })),
        };
      }
    }
    return null;
  },
});

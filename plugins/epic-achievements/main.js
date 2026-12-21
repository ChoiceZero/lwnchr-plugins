// Epic Games achievements plugin for lwnchr: achievements and how rare they are, from the Epic Games Store's public
// achievement data. Your unlocks show when your Epic profile shares achievements publicly.
/* global lwnchr */

const GQL = 'https://store.epicgames.com/graphql';
const heroicRoots = ctx => [
  ...(ctx.platform === 'linux'
    ? [`${ctx.home}/.config/heroic`, `${ctx.home}/.var/app/com.heroicgameslauncher.hgl/config/heroic`]
    : [ctx.join(ctx.appdata, 'heroic')]),
  ...ctx.lines(ctx.config.heroicPath),
];

// The game's sandbox (catalog namespace): in an Epic Games Launcher link, or in Heroic's library for a Heroic link.
async function sandbox(ctx) {
  const path = ctx.game.path || '';
  const egl = /^com\.epicgames\.launcher:\/\/apps\/([^?/]+)/i.exec(path)?.[1];
  if (egl) return decodeURIComponent(egl).split(':')[0];
  const app = /^heroic:\/\/launch\/legendary\/([^/?#]+)/.exec(path)?.[1];
  if (!app) return null;
  for (const root of heroicRoots(ctx)) {
    const g = (await ctx.fs.readJSON(ctx.join(root, 'store_cache', 'legendary_library.json')))?.library?.find(x => x.app_name === decodeURIComponent(app));
    if (g?.namespace) return g.namespace;
  }
  return null;
}

// Your Epic account id: from the settings, else the one Heroic signed in with (only the id is read, never the tokens).
async function account(ctx) {
  const id = String(ctx.config.accountId || '').trim();
  if (/^[0-9a-f]{32}$/i.test(id)) return id;
  for (const root of heroicRoots(ctx)) {
    const u = await ctx.fs.readJSON(ctx.join(root, 'legendaryConfig', 'legendary', 'user.json'));
    if (/^[0-9a-f]{32}$/i.test(u?.account_id || '')) return u.account_id;
  }
  return null;
}

const query = (ctx, q, variables) => ctx.fetchJSON(GQL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, variables }) });

lwnchr.register({
  async achievements(ctx) {
    if (ctx.game.platform !== 'epic') return null;
    const s = await sandbox(ctx);
    if (!s) return null;
    const locale = /-/.test(ctx.lang) ? ctx.lang : ctx.lang === 'en' ? 'en-US' : ctx.lang;
    const defs = (await query(ctx, `query A($s: String!, $l: String!) { Achievement { productAchievementsRecordBySandbox(sandboxId: $s, locale: $l) {
      achievements { achievement { name hidden unlockedDisplayName lockedDisplayName unlockedDescription lockedDescription unlockedIconLink lockedIconLink rarity { percent } } } } } }`,
    { s, l: locale }))?.data?.Achievement?.productAchievementsRecordBySandbox?.achievements;
    if (!defs?.length) return null;
    const id = await account(ctx), mine = new Map();
    // Without an account there is no telling what is unlocked; a list of locked achievements would replace real progress.
    if (!id) throw new Error('No Epic account id: sign in with Heroic, or enter your account id in Configure');
    const r = await query(ctx, `query P($a: String!, $s: String!) { PlayerAchievement { playerAchievementGameRecordsBySandbox(epicAccountId: $a, sandboxId: $s) {
      records { playerAchievements { playerAchievement { achievementName unlocked unlockDate } } } } } }`, { a: id, s });
    // A failed player query must not turn every achievement into a locked one: the sync fails and keeps what it had.
    // A private profile can answer with null records, which says nothing about what is unlocked.
    const records = r?.data?.PlayerAchievement?.playerAchievementGameRecordsBySandbox?.records;
    if (!Array.isArray(records)) throw new Error('Epic did not return your achievements');
    for (const rec of records)
      for (const x of rec.playerAchievements || []) if (x.playerAchievement?.achievementName) mine.set(x.playerAchievement.achievementName, x.playerAchievement);
    return {
      kind: 'achievements',
      list: defs.map(({ achievement: a }) => {
        const me = mine.get(a.name);
        // A hidden achievement keeps its locked text until it is unlocked.
        const open = me?.unlocked || !a.hidden;
        return {
          id: a.name, name: (open && a.unlockedDisplayName) || a.lockedDisplayName || a.name, description: (open && a.unlockedDescription) || a.lockedDescription, hidden: !!a.hidden,
          icon: me?.unlocked ? a.unlockedIconLink : a.lockedIconLink || (a.hidden ? undefined : a.unlockedIconLink), unlocked: !!me?.unlocked,
          unlockedAt: Date.parse(me?.unlockDate) || undefined, percent: Number.isFinite(a.rarity?.percent) ? a.rarity.percent : undefined,
        };
      }),
    };
  },
});

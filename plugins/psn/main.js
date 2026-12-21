// PlayStation Network trophies plugin for lwnchr: your trophies for any game on your PSN account, matched by name.
// Signs in with the NPSSO token from your browser, the way PlayStation's own mobile app does.
/* global lwnchr */

const AUTH = 'https://ca.account.sony.com/api/authz/v3/oauth';
const API = 'https://m.np.playstation.com/api/trophy/v1';
// The PlayStation App's public client, as used by open-source PSN tools.
const CLIENT = '09515159-7237-4370-9b40-3806e67c0891';
const BASIC = 'MDk1MTUxNTktNzIzNy00MzcwLTliNDAtMzgwNmU2N2MwODkxOnVjUGprYTV0bnRCMktxc1A=';
const REDIRECT = 'com.scee.psxandroid.scecompcall://redirect';
// Letters and digits of any script, so Japanese or Korean names still compare.
const fold = s => String(s).replace(/[™®©]/g, '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// An access token, kept for this session: NPSSO cookie, then an authorization code from the redirect, then the token.
async function token(ctx, npsso) {
  // Cached per account, so a new NPSSO token never gets the old account's token or titles.
  const cached = await ctx.cache.get(`token:${npsso}`);
  if (cached) return cached;
  const q = new URLSearchParams({ access_type: 'offline', client_id: CLIENT, redirect_uri: REDIRECT, response_type: 'code', scope: 'psn:mobile.v2.core psn:clientapp' });
  const r = await ctx.fetch(`${AUTH}/authorize?${q}`, { headers: { Cookie: `npsso=${npsso}` }, redirect: 'manual' });
  const code = /[?&]code=([^&#]+)/.exec(r.headers.location || '')?.[1];
  if (!code) throw new Error('PlayStation refused the NPSSO token. Get a new one and paste it in Configure.');
  const t = await ctx.fetchJSON(`${AUTH}/token`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: `Basic ${BASIC}` },
    body: new URLSearchParams({ code: decodeURIComponent(code), redirect_uri: REDIRECT, grant_type: 'authorization_code', token_format: 'jwt' }).toString(),
  });
  if (!t?.access_token) throw new Error('PlayStation gave no access token');
  await ctx.cache.set(`token:${npsso}`, t.access_token, Math.max(60, (+t.expires_in || 3600) - 120));
  return t.access_token;
}

lwnchr.register({
  async achievements(ctx) {
    const npsso = String(ctx.config.npsso || '').trim();
    // Not set up: stay quiet instead of failing for every game.
    if (!npsso) return null;
    const auth = { Authorization: `Bearer ${await token(ctx, npsso)}`, 'Accept-Language': ctx.lang || 'en' };
    let titles = await ctx.cache.get(`titles:${npsso}`);
    if (!titles) {
      // 800 titles a page; nextOffset says there are more.
      titles = [];
      for (let offset = 0; offset != null;) {
        const r = await ctx.fetchJSON(`${API}/users/me/trophyTitles?limit=800&offset=${offset}`, { headers: auth });
        titles.push(...(r.trophyTitles || []).map(t => ({ id: t.npCommunicationId, name: t.trophyTitleName, svc: t.npServiceName || 'trophy', at: Date.parse(t.lastUpdatedDateTime) || 0 })));
        offset = Number.isFinite(r.nextOffset) && r.nextOffset > offset ? r.nextOffset : null;
      }
      // A very long list may not fit the cache; matching goes on without it.
      await ctx.cache.set(`titles:${npsso}`, titles, 900).catch(() => {});
    }
    // The same game on two consoles: the one played most recently is most likely the one being launched.
    const name = fold(ctx.game.name);
    const title = name && titles.filter(t => fold(t.name) === name).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    if (!title) return null;
    const part = `npCommunicationIds/${encodeURIComponent(title.id)}/trophyGroups/all/trophies?npServiceName=${encodeURIComponent(title.svc)}`;
    const [defs, mine] = await Promise.all([
      ctx.fetchJSON(`${API}/${part}`, { headers: auth }),
      ctx.fetchJSON(`${API}/users/me/${part}`, { headers: auth }),
    ]);
    const earned = new Map((mine.trophies || []).map(t => [t.trophyId, t]));
    return {
      kind: 'trophies',
      list: (defs.trophies || []).map(d => {
        const e = earned.get(d.trophyId);
        return {
          id: String(d.trophyId), name: d.trophyName, description: d.trophyDetail, icon: d.trophyIconUrl, hidden: !!d.trophyHidden, grade: d.trophyType,
          unlocked: !!e?.earned, unlockedAt: Date.parse(e?.earnedDateTime) || undefined, percent: e?.trophyEarnedRate ? parseFloat(e.trophyEarnedRate) : undefined,
        };
      }),
    };
  },
});

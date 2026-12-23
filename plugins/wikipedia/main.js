// Wikipedia metadata plugin for lwnchr: a description and an image for any game or app.
/* global lwnchr */

const W = 'https://en.wikipedia.org/w/api.php?format=json&';

const fold = s => String(s).replace(/[™®©]/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// The search always finds something, so only an article with the game's exact name counts.
const named = (hit, name) => fold(hit.title.replace(/\s*\([^)]*\)$/, '')) === fold(name);
// Higher is a likelier article for the game: a "(video game)" title, a snippet about games or software.
const rank = hit => /\((\d{4} )?(video game|game|software|application)\)$/i.test(hit.title) * 2 + /video game|software|game/i.test(hit.snippet || '');

lwnchr.register({
  // shortcut: a plain-name search can still hit a non-game article; a provider with game ids (IGDB, SteamGridDB) is the upgrade.
  async details(ctx) {
    const s = await ctx.fetchJSON(`${W}action=query&list=search&srlimit=5&srsearch=${encodeURIComponent(ctx.game.name)}`);
    const hits = (s.query?.search || []).filter(h => named(h, ctx.game.name)).map((h, i) => ({ ...h, r: rank(h) * 10 - i })).sort((a, b) => b.r - a.r);
    // The best three, skipping disambiguation pages.
    let title, sum;
    for (const h of hits.slice(0, 3)) {
      const x = await ctx.fetchJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(h.title.replace(/ /g, '_'))}`);
      if (x?.type !== 'disambiguation') { title = h.title; sum = x; break; }
    }
    if (!title) return null;
    const slug = encodeURIComponent(title.replace(/ /g, '_'));
    // The summary API leaves out non-free images, such as covers, which Wikipedia may show and lwnchr may not.
    const img = sum.originalimage?.source || '';
    return { description: sum.extract || '', image: img, hero: img, meta: { source: 'Wikipedia', url: `https://en.wikipedia.org/wiki/${slug}` } };
  },
});

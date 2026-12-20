// Wikipedia metadata plugin for lwnchr: a description and an image for any game or app.
/* global lwnchr, LW */

const W = 'https://en.wikipedia.org/w/api.php?format=json&';

lwnchr.register({
  // shortcut: a plain-name search can hit a non-game article; a provider with game ids (IGDB, SteamGridDB) is the upgrade.
  async details(ctx) {
    const s = await ctx.fetchJSON(`${W}action=query&list=search&srlimit=1&srsearch=${encodeURIComponent(ctx.game.name)}`);
    const title = s.query?.search?.[0]?.title;
    if (!title) return null;
    const slug = encodeURIComponent(title.replace(/ /g, '_'));
    const [sum, parsed] = await Promise.all([
      ctx.fetchJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`),
      ctx.fetchJSON(`${W}action=parse&prop=wikitext&section=0&redirects=1&page=${encodeURIComponent(title)}`),
    ]);
    // The summary API skips non-free cover art, so prefer the infobox image (usually the logo or cover).
    let img = sum.originalimage?.source || '';
    const file = LW.infoboxImage(parsed.parse?.wikitext?.['*']);
    if (file) {
      const ii = await ctx.fetchJSON(`${W}action=query&prop=imageinfo&iiprop=url&iiurlwidth=920&titles=${encodeURIComponent('File:' + file)}`);
      img = Object.values(ii.query?.pages || {})[0]?.imageinfo?.[0]?.thumburl || img;
    }
    return { description: sum.extract || '', image: img, hero: img, meta: { source: 'Wikipedia', url: `https://en.wikipedia.org/wiki/${slug}` } };
  },
});

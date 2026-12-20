// IGDB metadata plugin for lwnchr: descriptions, artwork, developers and genres from IGDB. Needs a Twitch developer app's id and secret.
/* global lwnchr */

const IMG = 'https://images.igdb.com/igdb/image/upload';
const fold = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const FIELDS = 'name,summary,url,first_release_date,aggregated_rating,genres.name,artworks.image_id,screenshots.image_id,'
  + 'involved_companies.company.name,involved_companies.developer,involved_companies.publisher';

lwnchr.register({
  async details(ctx) {
    const id = String(ctx.config.clientId || '').trim(), secret = String(ctx.config.clientSecret || '').trim();
    if (!id || !secret) return null;
    // One app token per session and client id: Twitch tokens last weeks, the session cache at most a day.
    let token = await ctx.cache.get(`token:${id}`);
    if (!token) {
      const auth = await ctx.fetchJSON(`https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(secret)}&grant_type=client_credentials`, { method: 'POST' });
      if (!auth?.access_token) throw new Error('Twitch refused the client id or secret');
      token = auth.access_token;
      await ctx.cache.set(`token:${id}`, token, Math.max(60, (+auth.expires_in || 3600) - 300));
    }
    const name = ctx.game.name.replace(/["\\]/g, ' ');
    const hits = await ctx.fetchJSON('https://api.igdb.com/v4/games', {
      method: 'POST', body: `search "${name}"; fields ${FIELDS}; limit 5;`,
      headers: { 'Client-ID': id, Authorization: `Bearer ${token}`, 'Content-Type': 'text/plain' },
    });
    const g = (hits || []).find(h => fold(h.name) === fold(ctx.game.name)) || hits?.[0];
    if (!g) return null;
    const pic = (list, size) => list?.[0]?.image_id ? `${IMG}/${size}/${list[0].image_id}.jpg` : undefined;
    const companies = role => (g.involved_companies || []).filter(c => c[role]).map(c => c.company?.name).filter(Boolean).join(', ') || undefined;
    return {
      name: g.name, description: g.summary || '',
      image: pic(g.screenshots, 't_screenshot_big') || pic(g.artworks, 't_screenshot_big'),
      hero: pic(g.artworks, 't_1080p') || pic(g.screenshots, 't_1080p'),
      meta: {
        source: 'IGDB', url: g.url, developer: companies('developer'), publisher: companies('publisher'),
        release: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString().slice(0, 10) : undefined,
        genres: g.genres?.map(x => x.name).join(', ') || undefined,
        metacritic: g.aggregated_rating ? Math.round(g.aggregated_rating) : undefined,
      },
    };
  },
});

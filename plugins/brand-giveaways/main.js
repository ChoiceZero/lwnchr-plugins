// Gear and other giveaways plugin for lwnchr: the official giveaway pages of hardware brands, and free in-game loot.
// The terms of ASUS, Razer, Alienware Arena, Corsair and others forbid programs from reading their sites, and MSI, Acer and
// Lenovo's community refuse them. So nothing is requested from a brand: PAGES only links to them, and the note says that
// their draws aren't listed.
/* global lwnchr */

const TEXT = {
  en: {
    per: 'Each draw has its own countries, age and rules.', legion: 'Legion Gaming Community draws, each for one region.', alien: 'Depends on the draw: from 13 or 16 years, in some countries only.', adult: '18 or older. Each draw has its own countries.',
    corsair: '18 or older, with a list of excluded countries.', steelseries: 'Needs the SteelSeries GG app and an account.', msi: 'Members of the MSI Reward Program. Age and country limits: see its page.',
    acer: 'Predator and Acer draws and offers, announced in the Acer community.', account: 'Needs an account: {0}.', check: 'Country and age limits: see its page.', note: 'Prize draws of the brands aren\'t listed here: their sites don\'t let programs read them, so the dates could be missing or out of date. Open a brand\'s official page to see its current draws.',
  },
  es: {
    per: 'Cada sorteo tiene sus países, edad y normas.', legion: 'Sorteos de la Legion Gaming Community, cada uno para una región.', alien: 'Depende del sorteo: desde 13 o 16 años y solo en algunos países.', adult: 'Mayores de 18 años. Cada sorteo tiene sus países.',
    corsair: 'Mayores de 18 años, con una lista de países excluidos.', steelseries: 'Necesita la app SteelSeries GG y una cuenta.', msi: 'Miembros del MSI Reward Program. Límites de edad y país: mira su página.',
    acer: 'Sorteos y ofertas de Predator y Acer, que se anuncian en la comunidad de Acer.', account: 'Necesita una cuenta: {0}.', check: 'Límites de país y edad: mira su página.', note: 'Los sorteos de las marcas no aparecen aquí: sus webs no dejan que los programas las lean, así que las fechas podrían faltar o estar desfasadas. Abre la página oficial de una marca para ver sus sorteos actuales.',
  },
};
const PAGES = [
  ['asus', 'ASUS ROG', 'ROG giveaways', 'https://rog.asus.com/articles/giveaways/', 'per'],
  ['acer', 'Acer Predator', 'Acer community', 'https://community.acer.com/en/', 'per', 'acer'],
  ['razer', 'Razer', 'Razer community giveaways', 'https://www.razer.com/community/giveaways', 'adult'],
  ['msi', 'MSI', 'MSI Reward Program', 'https://rewards.msi.com/', 'msi'],
  ['lenovo', 'Lenovo Legion', 'Legion Gaming Community giveaways', 'https://gaming.lenovo.com/giveaways', 'legion'],
  ['alienware', 'Alienware Arena', 'Alienware Arena sweepstakes', 'https://www.alienwarearena.com/ucf/Sweepstakes', 'alien'],
  ['corsair', 'Corsair', 'Corsair sweepstakes and their rules', 'https://www.corsair.com/us/en/s/sweepstakesterms', 'corsair'],
  ['steelseries', 'SteelSeries', 'SteelSeries game giveaways', 'https://steelseries.com/games-giveaway', 'steelseries'],
];

const ACCOUNTS = { Steam: 'Steam', 'Epic Games Store': 'Epic Games', GOG: 'GOG', Ubisoft: 'Ubisoft', 'Battle.net': 'Battle.net', 'Playstation 5': 'PlayStation', 'Playstation 4': 'PlayStation', 'Xbox Series X|S': 'Xbox', 'Xbox One': 'Xbox', 'Nintendo Switch': 'Nintendo' };
// Its times have no zone. Read as local ones, the day shown is the day it lists.
const when = s => Date.parse(String(s).replace(' ', 'T')) || undefined;
// GamerPower's API is free to use with a link back: gamerpower.com/api-read
async function loot(ctx, w) {
  const r = await ctx.fetch('https://www.gamerpower.com/api/giveaways?type=loot');
  if (r.status === 201) return []; // no giveaways now
  if (r.status !== 200) throw new Error(`GamerPower: HTTP ${r.status}`);
  return JSON.parse(r.text).map(g => {
    const accounts = [...new Set(String(g.platforms).split(', ').map(p => ACCOUNTS[p]).filter(Boolean))], base = Math.round(+String(g.worth).replace(/[^\d.]/g, '') * 100);
    return {
      id: `gp:${g.id}`, title: g.title.replace(/\s*(?:\([^)]*\))?\s*(?:(?:Steam|DLC|Key|Code) )*Giveaway$/i, ''), shop: accounts.length === 1 ? accounts[0] : 'GamerPower', kind: g.type, image: g.image, url: g.gamerpower_url, description: g.description, platforms: g.platforms,
      start: when(g.published_date), end: when(g.end_date), approx: true, price: { cents: 0, base: base || undefined, discount: base ? 100 : undefined, currency: 'USD' },
      eligibility: `${accounts.length ? `${w.account.replace('{0}', accounts.join(', '))} ` : ''}${w.check}`,
    };
  }).sort((a, b) => (a.end || Infinity) - (b.end || Infinity) || b.start - a.start);
}

lwnchr.register({
  async offers(ctx) {
    const w = TEXT[ctx.lang] || TEXT.en;
    // The brands' pages show even while GamerPower doesn't answer.
    const items = ctx.config.loot ? await loot(ctx, w).catch(() => null) : [];
    return {
      items: [...(items || []),
        ...PAGES.map(([id, shop, title, url, who, text]) => ({ id, shop, title, url, page: true, eligibility: w[who], description: w[text] }))],
      credit: items?.length ? [{ label: 'GamerPower.com', url: 'https://www.gamerpower.com' }] : [], note: w.note,
    };
  },
});

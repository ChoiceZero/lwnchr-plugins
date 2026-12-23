# Plugins

The plugins in lwnchr's default gallery. Browse them on the [gallery site](https://choicezero.github.io/lwnchr-plugins/plugins.html). Themes are in [themes](../themes).

| Plugin | Finds | Systems | Access |
| --- | --- | --- | --- |
| [Steam](steam) | Installed Steam games, your Steam library for the Not installed tab, and Steam's recorded playtime | Linux, Windows, macOS | Files, Windows registry |
| [Epic Games](epic) | Games from the Epic Games Launcher or Heroic, your Heroic Epic library, and Heroic's playtime | Linux, Windows, macOS | Files |
| [GOG](gog) | Games from GOG Galaxy or Heroic, your Heroic GOG library, Heroic's playtime, and the GOG achievements Heroic loaded | Linux, Windows, macOS | Files, Windows registry |
| [Heroic: Amazon and sideloaded](heroic) | Amazon Prime Gaming games and sideloaded apps in Heroic, and your Heroic Amazon library | Linux, Windows, macOS | Files |
| [Lutris](lutris) | Games installed in Lutris, with their titles and playtime | Linux | Files |
| [itch.io](itch) | Games installed with the itch app, the program it would start, and its playtime | Linux, Windows, macOS | Files |
| [Battle.net](battlenet) | Blizzard games installed with Battle.net | Windows | Windows registry |
| [Xbox](xbox) | PC Game Pass and Microsoft Store games, GDK and older UWP games with Xbox services | Windows | Windows registry |
| [Steam](steam) | Also: Steam achievements from the cache on this computer | Linux, Windows, macOS | Files |
| [Steam Web API](steam-web) | Steam achievements and rarity, with your Web API key and Steam ID | All | Network: api.steampowered.com |
| [Epic Games achievements](epic-achievements) | Epic achievements and rarity; your unlocks when your Epic profile shows them publicly | All | Files, Network: store.epicgames.com |
| [RetroAchievements](retroachievements) | Achievements for emulated games, with your username and web API key | All | Network: retroachievements.org |
| [RPCS3 trophies](rpcs3) | PlayStation 3 trophies saved by RPCS3 | Linux, Windows, macOS | Files |
| [Xbox network](openxbl) | Xbox achievements through OpenXBL, with your xbl.io API key | All | Network: xbl.io |

| Metadata provider | Gives | Access |
| --- | --- | --- |
| [Steam Store](steam-store) | Artwork and details, Steam charts and search for Explore, Steam games for Not installed, player counts and prices | Network: store.steampowered.com, api.steampowered.com |
| [Steam wishlist](steam-wishlist) | Your Steam wishlist for the Wishlist tab, when your profile's game details are public | Files, Windows registry, Network: api.steampowered.com |
| [Epic Games Store](epic-store) | The week's free games for Explore | Network: store-site-backend-static-ipv4.ak.epicgames.com |
| [CheapShark](cheapshark) | Prices by store, the lowest recorded price, and Epic Games Store search and discounts for Explore | Network: www.cheapshark.com |
| [SteamGridDB](steamgriddb) | Community artwork for any game, with your free API key | Network: www.steamgriddb.com |
| [IGDB](igdb) | Descriptions, artwork and details for any game, with a free Twitch developer app | Network: id.twitch.tv, api.igdb.com |
| [RAWG](rawg) | Descriptions, artwork and details for any game, with your free API key | Network: api.rawg.io |
| [Wikipedia](wikipedia) | A description and an image for anything the others don't know | Network: en.wikipedia.org |

| Apps plugin | Lists | Systems | Access |
| --- | --- | --- | --- |
| [Installed apps](installed-apps) | The apps installed on the computer for the Apps tab, with categories and icons from your icon theme (Linux, any desktop) or the programs' own icons (Windows), and an optional icon pack folder | Linux, Windows, macOS | Files |

| Emulators plugin | Lists | Systems | Access |
| --- | --- | --- | --- |
| [Emulators](emulators) | The emulators to choose from in Settings → Emulators and Run with, and where the installed ones are, Flatpaks and RetroArch cores included | Linux, Windows, macOS | Files |

| Statistics plugin | Shows | Systems | Access |
| --- | --- | --- | --- |
| [Advanced statistics](advanced-stats) | The Statistics tab: playtime by day, game, genre and platform, habits and streaks, new games in your store libraries, and a Wrapped of your year every 1 December. It isn't part of lwnchr: you add it from the gallery and accept its data usage policy. | Linux, Windows, macOS | Your library |

## Write a plugin

A plugin is a folder with a `plugin.json` and one JavaScript file.

### plugin.json

```json
{
  "id": "steam",
  "name": "Steam",
  "version": "1.0.0",
  "author": "ChoiceZero",
  "description": "Finds installed Steam games, and the games in your Steam library.",
  "license": "GPL-3.0-or-later",
  "repository": "https://github.com/ChoiceZero/lwnchr-plugins",
  "type": "library",
  "platform": "steam",
  "platforms": ["linux", "windows", "macos"],
  "entry": "main.js",
  "permissions": ["fs", "registry"],
  "hosts": [],
  "settings": [
    { "key": "extraRoots", "label": "Extra Steam folders", "type": "text", "multiline": true, "placeholder": "One folder per line" }
  ],
  "minAppVersion": "1.0.0"
}
```

| Field | Meaning |
| --- | --- |
| `id` | Lowercase letters, digits and dashes. It must match the folder name. A plugin you install replaces a built-in plugin with the same id. |
| `type` | `library` (finds games), `achievements` (syncs achievements and trophies), `metadata` (artwork, details, store charts and prices), `apps` (lists installed apps), `emulators` (lists emulators to run games with), `stats` (fills the Statistics tab), `database` (fills the Database tab) `offers` (a tab in Offers) or `pages` (a tab of its own). The hooks of the last three are described in [lwnchr's documentation](https://choicezero.github.io/lwnchr/docs/plugin-api.html). |
| `provides` | Metadata plugins only: the hooks it implements, any of `details`, `trending`, `search`, `items`, `live`, `prices`. lwnchr runs only those hooks, and uses the list to tell the user when nothing provides a feature. |
| `tab` | `pages`, `offers` and `database` plugins only: a tab of their own, as `{ "label": "News", "before": "explore" }`. |
| `priority` | Metadata and offers plugins only: lower numbers go first. The built-in metadata plugins use 10 (Steam Store) to 90 (Wikipedia). Default 50. |
| `platform` | The service its games belong to, such as `steam` or `epic`. lwnchr uses it for the sidebar, the store links and the logo. A new value gets a sidebar entry named after the plugin. |
| `platforms` | The systems it runs on: `linux`, `windows`, `macos`. Leave it out for all three. |
| `entry` | The JavaScript file name in the plugin's folder. |
| `permissions` | Any of `fs` (read files and folders), `registry` (read the Windows registry), `network` (fetch JSON from `hosts`), `library` (read the user's games, playtime, sessions and owned games; needs a `dataPolicy`). The plugin's card shows them. |
| `dataPolicy` | What the plugin does with the user's data, by language, English at least: `{ "en": { "collects": ["…"], "purpose", "storage", "sharing", "retention", "control" } }`. `collects` is a list, the others are text, and all six are needed. lwnchr shows it with an "I accept the data usage policy" box before it installs the plugin, and doesn't run the plugin until it is accepted. A new policy, permission or host asks again. Required with `library`; any plugin may have one. |
| `hosts` | Host names it may fetch from, such as `api.example.com`. Only with `network`. |
| `settings` | The options its Settings section shows. `type` is `text` (with `multiline` and `placeholder`), `bool`, `select` (with `options`, a list of strings) or `range` (a slider with `min`, `max`, `step` and `unit`). `default` sets the starting value. `secret: true` hides a text value, for API keys. |
| `minAppVersion` | The oldest lwnchr version it works with. |
| `requires` | Other plugins it needs, by id, each optionally with a minimum version: `["epic", "steam>=1.2.0"]`. Each one must be installed and on. |
| `conflicts` | Plugins it can't run beside, by id. lwnchr shows an error on both cards while both are on. |

lwnchr checks every plugin when the Plugins page opens, after an install and after a save in the editor. The card lists what it found: errors (the code never calls `lwnchr.register`, uses access it didn't ask for, lists no hosts for `network`, lacks a hook its `provides` names) and warnings (access it never uses, browser APIs the sandbox blocks such as `fetch()` or `localStorage`, missing `version`/`author`/`description`/`license`/`repository`, malformed settings, hooks of another plugin type). It also notes problems seen while the plugin ran: requests the sandbox refused, hooks that failed or took over 15 seconds, and results it had to drop. **Check** runs it again.

It also checks plugins against each other: a plugin in `requires` that is missing, off or too old, two plugins on that `conflicts` names, two library plugins with the same `platform` that both scan (games can show twice), and two metadata plugins that provide the same hook at the same `priority` (their order then depends on their names).

A plugin whose `requires` aren't met (missing, off, too old, or itself unable to run) doesn't run, and neither does one that `conflicts` with a plugin that runs. When two plugins name each other in `conflicts`, the first by name keeps running. Turning on a plugin that conflicts with one that is on offers to turn the other one off. The gallery shows `requires` that aren't installed, and doesn't offer plugins whose `minAppVersion` or `platforms` rule out this lwnchr.

Plugins lwnchr can't run show as **Unsupported** with the reason: an unknown `type`, a `plugin.json` that fails the checks above, or a folder name that doesn't match the `id`. lwnchr still reads a few older `plugin.json` shapes, converting them and warning the author: a single string where a list belongs (`"permissions": "network"`), hosts written as URLs (`https://api.example.com/`), a missing `permissions` (read as none) and a `priority` written as a string.

### Code

The entry file calls `lwnchr.register` with the hooks it implements. Each hook gets a `ctx` and may be `async`.

```js
/* global lwnchr */
lwnchr.register({
  // Installed games for Scan libraries. Each needs a name and a path or URI to launch.
  async scan(ctx) {
    const dir = ctx.join(ctx.home, 'Games');
    if (!(await ctx.fs.exists(dir))) return [];
    return (await ctx.fs.list(dir)).map(name => ({ name, path: ctx.join(dir, name, 'start.sh') }));
  },

  // Games the user owns, installed or not, for the Not installed tab.
  async owned(ctx) {
    return [{ name: 'Example', id: 'example', installed: false, url: 'https://example.com/game', image: 'https://example.com/cover.jpg' }];
  },

  // Achievements for ctx.game, in plugins of type "achievements" (a library plugin may add it too).
  // Return null when the plugin doesn't know the game.
  async achievements(ctx) {
    if (ctx.game.platform !== 'example') return null;
    return { kind: 'achievements', url: 'https://example.com/me/achievements', list: [
      { id: 'first', name: 'First steps', description: 'Finish the tutorial', unlocked: true, unlockedAt: 1735689600000 },
    ] };
  },

  // In library plugins: the playtime the platform recorded for ctx.game, shown next to lwnchr's own on the Stats tab.
  async playtime(ctx) {
    return ctx.game.platform === 'example' ? { minutes: 125, lastPlayed: 1735689600000 } : null;
  },
});
```

`scan` returns a list of `{ name, path, platform?, steamAppId?, favorite? }`. `favorite: true` marks a game the user made a favorite on the platform; lwnchr stars it unless the user chose otherwise.

`owned` returns a list of `{ name, id?, installed, url?, image?, description?, developer?, platform? }`. A Steam entry may give only `{ steamAppId, installed }`, and lwnchr fills in the rest from the Steam store.

`playtime` returns `{ minutes, lastPlayed? }` (milliseconds since 1970) or `null`. lwnchr asks the plugins for the game's platform first.

lwnchr remembers which hooks each plugin registered, and doesn't start a plugin for a hook it lacks.

### Metadata hooks

A plugin of type `metadata` implements the hooks in its `provides` list. Store items share one shape: `{ id, name, service?, image?, hero?, url?, steamAppId?, description?, meta?, price?, players?, badge? }`. `image`, `hero` and `url` must be HTTPS. `meta` may hold `developer`, `publisher`, `release`, `genres`, `reviews`, `metacritic`, `source` and `url`. `price` is `{ cents, base?, discount?, currency }`. `badge` may be `freeNow`.

| Hook | Gets | Returns | Used for |
| --- | --- | --- | --- |
| `details` | `ctx.game`: `{ name, path, steamAppId? }` | `{ description, image, hero?, steamAppId?, meta, price? }` or `null` | Artwork and details for a shortcut. Providers run in priority order, each filling only what the earlier ones left empty, until there is both an image and a description. The source line credits the provider of the description. An artwork-only provider (like SteamGridDB) can go first. |
| `trending` | `ctx.kind`: `trending` or `popular` | A list of store items | The Explore tab and its banner. Every provider's list is shown, in priority order. |
| `search` | `ctx.query` | A list of store items | Explore search. |
| `items` | `ctx.steamAppIds` | A list of store items | Steam games that a library plugin listed by app id only, for Not installed. |
| `live` | `ctx.game`: `{ steamAppId }` | `{ players?, price?, lowest?: { cents, t }, deals?: [{ store, cents, retail, savings }] }` | Player counts and prices. Every provider runs; the first value for each field wins and deals are joined. |
| `prices` | `ctx.steamAppIds` | `{ [appId]: price }` | Today's prices of the library's Steam games, once a day, for the price history. Ask for many games in one request. |

With no `trending` provider on, Explore shows a warning instead of a grid; with no `items` provider, Not installed does too.

### Stats hook

A plugin of type `emulators` implements `emulators`, which returns a list of `{ id, name, path?, args?, needsSetup? }`. `path` is the program when it is installed, `args` its arguments as one line with `{rom}` where the game goes, and `needsSetup: true` says the user has to complete them first.

A plugin of type `stats` implements `stats`. lwnchr runs it when it starts, when the Statistics tab opens and once a day, and draws what it returns:

```js
lwnchr.register({
  async stats(ctx) {
    const { games, owned } = await ctx.library();
    const runs = (ctx.saved?.runs || 0) + 1;
    return {
      save: { runs }, // up to 1 MB of JSON, given back as ctx.saved next time
      pages: [{ id: 'main', title: 'Overview', blocks: [
        { type: 'tiles', items: [{ label: 'Games', value: String(games.length) }] },
        { type: 'games', title: 'Newest', items: games.slice(-5).map(g => ({ id: g.id, label: g.name })) },
      ] }],
      wrapped: [], // [{ year, title, slides: [{ title, value, text, game, blocks }] }]
    };
  },
});
```

Blocks have a `type`, a `title` and `items` of `{ label, value, text?, id?, platform? }`: `tiles` (a value as text), `bars` and `columns` (a number, with `text` as its label), `games` (a list with covers; `id` is a game's id in the library), or `text` with a `text` instead of items. Everything is shown as plain text. A Wrapped shows as slides over the app, `game` being the game whose artwork goes behind a slide, and the sidebar announces the newest one until it is opened.

`save` lives with the plugin's settings, so exports contain it. **Delete its data** on the plugin's card and removing the plugin both erase it.

`ctx.library()` gives `{ games, owned }`. A game is `{ id, name, platform, steamAppId, genres, tags, favorite, hidden, playMs, launches, last, sessions: [{ t, ms }], recorded, achievements }`. `recorded` is `{ minutes, lastPlayed, at }`, the total the game's platform keeps and when lwnchr read it, or `null`. `achievements` is `{ total, done, unlockedAt }` or `null`. `owned` is a list of `{ key, service, name }`, or `null` while it isn't loaded.

### Achievements hook

`achievements` returns `{ kind, url?, list }` or `null`. `kind` is `achievements` or `trophies`. Each list entry is `{ id, name, description?, icon?, unlocked, unlockedAt?, hidden?, grade?, percent? }`: `icon` is an HTTPS URL or a local file path, `unlockedAt` is milliseconds since 1970, `grade` is `platinum`, `gold`, `silver` or `bronze`, and `percent` is the share of players who have it. lwnchr asks the plugin for the game's platform first, then the others, and keeps the first non-empty answer. Values the user set by hand stay until the platform agrees.

### ctx

| Member | What it is |
| --- | --- |
| `platform`, `arch` | The system: `linux`, `windows` or `macos`, and the CPU architecture. |
| `home`, `appdata`, `programdata` | The home folder; the user config folder (`~/.config`, AppData\Roaming or ~/Library/Application Support); and on Windows the ProgramData folder. |
| `appVersion` | lwnchr's version. |
| `lang` | The language to use for names: the game's own language, else the interface language, such as `fr` or `pt-BR`. |
| `region`, `currency` | The store region from Settings, such as `us` or `jp`, and its currency, such as `USD` or `JPY`. Store plugins use them for prices. |
| `game` | In `achievements` and `playtime`: `{ name, path, platform, steamAppId }`. In metadata hooks, as in the table above. |
| `config` | The values from its settings, by `key`. |
| `join(...parts)` | Joins path parts with the system's separator. |
| `lines(text)` | Splits text into trimmed, non-empty lines. Useful for multiline settings. |
| `fs.read(path)` | A file's text, or `null` if it can't be read. Needs `fs`. |
| `fs.readBytes(path)` | A file's bytes as a `Uint8Array` (up to 16 MiB), or `null`. Needs `fs`. |
| `fs.readJSON(path)` | A parsed JSON file, or `null`. Needs `fs`. |
| `fs.list(path)` | The names in a folder, or an empty list. Needs `fs`. |
| `fs.exists(path)` | Whether a path exists. Needs `fs`. |
| `fs.realpath(path)` | The path with links resolved, to skip a folder seen twice. Needs `fs`. Older lwnchr builds lack it, so add `.catch(() => path)`. |
| `reg(key, ...switches)` | The output of `reg query` with `/v` or `/s`. Parse it with `LW.parseRegQuery`. Windows only. Needs `registry`. |
| `windows.query('xbox')` | JSON text listing installed Xbox games. Windows only. Needs `registry`. |
| `fetchJSON(url, { headers, method, body })` | Fetches JSON over HTTPS from a host in `hosts`. `headers` may hold up to 10 plain string headers, such as an API key or a sign-in cookie the user entered; lwnchr refuses `User-Agent` and `Host`. `method` is `GET` (the default) or `POST`; `body` is a string of up to 10,000 characters. Needs `network`. |
| `fetch(url, { headers, method, body, redirect })` | Like `fetchJSON`, for any response: resolves with `{ status, headers, text }` (header names in lowercase) and doesn't fail on an HTTP error. `redirect: 'manual'` returns a redirect instead of following it, for sign-in flows that read its `location`. Needs `network`. |
| `library()` | The user's games and owned games, as described under [Stats hook](#stats-hook). Needs `library`. |
| `saved` | In `stats`: what the last run returned as `save`, or `null`. |
| `cache.get(key)`, `cache.set(key, value, seconds)` | Values kept for this session only, such as an access token: up to 50 JSON values of 100 kB each, for at most a day (an hour by default). `get` gives `null` once a value expired. |

The helpers from lwnchr's `lib.js` are there as `LW`, for example `LW.parseVdf` and `LW.parseRegQuery`.

### The sandbox

Every hook runs in a new sandboxed frame with no access to lwnchr's window, storage or the Tauri API. The plugin's code runs inside its own function, so its top-level names never clash with lwnchr's. The frame cannot use the network itself. Every request goes through `ctx`, and lwnchr checks it against the plugin's `permissions` and `hosts`. A hook that runs longer than 60 seconds is stopped.

lwnchr lets the sandbox reach any HTTPS host and limits each plugin to the `hosts` in its own `plugin.json`, so a plugin can use any web API it declares. lwnchr follows redirects itself, up to 5, and every hop must be one of the plugin's hosts too. Requests share no cookies: a plugin sends only the headers it sets.

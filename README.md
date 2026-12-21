# lwnchr plugins

The default plugin, theme and language gallery for [lwnchr](https://github.com/ChoiceZero/lwnchr), the game and app launcher.

lwnchr lists this gallery under **Settings → Gallery** out of the box. You can add other galleries there by pasting a GitHub repository link, or an https link to any web folder that holds a `gallery.json`.

> [!WARNING]
> **Third-party plugins.** Plugins, themes and language packs that don't ship with lwnchr are made by third parties. The lwnchr developers don't review, control or endorse them, and aren't responsible for any damage, data loss, malware, security problem or legal issue that comes from installing or using them. lwnchr does not endorse piracy: don't use lwnchr or its plugins to get, run or share games or software you have no right to use. Install and use third-party plugins at your own risk.

| Plugin | Finds | Systems | Access |
| --- | --- | --- | --- |
| [Steam](plugins/steam) | Installed Steam games, your Steam library for the Not installed tab, and Steam's recorded playtime | Linux, Windows, macOS | Files, Windows registry |
| [Epic Games](plugins/epic) | Games from the Epic Games Launcher or Heroic, your Heroic Epic library, and Heroic's playtime | Linux, Windows, macOS | Files |
| [GOG](plugins/gog) | Games from GOG Galaxy or Heroic, your Heroic GOG library, Heroic's playtime, and the GOG achievements Heroic loaded | Linux, Windows, macOS | Files, Windows registry |
| [Heroic: Amazon and sideloaded](plugins/heroic) | Amazon Prime Gaming games and sideloaded apps in Heroic, and your Heroic Amazon library | Linux, Windows, macOS | Files |
| [Lutris](plugins/lutris) | Games installed in Lutris, with their titles and playtime | Linux | Files |
| [itch.io](plugins/itch) | Games installed with the itch app, the program it would start, and its playtime | Linux, Windows, macOS | Files |
| [Battle.net](plugins/battlenet) | Blizzard games installed with Battle.net | Windows | Windows registry |
| [Xbox](plugins/xbox) | PC Game Pass and Microsoft Store games, GDK and older UWP games with Xbox services | Windows | Windows registry |
| [Steam](plugins/steam) | Also: Steam achievements from the cache on this computer | Linux, Windows, macOS | Files |
| [Steam Web API](plugins/steam-web) | Steam achievements and rarity, with your Web API key and Steam ID | All | Network: api.steampowered.com |
| [Epic Games achievements](plugins/epic-achievements) | Epic achievements and rarity; your unlocks when your Epic profile shows them publicly | All | Files, Network: store.epicgames.com |
| [PlayStation Network](plugins/psn) | Your PSN trophies for games matched by name, with your NPSSO token | All | Network: ca.account.sony.com, m.np.playstation.com |
| [RetroAchievements](plugins/retroachievements) | Achievements for emulated games, with your username and web API key | All | Network: retroachievements.org |
| [RPCS3 trophies](plugins/rpcs3) | PlayStation 3 trophies saved by RPCS3 | Linux, Windows, macOS | Files |
| [Xbox network](plugins/openxbl) | Xbox achievements through OpenXBL, with your xbl.io API key | All | Network: xbl.io |

| Metadata provider | Gives | Access |
| --- | --- | --- |
| [Steam Store](plugins/steam-store) | Artwork and details, Steam charts and search for Explore, Steam games for Not installed, player counts and prices | Network: store.steampowered.com, api.steampowered.com |
| [Epic Games Store](plugins/epic-store) | The week's free games for Explore | Network: store-site-backend-static-ipv4.ak.epicgames.com |
| [GOG catalog](plugins/gog-catalog) | GOG charts and search for Explore | Network: catalog.gog.com |
| [CheapShark](plugins/cheapshark) | Prices by store and the lowest recorded price | Network: www.cheapshark.com |
| [SteamGridDB](plugins/steamgriddb) | Community artwork for any game, with your free API key | Network: www.steamgriddb.com |
| [IGDB](plugins/igdb) | Descriptions, artwork and details for any game, with a free Twitch developer app | Network: id.twitch.tv, api.igdb.com |
| [RAWG](plugins/rawg) | Descriptions, artwork and details for any game, with your free API key | Network: api.rawg.io |
| [Wikipedia](plugins/wikipedia) | A description and an image for anything the others don't know | Network: en.wikipedia.org |

| Apps plugin | Lists | Systems | Access |
| --- | --- | --- | --- |
| [Installed apps](plugins/installed-apps) | The apps installed on the computer for the Apps tab, with categories and icons from your icon theme (Linux, any desktop) or the programs' own icons (Windows), and an optional icon pack folder | Linux, Windows, macOS | Files |

| Theme | Look |
| --- | --- |
| [Dark](themes/dark.json) | The default: dark surfaces, thin borders, indigo accent |
| [Light](themes/light.json) | The same layout in light colors |
| [Studio](themes/studio.json) | Collections on the right, details at the bottom, toolbar at the bottom edge, amber accent |

| Language | |
| --- | --- |
| [Français](languages/fr.json) | French |
| [Deutsch](languages/de.json) | German |
| [Português](languages/pt.json) | Portuguese |
| [Italiano](languages/it.json) | Italian |

These plugins, themes and languages also ship inside lwnchr. Installing one from here only matters when this gallery has a newer version.

## Make a gallery

A gallery is a public GitHub repository, or any web folder served over HTTPS, with a `gallery.json` at its root:

```json
{
  "name": "My gallery",
  "description": "What is in it.",
  "plugins": [
    { "id": "my-launcher", "name": "My launcher", "version": "1.0.0", "author": "you", "description": "…", "license": "MIT",
      "repository": "https://github.com/you/your-gallery", "path": "plugins/my-launcher",
      "platforms": ["linux", "windows"], "permissions": ["fs"] }
  ],
  "themes": [
    { "id": "nord", "name": "Nord", "version": "1.0.0", "author": "you", "description": "…", "license": "MIT",
      "repository": "https://github.com/you/your-gallery", "path": "themes/nord.json" }
  ],
  "languages": [
    { "id": "nl", "name": "Nederlands", "version": "1.0.0", "author": "you", "description": "…", "license": "MIT",
      "repository": "https://github.com/you/your-gallery", "path": "languages/nl.json" }
  ]
}
```

- `path` points to the plugin's folder (which holds `plugin.json` and its code) or to the theme's or language's JSON file.
- For a GitHub repository, lwnchr reads files from the default branch through `raw.githubusercontent.com`. For any other link, it reads them next to `gallery.json`.
- The fields in `gallery.json` are only for display. On install, lwnchr reads the real `plugin.json` or theme file and checks it.

In this repository, `node scripts/build-gallery.js` rebuilds `gallery.json` from the plugin, theme and language files and checks every one. `node scripts/build-gallery.js --check` fails when `gallery.json` is out of date; CI runs it.

## Themes

A theme is one JSON file. Every field except `id` and `name` is optional. Anything left out keeps the Dark value.

```json
{
  "id": "studio",
  "name": "Studio",
  "version": "1.0.0",
  "author": "ChoiceZero",
  "description": "A compact layout with an amber accent.",
  "license": "GPL-3.0-or-later",
  "repository": "https://github.com/ChoiceZero/lwnchr-plugins",
  "scheme": "dark",
  "colors": { "bg": "#0b0d12", "accent": "#f5a524", "on-accent": "#1a1204" },
  "font": { "family": "Inter, system-ui, sans-serif", "size": 12.5 },
  "radius": { "large": 4, "small": 3 },
  "layout": {
    "sidebar": "right",
    "panel": "bottom",
    "toolbar": "bottom",
    "density": "compact",
    "sidebarWidth": 180,
    "panelWidth": 420,
    "panelHeight": 280
  },
  "css": ".row .name { letter-spacing: .01em; }"
}
```

| Field | Values |
| --- | --- |
| `id` | Lowercase letters, digits and dashes. A theme you install replaces a built-in theme with the same id. |
| `scheme` | `dark` or `light`. It sets the color of scroll bars and form controls. |
| `colors` | Each key becomes a CSS variable: `"accent"` sets `--accent`. The ones lwnchr uses: `bg`, `panel`, `raise`, `hover`, `line`, `line2`, `text`, `text2`, `muted`, `faint`, `accent`, `on-accent` (text on accent buttons), `danger`, `success`, `tip-bg`. Values can't contain `;`, `{`, `}` or `url(`. |
| `font` | `family` is a CSS font list. `size` is the base size in pixels, from 10 to 18. |
| `radius` | Corner radius in pixels: `large` for cards and panels (0 to 24), `small` for buttons and fields (0 to 16). |
| `layout.sidebar` | `left`, `right` or `hidden`. |
| `layout.panel` | Where the details panel goes: `right`, `left` or `bottom`. |
| `layout.toolbar` | `top` or `bottom`. |
| `layout.density` | `comfortable` or `compact` (shorter rows and smaller grid tiles). |
| `layout.sidebarWidth`, `panelWidth`, `panelHeight` | Sizes in pixels: 140 to 320, 320 to 640 and 200 to 520. |
| `css` | Extra CSS, added after the app's own styles. It may only use `data:` URLs, so a theme can't load anything from the network. |

Values outside these lists are ignored. If a theme still breaks the window, press **Ctrl+Shift+D** to go back to Dark.

## Plugins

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
| `type` | `library` (finds games), `achievements` (syncs achievements and trophies) or `metadata` (artwork, details, store charts and prices). |
| `provides` | Metadata plugins only: the hooks it implements, any of `details`, `trending`, `search`, `items`, `live`. lwnchr runs only those hooks, and uses the list to tell the user when nothing provides a feature. |
| `priority` | Metadata plugins only: lower numbers go first. The built-ins use 10 (Steam Store) to 90 (Wikipedia). Default 50. |
| `platform` | The service its games belong to, such as `steam` or `epic`. lwnchr uses it for the sidebar, the store links and the logo. A new value gets a sidebar entry named after the plugin. |
| `platforms` | The systems it runs on: `linux`, `windows`, `macos`. Leave it out for all three. |
| `entry` | The JavaScript file name in the plugin's folder. |
| `permissions` | Any of `fs` (read files and folders), `registry` (read the Windows registry), `network` (fetch JSON from `hosts`). The plugin's card shows them. |
| `hosts` | Host names it may fetch from, such as `api.example.com`. Only with `network`. |
| `settings` | Fields for its Configure form. `type` is `text` (with `multiline` and `placeholder`), `bool` or `select` (with `options`, a list of strings). `default` sets the starting value. `secret: true` hides a text value, for API keys. |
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

`scan` returns a list of `{ name, path, platform?, steamAppId? }`.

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

With no `trending` provider on, Explore shows a warning instead of a grid; with no `items` provider, Not installed does too.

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
| `config` | The values from the Configure form, by `key`. |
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
| `cache.get(key)`, `cache.set(key, value, seconds)` | Values kept for this session only, such as an access token: up to 50 JSON values of 100 kB each, for at most a day (an hour by default). `get` gives `null` once a value expired. |

The helpers from lwnchr's `lib.js` are there as `LW`, for example `LW.parseVdf` and `LW.parseRegQuery`.

### The sandbox

Every hook runs in a new sandboxed frame with no access to lwnchr's window, storage or the Tauri API. The plugin's code runs inside its own function, so its top-level names never clash with lwnchr's. The frame cannot use the network itself. Every request goes through `ctx`, and lwnchr checks it against the plugin's `permissions` and `hosts`. A hook that runs longer than 60 seconds is stopped.

lwnchr lets the sandbox reach any HTTPS host and limits each plugin to the `hosts` in its own `plugin.json`, so a plugin can use any web API it declares. lwnchr follows redirects itself, up to 5, and every hop must be one of the plugin's hosts too. Requests share no cookies: a plugin sends only the headers it sets.

## Languages

A language pack is one JSON file. Its `id` is a language code such as `nl` or `pt-BR`, and it must match the file name.

```json
{
  "id": "nl",
  "name": "Nederlands",
  "version": "1.0.0",
  "author": "you",
  "description": "lwnchr in het Nederlands.",
  "license": "MIT",
  "repository": "https://github.com/you/your-gallery",
  "strings": {
    "app": { "settings": "Instellingen", "grades": { "gold": "Goud" }, "plat": { "local": "Lokaal" } },
    "pages": { "help": "Help" },
    "plugins": { "title": "Plug-ins, thema's en talen" }
  }
}
```

- `strings` has three tables: `app` (the main window), `pages` (Help, About, Legal, Setup) and `plugins` (the Plugins, Languages, Gallery and Data sections of Settings).
- Any key a pack leaves out shows in English. The language's card shows how much it covers.
- Keep placeholders such as `{0}`, `{lib}` and `{rom}` as they are.
- Strings may use only simple HTML: `a` (with an `https://` `href`), `b`, `i`, `em`, `strong`, `s`, `small`, `code`, `kbd`, `br`, `p`, `h3`, `h4`, `ul`, `ol`, `li`, `dl`, `dt` and `dd`, plus a `class`. lwnchr shows any other tag as plain text.
- The easiest start is **Languages → Duplicate** on English in lwnchr. It opens every key in the editor.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).

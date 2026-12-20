# lwnchr plugins

The default plugin and theme gallery for [lwnchr](https://github.com/ChoiceZero/lwnchr), the game and app launcher.

lwnchr lists this gallery under **Plugins and themes → Gallery** out of the box. You can add other galleries there by pasting a GitHub repository link.

| Plugin | Finds | Systems | Access |
| --- | --- | --- | --- |
| [Steam](plugins/steam) | Installed Steam games, and your Steam library for the Not installed tab | Linux, Windows, macOS | Files, Windows registry |
| [Epic Games](plugins/epic) | Games from the Epic Games Launcher or Heroic, and your Heroic Epic library | Linux, Windows, macOS | Files |
| [GOG](plugins/gog) | Games from GOG Galaxy or Heroic, and your Heroic GOG library | Linux, Windows, macOS | Files, Windows registry |
| [Xbox](plugins/xbox) | PC Game Pass and Microsoft Store games | Windows | Windows registry |

| Theme | Look |
| --- | --- |
| [Dark](themes/dark.json) | The default: dark surfaces, thin borders, indigo accent |
| [Light](themes/light.json) | The same layout in light colors |
| [Studio](themes/studio.json) | Collections on the right, details at the bottom, toolbar at the bottom edge, amber accent |

These plugins and themes also ship inside lwnchr. Installing one from here only matters when this gallery has a newer version.

## Make a gallery

A gallery is a public GitHub repository with a `gallery.json` at its root:

```json
{
  "name": "My gallery",
  "description": "What is in it.",
  "plugins": [
    { "id": "itch", "name": "itch.io", "version": "1.0.0", "author": "you", "description": "…", "license": "MIT",
      "repository": "https://github.com/you/your-gallery", "path": "plugins/itch",
      "platforms": ["linux", "windows"], "permissions": ["fs"] }
  ],
  "themes": [
    { "id": "nord", "name": "Nord", "version": "1.0.0", "author": "you", "description": "…", "license": "MIT",
      "repository": "https://github.com/you/your-gallery", "path": "themes/nord.json" }
  ]
}
```

- `path` points to the plugin's folder (which holds `plugin.json` and its code) or to the theme's JSON file.
- lwnchr reads files from the default branch through `raw.githubusercontent.com`.
- The fields in `gallery.json` are only for display. On install, lwnchr reads the real `plugin.json` or theme file and checks it.

In this repository, `node scripts/build-gallery.js` rebuilds `gallery.json` from the plugin and theme files and checks every one. `node scripts/build-gallery.js --check` fails when `gallery.json` is out of date; CI runs it.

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
| `type` | Only `library` for now. |
| `platform` | The service its games belong to, such as `steam` or `epic`. lwnchr uses it for the sidebar, the store links and the logo. A new value gets a sidebar entry named after the plugin. |
| `platforms` | The systems it runs on: `linux`, `windows`, `macos`. Leave it out for all three. |
| `entry` | The JavaScript file name in the plugin's folder. |
| `permissions` | Any of `fs` (read files and folders), `registry` (read the Windows registry), `network` (fetch JSON from `hosts`). The plugin's card shows them. |
| `hosts` | Host names it may fetch from, such as `api.example.com`. Only with `network`. |
| `settings` | Fields for its Configure form. `type` is `text` (with `multiline` and `placeholder`), `bool` or `select` (with `options`, a list of strings). `default` sets the starting value. |
| `minAppVersion` | The oldest lwnchr version it works with. |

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
});
```

`scan` returns a list of `{ name, path, platform?, steamAppId? }`.

`owned` returns a list of `{ name, id?, installed, url?, image?, description?, developer?, platform? }`. A Steam entry may give only `{ steamAppId, installed }`, and lwnchr fills in the rest from the Steam store.

### ctx

| Member | What it is |
| --- | --- |
| `platform`, `arch` | The system: `linux`, `windows` or `macos`, and the CPU architecture. |
| `home`, `appdata`, `programdata` | The home folder; the user config folder (`~/.config`, AppData\Roaming or ~/Library/Application Support); and on Windows the ProgramData folder. |
| `appVersion` | lwnchr's version. |
| `config` | The values from the Configure form, by `key`. |
| `join(...parts)` | Joins path parts with the system's separator. |
| `lines(text)` | Splits text into trimmed, non-empty lines. Useful for multiline settings. |
| `fs.read(path)` | A file's text, or `null` if it can't be read. Needs `fs`. |
| `fs.readJSON(path)` | A parsed JSON file, or `null`. Needs `fs`. |
| `fs.list(path)` | The names in a folder, or an empty list. Needs `fs`. |
| `fs.exists(path)` | Whether a path exists. Needs `fs`. |
| `reg(key, ...switches)` | The output of `reg query` with `/v` or `/s`. Parse it with `LW.parseRegQuery`. Windows only. Needs `registry`. |
| `windows.query('xbox')` | JSON text listing installed Xbox games. Windows only. Needs `registry`. |
| `fetchJSON(url)` | Fetches JSON over HTTPS from a host in `hosts`. Needs `network`. |

The helpers from lwnchr's `lib.js` are there as `LW`, for example `LW.parseVdf` and `LW.parseRegQuery`.

### The sandbox

Every hook runs in a new sandboxed frame with no access to lwnchr's window, storage or the Tauri API. The frame cannot use the network itself. Every request goes through `ctx`, and lwnchr checks it against the plugin's `permissions` and `hosts`. A hook that runs longer than 60 seconds is stopped.

lwnchr's own network allowlist also applies. `fetchJSON` reaches only hosts that lwnchr's build allows, even when they are listed in `hosts`.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).

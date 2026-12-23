# Themes

The themes in lwnchr's default gallery. See and try them on the [gallery site](https://choicezero.github.io/lwnchr-plugins/themes.html). Plugins are in [plugins](../plugins).

| Theme | Scheme | Look |
| --- | --- | --- |
| [Dark](dark.json) | Dark | The default: dark surfaces, thin borders, indigo accent |
| [Light](light.json) | Light | The same layout in light colors |
| [Studio](studio.json) | Dark | Sidebar on the right, details at the bottom, toolbar at the bottom edge, amber accent |
| [Midnight](midnight.json) | Dark | Navy panels with a clear blue accent |
| [Moss](moss.json) | Dark | Deep forest greens, from the background to the buttons |
| [Ember](ember.json) | Dark | Warm browns with a glowing orange accent |
| [Plum](plum.json) | Dark | Purple panels with an orchid accent |
| [Lagoon](lagoon.json) | Dark | Dark teal, like deep water, with a turquoise accent |
| [Cherry](cherry.json) | Dark | Wine-red panels with a pink accent |
| [Pitch](pitch.json) | Dark | Pure black for OLED screens, in black, grey and white only |
| [Paper](paper.json) | Light | A light theme in cream and ink, easy on the eyes |
| [Lilac](lilac.json) | Light | A light theme in soft violet |
| [Aurora](aurora.json) | Dark | Northern lights behind see-through panels, with its own big screen look |
| [Console](console.json) | Dark | Tall covers, a bar of tabs, details on the left and the toolbar down the left edge, in plum and orange |

## Make a theme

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
| `layout.sidebar` | `left`, `right` or `hidden`, which shows a bar of tabs instead. |
| `layout.panel` | Where the details panel goes: `right`, `left` or `bottom`. |
| `layout.toolbar` | `top`, `bottom`, `left` or `right`. |
| `layout.areas`, `layout.tabs`, `vars`, `icons` | The place of every part of the window, the tabs, other CSS variables and redrawn icons. See [lwnchr's documentation](https://choicezero.github.io/lwnchr/docs/themes.html#layout). |
| `layout.density` | `comfortable` or `compact` (shorter rows and smaller grid tiles). |
| `layout.sidebarWidth`, `panelWidth`, `panelHeight` | Sizes in pixels: 140 to 320, 320 to 640 and 200 to 520. |
| `wallpaper` | `{ image, dim, blur, panels }`: a picture behind the window. `image` is a CSS gradient (or several, separated by commas) or an image inside the file (`data:image/…;base64,`, up to 4 MB); links aren't allowed. `dim` mixes in the background color (0 to 90 percent), `blur` is 0 to 60 pixels, and `panels` is how opaque panels are (30 to 100 percent). |
| `bigScreen.colors` | The same keys as `colors`, for big screen only. |
| `bigScreen.background` | What is behind the tiles: `game` (the artwork of the game in focus, over the wallpaper), `wallpaper` or `plain`. |
| `bigScreen.wallpaper` | A wallpaper for big screen, with the same fields as `wallpaper`. Without it, big screen uses the theme's `wallpaper`. |
| `bigScreen.tiles` | `wide` or `square`. |
| `bigScreen.tileSize` | Tile width, 160 to 600 pixels on a 1080p screen. It grows and shrinks with the screen, like `fontSize`. |
| `bigScreen.fontSize` | Text size, 16 to 40 pixels on a 1080p screen. |
| `bigScreen.radius` | Corner radius in big screen, 0 to 40 pixels. |
| `css` | Extra CSS, added after the app's own styles. It may only use `data:` URLs, so a theme can't load anything from the network. |

Values outside these lists are ignored. If a theme still breaks the window, press **Ctrl+Shift+D** to go back to Dark.

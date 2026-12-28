# lwnchr plugins and themes

The default plugin, theme and language gallery for [lwnchr](https://github.com/ChoiceZero/lwnchr), the game and app launcher.

lwnchr lists this gallery under **Settings → Gallery** out of the box. You can add other galleries there by pasting a GitHub repository link, or an https link to any web folder that holds a `gallery.json`.

> [!WARNING]
> **Third-party plugins.** Plugins, themes and language packs that don't ship with lwnchr are made by third parties. The lwnchr developers don't review, control or endorse them, and aren't responsible for any damage, data loss, malware, security problem or legal issue that comes from installing or using them. lwnchr does not endorse piracy: don't use lwnchr or its plugins to get, run or share games or software you have no right to use. Install and use third-party plugins at your own risk.

**[Browse the gallery site](https://choicezero.github.io/lwnchr-plugins/)** and press **Add to lwnchr** on anything you like.

| Folder | Holds |
| --- | --- |
| [plugins](plugins) | Game libraries, achievements, artwork and prices, installed apps. How to write a plugin. |
| [themes](themes) | Colors and layouts. How to make a theme. |
| [bigthemes](bigthemes) | Layouts for big screen. How to make one. |
| [languages](languages) | Translations. How to write a language pack. |
| [site](site) | The gallery site's styles and script. `node scripts/build-site.js` builds it into `_site`, and a workflow publishes it on every push to `main`. |

These plugins, themes and languages also ship inside lwnchr. Installing one from here only matters when this gallery has a newer version.

## Third-party plugins

**Plugins and themes by other people can't be added to this gallery or its site, for legal and safety reasons.** Whoever publishes them here would be responsible if one held malware or a scam, and nobody can check every update of someone else's code.

You are free to run your own gallery or community marketplace, at your own risk and under your own responsibility. lwnchr installs from any gallery, and warns people that it is third-party.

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
  "bigThemes": [
    { "id": "wall", "name": "Wall", "version": "1.0.0", "author": "you", "description": "…", "license": "MIT",
      "repository": "https://github.com/you/your-gallery", "path": "bigthemes/wall.json" }
  ],
  "languages": [
    { "id": "nl", "name": "Nederlands", "version": "1.0.0", "author": "you", "description": "…", "license": "MIT",
      "repository": "https://github.com/you/your-gallery", "path": "languages/nl.json" }
  ]
}
```

- `path` points to the plugin's folder (which holds `plugin.json` and its code) or to the JSON file of the theme, big screen theme or language. A lwnchr up to 1.1.1 ignores `bigThemes`.
- For a GitHub repository, lwnchr reads files from the default branch through `raw.githubusercontent.com`. For any other link, it reads them next to `gallery.json`.
- The fields in `gallery.json` are only for display. On install, lwnchr reads the real `plugin.json` or theme file and checks it.

In this repository, `node scripts/build-gallery.js` rebuilds `gallery.json` from the plugin, theme, big screen theme and language files and checks every one. `node scripts/build-gallery.js --check` fails when `gallery.json` is out of date; CI runs it.

### Install links

A link like this on any web page opens lwnchr and offers to install one item of a gallery:

```
lwnchr://install?kind=plugin&id=my-launcher&gallery=https%3A%2F%2Fgithub.com%2Fyou%2Fyour-gallery
```

- `kind` is `plugin`, `theme`, `big` (a big screen theme) or `lang`. `id` is the entry's `id` in `gallery.json`.
- `gallery` is the gallery's address, URL-encoded. Without it, the link means this gallery.
- lwnchr shows the item, its source and the access it asks for, and installs nothing until the user confirms. For any other gallery it adds a third-party warning.
- GitHub removes `lwnchr://` links from READMEs, so put them on a web page of your own.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).

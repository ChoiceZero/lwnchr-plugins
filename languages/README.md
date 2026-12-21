# Languages

The language packs in lwnchr's default gallery.

| Language | |
| --- | --- |
| [Français](fr.json) | French |
| [Deutsch](de.json) | German |
| [Português](pt.json) | Portuguese |
| [Italiano](it.json) | Italian |

## Write a language pack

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

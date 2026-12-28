# Shattered Moon 

How the site is built, how to add and edit pages, and the quirks worth knowing before you touch anything.


- For starters, this is a static site (or SPA) composed by plain HTML, CSS and JavaScript.
- There is one HTML file ([index.html](../index.html)). Every "page" is HTML swapped into `<main id="app">`.
- Every page is listed once in [data/pages.json](../data/pages.json). The router, the sidebar, the hub pages, search and keyword links all read that one list.
- Pages are picked by the URL hash: `#factions` shows the Factions page and `#home` the home page. A hash that doesn't match a page shows Home.
- Long text lives in Markdown files under [content/](../content/). The page fetches the file and turns it into HTML with [marked](https://marked.js.org/), which loads from a CDN.

## Running it locally

Opening `index.html` by double-clicking doesn't work: the site loads `data/pages.json` with `fetch()`, which browsers block on `file://` URLs. Serve the folder instead:

```sh
npx serve .
```

Then open the address it prints. The VS Code "Live Server" extension works too.

## Folder layout

```
index.html - The only HTML page: the empty sidebar, search, <main id="app">, loader.js and script.js

data/pages.json - The list of every page: route, title, where it sits, what it shows

script.js - Reads pages.json, builds the sidebar and hub pages, router, keyword links, search, map zoom, copy rules

loader.js - loadMd(): fetch a Markdown file, turn it into HTML and clean it

styles/ - One CSS file per part of the site

pages/ - JS for the pages that aren't plain Markdown (home, lore, timeline, arc 0, Echo of Miralen, Entity Log, the Voidsworn)
content/ - Markdown text that the pages load
  lore/  arcs/arc0/  about/roleplay/  about/character-creation/
maps/
  src/miralen.js - Maps page shell and the legacy map's clickable locations
  src/test.js - The current interactive Miralen map (I will change the name one day. maybe)
  png/ - Map images
img/ - Icon and other images
docs/- This file
```

## How a page gets on screen

1. The browser loads `index.html`, which loads `marked`, `loader.js` and `script.js`.
2. `script.js` fetches `data/pages.json`, builds the sidebar from it, then loads every JS file named in a `script` field (each once, in order, with `?v=` set to the list's `version`).
3. On page load and on every hash change, `router()` runs:
   - It reads the hash (`#factions` becomes `factions`) and finds that route in the list. A route that isn't there shows Home.
   - It renders the page (see [Kinds of pages](#kinds-of-pages)). If that throws, it shows "This page could not be loaded" instead of leaving the old page up.
   - If you clicked somewhere else while a slow page was loading, the slow page is thrown away, so you always land on the last thing you clicked.
   - It puts the HTML into `#app`, adds keyword links, highlights the sidebar link, runs any `after` functions, and fires `routeRendered`.
   - Pages that need JavaScript after they appear (the Arc 0 accordions, the timeline, the interactive map) listen for that event. Every listener runs on every page, so each one has to return early when its page isn't on screen.

## Adding a page

Say you want a new page called **Example** under Character Creation, with its text in Markdown.

**1. Write the content.** Create `content/about/character-creation/example.md`. Normal Markdown works: headings, lists, bold, links, tables. Tables are automatically wrapped so they scroll sideways on phones.

**2. Add one entry to [data/pages.json](../data/pages.json)**, in the place you want it to appear in the sidebar and the hub:

```json
{
  "route": "example",
  "title": "Example",
  "parent": "character-creation",
  "sidebar": true,
  "md": "content/about/character-creation/example.md"
}
```

That's it. The page gets the "← Back to Character Creation" link, a row on the Character Creation hub, a sidebar link, and a place in search.

**3. Raise `version`** at the top of `pages.json` if you also changed any JS file, so browsers fetch the new one.

**4. Check it** at `#example`.

### Page fields

| Field | What it does |
|---|---|
| `route` | The hash, `#example`. Lowercase letters, numbers and dashes only. |
| `title` | The full name, used in search and as the hub/sidebar text. |
| `label` | Optional shorter name for the sidebar and hub rows (Factions uses "Wardens" for "The Wardens"). |
| `parent` | The route of the page above it. Gives the back link and puts it on that hub. |
| `sidebar` | `true` to show it in the sidebar, nested under its parent. |
| `md` | A Markdown file (or a list of them, shown one after the other). |
| `split` | With `md`: `true` splits the page into separate cards at each `---`. Soul Splinters uses it. |
| `original` | A link for the "View Original" button under the page. Must start with `https://`. |
| `hub` | `true` makes it a list of its children. If the children have a `group`, they're shown in groups with a big title, like Factions. |
| `group` | Which group the page sits in on its parent's hub. |
| `render` | For JS pages: the name of the function or string that makes the page, such as `homePage`. |
| `script` | For JS pages: the file (or list of files) that defines `render`. |
| `after` | Function names to run after the page is on screen. Maps uses it for `initMap` and `initTestMap`. |
| `keywords` | Words that link to this page from other pages (see [Keyword links](#keyword-links)). |
| `copy` | `true` lets people copy text on this page (see [Copy protection](#copy-protection)). |
| `search` | `false` hides the page from search. |

## Kinds of pages

| Kind | Example | How it works |
|---|---|---|
| Markdown page | Terrains, the faction pages | An entry with `md`. No JS needed. |
| Hub / list page | About, Roleplay, Factions, Archives | An entry with `hub: true`. The rows come from the pages that have it as `parent`. |
| Several Markdown files on one page | [lore.js](../pages/lore/lore.js) | JS page: `Promise.all` over several `loadMd()` calls, one card each |
| HTML written in JS | [echo-miralen.js](../pages/archives/echo-miralen.js), [entity-log.js](../pages/archives/entity-log.js) | JS page: the page is a template string, with no Markdown file |
| Data-driven | [arc0.js](../pages/arcs/arc0.js), [timeline.js](../pages/lore/timeline.js) | JS page: an array of entries is turned into HTML. Behaviour is attached on `routeRendered` |
| Map | [miralen.js](../maps/src/miralen.js), [test.js](../maps/src/test.js) | See [Maps](#maps) |

A JS page is an entry with `render` and `script`. The `render` value can be a plain string (`const fooPage = \`...\``), a function, or an `async` function.

The Echo of Miralen and Entity Log card grids are still written by hand in their JS files. A new issue or entity needs its card added there, plus its own entry in `pages.json`.

### Adding an arc

[arc0.js](../pages/arcs/arc0.js) holds a list of threads (`title` plus the Markdown `file`), a summary file, and the page function that builds the accordion. For a new arc:
1. Copy `arc0.js` to `arc1.js`.
2. Rename `arc0Threads` and `arc0Page`.
3. Point the files at `content/arcs/arc1/`.
4. Add an entry with `"parent": "arcs"`, `"render": "arc1Page"` and `"script": "pages/arcs/arc1.js"`. It shows up on the Arcs & Events hub by itself.

The accordion code listens for `routeRendered`. Check that the copy doesn't attach its listeners twice on the same page, for example by checking the route inside the listener.

## Editing content

- **Text changes:** edit the `.md` file in `content/`. No code change is needed.
- **Links between pages:** use the hash, as in `[Factions](#factions)`.
- **Tables:** standard Markdown tables. They get a scroll wrapper automatically.
- **Pages without a Markdown file** (Echo of Miralen issues, Entity Log entries, the timeline, map location text) keep their text inside the JS file. Edit it there, and mind the backticks: a stray `` ` `` ends the template string.

## Navigation

**Sidebar.** It is built from the pages with `"sidebar": true` in `pages.json`, nested by `parent`. Nothing in `index.html` needs changing.
- `setActive('route')` highlights the link and closes the menu after 300 ms.
- `.submenu` groups a parent link with its `.submenu-items`.
- A submenu inside another submenu (Roleplay and Character Creation today) is a nested submenu. The first tap opens it, and after that the `>` area on the right (the last 40px) toggles it. See `toggleSubmenu` and the click handler near the end of [script.js](../script.js).

**Top bar.** The burger and search icon are fixed in the corners.
- On screens up to 768px wide, a blurred `.mobile-bar` sits behind them, and search opens as a full-width panel under the bar.
- Opening the menu closes search and the other way round. Escape closes both, and tapping the dark `#backdrop` closes the menu.
- This copies the behaviour of the Shattered Moon Decoder site.

## Search

`handleSearch()` in [script.js](../script.js) runs on every change to the search box (the `input` event, which Android keyboards fire reliably):
1. On the first search, `getSearchTexts()` renders every page in `pages.json` once (fetching its Markdown) and keeps its plain text. Later searches reuse that text, so after the first one they're instant. Because it's cached, edits to content show up in search only after a reload.
2. It keeps pages containing the query, sorted by how many times it appears, with a short snippet. If you type faster than results arrive, only the latest query's results are shown.
3. Clicking a result (or pressing Enter for the first one) opens the page. Once the page has finished rendering (`routeRendered`), it highlights the matches and scrolls to the first one.

Every page in `pages.json` is searchable unless it has `"search": false`. There's no second list to keep in step anymore.

What search sees is only the text a page renders. Map pop-up text (the `lore` of map locations) only appears after a click, so it isn't searchable.

Building the search text renders every page, so page functions should only return HTML. They shouldn't change global state, because search runs them in the background.

## Keyword links

Words listed in a page's `keywords` become links to that page on every other page. Soul Splinters has `"keywords": ["soul splinter", "splinter"]`, so "splinter" elsewhere links to `#splinters`.

The rules, so it doesn't turn pages into a sea of links:
- Only the **first** mention of each page is linked, once per page you're reading.
- A page never links to itself.
- Nothing inside headings, existing links, buttons or code is touched.
- The longest phrase wins, so "soul splinter" is linked as one link, not "soul" plus a nested "splinter".
- A plain plural counts: "splinters" links too.
- Matching ignores capitals but keeps the text as written.

Keep keywords specific. A common word like "found" would link half the site, which is why the entity "found" has no keyword.

To stop links inside one block, give it the class `no-keywords`.

## Maps

The Maps page ([miralen.js](../maps/src/miralen.js)) has two views, switched by `showMap()`:

- **Miralen (current):** built in [test.js](../maps/src/test.js).
  - Islands and regions are polygons of points (`pt(x, y)`).
  - Settlements and points of interest are drawn as markers, and clicking one opens `#testMapModal`.
  - It has its own zoom buttons and pan/zoom (`testMapZoom`, `initTestMap`).
- **Legacy:** a PNG (`maps/png/miralen_legacy.png`).
  - Clickable spots come from `mapLocations` in `miralen.js`. Each spot has `x`/`y` as percentages of the image, `lore` HTML, and optional `links` to other pages.
  - A click within 3% of a spot opens `#mapModal`. `initMap()` in `script.js` handles the click, plus pinch-zoom and panning on touch screens.

To add a legacy location, click the spot to find its percentages, then add an entry to `mapLocations`.

## Styling

- Styles are split by part of the site in [styles/](../styles/). Colours are CSS variables at the top of [base.css](../styles/base.css) (`--accent-purple`, `--accent-cyan`, `--accent-red`, `--bg-*`, `--text-*`). Change them there, not in individual rules.
- Mobile rules use `@media (max-width: 768px)`, plus a few at 600px and 480px. The top bar's mobile rules are the last block in the file.
- Some pages, mainly the maps and the entity terminal cards, use inline `style="..."` attributes in their JS. Look there if a rule in `styles/` seems to have no effect.

## Copy protection

One copy handler in [script.js](../script.js) does both jobs:
- On a page without `"copy": true`, copying 10 or more characters replaces the clipboard with a protection notice. This applies everywhere on the page, tables included. Progression, Roleplay Rewards, Terrains and Team Creation allow copying today. To allow it on another page, add `"copy": true` to its entry. The check uses the page you're on when you copy.
- On a page that allows copying, a table selection is locked to the column it started in, and copying gives just that column's cells, one per line.

## Markdown is cleaned

`loadMd()` in [loader.js](../loader.js) cleans every Markdown page after turning it into HTML, so text that comes from outside (for example posted by a bot) can't run code on the site:
- `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, forms, buttons and `<svg>` are removed.
- `onclick`, `onerror` and every other `on...` attribute are removed. Links to other pages still work, because the hash does the navigating.
- `javascript:`, `data:` and `vbscript:` links become `#`.
- Links that open in a new tab get `rel="noopener"`.
- Normal HTML used in the Markdown files (`<div class="team-row">`, `<details>`, `<br>`, tables, `style="..."`) is kept.

JS pages aren't cleaned. They're written by hand and trusted.

## Caching after changes

Browsers, phones especially, keep old copies of files.
- CSS files are loaded with `?v=` in `index.html`, and so are `loader.js` and `script.js`. **Raise the number whenever you change that file.**
- Page JS files get `?v=` from `version` in `pages.json`. Raise it when you change any of them.
- `pages.json` and the Markdown files are always fetched fresh, so text edits show up straight away.

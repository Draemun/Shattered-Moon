# Shattered Moon 

How the site is built, how to add and edit pages, and the quirks worth knowing before you touch anything.


- For starters, this is a static site (or SPA) composed by plain HTML, CSS and JavaScript.
- There is one HTML file ([index.html](../index.html)). Every "page" is a JavaScript function or string that returns HTML, swapped into `<main id="app">`.
- Pages are picked by the URL hash: `#factions` shows the Factions page and `#home` the home page. A hash that doesn't match a page shows Home.
- Long text lives in Markdown files under [content/](../content/). The page fetches the file and turns it into HTML with [marked](https://marked.js.org/), which loads from a CDN.

## Running it locally

Opening `index.html` by double-clicking mostly works, but pages that load Markdown use `fetch()`, which browsers often block on `file://` URLs. Serve the folder instead:

```sh
npx serve .
```

Then open the address it prints. The VS Code "Live Server" extension works too.

## Folder layout

```
index.html - The only HTML page: sidebar, search, <main id="app">, and every <script> tag

script.js - Router, page registry, search, sidebar/menu, map zoom, table copy helpers

loader.js - loadMd() and mdPage(): fetch a Markdown file and turn it into HTML

styles.css - All styles (one file, but eventually I want to break it into more)

pages/ - One JS file per page or group of pages, mirroring the sidebar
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

1. The browser loads `index.html`, which loads `marked`, then every file in `pages/` and `maps/src/`, then `loader.js`, then `script.js`. `script.js` refers to the page functions by name, so they must already be loaded.
2. On page load and on every hash change, `router()` in [script.js](../script.js) runs:
   - It reads the hash (`#factions` becomes `factions`) and looks it up in the `pages` object.
   - If the entry is a function, it calls it and waits for it, since many pages are `async` because they fetch Markdown. If it's a string, it uses the string as is.
   - It puts the resulting HTML into `#app`, highlights the matching sidebar link, and scrolls to the top.
   - It fires a `routeRendered` event. Pages that need JavaScript after they appear (the Arc 0 accordions, the timeline, the interactive map) listen for that event.

## Adding a page

Say you want a new page called **Example** under Character Creation, with its text in Markdown.

**1. Write the content.** Create `content/about/character-creation/example.md`. Normal Markdown works: headings, lists, bold, links, tables. Tables are automatically wrapped so they scroll sideways on phones.

**2. Write the page function.** Create `pages/about/character-creation/example.js`:

```js
async function examplePage() {
  const content = await loadMd('content/about/character-creation/example.md')
  return `<div class="container"><div class="arc-back"><a href="#character-creation" onclick="setActive('character-creation')">← Back to Character Creation</a></div><section class="lore-content-section">${content}</section></div>`
}
```

This is the same shape as most pages, such as [terrains.js](../pages/about/roleplay/terrains.js).
- `.container` centres the page and leaves room for the mobile top bar.
- `.lore-content-section` is the dark card that styles headings, lists and tables.
- `.arc-back` is the " Back to ..." link.

**3. Load the script.** In [index.html](../index.html), add it with the other page scripts, **before** `loader.js` and `script.js`:

```html
<script src="pages/about/character-creation/example.js"></script>
```

**4. Register the route.** In [script.js](../script.js), add it to the `pages` object. The key is the hash:

```js
example: examplePage,
```

Keys with dashes need quotes: `'soul-bloodexamplelines': soulExamplePage`.

**5. Make it searchable.** In the same file, add it to `pageIndex`. Search only looks at pages listed there:

```js
'example': { title: 'example', content: examplePage },
```

**6. Link to it.** Do either or both:
- **Sidebar:** add a link in `index.html` under the right `.submenu-items`:
  ```html
  <a href="#example" onclick="setActive('example')" data-page="example">Example</a>
  ```
  `data-page` must match the route key, because that's how the sidebar knows which link to highlight.
- **Hub page:** add a card or row to the page that lists its siblings. For Character Creation, that's `characterCreationPage` in [about.js](../pages/about/about.js).

**7. Check it** at `#example`. Reload with the cache cleared if something looks stale (see [Caching](#caching-after-changes)).

### Checklist

| Step | File | Needed? |
|---|---|---|
| Markdown content | `content/...md` | Only for Markdown pages |
| Page function | `pages/...js` | Yes |
| `<script>` tag | `index.html` | Yes |
| `pages` entry | `script.js` | Yes |
| `pageIndex` entry | `script.js` | To appear in search |
| Sidebar link | `index.html` | Optional |
| Hub page card | the parent page's JS | Optional |

## Kinds of pages

The site mixes a few styles. Copy whichever is closest to what you need.

| Kind | Example | How it works |
|---|---|---|
| Markdown page | [terrains.js](../pages/about/roleplay/terrains.js), the faction pages in [factions.js](../pages/about/character-creation/factions.js) | `async` function, `loadMd()` one file, wrap it |
| Several Markdown files on one page | [lore.js](../pages/lore/lore.js) | `Promise.all` over several `loadMd()` calls, one card each |
| Hub / list page | `factionsPage` in [factions.js](../pages/about/character-creation/factions.js), [about.js](../pages/about/about.js) | Plain HTML of `.faction-row` or `.category-card` links |
| HTML written in JS | [echo-miralen.js](../pages/archives/echo-miralen.js), [entity-log.js](../pages/archives/entity-log.js) | The page is a template string, with no Markdown file |
| Data-driven | [arc0.js](../pages/arcs/arc0.js), [timeline.js](../pages/lore/timeline.js) | An array of entries is turned into HTML. Behaviour is attached on `routeRendered` |
| Map | [miralen.js](../maps/src/miralen.js), [test.js](../maps/src/test.js) | See [Maps](#maps) |

A page can be a plain string (`const fooPage = \`...\``), a function, or an `async` function. The router and search accept all three.

### Adding an arc

[arc0.js](../pages/arcs/arc0.js) holds a list of threads (`title` plus the Markdown `file`), a summary file, and the page function that builds the accordion. For a new arc:
1. Copy `arc0.js` to `arc1.js`.
2. Rename `arc0Threads` and `arc0Page`.
3. Point the files at `content/arcs/arc1/`.
4. Do steps 3 to 6 from [Adding a page](#adding-a-page), and add a card to [arcs.js](../pages/arcs/arcs.js).

The accordion code listens for `routeRendered`. Check that the copy doesn't attach its listeners twice on the same page, for example by checking the route inside the listener.

## Editing content

- **Text changes:** edit the `.md` file in `content/`. No code change is needed.
- **Links between pages:** use the hash, as in `[Factions](#factions)`.
- **Tables:** standard Markdown tables. They get a scroll wrapper automatically.
- **Pages without a Markdown file** (Echo of Miralen issues, Entity Log entries, the timeline, map location text) keep their text inside the JS file. Edit it there, and mind the backticks: a stray `` ` `` ends the template string.

## Navigation

**Sidebar.** The links are written by hand in `index.html`.
- `setActive('route')` highlights the link and closes the menu after 300 ms.
- `.submenu` groups a parent link with its `.submenu-items`.
- Roleplay and Character Creation are nested submenus. The first tap opens them, and after that the `>` area on the right (the last 40px) toggles them. See `toggleSubmenu` and the click handler near the end of [script.js](../script.js).

**Top bar.** The burger and search icon are fixed in the corners.
- On screens up to 768px wide, a blurred `.mobile-bar` sits behind them, and search opens as a full-width panel under the bar.
- Opening the menu closes search and the other way round. Escape closes both, and tapping the dark `#backdrop` closes the menu.
- This copies the behaviour of the Shattered Moon Decoder site.

## Search

`handleSearch()` in [script.js](../script.js) runs on every change to the search box (the `input` event, which Android keyboards fire reliably):
1. On the first search, `getSearchTexts()` renders every page in `pageIndex` once (fetching its Markdown) and keeps its plain text. Later searches reuse that text, so after the first one they're instant. Because it's cached, edits to content show up in search only after a reload.
2. It keeps pages containing the query, sorted by how many times it appears, with a short snippet. If you type faster than results arrive, only the latest query's results are shown.
3. Clicking a result (or pressing Enter for the first one) opens the page. Once the page has finished rendering (`routeRendered`), it highlights the matches and scrolls to the first one.

What search sees is only the text a page renders. Map pop-up text (the `lore` of map locations) only appears after a click, so it isn't searchable.

Search only knows about pages in `pageIndex`. A page that's in `pages` but missing from `pageIndex` won't show up. Right now every page is in both, so keep it that way when adding one.

Building the search text calls every page function, so page functions should only return HTML. They shouldn't change global state, because search runs them in the background.

## Keyword links

`keywordLinks` in [script.js](../script.js) maps words to pages, for example "terrain" to `#terrains`. The idea is to turn those words into links automatically.

**Known issue:** the router calls `linkifyKeywords(document.getElementById('app'))`, but the function expects an HTML string and returns a new string that nothing uses. As written it does nothing, so no automatic keyword links appear. Fixing it means either passing `app.innerHTML` and writing the result back, or rewriting the function to work on the element directly. Be careful with words inside existing links and headings either way.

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

- Everything is in [styles.css](../styles.css). Colours are CSS variables at the top (`--accent-purple`, `--accent-cyan`, `--accent-red`, `--bg-*`, `--text-*`). Change them there, not in individual rules.
- Mobile rules use `@media (max-width: 768px)`, plus a few at 600px and 480px. The top bar's mobile rules are the last block in the file.
- Some pages, mainly the maps and the entity terminal cards, use inline `style="..."` attributes in their JS. Look there if a rule in `styles.css` seems to have no effect.

## Copy protection

Two copy handlers exist:
- In [index.html](../index.html): copying 10 or more characters replaces the clipboard with a protection notice, except on the pages listed in `copyAllowedPages` (currently Progression, Terrains and Team Creation). To allow copying on another page, add its route name to that list. The check uses the page you're on when you copy, so leaving an allowed page turns protection back on.
- In [script.js](../script.js): in tables, a selection is locked to the column it started in, and copying gives just that column's cells, one per line.

`index.html` also contains a hidden block of text aimed at scrapers. It isn't visible to readers.

## Caching after changes

Browsers, phones especially, keep old copies of `styles.css` and `script.js`. `index.html` loads them with a version number (`styles.css?v=11`, `script.js?v=2`). **Raise the number whenever you change that file**, or visitors may keep seeing the old version. Other JS and Markdown files aren't versioned, so a hard refresh (Ctrl+F5) may be needed while testing.

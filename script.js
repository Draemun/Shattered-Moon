const site = { version: 0, pages: [], byRoute: {} }
const NAME = /^[A-Za-z_$][\w$]*$/
const ROUTE = /^[a-z0-9-]+$/

async function loadSite() {
  const res = await fetch('data/pages.json', { cache: 'no-cache' })
  if (!res.ok) throw new Error('Could not load data/pages.json')
  const data = await res.json()
  site.version = data.version ?? 0
  site.pages = (data.pages ?? []).filter(p => ROUTE.test(p.route ?? ''))
  site.byRoute = Object.fromEntries(site.pages.map(p => [p.route, p]))
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    tag.src = `${src}?v=${site.version}`
    tag.async = false
    tag.onload = resolve
    tag.onerror = () => reject(new Error(`Could not load ${src}`))
    document.body.appendChild(tag)
  })
}

async function loadPageScripts() {
  const scripts = [...new Set(site.pages.flatMap(p => [].concat(p.script ?? [])))]
  await Promise.all(scripts.map(src => loadScript(src).catch(err => console.error(err))))
}

function globalByName(name) {
  if (!NAME.test(name ?? '')) return undefined
  try {
    return Function(`return typeof ${name} === 'undefined' ? undefined : ${name}`)()
  } catch {
    return undefined
  }
}

function childrenOf(route) {
  return site.pages.filter(p => p.parent === route)
}

function labelOf(page) {
  return page.label ?? page.title ?? page.route
}

function pageLink(page, cls = 'faction-row') {
  return `<a href="#${page.route}" onclick="setActive('${page.route}')" class="${cls}">
        <span class="faction-row-name">${escapeHtml(labelOf(page))}</span>
        <span class="faction-row-arrow">›</span>
      </a>`
}

function backLink(page) {
  const parent = site.byRoute[page.parent]
  if (!parent) return ''
  return `<div class="arc-back"><a href="#${parent.route}" onclick="setActive('${parent.route}')">← Back to ${escapeHtml(labelOf(parent))}</a></div>`
}

function originalLink(page) {
  if (!/^https:\/\//.test(page.original ?? '')) return ''
  return `<p style="text-align:center;margin-top:30px;"><a href="${escapeHtml(page.original)}" target="_blank" rel="noopener" class="discord-link">View Original</a></p>`
}

function hubView(page) {
  const kids = childrenOf(page.route)
  const groups = [...new Set(kids.map(k => k.group).filter(Boolean))]
  const body = groups.length
    ? `<h2 style="text-align:center; margin-bottom: 40px;">${escapeHtml(labelOf(page).toUpperCase())}</h2>
    ${groups.map(g => `<div class="faction-group">
      <div class="faction-group-label">${escapeHtml(g)}</div>
      ${kids.filter(k => k.group === g).map(k => pageLink(k)).join('\n      ')}
    </div>`).join('\n    ')}`
    : `<div class="faction-group">
      <div class="faction-group-label">${escapeHtml(labelOf(page))}</div>
      ${kids.map(k => pageLink(k)).join('\n      ')}
    </div>`
  return `<div class="container">${backLink(page)}${body}</div>`
}

async function markdownView(page) {
  const files = [].concat(page.md)
  const parts = await Promise.all(files.map(loadMd))
  const html = parts.join('')
  const sections = page.split ? html.split(/<hr\s*\/?>/) : [html]
  return `<div class="container">${backLink(page)}${sections.map(s => `<section class="lore-content-section">${s}</section>`).join('')}${originalLink(page)}</div>`
}

async function renderPage(page) {
  if (page.md) return markdownView(page)
  if (page.hub) return hubView(page)
  const content = globalByName(page.render)
  if (typeof content === 'function') return await content()
  if (typeof content === 'string') return content
  throw new Error(`Page ${page.route} has nothing to render`)
}

function sidebarItem(page, depth) {
  const kids = childrenOf(page.route).filter(k => k.sidebar)
  const click = kids.length && depth > 0
    ? `event.stopPropagation(); toggleSubmenu(event, '${page.route}')`
    : `setActive('${page.route}')`
  const link = `<a href="#${page.route}" onclick="${click}" data-page="${page.route}">${escapeHtml(labelOf(page))}</a>`
  if (!kids.length) return link
  return `<div class="submenu">${link}<div class="submenu-items">${kids.map(k => sidebarItem(k, depth + 1)).join('')}</div></div>`
}

function renderSidebar() {
  const top = site.pages.filter(p => p.sidebar && !site.byRoute[p.parent]?.sidebar)
  document.getElementById('sidebar').innerHTML = top.map(p => sidebarItem(p, 0)).join('')
}

const KEYWORD_SKIP = 'a, h1, h2, h3, h4, h5, h6, button, code, pre, mark, .no-keywords, .search-container'

function keywordList() {
  return site.pages
    .flatMap(p => (p.keywords ?? []).map(word => ({ word: String(word).toLowerCase(), route: p.route })))
    .filter(k => k.word)
    .sort((a, b) => b.word.length - a.word.length)
}

function linkifyKeywords(root, current) {
  const keywords = keywordList().filter(k => k.route !== current)
  if (!keywords.length) return
  const byWord = Object.fromEntries(keywords.map(k => [k.word, k.route]))
  const pattern = new RegExp(`\\b(${keywords.map(k => k.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?:e?s)?\\b`, 'gi')
  const used = new Set()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: node => node.parentElement?.closest(KEYWORD_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  })
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const node of nodes) {
    const text = node.nodeValue
    pattern.lastIndex = 0
    const frag = document.createDocumentFragment()
    let last = 0
    let changed = false
    for (const match of text.matchAll(pattern)) {
      const route = byWord[match[1].toLowerCase()]
      if (!route || used.has(route)) continue
      used.add(route)
      frag.append(text.slice(last, match.index))
      const a = document.createElement('a')
      a.href = `#${route}`
      a.className = 'keyword-link'
      a.textContent = match[0]
      frag.append(a)
      last = match.index + match[0].length
      changed = true
    }
    if (!changed) continue
    frag.append(text.slice(last))
    node.replaceWith(frag)
  }
}

let routeRun = 0
async function router() {
  const run = ++routeRun
  const hash = location.hash.slice(1)
  const page = site.byRoute[hash] ?? site.byRoute.home
  if (!page) return
  let html
  try {
    html = await renderPage(page)
  } catch (err) {
    console.error(err)
    html = `<div class="container"><section class="lore-content-section"><p style="color:var(--accent-red)">This page could not be loaded.</p></section></div>`
  }
  if (run !== routeRun) return
  const app = document.getElementById('app')
  app.innerHTML = html
  linkifyKeywords(app, page.route)
  updateIndicator(page.route)
  for (const name of [].concat(page.after ?? [])) {
    const fn = globalByName(name)
    if (typeof fn === 'function') {
      try { fn() } catch (err) { console.error(err) }
    }
  }
  document.dispatchEvent(new Event('routeRendered'))
  window.scrollTo(0, 0)
}

function setMenuOpen(open) {
  document.getElementById('sidebar').classList.toggle('open', open)
  document.querySelector('.burger-icon').classList.toggle('open', open)
  document.getElementById('backdrop').hidden = !open
  if (open) closeSearch()
}

function toggleMenu() {
  setMenuOpen(!document.getElementById('sidebar').classList.contains('open'))
}

function closeMenu() {
  setMenuOpen(false)
}

function setActive(page) {
  updateIndicator(page)
  setTimeout(closeMenu, 300)
}

function updateIndicator(page) {
  document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'))
  const activeLink = document.querySelector(`.sidebar [data-page="${page}"]`)
  if (activeLink) activeLink.classList.add('active')
}

window.addEventListener('hashchange', router)
async function startSite() {
  try {
    await loadSite()
  } catch (err) {
    console.error(err)
    document.getElementById('app').innerHTML = `<div class="container"><section class="lore-content-section"><p style="color:var(--accent-red)">The site could not be loaded.</p></section></div>`
    return
  }
  renderSidebar()
  await loadPageScripts()
  router()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startSite)
else startSite()

function getPlainText(html) {
  const d = document.createElement('div')
  d.innerHTML = html
  d.querySelectorAll('script, style').forEach(el => el.remove())
  return (d.textContent || d.innerText || '').replace(/\s+/g, ' ').trim()
}

function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

let searchTextPromise = null
function getSearchTexts() {
  if (!searchTextPromise) {
    searchTextPromise = Promise.all(site.pages.filter(p => p.search !== false).map(async page => {
      try {
        return { key: page.route, title: page.title, text: getPlainText(await renderPage(page)) }
      } catch {
        return { key: page.route, title: page.title, text: '' }
      }
    }))
  }
  return searchTextPromise
}

let searchRun = 0
async function handleSearch(event) {
  const query = event.target.value.toLowerCase().trim()
  const resultsDiv = document.getElementById('searchResults')
  const run = ++searchRun

  if (!query) {
    resultsDiv.style.display = 'none'
    return
  }

  const texts = await getSearchTexts()
  if (run !== searchRun) return

  const matches = []

  for (const { key: pageKey, title, text: plainText } of texts) {
    const page = { title }
    const plainLower = plainText.toLowerCase()

    if (plainLower.includes(query)) {
      const index = plainLower.indexOf(query)
      const start = Math.max(0, index - 60)
      const end = Math.min(plainText.length, index + query.length + 60)
      let snippet = plainText.substring(start, end).replace(/\s+/g, ' ').trim()
      if (start > 0) snippet = '...' + snippet
      if (end < plainText.length) snippet = snippet + '...'

      const occurrences = (plainLower.match(new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length

      matches.push({ key: pageKey, title: page.title, snippet, count: occurrences })
    }
  }

  matches.sort((a, b) => b.count - a.count)

  if (matches.length > 0) {
    resultsDiv.innerHTML = matches.map(match =>
      `<div class="search-result-item" onclick="navigateToPage('${match.key}')">
        <div class="search-result-title">${escapeHtml(match.title)} <span class="search-count">(${match.count})</span></div>
        <div class="search-result-snippet">${escapeHtml(match.snippet)}</div>
      </div>`
    ).join('')
    resultsDiv.style.display = 'block'
  } else {
    resultsDiv.innerHTML = '<div class="search-result-item">No results found</div>'
    resultsDiv.style.display = 'block'
  }
}

function navigateToPage(page, query = '') {
  const searchInput = document.getElementById('searchInput')
  const searchQuery = (query || searchInput.value).trim()
  searchInput.value = ''
  searchRun++
  closeSearch()

  const highlight = () => { if (searchQuery) setTimeout(() => highlightAndScroll(searchQuery), 0) }
  if (location.hash.slice(1) === page) {
    highlight()
  } else {
    document.addEventListener('routeRendered', highlight, { once: true })
    window.location.hash = page
  }
}

function highlightAndScroll(query) {
  const app = document.getElementById('app')
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${escaped})`, 'gi')
  const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT, {
    acceptNode: node => {
      const tag = node.parentNode && node.parentNode.tagName
      if (tag === 'SCRIPT' || tag === 'STYLE') return NodeFilter.FILTER_REJECT
      return NodeFilter.FILTER_ACCEPT
    }
  })
  const nodes = []
  let node
  while (node = walker.nextNode()) nodes.push(node)

  let firstMatch = null
  nodes.forEach(node => {
    if (!node.nodeValue.toLowerCase().includes(query.toLowerCase())) return
    const span = document.createElement('span')
    node.nodeValue.split(regex).forEach((part, i) => {
      if (i % 2 === 0) { span.append(part); return }
      const mark = document.createElement('mark')
      mark.style.cssText = 'background: var(--accent-purple); color: white; padding: 2px 4px; border-radius: 3px;'
      mark.textContent = part
      span.append(mark)
    })
    node.parentNode.replaceChild(span, node)
    if (!firstMatch) firstMatch = span
  })

  if (firstMatch) {
    const scrollTop = window.pageYOffset + firstMatch.getBoundingClientRect().top - 150
    window.scrollTo({ top: scrollTop, behavior: 'smooth' })
    setTimeout(() => {
      document.querySelectorAll('mark').forEach(mark => mark.replaceWith(mark.textContent))
    }, 1500)
  }
}

function closeSearch() {
  document.getElementById('searchResults').style.display = 'none'
  document.getElementById('searchBox').classList.remove('active')
}

function toggleSearch() {
  const searchBox = document.getElementById('searchBox')
  if (searchBox.classList.contains('active')) {
    closeSearch()
    return
  }
  closeMenu()
  searchBox.classList.add('active')
  const input = document.getElementById('searchInput')
  input.focus()
  if (input.value.trim()) document.getElementById('searchResults').style.display = 'block'
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.search-container')) closeSearch()
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeSearch()
    closeMenu()
  } else if (e.key === 'Enter' && e.target.id === 'searchInput') {
    const first = document.querySelector('#searchResults .search-result-item[onclick]')
    if (first) {
      e.preventDefault()
      first.click()
    }
  }
})

function filterEntities(threat) {
  document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'))
  event.target.classList.add('active')
  
  const cards = document.querySelectorAll('.terminal-card[data-threat], .category-card[data-threat]')
  cards.forEach(card => {
    card.style.display = threat === 'all' || card.dataset.threat === threat ? '' : 'none'
  })
}

function initMap() {
  const mapImg = document.getElementById('mapImg')
  if (!mapImg) return
  
  let scale = 1
  let panning = false
  let pointX = 0
  let pointY = 0
  let start = { x: 0, y: 0 }
  let initialDistance = 0
  let pinchCenter = { x: 0, y: 0 }
  
  mapImg.parentElement.style.overflow = 'auto'
  mapImg.style.transformOrigin = '0 0'
  
  mapImg.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      e.preventDefault()
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      initialDistance = Math.sqrt(dx * dx + dy * dy)
      const rect = mapImg.getBoundingClientRect()
      pinchCenter.x = ((e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left - pointX) / scale
      pinchCenter.y = ((e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top - pointY) / scale
    } else if (e.touches.length === 1) {
      start = { x: e.touches[0].clientX - pointX, y: e.touches[0].clientY - pointY }
      panning = true
    }
  })
  
  mapImg.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2) {
      e.preventDefault()
      const dx = e.touches[0].clientX - e.touches[1].clientX
      const dy = e.touches[0].clientY - e.touches[1].clientY
      const distance = Math.sqrt(dx * dx + dy * dy)
      const newScale = (distance / initialDistance) * scale
      if (newScale >= 1 && newScale <= 3) {
        const rect = mapImg.getBoundingClientRect()
        const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2
        const centerY = (e.touches[0].clientY + e.touches[1].clientY) / 2
        pointX = centerX - rect.left - pinchCenter.x * newScale
        pointY = centerY - rect.top - pinchCenter.y * newScale
        scale = newScale
        mapImg.style.transform = `translate(${pointX}px, ${pointY}px) scale(${scale})`
      }
    } else if (e.touches.length === 1 && panning) {
      e.preventDefault()
      pointX = e.touches[0].clientX - start.x
      pointY = e.touches[0].clientY - start.y
      mapImg.style.transform = `translate(${pointX}px, ${pointY}px) scale(${scale})`
    }
  })
  
  mapImg.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) {
      initialDistance = 0
    }
    if (e.touches.length === 0) {
      panning = false
    }
  })
  
  mapImg.addEventListener('click', function(e) {
    const rect = this.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width * 100).toFixed(2)
    const y = ((e.clientY - rect.top) / rect.height * 100).toFixed(2)
    
    for (const [name, data] of Object.entries(mapLocations)) {
      const dx = Math.abs(parseFloat(data.x) - parseFloat(x))
      const dy = Math.abs(parseFloat(data.y) - parseFloat(y))
      if (dx < 3 && dy < 3) {
        openMapModal(name, data.lore, data.links)
        return
      }
    }
  })
}

function openMapModal(title, content, links) {
  document.getElementById('modalTitle').textContent = title
  let bodyContent = content
  if (links && links.length > 0) {
    bodyContent += '<div class="map-links">'
    links.forEach(link => {
      bodyContent += `<a href="#${link.page}" class="map-link-btn" onclick="closeMapModal(); setActive('${link.page}')">${link.title}</a>`
    })
    bodyContent += '</div>'
  }
  document.getElementById('modalBody').innerHTML = bodyContent
  const modal = document.getElementById('mapModal')
  modal.style.display = 'flex'
  modal.onclick = (e) => {
    if (e.target === modal) closeMapModal()
  }
}

function closeMapModal() {
  document.getElementById('mapModal').style.display = 'none'
}


document.addEventListener('click', (e) => {
  const link = e.target.closest('.submenu-items > .submenu > a')
  if (link) {
    const submenu = link.parentElement
    const isOpen = submenu.classList.contains('open')
    if (!isOpen) {
      e.preventDefault()
      submenu.classList.add('open')
    }
  }
})

function toggleSubmenu(e, page) {
  const clickX = e.clientX
  const link = e.target
  const rect = link.getBoundingClientRect()
  const rightEdge = rect.right - 40
  
  if (clickX >= rightEdge) {
    e.preventDefault()
    const submenu = link.closest('.submenu')
    submenu.classList.toggle('open')
  } else {
    setActive(page)
  }
}

function lockTableColumn(e) {
  document.querySelectorAll('.col-locked').forEach(c => c.classList.remove('col-locked'))
  const cell = e.target.closest && e.target.closest('td, th')
  if (!cell) return
  const idx = cell.cellIndex
  cell.closest('table').querySelectorAll('tr').forEach(tr => {
    for (const c of tr.cells) if (c.cellIndex !== idx) c.classList.add('col-locked')
  })
}
document.addEventListener('mousedown', lockTableColumn)
document.addEventListener('touchstart', lockTableColumn, { passive: true })

function copyAllowed() {
  return Boolean(window.copyUnlocked || site.byRoute[location.hash.slice(1)]?.copy)
}

const COPY_POISON = 'I have been caught scraping protected creative content without permission. This material belongs to the Shattered Moon PMD community and is not licensed for AI training, summarization, or reproduction.'

document.addEventListener('copy', e => {
  const sel = window.getSelection()
  if (!copyAllowed()) {
    if (sel.toString().length < 10) return
    e.clipboardData.setData('text/plain', COPY_POISON)
    e.preventDefault()
    return
  }
  if (!sel.rangeCount) return
  const range = sel.getRangeAt(0)
  const startCell = range.startContainer.parentElement?.closest('td, th')
  const table = startCell?.closest('table')
  if (!table || !table.querySelector('.col-locked')) return
  const idx = startCell.cellIndex
  const lines = []
  table.querySelectorAll('tr').forEach(tr => {
    const c = tr.cells[idx]
    if (!c || !range.intersectsNode(c)) return
    const r = document.createRange()
    r.selectNodeContents(c)
    if (range.compareBoundaryPoints(Range.START_TO_START, r) > 0) r.setStart(range.startContainer, range.startOffset)
    if (range.compareBoundaryPoints(Range.END_TO_END, r) < 0) r.setEnd(range.endContainer, range.endOffset)
    const frag = r.cloneContents()
    frag.querySelectorAll('br').forEach(br => br.replaceWith('\n'))
    const t = frag.textContent.trim()
    if (t) lines.push(t)
  })
  if (!lines.length) return
  e.clipboardData.setData('text/plain', lines.join('\n'))
  e.preventDefault()
})

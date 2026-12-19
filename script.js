const pages = {
  home: homePage,
  lore: lorePage,
  timeline: timelinePage,
  maps: mapsPage,
  arcs: arcsPage,
  arc0: arc0Page,
  archives: archivesPage,
  'echo-miralen': echoMiralenPage,
  'echo-issue-21': echoIssue21Page,
  'echo-issue-26': echoIssue26Page,
  'echo-issue-27': echoIssue27Page,
  'echo-issue-34': echoIssue34Page,
  'echo-issue-35': echoIssue35Page,
  'echo-issue-36': echoIssue36Page,
  'echo-issue-37': echoIssue37Page,
  'echo-issue-622': echoIssue622Page,
  'entity-log': entityLogPage,
  'entity-found': entityFoundPage,
  'entity-faraway': entityFarawayPage,
  'entity-thorn-weaver': entityThornWeaverPage,
  'entity-alone': entityAlonePage,
  'entity-no-mons': entityNoMonsPage,
  'entity-ambush': entityAmbushPage,
  'entity-the-library': entityTheLibraryPage,
  about: aboutPage,
  roleplay: roleplayPage,
  'rp-rules': rpRulesPage,
  'evolution-forms': evolutionFormsPage,
  gimmicks: gimmicksPage,
  terrains: terrainsPage,
  unsplintering: unsplinteringPage,
  'character-creation': characterCreationPage,
  'character-rules': characterRulesPage,
  progression: progressionPage,
  'roleplay-rewards': roleplayRewardsPage,
  factions: factionsPage,
  'faction-guild-rank': factionGuildRankPage,
  'faction-wardens': factionWardensPage,
  'faction-chroniclers': factionChroniclersPage,
  'faction-scouts': factionScoutsPage,
  'faction-builders': factionBuildersPage,
  'faction-providers': factionProvidersPage,
  'faction-void-hunters': factionVoidHuntersPage,
  'faction-independent': factionIndependentPage,
  'faction-the-lost': factionTheLostPage,
  'faction-voidsworn': factionVoidswornPage,
  parliament: parliamentPage,
  splinters: splintersPage,
  'team-creation': teamCreationPage,
  noteworthies: noteworthiesPage,
  legendaries: legendariesPage,
  combat: combatPage
}

const keywordLinks = {
  'soul splinter': 'splinters',
  'splinter': 'splinters',
  'echelon': 'noteworthies',
  'praetor': 'noteworthies',
  'archon': 'noteworthies',
  'echo of miralen': 'echo-miralen',
  'entity log': 'entity-log',
  'faraway': 'entity-faraway',
  'found': 'entity-found',
  'thorn weaver': 'entity-thorn-weaver',
  'combat': 'combat',
  'gimmick': 'gimmicks',
  'terrain': 'terrains',
  'evolution': 'evolution-forms',
  'legendary': 'legendaries'
}

function linkifyKeywords(content) {
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = content
  
  const walker = document.createTreeWalker(tempDiv, NodeFilter.SHOW_TEXT, null, false)
  const nodesToReplace = []
  
  while (walker.nextNode()) {
    nodesToReplace.push(walker.currentNode)
  }
  
  nodesToReplace.forEach(node => {
    let text = node.nodeValue
    let modified = false
    
    Object.keys(keywordLinks).forEach(keyword => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'gi')
      if (regex.test(text)) {
        text = text.replace(regex, `<a href="#${keywordLinks[keyword.toLowerCase()]}" class="keyword-link">$1</a>`)
        modified = true
      }
    })
    
    if (modified) {
      const span = document.createElement('span')
      span.innerHTML = text
      node.parentNode.replaceChild(span, node)
    }
  })
  
  return tempDiv.innerHTML
}

async function router() {
  const hash = location.hash.slice(1) || 'home'
  let content = pages[hash] || pages.home
  if (typeof content === 'function') content = await content()
  document.getElementById('app').innerHTML = content
  linkifyKeywords(document.getElementById('app'))
  updateIndicator(hash)
  if (hash === 'maps') { initMap(); initTestMap(); }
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
  const activeLink = document.querySelector(`[data-page="${page}"]`)
  if (activeLink) activeLink.classList.add('active')
}

window.addEventListener('hashchange', router)
window.addEventListener('load', router)

const pageIndex = {
  'home': { title: 'Home', content: homePage },
  'lore': { title: 'Lore', content: lorePage },
  'timeline': { title: 'Timeline', content: timelinePage },
  'maps': { title: 'Maps', content: mapsPage },
  'arcs': { title: 'Arcs & Events', content: arcsPage },
  'arc0': { title: 'Arc 0 - The Moonglitch', content: arc0Page },
  'archives': { title: 'Archives', content: archivesPage },
  'echo-miralen': { title: 'Echo of Miralen', content: echoMiralenPage },
  'echo-issue-21': { title: 'Issue #21 - Guild Factions', content: echoIssue21Page },
  'echo-issue-26': { title: 'Issue #26 - Miralen Apex Rush', content: echoIssue26Page },
  'echo-issue-27': { title: 'Issue #27 - Splinter in Veldenroot', content: echoIssue27Page },
  'echo-issue-34': { title: 'Issue #34 - Where We Came From', content: echoIssue34Page },
  'echo-issue-35': { title: 'Issue #35 - The Long Becoming', content: echoIssue35Page },
  'echo-issue-36': { title: 'Issue #36 - The Conflicts That Built the World We Lost', content: echoIssue36Page },
  'echo-issue-37': { title: 'Issue #37 - What We Are Today', content: echoIssue37Page },
  'echo-issue-622': { title: 'Issue #622 - Glacien Hollow', content: echoIssue622Page },
  'entity-log': { title: 'Entity Log', content: entityLogPage },
  'entity-found': { title: 'Entity: found', content: entityFoundPage },
  'entity-faraway': { title: 'Entity: Faraway', content: entityFarawayPage },
  'entity-thorn-weaver': { title: 'Entity: Thorn Weaver', content: entityThornWeaverPage },
  'entity-alone': { title: 'Entity: The Alone', content: entityAlonePage },
  'entity-no-mons': { title: 'Entity: No_Mons / Not_Things', content: entityNoMonsPage },
  'entity-ambush': { title: 'Entity: Ambush', content: entityAmbushPage },
  'entity-the-library': { title: 'Entity: The Library', content: entityTheLibraryPage },
  'about': { title: 'About', content: aboutPage },
  'roleplay': { title: 'Roleplay', content: roleplayPage },
  'rp-rules': { title: 'RP Rules', content: rpRulesPage },
  'character-creation': { title: 'Character Creation', content: characterCreationPage },
  'character-rules': { title: 'Character Rules', content: characterRulesPage },
  'progression': { title: 'Progression', content: progressionPage },
  'roleplay-rewards': { title: 'Roleplay Rewards', content: roleplayRewardsPage },
  'factions': { title: 'Factions', content: factionsPage },
  'faction-guild-rank': { title: 'Guild Rank Progression', content: factionGuildRankPage },
  'faction-wardens': { title: 'The Wardens', content: factionWardensPage },
  'faction-chroniclers': { title: 'The Chroniclers', content: factionChroniclersPage },
  'faction-scouts': { title: 'The Scouts', content: factionScoutsPage },
  'faction-builders': { title: 'The Builders', content: factionBuildersPage },
  'faction-providers': { title: 'The Providers', content: factionProvidersPage },
  'faction-void-hunters': { title: 'The Void Hunters', content: factionVoidHuntersPage },
  'faction-independent': { title: 'Independent Factions', content: factionIndependentPage },
  'faction-the-lost': { title: 'The Lost', content: factionTheLostPage },
  'faction-voidsworn': { title: 'The Voidsworn Cult', content: factionVoidswornPage },
  'parliament': { title: 'Parliament', content: parliamentPage },
  'splinters': { title: 'Soul Splinters', content: splintersPage },
  'team-creation': { title: 'Team Creation', content: teamCreationPage },
  'noteworthies': { title: 'Noteworthies', content: noteworthiesPage },
  'legendaries': { title: 'Legendary Entities', content: legendariesPage },
  'evolution-forms': { title: 'Evolution & Forms', content: evolutionFormsPage },
  'gimmicks': { title: 'Gimmicks', content: gimmicksPage },
  'terrains': { title: 'Terrains', content: terrainsPage },
  'unsplintering': { title: 'Unsplintering', content: unsplinteringPage },
  'combat': { title: 'Combat', content: combatPage }
}

function getPlainText(html) {
  const d = document.createElement('div')
  d.innerHTML = html
  d.querySelectorAll('script, style').forEach(el => el.remove())
  return (d.textContent || d.innerText || '').replace(/\s+/g, ' ').trim()
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

let searchTextPromise = null
function getSearchTexts() {
  if (!searchTextPromise) {
    searchTextPromise = (async () => {
      const entries = await Promise.all(Object.entries(pageIndex).map(async ([key, page]) => {
        try {
          const raw = typeof page.content === 'function' ? await page.content() : page.content
          return { key, title: page.title, text: getPlainText(raw) }
        } catch {
          return { key, title: page.title, text: '' }
        }
      }))
      return entries
    })()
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
  const link = e.target.closest('a[data-page="roleplay"], a[data-page="character-creation"]')
  if (link && link.parentElement.classList.contains('submenu')) {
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

document.addEventListener('copy', e => {
  const sel = window.getSelection()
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

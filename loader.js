const UNSAFE_TAGS = 'script, style, iframe, frame, frameset, object, embed, link, meta, base, form, input, textarea, select, button, svg, math, template'
const UNSAFE_URL = /^(javascript|data|vbscript):/i
const URL_ATTRS = ['href', 'src', 'action', 'formaction', 'xlink:href', 'srcset']

function sanitizeHtml(html) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  doc.body.querySelectorAll(UNSAFE_TAGS).forEach(el => el.remove())
  doc.body.querySelectorAll('*').forEach(el => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on')) el.removeAttribute(attr.name)
      else if (URL_ATTRS.includes(name) && UNSAFE_URL.test(attr.value.replace(/[\u0000-\u0020]/g, ''))) el.setAttribute(attr.name, '#')
      else if (name === 'style' && /expression|url\s*\(|javascript:/i.test(attr.value)) el.removeAttribute(attr.name)
    }
    if (el.tagName === 'A' && el.getAttribute('target') === '_blank') el.setAttribute('rel', 'noopener')
  })
  return doc.body.innerHTML
}

async function loadMd(path) {
  const res = await fetch(path, { cache: 'no-cache' })
  if (!res.ok) return `<p style="color:var(--accent-red)">Failed to load content.</p>`
  const text = await res.text()
  return sanitizeHtml(marked.parse(text)).replace(/<table>([\s\S]*?)<\/table>/g, '<div class="table-wrap"><table>$1</table></div>')
}

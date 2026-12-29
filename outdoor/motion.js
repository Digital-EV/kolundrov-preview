(() => {
  'use strict'
  const all = selector => [...document.querySelectorAll(selector)]
  const cover = document.querySelector('.cover')
  const collage = document.querySelector('.collage')
  const frames = document.querySelector('.frames')
  const pictures = all('.frame')
  const facts = all('.fact')
  const progress = document.querySelector('.progress i')
  const panorama = document.querySelector('.panorama')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const small = matchMedia('(max-width: 800px)')
  const links = all('#menu a').map(link => ({ link, section: document.querySelector(link.hash) }))
  const clamp = value => Math.max(0, Math.min(1, value))

  // A pair of drawn contours winds behind the photographs.
  const contour = (count, points) => Array.from({ length: count }, (_, i) =>
    `<path pathLength="1" d="${points(i)}" style="--i:${i}"/>`).join('')
  document.querySelector('.terrain').innerHTML = `
    <svg viewBox="0 0 740 720" preserveAspectRatio="none">
      ${contour(17, i => `M${392 - i*10} -20 C${410-i*8} 145 ${108-i*6} ${80-i*2} ${148-i*8} ${222+i*4} S${194-i*13} ${328+i*8} ${185-i*7} 474`)}
      ${contour(14, i => `M${440+i*14} 285 C${373+i*9} ${430+i*7} ${583+i*4} ${470+i*4} ${546+i*4} ${545+i*8} S${595+i*5} ${719-i*5} 760 ${695-i*12}`)}
    </svg>`

  // A single accessible label keeps a screen reader from spelling the title.
  for (const title of all('[data-ink]')) {
    const text = title.textContent
    let index = 0
    const words = text.split(' ').map(word => {
      const group = document.createElement('span')
      group.className = 'word'
      group.setAttribute('aria-hidden', 'true')
      for (const letter of word) {
        const glyph = document.createElement('span')
        glyph.style.setProperty('--i', index++)
        glyph.textContent = letter
        group.append(glyph)
      }
      return group
    })
    const label = document.createElement('span')
    label.className = 'reader'
    label.textContent = text
    title.replaceChildren(label)
    words.forEach((word, i) => title.append(i ? ' ' : '', word))
  }

  // Odometer wheels always end on the real value from the shared catalogue.
  for (const field of all('[data-number]')) {
    const text = field.textContent
    const label = document.createElement('span')
    label.className = 'reader'
    label.textContent = text
    const visual = document.createElement('span')
    visual.setAttribute('aria-hidden', 'true')
    field.replaceChildren(label, visual)
    for (const [index, character] of [...text].entries()) {
      if (!/\d/.test(character)) {
        visual.append(character)
        continue
      }
      const window = document.createElement('span')
      window.className = 'digit'
      const wheel = document.createElement('span')
      wheel.textContent = Array.from({ length: 9 }, (_, i) => (Number(character) + i + 2) % 10).join('\n')
      wheel.style.setProperty('--i', index)
      window.append(wheel)
      visual.append(window)
    }
  }

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.remove('waiting')
        entry.target.classList.add('shown')
        reveal.unobserve(entry.target)
      }
    }, { rootMargin: '0px 0px -42px' })
    for (const node of all('[data-reveal]')) {
      node.classList.add('waiting')
      reveal.observe(node)
      node.addEventListener('focusin', () => node.classList.remove('waiting'))
    }
  }

  let active = -1
  let anchor
  let scheduled = false
  function render() {
    scheduled = false
    const height = window.innerHeight
    const y = window.scrollY
    const banner = panorama.getBoundingClientRect()
    const offsets = facts.map(fact => fact.getBoundingClientRect())
    const middle = small.matches ? frames.getBoundingClientRect().bottom + (height - frames.offsetHeight) * .5 : height * .52
    const current = Math.max(0, offsets.findLastIndex(rect => rect.top <= middle))
    const section = links.findLast(item => item.section.getBoundingClientRect().top <= height * .37)
    document.body.classList.toggle('scrolled', y > 42)
    if (section !== anchor) {
      anchor?.link.removeAttribute('aria-current')
      section?.link.setAttribute('aria-current', 'location')
      anchor = section
    }
    if (current !== active) {
      active = current
      pictures.forEach((node, i) => node.classList.toggle('covered', i > current))
    }
    if (reduce.matches) return
    if (y < cover.offsetHeight + 100) collage.style.setProperty('--scroll', y + 'px')
    if (offsets.at(-1).bottom > 0 && offsets[0].top < height) {
      const part = clamp((middle - offsets[0].top) / (offsets.at(-1).bottom - offsets[0].top))
      progress.style.transform = `scaleX(${part})`
    }
    if (banner.top < height && banner.bottom > 0) {
      const part = (height - banner.top) / (height + banner.height)
      panorama.firstElementChild.style.transform = `translateY(${(part - .5) * 15}%)`
    }
  }
  function schedule() {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(render)
  }
  for (const event of ['scroll', 'resize', 'pageshow']) window.addEventListener(event, schedule, { passive: true })
  reduce.addEventListener('change', schedule)
  document.fonts.ready.then(schedule)
  render()

  cover.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduce.matches || small.matches) return
    collage.style.setProperty('--mx', (event.clientX / window.innerWidth - .5) * 16 + 'px')
    collage.style.setProperty('--my', (event.clientY / window.innerHeight - .5) * 14 + 'px')
  })
  cover.addEventListener('pointerleave', () => {
    collage.style.removeProperty('--mx')
    collage.style.removeProperty('--my')
  })
})()

(() => {
  'use strict'
  const $ = selector => document.querySelector(selector)
  const models = window.MODELS
  const series = window.GRILL_SERIES
  const catalog = $('#models')
  const comparison = $('#comparison')
  const details = $('#details')
  const views = { ready: 'В сборе', cooking: 'В работе', packed: 'Для перевозки' }
  const photoPath = file => file.startsWith('/media/') ? file : '../assets/' + file
  const plural = new Intl.PluralRules('ru')
  const highlights = model => {
    const unit = plural.select(model.capacity) === 'one' ? 'шампура' : 'шампуров'
    return `До ${model.capacity} ${unit} · ${model.weight}`
  }
  const specs = [
    ['Шампуров', model => 'до ' + model.capacity],
    ['Вес', model => model.weight],
    ['Для перевозки, см', model => model.packed],
    ['В сборе, см', model => model.size],
    ['Жаровня, см', model => model.bowl],
    ['Съёмный колосник', model => model.grate ? 'Есть' : 'Нет']
  ]
  const kit = [['Материал', series.material], ['В комплекте', series.included], ['Отдельно', series.optional]]
  const note = '<p class="note">Размеры указаны в порядке Д × Ш × В.</p>'
  const encode = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
  const list = rows => rows.map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${encode(value)}</dd></div>`).join('')
  const kitHtml = `<dl class="kit">${list(kit)}</dl>`

  if (window.KConfig?.inbox !== true) {
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    document.head.append(robots)
  }

  const [first, middle, last] = models
  $('[data-assembly]').textContent = series.assemblyTime
  for (const node of document.querySelectorAll('[data-copy]')) {
    const value = window.PAGE_CONTENT?.[node.dataset.copy]
    if (value) node.textContent = value
  }
  $('.caption strong').textContent = first.name
  $('.caption .type').textContent = highlights(first)
  $('.caption').setAttribute('aria-label', `Открыть модель ${first.name}`)
  $('[data-included]').textContent = series.included + '.'
  $('[data-optional]').textContent = series.optional + ' продаются отдельно. На фото в работе показаны и дополнительные аксессуары.'
  $('[data-material]').textContent = series.material + '. Это исполнение у всех трёх представленных моделей.'
  $('[data-number="thickness"]').textContent = first.packed.split('×').at(-1).trim()
  $('[data-number="time"]').textContent = series.assemblyTime
  const unit = { one: 'шампур', few: 'шампура', many: 'шампуров' }[plural.select(last.capacity)]
  $('[data-number="capacity"]').textContent = last.capacity + ' ' + unit
  $('[data-case-name]').textContent = first.name
  $('[data-grill-name]').textContent = last.name

  // Catalogue dimensions are length × width × height, with a second height for adjustable legs.
  const heights = models.map(model => model.size.split('×').at(-1).trim().split(/\s+или\s+/i)
    .sort((a, b) => Number(a.replace(',', '.')) - Number(b.replace(',', '.')))
    .map(height => height + '\u00a0см'))
  const [low, high] = heights[1]
  $('[data-legs]').textContent = high
    ? `У модели «${middle.name}» два положения ножек. Выберите высоту ${low}, чтобы готовить сидя, или ${high}, чтобы стоять у мангала.`
    : `У модели «${middle.name}» высота фиксированная. В сборе она составляет ${low}.`
  const advice = heights.some(values => values.length > 1)
    ? 'Чтобы готовить сидя, установите ножки в нижнее положение.'
    : 'У всех трёх моделей высота фиксированная.'
  $('[data-heights]').textContent = advice + ' ' + models.map((model, index) => {
    const values = heights[index]
    return `«${model.name}» — ${values.join(' или ')}${values.length === 1 ? ' (без регулировки)' : ''}.`
  }).join(' ')
  const frames = document.querySelectorAll('.frame img')
  document.querySelectorAll('.fact button').forEach((button, index) => {
    const model = models.find(item => item.code === button.dataset.select)
    frames[index].src = photoPath(model.photos[button.dataset.photo || 'ready'][0])
    button.textContent = model.name
  })

  const cards = $('.products')
  cards.innerHTML = models.map((model, index) => `
    <article aria-labelledby="model-${model.code}" data-reveal style="--delay:${index * 115}ms">
      <div class="stage"><img class="photo" loading="lazy" alt=""></div>
      <div class="copy">
        <h3 id="model-${model.code}">${encode(model.name)}</h3>
        <p class="highlights">${encode(highlights(model))}</p>
        <p>${encode(model.summary)}</p>
        <button class="pill" data-select="${model.code}" aria-label="Подробнее о модели ${encode(model.name)}">Подробнее</button>
      </div>
    </article>`).join('')

  // The group switch and each model's own gallery use the same three photo keys.
  function gallery(root) {
    const controls = root.querySelector('.views')
    const photos = root.querySelectorAll('.photo')
    controls.innerHTML = Object.entries(views).map(([key, label]) =>
      `<button data-view="${key}">${label}</button>`).join('')
    let items
    function show(view) {
      const active = controls.querySelector(`[data-view="${view}"]`)
      for (const button of controls.children) button.setAttribute('aria-pressed', button === active)
      controls.style.setProperty('--tab', Object.keys(views).indexOf(view))
      root.dataset.view = view
      photos.forEach((photo, index) => {
        const model = items[index]
        const [file, alt] = model.photos[view]
        photo.alt = alt + ' — ' + model.name
        photo.src = photoPath(file)
      })
    }
    controls.addEventListener('click', event => {
      const button = event.target.closest('[data-view]')
      if (button?.parentNode === controls && button.getAttribute('aria-pressed') !== 'true') show(button.dataset.view)
    })
    return (selection, view) => {
      items = selection
      show(view)
    }
  }
  gallery(catalog)(models, 'cooking')
  const showDetail = gallery(details)

  comparison.querySelector('.panel-content').innerHTML = `
    <table aria-label="Характеристики мангалов">
      <thead><tr><td></td>${models.map(model => `
        <th scope="col">
          <button data-select="${model.code}" aria-label="Выбрать ${encode(model.name)}">
            ${encode(model.name)}<span>Выбрать</span>
          </button>
        </th>`).join('')}</tr></thead>
      <tbody>${specs.map(([label, value]) => `
        <tr><th scope="row">${label}</th>${models.map(model =>
          `<td>${encode(value(model))}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>${note}${kitHtml}`

  function select(model, view = 'ready') {
    $('#details-title').textContent = model.name
    showDetail([model], view)
    $('.description').innerHTML = `<p>${encode(model.summary)}</p>
      <dl class="specs">${list(specs.map(([key, value]) => [key, value(model)]))}</dl>
      ${note}${kitHtml}`
    const buy = $('[data-buy]')
    let url
    try { url = new URL(model.url) } catch { /* Leave the shop link hidden for an invalid URL. */ }
    buy.hidden = url?.protocol !== 'https:'
    if (buy.hidden) buy.removeAttribute('href')
    else buy.href = url.href
    buy.dataset.buy = model.code
    $('.purchase [data-ask]').dataset.ask = model.code
    window.KMetrics?.decorate(details)
    details.showModal()
    details.querySelector('.panel-content').scrollTop = 0
    window.KMetrics?.select(model.code)
  }

  for (const panel of [comparison, details]) {
    panel.querySelector('.close').onclick = () => panel.close()
    panel.addEventListener('click', event => {
      if (event.target === panel) panel.close()
    })
  }

  const menu = $('#menu')
  const toggle = $('.menu-toggle')
  function setMenu(open) {
    menu.classList.toggle('expanded', open)
    toggle.setAttribute('aria-expanded', open)
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('expanded')) {
      setMenu(false)
      toggle.focus()
    }
  })
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.bar')) setMenu(false)
  })
  document.addEventListener('click', event => {
    if (event.target.closest('.menu-toggle')) {
      setMenu(!menu.classList.contains('expanded'))
      if (menu.classList.contains('expanded')) menu.firstElementChild.focus({ preventScroll: true })
      return
    }
    const fromMenu = menu.classList.contains('expanded') && menu.contains(event.target)
    setMenu(false)
    if (fromMenu) toggle.focus({ preventScroll: true })

    if (event.target.closest('[data-show-models]')) {
      details.close()
      comparison.close()
      catalog.focus({ preventScroll: true })
      catalog.scrollIntoView()
    }
    if (event.target.closest('[data-compare]')) {
      comparison.showModal()
      comparison.querySelector('.panel-content').scrollTop = 0
      window.KMetrics?.compare()
    }
    const trigger = event.target.closest('[data-select]')
    if (trigger) {
      const model = models.find(item => item.code === trigger.dataset.select)
      const view = cards.contains(trigger) ? catalog.dataset.view : trigger.dataset.photo
      select(model, view)
    }
  })
})()

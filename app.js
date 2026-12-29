(() => {
  const models = window.MODELS;
  const views = { ready: 'В сборе', cooking: 'В работе', packed: 'Для перевозки' };
  if (window.KConfig?.inbox !== true) {
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.append(robots);
  }

  function escapeHtml(value) {
    return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  }

  function buyLink(model) {
    let url;
    try {
      url = new URL(model.url);
    } catch {
      return '';
    }
    if (url.protocol !== 'https:') return '';
    return `<a href="${escapeHtml(url.href)}" class="action primary" data-buy="${escapeHtml(model.code)}"
              target="_blank" rel="noopener">Купить в магазине</a>`;
  }

  function gallery(section, items, initial = 'ready') {
    const controls = section.querySelector('.views');
    const photos = section.querySelectorAll('.product-photo');
    controls.innerHTML = Object.entries(views).map(([id, label]) => `
      <button type="button" data-view="${id}">${label}</button>
    `).join('');

    function show(view) {
      for (const button of controls.children) {
        button.setAttribute('aria-pressed', button.dataset.view === view);
      }
      photos.forEach((image, index) => {
        const model = items[index];
        const [file, description] = model.photos[view];
        image.src = file.startsWith('/media/') ? file : 'assets/' + file;
        image.alt = `${description} — ${model.name}`;
        image.dataset.view = view;
      });
    }

    for (const button of controls.children) {
      button.onclick = () => show(button.dataset.view);
    }
    show(initial);
  }

  const lineup = document.querySelector('#models');
  lineup.querySelector('.products').innerHTML = models.map(model => `
    <article aria-labelledby="name-${escapeHtml(model.code)}">
      <div class="product-stage"><img class="product-photo"></div>
      <h3 id="name-${escapeHtml(model.code)}">${escapeHtml(model.name)}</h3>
      <div class="highlights">
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 3v17l-1 1m6-18v17l-1 1m6-18v17l-1 1M5 7h4v8H5zm5 2h4v8h-4zm5-2h4v8h-4z"/>
          </svg>
          До ${escapeHtml(model.capacity)} шампуров
        </span>
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="5.5" r="2.75"/>
            <path d="M6 8.25h12l3 12.5H3z"/>
          </svg>
          ${escapeHtml(model.weight)}
        </span>
      </div>
      <p>${escapeHtml(model.summary)}</p>
      <button type="button" class="action more" data-select="${escapeHtml(model.code)}" aria-label="Подробнее о модели ${escapeHtml(model.name)}">
        Подробнее
      </button>
    </article>
  `).join('');
  gallery(lineup, models);

  const series = window.GRILL_SERIES;
  document.querySelector('#assembly').textContent = series.assemblyTime;
  for (const node of document.querySelectorAll('[data-copy]')) {
    const value = window.PAGE_CONTENT?.[node.dataset.copy];
    if (value) node.textContent = value;
  }
  document.querySelector('#accessories').textContent = `${series.optional} продаются отдельно. На фото в работе показаны дополнительные аксессуары.`;
  document.querySelector('#material').textContent = `${series.material}. В сравнении представлены три модели в этом исполнении.`;
  const specs = [
    ['Шампуров', model => 'до ' + model.capacity],
    ['Вес', model => model.weight],
    ['Для перевозки, см', model => model.packed],
    ['В сборе, см', model => model.size],
    ['Жаровня, см', model => model.bowl],
    ['Съёмный колосник', model => model.grate ? 'Есть' : 'Нет']
  ];
  const dimensions = '<p class="note">Размеры указаны в порядке Д × Ш × В.</p>';
  const kit = `
    <dl class="kit">
      <div><dt>Материал</dt><dd>${escapeHtml(series.material)}</dd></div>
      <div><dt>В комплекте</dt><dd>${escapeHtml(series.included)}</dd></div>
      <div><dt>Купить отдельно</dt><dd>${escapeHtml(series.optional)}</dd></div>
    </dl>`;

  const comparison = document.querySelector('#comparison');
  comparison.querySelector('.panel-content').innerHTML = `
    <table aria-label="Характеристики мангалов">
      <thead><tr>
        <td></td>
        ${models.map(model => `<th scope="col">
          <button type="button" class="choose" data-select="${escapeHtml(model.code)}" aria-label="Выбрать ${escapeHtml(model.name)}">
            ${escapeHtml(model.name)}<span>Выбрать</span>
          </button>
        </th>`).join('')}
      </tr></thead>
      <tbody>
        ${specs.map(([label, value]) => `
          <tr>
            <th scope="row">${label}</th>
            ${models.map(model => `<td>${escapeHtml(value(model))}</td>`).join('')}
          </tr>`).join('')}
      </tbody>
    </table>
    ${dimensions}
    ${kit}`;

  const details = document.querySelector('#details');
  function select(model, view) {
    details.querySelector('#details-title').textContent = model.name;
    details.querySelector('.panel-content').innerHTML = `
      <div class="detail-gallery">
        <div class="product-stage"><img class="product-photo"></div>
        <div class="views" role="group" aria-label="Фотографии модели"></div>
      </div>
      <div class="description">
        <p>${escapeHtml(model.summary)}</p>
        <dl class="specs">
          ${specs.map(([label, value]) => `
            <div><dt>${label}</dt><dd>${escapeHtml(value(model))}</dd></div>
          `).join('')}
        </dl>
        ${dimensions}
        ${kit}
      </div>`;
    details.querySelector('.purchase').innerHTML = `
      ${buyLink(model)}
      <button type="button" class="action secondary" data-ask="${escapeHtml(model.code)}">Задать вопрос</button>`;
    gallery(details, [model], view);
    details.showModal();
    details.scrollTop = 0;
    window.KMetrics?.decorate(document);
    window.KMetrics?.select(model.code);
  }

  document.addEventListener('click', event => {
    if (event.target.closest('[data-show-models]')) {
      details.close();
      comparison.close();
      lineup.focus({ preventScroll: true });
      lineup.scrollIntoView();
      return;
    }
    const button = event.target.closest('[data-select]');
    if (!button) return;
    const model = models.find(item => item.code === button.dataset.select);
    select(model, button.closest('article')?.querySelector('img').dataset.view);
  });

  for (const panel of document.querySelectorAll('.panel')) {
    panel.querySelector('.close').onclick = () => panel.close();
    panel.addEventListener('click', event => {
      if (event.target === panel) panel.close();
    });
  }
  for (const button of document.querySelectorAll('[data-compare]')) {
    button.addEventListener('click', () => {
      comparison.showModal();
      comparison.querySelector('.panel-content').scrollTop = 0;
      window.KMetrics?.compare();
    });
  }
})();

(() => {
  'use strict';

  const config = window.KConfig || {};
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'yclid'];
  const query = new URLSearchParams(location.search);
  const storageKey = 'kolundrov:tags';
  function readTags(params) {
    const result = {};
    for (const key of keys) {
      const value = params.get(key);
      if (value?.trim() && value.length <= 256 && !/[@\u0000-\u001f\u007f]/.test(value)) {
        result[key] = value;
      }
    }
    return result;
  }
  let tags = readTags(query);
  try {
    if (keys.some(key => query.has(key))) {
      sessionStorage.setItem(storageKey, new URLSearchParams(tags).toString());
    } else {
      tags = readTags(new URLSearchParams(sessionStorage.getItem(storageKey)));
    }
  } catch {
    // Storage can be unavailable in a private tab or a local file.
  }

  const codes = ['A', 'B', 'C'];
  const confirmed = new Set();
  let last;
  let enabled = false;
  function send(...args) {
    if (!enabled) return;
    try {
      window.ym(config.counterId, ...args);
    } catch {
      enabled = false;
    }
  }
  function goal(name, code, id) {
    if (config.inbox !== false && !enabled) return;
    if (name !== 'compare' && !codes.includes(code)) return;
    if (name === 'lead_success') {
      if (!id || confirmed.has(id)) return;
      confirmed.add(id);
    } else {
      const time = performance.now();
      if (last?.name === name && last.code === code && time - last.time < 450) return;
      last = { name, code, time };
    }
    const params = name === 'compare' ? { model_codes: codes.join(',') } : { model_code: code };
    if (config.inbox === false) {
      window.dispatchEvent(new CustomEvent('kolundrov:goal', { detail: { name, params } }));
    } else {
      send('reachGoal', name, params);
    }
  }

  function buy(event) {
    if (event.defaultPrevented || (event.type === 'auxclick' && event.button !== 1)) return;
    const link = event.target.closest('a[data-buy][href]');
    if (link) goal('buy_click', link.dataset.buy);
  }
  document.addEventListener('click', buy);
  document.addEventListener('auxclick', buy);

  function showJournal() {
    const journal = document.createElement('details');
    journal.className = 'k-journal';
    journal.innerHTML = `
      <summary>События · 0</summary>
      <ol aria-label="События страницы"></ol>
      <style>
        .k-journal {
          position: fixed; left: 12px; bottom: max(12px, env(safe-area-inset-bottom));
          z-index: 100; color: #191b19; background: #fff; border-radius: 16px;
          font: 700 18px/1.35 var(--text-face); box-shadow: 0 4px 28px #191b1933;
        }
        .k-journal summary { cursor: pointer; padding: 13px 16px; }
        dialog .k-journal { position: static; margin-top: 12px; box-shadow: none; }
        .panel .k-journal { margin: 0 var(--inset); background: #f3f3ef; }
        .k-journal summary::marker { color: #ff6324; }
        .k-journal ol { margin: 0; padding: 0 16px 12px; max-height: 35vh; overflow: auto; }
        .k-journal ol:empty::after { content: 'Попробуйте сравнить модели'; font-weight: 400; }
        .k-journal li {
          display: flex; gap: 24px; justify-content: space-between;
          border-top: 1px solid #eee; padding: 7px 0; font: 14px/1.4 ui-monospace, Consolas, monospace;
        }
      </style>`;
    const summary = journal.querySelector('summary');
    const list = journal.querySelector('ol');
    window.addEventListener('kolundrov:goal', ({ detail: { name, params } }) => {
      const item = document.createElement('li');
      const model = document.createElement('b');
      model.textContent = params.model_code || params.model_codes;
      item.append(name + ' ', model);
      list.append(item);
      summary.textContent = 'События · ' + list.childElementCount;
      if (journal.open) list.scrollTop = list.scrollHeight;
    });
    document.body.append(journal);
    // Native modal dialogs make everything outside the dialog inert.
    new MutationObserver(() => {
      const dialogs = document.querySelectorAll('dialog[open]');
      const modal = dialogs[dialogs.length - 1];
      const host = modal?.querySelector('.kq-panel') || modal || document.body;
      if (journal.parentElement !== host) host.insertBefore(journal, host.querySelector(':scope > .panel-content'));
    }).observe(document.body, { subtree: true, childList: true, attributeFilter: ['open'] });
  }

  function installTag() {
    if (typeof window.ym === 'function') return;
    // Queue commands until the asynchronous Yandex tag is ready.
    window.ym = function ym() {
      (ym.a ||= []).push(arguments);
    };
    window.ym.l = Date.now();
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    script.onerror = () => { enabled = false; };
    document.head.append(script);
  }

  function startCounter() {
    if (enabled) return;
    try { installTag(); } catch { return; }
    enabled = true;
    const page = new URL(location.pathname, location.origin);
    page.search = new URLSearchParams(readTags(query)).toString();
    send('init', {
      defer: true, webvisor: false, clickmap: false, trackLinks: false, sendTitle: false,
      disableYtm: true, accurateTrackBounce: false,
    });
    send('hit', page.href, {
      referer: document.referrer ? new URL(document.referrer).origin : '',
    });
  }

  function configureConsent() {
    const key = 'kolundrov:consent:' + config.counterId;
    const settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'k-settings';
    settings.textContent = 'Настройки аналитики';
    settings.setAttribute('aria-controls', 'k-consent');
    const banner = document.createElement('aside');
    banner.id = 'k-consent';
    banner.setAttribute('aria-label', 'Аналитика сайта');
    banner.innerHTML = `
      <span></span>
      <a target="_blank" rel="noopener noreferrer">Политика конфиденциальности</a>
      <div>
        <button type="button" value="no">Отказаться</button>
        <button type="button" value="yes">Разрешить</button>
      </div>
      <style>
        .k-settings { font: inherit; color: inherit; cursor: pointer; background: none; border: 0; text-decoration: underline; }
        #k-consent {
          box-sizing: border-box; position: fixed; right: 12px; bottom: max(12px, env(safe-area-inset-bottom));
          z-index: 100; width: min(388px, 100% - 24px); max-height: 80vh; overflow: auto;
          padding: 18px; border-radius: 16px; color: #191b19; background: white;
          box-shadow: 0 6px 36px #191b1933; font: 400 18px/1.35 var(--text-face);
        }
        #k-consent[hidden] { display: none; }
        #k-consent a { display: block; margin-top: 6px; color: inherit; text-decoration: underline; font-size: 16px; }
        #k-consent div { display: flex; gap: 8px; margin-top: 16px; }
        #k-consent button {
          flex: 1; cursor: pointer; font: 700 18px/1.3 var(--text-face);
          min-height: 44px; color: inherit; border: none; border-radius: 12px; background: #eeefed;
        }
        #k-consent button[value="yes"] { background: #ff6324; }
      </style>`;
    banner.querySelector('a').href = config.privacyUrl;
    (document.querySelector('footer') || document.body).append(settings);
    document.body.append(banner);
    let choice;
    try { choice = sessionStorage.getItem(key); } catch { /* Ask on each page. */ }
    function show(visible) {
      banner.querySelector('span').textContent = choice === 'yes'
        ? 'Яндекс Метрика разрешена. При отказе страница перезагрузится.'
        : 'Разрешить Яндекс Метрику и файлы cookie для статистики выбора моделей?';
      banner.hidden = !visible;
      settings.setAttribute('aria-expanded', String(visible));
    }
    settings.addEventListener('click', () => show(banner.hidden));
    show(choice !== 'yes' && choice !== 'no');
    if (choice === 'yes') startCounter();
    banner.addEventListener('click', event => {
      if (event.target.tagName !== 'BUTTON') return;
      const revoke = choice === 'yes' && event.target.value === 'no';
      choice = event.target.value;
      try { sessionStorage.setItem(key, choice); } catch { /* Only for this page. */ }
      show(false);
      if (revoke) {
        enabled = false;
        location.reload(); // Unload the third-party script and its listeners.
      }
      if (choice === 'yes') startCounter();
    });
  }

  if (config.inbox === false && query.get('debug') === '1') showJournal();
  if (config.inbox === true && Number.isSafeInteger(config.counterId) &&
      config.counterId > 0 && config.privacyUrl?.startsWith('https://')) configureConsent();

  window.KMetrics = {
    compare: () => goal('compare'),
    select: code => goal('select_model', code),
    lead: (code, id) => goal('lead_success', code, id),
    tags: () => ({ ...tags }),
    decorate(root) {
      for (const link of root.querySelectorAll('a[data-buy][href]')) {
        const url = new URL(link.href);
        for (const key of keys) {
          if (url.searchParams.has(key)) url.searchParams.delete(key);
        }
        for (const [key, value] of Object.entries(tags)) url.searchParams.set(key, value);
        link.href = url.href;
      }
    },
  };
})();

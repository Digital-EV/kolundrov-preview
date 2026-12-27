(() => {
  'use strict'

  const demo = window.KConfig?.demo !== false
  const dialog = document.createElement('dialog')
  dialog.id = 'k-question'
  dialog.setAttribute('aria-labelledby', 'k-question-title')
  dialog.innerHTML = `
    <div class="kq-panel">
      <div class="kq-top">
        <span>${demo ? 'Без отправки' : 'Менеджер KOLUNDROV'}</span>
        <button type="button" class="kq-close" aria-label="Закрыть">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18"/>
          </svg>
        </button>
      </div>
      <h2 id="k-question-title" tabindex="-1" autofocus>Задать вопрос</h2>
      <form method="dialog" autocomplete="off" class="ym-disable-keys" novalidate>
        <p>${demo ? 'Посмотрите, как менеджер увидит вопрос. Используйте только тестовые данные.' : 'Укажите, куда вам ответить.'}</p>
        <label>Модель<select name="model_code" required></select></label>
        <label>Телефон или почта
          <input name="contact" type="text" class="ym-disable-keys" maxlength="254" placeholder="+7 (___) ___-__-__ или email" autocapitalize="off" spellcheck="false" required>
        </label>
        <label>Ваш вопрос
          <textarea name="question" class="ym-disable-keys" placeholder="Что хотите уточнить?" rows="3" maxlength="1000" required></textarea>
        </label>
        <label class="kq-consent">
          <input name="consent" type="checkbox" required>
          <span>Согласен на <a target="_blank" rel="noopener noreferrer">обработку персональных данных</a> для ответа на вопрос.</span>
        </label>
        <p role="alert" id="kq-error" hidden></p>
        <button class="kq-main" type="submit">
          <span>${demo ? 'Показать пример' : 'Отправить вопрос'}</span>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M3 12h17m-7-7 7 7-7 7"/>
          </svg>
        </button>
      </form>
      <div class="kq-result" hidden>
        <p>${demo ? 'Это имитация отправки. Вопрос показан только здесь, менеджер его не получил.' : 'Менеджер получил ваш вопрос и ответит по указанному телефону или почте.'}</p>
        <div class="kq-preview">
          <strong></strong><p></p><span></span>
        </div>
        <button class="kq-main" type="button" data-show-models>Вернуться к моделям</button>
      </div>
    </div>`
  document.body.append(dialog)
  const find = selector => dialog.querySelector(selector)
  const title = find('h2')
  const form = find('form')
  const result = find('.kq-result')
  const submit = find('[type=submit]')
  const errorMessage = find('[role=alert]')
  const { model_code: model, contact, question, consent } = form.elements
  if (demo) {
    find('.kq-consent').hidden = true
    consent.disabled = true
  } else {
    find('.kq-consent a').href = window.KConfig.privacyUrl
    find('.kq-preview').hidden = true
  }
  for (const item of window.MODELS) model.add(new Option(item.code + ' · ' + item.name, item.code))

  // Keep unconfirmed requests on this page only. General enquiries resume the latest one.
  const pending = new Map()
  document.addEventListener('click', event => {
    const ask = event.target.closest('[data-ask]')
    if (!ask || dialog.open) return
    if (submit.disabled) {
      dialog.showModal()
      return
    }
    const draft = ask.dataset.ask ? pending.get(ask.dataset.ask) : [...pending.values()].at(-1)
    form.reset()
    clearError()
    model.value = draft?.model_code || ask.dataset.ask || window.MODELS[0].code
    if (draft) {
      contact.value = draft.contact
      question.value = draft.question
      consent.checked = draft.consent
    } else if (demo) {
      contact.readOnly = true
      contact.value = 'buyer@example.org'
      question.value = 'Сколько места займёт мангал в багажнике?'
    }
    title.textContent = 'Задать вопрос'
    form.hidden = false
    result.hidden = true
    dialog.showModal()
    dialog.scrollTop = 0
  })
  const close = () => dialog.close()
  find('.kq-close').addEventListener('click', close)
  find('.kq-result button').addEventListener('click', close)
  dialog.addEventListener('click', event => {
    if (event.target === dialog) close()
  })

  function clearError() {
    errorMessage.hidden = true
    const field = find('[aria-invalid]')
    field?.removeAttribute('aria-invalid')
    field?.removeAttribute('aria-describedby')
  }

  function showError(key) {
    const messages = {
      contact: 'Укажите электронную почту или телефон из 10–15 цифр.',
      question: 'Введите вопрос длиной до 1000 символов.',
      consent: 'Подтвердите согласие на обработку данных.',
      limit: 'Слишком много попыток. Повторите отправку через минуту.'
    }
    errorMessage.textContent = messages[key] || 'Не удалось подтвердить отправку. Попробуйте ещё раз.'
    errorMessage.hidden = false
    const field = form.elements.namedItem(key)
    if (field) {
      field.setAttribute('aria-invalid', 'true')
      field.setAttribute('aria-describedby', 'kq-error')
      field.focus()
    }
    errorMessage.scrollIntoView({ block: 'nearest' })
  }
  form.addEventListener('input', clearError)

  function sending(active) {
    for (const control of form.elements) control.disabled = active
    form.setAttribute('aria-busy', String(active))
    submit.querySelector('span').textContent = active ? 'Отправляем…' : 'Отправить вопрос'
  }

  async function deliver(body) {
    sending(true)
    try {
      const response = await fetch('/api/questions', {
        method: 'POST', credentials: 'omit', redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: AbortSignal.timeout(12000)
      })
      const receipt = await response.json()
      if (response.ok && receipt.ok === true && receipt.id === body.id) return
      if (response.status === 409) pending.delete(body.model_code)
      return receipt.error || 'unavailable'
    } catch {
      return 'unavailable'
    } finally {
      sending(false)
    }
  }

  let examples = 0
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (form.hidden || submit.disabled) return
    clearError()
    if (!contact.value.trim()) return showError('contact')
    if (!question.value.trim()) return showError('question')
    if (!demo && !consent.checked) return showError('consent')
    const code = model.value
    let id
    if (demo) {
      id = 'demo-' + ++examples
      title.textContent = 'Пример вопроса'
      find('.kq-preview strong').textContent = model.selectedOptions[0].text
      find('.kq-preview p').textContent = question.value.trim()
      find('.kq-preview span').textContent = contact.value
    } else {
      const address = contact.value.trim()
      const text = question.value.trim()
      let retry = pending.get(code)
      if (!retry || retry.contact !== address || retry.question !== text) {
        let tags = {}
        try { tags = window.KMetrics?.tags() ?? {} } catch {}
        retry = {
          id: crypto.randomUUID(), model_code: code, contact: address,
          question: text, consent: consent.checked, tags
        }
      }
      pending.delete(code)
      pending.set(code, retry)
      id = retry.id
      const error = await deliver(retry)
      if (error) return showError(error)
      pending.delete(code)
      title.textContent = 'Вопрос отправлен'
      form.reset()
    }
    form.hidden = true
    result.hidden = false
    title.focus()
    dialog.scrollTop = 0
    try { window.KMetrics?.lead(code, id) } catch { /* Delivery remains valid. */ }
  })
})()

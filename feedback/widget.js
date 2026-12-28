/* global AbortController, FileReader, MutationObserver, ResizeObserver, URLSearchParams, clearTimeout, crypto, document, fetch, location, navigator, setTimeout, window */
import { setupReceipt } from './receipt.js?v=priority'
import { setupMotion } from './motion.js'
import { setupScreenshot } from './screenshot.js'

const email = 'nodelaysoftware@gmail.com'
const feedbackEndpoint =
  'https://script.google.com/macros/s/AKfycbzYUyFyOt2OJnewstaekLBUP-FaNCwnlxscQiF-5IKdxhOdo0aG7BorQPisayrGLWdn/exec'
const instagram = 'https://ig.me/m/nodelay.app'
const limit = 600

// Stable Apps Script IDs keep submissions from older open tabs valid.
const topics = [
  { id: 0, tr: 'Yeni özellik', en: 'Feature idea' },
  { id: 1, tr: 'Tasarım ve kullanım', en: 'Design and usability' },
  { id: 2, tr: 'Hata bildirimi', en: 'Bug report' },
  { id: 4, tr: 'Ses ve mikrofon', en: 'Audio and mic' },
  { id: 5, tr: 'Ekran paylaşımı', en: 'Screen sharing' },
  { id: 6, tr: 'Sohbet', en: 'Chat' },
  { id: 7, tr: 'Performans', en: 'Performance' },
  { id: 3, tr: 'Diğer', en: 'Other' },
]

const labels = {
  tr: {
    title: 'Bir fikrin <em>mi var?</em>',
    waiting: 'Bekliyor…',
    typing: 'Yazıyorsun…',
    ready: 'Göndermeye hazır',
    priority: 'Önem derecesi',
    levels: ['Çok düşük', 'Düşük', 'Normal', 'Önemli', 'Yüksek', 'Kritik'],
    retry: 'Tekrar deneyebilirsin',
    author: 'Adın',
    optional: 'İsteğe bağlı',
    nameHint: 'Adın (isteğe bağlı)',
    anonymous: 'Anonim',
    add: 'Ekran görüntüsü ekle',
    shot: 'Ekran görüntüsü',
    preview: 'Görseli büyüt',
    remove: 'Görseli kaldır',
    preparing: 'Görsel hazırlanıyor…',
    invalid: 'Bu görsel açılamadı. PNG veya JPG seç.',
    large: 'En fazla 5 MB boyutunda bir görsel seç.',
    dimensions:
      'Görsel çok büyük. En fazla 16 megapiksel ve kenar başına 8192 piksel kullan.',
    oneFile:
      'Tek görsel ekleyebilirsin. Değiştirmek için önce mevcut görseli kaldır.',
    privacy:
      'Göndermeden önce özel bilgilerini gizle. Konum ve dosya adı kaldırılır.',
    manualFile: 'DM veya e-postada görseli ayrıca ekle.',
    download: 'Görseli indir',
    receipt: 'Öneri fişi',
    printing: 'Fiş basılıyor…',
    tear: 'Fişi kopar',
    pull: 'Aşağı çekerek kopar',
    done: 'Fişin hazır',
    thanks: 'Değerli fikirlerin için teşekkürler!',
    another: 'Yeni öneri yaz',
    close: 'Kapat',
    category: 'Konu',
    message: 'Önerin',
    placeholder: 'NoDelay’de neyi değiştirelim?',
    email: 'Öneriyi gönder',
    dm: 'Kopyala ve DM aç',
    copy: 'Metni kopyala',
    note: 'Form ve varsa görselin Google üzerinden NoDelay’e iletilir.',
    subject: 'NoDelay Playground önerisi',
    empty: 'Önce önerini yaz.',
    copied: 'Önerin kopyalandı.',
    dmCopied: 'Önerin kopyalandı. Instagram’da mesaja yapıştırabilirsin.',
    sending: 'Önerin iletiliyor…',
    accepted: 'Gönderim kabul edildi',
    failed: 'Gönderimi doğrulayamadık. Metnin burada duruyor.',
    limited:
      'Gönderim servisi şu anda yoğun. Daha sonra tekrar deneyebilir veya e-postayı kullanabilirsin.',
    emailFallback: 'E-posta taslağı aç',
    manual: 'Metni aşağıdan seçip kopyalayabilirsin.',
    manualLabel: 'Kopyalanacak öneri metni',
  },
  en: {
    title: 'Got an <em>idea?</em>',
    waiting: 'Waiting…',
    typing: 'Typing…',
    ready: 'Ready to send',
    priority: 'Priority',
    levels: ['Very low', 'Low', 'Normal', 'Important', 'High', 'Critical'],
    retry: 'Try again',
    author: 'Name',
    optional: 'Optional',
    nameHint: 'Name (optional)',
    anonymous: 'Anonymous',
    add: 'Add a screenshot',
    shot: 'Screenshot',
    preview: 'Enlarge screenshot',
    remove: 'Remove screenshot',
    preparing: 'Preparing image…',
    invalid: 'We couldn’t open that image. Choose a PNG or JPG.',
    large: 'Choose an image up to 5 MB.',
    dimensions: 'Use an image up to 16 megapixels and 8192 pixels per side.',
    oneFile:
      'One image per suggestion. Remove your current image to replace it.',
    privacy:
      'Hide private details before sending. We remove location data and the original filename.',
    manualFile: 'Attach the image separately in a DM or email draft.',
    download: 'Save image',
    receipt: 'Feedback',
    printing: 'Printing…',
    tear: 'Tear off',
    pull: 'Pull down to tear',
    done: 'Your receipt is ready',
    thanks: 'Thank you for your valuable feedback!',
    another: 'New suggestion',
    close: 'Close',
    category: 'Topic',
    message: 'Your suggestion',
    placeholder: 'What would you change in NoDelay?',
    email: 'Send suggestion',
    dm: 'Copy and open DM',
    copy: 'Copy suggestion',
    note: 'Google forwards this form and any screenshot to NoDelay.',
    subject: 'NoDelay Playground suggestion',
    empty: 'Write your suggestion first.',
    copied: 'Suggestion copied.',
    dmCopied: 'Suggestion copied. Paste it into your Instagram message.',
    sending: 'Submitting your suggestion…',
    accepted: 'Submission accepted',
    failed: 'We couldn’t confirm submission. Your text is still here.',
    limited: 'The submission service is busy. Try again later or use email.',
    emailFallback: 'Open email draft',
    manual: 'Select and copy the text below.',
    manualLabel: 'Suggestion text to copy',
  },
}

function mountFeedback(section) {
  if (section.dataset.ready) return
  const language =
    new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'tr'
  const t = labels[language]
  section.dataset.ready = 'true'
  section.setAttribute('aria-labelledby', 'feedback-title')
  // The template only interpolates fixed translations and configuration.
  const icon = (drawing) =>
    `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`
  section.innerHTML = `
    <canvas class="fb-terrain" aria-hidden="true"></canvas>
    <div class="fb-layout">
      <div class="fb-orbit" aria-hidden="true">
        <canvas class="fb-orb" width="240" height="240"></canvas>
        <svg class="fb-run" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9"></circle>
          <path></path><path d="M15.25 8.75 8.75 15.25"></path>
        </svg>
      </div>
      <span class="fb-activity" role="status">${t.waiting}</span>
      <h2 id="feedback-title">${t.title}</h2>
      <form class="fb-card" aria-labelledby="feedback-title">
        <input type="text" name="_honey" tabindex="-1" hidden autocomplete="off">
        <div class="fb-composer fb-upload">
          <input type="file" class="fb-file" hidden accept="image/png,image/jpeg" aria-label="${t.add}">
          <div class="fb-preview" hidden>
            <button type="button" class="fb-thumb" aria-label="${t.preview}"><img alt=""></button>
            <div>${t.shot}<small class="fb-size"></small></div>
            <button type="button" class="fb-remove" aria-label="${t.remove}">×</button>
            <p>${t.privacy} ${t.manualFile} <a class="fb-download" download>${t.download}</a></p>
          </div>
          <div class="fb-file-error" role="status"></div>
          <dialog class="fb-lightbox" aria-label="${t.preview}">
            <img alt="${t.shot}"><button type="button" aria-label="${t.close}">×</button>
          </dialog>
          <textarea id="feedback-message" name="suggestion" aria-label="${t.message}" placeholder="${t.placeholder}" rows="2" maxlength="${limit}" required aria-describedby="feedback-note"></textarea>
          <div class="fb-toolbar">
            <button class="fb-pick" type="button" title="${t.add} · PNG / JPG · 5 MB" aria-label="${t.add} · PNG / JPG · 5 MB">
              ${icon('<path d="M5 12h14M12 5v14"/>')}
            </button>
            <label class="fb-topic-picker">
              ${icon('<path d="M3 4v7.6l9.1 9.1a1.5 1.5 0 0 0 2.1 0l6.5-6.5a1.5 1.5 0 0 0 0-2.1L11.6 3H4a1 1 0 0 0-1 1Z"/><circle cx="8" cy="8" r="1.15"/>')}
              <span aria-hidden="true">${topics[0][language]}</span>
              ${icon('<path d="m6 9 6 6 6-6"/>')}
              <select name="topic" aria-label="${t.category}">${topics.map((topic) => `<option value="${topic.id}">${topic[language]}</option>`).join('')}</select>
            </label>
            <label class="fb-identity">
              ${icon('<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>')}
              <input class="fb-name" type="text" id="feedback-name" name="author" aria-label="${t.author} · ${t.optional}" autocomplete="nickname" maxlength="48" placeholder="${t.nameHint}">
            </label>
            <span class="fb-count" aria-hidden="true">0 / ${limit}</span>
            <button class="fb-email" type="submit" aria-label="${t.email}" title="${t.email}" disabled>
              ${icon('<path d="M12 20V4m-7 7 7-7 7 7"/>')}
            </button>
          </div>
        </div>
        <div class="fb-priority">
          <label for="feedback-priority">${t.priority}<strong></strong></label>
          <div class="fb-slider">
            <div class="fb-rail" aria-hidden="true">
              <div class="fb-stream"></div>
              <div class="fb-ticks">${t.levels.map(() => '<i></i>').join('')}</div>
              <div class="fb-handle"></div>
            </div>
            <input aria-label="${t.priority}" id="feedback-priority" name="priority" type="range" min="0" max="${t.levels.length - 1}" value="2" step="1">
          </div>
        </div>
        <div class="fb-result">
          <span class="fb-status" role="status"></span>
          <a class="fb-fallback" href="mailto:${email}" hidden>${t.emailFallback} ↗</a>
          <textarea class="fb-manual" aria-label="${t.manualLabel}" rows="3" readonly hidden></textarea>
        </div>
        <div class="fb-actions">
          <button type="button" class="fb-copy">${icon('<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v7a2 2 0 0 0 2 2"/>')}${t.copy}</button>
          <a class="fb-dm" href="${instagram}" target="_blank" rel="noopener noreferrer">${icon('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>')}${t.dm}</a>
        </div>
        <p id="feedback-note">${t.note}</p>
      </form>
    </div>
  `
  const form = section.querySelector('form')
  const message = form.elements.suggestion
  const count = section.querySelector('.fb-count')
  const status = section.querySelector('.fb-status')
  const manual = section.querySelector('.fb-manual')
  const send = section.querySelector('.fb-email')
  const fallback = section.querySelector('.fb-fallback')
  const priority = form.elements.priority
  const topicLabel = form.querySelector('.fb-topic-picker span')
  const motion = setupMotion(section, t)
  let submitting = false
  let reference
  const printReceipt = setupReceipt(section, t, language)
  const upload = setupScreenshot(form, t, updateForm)
  const controls = form.querySelectorAll(
    'input, select, .fb-remove, .fb-pick, .fb-copy, #feedback-message',
  )
  function syncDraft() {
    const hasText = Boolean(message.value.trim())
    send.disabled = submitting || upload.preparing || !hasText
    form.classList.toggle('has-draft', hasText || Boolean(upload.file))
    topicLabel.textContent = form.elements.topic.selectedOptions[0].textContent
    count.textContent = message.value.length + ' / ' + limit
    motion.setPriority(priority.valueAsNumber)
  }
  syncDraft()

  function updateForm() {
    reference = undefined
    status.textContent = ''
    manual.hidden = fallback.hidden = true
    syncDraft()
    motion.draft(Boolean(message.value.trim()), upload.preparing)
  }

  function draft() {
    const suggestion = message.value.trim()
    message.setCustomValidity(suggestion ? '' : t.empty)
    if (!form.reportValidity()) return
    const author = form.elements.author.value.trim()
    const topicIndex = Number(form.elements.topic.value)
    const topic = topics.find(({ id }) => id === topicIndex)?.[language]
    if (!topic) return
    const priorityLabel = t.levels[priority.valueAsNumber]
    return {
      subject: t.subject + ' — ' + topic,
      topic,
      topicIndex,
      priority: priority.valueAsNumber,
      priorityLabel,
      author,
      file: upload.file,
      suggestion,
      body:
        (author ? t.author + ': ' + author + '\n' : '') +
        t.category +
        ': ' +
        topic +
        '\n' +
        t.priority +
        ': ' +
        priorityLabel +
        '\n\n' +
        suggestion,
    }
  }

  function showManual(text) {
    manual.value = text
    manual.hidden = false
  }

  async function copy(text, nextStatus) {
    try {
      await navigator.clipboard.writeText(text)
      manual.hidden = true
      status.textContent = nextStatus
    } catch {
      showManual(text)
      status.textContent = t.manual
    }
  }

  form.addEventListener('input', (event) => {
    message.setCustomValidity('')
    updateForm()
    if (event.target === message && message.value.trim()) motion.typing()
  })

  message.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !message.value && !upload.file) message.blur()
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.isComposing ||
      event.keyCode === 229 ||
      event.repeat
    )
      return
    if (
      window.matchMedia('(pointer: coarse)').matches &&
      !event.ctrlKey &&
      !event.metaKey
    )
      return
    event.preventDefault()
    if (!send.disabled) form.requestSubmit()
  })
  form.elements.author.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      message.focus()
    }
  })

  function showFailure(text, value) {
    status.textContent = text
    const params = new URLSearchParams({
      subject: value.subject,
      body: value.body,
    })
    const address =
      'mailto:' + email + '?' + params.toString().replaceAll('+', '%20')
    if (address.length > 1800) showManual(value.body)
    fallback.href = address.length <= 1800 ? address : 'mailto:' + email
    fallback.hidden = false
  }

  function encodeImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (submitting || upload.preparing) return
    const value = draft()
    if (!value) return
    reference ??=
      'ND-' + crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30000)
    submitting = true
    form.setAttribute('aria-busy', 'true')
    for (const control of controls) control.disabled = true
    send.disabled = true
    fallback.hidden = manual.hidden = true
    status.textContent = ''
    send.setAttribute('aria-label', t.sending)
    motion.sending()
    const sentRef = reference
    let failure = t.failed
    try {
      // A simple POST avoids a CORS preflight. Read the Google response before
      // acknowledging, and reuse the reference if this request times out.
      const response = await fetch(feedbackEndpoint, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({
          reference: sentRef,
          author: value.author,
          topic: value.topicIndex,
          priority: value.priority,
          suggestion: value.suggestion,
          website: form.elements._honey.value,
          png: value.file ? await encodeImage(value.file) : undefined,
        }),
        signal: controller.signal,
      })
      const data = await response.json()
      if (response.status === 429 || data.status === 'busy') failure = t.limited
      else if (
        response.ok &&
        data.status === 'accepted' &&
        data.reference === sentRef
      )
        failure = ''
    } catch {
      failure = t.failed
    } finally {
      clearTimeout(timeout)
      // An unavailable animation must not strand an accepted submission.
      await motion.finish(!failure).catch(() => {
        window.console.warn('Feedback status animation unavailable')
      })
      submitting = false
      send.setAttribute('aria-label', t.email)
      form.removeAttribute('aria-busy')
      for (const control of controls) control.disabled = false
      syncDraft()
    }
    if (failure) return showFailure(failure, value)
    form.reset()
    upload.clear()
    status.textContent = t.accepted + ' · ' + sentRef
    printReceipt(value, sentRef)
  })

  section.querySelector('.fb-dm').addEventListener('click', (event) => {
    if (submitting) {
      event.preventDefault()
      return
    }
    const value = draft()
    if (!value) {
      event.preventDefault()
      return
    }
    void copy(value.body, t.dmCopied)
  })

  section.querySelector('.fb-copy').addEventListener('click', () => {
    const value = draft()
    if (value) void copy(value.body, t.copied)
  })

  manual.addEventListener('focus', () => manual.select())
}

// Earlier sections change height as their fonts and previews load. Keep a
// direct link aligned only until the visitor starts interacting.
function alignFeedbackLink(section) {
  if (location.hash !== '#oneriler') return
  const controls = new AbortController()
  const observer = new ResizeObserver(() => {
    if (location.hash === '#oneriler')
      section.scrollIntoView({ behavior: 'instant' })
  })
  const stop = () => {
    observer.disconnect()
    controls.abort()
    clearTimeout(timer)
  }
  const timer = setTimeout(stop, 3000)
  for (const event of ['wheel', 'pointerdown', 'keydown', 'hashchange']) {
    window.addEventListener(event, stop, {
      once: true,
      passive: true,
      signal: controls.signal,
    })
  }
  observer.observe(section.parentElement)
}

const container = document.getElementById('root')
if (container) {
  const observer = new MutationObserver(start)
  function start() {
    const section = container.querySelector('[data-playground-feedback]')
    if (!section) return
    observer.disconnect()
    mountFeedback(section)
    alignFeedbackLink(section)
  }
  observer.observe(container, { childList: true, subtree: true })
  start()
}

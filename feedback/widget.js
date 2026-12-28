/* global AbortController, FileReader, MutationObserver, ResizeObserver, URLSearchParams, clearTimeout, crypto, document, fetch, location, navigator, setTimeout, window */
import { setupReceipt } from './receipt.js'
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
    intro:
      'NoDelay’de neyi değiştirelim? Yeni bir özellik öner ya da takıldığın yeri göster.',
    author: 'Adın',
    optional: 'İsteğe bağlı',
    nameHint: 'Adın veya kullanıcı adın',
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
    placeholder: 'Şöyle bir şey olsa kullanırdım…',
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
    intro:
      'What would you change in NoDelay? Suggest a feature or show us where you got stuck.',
    author: 'Name',
    optional: 'Optional',
    nameHint: 'Name or username',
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
    placeholder: 'I’d love it if…',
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
  section.innerHTML = `
    <div class="fb-layout">
      <div class="fb-intro">
        <div class="fb-flight" aria-hidden="true"><i></i><i></i><i></i></div>
        <h2 id="feedback-title">${t.title}</h2>
        <p>${t.intro}</p>
      </div>
      <form class="fb-card" aria-labelledby="feedback-title">
        <input type="text" name="_honey" tabindex="-1" hidden autocomplete="off">
        <div class="fb-label-row"><label for="feedback-name">${t.author}</label><span>${t.optional}</span></div>
        <input class="fb-name" type="text" id="feedback-name" name="author" autocomplete="nickname" maxlength="48" placeholder="${t.nameHint}">
        <fieldset>
          <legend>${t.category}</legend>
          <div class="fb-topics">
            ${topics
              .map(
                (topic) => `
              <label>
                <input type="radio" name="topic" value="${topic.id}" ${topic.id === 0 ? 'checked' : ''}>
                <span>${topic[language]}</span>
              </label>`,
              )
              .join('')}
          </div>
        </fieldset>
        <div class="fb-label-row">
          <label for="feedback-message">${t.message}</label>
          <span class="fb-count" aria-hidden="true">0 / ${limit}</span>
        </div>
        <textarea id="feedback-message" name="suggestion" placeholder="${t.placeholder}" maxlength="${limit}" required aria-describedby="feedback-note"></textarea>
        <div class="fb-upload">
          <input type="file" class="fb-file" hidden accept="image/png,image/jpeg" aria-label="${t.add}">
          <button class="fb-pick" type="button">
            <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8M3 17l5-5 4 4 3-3 6 6M19 2v6m-3-3h6"/><circle cx="9" cy="8" r="1"/></svg>
            <span>${t.add}</span><small>PNG / JPG · 5 MB</small>
          </button>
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
        </div>
        <div class="fb-actions">
          <button class="fb-email" type="submit"><b>${t.email}</b> <svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m21 3-6 18-4-8-8-4 18-6Zm0 0-10 10"/></svg></button>
          <a class="fb-dm" href="${instagram}" target="_blank" rel="noopener noreferrer">${t.dm} <span aria-hidden="true">↗</span></a>
        </div>
        <div class="fb-details">
          <p id="feedback-note">${t.note}</p>
          <button type="button" class="fb-copy">${t.copy}</button>
        </div>
        <p class="fb-status" role="status"></p>
        <a class="fb-fallback" href="mailto:${email}" hidden>${t.emailFallback} <span aria-hidden="true">↗</span></a>
        <textarea class="fb-manual" aria-label="${t.manualLabel}" rows="3" readonly hidden></textarea>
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
  let submitting = false
  let reference
  const printReceipt = setupReceipt(section, t, language)
  const upload = setupScreenshot(form, t, updateForm)
  const controls = form.querySelectorAll(
    'input, .fb-remove, .fb-pick, .fb-copy, #feedback-message',
  )
  function updateForm() {
    reference = undefined
    status.textContent = ''
    manual.hidden = fallback.hidden = true
    send.disabled = submitting || upload.preparing
  }

  function draft() {
    const suggestion = message.value.trim()
    message.setCustomValidity(suggestion ? '' : t.empty)
    if (!form.reportValidity()) return
    const author = form.elements.author.value.trim()
    const topicIndex = Number(form.elements.topic.value)
    const topic = topics.find(({ id }) => id === topicIndex)?.[language]
    if (!topic) return
    return {
      subject: t.subject + ' — ' + topic,
      topic,
      topicIndex,
      author,
      file: upload.file,
      suggestion,
      body:
        (author ? t.author + ': ' + author + '\n' : '') +
        t.category +
        ': ' +
        topic +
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

  form.addEventListener('input', () => {
    message.setCustomValidity('')
    count.textContent = message.value.length + ' / ' + limit
    updateForm()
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
    for (const control of controls) control.disabled = true
    send.disabled = true
    fallback.hidden = manual.hidden = true
    status.textContent = t.sending
    send.querySelector('b').textContent = t.sending
    const sentRef = reference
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
          suggestion: value.suggestion,
          website: form.elements._honey.value,
          png: value.file ? await encodeImage(value.file) : undefined,
        }),
        signal: controller.signal,
      })
      const data = await response.json()
      if (response.status === 429 || data.status === 'busy')
        return showFailure(t.limited, value)
      if (
        !response.ok ||
        data.status !== 'accepted' ||
        data.reference !== sentRef
      ) {
        return showFailure(t.failed, value)
      }
    } catch {
      return showFailure(t.failed, value)
    } finally {
      clearTimeout(timeout)
      submitting = false
      for (const control of controls) control.disabled = false
      send.disabled = false
      send.querySelector('b').textContent = t.email
    }
    form.reset()
    count.textContent = '0 / ' + limit
    upload.clear()
    status.textContent = t.accepted + ' · ' + sentRef
    printReceipt(value, sentRef)
  })

  section.querySelector('.fb-dm').addEventListener('click', (event) => {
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

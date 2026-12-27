const email = 'nodelaysoftware@gmail.com'
const feedbackEndpoint = 'https://formsubmit.co/ajax/' + email
const instagram = 'https://ig.me/m/nodelay.app'
const limit = 600

const labels = {
  tr: {
    title: 'Bir fikrin mi var?',
    intro: 'Playground’da neyi görmek ya da neyi daha iyi yapmak isterdin?',
    formTitle: 'Önerini yaz',
    category: 'Konu',
    topics: ['Yeni özellik', 'Tasarım ve kullanım', 'Hata bildirimi', 'Diğer'],
    message: 'Önerin',
    placeholder: 'Şöyle bir şey olsa kullanırdım…',
    email: 'Öneriyi gönder',
    dm: 'Kopyala ve DM aç',
    copy: 'Metni kopyala',
    note: 'Önerini FormSubmit üzerinden NoDelay’e e-posta olarak iletiriz.',
    subject: 'NoDelay Playground önerisi',
    empty: 'Önce önerini yaz.',
    copied: 'Önerin kopyalandı.',
    dmCopied: 'Önerin kopyalandı. Instagram’da mesaja yapıştırabilirsin.',
    sending: 'Önerin iletiliyor…',
    accepted: 'Önerin gönderim servisine ulaştı. Teşekkürler!',
    activation:
      'E-posta kurulumu doğrulama bekliyor. İstersen önerini e-postayla iletebilirsin.',
    failed: 'Gönderimi doğrulayamadık. Metnin burada duruyor.',
    limited:
      'Gönderim servisi şu anda yoğun. Daha sonra tekrar deneyebilir veya e-postayı kullanabilirsin.',
    emailFallback: 'E-posta taslağı aç',
    manual: 'Metni aşağıdan seçip kopyalayabilirsin.',
    manualLabel: 'Kopyalanacak öneri metni',
  },
  en: {
    title: 'Have an idea?',
    intro: 'What would you like to see or improve in the Playground?',
    formTitle: 'Share your suggestion',
    category: 'Topic',
    topics: ['Feature idea', 'Design and usability', 'Bug report', 'Other'],
    message: 'Your suggestion',
    placeholder: 'I’d love it if…',
    email: 'Send suggestion',
    dm: 'Copy and open DM',
    copy: 'Copy suggestion',
    note: 'We use FormSubmit to email your suggestion to NoDelay.',
    subject: 'NoDelay Playground suggestion',
    empty: 'Write your suggestion first.',
    copied: 'Suggestion copied.',
    dmCopied: 'Suggestion copied. Paste it into your Instagram message.',
    sending: 'Submitting your suggestion…',
    accepted: 'Your suggestion reached the submission service. Thank you!',
    activation:
      'Email setup needs verification. You can send your suggestion by email instead.',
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
        <h2 id="feedback-title">${t.title}</h2>
        <p>${t.intro}</p>
      </div>
      <form class="fb-card">
        <input type="text" name="_honey" tabindex="-1" hidden autocomplete="off">
        <h3>${t.formTitle}</h3>
        <fieldset>
          <legend>${t.category}</legend>
          <div class="fb-topics">
            ${t.topics
              .map(
                (topic, index) => `
              <label>
                <input type="radio" name="topic" value="${topic}" ${index === 0 ? 'checked' : ''}>
                <span>${topic}</span>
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
        <div class="fb-actions">
          <button class="fb-email" type="submit">${t.email} <span aria-hidden="true">↗</span></button>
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

  function draft() {
    const suggestion = message.value.trim()
    message.setCustomValidity(suggestion ? '' : t.empty)
    if (!form.reportValidity()) return
    const topic = form.elements.topic.value
    return {
      subject: t.subject + ' — ' + topic,
      topic,
      suggestion,
      body: t.category + ': ' + topic + '\n\n' + suggestion,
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

  message.addEventListener('input', () => {
    message.setCustomValidity('')
    count.textContent = message.value.length + ' / ' + limit
    if (!submitting) status.textContent = ''
    fallback.hidden = true
    manual.hidden = true
  })
  form.addEventListener('change', (event) => {
    if (event.target.name === 'topic') {
      if (!submitting) status.textContent = ''
      fallback.hidden = true
      manual.hidden = true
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

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (submitting) return
    const value = draft()
    if (!value) return
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10_000)
    submitting = true
    send.disabled = true
    fallback.hidden = true
    manual.hidden = true
    status.textContent = t.sending
    try {
      const result = await fetch(feedbackEndpoint, {
        method: 'POST',
        credentials: 'omit',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          _subject: value.subject,
          _url: 'https://hsnozgnn.github.io/nodelay-playground/#oneriler',
          _honey: form.elements._honey.value,
          topic: value.topic,
          suggestion: value.suggestion,
        }),
        signal: controller.signal,
      })
      if (result.status === 429) {
        showFailure(t.limited, value)
        return
      }
      const data = await result.json()
      if (/activat|confirm|verif/i.test(String(data.message ?? ''))) {
        showFailure(t.activation, value)
        return
      }
      if (!result.ok || !(data.success === true || data.success === 'true')) {
        showFailure(t.failed, value)
        return
      }
      if (
        message.value.trim() === value.suggestion &&
        form.elements.topic.value === value.topic
      ) {
        message.value = ''
        count.textContent = '0 / ' + limit
      }
      status.textContent = t.accepted
    } catch {
      showFailure(t.failed, value)
    } finally {
      clearTimeout(timeout)
      submitting = false
      send.disabled = false
    }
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

const container = document.getElementById('root')
if (container) {
  const observer = new MutationObserver(start)
  function start() {
    const section = container.querySelector('[data-playground-feedback]')
    if (!section) return
    observer.disconnect()
    mountFeedback(section)
  }
  observer.observe(container, { childList: true, subtree: true })
  start()
}

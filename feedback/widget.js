const email = 'nodelaysoftware@gmail.com'
const feedbackEndpoint = 'https://formsubmit.co/' + email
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
    note: 'Önerin FormSubmit üzerinden iletilir. Gönderim ekranı ayrı sekmede açılır.',
    subject: 'NoDelay Playground önerisi',
    empty: 'Önce önerini yaz.',
    copied: 'Önerin kopyalandı.',
    dmCopied: 'Önerin kopyalandı. Instagram’da mesaja yapıştırabilirsin.',
    sending: 'Gönderim doğrulaması açılıyor…',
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
    note: 'Your suggestion goes to NoDelay through FormSubmit. The submission screen opens in a new tab.',
    subject: 'NoDelay Playground suggestion',
    empty: 'Write your suggestion first.',
    copied: 'Suggestion copied.',
    dmCopied: 'Suggestion copied. Paste it into your Instagram message.',
    sending: 'Opening submission verification…',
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
      <form class="fb-card" action="${feedbackEndpoint}" method="post" target="_blank" rel="noopener">
        <input type="hidden" name="_subject" value="${t.subject}">
        <input type="hidden" name="_url" value="https://hsnozgnn.github.io/nodelay-playground/#oneriler">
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
        <textarea class="fb-manual" aria-label="${t.manualLabel}" rows="3" readonly hidden></textarea>
      </form>
    </div>
  `
  const form = section.querySelector('form')
  const message = form.elements.suggestion
  const count = section.querySelector('.fb-count')
  const status = section.querySelector('.fb-status')
  const manual = section.querySelector('.fb-manual')

  function draft() {
    const suggestion = message.value.trim()
    message.setCustomValidity(suggestion ? '' : t.empty)
    if (!form.reportValidity()) return
    const topic = form.elements.topic.value
    return {
      subject: t.subject + ' — ' + topic,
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
    status.textContent = ''
    manual.hidden = true
  })
  form.addEventListener('change', (event) => {
    if (event.target.name === 'topic') {
      status.textContent = ''
      manual.hidden = true
    }
  })

  form.addEventListener('submit', (event) => {
    const value = draft()
    if (!value) {
      event.preventDefault()
      return
    }
    form.elements._subject.value = value.subject
    message.value = message.value.trim()
    status.textContent = t.sending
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

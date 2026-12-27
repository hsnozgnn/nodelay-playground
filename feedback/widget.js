const email = 'nodelaysoftware@gmail.com'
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
    email: 'E-posta taslağı aç',
    dm: 'Kopyala ve DM aç',
    copy: 'Metni kopyala',
    note: 'Form bir taslak hazırlar. Son gönderimi e-posta uygulamanda veya Instagram’da yaparsın.',
    subject: 'NoDelay Playground önerisi',
    empty: 'Önce önerini yaz.',
    copied: 'Önerin kopyalandı.',
    dmCopied: 'Önerin kopyalandı. Instagram’da mesaja yapıştırabilirsin.',
    mailReady: 'E-posta taslağında önerini kontrol edip gönderebilirsin.',
    mailLong:
      'Metin e-posta bağlantısı için uzun. Kopyalayıp açılan taslağa yapıştırabilirsin.',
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
    email: 'Open email draft',
    dm: 'Copy and open DM',
    copy: 'Copy suggestion',
    note: 'This form prepares a draft. You send it from your email app or Instagram.',
    subject: 'NoDelay Playground suggestion',
    empty: 'Write your suggestion first.',
    copied: 'Suggestion copied.',
    dmCopied: 'Suggestion copied. Paste it into your Instagram message.',
    mailReady: 'Review the draft in your email app before sending.',
    mailLong:
      'The text is too long for an email link. Copy and paste it into the draft.',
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
        <div class="fb-channels">
          <a href="mailto:${email}">${email} <span aria-hidden="true">↗</span></a>
          <a href="${instagram}" target="_blank" rel="noopener noreferrer">Instagram · @nodelay.app <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <form class="fb-card">
        <h3>${t.formTitle}</h3>
        <fieldset>
          <legend>${t.category}</legend>
          <div class="fb-topics">
            ${t.topics
              .map(
                (topic, index) => `
              <label>
                <input type="radio" name="topic" value="${index}" ${index === 0 ? 'checked' : ''}>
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
        <a class="fb-email-link" hidden></a>
      </form>
    </div>
  `
  const form = section.querySelector('form')
  const message = form.elements.suggestion
  const count = section.querySelector('.fb-count')
  const status = section.querySelector('.fb-status')
  const manual = section.querySelector('.fb-manual')
  const emailLink = section.querySelector('.fb-email-link')

  function draft() {
    const suggestion = message.value.trim()
    message.setCustomValidity(suggestion ? '' : t.empty)
    if (!form.reportValidity()) return
    const topic = t.topics[Number(form.elements.topic.value)]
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
    event.preventDefault()
    const value = draft()
    if (!value) return
    const subject =
      'mailto:' + email + '?subject=' + encodeURIComponent(value.subject)
    const address =
      subject + '&body=' + encodeURIComponent(value.body.toWellFormed())
    const fits = address.length <= 1800
    manual.hidden = fits
    if (!fits) showManual(value.body)
    status.textContent = fits ? t.mailReady : t.mailLong
    emailLink.href = fits ? address : subject
    emailLink.click()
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

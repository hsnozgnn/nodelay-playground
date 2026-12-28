/* global document, getComputedStyle, matchMedia */
// The paper moves in short feeds, with longer pauses at the dividers.
function feedFrames() {
  const frames = [{ transform: 'translateY(-100%)' }]
  for (let line = 1; line <= 21; line++) {
    const step = { transform: 'translateY(' + (line / 21 - 1) * 100 + '%)' }
    frames.push(step, step)
    if ([4, 11, 16].includes(line)) frames.push(step, step)
  }
  return frames
}

export function setupReceipt(section, t, language) {
  const dialog = document.createElement('dialog')
  dialog.className = 'fb-receipt'
  dialog.setAttribute('aria-labelledby', 'fb-receipt-title')
  dialog.innerHTML = `
    <div class="fb-printer">
      <div class="fb-screen">
        <div><strong id="fb-receipt-title">${t.accepted}</strong>
          <span class="fb-print-status" role="status"></span></div>
        <button type="button" class="fb-close" aria-label="${t.close}" autofocus>×</button>
      </div>
      <button type="button" class="fb-tear"></button>
      <div class="fb-slot"></div>
    </div>
    <div class="fb-roll">
      <div class="fb-slip">
        <article class="fb-paper">
          <div class="fb-brand"><img src="./mark.svg" width="27" height="27" alt="" draggable="false">NoDelay</div>
          <div class="fb-line"><b>${t.receipt}</b><time></time></div>
          <hr>
          <div class="fb-line"><span>${t.author}</span><bdi class="fb-from"></bdi></div>
          <div class="fb-line"><span>${t.category}</span><b class="fb-topic"></b></div>
          <div class="fb-line"><span>${t.priority}</span><b class="fb-priority-value"></b></div>
          <p class="fb-excerpt" dir="auto"></p>
          <div class="fb-line fb-included"><span>${t.shot}</span><b>× 1</b></div>
          <hr>
          <strong class="fb-thanks">${t.thanks}</strong>
          <div class="fb-bars" aria-hidden="true"></div>
          <div class="fb-ref"></div>
        </article>
      </div>
    </div>`
  section.append(dialog)
  const slip = dialog.querySelector('.fb-slip')
  const action = dialog.querySelector('.fb-tear')
  const status = dialog.querySelector('.fb-print-status')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let animation
  let drag

  function phase(name, label, button) {
    dialog.dataset.phase = name
    status.textContent = label
    action.textContent = button
    action.disabled = name === 'printing'
  }

  function ready() {
    phase('ready', t.pull, t.tear)
  }

  function release(torn) {
    const from = slip.style.transform || 'none'
    slip.style.transform = ''
    if (torn) phase('torn', t.done, t.another)
    if (reduce.matches) return
    animation = slip.animate(
      [{ transform: from }, { transform: getComputedStyle(slip).transform }],
      { duration: 410, easing: 'cubic-bezier(.18,1.5,.36,1)' },
    )
  }

  action.addEventListener('click', () => {
    if (dialog.dataset.phase === 'torn') {
      dialog.close()
      section.querySelector('#feedback-message').focus()
    } else if (!drag) release(true)
  })
  slip.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0 || dialog.dataset.phase !== 'ready') return
    animation?.cancel()
    slip.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId }
  })
  slip.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return
    const dy = Math.max(0, event.clientY - drag.y)
    const dx = Math.max(-70, Math.min(70, event.clientX - drag.x))
    if (!reduce.matches) {
      slip.style.transform =
        'translateY(' +
        Math.min(19, dy * 0.24) +
        'px) rotate(' +
        -dx * 0.022 +
        'deg)'
    }
    if (dy >= 74) {
      drag = null
      slip.releasePointerCapture(event.pointerId)
      release(true)
    }
  })
  slip.addEventListener('lostpointercapture', (event) => {
    if (drag?.id !== event.pointerId) return
    drag = null
    release(false)
  })
  dialog
    .querySelector('.fb-close')
    .addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })
  dialog.addEventListener('close', () => {
    drag = null
    animation?.cancel()
    slip.style.transform = ''
    dialog.querySelector('.fb-from').textContent = ''
    dialog.querySelector('.fb-excerpt').textContent = ''
  })

  return (value, reference) => {
    dialog.querySelector('time').textContent = new Intl.DateTimeFormat(
      language === 'tr' ? 'tr-TR' : 'en-GB',
      { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' },
    ).format(new Date())
    dialog.querySelector('.fb-from').textContent = value.author || t.anonymous
    dialog.querySelector('.fb-topic').textContent = value.topic
    dialog.querySelector('.fb-priority-value').textContent = value.priorityLabel
    dialog.querySelector('.fb-excerpt').textContent = value.suggestion
    dialog.querySelector('.fb-included').hidden = !value.file
    dialog.querySelector('.fb-ref').textContent = reference
    phase('printing', t.printing, t.printing)
    dialog.showModal()
    dialog.scrollTop = 0
    if (reduce.matches) return ready()
    animation = slip.animate(feedFrames(), { duration: 1900, easing: 'linear' })
    animation.onfinish = ready
  }
}

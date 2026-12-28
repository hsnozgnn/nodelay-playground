/* global document, IntersectionObserver, ResizeObserver, matchMedia, window, requestAnimationFrame, cancelAnimationFrame, clearTimeout, setTimeout */

// The large dot field only needs repainting on resize.
function drawTerrain(canvas) {
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (!w || !h) return
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5, 2200 / w)
  canvas.width = Math.round(w * ratio)
  canvas.height = Math.round(h * ratio)
  const g = canvas.getContext('2d')
  if (!g) return
  g.scale(ratio, ratio)
  const span = Math.min(w * 0.58, 1120)
  for (const side of [0, 1]) {
    g.save()
    if (side) {
      g.translate(w, 0)
      g.scale(-1, 1)
    }
    for (let j = 0; j < 57; j++) {
      const z = j / 56
      const pitch = 6 + z * 5
      for (let col = 0; col * pitch < span; col++) {
        const x = (col + (j % 2) * 0.45) * pitch
        const u = x / span
        const phase = u * 6.6 - z * 2.7 + (side ? 0.85 : -0.32)
        const wave =
          Math.cos(phase) * 0.15 + 0.052 * Math.sin(phase * 1.96 + z * 2)
        const y =
          h *
          (0.45 +
            z * 0.52 -
            wave * (1 - u * 0.35) +
            (side ? -0.045 : 0.03) +
            u * 0.13)
        const crest = (1 + Math.cos(phase + z * 2.5 - 1.75)) * 0.5
        const strength =
          (0.14 + 0.78 * crest * crest) *
          Math.pow(1 - u, 1.32) *
          Math.pow(1 - z, 0.62)
        if (strength < 0.012) continue
        g.globalAlpha = strength
        g.fillStyle = z < 0.32 ? '#dcffa5' : '#b9ed7b'
        const size = 0.9 + 1.6 * strength + z * 0.6
        g.fillRect(x, y, size, size)
      }
    }
    g.restore()
  }
}

// Rotate points evenly distributed over a sphere, with a travelling highlight.
function drawOrb(canvas) {
  const g = canvas.getContext('2d')
  if (!g) return () => {}
  const dots = Array.from({ length: 392 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 392
    const radius = Math.sqrt(1 - y * y)
    const angle = i * Math.PI * (3 - Math.sqrt(5))
    return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius }
  })
  return (angle, activity) => {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const head = angle * 2.2
    const hx = Math.cos(head),
      hz = Math.sin(head),
      hy = 0.63 * Math.sin(head * 0.77)
    g.clearRect(0, 0, 240, 240)
    for (const dot of dots) {
      const x = dot.x * c + dot.z * s
      const z = dot.z * c - dot.x * s
      const y = dot.y * 0.94 - z * 0.341
      const depth = (z * 0.94 + dot.y * 0.341 + 1) * 0.5
      const light = Math.max(0, x * hx + z * hz - (dot.y - hy) ** 2 * 3) ** 5
      const pulse = Math.sin(dot.y * 9 + angle * 6)
      const distance = 99 + activity * pulse * 9
      const r =
        1.15 + depth ** 3 * 2.85 + light * 2 + activity * (1 + pulse) * 0.68
      g.fillStyle = light > 0.55 ? '#fcfff0' : '#d6ff96'
      g.globalAlpha = Math.min(1, 0.11 + 0.84 * depth ** 2 + light * 0.55)
      g.beginPath()
      g.arc(120 + x * distance, 120 + y * distance, r, 0, Math.PI * 2)
      g.fill()
    }
  }
}

// A single moving dash traces the circumference, the short lead and the mark.
function conclude(svg, success, reduced) {
  const [pen, bar] = svg.querySelectorAll('path')
  const ring = 2 * Math.PI * 9
  pen.setAttribute(
    'd',
    success
      ? 'M3 12a9 9 0 1 1 18 0a9 9 0 1 1-18 0L6.6 12.2l3.6 3.6 7.3-7.4'
      : 'M5.636 5.636a9 9 0 1 1 12.728 12.728a9 9 0 1 1-12.728-12.728L8.75 8.75l6.5 6.5',
  )
  const total = pen.getTotalLength()
  const dash = (start, end) => ({
    strokeDasharray: [end - start, total + 1].join(' '),
    strokeDashoffset: String(-start),
  })
  const final = dash(ring + (success ? 3.6 : 4.4), total)
  Object.assign(pen.style, final)
  bar.style.opacity = success ? '0' : '1'
  if (reduced) return Promise.resolve()
  const animation = pen.animate(
    [dash(0, ring * 0.68), { ...dash(0, ring), offset: 0.27 }, final],
    { duration: 610, easing: 'ease-in-out' },
  )
  if (!success)
    bar.animate([{ strokeDasharray: '0 10' }, { strokeDasharray: '10 10' }], {
      duration: 170,
      delay: 420,
      fill: 'backwards',
    })
  return animation.finished
}

function burst(handle, level) {
  const count = 8 + level * 2
  for (let i = 0; i < count; i++) {
    const pixel = document.createElement('i')
    const a = (2 * Math.PI * i) / count
    const dx = Math.cos(a) * (24 + level * 4)
    const dy = Math.sin(a) * (14 + level * 2)
    handle.append(pixel)
    const pulse = pixel.animate(
      [
        { transform: 'scale(.4)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        {
          transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.4)',
          opacity: 0,
        },
      ],
      { duration: 390 + 70 * (i % 3), easing: 'ease-out' },
    )
    pulse.onfinish = () => pixel.remove()
  }
}

export function setupMotion(section, t) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const terrain = section.querySelector('.fb-terrain')
  const paint = drawOrb(section.querySelector('.fb-orb'))
  const activity = section.querySelector('.fb-activity')
  const priority = section.querySelector('.fb-priority')
  const range = priority.querySelector('input')
  const title = priority.querySelector('strong')
  const handle = priority.querySelector('.fb-handle')
  let visible = false,
    frame,
    previous,
    typingTimer,
    lastLevel
  let angle = 0.42,
    speed = 0
  const resize = new ResizeObserver(() => {
    if (visible) drawTerrain(terrain)
  })
  const loop = (now) => {
    const elapsed = Math.min((now - (previous ?? now)) / 1000, 0.06)
    previous = now
    const target = section.dataset.state === 'typing' ? 1 : 0
    speed += (target - speed) * (1 - Math.exp(-elapsed * 7))
    angle += elapsed * (0.45 + speed * 1.5)
    paint(angle, speed)
    frame = requestAnimationFrame(loop)
  }
  function sync() {
    const active =
      visible &&
      !document.hidden &&
      !reduce.matches &&
      !section.querySelector('dialog[open]') &&
      !['sending', 'done', 'error'].includes(section.dataset.state)
    section.classList.toggle('fb-live', active)
    if (active && frame === undefined) frame = requestAnimationFrame(loop)
    if (!active && frame !== undefined) {
      cancelAnimationFrame(frame)
      frame = previous = undefined
    }
    if (reduce.matches && visible) paint(angle, 0)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) {
      resize.observe(terrain)
      document.addEventListener('visibilitychange', sync)
      reduce.addEventListener('change', sync)
    } else {
      resize.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduce.removeEventListener('change', sync)
    }
    sync()
  })
  observer.observe(section)
  section.addEventListener('close', sync, true)
  section.addEventListener('toggle', sync, true)
  function state(name, label) {
    clearTimeout(typingTimer)
    if (section.dataset.state === name) return
    section.dataset.state = name
    activity.textContent = label
    sync()
  }
  function setPriority(level) {
    if (level === lastLevel) return
    const animate = lastLevel !== undefined && visible && !reduce.matches
    lastLevel = level
    priority.dataset.level = String(level)
    priority.style.setProperty(
      '--stop',
      (100 * level) / (t.levels.length - 1) + '%',
    )
    title.textContent = t.levels[level]
    range.setAttribute('aria-valuetext', title.textContent)
    if (!animate) return
    title.animate(
      [
        { opacity: 0.3, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 220 },
    )
    burst(handle, level)
  }
  state('waiting', t.waiting)
  return {
    setPriority,
    draft(hasText, preparing) {
      if (preparing) state('preparing', t.preparing)
      else if (!hasText) state('waiting', t.waiting)
      else if (section.dataset.state !== 'typing') state('ready', t.ready)
    },
    typing() {
      state('typing', t.typing)
      typingTimer = setTimeout(() => state('ready', t.ready), 1150)
    },
    sending() {
      state('sending', t.sending)
    },
    async finish(ok) {
      state(ok ? 'done' : 'error', ok ? t.accepted : t.retry)
      await conclude(
        section.querySelector('.fb-run'),
        ok,
        reduce.matches || document.hidden || !visible,
      )
    },
  }
}

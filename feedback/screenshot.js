/* global URL, createImageBitmap, document */
const byteLimit = 5 * 1024 * 1024
const pixelLimit = 16_777_216
const maxSide = 8192

// Check the encoded dimensions before asking the browser to allocate a bitmap.
function dimensions(bytes, type) {
  const view = new DataView(bytes)
  if (view.byteLength < 24) return
  if (type === 'image/png') {
    if (
      view.getUint32(0) !== 0x89504e47 ||
      view.getUint32(4) !== 0x0d0a1a0a ||
      view.getUint32(8) !== 13 ||
      view.getUint32(12) !== 0x49484452
    )
      return
    return [view.getUint32(16), view.getUint32(20)]
  }
  if (type !== 'image/jpeg' || view.getUint16(0) !== 0xffd8) return
  let offset = 2
  while (offset + 9 < view.byteLength) {
    if (view.getUint8(offset) !== 0xff) return
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++
    if (offset + 9 > view.byteLength) return
    const marker = view.getUint8(offset++)
    if (marker === 0xda || marker === 0xd9) return
    const length = view.getUint16(offset)
    if (length < 2 || offset + length > view.byteLength) return
    if ([0xc0, 0xc1, 0xc2].includes(marker) && length >= 8) {
      return [view.getUint16(offset + 5), view.getUint16(offset + 3)]
    }
    offset += length
  }
}

async function prepareScreenshot(file, t) {
  if (file.size > byteLimit) throw new Error(t.large)
  const size = dimensions(await file.arrayBuffer(), file.type)
  if (!size || !size[0] || !size[1]) throw new Error(t.invalid)
  const [width, height] = size
  if (width * height > pixelLimit || Math.max(width, height) > maxSide)
    throw new Error(t.dimensions)

  // Only upload a fresh raster. Neither source metadata nor the original
  // filename is passed to the form processor.
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  try {
    if (image.width * image.height !== width * height)
      throw new Error(t.invalid)
    let scale = Math.min(1, 2560 / Math.max(image.width, image.height))
    const ctx = canvas.getContext('2d', { alpha: false })
    const maxEncoded = 2 * 1024 * 1024
    for (let attempt = 0; attempt < 4; attempt++) {
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      )
      if (!blob?.size) throw new Error(t.invalid)
      if (blob.size <= maxEncoded) return blob
      scale *= Math.sqrt(maxEncoded / blob.size) * 0.9
    }
    throw new Error(t.large)
  } finally {
    image.close()
    canvas.width = canvas.height = 0
  }
}

export function setupScreenshot(form, t, onChange) {
  const input = form.querySelector('.fb-file')
  const pick = form.querySelector('.fb-pick')
  const remove = form.querySelector('.fb-remove')
  const preview = form.querySelector('.fb-preview')
  const previewButton = form.querySelector('.fb-thumb')
  const area = form.querySelector('.fb-upload')
  const detail = form.querySelector('.fb-size')
  const error = form.querySelector('.fb-file-error')
  const dialog = form.querySelector('dialog')
  const download = form.querySelector('.fb-download')
  let file
  let url
  let preparing = false

  function clear() {
    if (url) URL.revokeObjectURL(url)
    url = undefined
    file = undefined
    input.value = ''
    for (const image of area.querySelectorAll('img'))
      image.removeAttribute('src')
    download.removeAttribute('href')
    preview.hidden = true
    pick.hidden = false
    error.textContent = ''
    onChange()
  }

  async function choose(files) {
    if (!files.length || preparing || input.disabled) return
    const candidate = files[0]
    const count = files.length
    input.value = ''
    if (count !== 1 || file) {
      error.textContent = t.oneFile
      return
    }
    preparing = true
    pick.disabled = true
    error.textContent = t.preparing
    onChange()
    try {
      file = await prepareScreenshot(candidate, t)
      url = URL.createObjectURL(file)
      for (const image of area.querySelectorAll('img')) image.src = url
      detail.textContent = 'PNG · ' + Math.ceil(file.size / 1024) + ' KB'
      download.href = url
      download.download = 'nodelay.png'
      pick.hidden = true
      preview.hidden = false
      error.textContent = ''
    } catch (reason) {
      clear()
      error.textContent = [t.large, t.dimensions].includes(reason.message)
        ? reason.message
        : t.invalid
    } finally {
      preparing = false
      pick.disabled = false
      onChange()
    }
  }

  pick.addEventListener('click', () => input.click())
  input.addEventListener('change', () => choose(input.files))
  remove.addEventListener('click', () => {
    clear()
    pick.focus()
  })
  previewButton.addEventListener('click', () => dialog.showModal())
  dialog.querySelector('button').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })
  form.addEventListener('paste', (event) => {
    if (!event.clipboardData?.files.length) return
    event.preventDefault()
    choose(event.clipboardData.files)
  })
  form.addEventListener('dragover', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    area.classList.add('over')
  })
  form.addEventListener('dragleave', (event) => {
    if (!form.contains(event.relatedTarget)) area.classList.remove('over')
  })
  form.addEventListener('drop', (event) => {
    area.classList.remove('over')
    if (!event.dataTransfer.files.length) return
    event.preventDefault()
    choose(event.dataTransfer.files)
  })
  return {
    clear,
    get file() {
      return file
    },
    get preparing() {
      return preparing
    },
  }
}

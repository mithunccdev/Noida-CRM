/**
 * Client-side adaptive image compression before uploading to database.
 * Resizes large images and iteratively tunes WebP/JPEG quality to stay under maxSizeKB.
 */
export function compressImageFile(file, { maxDim = 960, maxSizeKB = 150 } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      if (!file.type.startsWith('image/')) {
        resolve({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          fileData: e.target.result,
        })
        return
      }

      const img = new Image()
      img.onload = () => {
        let { width, height } = img
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width)
            width = maxDim
          } else {
            width = Math.round((width * maxDim) / height)
            height = maxDim
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        // Prefer WebP when supported for smaller DB payload, else JPEG
        const testWebp = canvas.toDataURL('image/webp', 0.8)
        const mimeType = testWebp.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'

        const maxBytes = maxSizeKB * 1024
        let quality = 0.78
        let dataUrl = canvas.toDataURL(mimeType, quality)

        while (dataUrl.length * 0.75 > maxBytes && quality > 0.4) {
          quality = Math.max(0.4, Number((quality - 0.12).toFixed(2)))
          dataUrl = canvas.toDataURL(mimeType, quality)
        }

        resolve({
          fileName: file.name,
          mimeType,
          fileData: dataUrl,
        })
      }
      img.onerror = () =>
        resolve({
          fileName: file.name,
          mimeType: file.type,
          fileData: e.target.result,
        })
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

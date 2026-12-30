// ── Image compression (P4 / G4) ─────────────────────────────────────────────────
// There is no object storage — photos are stored as base64 inside the record row
// they belong to and sync through the normal row path. An un-resized phone photo is
// multiple MB, which bloats the row and can make its push slow or fail (quarantining
// the parent business record). Every photo input must therefore cap + compress
// before storing.

/**
 * Scale (down only, never up) so the longest edge is at most `maxSize`.
 * Pure + exported so the cap logic is unit-testable without a real canvas.
 */
export function scaledDimensions(
  width: number,
  height: number,
  maxSize: number,
): { width: number; height: number } {
  const scale = Math.min(maxSize / width, maxSize / height, 1)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/**
 * Resize an image file to at most `maxSize`×`maxSize` and return a JPEG base64 data
 * URL. Keeps the stored blob small (tens–low-hundreds of KB) so it can't bloat the
 * record it rides in. Rejects if the file isn't a decodable image.
 */
export function compressImage(file: File, maxSize = 1024, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const { width, height } = scaledDimensions(img.width, img.height, maxSize)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('Canvas not supported'))
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read image'))
    }
    img.src = url
  })
}

import 'server-only'
import sharp from 'sharp'
import type { ResumeData } from '@/lib/resume/schema'
import { esc, PAGE_SIZE, renderResumeSvg } from '@/lib/resume/svg'
import type { TemplateLayout } from '@/lib/resume/templates'

/**
 * Server-side preview rasterisation.
 *
 * The important property here is that the client receives a flattened PNG and
 * nothing else. The watermark is drawn into the same pixel buffer as the
 * content, so there is no overlay element to remove, no CSS filter to disable
 * and no underlying clean copy sitting in the response waiting to be found in
 * devtools. Removing it would require actually reconstructing the covered
 * pixels.
 */

/**
 * Locked previews are capped well below print resolution. At this width an A4
 * page lands around 64 DPI — perfectly legible on screen, obviously degraded
 * if anyone tries to print or submit it.
 */
const LOCKED_MAX_WIDTH = 700

const UNLOCKED_MAX_WIDTH = 1400

export type PreviewOptions = {
  data: ResumeData
  layout: TemplateLayout
  accent: string
  fontStack: string
  /** Requested output width in pixels; clamped by lock state. */
  width?: number
  /**
   * Text tiled across the page. Include something identifying for paid but
   * watermarked tiers so a leaked file can be traced back to an account.
   */
  watermark?: string | null
  locked?: boolean
}

function watermarkOverlay(
  width: number,
  height: number,
  label: string,
): Buffer {
  const stepX = Math.max(230, label.length * 11)
  const stepY = 128
  const marks: string[] = []

  // Drawn across an area larger than the page so the rotated tiling still
  // covers the corners.
  for (let y = -stepY; y < height + stepY * 2; y += stepY) {
    for (let x = -stepX; x < width + stepX * 2; x += stepX) {
      marks.push(
        `<text x="${x}" y="${y}" font-size="17" font-weight="600" ` +
          `fill="#0f172a" fill-opacity="0.14" ` +
          `transform="rotate(-30 ${x} ${y})">${esc(label)}</text>`,
      )
    }
  }

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<style>text{font-family:Helvetica,Arial,sans-serif;}</style>` +
      marks.join('') +
      `</svg>`,
  )
}

export async function renderResumePng(
  options: PreviewOptions,
): Promise<Buffer> {
  const locked = options.locked ?? false
  const maxWidth = locked ? LOCKED_MAX_WIDTH : UNLOCKED_MAX_WIDTH
  const width = Math.min(options.width ?? maxWidth, maxWidth)
  const height = Math.round((width / PAGE_SIZE.width) * PAGE_SIZE.height)

  const svg = renderResumeSvg({
    data: options.data,
    layout: options.layout,
    accent: options.accent,
    fontStack: options.fontStack,
  })

  // sharp rasterises SVG at `density` DPI against the document's nominal size,
  // so scaling density keeps text crisp instead of upscaling a small bitmap.
  const density = Math.round(72 * (width / PAGE_SIZE.width))

  let image = sharp(Buffer.from(svg), { density }).resize(width, height, {
    fit: 'fill',
  })

  if (options.watermark) {
    // Rasterise first, then burn the watermark into those pixels.
    const base = await image.png().toBuffer()
    image = sharp(base).composite([
      { input: watermarkOverlay(width, height, options.watermark), blend: 'over' },
    ])
  }

  return image.png({ compressionLevel: 9 }).toBuffer()
}

/** Cache header for deterministic preview output. */
export function previewCacheHeaders(locked: boolean): HeadersInit {
  return {
    'Content-Type': 'image/png',
    // Locked previews render fixed sample data, so they are safe to cache
    // publicly and hard. Unlocked previews contain a user's own content and
    // must never be stored by a shared cache.
    'Cache-Control': locked
      ? 'public, max-age=3600, s-maxage=86400, immutable'
      : 'private, no-store',
  }
}

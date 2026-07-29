/**
 * Renders every template to a PNG under .preview-check/ so the layout can be
 * eyeballed without booting the app. Run with: npx tsx scripts/preview-check.ts
 */
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { renderResumeSvg, esc, PAGE_SIZE } from '../src/lib/resume/svg'
import { SAMPLE_RESUME } from '../src/lib/resume/sample'
import { RESUME_TEMPLATES, fontStack } from '../src/lib/resume/templates'

const OUT = '.preview-check'

function watermarkOverlay(width: number, height: number, label: string): Buffer {
  const stepX = Math.max(230, label.length * 11)
  const marks: string[] = []
  for (let y = -128; y < height + 256; y += 128) {
    for (let x = -stepX; x < width + stepX * 2; x += stepX) {
      marks.push(
        `<text x="${x}" y="${y}" font-size="17" font-weight="600" fill="#0f172a" fill-opacity="0.14" transform="rotate(-30 ${x} ${y})">${esc(label)}</text>`,
      )
    }
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><style>text{font-family:Helvetica,Arial,sans-serif;}</style>${marks.join('')}</svg>`,
  )
}

async function main() {
  await mkdir(OUT, { recursive: true })

  const width = 700
  const height = Math.round((width / PAGE_SIZE.width) * PAGE_SIZE.height)
  const density = Math.round(72 * (width / PAGE_SIZE.width))

  for (const template of RESUME_TEMPLATES) {
    const svg = renderResumeSvg({
      data: SAMPLE_RESUME,
      layout: template.layout,
      accent: template.accent,
      fontStack: fontStack('inter'),
    })

    const base = await sharp(Buffer.from(svg), { density })
      .resize(width, height, { fit: 'fill' })
      .png()
      .toBuffer()

    const withMark = await sharp(base)
      .composite([
        { input: watermarkOverlay(width, height, 'CAREERFORGE PREVIEW'), blend: 'over' },
      ])
      .png({ compressionLevel: 9 })
      .toBuffer()

    await writeFile(`${OUT}/${template.id}.png`, withMark)
    console.log(`${template.id.padEnd(10)} ${template.layout.padEnd(8)} ${(withMark.length / 1024).toFixed(0)} KB`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

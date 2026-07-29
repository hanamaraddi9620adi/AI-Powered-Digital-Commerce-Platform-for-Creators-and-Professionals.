import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'
import { logDownload, redeemDownloadToken } from '@/lib/downloads'
import { resolveDownload } from '@/lib/storage'
import { clientIp } from '@/lib/rate-limit'

/**
 * Step two: redeem the one-time token and hand over the file.
 *
 * The token is consumed before anything is served, and the session is checked
 * against the user the token was issued to — so a link pasted into a group
 * chat is useless to anyone else even within its short lifetime.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const token = request.nextUrl.searchParams.get('t')
  if (!token) {
    return new Response('Missing token', { status: 400 })
  }

  const user = await getCurrentUser()
  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  const redeemed = await redeemDownloadToken(token)

  if (!redeemed.ok) {
    const message = {
      invalid: 'This download link is not valid.',
      expired: 'This download link has expired. Request a new one.',
      used: 'This download link has already been used. Request a new one.',
    }[redeemed.reason]

    return new Response(message, { status: 410 })
  }

  if (redeemed.userId !== user.id) {
    return new Response('This link was issued to a different account.', {
      status: 403,
    })
  }

  const product = await db.product.findUnique({
    where: { id: redeemed.productId },
    select: { fileKey: true, fileName: true, title: true },
  })

  if (!product) {
    return new Response('Product not found', { status: 404 })
  }

  const filename =
    product.fileName ??
    `${product.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.zip`

  const resolved = await resolveDownload(product.fileKey, filename)

  if (resolved.kind === 'missing') {
    return new Response('File is not available yet.', { status: 409 })
  }

  await logDownload({
    userId: user.id,
    productId: redeemed.productId,
    ip: clientIp(request.headers),
    userAgent: request.headers.get('user-agent'),
  })

  if (resolved.kind === 'redirect') {
    return Response.redirect(resolved.url, 302)
  }

  return new Response(resolved.stream, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(resolved.size),
      'Content-Disposition': `attachment; filename="${filename.replace(/"/g, '')}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}

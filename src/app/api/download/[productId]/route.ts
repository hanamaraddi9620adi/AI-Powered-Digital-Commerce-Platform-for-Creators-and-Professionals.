import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'
import { ownsProduct } from '@/lib/entitlements'
import { issueDownloadToken } from '@/lib/downloads'
import { clientIp, rateLimit } from '@/lib/rate-limit'

/**
 * Step one of a download: prove ownership, then mint a one-time link.
 *
 * Ownership is checked here rather than at the file route so the expensive
 * part (signing or streaming) is only ever reached with a valid token.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ productId: string }> },
): Promise<Response> {
  const { productId } = await context.params

  const user = await getCurrentUser()
  if (!user) {
    return Response.json({ error: 'Please log in first.' }, { status: 401 })
  }

  // A generous but finite cap — enough for normal re-downloads, low enough
  // that a leaked account cannot be used to bulk-harvest the catalogue.
  const limit = await rateLimit(`download:${user.id}`, 40, 3600)
  if (!limit.ok) {
    return Response.json(
      { error: 'Too many downloads in the last hour. Try again shortly.' },
      { status: 429 },
    )
  }

  const product = await db.product.findUnique({
    where: { id: productId },
    select: { id: true, includedInTier: true, fileKey: true, title: true },
  })

  if (!product) {
    return Response.json({ error: 'Product not found.' }, { status: 404 })
  }

  const owns = await ownsProduct(product.id, product.includedInTier)
  if (!owns) {
    return Response.json(
      { error: 'You do not have access to this product.' },
      { status: 403 },
    )
  }

  if (!product.fileKey) {
    return Response.json(
      {
        error:
          'The file for this product has not been uploaded yet. Contact support and we will sort it out.',
      },
      { status: 409 },
    )
  }

  const token = await issueDownloadToken({
    userId: user.id,
    productId: product.id,
  })

  void clientIp(request.headers)

  return Response.json({ url: `/api/download/file?t=${token}` })
}

import 'server-only'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { env, features } from '@/lib/env'

/**
 * Private file storage for paid downloads.
 *
 * Files are never served from a public URL. In production this is an
 * S3-compatible bucket (Cloudflare R2 is the cheap default — no egress fees)
 * with the bucket kept private and access granted only through short-lived
 * presigned URLs. With no bucket configured it falls back to local disk so the
 * platform is fully usable in development.
 */

const LOCAL_ROOT = path.join(process.cwd(), '.storage')

/** Presigned URLs live just long enough to start the transfer. */
const SIGNED_URL_TTL_SECONDS = 120

let client: S3Client | null = null

function s3(): S3Client {
  client ??= new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  })
  return client
}

export type ResolvedDownload =
  | { kind: 'redirect'; url: string }
  | { kind: 'stream'; stream: ReadableStream; size: number }
  | { kind: 'missing' }

/**
 * Reject keys that try to escape the storage root.
 *
 * Product file keys come from the admin panel, but a path-traversal bug here
 * would turn "download your purchase" into "read any file on the server", so
 * it is validated regardless of source.
 */
function isSafeKey(key: string): boolean {
  if (!key || key.includes('\0')) return false
  const normalised = path.posix.normalize(key)
  return !normalised.startsWith('..') && !path.posix.isAbsolute(normalised)
}

export async function resolveDownload(
  fileKey: string | null,
  downloadName: string,
): Promise<ResolvedDownload> {
  if (!fileKey || !isSafeKey(fileKey)) return { kind: 'missing' }

  if (features.remoteStorage) {
    const command = new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: fileKey,
      // Ask the bucket to send it as an attachment with a friendly filename.
      ResponseContentDisposition: `attachment; filename="${downloadName.replace(/"/g, '')}"`,
    })

    const url = await getSignedUrl(s3(), command, {
      expiresIn: SIGNED_URL_TTL_SECONDS,
    })

    return { kind: 'redirect', url }
  }

  const localPath = path.join(LOCAL_ROOT, fileKey)

  // Belt and braces: confirm the resolved path is still inside the root.
  if (!localPath.startsWith(LOCAL_ROOT)) return { kind: 'missing' }

  try {
    const info = await stat(localPath)
    if (!info.isFile()) return { kind: 'missing' }

    return {
      kind: 'stream',
      size: info.size,
      stream: createReadStream(localPath) as unknown as ReadableStream,
    }
  } catch {
    return { kind: 'missing' }
  }
}

export const storageMode = () =>
  features.remoteStorage ? 'r2' : ('local' as const)

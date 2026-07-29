'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'

export function DownloadButton({
  productId,
  label = 'Download',
  ...buttonProps
}: { productId: string; label?: string } & ButtonProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function download() {
    setBusy(true)
    setError(null)
    try {
      // Ownership is verified server-side, which mints a one-time link.
      const response = await fetch(`/api/download/${productId}`, {
        method: 'POST',
      })
      const data = await response.json()

      if (!response.ok) {
        setError(data.error ?? 'Could not start the download.')
        return
      }

      // Navigating rather than fetching lets the browser handle the file
      // download and keeps the response out of memory.
      window.location.href = data.url
    } catch {
      setError('Could not start the download.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Button {...buttonProps} onClick={download} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Download />}
        {label}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger-500">
          {error}
        </p>
      )}
    </div>
  )
}

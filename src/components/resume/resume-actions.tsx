'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Archive, Copy, MoreHorizontal, Trash2 } from 'lucide-react'
import {
  archiveResume,
  deleteResume,
  duplicateResume,
  restoreResume,
} from '@/app/dashboard/resumes/actions'

export function ResumeActions({
  id,
  isArchived,
  onFailure,
}: {
  id: string
  isArchived: boolean
  onFailure?: (message: string) => void
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    startTransition(async () => {
      const result = await action()
      if (!result.ok) onFailure?.(result.error ?? 'That did not work.')
      router.refresh()
    })
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label="Resume options"
          disabled={pending}
          className="grid size-8 place-items-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900 disabled:opacity-50"
        >
          <MoreHorizontal className="size-4" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-48 rounded-xl border border-ink-200 bg-white p-1.5 shadow-float"
        >
          {!isArchived && (
            <DropdownMenu.Item
              onSelect={() => run(() => duplicateResume(id))}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100"
            >
              <Copy className="size-4" />
              Duplicate
            </DropdownMenu.Item>
          )}

          <DropdownMenu.Item
            onSelect={() =>
              run(() => (isArchived ? restoreResume(id) : archiveResume(id)))
            }
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-700 outline-none data-[highlighted]:bg-ink-100"
          >
            <Archive className="size-4" />
            {isArchived ? 'Restore' : 'Archive'}
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-ink-100" />

          <DropdownMenu.Item
            // Deleting is permanent, so the first click only arms the action.
            onSelect={(event) => {
              if (!confirmingDelete) {
                event.preventDefault()
                setConfirmingDelete(true)
                return
              }
              run(() => deleteResume(id))
            }}
            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-danger-500 outline-none data-[highlighted]:bg-danger-50"
          >
            <Trash2 className="size-4" />
            {confirmingDelete ? 'Click again to confirm' : 'Delete'}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

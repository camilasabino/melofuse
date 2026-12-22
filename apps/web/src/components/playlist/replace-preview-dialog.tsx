import { ConfirmDialog } from '@/components/ui/dialog'
import type { PendingReplacement } from '@/hooks/use-playlist-run'
import type { MessageKey } from '@/i18n/messages'
import { useT } from '@/i18n/use-t'

const REPLACE_COPY = {
  spotify: {
    title: 'spotifyPreview.replaceTitle',
    body: {
      mix: 'spotifyPreview.replaceBody.mix',
      discover: 'spotifyPreview.replaceBody.discover',
    },
  },
  guest: {
    title: 'guestResult.replaceTitle',
    body: {
      mix: 'guestResult.replaceBody.mix',
      discover: 'guestResult.replaceBody.discover',
    },
  },
} as const satisfies Record<
  PendingReplacement['mode'],
  { title: MessageKey; body: Record<PendingReplacement['feature'], MessageKey> }
>

export function ReplacePreviewDialog({
  replaced,
  onConfirm,
  onCancel,
}: Readonly<{
  replaced: PendingReplacement | null
  onConfirm: () => void
  onCancel: () => void
}>) {
  const t = useT()
  const copy = REPLACE_COPY[replaced?.mode ?? 'spotify']
  return (
    <ConfirmDialog
      open={replaced !== null}
      title={t(copy.title)}
      description={t(copy.body[replaced?.feature ?? 'mix'])}
      confirmLabel={t('spotifyPreview.replaceConfirm')}
      cancelLabel={t('spotifyPreview.replaceCancel')}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}

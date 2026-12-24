import { useId } from 'react'
import { Check, Copy } from 'lucide-react'
import {
  destinationCardClassName,
  destinationKeyClassName,
} from '@/components/spotify-destination/spotify-save-panel'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/i18n/use-t'

export function CoverToggle({
  id,
  checked,
  onCheckedChange,
  hint,
  disabled = false,
}: Readonly<{
  id: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  hint: string
  disabled?: boolean
}>) {
  const t = useT()
  const hintId = `${id}-hint`
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <Label htmlFor={id}>{t('create.generateCover')}</Label>
        <p id={hintId} className="type-caption mt-1 text-ink-secondary">
          {hint}
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={hintId}
      />
    </div>
  )
}

export function CopyLinkButton({
  url,
  copied,
  onCopy,
}: Readonly<{ url: string; copied: boolean; onCopy: (url: string) => void }>) {
  const t = useT()
  return (
    <Button type="button" variant="secondary" className={destinationKeyClassName} onClick={() => onCopy(url)}>
      {copied ? (
        <Check aria-hidden className="size-4" />
      ) : (
        <Copy aria-hidden className="size-4" />
      )}
      {copied ? t('create.copied') : t('create.copyLink')}
    </Button>
  )
}

export function ConfirmingStatus({
  exhausted,
  onCheckStatus,
}: Readonly<{ exhausted: boolean; onCheckStatus: () => void }>) {
  const t = useT()
  const headingId = useId()
  return (
    <section aria-labelledby={headingId} className={destinationCardClassName}>
      <h3 id={headingId} className="type-heading text-ink">
        {t('ai.destination.spotifyTitle')}
      </h3>
      <p className="text-support leading-relaxed text-ink-secondary">
        {exhausted
          ? t('spotifyPreview.confirmingPaused')
          : t('spotifyPreview.confirming')}
      </p>
      {exhausted ? (
        <Button type="button" variant="secondary" onClick={onCheckStatus}>
          {t('spotifyPreview.checkStatus')}
        </Button>
      ) : (
        <Button type="button" loading disabled>
          {t('spotifyPreview.confirmingShort')}
        </Button>
      )}
    </section>
  )
}

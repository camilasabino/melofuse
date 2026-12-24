import type { useT } from '@/i18n/use-t'

export function timeLeftMessage(
  minutes: number | null,
  t: ReturnType<typeof useT>,
): string | null {
  if (minutes === null || minutes === 0) {
    return null
  }
  return minutes === 1
    ? t('previewExpiry.underOneMinute')
    : t('previewExpiry.minutes', { minutes })
}

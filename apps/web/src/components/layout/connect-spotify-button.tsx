import { SpotifyIcon } from '@/components/brand/spotify-mark'
import { Button, type ButtonProps } from '@/components/ui/button'
import { useConnectSpotify } from '@/hooks/use-connect-spotify'
import { useT } from '@/i18n/use-t'
import { cn } from '@/lib/utils'

type ConnectSpotifyButtonProps = Readonly<
  Pick<ButtonProps, 'size' | 'variant' | 'className'> & {
    compact?: boolean
  }
>

export function ConnectSpotifyButton({
  size = 'sm',
  variant = 'ghost',
  className,
  compact = false,
}: ConnectSpotifyButtonProps) {
  const connectSpotify = useConnectSpotify()
  const t = useT()

  return (
    <Button
      size={size}
      variant={variant}
      onClick={connectSpotify}
      className={cn('gap-[11px]', compact && 'rack:px-2', className)}
    >
      <SpotifyIcon
        surface={variant === 'default' ? 'light' : 'dark'}
        className={cn(compact && 'min-[420px]:max-rack:hidden')}
      />
      <span className={cn(compact && 'sr-only min-[420px]:not-sr-only')}>
        {t('nav.connectSpotify')}
      </span>
    </Button>
  )
}

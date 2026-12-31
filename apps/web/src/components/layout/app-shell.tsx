import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { AI_SESSION_QUERY_KEY } from '@/lib/ai-session-query'
import { useAuth } from '@/hooks/use-auth'
import { ApiError } from '@/lib/api'
import { useCapabilities } from '@/hooks/use-capabilities'
import { LanguageSwitcher } from '@/components/layout/language-switcher'
import { MelofuseLogo } from '@/components/brand/melofuse-mark'
import { PrimaryNav } from '@/components/layout/primary-nav'
import { LibrarySectionNav } from '@/components/layout/library-section-nav'
import { AccountMenu } from '@/components/layout/account-menu'
import { ConnectSpotifyButton } from '@/components/layout/connect-spotify-button'
import { readSpotifyRequiredState } from '@/lib/spotify-required'
import { cancelAiAttempt } from '@/lib/ai-attempt-cancellation'
import {
  clearStoredAiSession,
  readStoredAiSession,
} from '@/lib/ai-session-storage'
import { clearStoredGuestResult } from '@/lib/guest-result-storage'
import { announceSessionEnd } from '@/lib/session-end-broadcast'
import {
  clearDismissedOffer,
  clearStoredSpotifyPreview,
} from '@/lib/spotify-preview-storage'
import { consumeAppReturnTarget } from '@/lib/app-return-target'
import {
  showsLibraryLinks,
  usesShellWidth,
  visibleSections,
} from '@/lib/app-navigation'
import { APP_HOME_PATH } from '@/lib/app-routes'
import { ReconnectNotice } from '@/components/layout/reconnect-notice'
import { SpotifyRequiredNotice } from '@/components/layout/spotify-required-notice'
import { Footer } from '@/components/layout/footer'
import { ConfirmDialog } from '@/components/ui/dialog'
import { PlaylistRunStatus } from '@/components/layout/playlist-run-status'
import { useTerms } from '@/hooks/use-terms'
import { useGenerationStore } from '@/stores/generation-store'
import { usePlaylistRunStore } from '@/stores/playlist-run-store'
import { useT } from '@/i18n/use-t'
import { cn, focusRing, pageGutter, shellGutter } from '@/lib/utils'

const USER_SCOPED_QUERY_KEYS = [
  ['playlists'],
  ['playlist-recipe'],
  ['usage-stats'],
  ['playback-devices'],
  [AI_SESSION_QUERY_KEY],
] as const

const AI_CANCEL_BEFORE_LOGOUT_TIMEOUT_MS = 3_000

export function AppShell() {
  const { user, reconnectRequired, login, logout, deleteAccount, refresh } =
    useAuth()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteFailure, setDeleteFailure] = useState<
    'failed' | 'sessionExpired' | null
  >(null)
  const capabilities = useCapabilities()
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const t = useT()
  const { accepted: termsAccepted } = useTerms()
  const sections = visibleSections({
    isResolved: capabilities.isResolved,
    canGenerate: capabilities.canGenerate,
    canUseLibrary: capabilities.canUseLibrary,
    termsAccepted,
  })
  const spotifyRequired =
    capabilities.mode === 'guest'
      ? readSpotifyRequiredState(location.state)
      : null

  useEffect(() => {
    if (location.pathname !== APP_HOME_PATH) {
      return
    }
    const returnTarget = consumeAppReturnTarget()
    if (returnTarget) {
      void navigate(returnTarget, { replace: true })
    }
  }, [location.pathname, navigate])

  function forgetUserScopedQueries() {
    clearStoredAiSession()
    clearStoredSpotifyPreview()
    clearDismissedOffer()
    for (const queryKey of USER_SCOPED_QUERY_KEYS) {
      void queryClient.cancelQueries({ queryKey })
      queryClient.removeQueries({ queryKey })
    }
  }

  function cancelActiveGenerations() {
    useGenerationStore.getState().cancelActive()
    usePlaylistRunStore.getState().discard()
  }

  async function logOut() {
    const abandonedAiSession = readStoredAiSession()
    cancelActiveGenerations()
    void navigate(APP_HOME_PATH, { replace: true, state: null })
    try {
      // The cancel request needs the session cookie that logout clears.
      await cancelAiAttempt(abandonedAiSession, {
        signal: AbortSignal.timeout(AI_CANCEL_BEFORE_LOGOUT_TIMEOUT_MS),
      })
      await logout()
      announceSessionEnd()
    } finally {
      forgetUserScopedQueries()
    }
  }

  function openDeleteAccount() {
    setDeleteFailure(null)
    setDeleteOpen(true)
  }

  function cancelDeleteAccount() {
    if (deleting) {
      return
    }
    setDeleteOpen(false)
    if (deleteFailure === 'sessionExpired') {
      void refresh({ retries: false })
    }
    setDeleteFailure(null)
  }

  async function confirmDeleteAccount() {
    if (deleting) {
      return
    }
    setDeleting(true)
    setDeleteFailure(null)
    try {
      await deleteAccount()
      announceSessionEnd()
      // Only the deleted session navigates, and only once it is really gone.
      // Navigating before the request and undoing it on failure raced with the
      // route guard's own redirect and could strand the user on the App Home.
      void navigate(APP_HOME_PATH, { replace: true, state: null })
      setDeleteOpen(false)
      cancelActiveGenerations()
      forgetUserScopedQueries()
      clearStoredGuestResult()
    } catch (error) {
      setDeleteFailure(
        error instanceof ApiError && error.status === 401
          ? 'sessionExpired'
          : 'failed',
      )
    } finally {
      setDeleting(false)
    }
  }

  function dismissSpotifyRequired() {
    void navigate(location.pathname, { replace: true, state: null })
  }

  return (
    <div className="relative min-h-svh overflow-x-clip rack:grid rack:grid-cols-[14.75rem_minmax(0,1fr)]">
      <a
        href="#main-content"
        className={cn(
          'sr-only rounded-control bg-accent px-4 py-2 text-support font-medium text-print focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50',
          focusRing,
        )}
      >
        {t('nav.skipToContent')}
      </a>
      <header className="app-rack">
        <Link
          to={APP_HOME_PATH}
          aria-label={t('nav.appHome')}
          className={cn(
            'inline-flex min-h-11 shrink-0 items-center rounded-control hover:brightness-110',
            focusRing,
          )}
        >
          <MelofuseLogo decorative />
        </Link>

        <PrimaryNav sections={sections} className="app-rack-nav" />

        <div className="app-rack-tools max-rack:key-row">
          {capabilities.isResolved && capabilities.mode === 'guest' ? (
            <ConnectSpotifyButton compact variant="secondary" className="rack:w-full" />
          ) : null}
          {capabilities.mode === 'spotify' ? (
            <AccountMenu
              displayName={user?.displayName}
              imageUrl={user?.imageUrl}
              showPreferences={capabilities.canGenerate}
              onLogOut={() => void logOut()}
              onDeleteAccount={openDeleteAccount}
            />
          ) : null}
          <LanguageSwitcher className="max-rack:order-first" />
        </div>
      </header>

      <div className="flex min-w-0 flex-col max-rack:min-h-[calc(100svh-var(--app-header-height))] pb-(--dock-height)">
        <main
          id="main-content"
          data-app-content=""
          tabIndex={-1}
          className={cn(
            usesShellWidth(location.pathname) ? shellGutter : pageGutter,
            'relative z-10 flex-1 pb-(--page-end) pt-5 outline-none sm:pt-7',
          )}
        >
          {capabilities.mode === 'spotify' && reconnectRequired ? (
            <ReconnectNotice />
          ) : null}
          {spotifyRequired ? (
            <SpotifyRequiredNotice
              feature={spotifyRequired}
              onDismiss={dismissSpotifyRequired}
            />
          ) : null}
          {showsLibraryLinks(location.pathname, sections) ? (
            <LibrarySectionNav />
          ) : null}
          <Outlet />
        </main>

        <Footer />
        <PlaylistRunStatus />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title={t('account.delete.title')}
        description={t('account.delete.body')}
        details={t('account.delete.spotifyNote')}
        error={
          deleteFailure === 'sessionExpired'
            ? t('account.delete.sessionExpired')
            : deleteFailure === 'failed'
              ? t('account.delete.error')
              : null
        }
        confirmLabel={
          deleteFailure === 'sessionExpired'
            ? t('account.delete.signIn')
            : t('account.delete.confirm')
        }
        cancelLabel={t('common.cancel')}
        workingLabel={t('account.delete.working')}
        danger
        busy={deleting}
        onCancel={cancelDeleteAccount}
        onConfirm={() =>
          deleteFailure === 'sessionExpired'
            ? login()
            : void confirmDeleteAccount()
        }
      />
    </div>
  )
}

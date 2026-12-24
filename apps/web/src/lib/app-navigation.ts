import type { MessageKey } from '@/i18n/messages'
import { isAiCreationEnabled } from '@/lib/ai-creation'
import type { CreationMethodId } from '@/lib/creation-methods'
import {
  AI_PATH,
  APP_HOME_PATH,
  DISCOVER_PATH,
  LIBRARY_PATH,
  MIX_PATH,
  STATS_PATH,
} from '@/lib/app-routes'

export type AppSection = 'create' | 'library'

export type DestinationInk = CreationMethodId | 'kept'

export type Destination = Readonly<{
  to: string
  labelKey: MessageKey
  shortLabelKey?: MessageKey
  way: DestinationInk
  rackOnly?: boolean
  startsGroup?: boolean
}>

const CREATE_DESTINATIONS: readonly Destination[] = [
  { to: MIX_PATH, labelKey: 'nav.mix', way: 'mix' },
  { to: DISCOVER_PATH, labelKey: 'nav.discover', way: 'discover' },
  ...(isAiCreationEnabled()
    ? [
        {
          to: AI_PATH,
          labelKey: 'nav.ai',
          shortLabelKey: 'nav.aiShort',
          way: 'ai',
        } satisfies Destination,
      ]
    : []),
]

const LIBRARY_DESTINATIONS: readonly Destination[] = [
  { to: LIBRARY_PATH, labelKey: 'nav.library', way: 'kept', startsGroup: true },
  { to: STATS_PATH, labelKey: 'nav.stats', way: 'kept', rackOnly: true },
]

export const LIBRARY_LINKS = [
  { to: LIBRARY_PATH, labelKey: 'nav.libraryPlaylists' },
  { to: STATS_PATH, labelKey: 'nav.stats' },
] as const satisfies readonly Readonly<{ to: string; labelKey: MessageKey }>[]

const SECTION_BY_PATH: Record<string, AppSection> = {
  [APP_HOME_PATH]: 'create',
  [MIX_PATH]: 'create',
  [DISCOVER_PATH]: 'create',
  [AI_PATH]: 'create',
  [LIBRARY_PATH]: 'library',
  [STATS_PATH]: 'library',
}

function normalizePath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
}

export function appSectionOf(pathname: string): AppSection | null {
  return SECTION_BY_PATH[normalizePath(pathname)] ?? null
}

export function isCreateHome(pathname: string): boolean {
  return normalizePath(pathname) === APP_HOME_PATH
}

export function usesShellWidth(pathname: string): boolean {
  const path = normalizePath(pathname)
  return (
    path === APP_HOME_PATH ||
    path === MIX_PATH ||
    path === DISCOVER_PATH ||
    path === LIBRARY_PATH ||
    path === STATS_PATH ||
    path === AI_PATH
  )
}

export function visibleSections(input: {
  isResolved: boolean
  canGenerate: boolean
  canUseLibrary: boolean
  termsAccepted: boolean
}): AppSection[] {
  if (!input.isResolved || !input.canGenerate || !input.termsAccepted) {
    return []
  }
  return input.canUseLibrary ? ['create', 'library'] : ['create']
}

export function visibleDestinations(sections: readonly AppSection[]): Destination[] {
  return [
    ...(sections.includes('create') ? CREATE_DESTINATIONS : []),
    ...(sections.includes('library') ? LIBRARY_DESTINATIONS : []),
  ]
}

export function destinationCurrent(
  to: string,
  pathname: string,
): 'page' | 'true' | undefined {
  const path = normalizePath(pathname)
  if (path === to) {
    return 'page'
  }
  return to === LIBRARY_PATH && path === STATS_PATH ? 'true' : undefined
}

export function showsLibraryLinks(
  pathname: string,
  sections: readonly AppSection[],
): boolean {
  return sections.includes('library') && appSectionOf(pathname) === 'library'
}

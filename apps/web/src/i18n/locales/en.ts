import { MUSIC_REGION_NAMES } from '@melofuse/contracts'

export const en = {
  'brand.tagline': 'Fuse the music you love into new playlists.',
  'brand.description':
    'Mix artists or genres, or find music related to your favorite artists and songs.',
  'brand.descriptionWithAi':
    'Mix artists or genres, discover related music, or tell us what you want to hear.',
  'nav.logOut': 'Log out',
  'nav.deleteAccount': 'Delete Melofuse account…',
  'account.delete.title': 'Delete your Melofuse account?',
  'account.delete.body':
    'This deletes your Melofuse profile, Spotify connection, saved recipes and covers, and usage stats. To use Melofuse again, you’ll need to connect Spotify.',
  'account.delete.spotifyNote':
    'Your Spotify account and playlists stay as they are. To remove Melofuse from Spotify’s authorized apps, visit spotify.com/account/apps.',
  'account.delete.confirm': 'Delete account',
  'account.delete.working': 'Deleting account…',
  'account.delete.error':
    'We couldn’t finish deleting your account. Please try again.',
  'reconnect.expired':
    'Your Spotify connection is no longer valid. Reconnect to keep using Melofuse.',
  'account.delete.sessionExpired':
    'Your session expired, so we couldn’t confirm that your account was deleted. Sign in again to finish deleting it.',
  'account.delete.signIn': 'Sign in with Spotify',
  'nav.account': 'Account menu',
  'nav.discover': 'Discover',
  'nav.library': 'Library',
  'nav.stats': 'Stats',
  'nav.main': 'Main menu',
  'nav.appHome': 'Melofuse home',
  'nav.skipToContent': 'Skip to content',
  'playlist.name.mix': 'Melofuse · Mix · {seeds}',
  'playlist.name.mixEmpty': 'Melofuse · Mix',
  'playlist.name.discover': 'Melofuse · Discover · {seed}',
  'playlist.name.discoverFallback': 'Discover',
  'playlist.description.empty': 'Made with Melofuse.',
  'playlist.description.one': 'Made with Melofuse from {name}.',
  'playlist.description.two': 'Made with Melofuse from {first} and {second}.',
  'playlist.description.many':
    'Made with Melofuse from {first} and {count} more.',
  'playlist.discoverDescription.artist':
    'Inspired by {seed}. Made with Melofuse.',
  'playlist.discoverDescription.track':
    'Inspired by “{seed}” by {artist}. Made with Melofuse.',
  'playlist.discoverDescription.tracks':
    'Around {seeds}. Made with Melofuse.',
  'playlist.discoverDescription.quotedTitle': '“{title}”',
  'lang.label': 'Language',
  'lang.en': 'EN',
  'lang.es': 'ES',
  'lang.pt': 'PT',
  'lang.enName': 'English',
  'lang.esName': 'Español',
  'lang.ptName': 'Português',
  'preferences.title': 'Preferences',
  'preferences.subtitle': 'This setting is saved in this browser.',
  'preferences.persistToLibrary': 'Save recipe to Library',
  'preferences.persistToLibraryHint':
    'Your Library keeps the recipe and any cover for playlists you save. It doesn’t store the songs. Turn this off to save only to Spotify.',
  'discover.title': 'Start with music you love',
  'discover.subtitle':
    'Start from artists or songs and find related music.',
  'discover.modeArtist': 'Artist',
  'discover.modeTrack': 'Song',
  'discover.stepSeed': 'Starting point',
  'discover.stepDetails': 'How many songs',
  'discover.artists': 'Artists',
  'discover.selectedArtists': 'Selected artists: {names}',
  'discover.seedsHint':
    'Find music by related artists. Your picks stay out of the playlist.',
  'discover.seedLimitReached':
    'Up to {max} artists. Remove one to add another.',
  'discover.songs': 'Songs',
  'discover.selectedSongs': 'Selected songs: {names}',
  'discover.songSeedsHint':
    'Find related songs. The songs you pick stay out of the playlist.',
  'discover.songLimitReached':
    'Up to {max} songs. Remove one to add another.',
  'discover.addArtist': 'Choose an artist first.',
  'discover.addTrack': 'Choose a song first.',
  'discover.needArtist': 'Choose an artist to continue.',
  'discover.needTrack': 'Choose a song to continue.',
  'discover.removeTrack': 'Remove {name}',
  'discover.workingHint': 'Following the thread to related songs…',
  'discover.failed': 'We couldn’t create your playlist. Try again.',
  'discover.noTracksFound':
    'We couldn’t find songs from your selection. Try another starting point, or remove a filter.',
  'discover.resolveFailed':
    'Couldn’t find that song on Spotify. Try another one.',
  'create.title': 'What goes into your mix?',
  'create.subtitle':
    'Pick the artists or genres. We’ll find the songs.',
  'create.modeArtists': 'Artists',
  'create.modeGenres': 'Genres',
  'create.stepSource': 'Artists or genres',
  'create.generateCover': 'Add a cover image',
  'create.coverFailed': 'Couldn’t add the cover.',
  'create.artists': 'Artists',
  'create.refineResults': 'Filters',
  'create.advanced': 'Advanced',
  'create.noFilters': 'No filters',
  'create.orderSummary': 'Order: {order}',
  'recipe.title': 'Your recipe',
  'recipe.stackArtists': 'Artists in this recipe: {names}',
  'recipe.stackGenres': 'Genres in this recipe: {names}',
  'recipe.filters': 'Filters',
  'recipe.budgetValue': '≈ {count}',
  'recipe.budgetCap': 'of {cap} songs',
  'create.region': 'Region',
  'create.regionAny': 'Any region',
  'create.regionHint': 'Applies to artists found for all selected genres.',
  'discover.maxArtists.label': 'Artist limit',
  'discover.maxArtists.hint':
    'Fewer artists, more room for each one.',
  'discover.maxArtists.capped':
    'Maximum {count}, set by the song count.',
  'discover.maxArtists.value': 'Up to {count} artists',
  'discover.maxArtists.valueOne': 'Up to 1 artist',
  'discover.maxArtists.clamped':
    'Artist limit lowered to {count} to fit the song count.',
  'create.vocals': 'Vocals',
  'create.vocalsAny': 'Any',
  'create.femaleVocals': 'Female vocals',
  'create.vocalsHint': 'Optional · Filters result artists by their vocals.',
  'create.decade': 'Decade',
  'create.decadeAny': 'Any',
  'create.decadeHint': 'Uses the release year of the version we find.',
  'create.eraAny': 'Any era',
  'create.releaseRangeFrom': 'From {year}',
  'create.releaseRangeTo': 'Up to {year}',
  'create.excludeLive': 'Exclude live versions',
  'create.excludeLiveHint': 'Skips recordings identified as live or unplugged.',
  'create.noLiveVersions': 'No live versions',
  'region.latin': MUSIC_REGION_NAMES.latin,
  'region.american': MUSIC_REGION_NAMES.american,
  'region.british': MUSIC_REGION_NAMES.british,
  'region.argentina': MUSIC_REGION_NAMES.argentina,
  'region.brazilian': MUSIC_REGION_NAMES.brazilian,
  'region.uruguay': MUSIC_REGION_NAMES.uruguay,
  'region.colombia': MUSIC_REGION_NAMES.colombia,
  'region.mexico': MUSIC_REGION_NAMES.mexico,
  'region.chile': MUSIC_REGION_NAMES.chile,
  'region.peru': MUSIC_REGION_NAMES.peru,
  'region.venezuela': MUSIC_REGION_NAMES.venezuela,
  'region.spanish': MUSIC_REGION_NAMES.spanish,
  'create.paste': 'Paste a list of artists',
  'create.pastePlaceholder': 'Etta James\nGal Costa\nCesária Évora',
  'create.resolve': 'Add artists',
  'create.resolveEmpty': 'Paste at least one artist name.',
  'create.resolveTooMany': 'You can select up to {max} artists.',
  'create.resolveUnresolved':
    'We couldn’t find: {names}. Check the names and try again.',
  'create.resolveError': 'Some artists couldn’t be found. Check the names and try again.',
  'create.tracksPerArtist': 'Songs per artist',
  'create.tracksPerGenre': 'Songs per genre',
  'create.tracksMaxPerArtist': 'Up to {max} songs per artist',
  'create.tracksMaxPerGenre': 'Up to {max} songs per genre',
  'create.tracksAdjusted': 'Adjusted to {count}',
  'create.reach': 'Familiarity',
  'create.mix.popular': 'Popular',
  'create.mix.balanced': 'Balanced',
  'create.mix.rarities': 'Deep cuts',
  'create.mix.popular.hint': 'More of the well-known songs.',
  'create.mix.balanced.hint':
    'A mix of hits and lesser-known songs.',
  'create.mix.rarities.hint': 'More of the lesser-known songs.',
  'create.order': 'Song order',
  'create.order.artist': 'Artist A–Z',
  'create.order.artist.hint': 'Sort by artist name, then song title.',
  'create.order.title': 'Song title A–Z',
  'create.order.title.hint': 'Sort by song title.',
  'create.order.random': 'Random',
  'create.order.random.hint': 'Shuffle all songs in the playlist.',
  'create.perArtistOne': '1 song per artist',
  'create.perArtist': '{songs} songs per artist',
  'create.perGenreOne': '1 song per genre',
  'create.perGenre': '{songs} songs per genre',
  'create.addArtist': 'Add at least one artist.',
  'create.addGenre': 'Add at least one genre.',
  'create.needArtist': 'Add at least one artist to continue.',
  'create.needGenre': 'Add at least one genre to continue.',
  'create.maxArtists': 'Maximum of {max} artists.',
  'create.maxGenres': 'Maximum of {max} genres.',
  'create.clearAll': 'Clear all',
  'create.removeArtist': 'Remove {name}',
  'create.failed': 'We couldn’t create your playlist. Try again.',
  'create.failedTitle': 'We couldn’t create your playlist',
  'create.ready': 'Your playlist is ready',
  'create.createAnother': 'Create another',
  'create.adjustAndRecreate': 'Try different settings',
  'create.settings': 'Settings used',
  'create.showSettings': 'Show settings',
  'create.hideSettings': 'Hide settings',
  'create.summaryMore': '+{count} more',
  'create.workingHint': 'Getting started…',
  'create.workingHintSlow':
    'This can take a little while…',
  'create.workingHintLong':
    'Still working — larger mixes usually take longer…',
  'create.workingHintVeryLong':
    'This is taking longer than usual…',
  'create.progressResolving': 'Gathering your picks',
  'create.progressMatching': 'Finding songs',
  'create.progressCount': '{current} of {total} songs',
  'create.partialTracks': 'Found {count} of {requested} songs.',
  'create.partialTracksHint':
    'Try different artists or genres, or a broader Familiarity setting.',
  'discover.partialTracksHint':
    'Try a different starting point or request fewer songs.',
  'create.noTracksFound':
    'We couldn’t find songs for this one. Try other artists or genres, or remove a filter.',
  'create.openSpotify': 'Open in Spotify',
  'create.copyLink': 'Copy link',
  'create.copied': 'Copied',
  'preview.publishedPlayer': 'Listen to your playlist',
  'preview.modeLabel': 'Listen',
  'preview.modeHere': 'Listen here',
  'preview.modeDevice': 'Play on a device',
  'preview.playOnDevice': 'Play all',
  'preview.connectHint': 'Requires Spotify Premium and a Spotify Connect device.',
  'preview.playSending': 'Sending to Spotify…',
  'preview.playSentTo':
    'Sent to {device}. Control playback from Spotify.',
  'preview.sentFrom': 'Sent from here',
  'preview.playError': 'Couldn’t start playback. Try again.',
  'preview.premiumRequired': 'Playing on a device requires Spotify Premium.',
  'preview.sessionExpired':
    'Your Spotify session expired. Log in again and retry.',
  'preview.invalidPlayback': 'Couldn’t play this selection on Spotify.',
  'preview.deviceLabel': 'Device',
  'preview.deviceLoading': 'Looking for Spotify devices…',
  'preview.deviceLoadError':
    'Couldn’t load Spotify devices. Refresh and try again.',
  'preview.deviceEmpty':
    'No compatible Spotify devices found. Open Spotify on a phone, computer, or speaker, then refresh.',
  'preview.deviceSelectPlaceholder': 'Choose a device',
  'preview.deviceSelectNeeded': 'Choose a device before playing.',
  'preview.deviceActive': 'Active',
  'preview.deviceRefresh': 'Refresh devices',
  'preview.deviceRefreshing': 'Updating devices…',
  'preview.deviceRefreshed': 'Device list updated.',
  'preview.deviceMissing':
    'Open Spotify on a device, refresh the list and try again.',
  'preview.deviceRestricted': 'Can’t be controlled from other apps',
  'preview.deviceAllRestricted':
    'None of these devices can be controlled from other apps. Open Spotify on another device, then refresh.',
  'preview.deviceUnavailable': 'No device available',
  'preview.playRestricted':
    'Spotify didn’t allow playback on that device. Choose another one or check it in Spotify.',
  'preview.retryPlay': 'Try again',
  'preview.embedLoading': 'Loading the Spotify player…',
  'preview.embedPlayHint':
    'Tap the song again, or press play in the player.',
  'preview.previousTrack': 'Previous song',
  'preview.nextTrack': 'Next song',
  'preview.trackPosition': '{number} of {total}',
  'preview.sides': 'Side',
  'preview.sideA': 'Side A',
  'preview.sideB': 'Side B',
  'preview.rowPlay': 'Play',
  'preview.rowPause': 'Pause',
  'preview.announcePlaying': 'Playing {track}',
  'preview.announcePaused': 'Paused {track}',
  'preview.embedBuffering': 'Loading the song…',
  'preview.embedFailed': 'The Spotify player didn’t load.',
  'preview.embedFailedHint': 'Try again, or open {track} in Spotify.',
  'preview.embedSlow': 'It’s taking longer than usual.',
  'preview.embedReloadHint': 'Reload the page, or open {track} in Spotify.',
  'preview.embedPlayer': 'Spotify player',
  'preview.openInSpotify': 'Open in Spotify',
  'search.placeholder': 'Search artists…',
  'search.trackPlaceholder': 'Search songs…',
  'search.clear': 'Clear search',
  'search.artistResults': 'Artist results',
  'search.trackResults': 'Song results',
  'search.resultsOne': '1 result available.',
  'search.resultsMany': '{count} results available.',
  'search.error': 'Couldn’t search for artists. Try again.',
  'search.trackError': 'Couldn’t search for songs. Try again.',
  'search.empty': 'No artists found.',
  'search.trackEmpty': 'No songs found. Try the song title and artist.',
  'search.added': 'Added',
  'search.homonymPosition': 'result {position} of {total} with this name',
  'errors.lastfmMissing':
    'Related-music suggestions aren’t available right now. Try again later.',
  'errors.discoveryUnavailable':
    'Music recommendations aren’t available right now.',
  'errors.discoveryRateLimited':
    'Music recommendations are limited right now. Try again in a few minutes.',
  'errors.lastfmSimilar':
    'Couldn’t load related music right now. Try again.',
  'errors.regionLookupUnavailable':
    'Couldn’t check the region of the results right now. Try again later or remove the region.',
  'errors.artistFilterLookupUnavailable':
    'Couldn’t check the region or vocals of the results right now. Try again later or remove those filters.',
  'errors.genreLookupUnavailable':
    'Couldn’t find enough artists for this genre. Try another genre or try again later.',
  'errors.rateLimited':
    'Too many requests. Try again in {wait}.',
  'errors.rateLimitedLater':
    'Too many requests. Try again later.',
  'errors.concurrencyLimited':
    'We’re still creating another playlist. Wait for it to finish, then try again.',
  'errors.capacityExceeded':
    'Melofuse is busy right now. Try again in {wait}.',
  'errors.capacityExceededLater':
    'Melofuse is busy right now. Try again later.',
  'errors.serviceUnavailable':
    'Melofuse is temporarily unavailable. Try again in {wait}.',
  'errors.serviceUnavailableLater':
    'Melofuse is temporarily unavailable. Try again later.',
  'errors.wait.oneSecond': 'about 1 second',
  'errors.wait.seconds': 'about {n} seconds',
  'errors.wait.oneMinute': 'about 1 minute',
  'errors.wait.minutes': 'about {n} minutes',
  'errors.wait.oneHour': 'about 1 hour',
  'errors.wait.hours': 'about {n} hours',
  'errors.spotifyLimit.spotifyWait':
    'Spotify has limited requests from Melofuse. Try again in {wait}.',
  'errors.spotifyLimit.estimate':
    'Spotify has limited requests from Melofuse. Our estimate is {wait}. It may take longer.',
  'errors.spotifyLimit.unknown':
    'Spotify is temporarily limiting requests from Melofuse. Try again later.',
  'errors.spotifyLimit.why':
    'Why am I seeing this?',
  'errors.spotifyLimit.hide':
    'Hide details',
  'errors.spotifyLimit.explanation':
    'Melofuse has temporarily reached Spotify’s request limit. Your account is unaffected. You can stay connected and try again later.',
  'errors.artistResolve':
    'Couldn’t match one of the selected artists on Spotify. Try searching for it instead.',
  'errors.artistResolveNamed':
    'Couldn’t find “{name}” on Spotify. Try searching for it instead.',
  'errors.trackResolveNamed':
    'Couldn’t find the song “{name}” on Spotify. Try another one.',
  'mood.label': 'Choose by mood',
  'mood.replaceTitle': 'Replace your genres?',
  'mood.replaceBody': 'Your current genres will be replaced with the ones for “{mood}”: {genres}.',
  'mood.replaceConfirm': 'Replace',
  'mood.replaceCancel': 'Keep mine',
  'genre.searchPlaceholder': 'Search genres…',
  'genre.loadError': 'Couldn’t load genres. Try again.',
  'genre.empty': 'No matching genres found.',
  'genre.remove': 'Remove {name}',
  'genre.mains': 'Popular genres',
  'genre.results': 'Results',
  'genre.exploreSeedHint': 'Based on:',
  'genre.suggestMore': 'Show more',
  'genre.exploreEmpty': 'No suggestions for this genre. Try another one from your mix.',
  'genre.exploreExhausted': 'That’s all for now.',
  'artist.exploreSeedHint': 'Based on:',
  'artist.exploreError': 'Couldn’t load suggestions right now.',
  'artist.exploreEmpty': 'No suggestions for this artist. Try another one from your mix.',
  'artist.exploreExhausted': 'That’s all for now.',
  'artist.exploreResolveError':
    'Couldn’t add that artist. Try searching for them instead.',
  'artist.suggestMore': 'Show more',
  'library.title': 'Your Library',
  'library.subtitle':
    'Your Library keeps the recipe and its cover, if you chose one. It doesn’t store the song list. Reusing a recipe can give you different songs.',
  'library.loading': 'Loading library…',
  'library.loadError': 'Couldn’t load your library.',
  'common.retry': 'Try again',
  'library.emptyTitle': 'No saved recipes yet',
  'library.emptyBody':
    'When you save a playlist to Spotify with “Save recipe to Library” on, its recipe appears here. You can change this in Preferences.',
  'library.emptyCta': 'Start mixing',
  'library.refresh': 'Check Spotify availability',
  'library.refreshError':
    'Couldn’t check availability. Try again in a bit.',
  'library.refreshHint': 'Checks whether these playlists are still in your Spotify library.',
  'library.refreshChecked': 'Checked. {details}.',
  'library.refreshAvailable': '{count} still in your Spotify library',
  'library.refreshAbsent': '{count} not in your Spotify library',
  'library.refreshNotFound': '{count} not reachable on Spotify',
  'library.refreshStoppedLead': 'The check stopped early.',
  'library.refreshStoppedNone':
    'The check stopped before we could confirm any changes. Previous statuses were kept.',
  'library.refreshConfirmed': '{count} confirmed in your Spotify library.',
  'library.refreshKeptRest': 'The rest kept their previous status.',
  'library.refreshKeptAll': 'Your playlists kept their previous status.',
  'library.refreshPartialLead': 'Some playlists couldn’t be confirmed.',
  'library.refreshKeptOne': '1 kept its previous status.',
  'library.refreshKeptMany': '{count} kept their previous status.',
  'library.refreshNone':
    'No Spotify playlists to check. Your saved recipes are still in Melofuse.',
  'library.searchPlaceholder': 'Search recipes…',
  'library.clearSearch': 'Clear search',
  'library.searchEmptyTitle': 'No recipes match that title',
  'library.searchEmptyBody': 'Try a different name or clear the search.',
  'library.pagination': 'Library pages',
  'library.previousPage': 'Previous',
  'library.nextPage': 'Next',
  'library.pageNumber': 'Page {page}',
  'library.range': 'Showing {from}–{to} of {total} recipes',
  'library.rangeLast': 'Showing {from} of {total} recipes',
  'library.rangeOnly': 'Showing 1 recipe',
  'library.confirmAction': 'Remove',
  'library.dismiss': 'Close',
  'library.deleteTitle': 'Remove from Melofuse?',
  'library.purgeTitle': 'Remove from your Spotify library?',
  'library.bulkPurgeTitle': 'Remove from your Spotify library?',
  'library.actionFailedTitle': 'That didn’t go through',
  'library.actionPartialTitle': 'Partially done',
  'stats.title': 'Your stats',
  'stats.subtitle':
    'See the artists and genres you start from most. Playlists count when you create them, even before you save to Spotify.',
  'stats.loading': 'Loading stats…',
  'stats.loadError': 'Couldn’t load stats.',
  'stats.emptyTitle': 'No playlists counted yet',
  'stats.emptyBody':
    'Create a playlist to start seeing your most-used artists and genres here.',
  'stats.emptyCta': 'Start mixing',
  'stats.topArtists': 'Top artists',
  'stats.topGenres': 'Top genres',
  'stats.topEmpty': 'Nothing here yet.',
  'stats.uniqueArtists': 'Artists used',
  'stats.uniqueGenres': 'Genres used',
  'stats.artistMixes': 'Playlists started from artists or songs',
  'stats.genreMixes': 'Playlists started from genres',
  'stats.reset': 'Reset stats',
  'stats.resetTitle': 'Reset your stats?',
  'stats.resetBody':
    'This clears your rankings and counts. Your Library and Spotify playlists stay as they are.',
  'stats.resetConfirm': 'Reset',
  'stats.resetWorking': 'Resetting…',
  'stats.resetError': 'Couldn’t reset stats. Try again.',
  'library.selectAllVisible': 'Select all',
  'library.deselectAll': 'Deselect all',
  'library.selectHint': 'Select the saved recipes you want to remove.',
  'library.selectedCountOne': '1 selected',
  'library.selectedCountMany': '{count} selected',
  'library.editSelection': 'Select',
  'library.doneSelecting': 'Cancel',
  'library.working': 'Removing…',
  'library.bulkPurgeSelected': 'Remove {count} from Spotify library',
  'library.bulkRemoveSelected': 'Remove {count} from Melofuse',
  'library.bulkRemoveTitle': 'Remove from Melofuse?',
  'library.bulkPurgeSelectedConfirm':
    'Remove {count} playlists from your Spotify library? Their songs stay as they are. Melofuse keeps their recipes and covers.',
  'library.bulkRemoveSelectedConfirm':
    'Remove {count} saved recipes from Melofuse? Their covers will also be deleted. The playlists stay in Spotify.',
  'library.bulkPartialMelofuse':
    'Removed {affected} from Melofuse. {failed} left unchanged.',
  'library.bulkPartialSpotify':
    'Removed {affected} from your Spotify library. {failed} left unchanged.',
  'library.bulkPartialNone': 'Nothing was removed. {failed} left unchanged.',
  'library.actionNoneTitle': 'Nothing was removed',
  'library.selectionSpotifyMixed':
    '{eligible} of {selected} can be removed from Spotify. The others are not in your Spotify library or were not found there.',
  'library.selectionSpotifyNone':
    'None of the selected playlists can be removed from Spotify.',
  'library.bulkError': 'Couldn’t complete the selected action. Try again.',
  'library.availabilityAbsent': 'Not in your Spotify library',
  'library.availabilityNotFound': 'Not reachable on Spotify',
  'library.availabilityUnknown': 'Availability not verified',
  'library.openSpotify': 'Open in Spotify',
  'library.copy': 'Copy link',
  'library.copied': 'Copied',
  'library.removeFromLibrary': 'Remove from Melofuse',
  'library.purgeSpotify': 'Remove from Spotify library',
  'library.deleteConfirmActive':
    'Remove “{name}” and its recipe and cover from Melofuse? The Spotify playlist stays where it is.',
  'library.purgeSpotifyConfirm':
    '“{name}” will leave your Spotify library. Its songs stay as they are, and Melofuse keeps the recipe and cover.',
  'library.removeError':
    'We couldn’t remove this saved recipe. Try again.',
  'library.purgeSpotifyError':
    'Couldn’t remove the playlist from Spotify. Check your connection and try again.',
  'common.cancel': 'Cancel',
  'common.loading': 'Loading…',
  'create.coverHintArtists':
    'An original cover, made from the title.',
  'create.coverHintGenres': 'An original cover, made from the title.',
  'discover.coverHintArtist':
    'An original cover, made from the title.',
  'discover.coverHintTrack':
    'An original cover, made from the title.',
  'discover.summarySeed': 'based on {seed}',
  'discover.summaryArtists': 'based on your {count} artists',
  'discover.summarySongs': 'based on your {count} songs',
  'create.artistsEmpty': 'Search or paste up to {max} artists.',
  'create.genresEmpty': 'Search or choose up to {max} genres.',
  'create.pasteHint': 'One artist per line.',
  'create.suggestions': 'Suggestions',
  'create.suggestionsFor': 'Suggestions based on {name}',
  'create.addSuggestion': 'Add {name}',
  'artist.viewOnLastfm': 'View {name} on Last.fm',
  'create.recreateNote':
    'Changing these settings creates a new playlist. The one you just made stays on Spotify.',
  'common.songsOne': '1 song',
  'common.songsMany': '{count} songs',
  'preview.showAll': 'Show all {count} songs',
  'curation.savedWithAnotherSelection': 'This playlist was already saved to Spotify with a different selection. These are the songs from that save.',
  'curation.edit': 'Edit songs',
  'curation.done': 'Done editing',
  'curation.removeTrack': 'Remove {track} by {artists}',
  'curation.lastTrack': 'Keep at least one song.',
  'curation.removedOne': '1 song removed',
  'curation.removedMany': '{count} songs removed',
  'curation.undo': 'Undo',
  'curation.undoLabel': 'Undo removing {track}',
  'curation.restoreAll': 'Restore all',
  'curation.removedAnnouncement': 'Removed {track}. {songs} left.',
  'curation.undoneAnnouncement': '{track} is back in your playlist.',
  'curation.restoredAnnouncement': 'Original selection restored.',
  'errors.trackSelectionInvalid': 'The song selection is out of date. Restore all songs and try again.',
  'ai.refine.review.removalsKeptOne': '1 song you removed is in this version. It stays removed.',
  'ai.refine.review.removalsKeptMany': '{count} songs you removed are in this version. They stay removed.',
  'preview.showFewer': 'Show fewer',
  'library.kindMix': 'Mix',
  'library.kindDiscover': 'Discover',
  'library.kindArtistMix': 'Artist Mix',
  'library.kindGenreMix': 'Genre Mix',
  'library.kindDiscoverArtist': 'Discover from an artist',
  'library.kindDiscoverTrack': 'Discover from a song',
  'library.viewRecipeNamed': 'View recipe for {name}',
  'library.hideRecipeNamed': 'Hide recipe for {name}',
  'library.reuseRecipe': 'Reuse recipe',
  'library.reuseRecipeNamed': 'Reuse recipe for {name}',
  'library.recipeLoading': 'Loading recipe…',
  'library.recipeError': 'Couldn’t load this recipe.',
  'library.recipeKind': 'Kind',
  'library.recipePerArtist': 'Per artist',
  'library.recipePerGenre': 'Per genre',
  'library.recipeExclusions': 'Exclusions',
  'library.recipeDuration': 'Target length',
  'library.recipeResult': 'Original result',
  'library.recipeTrackSeed': '{title} — {artist}',
  'library.recipeMinutes': '{count} min',
  'library.recipeMaxArtists': 'Artist limit',
  'library.checkedOn': 'Checked {date}',
  'landing.accessNote':
    'Only enabled Spotify accounts can connect to Melofuse.',
  'landing.accessMore': 'Spotify access requirements',
  'stats.useCountOne': '1 playlist',
  'stats.useCountMany': '{count} playlists',
  'stats.overview': 'Overview',
  'stats.showMore': 'Show more positions',
  'stats.showMoreArtists': 'Show more positions: artists',
  'stats.showMoreGenres': 'Show more positions: genres',
  'stats.retryMoreArtists': 'Try again: show more artists',
  'stats.retryMoreGenres': 'Try again: show more genres',
  'stats.moreArtistsError': 'Couldn’t load more artists.',
  'stats.moreGenresError': 'Couldn’t load more genres.',
  'stats.artistsShown': '{shown} of {total} artists loaded',
  'stats.genresShown': '{shown} of {total} genres loaded',
  'stats.tiedArtists': '{count} artists',
  'stats.tiedGenres': '{count} genres',
  'stats.tieShowMore': 'Show {count} more',
  'stats.tieShowMoreAt': 'Show {count} more at position {rank}',
  'stats.tieShowFewer': 'Show fewer',
  'stats.tieShowFewerAt': 'Show fewer at position {rank}',
  'nav.connectSpotify':
    'Connect Spotify',
  'landing.ctaGuest': 'Continue without Spotify',
  'landing.ctaOpenApp': 'Go to Melofuse',
  'spotifyRequired.library':
    'Connect Spotify to use your Library.',
  'spotifyRequired.stats':
    'Connect Spotify to see your stats.',
  'authError.restricted':
    'This Spotify account isn’t enabled to connect with Melofuse. Spotify currently limits which accounts can connect to this integration. You can keep using Melofuse without connecting Spotify.',
  'authError.denied':
    'The Spotify connection wasn’t completed. Try connecting again, or continue without Spotify.',
  'authError.failed':
    'We couldn’t connect to Spotify. Try again in a moment. You can keep using Melofuse without Spotify in the meantime.',
  'authError.expired':
    'That connection attempt is no longer valid. Start a new one from Connect Spotify.',
  'authError.dismiss':
    'Dismiss',
  'authError.moreInfo':
    'More information',
  'spotifyAccess.title':
    'Spotify access',
  'spotifyAccess.intro':
    'Spotify limits which accounts can connect to Melofuse.',
  'spotifyAccess.whyTitle':
    'Why this happens',
  'spotifyAccess.whyBody':
    'Melofuse uses Spotify’s Personal Tier. In that tier, only Spotify accounts enabled for Melofuse can connect.',
  'spotifyAccess.retry':
    'If your account isn’t enabled, trying again with the same account won’t change its access.',
  'spotifyAccess.optionsTitle':
    'What you can do',
  'spotifyAccess.withoutTitle':
    'Without connecting Spotify',
  'spotifyAccess.withoutBody':
    'You can create playlists in Melofuse. Each one stays in this browser tab until you close the tab or create another. Song details still come from Spotify.',
  'spotifyAccess.withTitle':
    'With Spotify connected',
  'spotifyAccess.withBody':
    'Saving playlists to your Spotify account, using your Library and seeing your stats require an account enabled for this integration.',
  'spotifyAccess.privatePlaylists':
    'New playlists Melofuse saves to Spotify are created as private.',
  'spotifyAccess.otherAccount':
    'If you have another Spotify account that is already enabled for Melofuse, sign in to that account on Spotify and then connect it from Melofuse. Connecting again while this account stays signed in on Spotify repeats the same attempt.',
  'spotifyAccess.continue':
    'Continue in Melofuse',
  'spotifyRequired.dismiss':
    'Dismiss',
  'common.opensNewTab':
    '(opens in a new tab)',
  'create.leaveNoteGuest':
    'Keep this page open. Leaving now stops playlist creation.',
  'leaveGuard.title': 'Leave before your playlist is ready?',
  'leaveGuard.body':
    'If you leave, playlist creation stops and the result won’t be saved.',
  'leaveGuard.leave': 'Leave',
  'leaveGuard.stay': 'Stay on this page',
  'create.recreateNoteGuest':
    'Creating a playlist with these settings replaces the one shown here.',
  'guestResult.temporary':
    'This playlist stays in this tab until you close it, replace the playlist or connect Spotify.',
  'attribution.lastfm':
    'Powered by AudioScrobbler and Last.fm',
  'attribution.lastfmTerms':
    'Last.fm API terms',
  'attribution.spotify':
    'Content from Spotify',
  'guestResult.trackList':
    'Songs in this playlist',
  'guestResult.openTrackInSpotify':
    'Open {track} by {artists} in Spotify',
  'guestResult.openArtworkInSpotify':
    'Open cover artwork source in Spotify',
  'footer.privacy':
    'Privacy',
  'footer.terms':
    'Terms',
  'legal.contents': 'On this page',
  'footer.nonAffiliation':
    'Melofuse is an independent project. It is not affiliated with, sponsored by or endorsed by Spotify.',
  'terms.connectTitle':
    'Before you connect Spotify',
  'terms.connectIntro':
    'Accept the Terms of Use (version {version}) before creating your Melofuse account.',
  'terms.gateTitle':
    'Accept the Terms of Use to continue',
  'terms.gateIntro':
    'Accept the current Terms of Use (version {version}) to keep using Melofuse.',
  'terms.checkbox':
    'I have read and accept the Terms of Use, and I have read the Privacy Policy.',
  'terms.readTerms':
    'Read the Terms of Use',
  'terms.readPrivacy':
    'Read the Privacy Policy',
  'terms.accept':
    'Accept and continue',
  'terms.acceptConnect':
    'Accept and connect Spotify',
  'terms.notNow':
    'Not now',
  'terms.working':
    'Saving…',
  'authError.termsRequired':
    'To create a Melofuse account you need to accept the Terms of Use first. Connect Spotify again and accept them when asked.',
  'terms.signInExisting':
    'Already have an account and only want to manage or delete it? Sign in without accepting.',
  'terms.declineNote':
    'If you don’t accept, nothing is created or changed. If you already have an account, you can log out or delete your Melofuse account from the account menu.',
  'terms.saveError':
    'We couldn’t save your acceptance. Please try again.',
  'terms.errorRequired':
    'Accept the current Terms of Use to continue.',
  'terms.errorVersion':
    'The Terms of Use were updated. Reload the page and review them again.',
  'spotify.openArtist':
    'Open {name} in Spotify',
  'track.explicit':
    'Explicit content',
  'transfer.title':
    'Transfer with Soundiiz',
  'transfer.explainer':
    'Preparing a transfer shares your playlist and song details with Soundiiz. Choose a destination on Soundiiz. The playlist is created when you finish there.',
  'transfer.prepare':
    'Prepare transfer',
  'transfer.preparing':
    'Preparing transfer…',
  'transfer.readyOne': 'Transfer prepared for 1 song. Available until {expires}.',
  'transfer.readyMany':
    'Transfer prepared for {count} songs. Available until {expires}.',
  'transfer.continue':
    'Continue on Soundiiz',
  'transfer.failed':
    'Couldn’t prepare the transfer. Please try again.',
  'transfer.regenerate':
    'Create again',
  'transfer.errorInvalid':
    'This playlist can no longer be transferred. Create it again to transfer it.',
  'transfer.errorExpired':
    'The transfer offer expired. Create the playlist again to get a new offer.',
  'transfer.errorRejected':
    'Soundiiz couldn’t accept this playlist. Try creating a different one.',
  'transfer.errorUnavailable':
    'Soundiiz isn’t responding right now. Try again in {wait}.',
  'transfer.errorUnavailableLater':
    'Soundiiz isn’t responding right now. Try again later.',
  'errors.catalogUnavailable':
    'The music catalog is temporarily unavailable. Try again in a few minutes.',
  'errors.generationDeadlineExceeded':
    'Building this playlist took too long, so it was stopped. Try again in a moment.',
  'errors.spotifyReauthRequired':
    'Your Spotify connection is no longer valid. Connect Spotify again to continue.',
  'errors.spotifyUnavailable':
    'Melofuse couldn’t communicate properly with Spotify. Try again.',
  'errors.spotifyUnavailableWait':
    'Spotify isn’t responding right now and asked to wait {wait} before trying again.',
  'errors.spotifyPermissionDenied':
    'Spotify didn’t allow this action for your account.',
  'errors.spotifyRequestRejected':
    'Spotify couldn’t process this request. Try again later.',
  'errors.spotifyOutcomeUnknown':
    'Spotify didn’t confirm whether the change was made. Check Spotify before trying again.',
  'runStatus.incomplete.mix':
    'Your Mix wasn’t finished',
  'runStatus.incomplete.discover':
    'Your Discover playlist wasn’t finished',
  'errors.invalidGenerationResponse':
    'Something didn’t come through right. Try again.',
  'create.generateGuest': 'Create playlist',
  'create.generatingGuest': 'Creating…',
  'create.generateNewGuest': 'Create again',
  'create.workingGuest': 'Creating your playlist',
  'create.workingHintGuest': 'Getting started…',
  'discover.workingHintGuest': 'Following the thread to related songs…',
  'create.readyGuest': 'Your playlist is ready',
  'create.failedTitleGuest': 'We couldn’t create your playlist',
  'nav.ai': 'Create with AI',
  'nav.aiShort': 'AI',
  'ai.title': 'What do you want to hear?',
  'ai.subtitle':
    'Start with artists, a song, genres or a mood. Add details like a target length or songs to leave out. You’ll review what we understood before creating your playlist.',
  'ai.requestTitle': 'Your request',
  'ai.promptLabel': 'Playlist request',
  'ai.promptPlaceholder':
    'An hour of calm music',
  'ai.promptHint': 'Ctrl+Enter or ⌘+Enter to review.',
  'ai.promptRequired': 'Tell us what you want to hear first.',
  'ai.suggestionsLabel': 'Try an example',
  'ai.suggestion.artists':
    '24 songs by Gal Costa and Jorge Ben Jor, a mix of hits and deep cuts',
  'ai.suggestion.genres':
    '1 hour of reggaeton, no live versions',
  'ai.suggestion.discoverArtist': 'Music like Fleetwood Mac from the ’70s and ’80s',
  'ai.suggestion.discoverTrack': '15 songs like Lebanese Blonde by Thievery Corporation',
  'ai.submit': 'Review request',
  'ai.submitting': 'Reading your request…',
  'ai.interpreting': 'Reading your request…',
  'ai.error.unavailable':
    'Create with AI is temporarily unavailable. Mix and Discover still work.',
  'ai.error.timeout': 'Reading your request took too long. Try again.',
  'ai.error.rateLimited':
    'Create with AI is busy right now. Try again in a moment.',
  'ai.error.invalidOutput':
    'We couldn’t make sense of your request this time. Try again, or put it another way.',
  'ai.error.requestRejected':
    'We can’t use this request as written. Try putting it another way.',
  'ai.error.sessionExpired':
    'Your Create with AI session expired. Submit your request again to start a new one.',
  'ai.error.optionUnavailable':
    'That option is no longer available. We loaded the latest version of your request.',
  'ai.error.paused.title': 'Create with AI is temporarily paused',
  'ai.error.paused.wait':
    'You’ve reached the temporary Create with AI limit. You can try again in {wait}.',
  'ai.error.paused.later':
    'You’ve reached the temporary Create with AI limit. Try again in a few minutes.',
  'ai.error.paused.retryIn': 'Try again in {wait}',
  'ai.error.generic': 'Couldn’t read your request. Try again.',
  'ai.clarify.title': 'One thing to confirm',
  'ai.clarify.startingPoint':
    'What music should we start from? Add an artist, a song, a genre or a mood.',
  'ai.clarify.recognized': 'What we understood',
  'ai.clarify.notAPlaylist':
    'That doesn’t look like a playlist request. Describe the music you want.',
  'ai.clarify.mixedSeeds':
    'Choose one kind of starting point: artists, songs or genres.',
  'ai.clarify.tooManyArtists':
    'You can use up to {limit} artists, and your request names {count}. Edit it to keep the ones you want.',
  'ai.clarify.tooManyGenres':
    'A mix can use up to {limit} genres, and your request names {count}. Edit it to keep the ones you want.',
  'ai.clarify.singleArtist':
    'For this request, pick one artist to discover related music, or mix the artists you named.',
  'ai.clarify.singleArtistOnly': 'Pick one artist for this request.',
  'ai.clarify.singleTrack': 'Pick one song for this request.',
  'ai.clarify.tooManySongs': 'You can use up to {limit} songs, and your request names {count}. Edit it to keep the ones you want.',
  'ai.clarify.seedInclusion': 'Discover leaves out the artist or song you start from. Try an artist mix to include that artist, or edit your request.',
  'ai.clarify.artistLimitMinimum':
    'Set a maximum of at least {limit} artists.',
  'ai.clarify.trackCount': 'Playlists can have up to {limit} songs.',
  'ai.clarify.ordering':
    'We can’t reliably order songs that way. Pick an order instead:',
  'ai.clarify.unknownGenres':
    'We don’t recognize these genres: {names}. Try another name.',
  'ai.clarify.ambiguousGenres':
    'These genres are too broad for one mix: {names}. Name a more specific genre or style.',
  'ai.clarify.conflictingRegions':
    'Your request names more than one region: {names}. Edit it to choose one.',
  'ai.clarify.unknownRegion':
    'We can’t limit results to {names}. Edit your request with another region, or without one.',
  'ai.clarify.regionNotSupported':
    'A region ({names}) only applies to artists we find for you, not to the ones you chose. Ask for music like that artist, or remove the region.',
  'ai.clarify.femaleVocalsNotSupported':
    'Female vocals only apply to artists we find for you, not to the ones you chose. Ask for music like that artist, or remove the vocals filter.',
  'ai.clarify.invalidReleaseRange':
    'That period ({names}) ends before it starts. Enter the years again.',
  'ai.option.discoverSimilarFiltered': 'Discover similar artists with that filter',
  'ai.clarify.invalidDuration':
    'That duration doesn’t work. Ask for a length of at least one minute.',
  'ai.clarify.optionsLabel': 'Choose an option',
  'ai.option.useArtists': 'Use only the artists',
  'ai.option.useGenres': 'Use only the genres',
  'ai.option.useSong': 'Use only the song',
  'ai.option.discoverSimilar': 'Discover similar artists from that region',
  'ai.option.mixArtists': 'Mix these artists instead',
  'ai.option.maxArtists': 'Use up to {count} artists',
  'ai.option.keepSeed': 'Start from {name}',
  'ai.option.trackCount': 'Use {count} songs',
  'ai.category.duration': 'Length',
  'ai.category.era': 'Era',
  'ai.category.energy': 'Energy',
  'ai.category.mood': 'Mood',
  'ai.category.activity': 'Activity',
  'ai.category.tempo': 'Tempo',
  'ai.category.progression': 'Progression',
  'ai.category.artist_attribute': 'Artist details',
  'ai.category.genre_exclusion': 'Genre exclusion',
  'ai.category.seed_inclusion': 'Including your picks',
  'ai.category.other': 'Other',
  'ai.summary.title': 'Here’s what we heard',
  'ai.summary.contextSubtitle': 'The request behind this playlist.',
  'ai.summary.contextSubtitlePublished': 'The request behind this playlist.',
  'ai.summary.basedOn': 'Based on',
  'ai.summary.similarTo': 'Similar to',
  'ai.summary.referenceArtistsNotIncluded': 'Songs by the reference artists aren’t included.',
  'ai.summary.referenceSongsNotIncluded': 'The reference songs aren’t included.',
  'ai.summary.artistLimitNotUsed': 'Not used here',
  'ai.summary.artistLimitAdjusted': '{limit} (you asked for {requested})',
  'ai.summary.genres': 'Genres',
  'ai.summary.region': 'Region',
  'ai.summary.vocals': 'Vocals',
  'ai.summary.femaleVocals': 'Female',
  'ai.summary.era': 'Era',
  'ai.summary.versions': 'Versions',
  'ai.summary.songs': 'Songs',
  'ai.summary.duration': 'Length',
  'ai.summary.durationValue': 'About {minutes} min',
  'ai.summary.mood': 'Mood',
  'ai.mood.happy': 'Happy',
  'ai.mood.calm': 'Calm',
  'ai.mood.energetic': 'Energetic',
  'ai.mood.sad': 'Sad',
  'ai.mood.romantic': 'Romantic',
  'ai.mood.angry': 'Angry',
  'ai.mood.dark': 'Dark',
  'ai.mood.nostalgic': 'Nostalgic',
  'ai.mood.dreamy': 'Dreamy',
  'ai.summary.avoiding': 'Avoiding',
  'ai.summary.trackBy': '{title} by {artist}',
  'ai.summary.unmet': 'Not used',
  'ai.editRequest': 'Edit request',
  'ai.startOver': 'Start over',
  'ai.createPlaylist': 'Create playlist',
  'ai.cancelEdit': 'Cancel editing',
  'ai.restoring': 'Loading your request…',
  'ai.error.restoreFailed': 'Couldn’t load your previous request. Try again, or submit it again.',
  'ai.generating.title': 'Creating your playlist…',
  'ai.generating.hint': 'Getting started…',
  'ai.generating.stalled': 'This is taking longer than usual.',
  'ai.generating.checkAgain': 'Check again',
  'ai.result.eyebrow': 'Your playlist',
  'ai.result.titleLabel': 'Playlist title',
  'ai.result.editTitle': 'Edit title',
  'ai.result.doneEditingTitle': 'Done',
  'ai.result.previewNote': 'This playlist hasn’t been saved to Spotify yet.',
  'ai.result.durationRequested': 'about {minutes} min requested',
  'ai.unmet.title': 'Some preferences couldn’t be fully applied',
  'ai.unmet.trackCount': 'You asked for {requested} songs. This playlist has {actual}.',
  'ai.unmet.trackCountPublished': 'You asked for {requested} songs; this playlist has {actual}.',
  'ai.unmet.duration': 'You asked for about {requested} min. This playlist runs {actual}.',
  'ai.unmet.durationPublished': 'You asked for about {requested} min; this playlist runs {actual}.',
  'ai.moodNotApplied.title': 'Not applied',
  'ai.moodNotApplied.seed':
    'This playlist starts from the artists or song you named. We use mood to choose genres only when you don’t specify a starting point.',
  'ai.moodNotApplied.seedPublished': 'This playlist starts from the artists or song you named. We use mood to choose genres only when you don’t specify a starting point.',
  'ai.moodNotApplied.explicitGenre':
    'You named a genre. For now, we only use mood to pick genres when you don’t name one.',
  'ai.generationError.title': 'We couldn’t create your playlist',
  'ai.generationError.seedNotFound': 'We couldn’t find {names} on Spotify.',
  'ai.generationError.seedNotFoundGeneric': 'We couldn’t find one of the artists or songs you named on Spotify.',
  'ai.generationError.seedNotFoundHint': 'Check the spelling in your request and review it again.',
  'ai.generationError.spotifyUnavailable': 'Spotify isn’t responding right now. Try again in a few minutes.',
  'ai.generationError.discoveryUnavailable': 'Related-music data isn’t available right now. Try again in a few minutes.',
  'ai.generationError.interrupted': 'Playlist creation was interrupted. Try again.',
  'ai.generationError.failed': 'We couldn’t finish your playlist. Try again.',
  'ai.destination.spotifyTitle': 'Save to Spotify',
  'ai.destination.spotifyHint':
    'Saves a private playlist to your Spotify account.',
  'ai.destination.spotifyHintLibrary':
    'Saves a private playlist to Spotify and its recipe to your Library.',
  'ai.destination.save': 'Save to Spotify',
  'ai.destination.saving': 'Saving to Spotify…',
  'ai.destination.saved': 'Saved to Spotify',
  'ai.destination.savedHintLibrary':
    'Its recipe is in your Library.',
  'ai.destination.incompleteTitle': 'Save status',
  'ai.destination.failed': 'We couldn’t save the playlist to Spotify. Try again.',
  'ai.destination.outcomeUnknown':
    'We couldn’t confirm whether the playlist was saved. Check your Spotify account: it may already be there.',
  'ai.destination.reconnect':
    'Spotify needs you to connect again before saving this playlist. The selection stays here.',
  'ai.refine.open':
    'Fine-tune',
  'ai.refine.openHint':
    'Preview changes to the playlist before applying them.',
  'ai.refine.title':
    'Fine-tune your playlist',
  'ai.refine.label':
    'What would you like to change?',
  'ai.refine.placeholder':
    'No live versions, please',
  'ai.refine.required':
    'Describe what you’d like to change first.',
  'ai.refine.examplesLabel':
    'Try an example',
  'ai.refine.example.lessMainstream':
    'Favor deep cuts',
  'ai.refine.example.removeArtist':
    'Sort the songs by artist name',
  'ai.refine.example.keepFirst':
    'Keep the first song in place',
  'ai.refine.example.trackCount':
    'Aim for 20 songs',
  'ai.refine.submit':
    'Preview changes',
  'ai.refine.refining':
    'Fine-tuning…',
  'ai.refine.cancel':
    'Cancel',
  'ai.refine.keepHint':
    'Pin songs to keep them in the same position.',
  'ai.refine.keepSelectedOne': '1 song selected to pin',
  'ai.refine.keepSelectedMany': '{count} songs selected to pin',
  'ai.refine.keptAlreadyOne': '1 song already pinned',
  'ai.refine.keptAlreadyMany': '{count} songs already pinned',
  'ai.refine.keepLabel':
    'Pin',
  'ai.refine.keepTrack':
    'Pin “{track}” in this position',
  'ai.refine.badge.added':
    'Added',
  'ai.refine.badge.removed':
    'Removed',
  'ai.refine.badge.moved':
    'Moved',
  'ai.refine.kept':
    'Pinned',
  'ai.refine.keptTrack':
    '“{track}” is pinned by an earlier change',
  'ai.refine.applied':
    'Your playlist has been updated.',
  'ai.refine.dismissed':
    'Your playlist hasn’t changed.',
  'ai.refine.pendingDestination':
    'Apply or discard the proposed changes to continue.',
  'ai.refine.review.title':
    'Proposed changes',
  'ai.refine.review.settingsOnlySubtitle':
    'The songs stay the same. Apply to use these settings in future changes.',
  'ai.refine.review.unappliedMoodSubtitle':
    'No songs would change, because this mood isn’t used to choose songs. Apply to keep it in your request.',
  'ai.refine.review.apply':
    'Apply changes',
  'ai.refine.review.applying':
    'Applying changes…',
  'ai.refine.review.cancel':
    'Discard changes',
  'ai.refine.review.dismissing':
    'Discarding…',
  'ai.refine.review.proposedPlaylist':
    'Proposed playlist',
  'ai.refine.review.proposedTrackList':
    'Songs in the proposed playlist',
  'ai.refine.review.notApplied':
    'Not applied',
  'ai.refine.diff.settings':
    'Settings',
  'ai.refine.diff.noSongChanges':
    'Your current songs stay the same.',
  'ai.refine.diff.tracks':
    'Songs',
  'ai.refine.diff.to':
    'changed to',
  'ai.refine.diff.added':
    'Added',
  'ai.refine.diff.removed':
    'Removed',
  'ai.refine.diff.moved':
    'Moved',
  'ai.refine.diff.retained':
    'Unchanged',
  'ai.refine.diff.replacements':
    'Replacements',
  'ai.refine.diff.kept':
    'Pinned',
  'ai.refine.diff.songCount':
    'Songs',
  'ai.refine.diff.length':
    'Length',
  'ai.refine.diff.movedFrom':
    'Moved from position {from} to {to}',
  'ai.refine.diff.addedItems':
    'Added: {items}',
  'ai.refine.diff.removedItems':
    'Removed: {items}',
  'ai.refine.diff.notSet':
    'Not set',
  'ai.refine.diff.noMood':
    'No mood',
  'ai.refine.diff.defaultOrder':
    'Default order',
  'ai.refine.diff.details':
    'Show song changes',
  'ai.refine.field.kind':
    'Type',
  'ai.refine.field.artists':
    'Artists',
  'ai.refine.field.genres':
    'Genres',
  'ai.refine.field.seedTracks':
    'Starting songs',
  'ai.refine.field.excludeArtists':
    'Avoiding artists',
  'ai.refine.field.excludeTracks':
    'Avoiding songs',
  'ai.refine.kind.artist_mix':
    'Artist mix',
  'ai.refine.kind.genre_mix':
    'Genre mix',
  'ai.refine.kind.discover_artist':
    'Discover from an artist',
  'ai.refine.kind.discover_track':
    'Discover from a song',
  'ai.refine.failed.title':
    'Couldn’t prepare these changes',
  'ai.refine.failed.hint':
    'Your playlist hasn’t changed.',
  'ai.refine.dismiss':
    'Dismiss',
  'ai.refine.clarify.title':
    'Let’s try that another way',
  'ai.refine.tryAgain':
    'Describe it differently',
  'ai.refine.continue':
    'Keep this playlist',
  'ai.refine.unchanged.title':
    'No changes needed',
  'ai.refine.unchanged.body':
    'Your playlist already matches your request. It hasn’t changed.',
  'ai.refine.clarify.conflicting':
    'Some of these changes contradict each other. Try describing them differently.',
  'ai.refine.clarify.conflictingNamed':
    'These changes contradict each other or the songs you’re keeping: {names}.',
  'ai.refine.clarify.conflictingLimit':
    'The songs you want to keep don’t fit in a playlist of {limit} songs.',
  'ai.refine.clarify.outOfRange':
    'This playlist has {limit} songs. Choose a position within that range.',
  'ai.refine.clarify.ambiguous':
    'We need a bit more detail. Give an exact number of songs or minutes, or name what to add, remove or keep.',
  'ai.refine.clarify.unsupported':
    'We can’t make that kind of change yet. Try a different one.',
  'ai.refine.clarify.genreExclusion':
    'We can’t exclude by genre, but we can leave out artists or songs by name. Tell us which ones to skip, or name the genres you want to include.',
  'ai.refine.clarify.unsupportedNamed':
    'We can’t make these changes yet: {items}. Try something else.',
  'ai.refine.clarify.notARefinement':
    'That doesn’t sound like a change to this playlist. Tell us what to add, remove or keep.',
  'ai.refine.clarify.mixedSeeds':
    'We can start from artists, songs or genres, but only one of those at a time. Try a change that uses just one.',
  'ai.refine.clarify.ordering':
    'We can’t order songs that way. Ask for Artist A–Z, Song title A–Z or Random instead.',
  'ai.refine.clarify.artistNotKept':
    'There are no songs by {names} in this playlist to keep.',
  'ai.refine.clarify.singleArtist':
    'Pick one artist to start from, or ask for an artist mix.',
  'ai.refine.clarify.singleTrack':
    'Pick one song to start from in this change.',
  'ai.refine.clarify.tooManyArtists':
    'You can use up to {limit} artists, and this change would use {count}. Try it with fewer artists.',
  'ai.refine.clarify.tooManySongs': 'You can use up to {limit} songs, and this change would use {count}. Try it with fewer songs.',
  'ai.refine.clarify.seedInclusion': 'Discover leaves out the artists and songs it starts from, so it can’t add theirs. Ask for a mix of those artists instead.',
  'ai.refine.clarify.artistLimitMinimum':
    'Ask for a maximum of at least {limit} artists.',
  'ai.refine.clarify.artistLimitNotSupported':
    'An artist limit only applies when discovering music similar to artists, so nothing would change.',
  'ai.refine.clarify.tooManyGenres':
    'A mix can use up to {limit} genres, and this change would use {count}. Try it with fewer genres.',
  'ai.refine.error.inProgress':
    'We’re already fine-tuning this playlist. Wait a moment and try again.',
  'ai.refine.error.limit':
    'This playlist has reached its fine-tuning limit. Save it as it is or start over.',
  'ai.refine.error.superseded':
    'This playlist changed while we were reading your request. Try again.',
  'ai.refine.error.unavailable':
    'This playlist has already been saved or prepared for transfer. Start a new playlist to keep fine-tuning.',
  'ai.refine.error.pending':
    'There’s a change waiting for your review. Apply or dismiss it first.',
  'ai.refine.error.stale':
    'That proposal is out of date. We loaded the latest version of your playlist.',
  'ai.refine.error.generic':
    'We couldn’t fine-tune this playlist. Try again.',
  'ai.refine.error.settle':
    'We couldn’t update your playlist. Try again.',
  'runStatus.label':
    'Playlist creation',
  'runStatus.active.mix':
    'Creating your Mix',
  'runStatus.active.discover':
    'Creating your Discover playlist',
  'runStatus.succeeded.mix':
    'Your Mix is ready',
  'runStatus.succeeded.discover':
    'Your Discover playlist is ready',
  'runStatus.failed.mix':
    'Couldn’t create your Mix',
  'runStatus.failed.discover':
    'We couldn’t create your Discover playlist',
  'runStatus.busy.mix':
    'Wait for your Mix to finish before starting another.',
  'runStatus.busy.discover':
    'Wait for your Discover playlist to finish before starting another.',
  'runStatus.viewProgress':
    'View progress',
  'runStatus.viewPlaylist':
    'View playlist',
  'runStatus.viewDetails':
    'View details',
  'runStatus.dismiss':
    'Close',
  'home.title': 'Where do you want to start?',
  'home.subtitle':
    'You can create without connecting Spotify. The result is temporary.',
  'home.actionsLabel': 'Ways to create',
  'home.mixDescription': 'Mix songs from artists or genres you pick.',
  'home.discoverDescription': 'Start from artists or songs you love and find related music.',
  'home.aiDescription': 'Tell us what you want to hear.',
  'home.connectTitle': 'Want to save playlists straight to Spotify?',
  'home.connectBody':
    'Connect Spotify to save private playlists, keep their recipes in your Library and see your stats.',
  'spotifyPreview.generate':
    'Create playlist',
  'spotifyPreview.generating':
    'Creating…',
  'spotifyPreview.generateNew':
    'Create again',
  'spotifyPreview.working':
    'Creating your playlist',
  'spotifyPreview.leaveNote':
    'You can browse Melofuse while we work. Keep this tab open. The playlist goes to Spotify only when you choose Save to Spotify.',
  'spotifyPreview.resume.title':
    'Resume your playlist',
  'spotifyPreview.resume.action':
    'Resume',
  'spotifyPreview.resume.failed':
    'We couldn’t open it. Try again.',
  'spotifyPreview.eyebrow':
    'Ready to review',
  'previewExpiry.minutes': 'Expires in {minutes} min',
  'previewExpiry.underOneMinute': 'Expires in less than a minute',
  'previewExpiry.expired': 'This playlist expired. Create it again to continue.',
  'previewExpiry.aiSpotifyHint': 'You can keep listening, but it can no longer be saved or fine-tuned.',
  'previewExpiry.aiGuestHint': 'It can no longer be fine-tuned or transferred.',
  'previewExpiry.aiGuestNoTransferHint': 'It can no longer be fine-tuned.',
  'spotifyPreview.readyAnnouncement':
    'Playlist ready to review. It hasn’t been saved yet.',
  'spotifyPreview.interrupted.title': 'Generation interrupted',
  'spotifyPreview.interrupted.rateLimit': 'Found {count} of {requested} songs before Spotify limited our requests.',
  'spotifyPreview.interrupted.cooldown': 'Found {count} of {requested} songs. We paused requests to Spotify after reaching the limit.',
  'spotifyPreview.interrupted.spotifyWait': 'Spotify asked us to wait {wait} before trying again.',
  'spotifyPreview.interrupted.estimatedWait': 'We estimate {wait}, but it could take longer.',
  'spotifyPreview.interrupted.saveTitle': 'Save {count} songs to Spotify?',
  'spotifyPreview.interrupted.saveTitleOne': 'Save 1 song to Spotify?',
  'spotifyPreview.interrupted.saveBody': 'Spotify limited requests before we found all the songs. Only your selection will be saved: {count} songs.',
  'spotifyPreview.interrupted.saveBodyOne': 'Spotify limited requests before we found all the songs. Only the song you selected will be saved.',
  'spotifyPreview.interrupted.saveConfirm': 'Save {count} songs',
  'spotifyPreview.interrupted.saveConfirmOne': 'Save 1 song',
  'spotifyPreview.interrupted.keepReviewing': 'Keep reviewing',
  'spotifyPreview.interrupted.confirmationRequired': 'Confirm which songs to save from this partial playlist.',
  'spotifyPreview.titleRequired':
    'Add a title to save this playlist.',
  'spotifyPreview.recreateNote':
    'If you create a playlist with these settings, this one stays available until the new one is ready.',
  'spotifyPreview.confirming':
    'Confirming whether the playlist was saved to Spotify…',
  'spotifyPreview.confirmingShort':
    'Confirming…',
  'spotifyPreview.confirmingPaused':
    'The save is still unconfirmed. Check its status before trying to save again.',
  'spotifyPreview.checkStatus':
    'Check status',
  'spotifyPreview.expiredTitle':
    'This playlist expired',
  'spotifyPreview.expired':
    'Unsaved playlists expire after about 30 minutes. This one expired. Create it again with the same settings. The songs may change.',
  'spotifyPreview.unavailableTitle':
    'This playlist is no longer available',
  'spotifyPreview.unavailableMaybeSaved':
    'We can’t confirm the save. Check your Spotify library before creating another playlist.',
  'spotifyPreview.lost':
    'This playlist is no longer available. You can create it again with the same settings. The songs may change.',
  'spotifyPreview.generateAgain':
    'Create again',
  'spotifyPreview.regenerationFailed':
    'We couldn’t create a new playlist. Your current playlist is still here.',
  'discoverFrom.trigger': 'More actions for {song} by {artists}',
  'discoverFrom.song': 'Discover from this song',
  'discoverFrom.artist': 'Discover from {artist}',
  'discoverFrom.seedReady': '{seed} is your starting point. Your current playlist stays as it is until you create a new one.',
  'discoverFrom.seedChanged': 'Starting point changed to {seed}. Your current playlist stays as it is until you create a new one.',
  'discoverFrom.backToMix': 'Back to your Mix',
  'discoverFrom.backToAi': 'Back to your AI playlist',
  'guestResult.replaceTitle': 'Replace your current playlist?',
  'guestResult.replaceBody.mix': 'Your Mix is only available in this tab. Creating a new playlist will replace it.',
  'guestResult.replaceBody.discover': 'Your Discover playlist is only available in this tab. Creating a new one will replace it.',
  'spotifyPreview.replaceTitle':
    'Replace your unsaved playlist?',
  'spotifyPreview.replaceBody.mix':
    'Your Mix hasn’t been saved to Spotify. Creating a new playlist will discard it.',
  'spotifyPreview.replaceBody.discover':
    'Your Discover playlist hasn’t been saved to Spotify. Creating a new one will discard it.',
  'spotifyPreview.replaceConfirm':
    'Replace playlist',
  'spotifyPreview.replaceCancel':
    'Keep playlist',
  'spotifySave.reason.outcomeUnknown':
    'Spotify didn’t confirm whether the playlist was created, so it may exist in your account. Check Spotify. Melofuse won’t try to save it again from here.',
  'spotifySave.reason.tracksIncomplete':
    'The playlist is on Spotify. Open it there to check for missing songs.',
  'spotifySave.reason.libraryNotSaved':
    'All songs were saved to Spotify. We couldn’t save the recipe to your Library.',
  'spotifySave.reason.interrupted':
    'Saving was interrupted before Melofuse could confirm it. The playlist may exist in your Spotify account, so check there before creating another one.',
  'runStatus.preview.mix':
    'Your Mix is ready · not saved yet',
  'runStatus.preview.discover':
    'Your Discover playlist is ready · not saved yet',
  'runStatus.saving.mix':
    'Saving your Mix to Spotify',
  'runStatus.saving.discover':
    'Saving your Discover playlist to Spotify',
  'runStatus.confirming.mix':
    'Confirming your Mix was saved',
  'runStatus.confirming.discover':
    'Confirming your Discover playlist was saved',
  'runStatus.saved.mix':
    'Your Mix is saved to Spotify',
  'runStatus.saved.discover':
    'Your Discover playlist is saved to Spotify',
  'runStatus.expired.mix':
    'Your unsaved Mix expired',
  'runStatus.expired.discover':
    'Your unsaved Discover playlist expired',
  'runStatus.viewPreview':
    'Review playlist',
  'restricted.title':
    'Creating playlists requires authorized Spotify access',
  'restricted.guestBody':
    'If your Spotify account is enabled for Melofuse, connect it to create playlists. You can also connect to manage or delete an existing Melofuse account.',
  'restricted.accountBody':
    'The Spotify account you connected isn’t authorized to create playlists in Melofuse. You can log out or delete your Melofuse account from the account menu.',
  'restricted.landingNote':
    'Creating playlists currently requires a Spotify account authorized for Melofuse.',
  'restricted.accessIntro':
    'Creating playlists in Melofuse currently requires a Spotify account authorized for this integration.',
  'restricted.accessWithoutBody':
    'You can read about Melofuse, but you can’t create playlists without an authorized Spotify account.',
  'restricted.accessWithBody':
    'Creating playlists, saving them to your Spotify account, using your Library and seeing your stats require an account enabled for this integration.',
  'restricted.authRestricted':
    'This Spotify account isn’t enabled to connect with Melofuse. Spotify currently limits which accounts can connect to this integration.',
  'restricted.authDenied':
    'The Spotify connection wasn’t completed. Try connecting again.',
  'restricted.authFailed':
    'We couldn’t connect to Spotify. Try again in a moment.',
  'nav.createSection': 'Create',
  'nav.mix': 'Mix',
  'nav.libraryPlaylists': 'Saved recipes',
  'nav.libraryMenu': 'Library sections',
  'account.connectedWithSpotify': 'Connected with Spotify',
  'landing.waysTitle': 'Ways to start',
  'landing.exampleNote': 'Example playlists. Melofuse is not affiliated with the artists shown.',
  'landing.threeWaysTitle': 'Three ways to start',
  'landing.mix.title':
    'A Fuselist your way',
  'landing.mix.body':
    'Blend your favorite artists or genres, from hits to hidden gems.',
  'landing.discover.title':
    'From your favorites to new discoveries',
  'landing.discover.body':
    'Start with artists or songs you like and explore new sounds.',
  'landing.discover.picks':
    'Starting songs',
  'landing.ai.title':
    'From an idea to a Fuselist',
  'landing.ai.body':
    'Describe your ideal playlist in your own words. We’ll find the songs.',
  'landing.ai.prompt':
    '[30 songs] by [Nina Simone and Bill Withers], [deep cuts], [no live versions]',
  'landing.goTo':
    'Go to {name}',
  'home.recentTitle': 'Recently saved',
  'home.recentViewAll': 'View Library',
  'home.resumeAi': 'Your Create with AI request',
  'home.resumeAiAction': 'Continue',
  'reuse.loaded': 'These settings come from a saved recipe.',
  'reuse.startFresh': 'Start without this recipe',
  'reuse.loading': 'Loading the saved recipe…',
  'reuse.unavailable': 'This recipe isn’t available.',
  'reuse.error': 'The recipe couldn’t be loaded.',
  'reuse.retry': 'Try again',
  'reuse.genreUnavailable': 'No longer available',
  'reuse.exclusions': 'Left out',
  'reuse.removeExclusion': 'Remove {name}',
  'reuse.durationActive':
    'We’ll aim for about {minutes} minutes, picking from the number of songs you set.',
  'reuse.useSongCount': 'Use the song count instead',
  'reuse.durationCleared': 'Target length removed. The song count is now the limit.',
  'reuse.durationResult': 'We fitted the songs to about {minutes} minutes.',
  'reuse.omittedSeeds': 'We couldn’t use {names}.',
  'recovery.update.title': 'There’s a new version of Melofuse',
  'recovery.update.body':
    'Melofuse updated while this page was open. Reload to continue.',
  'recovery.update.reloading': 'Updating Melofuse…',
  'recovery.updateBusy.body':
    'Melofuse updated while your playlist was being created. Go back to see its progress, or reload once it’s ready.',
  'recovery.offline.title': 'You’re offline',
  'recovery.offline.body':
    'We couldn’t load this page. Check your connection, then reload.',
  'recovery.unexpected.title': 'We couldn’t show this page',
  'recovery.unexpected.body':
    'Something went wrong on our side. Try again, or go back to Create.',
  'recovery.fatal.body':
    'Reload this page to continue.',
  'recovery.apiUnavailable.title': 'We can’t connect right now',
  'recovery.apiUnavailable.body':
    'We couldn’t check your session. Try again in a moment.',
  'recovery.reload': 'Reload page',
  'recovery.goBack': 'Go back',
  'recovery.backToCreate': 'Back to Create',
  'recovery.unsaved.title': 'We couldn’t open that page',
  'recovery.unsaved.updateBody':
    'Melofuse updated. Finish your changes here, then reload. If you leave now, you’ll lose them.',
  'recovery.unsaved.offlineBody':
    'You seem to be offline, so that page didn’t load. Your changes are still here. Stay to finish them, or leave and they’ll be lost.',
  'recovery.unsaved.leave': 'Leave anyway',
} as const

export type MessageKey = keyof typeof en

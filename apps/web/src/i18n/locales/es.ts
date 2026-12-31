import type { MessageKey } from './en'

export const es: Record<MessageKey, string> = {
  'brand.tagline': 'Fusiona la música que te gusta en nuevas playlists.',
  'brand.description':
    'Mezcla artistas o géneros, o descubre música a partir de tus artistas y canciones favoritas.',
  'brand.descriptionWithAi':
    'Mezcla artistas o géneros, descubre música relacionada o cuéntanos qué quieres escuchar.',
  'nav.logOut': 'Cerrar sesión',
  'nav.deleteAccount': 'Eliminar cuenta de Melofuse…',
  'account.delete.title': '¿Eliminar tu cuenta de Melofuse?',
  'account.delete.body':
    'Se eliminan tu perfil de Melofuse, la conexión con Spotify, las recetas y portadas guardadas, y las estadísticas. Para volver a usar Melofuse, vas a tener que conectar Spotify.',
  'account.delete.spotifyNote':
    'Tu cuenta de Spotify y sus playlists se conservan. Para sacar Melofuse de las apps autorizadas en Spotify, entra a spotify.com/account/apps.',
  'account.delete.confirm': 'Eliminar cuenta',
  'account.delete.working': 'Eliminando cuenta…',
  'account.delete.error':
    'No pudimos terminar de eliminar tu cuenta. Vuelve a intentarlo.',
  'reconnect.expired':
    'Tu conexión con Spotify ya no es válida. Vuelve a conectar Spotify para seguir usando Melofuse.',
  'account.delete.sessionExpired':
    'Tu sesión venció, así que no pudimos confirmar que tu cuenta se haya eliminado. Inicia sesión de nuevo para terminar de eliminarla.',
  'account.delete.signIn': 'Iniciar sesión con Spotify',
  'nav.account': 'Menú de cuenta',
  'nav.discover': 'Descubrir',
  'nav.library': 'Biblioteca',
  'nav.stats': 'Estadísticas',
  'nav.main': 'Menú principal',
  'nav.appHome': 'Inicio de Melofuse',
  'nav.skipToContent': 'Saltar al contenido',
  'playlist.name.mix': 'Melofuse · Mezcla · {seeds}',
  'playlist.name.mixEmpty': 'Melofuse · Mezcla',
  'playlist.name.discover': 'Melofuse · Descubrir · {seed}',
  'playlist.name.discoverFallback': 'Descubrir',
  'playlist.description.empty': 'Creada con Melofuse.',
  'playlist.description.one': 'Creada con Melofuse a partir de {name}.',
  'playlist.description.two':
    'Creada con Melofuse a partir de {first} y {second}.',
  'playlist.description.many':
    'Creada con Melofuse a partir de {first} y {count} más.',
  'playlist.discoverDescription.artist':
    'Inspirada en {seed}. Creada con Melofuse.',
  'playlist.discoverDescription.track':
    'Inspirada en «{seed}» de {artist}. Creada con Melofuse.',
  'playlist.discoverDescription.tracks':
    'En torno a {seeds}. Creada con Melofuse.',
  'playlist.discoverDescription.quotedTitle': '«{title}»',
  'lang.label': 'Idioma',
  'lang.en': 'EN',
  'lang.es': 'ES',
  'lang.pt': 'PT',
  'lang.enName': 'English',
  'lang.esName': 'Español',
  'lang.ptName': 'Português',
  'preferences.title': 'Preferencias',
  'preferences.subtitle': 'Esta preferencia se guarda en este navegador.',
  'preferences.persistToLibrary': 'Guardar receta en Biblioteca',
  'preferences.persistToLibraryHint':
    'Tu Biblioteca guarda la receta y la portada si hay una. No guarda las canciones. Desactiva esta opción para guardar solo en Spotify.',
  'discover.title': 'Empieza con la música que te gusta',
  'discover.subtitle':
    'Parte de artistas o canciones y descubre música relacionada.',
  'discover.modeArtist': 'Artista',
  'discover.modeTrack': 'Canción',
  'discover.stepSeed': 'Punto de partida',
  'discover.stepDetails': 'Cuántas canciones',
  'discover.artists': 'Artistas',
  'discover.selectedArtists': 'Artistas seleccionados: {names}',
  'discover.seedsHint':
    'Busca música de artistas similares. Los que elegiste quedan afuera de la playlist.',
  'discover.seedLimitReached':
    'Hasta {max} artistas. Quita uno para agregar otro.',
  'discover.songs': 'Canciones',
  'discover.selectedSongs': 'Canciones seleccionadas: {names}',
  'discover.songSeedsHint':
    'Busca canciones similares. Las que elegiste quedan afuera de la playlist.',
  'discover.songLimitReached':
    'Hasta {max} canciones. Quita una para agregar otra.',
  'discover.addArtist': 'Elige un artista primero.',
  'discover.addTrack': 'Elige una canción primero.',
  'discover.needArtist': 'Elige un artista para continuar.',
  'discover.needTrack': 'Elige una canción para continuar.',
  'discover.removeTrack': 'Quitar {name}',
  'discover.workingHint': 'Siguiendo el hilo hasta canciones relacionadas…',
  'discover.failed': 'No pudimos crear tu playlist. Vuelve a intentarlo.',
  'discover.noTracksFound':
    'No encontramos canciones a partir de tu selección. Prueba con otro punto de partida o quita algún filtro.',
  'discover.resolveFailed':
    'No encontramos esa canción en Spotify. Prueba con otra.',
  'create.title': '¿Qué va en tu mezcla?',
  'create.subtitle':
    'Elige los artistas o géneros. Buscamos las canciones.',
  'create.modeArtists': 'Artistas',
  'create.modeGenres': 'Géneros',
  'create.stepSource': 'Artistas o géneros',
  'create.generateCover': 'Agregar una portada',
  'create.coverFailed': 'No se pudo agregar la portada.',
  'create.artists': 'Artistas',
  'create.refineResults': 'Filtros',
  'create.advanced': 'Avanzado',
  'create.noFilters': 'Sin filtros',
  'create.orderSummary': 'Orden: {order}',
  'recipe.title': 'Tu receta',
  'recipe.stackArtists': 'Artistas de esta receta: {names}',
  'recipe.stackGenres': 'Géneros de esta receta: {names}',
  'recipe.filters': 'Filtros',
  'recipe.budgetValue': '≈ {count}',
  'recipe.budgetCap': 'de {cap} canciones',
  'create.region': 'Región',
  'create.regionAny': 'Cualquier región',
  'create.regionHint': 'Se aplica a los artistas que encontremos para todos los géneros elegidos.',
  'discover.maxArtists.label': 'Límite de artistas',
  'discover.maxArtists.hint':
    'Menos artistas, más espacio para cada uno.',
  'discover.maxArtists.capped':
    'Máximo {count} por la cantidad de canciones.',
  'discover.maxArtists.value': 'Hasta {count} artistas',
  'discover.maxArtists.valueOne': 'Hasta 1 artista',
  'discover.maxArtists.clamped':
    'Bajamos el límite a {count} artistas para ajustarlo a la cantidad de canciones.',
  'create.vocals': 'Voces',
  'create.vocalsAny': 'Cualquiera',
  'create.femaleVocals': 'Voces femeninas',
  'create.vocalsHint': 'Opcional · Filtra los artistas de los resultados por sus voces.',
  'create.decade': 'Década',
  'create.decadeAny': 'Cualquiera',
  'create.decadeHint': 'Toma el año de lanzamiento de la versión que encontremos.',
  'create.eraAny': 'Cualquier época',
  'create.releaseRangeFrom': 'Desde {year}',
  'create.releaseRangeTo': 'Hasta {year}',
  'create.excludeLive': 'Excluir versiones en vivo',
  'create.excludeLiveHint': 'Evita grabaciones identificadas como en vivo o unplugged.',
  'create.noLiveVersions': 'Sin versiones en vivo',
  'region.latin': 'Latinoamérica',
  'region.american': 'Estados Unidos',
  'region.british': 'Reino Unido',
  'region.argentina': 'Argentina',
  'region.brazilian': 'Brasil',
  'region.uruguay': 'Uruguay',
  'region.colombia': 'Colombia',
  'region.mexico': 'México',
  'region.chile': 'Chile',
  'region.peru': 'Perú',
  'region.venezuela': 'Venezuela',
  'region.spanish': 'España',
  'create.paste': 'Pegar una lista de artistas',
  'create.pastePlaceholder': 'Etta James\nGal Costa\nCesária Évora',
  'create.resolve': 'Agregar artistas',
  'create.resolveEmpty': 'Pega al menos un nombre de artista.',
  'create.resolveTooMany': 'Puedes seleccionar hasta {max} artistas.',
  'create.resolveUnresolved':
    'No encontramos: {names}. Revisa los nombres y vuelve a intentarlo.',
  'create.resolveError':
    'No encontramos algunos artistas. Revisa los nombres y vuelve a intentarlo.',
  'create.tracksPerArtist': 'Canciones por artista',
  'create.tracksPerGenre': 'Canciones por género',
  'create.tracksMaxPerArtist': 'Hasta {max} canciones por artista',
  'create.tracksMaxPerGenre': 'Hasta {max} canciones por género',
  'create.tracksAdjusted': 'Ajustado a {count}',
  'create.reach': 'Popularidad',
  'create.mix.popular': 'Más conocidas',
  'create.mix.balanced': 'Equilibrada',
  'create.mix.rarities': 'Menos conocidas',
  'create.mix.popular.hint': 'Más canciones conocidas.',
  'create.mix.balanced.hint':
    'Hits y canciones menos conocidas.',
  'create.mix.rarities.hint':
    'Más canciones fuera de los hits.',
  'create.order': 'Orden de las canciones',
  'create.order.artist': 'Artista A–Z',
  'create.order.artist.hint':
    'Ordena por nombre de artista y después por canción.',
  'create.order.title': 'Título A–Z',
  'create.order.title.hint': 'Ordena por nombre de la canción.',
  'create.order.random': 'Al azar',
  'create.order.random.hint': 'Mezcla toda la lista al azar.',
  'create.perArtistOne': '1 canción por artista',
  'create.perArtist': '{songs} canciones por artista',
  'create.perGenreOne': '1 canción por género',
  'create.perGenre': '{songs} canciones por género',
  'create.addArtist': 'Agrega al menos un artista.',
  'create.addGenre': 'Agrega al menos un género.',
  'create.needArtist': 'Agrega al menos un artista para continuar.',
  'create.needGenre': 'Agrega al menos un género para continuar.',
  'create.maxArtists': 'Máximo de {max} artistas.',
  'create.maxGenres': 'Máximo de {max} géneros.',
  'create.clearAll': 'Limpiar todo',
  'create.removeArtist': 'Quitar {name}',
  'create.failed': 'No pudimos crear tu playlist. Vuelve a intentarlo.',
  'create.failedTitle': 'No pudimos crear tu playlist',
  'create.ready': 'Tu playlist está lista',
  'create.createAnother': 'Crear otra',
  'create.adjustAndRecreate': 'Probar otros ajustes',
  'create.settings': 'Ajustes usados',
  'create.showSettings': 'Mostrar ajustes',
  'create.hideSettings': 'Ocultar ajustes',
  'create.summaryMore': '+{count} más',
  'create.workingHint': 'Empezando…',
  'create.workingHintSlow':
    'Esto puede tardar un momento…',
  'create.workingHintLong':
    'Seguimos trabajando. Las playlists más grandes tardan más…',
  'create.workingHintVeryLong':
    'Está tardando más de lo habitual…',
  'create.progressResolving': 'Reuniendo lo que elegiste',
  'create.progressMatching': 'Buscando canciones',
  'create.progressCount': '{current} de {total} canciones',
  'create.partialTracks': 'Encontramos {count} de {requested} canciones.',
  'create.partialTracksHint':
    'Prueba con otros artistas o géneros, o elige una opción de Popularidad más amplia.',
  'discover.partialTracksHint':
    'Prueba con otro punto de partida o pide menos canciones.',
  'create.noTracksFound':
    'Esta vez no encontramos canciones. Prueba con otros artistas o géneros, o quita algún filtro.',
  'create.openSpotify': 'Abrir en Spotify',
  'create.copyLink': 'Copiar enlace',
  'create.copied': 'Copiado',
  'preview.publishedPlayer': 'Escucha tu playlist',
  'preview.modeLabel': 'Escuchar',
  'preview.modeHere': 'Escuchar aquí',
  'preview.modeDevice': 'Reproducir en un dispositivo',
  'preview.playOnDevice': 'Reproducir todo',
  'preview.connectHint':
    'Requiere Spotify Premium y un dispositivo compatible con Spotify Connect.',
  'preview.playSending': 'Enviando a Spotify…',
  'preview.playSentTo':
    'Enviado a {device}. Controla la reproducción desde Spotify.',
  'preview.sentFrom': 'Enviado desde aquí',
  'preview.playError': 'No se pudo iniciar la reproducción. Vuelve a intentarlo.',
  'preview.premiumRequired':
    'Reproducir en un dispositivo requiere Spotify Premium.',
  'preview.sessionExpired':
    'Tu sesión de Spotify venció. Inicia sesión de nuevo y vuelve a intentarlo.',
  'preview.invalidPlayback':
    'No se pudo reproducir esta selección en Spotify.',
  'preview.deviceLabel': 'Dispositivo',
  'preview.deviceLoading': 'Buscando dispositivos de Spotify…',
  'preview.deviceLoadError':
    'No se pudieron cargar los dispositivos de Spotify. Actualiza y vuelve a intentarlo.',
  'preview.deviceEmpty':
    'No hay dispositivos de Spotify compatibles. Abre Spotify en un celular, computadora o altavoz y actualiza.',
  'preview.deviceSelectPlaceholder': 'Elige un dispositivo',
  'preview.deviceSelectNeeded': 'Elige un dispositivo antes de reproducir.',
  'preview.deviceActive': 'Activo',
  'preview.deviceRefresh': 'Actualizar dispositivos',
  'preview.deviceRefreshing': 'Actualizando dispositivos…',
  'preview.deviceRefreshed': 'Lista de dispositivos actualizada.',
  'preview.deviceMissing':
    'Abre Spotify en un dispositivo, actualiza la lista y prueba de nuevo.',
  'preview.deviceRestricted': 'No admite control desde otras apps',
  'preview.deviceAllRestricted':
    'Ninguno de estos dispositivos admite control desde otras apps. Abre Spotify en otro dispositivo y actualiza.',
  'preview.deviceUnavailable': 'No hay dispositivos disponibles',
  'preview.playRestricted':
    'Spotify no permitió reproducir en ese dispositivo. Elige otro o revísalo en Spotify.',
  'preview.retryPlay': 'Reintentar',
  'preview.embedLoading': 'Cargando el reproductor de Spotify…',
  'preview.embedPlayHint':
    'Toca la canción otra vez o pulsa Play en el reproductor.',
  'preview.previousTrack': 'Canción anterior',
  'preview.nextTrack': 'Canción siguiente',
  'preview.trackPosition': '{number} de {total}',
  'preview.sides': 'Lado',
  'preview.sideA': 'Lado A',
  'preview.sideB': 'Lado B',
  'preview.rowPlay': 'Reproducir',
  'preview.rowPause': 'Pausar',
  'preview.announcePlaying': 'Sonando: {track}',
  'preview.announcePaused': 'En pausa: {track}',
  'preview.embedBuffering': 'Cargando la canción…',
  'preview.embedFailed': 'No se cargó el reproductor de Spotify.',
  'preview.embedFailedHint': 'Vuelve a intentarlo o abre {track} en Spotify.',
  'preview.embedSlow': 'Está tardando más de lo normal.',
  'preview.embedReloadHint': 'Recarga la página o abre {track} en Spotify.',
  'preview.embedPlayer': 'Reproductor de Spotify',
  'preview.openInSpotify': 'Abrir en Spotify',
  'search.placeholder': 'Buscar artistas…',
  'search.trackPlaceholder': 'Buscar canciones…',
  'search.clear': 'Limpiar búsqueda',
  'search.artistResults': 'Resultados de artistas',
  'search.trackResults': 'Resultados de canciones',
  'search.resultsOne': '1 resultado disponible.',
  'search.resultsMany': '{count} resultados disponibles.',
  'search.error': 'No se pudieron buscar artistas. Vuelve a intentarlo.',
  'search.trackError': 'No se pudieron buscar canciones. Vuelve a intentarlo.',
  'search.empty': 'No se encontraron artistas.',
  'search.trackEmpty': 'No encontramos canciones. Prueba con el título y el artista.',
  'search.added': 'Agregado',
  'search.homonymPosition': 'resultado {position} de {total} con este nombre',
  'errors.rateLimited':
    'Hay demasiadas solicitudes. Vuelve a intentarlo en {wait}.',
  'errors.rateLimitedLater':
    'Hay demasiadas solicitudes. Vuelve a intentarlo más tarde.',
  'errors.concurrencyLimited':
    'Todavía estamos creando otra playlist. Espera a que termine y vuelve a intentarlo.',
  'errors.capacityExceeded':
    'Melofuse está ocupado en este momento. Vuelve a intentarlo en {wait}.',
  'errors.capacityExceededLater':
    'Melofuse está ocupado en este momento. Vuelve a intentarlo más tarde.',
  'errors.serviceUnavailable':
    'Melofuse no está disponible temporalmente. Vuelve a intentarlo en {wait}.',
  'errors.serviceUnavailableLater':
    'Melofuse no está disponible temporalmente. Vuelve a intentarlo más tarde.',
  'errors.wait.oneSecond': 'cerca de 1 segundo',
  'errors.wait.seconds': 'cerca de {n} segundos',
  'errors.wait.oneMinute': 'cerca de 1 minuto',
  'errors.wait.minutes': 'cerca de {n} minutos',
  'errors.wait.oneHour': 'cerca de 1 hora',
  'errors.wait.hours': 'cerca de {n} horas',
  'errors.spotifyLimit.spotifyWait':
    'Spotify limitó las solicitudes de Melofuse. Vuelve a intentarlo en {wait}.',
  'errors.spotifyLimit.estimate':
    'Spotify limitó las solicitudes de Melofuse. Calculamos {wait} de espera. Puede tardar más.',
  'errors.spotifyLimit.unknown':
    'Spotify está limitando temporalmente las solicitudes de Melofuse. Vuelve a intentarlo más tarde.',
  'errors.spotifyLimit.why':
    '¿Por qué veo esto?',
  'errors.spotifyLimit.hide':
    'Ocultar detalles',
  'errors.spotifyLimit.explanation':
    'Melofuse alcanzó temporalmente el límite de solicitudes de Spotify. Esto no afecta a tu cuenta. Puedes volver a intentarlo más tarde sin reconectar.',
  'errors.lastfmMissing':
    'Las recomendaciones de música relacionada no están disponibles. Vuelve a intentarlo más tarde.',
  'errors.discoveryUnavailable':
    'Las recomendaciones musicales no están disponibles en este momento.',
  'errors.discoveryRateLimited':
    'Las recomendaciones musicales están limitadas en este momento. Prueba de nuevo en unos minutos.',
  'errors.lastfmSimilar':
    'No se pudo cargar música relacionada. Vuelve a intentarlo.',
  'errors.regionLookupUnavailable':
    'No pudimos comprobar la región de los resultados. Vuelve a intentarlo más tarde o quita la región.',
  'errors.artistFilterLookupUnavailable':
    'No pudimos comprobar la región o las voces de los resultados. Vuelve a intentarlo más tarde o quita esos filtros.',
  'errors.genreLookupUnavailable':
    'No encontramos suficientes artistas para este género. Prueba con otro género o vuelve a intentarlo más tarde.',
  'errors.artistResolve':
    'No pudimos encontrar uno de los artistas seleccionados en Spotify. Intenta buscarlo.',
  'errors.artistResolveNamed':
    'No encontramos «{name}» en Spotify. Intenta buscarlo.',
  'errors.trackResolveNamed':
    'No encontramos la canción «{name}» en Spotify. Prueba con otra.',
  'mood.label': 'Elegir por estado de ánimo',
  'mood.replaceTitle': '¿Reemplazar tus géneros?',
  'mood.replaceBody': 'Tus géneros actuales se reemplazarán por los de “{mood}”: {genres}.',
  'mood.replaceConfirm': 'Reemplazar',
  'mood.replaceCancel': 'Conservar los míos',
  'genre.searchPlaceholder': 'Buscar géneros…',
  'genre.loadError': 'No se pudieron cargar los géneros. Vuelve a intentarlo.',
  'genre.empty': 'No se encontraron géneros coincidentes.',
  'genre.remove': 'Quitar {name}',
  'genre.mains': 'Géneros principales',
  'genre.results': 'Coincidencias',
  'genre.exploreSeedHint': 'Basado en:',
  'genre.suggestMore': 'Mostrar más',
  'genre.exploreEmpty':
    'No encontramos sugerencias para este género. Prueba con otro de tu mezcla.',
  'genre.exploreExhausted': 'Por ahora es todo.',
  'artist.exploreSeedHint': 'Basado en:',
  'artist.exploreError': 'No se pudieron cargar sugerencias ahora.',
  'artist.exploreEmpty':
    'No encontramos sugerencias para este artista. Prueba con otro de tu mezcla.',
  'artist.exploreExhausted': 'Por ahora es todo.',
  'artist.exploreResolveError':
    'No se pudo agregar ese artista. Intenta buscarlo.',
  'artist.suggestMore': 'Mostrar más',
  'library.title': 'Tu biblioteca',
  'library.subtitle':
    'Tu Biblioteca guarda la receta y la portada si elegiste una. No guarda la lista de canciones. Si reutilizas una receta, las canciones pueden cambiar.',
  'library.loading': 'Cargando biblioteca…',
  'library.loadError': 'No se pudo cargar tu biblioteca.',
  'common.retry': 'Reintentar',
  'library.emptyTitle': 'Todavía no hay recetas guardadas',
  'library.emptyBody':
    'Si guardas una playlist en Spotify con «Guardar receta en Biblioteca» activado, la receta aparece aquí. Puedes cambiarlo en Preferencias.',
  'library.emptyCta': 'Empezar a mezclar',
  'library.refresh': 'Consultar disponibilidad en Spotify',
  'library.refreshError':
    'No se pudo comprobar la disponibilidad. Vuelve a intentarlo en un rato.',
  'library.refreshHint': 'Comprueba si estas playlists siguen en tu biblioteca de Spotify.',
  'library.refreshChecked': 'Comprobado. {details}.',
  'library.refreshAvailable': '{count} siguen en tu biblioteca de Spotify',
  'library.refreshAbsent': '{count} no están en tu biblioteca de Spotify',
  'library.refreshNotFound': '{count} no se pueden abrir en Spotify',
  'library.refreshStoppedLead': 'La comprobación se detuvo antes de terminar.',
  'library.refreshStoppedNone':
    'La consulta se interrumpió antes de confirmar cambios. Se mantienen los estados anteriores.',
  'library.refreshConfirmed': '{count} confirmadas en tu biblioteca de Spotify.',
  'library.refreshKeptRest': 'El resto conservó su estado anterior.',
  'library.refreshKeptAll': 'Tus playlists conservaron su estado anterior.',
  'library.refreshPartialLead': 'Algunas playlists no se pudieron confirmar.',
  'library.refreshKeptOne': '1 conservó su estado anterior.',
  'library.refreshKeptMany': '{count} conservaron su estado anterior.',
  'library.refreshNone':
    'No hay playlists de Spotify que comprobar. Tus recetas guardadas siguen en Melofuse.',
  'library.searchPlaceholder': 'Buscar recetas…',
  'library.clearSearch': 'Limpiar búsqueda',
  'library.searchEmptyTitle': 'No hay recetas con ese título',
  'library.searchEmptyBody': 'Prueba con otro nombre o borra la búsqueda.',
  'library.pagination': 'Páginas de la biblioteca',
  'library.previousPage': 'Anterior',
  'library.nextPage': 'Siguiente',
  'library.pageNumber': 'Página {page}',
  'library.range': 'Mostrando {from}–{to} de {total} recetas',
  'library.rangeLast': 'Mostrando {from} de {total} recetas',
  'library.rangeOnly': 'Mostrando 1 receta',
  'library.confirmAction': 'Quitar',
  'library.dismiss': 'Cerrar',
  'library.deleteTitle': '¿Quitar de Melofuse?',
  'library.purgeTitle': '¿Quitas la playlist de tu biblioteca de Spotify?',
  'library.bulkPurgeTitle': '¿Quitas las playlists de tu biblioteca de Spotify?',
  'library.actionFailedTitle': 'No se pudo completar',
  'library.actionPartialTitle': 'Completado en parte',
  'stats.title': 'Tus estadísticas',
  'stats.subtitle':
    'Mira de qué artistas y géneros partes más seguido. Las playlists cuentan desde que las creas, aunque no las guardes en Spotify.',
  'stats.loading': 'Cargando estadísticas…',
  'stats.loadError': 'No se pudieron cargar las estadísticas.',
  'stats.emptyTitle': 'Todavía no hay playlists en tus estadísticas',
  'stats.emptyBody':
    'Crea una playlist para empezar a ver aquí los artistas y géneros que más eliges.',
  'stats.emptyCta': 'Empezar a mezclar',
  'stats.topArtists': 'Artistas más usados',
  'stats.topGenres': 'Géneros más usados',
  'stats.topEmpty': 'Todavía no hay datos.',
  'stats.uniqueArtists': 'Artistas usados',
  'stats.uniqueGenres': 'Géneros usados',
  'stats.artistMixes': 'Playlists a partir de artistas o canciones',
  'stats.genreMixes': 'Playlists a partir de géneros',
  'stats.reset': 'Restablecer estadísticas',
  'stats.resetTitle': '¿Restablecer tus estadísticas?',
  'stats.resetBody':
    'Se borran tus rankings y recuentos. Se conservan tu Biblioteca y tus playlists de Spotify.',
  'stats.resetConfirm': 'Restablecer',
  'stats.resetWorking': 'Restableciendo…',
  'stats.resetError':
    'No se pudieron restablecer las estadísticas. Vuelve a intentarlo.',
  'library.selectAllVisible': 'Seleccionar todas',
  'library.deselectAll': 'Deseleccionar todas',
  'library.selectHint': 'Selecciona las recetas guardadas que quieres quitar.',
  'library.selectedCountOne': '1 seleccionada',
  'library.selectedCountMany': '{count} seleccionadas',
  'library.editSelection': 'Seleccionar',
  'library.doneSelecting': 'Cancelar',
  'library.working': 'Quitando…',
  'library.bulkPurgeSelected': 'Quitar {count} de tu biblioteca de Spotify',
  'library.bulkRemoveSelected': 'Quitar {count} de Melofuse',
  'library.bulkRemoveTitle': '¿Quitar de Melofuse?',
  'library.bulkPurgeSelectedConfirm':
    '¿Quitas {count} playlists de tu biblioteca de Spotify? Las canciones se conservan. Melofuse mantiene las recetas y portadas.',
  'library.bulkRemoveSelectedConfirm':
    '¿Quitar {count} recetas guardadas de Melofuse? También se borrarán sus portadas. Las playlists se conservan en Spotify.',
  'library.bulkPartialMelofuse':
    'Se quitaron {affected} de Melofuse. {failed} sin cambios.',
  'library.bulkPartialSpotify':
    'Se quitaron {affected} de tu biblioteca de Spotify. {failed} sin cambios.',
  'library.bulkPartialNone': 'No se quitó ninguna. {failed} sin cambios.',
  'library.actionNoneTitle': 'No se quitó ninguna',
  'library.selectionSpotifyMixed':
    '{eligible} de {selected} se pueden quitar de Spotify. Las demás no están en tu biblioteca de Spotify o no se encontraron allí.',
  'library.selectionSpotifyNone':
    'Ninguna de las playlists seleccionadas se puede quitar de Spotify.',
  'library.bulkError':
    'No se pudo completar la acción seleccionada. Vuelve a intentarlo.',
  'library.availabilityAbsent': 'Ya no está en tu biblioteca de Spotify',
  'library.availabilityNotFound': 'No se puede abrir en Spotify',
  'library.availabilityUnknown': 'Disponibilidad sin comprobar',
  'library.openSpotify': 'Abrir en Spotify',
  'library.copy': 'Copiar enlace',
  'library.copied': 'Copiado',
  'library.removeFromLibrary': 'Quitar de Melofuse',
  'library.purgeSpotify': 'Quitar de tu biblioteca de Spotify',
  'library.deleteConfirmActive':
    '¿Quitas «{name}» de Melofuse? Se borran su receta y su portada. La playlist sigue en Spotify.',
  'library.purgeSpotifyConfirm':
    '«{name}» sale de tu biblioteca de Spotify. Las canciones se conservan y Melofuse mantiene la receta y la portada.',
  'library.removeError':
    'No pudimos quitar esta receta guardada. Vuelve a intentarlo.',
  'library.purgeSpotifyError': 'No se pudo quitar la playlist de Spotify. Revisa tu conexión y vuelve a intentarlo.',
  'common.cancel': 'Cancelar',
  'common.loading': 'Cargando…',
  'create.coverHintArtists':
    'Una portada original, hecha a partir del título.',
  'create.coverHintGenres':
    'Una portada original, hecha a partir del título.',
  'discover.coverHintArtist':
    'Una portada original, hecha a partir del título.',
  'discover.coverHintTrack':
    'Una portada original, hecha a partir del título.',
  'discover.summarySeed': 'a partir de {seed}',
  'discover.summaryArtists': 'a partir de tus {count} artistas',
  'discover.summarySongs': 'a partir de tus {count} canciones',
  'create.artistsEmpty': 'Busca o pega hasta {max} artistas.',
  'create.genresEmpty': 'Busca o elige hasta {max} géneros.',
  'create.pasteHint': 'Un artista por línea.',
  'create.suggestions': 'Sugerencias',
  'create.suggestionsFor': 'Sugerencias basadas en {name}',
  'create.addSuggestion': 'Agregar {name}',
  'artist.viewOnLastfm': 'Ver a {name} en Last.fm',
  'create.recreateNote':
    'Si cambias estos ajustes, se crea una playlist nueva. La que acabas de crear se queda en Spotify.',
  'common.songsOne': '1 canción',
  'common.songsMany': '{count} canciones',
  'preview.showAll': 'Ver las {count} canciones',
  'curation.savedWithAnotherSelection': 'La playlist ya se guardó en Spotify con otra selección. Estas son las canciones que se guardaron.',
  'curation.edit': 'Editar canciones',
  'curation.done': 'Terminar edición',
  'curation.removeTrack': 'Quitar {track} de {artists}',
  'curation.lastTrack': 'Deja al menos una canción.',
  'curation.removedOne': '1 canción quitada',
  'curation.removedMany': '{count} canciones quitadas',
  'curation.undo': 'Deshacer',
  'curation.undoLabel': 'Deshacer: volver a agregar {track}',
  'curation.restoreAll': 'Restaurar todo',
  'curation.removedAnnouncement': 'Se quitó {track}. Quedan {songs}.',
  'curation.undoneAnnouncement': '{track} volvió a tu playlist.',
  'curation.restoredAnnouncement': 'Se restauró la selección original.',
  'errors.trackSelectionInvalid': 'La selección de canciones ya no está actualizada. Restaura todas las canciones y vuelve a intentarlo.',
  'ai.refine.review.removalsKeptOne': '1 canción que quitaste está en esta versión. Seguirá quitada.',
  'ai.refine.review.removalsKeptMany': '{count} canciones que quitaste están en esta versión. Seguirán quitadas.',
  'preview.showFewer': 'Ver menos',
  'library.kindMix': 'Mezcla',
  'library.kindDiscover': 'Descubrir',
  'library.kindArtistMix': 'Mezcla de artistas',
  'library.kindGenreMix': 'Mezcla de géneros',
  'library.kindDiscoverArtist': 'Descubrir desde un artista',
  'library.kindDiscoverTrack': 'Descubrir desde una canción',
  'library.viewRecipeNamed': 'Ver la receta de {name}',
  'library.hideRecipeNamed': 'Ocultar la receta de {name}',
  'library.reuseRecipe': 'Reutilizar receta',
  'library.reuseRecipeNamed': 'Reutilizar la receta de {name}',
  'library.recipeLoading': 'Cargando receta…',
  'library.recipeError': 'No se pudo cargar esta receta.',
  'library.recipeKind': 'Tipo',
  'library.recipePerArtist': 'Por artista',
  'library.recipePerGenre': 'Por género',
  'library.recipeExclusions': 'Exclusiones',
  'library.recipeDuration': 'Duración objetivo',
  'library.recipeResult': 'Resultado original',
  'library.recipeTrackSeed': '{title} — {artist}',
  'library.recipeMinutes': '{count} min',
  'library.recipeMaxArtists': 'Límite de artistas',
  'library.checkedOn': 'Comprobado el {date}',
  'landing.accessNote':
    'La conexión con Spotify está limitada a cuentas habilitadas.',
  'landing.accessMore': 'Requisitos de acceso a Spotify',
  'stats.useCountOne': '1 playlist',
  'stats.useCountMany': '{count} playlists',
  'stats.overview': 'Resumen',
  'stats.showMore': 'Ver más posiciones',
  'stats.showMoreArtists': 'Ver más posiciones: artistas',
  'stats.showMoreGenres': 'Ver más posiciones: géneros',
  'stats.retryMoreArtists': 'Reintentar: ver más artistas',
  'stats.retryMoreGenres': 'Reintentar: ver más géneros',
  'stats.moreArtistsError': 'No se pudieron cargar más artistas.',
  'stats.moreGenresError': 'No se pudieron cargar más géneros.',
  'stats.artistsShown': '{shown} de {total} artistas cargados',
  'stats.genresShown': '{shown} de {total} géneros cargados',
  'stats.tiedArtists': '{count} artistas',
  'stats.tiedGenres': '{count} géneros',
  'stats.tieShowMore': 'Ver {count} más',
  'stats.tieShowMoreAt': 'Ver {count} más en la posición {rank}',
  'stats.tieShowFewer': 'Ver menos',
  'stats.tieShowFewerAt': 'Ver menos en la posición {rank}',
  'nav.connectSpotify':
    'Conectar Spotify',
  'landing.ctaGuest': 'Continuar sin Spotify',
  'landing.ctaOpenApp': 'Ir a Melofuse',
  'spotifyRequired.library':
    'Conecta Spotify para usar tu biblioteca.',
  'spotifyRequired.stats':
    'Conecta Spotify para ver tus estadísticas.',
  'authError.restricted':
    'Esta cuenta de Spotify no está habilitada para conectarse con Melofuse. Spotify limita qué cuentas pueden conectarse a esta integración. Puedes seguir usando Melofuse sin conectar Spotify.',
  'authError.denied':
    'La conexión con Spotify quedó sin completar. Puedes volver a conectarte o seguir sin Spotify.',
  'authError.failed':
    'No pudimos conectar con Spotify. Inténtalo de nuevo en un momento. Mientras tanto, puedes seguir usando Melofuse sin Spotify.',
  'authError.expired':
    'Ese intento de conexión ya no es válido. Inicia uno nuevo desde Conectar Spotify.',
  'authError.dismiss':
    'Cerrar',
  'authError.moreInfo':
    'Más información',
  'spotifyAccess.title':
    'Acceso a Spotify',
  'spotifyAccess.intro':
    'Spotify limita qué cuentas se pueden conectar a Melofuse.',
  'spotifyAccess.whyTitle':
    'Por qué sucede',
  'spotifyAccess.whyBody':
    'Melofuse usa el Personal Tier de Spotify. En ese nivel, solo pueden conectarse las cuentas de Spotify habilitadas para Melofuse.',
  'spotifyAccess.retry':
    'Si tu cuenta no está habilitada, volver a intentarlo con esa misma cuenta no cambia el acceso.',
  'spotifyAccess.optionsTitle':
    'Qué puedes hacer',
  'spotifyAccess.withoutTitle':
    'Sin conectar Spotify',
  'spotifyAccess.withoutBody':
    'Puedes crear playlists en Melofuse. Cada una se conserva en esta pestaña del navegador hasta que la cierres o crees otra. Los datos de las canciones siguen viniendo de Spotify.',
  'spotifyAccess.withTitle':
    'Con Spotify conectado',
  'spotifyAccess.withBody':
    'Guardar playlists en tu cuenta de Spotify, usar la biblioteca y ver tus estadísticas requiere una cuenta habilitada para esta integración.',
  'spotifyAccess.privatePlaylists':
    'Las playlists nuevas que Melofuse guarda en Spotify se crean como privadas.',
  'spotifyAccess.otherAccount':
    'Si tienes otra cuenta de Spotify ya habilitada para Melofuse, inicia sesión con ella en Spotify y luego conéctala desde Melofuse. Conectar de nuevo mientras esta cuenta sigue con la sesión abierta en Spotify repite el mismo intento.',
  'spotifyAccess.continue':
    'Continuar en Melofuse',
  'spotifyRequired.dismiss':
    'Cerrar aviso',
  'common.opensNewTab':
    '(se abre en una pestaña nueva)',
  'create.leaveNoteGuest':
    'Mantén esta página abierta. Si sales ahora, se cancela la creación.',
  'leaveGuard.title': '¿Salir antes de que tu playlist esté lista?',
  'leaveGuard.body':
    'Si sales, se cancela la creación y el resultado no se guarda.',
  'leaveGuard.leave': 'Salir',
  'leaveGuard.stay': 'Quedarme en esta página',
  'create.recreateNoteGuest':
    'Si creas una playlist con estos ajustes, reemplazará la que ves aquí.',
  'guestResult.temporary':
    'La playlist queda en esta pestaña hasta que la cierres, la reemplaces o conectes Spotify.',
  'attribution.lastfm':
    'Con datos de AudioScrobbler y Last.fm',
  'attribution.lastfmTerms':
    'Términos de la API de Last.fm',
  'attribution.spotify':
    'Contenido de Spotify',
  'guestResult.trackList':
    'Canciones de esta playlist',
  'guestResult.openTrackInSpotify':
    'Abrir {track} de {artists} en Spotify',
  'guestResult.openArtworkInSpotify':
    'Abrir en Spotify el origen de la portada',
  'footer.privacy':
    'Privacidad',
  'footer.terms':
    'Términos',
  'legal.contents': 'En esta página',
  'footer.nonAffiliation':
    'Melofuse es un proyecto independiente. No está afiliado, patrocinado ni respaldado por Spotify.',
  'terms.connectTitle':
    'Antes de conectar Spotify',
  'terms.connectIntro':
    'Para crear tu cuenta de Melofuse, acepta los Términos de uso (versión {version}).',
  'terms.gateTitle':
    'Acepta los Términos de uso para continuar',
  'terms.gateIntro':
    'Para seguir usando Melofuse, acepta los Términos de uso vigentes (versión {version}).',
  'terms.checkbox':
    'Leí y acepto los Términos de uso, y leí la Política de privacidad.',
  'terms.readTerms':
    'Leer los Términos de uso',
  'terms.readPrivacy':
    'Leer la Política de privacidad',
  'terms.accept':
    'Aceptar y continuar',
  'terms.acceptConnect':
    'Aceptar y conectar Spotify',
  'terms.notNow':
    'Ahora no',
  'terms.working':
    'Guardando…',
  'authError.termsRequired':
    'Para crear una cuenta de Melofuse primero tienes que aceptar los Términos de uso. Vuelve a conectar Spotify y acéptalos cuando te lo pida.',
  'terms.signInExisting':
    '¿Ya tienes una cuenta y solo quieres gestionarla o eliminarla? Inicia sesión sin aceptar.',
  'terms.declineNote':
    'Si no aceptas, no se crea ni se modifica nada. Si ya tienes una cuenta, puedes cerrar sesión o eliminar tu cuenta de Melofuse desde el menú de la cuenta.',
  'terms.saveError':
    'No pudimos guardar tu aceptación. Inténtalo de nuevo.',
  'terms.errorRequired':
    'Acepta los Términos de uso vigentes para continuar.',
  'terms.errorVersion':
    'Los Términos de uso se actualizaron. Recarga la página y revísalos de nuevo.',
  'spotify.openArtist':
    'Abrir {name} en Spotify',
  'track.explicit':
    'Contenido explícito',
  'transfer.title':
    'Transferir con Soundiiz',
  'transfer.explainer':
    'Al preparar la transferencia, compartimos la playlist y los datos de sus canciones con Soundiiz. Eliges el destino en Soundiiz. La playlist se crea cuando terminas ahí.',
  'transfer.prepare':
    'Preparar transferencia',
  'transfer.preparing':
    'Preparando transferencia…',
  'transfer.readyOne':
    'Transferencia preparada para 1 canción. Disponible hasta el {expires}.',
  'transfer.readyMany':
    'Transferencia preparada para {count} canciones. Disponible hasta el {expires}.',
  'transfer.continue':
    'Continuar en Soundiiz',
  'transfer.failed':
    'No se pudo preparar la transferencia. Intenta de nuevo.',
  'transfer.regenerate':
    'Volver a crear',
  'transfer.errorInvalid':
    'Esta playlist ya no se puede transferir. Créala de nuevo para transferirla.',
  'transfer.errorExpired':
    'Venció la opción de transferencia. Vuelve a crear la playlist para obtener otra.',
  'transfer.errorRejected':
    'Soundiiz no pudo aceptar esta playlist. Prueba crear otra.',
  'transfer.errorUnavailable':
    'Soundiiz no responde en este momento. Intenta de nuevo en {wait}.',
  'transfer.errorUnavailableLater':
    'Soundiiz no responde en este momento. Intenta de nuevo más tarde.',
  'errors.catalogUnavailable':
    'El catálogo de música no está disponible temporalmente. Intenta de nuevo en unos minutos.',
  'errors.generationDeadlineExceeded':
    'Crear esta playlist tardó demasiado y se detuvo. Intenta de nuevo en un momento.',
  'errors.spotifyReauthRequired':
    'Tu conexión con Spotify ya no es válida. Vuelve a conectar Spotify para continuar.',
  'errors.spotifyUnavailable':
    'No pudimos comunicarnos correctamente con Spotify. Vuelve a intentarlo.',
  'errors.spotifyUnavailableWait':
    'Spotify no está respondiendo en este momento y pidió esperar {wait} antes de volver a intentarlo.',
  'errors.spotifyPermissionDenied':
    'Spotify no permitió esta acción para tu cuenta.',
  'errors.spotifyRequestRejected':
    'Spotify no pudo procesar esta solicitud. Intenta de nuevo más tarde.',
  'errors.spotifyOutcomeUnknown':
    'Spotify no confirmó si se hizo el cambio. Revisa Spotify antes de volver a intentarlo.',
  'runStatus.incomplete.mix':
    'Tu mezcla quedó sin terminar',
  'runStatus.incomplete.discover':
    'Tu playlist de Descubrir quedó sin terminar',
  'errors.invalidGenerationResponse':
    'Algo no llegó bien. Vuelve a intentarlo.',
  'create.generateGuest': 'Crear playlist',
  'create.generatingGuest': 'Creando…',
  'create.generateNewGuest': 'Volver a crear',
  'create.workingGuest': 'Creando tu playlist',
  'create.workingHintGuest': 'Empezando…',
  'discover.workingHintGuest': 'Siguiendo el hilo hasta canciones relacionadas…',
  'create.readyGuest': 'Tu playlist está lista',
  'create.failedTitleGuest': 'No pudimos crear tu playlist',
  'nav.ai': 'Crear con IA',
  'nav.aiShort': 'IA',
  'ai.title': '¿Qué quieres escuchar?',
  'ai.subtitle':
    'Empieza con artistas, una canción, géneros o un estado de ánimo. Puedes indicar una duración aproximada o qué canciones quieres excluir. Podrás revisar lo que entendimos antes de crear la playlist.',
  'ai.requestTitle': 'Tu pedido',
  'ai.promptLabel': 'Pedido de playlist',
  'ai.promptPlaceholder':
    'Una hora de música tranquila',
  'ai.promptHint': 'Ctrl+Enter o ⌘+Enter para revisar.',
  'ai.promptRequired': 'Primero cuéntanos qué quieres escuchar.',
  'ai.suggestionsLabel': 'Prueba un ejemplo',
  'ai.suggestion.artists':
    '24 canciones de Gal Costa y Jorge Ben Jor, con hits y temas menos conocidos',
  'ai.suggestion.genres': '1 hora de reguetón, sin versiones en vivo',
  'ai.suggestion.discoverArtist': 'Música parecida a Fleetwood Mac de los 70 y los 80',
  'ai.suggestion.discoverTrack': '15 canciones parecidas a Lebanese Blonde de Thievery Corporation',
  'ai.submit': 'Revisar pedido',
  'ai.submitting': 'Leyendo tu pedido…',
  'ai.interpreting': 'Leyendo tu pedido…',
  'ai.error.unavailable':
    'Crear con IA no está disponible en este momento. Mezclar y Descubrir siguen disponibles.',
  'ai.error.timeout': 'Leer tu pedido tardó demasiado. Vuelve a intentarlo.',
  'ai.error.rateLimited':
    'Crear con IA está ocupado en este momento. Vuelve a intentarlo en un rato.',
  'ai.error.invalidOutput':
    'Esta vez no pudimos entender tu pedido. Vuelve a intentarlo o dilo de otra forma.',
  'ai.error.requestRejected':
    'No podemos usar este pedido tal como está. Prueba a decirlo de otra forma.',
  'ai.error.sessionExpired':
    'Tu sesión de Crear con IA venció. Envía tu pedido de nuevo para empezar otra.',
  'ai.error.optionUnavailable':
    'Esa opción ya no está disponible. Cargamos la última versión de tu pedido.',
  'ai.error.paused.title': 'Crear con IA está temporalmente pausado',
  'ai.error.paused.wait':
    'Alcanzaste el límite temporal de Crear con IA. Puedes volver a intentarlo en {wait}.',
  'ai.error.paused.later':
    'Alcanzaste el límite temporal de Crear con IA. Vuelve a intentarlo en unos minutos.',
  'ai.error.paused.retryIn': 'Volver a intentar en {wait}',
  'ai.error.generic': 'No se pudo leer tu pedido. Vuelve a intentarlo.',
  'ai.clarify.title': 'Una cosa para confirmar',
  'ai.clarify.startingPoint':
    '¿Con qué música empezamos? Agrega un artista, una canción, un género o un estado de ánimo.',
  'ai.clarify.recognized': 'Lo que entendimos',
  'ai.clarify.notAPlaylist':
    'Eso no parece un pedido de playlist. Describe la música que quieres.',
  'ai.clarify.mixedSeeds':
    'Elige un solo tipo de punto de partida: artistas, canciones o géneros.',
  'ai.clarify.tooManyArtists':
    'Puedes usar hasta {limit} artistas y tu pedido nombra {count}. Edítalo para quedarte con los que quieras.',
  'ai.clarify.tooManyGenres':
    'Una mezcla puede usar hasta {limit} géneros y tu pedido nombra {count}. Edítalo para quedarte con los que quieras.',
  'ai.clarify.singleArtist':
    'Para descubrir música con este pedido, elige un artista. Si quieres incluirlos a todos, mézclalos.',
  'ai.clarify.singleArtistOnly': 'Elige un artista para este pedido.',
  'ai.clarify.singleTrack': 'Elige una canción para este pedido.',
  'ai.clarify.tooManySongs': 'Puedes usar hasta {limit} canciones y tu pedido nombra {count}. Edítalo para quedarte con las que quieras.',
  'ai.clarify.seedInclusion': 'El modo Descubrir deja afuera el artista o la canción de partida. Para incluir canciones de ese artista, prueba una mezcla de artistas o edita tu pedido.',
  'ai.clarify.artistLimitMinimum':
    'Indica un máximo de al menos {limit} artistas.',
  'ai.clarify.trackCount':
    'Las playlists pueden tener hasta {limit} canciones.',
  'ai.clarify.ordering':
    'No podemos ordenar las canciones así de forma confiable. Elige otro orden:',
  'ai.clarify.unknownGenres':
    'No reconocemos estos géneros: {names}. Prueba con otro nombre.',
  'ai.clarify.ambiguousGenres':
    'Estos géneros son demasiado amplios para una sola mezcla: {names}. Nombra un género o estilo más específico.',
  'ai.clarify.conflictingRegions':
    'Tu pedido incluye más de una región: {names}. Edítalo para elegir una sola.',
  'ai.clarify.unknownRegion':
    'No podemos limitar los resultados a {names}. Edita tu pedido con otra región o sin región.',
  'ai.clarify.regionNotSupported':
    'Una región ({names}) solo se aplica a los artistas que encontramos para ti, no a los que elegiste. Pide música parecida a ese artista o quita la región.',
  'ai.clarify.femaleVocalsNotSupported':
    'Las voces femeninas solo se aplican a los artistas que encontramos para ti, no a los que elegiste. Pide música parecida a ese artista o quita el filtro de voces.',
  'ai.clarify.invalidReleaseRange':
    'El período ({names}) termina antes de empezar. Vuelve a indicar los años.',
  'ai.option.discoverSimilarFiltered': 'Descubrir artistas parecidos con ese filtro',
  'ai.clarify.invalidDuration':
    'Esa duración no sirve. Pide una duración de al menos un minuto.',
  'ai.clarify.optionsLabel': 'Elige una opción',
  'ai.option.useArtists': 'Usar solo los artistas',
  'ai.option.useGenres': 'Usar solo los géneros',
  'ai.option.useSong': 'Usar solo la canción',
  'ai.option.discoverSimilar': 'Descubrir artistas parecidos en esa región',
  'ai.option.mixArtists': 'Mezclar estos artistas',
  'ai.option.maxArtists': 'Usar hasta {count} artistas',
  'ai.option.keepSeed': 'Empezar desde {name}',
  'ai.option.trackCount': 'Usar {count} canciones',
  'ai.category.duration': 'Duración',
  'ai.category.era': 'Época',
  'ai.category.energy': 'Energía',
  'ai.category.mood': 'Estado de ánimo',
  'ai.category.activity': 'Actividad',
  'ai.category.tempo': 'Tempo',
  'ai.category.progression': 'Progresión',
  'ai.category.artist_attribute': 'Datos de artistas',
  'ai.category.genre_exclusion': 'Exclusión de género',
  'ai.category.seed_inclusion': 'Incluir tus elecciones',
  'ai.category.other': 'Otro',
  'ai.summary.title': 'Esto es lo que entendimos',
  'ai.summary.contextSubtitle': 'El pedido de esta playlist.',
  'ai.summary.contextSubtitlePublished': 'El pedido detrás de esta playlist.',
  'ai.summary.basedOn': 'Basado en',
  'ai.summary.similarTo': 'Similar a',
  'ai.summary.referenceArtistsNotIncluded': 'No se incluyen canciones de los artistas de referencia.',
  'ai.summary.referenceSongsNotIncluded': 'No se incluyen las canciones de referencia.',
  'ai.summary.artistLimitNotUsed': 'No se usa aquí',
  'ai.summary.artistLimitAdjusted': '{limit} (pediste {requested})',
  'ai.summary.genres': 'Géneros',
  'ai.summary.region': 'Región',
  'ai.summary.vocals': 'Voces',
  'ai.summary.femaleVocals': 'Femeninas',
  'ai.summary.era': 'Época',
  'ai.summary.versions': 'Versiones',
  'ai.summary.songs': 'Canciones',
  'ai.summary.duration': 'Duración',
  'ai.summary.durationValue': 'Unos {minutes} min',
  'ai.summary.mood': 'Estado de ánimo',
  'ai.mood.happy': 'Alegre',
  'ai.mood.calm': 'Tranquilo',
  'ai.mood.energetic': 'Enérgico',
  'ai.mood.sad': 'Triste',
  'ai.mood.romantic': 'Romántico',
  'ai.mood.angry': 'Furioso',
  'ai.mood.dark': 'Oscuro',
  'ai.mood.nostalgic': 'Nostálgico',
  'ai.mood.dreamy': 'Onírico',
  'ai.summary.avoiding': 'Evitando',
  'ai.summary.trackBy': '{title} de {artist}',
  'ai.summary.unmet': 'No se usarán',
  'ai.editRequest': 'Editar pedido',
  'ai.startOver': 'Empezar de nuevo',
  'ai.createPlaylist': 'Crear playlist',
  'ai.cancelEdit': 'Cancelar edición',
  'ai.restoring': 'Cargando tu pedido…',
  'ai.error.restoreFailed': 'No se pudo cargar tu pedido anterior. Vuelve a intentarlo o envíalo de nuevo.',
  'ai.generating.title': 'Creando tu playlist…',
  'ai.generating.hint': 'Empezando…',
  'ai.generating.stalled': 'Esto está tardando más de lo habitual.',
  'ai.generating.checkAgain': 'Volver a comprobar',
  'ai.result.eyebrow': 'Tu playlist',
  'ai.result.titleLabel': 'Título de la playlist',
  'ai.result.editTitle': 'Editar título',
  'ai.result.doneEditingTitle': 'Listo',
  'ai.result.previewNote': 'Esta playlist todavía no se ha guardado en Spotify.',
  'ai.result.durationRequested': 'pediste unos {minutes} min',
  'ai.unmet.title': 'Algunas preferencias no se pudieron aplicar del todo',
  'ai.unmet.trackCount': 'Pediste {requested} canciones. Esta playlist tiene {actual}.',
  'ai.unmet.trackCountPublished': 'Pediste {requested} canciones; esta playlist tiene {actual}.',
  'ai.unmet.duration': 'Pediste unos {requested} min. Esta playlist dura {actual}.',
  'ai.unmet.durationPublished': 'Pediste unos {requested} min; esta playlist dura {actual}.',
  'ai.moodNotApplied.title': 'No aplicado',
  'ai.moodNotApplied.seed':
    'Esta playlist parte de los artistas o la canción que nombraste. Usamos el estado de ánimo para elegir géneros solo si no indicas un punto de partida.',
  'ai.moodNotApplied.seedPublished': 'Esta playlist parte de los artistas o la canción que nombraste. Usamos el estado de ánimo para elegir géneros solo si no indicas un punto de partida.',
  'ai.moodNotApplied.explicitGenre':
    'Indicaste un género. Por ahora, solo usamos el estado de ánimo para elegir géneros cuando no indicas ninguno.',
  'ai.generationError.title': 'No pudimos crear tu playlist',
  'ai.generationError.seedNotFound': 'No encontramos {names} en Spotify.',
  'ai.generationError.seedNotFoundGeneric': 'No encontramos en Spotify uno de los artistas o canciones que nombraste.',
  'ai.generationError.seedNotFoundHint': 'Revisa cómo lo escribiste en tu pedido y vuelve a enviarlo.',
  'ai.generationError.spotifyUnavailable': 'Spotify no está respondiendo en este momento. Vuelve a intentarlo en unos minutos.',
  'ai.generationError.discoveryUnavailable': 'Los datos de música relacionada no están disponibles en este momento. Vuelve a intentarlo en unos minutos.',
  'ai.generationError.interrupted': 'La creación de la playlist se interrumpió. Vuelve a intentarlo.',
  'ai.generationError.failed': 'No pudimos terminar tu playlist. Vuelve a intentarlo.',
  'ai.destination.spotifyTitle': 'Guardar en Spotify',
  'ai.destination.spotifyHint':
    'Se guarda como playlist privada en tu cuenta de Spotify.',
  'ai.destination.spotifyHintLibrary':
    'Se guarda una playlist privada en Spotify y su receta en tu Biblioteca.',
  'ai.destination.save': 'Guardar en Spotify',
  'ai.destination.saving': 'Guardando en Spotify…',
  'ai.destination.saved': 'Guardada en Spotify',
  'ai.destination.savedHintLibrary':
    'La receta quedó en tu Biblioteca.',
  'ai.destination.incompleteTitle': 'Estado del guardado',
  'ai.destination.failed':
    'No pudimos guardar la playlist en Spotify. Vuelve a intentarlo.',
  'ai.destination.outcomeUnknown':
    'No pudimos confirmar si la playlist se guardó. Revisa tu cuenta de Spotify: puede que ya esté ahí.',
  'ai.destination.reconnect':
    'Spotify necesita que vuelvas a conectarte antes de guardar esta playlist. La selección se queda aquí.',
  'ai.refine.open':
    'Afinar',
  'ai.refine.openHint':
    'Revisa los cambios de la playlist antes de aplicarlos.',
  'ai.refine.title':
    'Afina tu playlist',
  'ai.refine.label':
    '¿Qué te gustaría cambiar?',
  'ai.refine.placeholder':
    'Sin versiones en vivo',
  'ai.refine.required':
    'Primero describe qué te gustaría cambiar.',
  'ai.refine.examplesLabel':
    'Prueba un ejemplo',
  'ai.refine.example.lessMainstream':
    'Dale más lugar a los temas menos conocidos',
  'ai.refine.example.removeArtist':
    'Ordena las canciones por nombre de artista',
  'ai.refine.example.keepFirst':
    'Deja la primera canción en su lugar',
  'ai.refine.example.trackCount':
    'Que quede en unas 20 canciones',
  'ai.refine.submit':
    'Ver cómo quedaría',
  'ai.refine.refining':
    'Afinando…',
  'ai.refine.cancel':
    'Cancelar',
  'ai.refine.keepHint':
    'Fija canciones para que queden en el mismo lugar.',
  'ai.refine.keepSelectedOne': '1 canción seleccionada para fijar',
  'ai.refine.keepSelectedMany': '{count} canciones seleccionadas para fijar',
  'ai.refine.keptAlreadyOne': '1 canción ya fijada',
  'ai.refine.keptAlreadyMany': '{count} canciones ya fijadas',
  'ai.refine.keepLabel':
    'Fijar',
  'ai.refine.keepTrack':
    'Fijar «{track}» en este lugar',
  'ai.refine.badge.added':
    'Agregada',
  'ai.refine.badge.removed':
    'Quitada',
  'ai.refine.badge.moved':
    'Movida',
  'ai.refine.kept':
    'Fijada',
  'ai.refine.keptTrack':
    '«{track}» está fijada por un cambio anterior',
  'ai.refine.applied':
    'Tu playlist se actualizó.',
  'ai.refine.dismissed':
    'Tu playlist no cambió.',
  'ai.refine.pendingDestination':
    'Aplica o descarta los cambios propuestos para continuar.',
  'ai.refine.review.title':
    'Cambios propuestos',
  'ai.refine.review.settingsOnlySubtitle':
    'Las canciones quedan igual. Aplica estos ajustes para usarlos en próximos cambios.',
  'ai.refine.review.unappliedMoodSubtitle':
    'No cambiaría ninguna canción, porque este estado de ánimo no se usa para elegir canciones. Aplica para conservarlo en tu pedido.',
  'ai.refine.review.apply':
    'Aplicar cambios',
  'ai.refine.review.applying':
    'Aplicando cambios…',
  'ai.refine.review.cancel':
    'Descartar cambios',
  'ai.refine.review.dismissing':
    'Descartando…',
  'ai.refine.review.proposedPlaylist':
    'Playlist propuesta',
  'ai.refine.review.proposedTrackList':
    'Canciones de la playlist propuesta',
  'ai.refine.review.notApplied':
    'No aplicado',
  'ai.refine.diff.settings':
    'Ajustes',
  'ai.refine.diff.noSongChanges':
    'Tus canciones actuales quedan igual.',
  'ai.refine.diff.tracks':
    'Canciones',
  'ai.refine.diff.to':
    'cambia a',
  'ai.refine.diff.added':
    'Agregadas',
  'ai.refine.diff.removed':
    'Quitadas',
  'ai.refine.diff.moved':
    'Movidas',
  'ai.refine.diff.retained':
    'Sin cambios',
  'ai.refine.diff.replacements':
    'Reemplazos',
  'ai.refine.diff.kept':
    'Fijadas',
  'ai.refine.diff.songCount':
    'Canciones',
  'ai.refine.diff.length':
    'Duración',
  'ai.refine.diff.movedFrom':
    'Movida de la posición {from} a la {to}',
  'ai.refine.diff.addedItems':
    'Se agrega: {items}',
  'ai.refine.diff.removedItems':
    'Se quita: {items}',
  'ai.refine.diff.notSet':
    'Sin definir',
  'ai.refine.diff.noMood':
    'Sin estado de ánimo',
  'ai.refine.diff.defaultOrder':
    'Orden predeterminado',
  'ai.refine.diff.details':
    'Ver cambios de canciones',
  'ai.refine.field.kind':
    'Tipo',
  'ai.refine.field.artists':
    'Artistas',
  'ai.refine.field.genres':
    'Géneros',
  'ai.refine.field.seedTracks':
    'Canciones de partida',
  'ai.refine.field.excludeArtists':
    'Artistas evitados',
  'ai.refine.field.excludeTracks':
    'Canciones evitadas',
  'ai.refine.kind.artist_mix':
    'Mezcla de artistas',
  'ai.refine.kind.genre_mix':
    'Mezcla de géneros',
  'ai.refine.kind.discover_artist':
    'Descubrir desde un artista',
  'ai.refine.kind.discover_track':
    'Descubrir desde una canción',
  'ai.refine.failed.title':
    'No se pudieron preparar estos cambios',
  'ai.refine.failed.hint':
    'Tu playlist no cambió.',
  'ai.refine.dismiss':
    'Descartar',
  'ai.refine.clarify.title':
    'Probemos de otra forma',
  'ai.refine.tryAgain':
    'Decirlo de otra forma',
  'ai.refine.continue':
    'Conservar esta playlist',
  'ai.refine.unchanged.title':
    'No hace falta cambiar nada',
  'ai.refine.unchanged.body':
    'Tu playlist ya cumple con lo que pediste y se mantiene igual.',
  'ai.refine.clarify.conflicting':
    'Algunos de estos cambios se contradicen. Prueba a describirlos de otra forma.',
  'ai.refine.clarify.conflictingNamed':
    'Estos cambios se contradicen entre sí o con las canciones que mantienes: {names}.',
  'ai.refine.clarify.conflictingLimit':
    'Las canciones que quieres conservar no caben en una playlist de {limit} canciones.',
  'ai.refine.clarify.outOfRange':
    'Esta playlist tiene {limit} canciones. Elige una posición dentro de ese rango.',
  'ai.refine.clarify.ambiguous':
    'Necesitamos un poco más de detalle. Indica un número exacto de canciones o minutos, o qué agregar, quitar o mantener.',
  'ai.refine.clarify.unsupported':
    'Todavía no podemos hacer ese tipo de cambio. Prueba con otro.',
  'ai.refine.clarify.genreExclusion':
    'No podemos excluir por género, pero sí dejar afuera artistas o canciones por nombre. Dinos cuáles quieres sacar o qué géneros quieres incluir.',
  'ai.refine.clarify.unsupportedNamed':
    'Todavía no podemos hacer estos cambios: {items}. Prueba con otros.',
  'ai.refine.clarify.notARefinement':
    'Eso no parece un cambio para esta playlist. Dinos qué quieres agregar, quitar o conservar.',
  'ai.refine.clarify.mixedSeeds':
    'Podemos partir de artistas, canciones o géneros, pero de uno a la vez. Prueba un cambio que use solo uno.',
  'ai.refine.clarify.ordering':
    'No podemos ordenar las canciones así. Pide Artista A–Z, Título A–Z o Al azar.',
  'ai.refine.clarify.artistNotKept':
    'La playlist no tiene canciones de {names} que puedas conservar.',
  'ai.refine.clarify.singleArtist':
    'Elige un artista como punto de partida o pide una mezcla de artistas.',
  'ai.refine.clarify.singleTrack':
    'Elige una canción como punto de partida para este cambio.',
  'ai.refine.clarify.tooManyArtists':
    'Puedes usar hasta {limit} artistas y este cambio usaría {count}. Prueba con menos artistas.',
  'ai.refine.clarify.tooManySongs': 'Puedes usar hasta {limit} canciones y este cambio usaría {count}. Prueba con menos canciones.',
  'ai.refine.clarify.seedInclusion': 'Descubrir deja afuera los artistas y canciones de los que parte, así que no puede agregar sus temas. Pide una mezcla de esos artistas.',
  'ai.refine.clarify.artistLimitMinimum':
    'Pide un máximo de al menos {limit} artistas.',
  'ai.refine.clarify.artistLimitNotSupported':
    'El límite de artistas solo se aplica al descubrir música parecida a artistas, así que no cambiaría nada.',
  'ai.refine.clarify.tooManyGenres':
    'Una mezcla puede usar hasta {limit} géneros y este cambio usaría {count}. Prueba con menos géneros.',
  'ai.refine.error.inProgress':
    'Ya estamos afinando esta playlist. Espera un momento y vuelve a intentarlo.',
  'ai.refine.error.limit':
    'Esta playlist alcanzó su límite de ajustes. Guárdala así o empieza de nuevo.',
  'ai.refine.error.superseded':
    'Esta playlist cambió mientras leíamos tu pedido. Vuelve a intentarlo.',
  'ai.refine.error.unavailable':
    'Esta playlist ya se guardó o tiene una transferencia preparada. Para seguir afinando, empieza con otra playlist.',
  'ai.refine.error.pending':
    'Hay un cambio esperando tu revisión. Aplícalo o descártalo primero.',
  'ai.refine.error.stale':
    'Esa propuesta quedó desactualizada. Cargamos la última versión de tu playlist.',
  'ai.refine.error.generic':
    'No pudimos afinar esta playlist. Vuelve a intentarlo.',
  'ai.refine.error.settle':
    'No pudimos actualizar tu playlist. Vuelve a intentarlo.',
  'runStatus.label':
    'Creación de playlist',
  'runStatus.active.mix':
    'Creando tu mezcla',
  'runStatus.active.discover':
    'Creando tu playlist de Descubrir',
  'runStatus.succeeded.mix':
    'Tu mezcla está lista',
  'runStatus.succeeded.discover':
    'Tu playlist de Descubrir está lista',
  'runStatus.failed.mix':
    'No se pudo crear tu mezcla',
  'runStatus.failed.discover':
    'No pudimos crear tu playlist de Descubrir',
  'runStatus.busy.mix':
    'Espera a que termine tu mezcla antes de empezar otra.',
  'runStatus.busy.discover':
    'Espera a que tu playlist de Descubrir esté lista antes de comenzar otra.',
  'runStatus.viewProgress':
    'Ver progreso',
  'runStatus.viewPlaylist':
    'Ver playlist',
  'runStatus.viewDetails':
    'Ver detalles',
  'runStatus.dismiss':
    'Cerrar',
  'home.title': '¿Por dónde quieres empezar?',
  'home.subtitle':
    'Puedes crear sin conectar Spotify. El resultado es temporal.',
  'home.actionsLabel': 'Formas de crear',
  'home.mixDescription': 'Mezcla canciones de los artistas o géneros que elijas.',
  'home.discoverDescription': 'Parte de artistas o canciones que te gustan y encuentra música relacionada.',
  'home.aiDescription': 'Cuéntanos qué quieres escuchar.',
  'home.connectTitle': '¿Quieres guardar tus playlists directo en Spotify?',
  'home.connectBody':
    'Conecta Spotify para guardar playlists privadas, conservar sus recetas en tu Biblioteca y ver tus estadísticas.',
  'spotifyPreview.generate':
    'Crear playlist',
  'spotifyPreview.generating':
    'Creando…',
  'spotifyPreview.generateNew':
    'Volver a crear',
  'spotifyPreview.working':
    'Creando tu playlist',
  'spotifyPreview.leaveNote':
    'Puedes seguir recorriendo Melofuse. Deja abierta esta pestaña. La playlist se guarda en Spotify solo cuando eliges Guardar en Spotify.',
  'spotifyPreview.resume.title':
    'Retoma tu playlist',
  'spotifyPreview.resume.action':
    'Recuperar',
  'spotifyPreview.resume.failed':
    'No pudimos abrirla. Vuelve a intentarlo.',
  'spotifyPreview.eyebrow':
    'Lista para revisar',
  'previewExpiry.minutes': 'Expira en {minutes} min',
  'previewExpiry.underOneMinute': 'Expira en menos de 1 min',
  'previewExpiry.expired': 'Esta playlist venció. Vuelve a crearla para continuar.',
  'previewExpiry.aiSpotifyHint': 'Puedes seguir escuchando, pero ya no se puede guardar ni afinar.',
  'previewExpiry.aiGuestHint': 'Ya no se puede afinar ni transferir.',
  'previewExpiry.aiGuestNoTransferHint': 'Ya no se puede afinar.',
  'spotifyPreview.readyAnnouncement':
    'La playlist está lista para revisar. Todavía no se guardó.',
  'spotifyPreview.interrupted.title': 'Generación interrumpida',
  'spotifyPreview.interrupted.rateLimit': 'Encontramos {count} de {requested} canciones antes de que Spotify limitara nuestras solicitudes.',
  'spotifyPreview.interrupted.cooldown': 'Encontramos {count} de {requested} canciones. Pausamos las solicitudes a Spotify al alcanzar el límite.',
  'spotifyPreview.interrupted.spotifyWait': 'Spotify nos pidió esperar {wait} antes de volver a intentarlo.',
  'spotifyPreview.interrupted.estimatedWait': 'Estimamos {wait}, pero podría tardar más.',
  'spotifyPreview.interrupted.saveTitle': '¿Guardar {count} canciones en Spotify?',
  'spotifyPreview.interrupted.saveTitleOne': '¿Guardar 1 canción en Spotify?',
  'spotifyPreview.interrupted.saveBody': 'Spotify limitó las solicitudes antes de que encontráramos todas las canciones. Se guardan solo las {count} que seleccionaste.',
  'spotifyPreview.interrupted.saveBodyOne': 'Spotify limitó las solicitudes antes de que encontráramos todas las canciones. Se guarda solo la que seleccionaste.',
  'spotifyPreview.interrupted.saveConfirm': 'Guardar {count} canciones',
  'spotifyPreview.interrupted.saveConfirmOne': 'Guardar 1 canción',
  'spotifyPreview.interrupted.keepReviewing': 'Seguir revisando',
  'spotifyPreview.interrupted.confirmationRequired': 'Confirma qué canciones quieres guardar de esta playlist incompleta.',
  'spotifyPreview.titleRequired':
    'Añade un título para guardar esta playlist.',
  'spotifyPreview.recreateNote':
    'Si creas una playlist con estos ajustes, la actual se conserva hasta que la nueva esté lista.',
  'spotifyPreview.confirming':
    'Confirmando si la playlist se guardó en Spotify…',
  'spotifyPreview.confirmingShort':
    'Confirmando…',
  'spotifyPreview.confirmingPaused':
    'El guardado todavía no está confirmado. Consulta el estado antes de volver a intentarlo.',
  'spotifyPreview.checkStatus':
    'Comprobar estado',
  'spotifyPreview.expiredTitle':
    'Esta playlist venció',
  'spotifyPreview.expired':
    'Esta playlist sin guardar venció. Las conservamos unos 30 minutos. Puedes volver a crearla con los mismos ajustes, aunque las canciones pueden cambiar.',
  'spotifyPreview.unavailableTitle':
    'Esta playlist ya no está disponible',
  'spotifyPreview.unavailableMaybeSaved':
    'No pudimos confirmar el guardado. Revisa tu biblioteca de Spotify antes de crear otra playlist.',
  'spotifyPreview.lost':
    'Esta playlist ya no está disponible. Puedes volver a crearla con los mismos ajustes, aunque las canciones pueden cambiar.',
  'spotifyPreview.generateAgain':
    'Volver a crear',
  'spotifyPreview.regenerationFailed':
    'No pudimos crear una nueva playlist. La actual sigue disponible.',
  'discoverFrom.trigger': 'Más acciones para {song} de {artists}',
  'discoverFrom.song': 'Descubrir a partir de esta canción',
  'discoverFrom.artist': 'Descubrir a partir de {artist}',
  'discoverFrom.seedReady': '{seed} es tu punto de partida. Tu playlist se mantiene igual hasta que crees una nueva.',
  'discoverFrom.seedChanged': 'El punto de partida ahora es {seed}. Tu playlist se mantiene igual hasta que crees una nueva.',
  'discoverFrom.backToMix': 'Volver a tu mezcla',
  'discoverFrom.backToAi': 'Volver a tu playlist creada con IA',
  'guestResult.replaceTitle': '¿Reemplazar tu playlist actual?',
  'guestResult.replaceBody.mix': 'Tu mezcla solo está disponible en esta pestaña. Si creas otra playlist, reemplazará la actual.',
  'guestResult.replaceBody.discover': 'Tu playlist de Descubrir solo está disponible en esta pestaña. Si creas otra, reemplazará la actual.',
  'spotifyPreview.replaceTitle':
    '¿Reemplazar tu playlist sin guardar?',
  'spotifyPreview.replaceBody.mix':
    'Tu mezcla todavía no se ha guardado en Spotify. Si creas otra playlist, se descartará la actual.',
  'spotifyPreview.replaceBody.discover':
    'Tu playlist de Descubrir todavía no se ha guardado en Spotify. Si creas otra, se descartará la actual.',
  'spotifyPreview.replaceConfirm':
    'Reemplazar playlist',
  'spotifyPreview.replaceCancel':
    'Conservar playlist',
  'spotifySave.reason.outcomeUnknown':
    'Spotify no confirmó si la playlist se creó, así que puede existir en tu cuenta. Revisa Spotify. Melofuse no intentará guardarla de nuevo desde aquí.',
  'spotifySave.reason.tracksIncomplete':
    'La playlist está en Spotify. Ábrela ahí para revisar si faltan canciones.',
  'spotifySave.reason.libraryNotSaved':
    'Guardamos todas las canciones en Spotify. No pudimos guardar la receta en tu Biblioteca.',
  'spotifySave.reason.interrupted':
    'El guardado se interrumpió antes de que Melofuse pudiera confirmarlo. La playlist puede existir en tu cuenta de Spotify, así que revisa allí antes de crear otra.',
  'runStatus.preview.mix':
    'Tu mezcla está lista · aún sin guardar',
  'runStatus.preview.discover':
    'Tu playlist de Descubrir está lista · aún sin guardar',
  'runStatus.saving.mix':
    'Guardando tu mezcla en Spotify',
  'runStatus.saving.discover':
    'Guardando tu playlist de Descubrir en Spotify',
  'runStatus.confirming.mix':
    'Confirmando que tu mezcla se guardó',
  'runStatus.confirming.discover':
    'Confirmando que tu playlist de Descubrir se guardó',
  'runStatus.saved.mix':
    'Tu mezcla está guardada en Spotify',
  'runStatus.saved.discover':
    'Tu playlist de Descubrir está guardada en Spotify',
  'runStatus.expired.mix':
    'Tu mezcla sin guardar venció',
  'runStatus.expired.discover':
    'Tu playlist de Descubrir sin guardar venció',
  'runStatus.viewPreview':
    'Revisar playlist',
  'restricted.title':
    'Crear playlists requiere acceso autorizado a Spotify',
  'restricted.guestBody':
    'Si tu cuenta de Spotify está habilitada para Melofuse, conéctala para crear playlists. Si ya tienes cuenta de Melofuse, puedes conectarte para administrarla o eliminarla.',
  'restricted.accountBody':
    'La cuenta de Spotify que conectaste no está autorizada para crear playlists en Melofuse. Puedes cerrar sesión o eliminar tu cuenta de Melofuse desde el menú de la cuenta.',
  'restricted.landingNote':
    'Actualmente, crear playlists requiere una cuenta de Spotify autorizada para Melofuse.',
  'restricted.accessIntro':
    'Actualmente, crear playlists en Melofuse requiere una cuenta de Spotify autorizada para esta integración.',
  'restricted.accessWithoutBody':
    'Puedes conocer Melofuse, pero no puedes crear playlists sin una cuenta de Spotify autorizada.',
  'restricted.accessWithBody':
    'Crear playlists, guardarlas en tu cuenta de Spotify, usar tu biblioteca y ver tus estadísticas requiere una cuenta habilitada para esta integración.',
  'restricted.authRestricted':
    'Esta cuenta de Spotify no está habilitada para conectarse con Melofuse. Spotify limita qué cuentas pueden conectarse a esta integración.',
  'restricted.authDenied':
    'La conexión con Spotify quedó sin completar. Vuelve a intentarlo.',
  'restricted.authFailed':
    'No pudimos conectar con Spotify. Inténtalo de nuevo en un momento.',
  'nav.createSection': 'Crear',
  'nav.mix': 'Mezclar',
  'nav.libraryPlaylists': 'Recetas guardadas',
  'nav.libraryMenu': 'Secciones de la biblioteca',
  'account.connectedWithSpotify': 'Conectado con Spotify',
  'landing.waysTitle': 'Formas de empezar',
  'landing.exampleNote': 'Playlists de ejemplo. Melofuse no está afiliado a los artistas que se muestran.',
  'landing.threeWaysTitle': 'Tres formas de empezar',
  'landing.mix.title':
    'Una Fuselist con tu sello',
  'landing.mix.body':
    'Combina tus artistas o géneros favoritos, de los hits a las joyas escondidas.',
  'landing.discover.title':
    'De tus favoritos a nuevos descubrimientos',
  'landing.discover.body':
    'Empieza con artistas o canciones que te gustan y explora nuevos sonidos.',
  'landing.discover.picks':
    'Canciones de partida',
  'landing.ai.title':
    'De una idea a una Fuselist',
  'landing.ai.body':
    'Describe tu playlist ideal con tus propias palabras. Nosotros buscamos las canciones.',
  'landing.ai.prompt':
    '[30 canciones] de [Nina Simone y Bill Withers], [temas menos conocidos], [sin versiones en vivo]',
  'landing.goTo':
    'Ir a {name}',
  'home.recentTitle': 'Guardadas recientemente',
  'home.recentViewAll': 'Ver biblioteca',
  'home.resumeAi': 'Tu pedido de Crear con IA',
  'home.resumeAiAction': 'Continuar',
  'reuse.loaded': 'Estos ajustes vienen de una receta guardada.',
  'reuse.startFresh': 'Empezar sin esta receta',
  'reuse.loading': 'Cargando la receta guardada…',
  'reuse.unavailable': 'Esta receta no está disponible.',
  'reuse.error': 'No se pudo cargar la receta.',
  'reuse.retry': 'Reintentar',
  'reuse.genreUnavailable': 'Ya no está disponible',
  'reuse.exclusions': 'Exclusiones',
  'reuse.removeExclusion': 'Quitar {name}',
  'reuse.durationActive':
    'Apuntamos a unos {minutes} minutos, eligiendo entre la cantidad de canciones que indicaste.',
  'reuse.useSongCount': 'Usar la cantidad de canciones',
  'reuse.durationCleared':
    'Se quitó la duración objetivo. Ahora el límite es la cantidad de canciones.',
  'reuse.durationResult': 'Ajustamos las canciones a unos {minutes} minutos.',
  'reuse.omittedSeeds': 'No pudimos usar {names}.',
  'recovery.update.title': 'Hay una nueva versión de Melofuse',
  'recovery.update.body':
    'Melofuse se actualizó mientras tenías esta página abierta. Recárgala para seguir.',
  'recovery.update.reloading': 'Actualizando Melofuse…',
  'recovery.updateBusy.body':
    'Melofuse se actualizó mientras creabas una playlist. Vuelve para ver el progreso o recarga cuando esté lista.',
  'recovery.offline.title': 'Sin conexión',
  'recovery.offline.body':
    'No pudimos cargar esta página. Revisa tu conexión y vuelve a cargarla.',
  'recovery.unexpected.title': 'No pudimos mostrar esta página',
  'recovery.unexpected.body':
    'Algo falló de nuestro lado. Vuelve a intentarlo o regresa a Crear.',
  'recovery.fatal.body':
    'Recarga esta página para seguir.',
  'recovery.apiUnavailable.title': 'No podemos conectar ahora',
  'recovery.apiUnavailable.body':
    'No pudimos comprobar tu sesión. Vuelve a intentarlo en un momento.',
  'recovery.reload': 'Recargar página',
  'recovery.goBack': 'Volver atrás',
  'recovery.backToCreate': 'Volver a Crear',
  'recovery.unsaved.title': 'No pudimos abrir esa página',
  'recovery.unsaved.updateBody':
    'Melofuse se actualizó. Termina tus cambios aquí y luego recarga. Si sales ahora, los perderás.',
  'recovery.unsaved.offlineBody':
    'Parece que no tienes conexión y esa página no cargó. Tus cambios siguen aquí. Quédate para terminarlos o sal y se perderán.',
  'recovery.unsaved.leave': 'Salir de todos modos',
}

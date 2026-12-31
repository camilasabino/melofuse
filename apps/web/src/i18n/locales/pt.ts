import type { MessageKey } from './en'

export const pt: Record<MessageKey, string> = {
  'brand.tagline': 'Una as músicas que você ama em novas playlists.',
  'brand.description':
    'Misture artistas ou gêneros ou descubra músicas a partir dos seus artistas e faixas favoritas.',
  'brand.descriptionWithAi':
    'Misture artistas ou gêneros, descubra músicas parecidas ou conte o que você quer ouvir.',
  'nav.logOut': 'Sair',
  'nav.deleteAccount': 'Excluir conta do Melofuse…',
  'account.delete.title': 'Excluir sua conta do Melofuse?',
  'account.delete.body':
    'Isso exclui seu perfil no Melofuse, a conexão com o Spotify, receitas e capas salvas e suas estatísticas. Para voltar a usar o Melofuse, conecte o Spotify novamente.',
  'account.delete.spotifyNote':
    'Sua conta e suas playlists do Spotify continuam como estão. Para remover o Melofuse dos apps autorizados do Spotify, acesse spotify.com/account/apps.',
  'account.delete.confirm': 'Excluir conta',
  'account.delete.working': 'Excluindo conta…',
  'account.delete.error':
    'Não conseguimos terminar de excluir sua conta. Tente novamente.',
  'reconnect.expired':
    'Sua conexão com o Spotify não é mais válida. Reconecte para continuar usando o Melofuse.',
  'account.delete.sessionExpired':
    'Sua sessão expirou, então não conseguimos confirmar que sua conta foi excluída. Entre novamente para terminar de excluí-la.',
  'account.delete.signIn': 'Entrar com o Spotify',
  'nav.account': 'Menu da conta',
  'nav.discover': 'Descobrir',
  'nav.library': 'Biblioteca',
  'nav.stats': 'Estatísticas',
  'nav.main': 'Menu principal',
  'nav.appHome': 'Início do Melofuse',
  'nav.skipToContent': 'Pular para o conteúdo',
  'playlist.name.mix': 'Melofuse · Mistura · {seeds}',
  'playlist.name.mixEmpty': 'Melofuse · Mistura',
  'playlist.name.discover': 'Melofuse · Descobrir · {seed}',
  'playlist.name.discoverFallback': 'Descobrir',
  'playlist.description.empty': 'Criada com o Melofuse.',
  'playlist.description.one': 'Criada com o Melofuse a partir de {name}.',
  'playlist.description.two':
    'Criada com o Melofuse a partir de {first} e {second}.',
  'playlist.description.many':
    'Criada com o Melofuse a partir de {first} e mais {count}.',
  'playlist.discoverDescription.artist':
    'Inspirada em {seed}. Criada com o Melofuse.',
  'playlist.discoverDescription.track':
    'Inspirada em “{seed}”, de {artist}. Criada com o Melofuse.',
  'playlist.discoverDescription.tracks':
    'Em torno de {seeds}. Criada com o Melofuse.',
  'playlist.discoverDescription.quotedTitle': '“{title}”',
  'lang.label': 'Idioma',
  'lang.en': 'EN',
  'lang.es': 'ES',
  'lang.pt': 'PT',
  'lang.enName': 'English',
  'lang.esName': 'Español',
  'lang.ptName': 'Português',
  'preferences.title': 'Preferências',
  'preferences.subtitle':
    'Esta preferência fica salva neste navegador.',
  'preferences.persistToLibrary': 'Salvar receita na Biblioteca',
  'preferences.persistToLibraryHint':
    'Sua Biblioteca guarda a receita e a capa, se houver. Ela não guarda as músicas. Desative esta opção para salvar só no Spotify.',
  'discover.title': 'Comece com a música que você gosta de ouvir',
  'discover.subtitle':
    'Comece com artistas ou músicas e descubra sons parecidos.',
  'discover.modeArtist': 'Artista',
  'discover.modeTrack': 'Música',
  'discover.stepSeed': 'Ponto de partida',
  'discover.stepDetails': 'Quantas músicas',
  'discover.artists': 'Artistas',
  'discover.selectedArtists': 'Artistas selecionados: {names}',
  'discover.seedsHint':
    'Encontre músicas de artistas parecidos. Os que você escolheu ficam de fora da playlist.',
  'discover.seedLimitReached':
    'Até {max} artistas. Remova um para adicionar outro.',
  'discover.songs': 'Músicas',
  'discover.selectedSongs': 'Músicas selecionadas: {names}',
  'discover.songSeedsHint':
    'Encontre músicas parecidas. As faixas que você escolheu ficam de fora da playlist.',
  'discover.songLimitReached':
    'Até {max} músicas. Remova uma para adicionar outra.',
  'discover.addArtist': 'Escolha um artista primeiro.',
  'discover.addTrack': 'Escolha uma música primeiro.',
  'discover.needArtist': 'Escolha um artista para continuar.',
  'discover.needTrack': 'Escolha uma música para continuar.',
  'discover.removeTrack': 'Remover {name}',
  'discover.workingHint': 'Seguindo o fio até músicas relacionadas…',
  'discover.failed': 'Não conseguimos criar sua playlist. Tente de novo.',
  'discover.noTracksFound':
    'Não encontramos músicas a partir da sua seleção. Tente outro ponto de partida ou remova algum filtro.',
  'discover.resolveFailed':
    'Não encontramos essa música no Spotify. Tente outra.',
  'create.title': 'O que entra na sua mistura?',
  'create.subtitle':
    'Escolha os artistas ou gêneros. A gente busca as músicas.',
  'create.modeArtists': 'Artistas',
  'create.modeGenres': 'Gêneros',
  'create.stepSource': 'Artistas ou gêneros',
  'create.generateCover': 'Adicionar uma capa',
  'create.coverFailed': 'Não foi possível adicionar a capa.',
  'create.artists': 'Artistas',
  'create.refineResults': 'Filtros',
  'create.advanced': 'Avançado',
  'create.noFilters': 'Sem filtros',
  'create.orderSummary': 'Ordem: {order}',
  'recipe.title': 'Sua receita',
  'recipe.stackArtists': 'Artistas desta receita: {names}',
  'recipe.stackGenres': 'Gêneros desta receita: {names}',
  'recipe.filters': 'Filtros',
  'recipe.budgetValue': '≈ {count}',
  'recipe.budgetCap': 'de {cap} músicas',
  'create.region': 'Região',
  'create.regionAny': 'Qualquer região',
  'create.regionHint': 'Vale para os artistas encontrados em todos os gêneros escolhidos.',
  'discover.maxArtists.label': 'Limite de artistas',
  'discover.maxArtists.hint':
    'Menos artistas, mais espaço para cada um.',
  'discover.maxArtists.capped':
    'Máximo {count} pela quantidade de músicas.',
  'discover.maxArtists.value': 'Até {count} artistas',
  'discover.maxArtists.valueOne': 'Até 1 artista',
  'discover.maxArtists.clamped':
    'Reduzimos o limite para {count} artistas para ajustá-lo à quantidade de músicas.',
  'create.vocals': 'Vocais',
  'create.vocalsAny': 'Qualquer',
  'create.femaleVocals': 'Vocais femininos',
  'create.vocalsHint': 'Opcional · Filtra os artistas dos resultados pelos vocais.',
  'create.decade': 'Década',
  'create.decadeAny': 'Qualquer',
  'create.decadeHint': 'Usa o ano de lançamento da versão encontrada.',
  'create.eraAny': 'Qualquer época',
  'create.releaseRangeFrom': 'A partir de {year}',
  'create.releaseRangeTo': 'Até {year}',
  'create.excludeLive': 'Excluir versões ao vivo',
  'create.excludeLiveHint': 'Evita gravações identificadas como ao vivo ou unplugged.',
  'create.noLiveVersions': 'Sem versões ao vivo',
  'region.latin': 'América Latina',
  'region.american': 'Estados Unidos',
  'region.british': 'Reino Unido',
  'region.argentina': 'Argentina',
  'region.brazilian': 'Brasil',
  'region.uruguay': 'Uruguai',
  'region.colombia': 'Colômbia',
  'region.mexico': 'México',
  'region.chile': 'Chile',
  'region.peru': 'Peru',
  'region.venezuela': 'Venezuela',
  'region.spanish': 'Espanha',
  'create.paste': 'Colar uma lista de artistas',
  'create.pastePlaceholder': 'Etta James\nGal Costa\nCesária Évora',
  'create.resolve': 'Adicionar artistas',
  'create.resolveEmpty': 'Cole pelo menos um nome de artista.',
  'create.resolveTooMany': 'Você pode selecionar no máximo {max} artistas.',
  'create.resolveUnresolved':
    'Não encontramos: {names}. Confira os nomes e tente de novo.',
  'create.resolveError': 'Alguns artistas não foram encontrados. Confira os nomes e tente de novo.',
  'create.tracksPerArtist': 'Músicas por artista',
  'create.tracksPerGenre': 'Músicas por gênero',
  'create.tracksMaxPerArtist': 'Até {max} músicas por artista',
  'create.tracksMaxPerGenre': 'Até {max} músicas por gênero',
  'create.tracksAdjusted': 'Ajustado para {count}',
  'create.reach': 'Popularidade',
  'create.mix.popular': 'Mais conhecidas',
  'create.mix.balanced': 'Equilibrada',
  'create.mix.rarities': 'Menos conhecidas',
  'create.mix.popular.hint': 'Mais músicas conhecidas.',
  'create.mix.balanced.hint':
    'Hits e músicas menos conhecidas.',
  'create.mix.rarities.hint':
    'Mais faixas fora dos hits.',
  'create.order': 'Ordem das músicas',
  'create.order.artist': 'Artista A–Z',
  'create.order.artist.hint': 'Ordena por nome do artista e depois pela música.',
  'create.order.title': 'Título A–Z',
  'create.order.title.hint': 'Ordena pelo nome da música.',
  'create.order.random': 'Aleatório',
  'create.order.random.hint': 'Embaralha toda a lista.',
  'create.perArtistOne': '1 música por artista',
  'create.perArtist': '{songs} músicas por artista',
  'create.perGenreOne': '1 música por gênero',
  'create.perGenre': '{songs} músicas por gênero',
  'create.addArtist': 'Adicione pelo menos um artista.',
  'create.addGenre': 'Adicione pelo menos um gênero.',
  'create.needArtist': 'Adicione pelo menos um artista para continuar.',
  'create.needGenre': 'Adicione pelo menos um gênero para continuar.',
  'create.maxArtists': 'Máximo de {max} artistas.',
  'create.maxGenres': 'Máximo de {max} gêneros.',
  'create.clearAll': 'Limpar tudo',
  'create.removeArtist': 'Remover {name}',
  'create.failed': 'Não conseguimos criar sua playlist. Tente de novo.',
  'create.failedTitle': 'Não conseguimos criar sua playlist',
  'create.ready': 'Sua playlist está pronta',
  'create.createAnother': 'Criar outra',
  'create.adjustAndRecreate': 'Testar outros ajustes',
  'create.settings': 'Ajustes usados',
  'create.showSettings': 'Mostrar ajustes',
  'create.hideSettings': 'Ocultar ajustes',
  'create.summaryMore': '+{count} mais',
  'create.workingHint': 'Começando…',
  'create.workingHintSlow':
    'Isso pode demorar um pouco…',
  'create.workingHintLong':
    'Ainda trabalhando — misturas maiores costumam demorar mais…',
  'create.workingHintVeryLong':
    'Está demorando mais do que o normal…',
  'create.progressResolving': 'Reunindo suas escolhas',
  'create.progressMatching': 'Buscando músicas',
  'create.progressCount': '{current} de {total} músicas',
  'create.partialTracks': 'Encontramos {count} de {requested} músicas.',
  'create.partialTracksHint':
    'Tente outros artistas ou gêneros, ou escolha uma opção de Popularidade mais ampla.',
  'discover.partialTracksHint':
    'Tente outro ponto de partida ou peça menos músicas.',
  'create.noTracksFound':
    'Desta vez não encontramos músicas. Tente outros artistas ou gêneros, ou remova algum filtro.',
  'create.openSpotify': 'Abrir no Spotify',
  'create.copyLink': 'Copiar link',
  'create.copied': 'Copiado',
  'preview.publishedPlayer': 'Ouça sua playlist',
  'preview.modeLabel': 'Ouvir',
  'preview.modeHere': 'Ouvir aqui',
  'preview.modeDevice': 'Reproduzir em um dispositivo',
  'preview.playOnDevice': 'Reproduzir tudo',
  'preview.connectHint':
    'Requer Spotify Premium e um dispositivo compatível com o Spotify Connect.',
  'preview.playSending': 'Enviando ao Spotify…',
  'preview.playSentTo':
    'Enviado para {device}. Controle a reprodução pelo Spotify.',
  'preview.sentFrom': 'Enviado a partir daqui',
  'preview.playError': 'Não foi possível iniciar a reprodução. Tente de novo.',
  'preview.premiumRequired':
    'A reprodução em um dispositivo requer Spotify Premium.',
  'preview.sessionExpired':
    'Sua sessão do Spotify expirou. Entre novamente e tente outra vez.',
  'preview.invalidPlayback':
    'Não foi possível reproduzir esta seleção no Spotify.',
  'preview.deviceLabel': 'Dispositivo',
  'preview.deviceLoading': 'Procurando dispositivos do Spotify…',
  'preview.deviceLoadError':
    'Não foi possível carregar os dispositivos do Spotify. Atualize e tente de novo.',
  'preview.deviceEmpty':
    'Nenhum dispositivo compatível do Spotify foi encontrado. Abra o Spotify no celular, computador ou caixa de som e atualize.',
  'preview.deviceSelectPlaceholder': 'Escolha um dispositivo',
  'preview.deviceSelectNeeded': 'Escolha um dispositivo antes de reproduzir.',
  'preview.deviceActive': 'Ativo',
  'preview.deviceRefresh': 'Atualizar dispositivos',
  'preview.deviceRefreshing': 'Atualizando dispositivos…',
  'preview.deviceRefreshed': 'Lista de dispositivos atualizada.',
  'preview.deviceMissing':
    'Abra o Spotify em um dispositivo, atualize a lista e tente de novo.',
  'preview.deviceRestricted': 'Não aceita controle de outros apps',
  'preview.deviceAllRestricted':
    'Nenhum desses dispositivos aceita controle de outros apps. Abra o Spotify em outro dispositivo e atualize.',
  'preview.deviceUnavailable': 'Nenhum dispositivo disponível',
  'preview.playRestricted':
    'O Spotify não permitiu a reprodução nesse dispositivo. Escolha outro ou confira no Spotify.',
  'preview.retryPlay': 'Tentar de novo',
  'preview.embedLoading': 'Carregando o player do Spotify…',
  'preview.embedPlayHint':
    'Toque na música de novo ou em Play no player.',
  'preview.previousTrack': 'Música anterior',
  'preview.nextTrack': 'Próxima música',
  'preview.trackPosition': '{number} de {total}',
  'preview.sides': 'Lado',
  'preview.sideA': 'Lado A',
  'preview.sideB': 'Lado B',
  'preview.rowPlay': 'Tocar',
  'preview.rowPause': 'Pausar',
  'preview.announcePlaying': 'Tocando: {track}',
  'preview.announcePaused': 'Em pausa: {track}',
  'preview.embedBuffering': 'Carregando a música…',
  'preview.embedFailed': 'O player do Spotify não carregou.',
  'preview.embedFailedHint': 'Tente de novo ou abra {track} no Spotify.',
  'preview.embedSlow': 'Está demorando mais que o normal.',
  'preview.embedReloadHint': 'Recarregue a página ou abra {track} no Spotify.',
  'preview.embedPlayer': 'Player do Spotify',
  'preview.openInSpotify': 'Abrir no Spotify',
  'search.placeholder': 'Buscar artistas…',
  'search.trackPlaceholder': 'Buscar músicas…',
  'search.clear': 'Limpar busca',
  'search.artistResults': 'Resultados de artistas',
  'search.trackResults': 'Resultados de músicas',
  'search.resultsOne': '1 resultado disponível.',
  'search.resultsMany': '{count} resultados disponíveis.',
  'search.error': 'Não foi possível buscar artistas. Tente de novo.',
  'search.trackError': 'Não foi possível buscar músicas. Tente de novo.',
  'search.empty': 'Nenhum artista encontrado.',
  'search.trackEmpty': 'Nenhuma música encontrada. Tente buscar pelo título e pelo artista.',
  'search.added': 'Adicionado',
  'search.homonymPosition': 'resultado {position} de {total} com este nome',
  'errors.rateLimited':
    'Há solicitações demais. Tente de novo em {wait}.',
  'errors.rateLimitedLater':
    'Há solicitações demais. Tente de novo mais tarde.',
  'errors.concurrencyLimited':
    'Ainda estamos criando outra playlist. Aguarde terminar e tente de novo.',
  'errors.capacityExceeded':
    'O Melofuse está ocupado no momento. Tente de novo em {wait}.',
  'errors.capacityExceededLater':
    'O Melofuse está ocupado no momento. Tente de novo mais tarde.',
  'errors.serviceUnavailable':
    'O Melofuse está temporariamente indisponível. Tente de novo em {wait}.',
  'errors.serviceUnavailableLater':
    'O Melofuse está temporariamente indisponível. Tente de novo mais tarde.',
  'errors.wait.oneSecond': 'cerca de 1 segundo',
  'errors.wait.seconds': 'cerca de {n} segundos',
  'errors.wait.oneMinute': 'cerca de 1 minuto',
  'errors.wait.minutes': 'cerca de {n} minutos',
  'errors.wait.oneHour': 'cerca de 1 hora',
  'errors.wait.hours': 'cerca de {n} horas',
  'errors.spotifyLimit.spotifyWait':
    'O Spotify limitou as solicitações do Melofuse. Tente de novo em {wait}.',
  'errors.spotifyLimit.estimate':
    'O Spotify limitou as solicitações do Melofuse. A estimativa é de {wait}, mas pode demorar mais.',
  'errors.spotifyLimit.unknown':
    'O Spotify está limitando temporariamente as solicitações do Melofuse. Tente de novo mais tarde.',
  'errors.spotifyLimit.why':
    'Por que estou vendo isso?',
  'errors.spotifyLimit.hide':
    'Ocultar detalhes',
  'errors.spotifyLimit.explanation':
    'O Melofuse atingiu temporariamente o limite de solicitações do Spotify. Isso não afeta sua conta. Você pode tentar de novo mais tarde sem reconectar.',
  'errors.lastfmMissing':
    'As recomendações de músicas relacionadas não estão disponíveis. Tente mais tarde.',
  'errors.discoveryUnavailable':
    'As recomendações musicais não estão disponíveis no momento.',
  'errors.discoveryRateLimited':
    'As recomendações musicais estão limitadas no momento. Tente de novo em alguns minutos.',
  'errors.lastfmSimilar':
    'Não foi possível carregar música relacionada agora. Tente de novo.',
  'errors.regionLookupUnavailable':
    'Não conseguimos verificar a região dos resultados agora. Tente mais tarde ou remova a região.',
  'errors.artistFilterLookupUnavailable':
    'Não conseguimos verificar a região ou os vocais dos resultados agora. Tente mais tarde ou remova esses filtros.',
  'errors.genreLookupUnavailable':
    'Não encontramos artistas suficientes para este gênero. Tente outro gênero ou tente mais tarde.',
  'errors.artistResolve':
    'Não encontramos um dos artistas selecionados no Spotify. Tente buscá-lo.',
  'errors.artistResolveNamed':
    'Não encontramos “{name}” no Spotify. Tente buscar esse artista.',
  'errors.trackResolveNamed':
    'Não encontramos a música “{name}” no Spotify. Tente outra.',
  'mood.label': 'Escolher por clima',
  'mood.replaceTitle': 'Substituir seus gêneros?',
  'mood.replaceBody': 'Seus gêneros atuais serão substituídos pelos de “{mood}”: {genres}.',
  'mood.replaceConfirm': 'Substituir',
  'mood.replaceCancel': 'Manter os meus',
  'genre.searchPlaceholder': 'Buscar gêneros…',
  'genre.loadError': 'Não foi possível carregar os gêneros. Tente de novo.',
  'genre.empty': 'Nenhum gênero correspondente encontrado.',
  'genre.remove': 'Remover {name}',
  'genre.mains': 'Gêneros populares',
  'genre.results': 'Resultados',
  'genre.exploreSeedHint': 'Com base em:',
  'genre.suggestMore': 'Mostrar mais',
  'genre.exploreEmpty': 'Sem sugestões para este gênero. Tente outro da sua seleção.',
  'genre.exploreExhausted': 'Por enquanto é só isso.',
  'artist.exploreSeedHint': 'Com base em:',
  'artist.exploreError': 'Não foi possível carregar sugestões agora.',
  'artist.exploreEmpty': 'Sem sugestões para este artista. Tente outro da sua seleção.',
  'artist.exploreExhausted': 'Por enquanto é só isso.',
  'artist.exploreResolveError':
    'Não foi possível adicionar esse artista. Tente buscá-lo.',
  'artist.suggestMore': 'Mostrar mais',
  'library.title': 'Sua biblioteca',
  'library.subtitle':
    'Sua Biblioteca guarda a receita e a capa, se você escolheu uma. Ela não guarda a lista de músicas. Ao reutilizar uma receita, as músicas podem mudar.',
  'library.loading': 'Carregando biblioteca…',
  'library.loadError': 'Não foi possível carregar sua biblioteca.',
  'common.retry': 'Tentar de novo',
  'library.emptyTitle': 'Nenhuma receita salva por aqui',
  'library.emptyBody':
    'Ao salvar uma playlist no Spotify com “Salvar receita na Biblioteca” ativado, a receita aparece aqui. Dá para mudar isso em Preferências.',
  'library.emptyCta': 'Começar a misturar',
  'library.refresh': 'Verificar disponibilidade no Spotify',
  'library.refreshError':
    'Não foi possível verificar a disponibilidade. Tente de novo em breve.',
  'library.refreshHint':
    'Verifica se essas playlists ainda estão na sua biblioteca do Spotify.',
  'library.refreshChecked': 'Verificado. {details}.',
  'library.refreshAvailable': '{count} ainda estão na sua biblioteca do Spotify',
  'library.refreshAbsent': '{count} não estão na sua biblioteca do Spotify',
  'library.refreshNotFound': '{count} não podem ser abertas no Spotify',
  'library.refreshStoppedLead': 'A verificação parou antes do fim.',
  'library.refreshStoppedNone':
    'A verificação parou antes de confirmar mudanças. Os status anteriores foram mantidos.',
  'library.refreshConfirmed': '{count} confirmadas na sua biblioteca do Spotify.',
  'library.refreshKeptRest': 'O restante manteve o estado anterior.',
  'library.refreshKeptAll': 'Suas playlists mantiveram o estado anterior.',
  'library.refreshPartialLead': 'Algumas playlists não puderam ser confirmadas.',
  'library.refreshKeptOne': '1 manteve o estado anterior.',
  'library.refreshKeptMany': '{count} mantiveram o estado anterior.',
  'library.refreshNone':
    'Não há playlists do Spotify para verificar. Suas receitas salvas continuam no Melofuse.',
  'library.searchPlaceholder': 'Buscar receitas…',
  'library.clearSearch': 'Limpar busca',
  'library.searchEmptyTitle': 'Nenhuma receita com esse título',
  'library.searchEmptyBody': 'Tente outro nome ou limpe a busca.',
  'library.pagination': 'Páginas da biblioteca',
  'library.previousPage': 'Anterior',
  'library.nextPage': 'Próxima',
  'library.pageNumber': 'Página {page}',
  'library.range': 'Mostrando {from}–{to} de {total} receitas',
  'library.rangeLast': 'Mostrando {from} de {total} receitas',
  'library.rangeOnly': 'Mostrando 1 receita',
  'library.confirmAction': 'Remover',
  'library.dismiss': 'Fechar',
  'library.deleteTitle': 'Remover do Melofuse?',
  'library.purgeTitle': 'Remover da sua biblioteca do Spotify?',
  'library.bulkPurgeTitle': 'Remover da sua biblioteca do Spotify?',
  'library.actionFailedTitle': 'Não foi possível concluir',
  'library.actionPartialTitle': 'Concluído em parte',
  'stats.title': 'Suas estatísticas',
  'stats.subtitle':
    'Veja os artistas e gêneros que você mais usa para começar. As playlists contam desde a criação, mesmo sem salvar no Spotify.',
  'stats.loading': 'Carregando estatísticas…',
  'stats.loadError': 'Não foi possível carregar as estatísticas.',
  'stats.emptyTitle': 'Ainda não há playlists nas suas estatísticas',
  'stats.emptyBody':
    'Crie uma playlist para começar a ver aqui os artistas e gêneros que você mais usa.',
  'stats.emptyCta': 'Começar a misturar',
  'stats.topArtists': 'Artistas mais usados',
  'stats.topGenres': 'Gêneros mais usados',
  'stats.topEmpty': 'Nada por aqui ainda.',
  'stats.uniqueArtists': 'Artistas usados',
  'stats.uniqueGenres': 'Gêneros usados',
  'stats.artistMixes': 'Playlists a partir de artistas ou músicas',
  'stats.genreMixes': 'Playlists a partir de gêneros',
  'stats.reset': 'Redefinir estatísticas',
  'stats.resetTitle': 'Redefinir suas estatísticas?',
  'stats.resetBody':
    'Os rankings e as contagens serão apagados. Sua Biblioteca e suas playlists do Spotify continuam como estão.',
  'stats.resetConfirm': 'Redefinir',
  'stats.resetWorking': 'Redefinindo…',
  'stats.resetError': 'Não foi possível redefinir as estatísticas. Tente de novo.',
  'library.selectAllVisible': 'Selecionar todas',
  'library.deselectAll': 'Desmarcar todas',
  'library.selectHint': 'Selecione as receitas salvas que você quer remover.',
  'library.selectedCountOne': '1 selecionada',
  'library.selectedCountMany': '{count} selecionadas',
  'library.editSelection': 'Selecionar',
  'library.doneSelecting': 'Cancelar',
  'library.working': 'Removendo…',
  'library.bulkPurgeSelected': 'Remover {count} da biblioteca do Spotify',
  'library.bulkRemoveSelected': 'Remover {count} do Melofuse',
  'library.bulkRemoveTitle': 'Remover do Melofuse?',
  'library.bulkPurgeSelectedConfirm':
    'Remover {count} playlists da sua biblioteca do Spotify? As músicas ficam como estão. O Melofuse mantém as receitas e as capas.',
  'library.bulkRemoveSelectedConfirm':
    'Remover {count} receitas salvas do Melofuse? As capas também serão excluídas. As playlists continuam no Spotify.',
  'library.bulkPartialMelofuse':
    '{affected} removidas do Melofuse. {failed} sem alteração.',
  'library.bulkPartialSpotify':
    '{affected} removidas da sua biblioteca do Spotify. {failed} sem alteração.',
  'library.bulkPartialNone': 'Nada foi removido. {failed} sem alteração.',
  'library.actionNoneTitle': 'Nada foi removido',
  'library.selectionSpotifyMixed':
    '{eligible} de {selected} podem ser removidas do Spotify. As outras não estão na sua biblioteca do Spotify ou não foram encontradas lá.',
  'library.selectionSpotifyNone':
    'Nenhuma das playlists selecionadas pode ser removida do Spotify.',
  'library.bulkError':
    'Não foi possível concluir a ação selecionada. Tente de novo.',
  'library.availabilityAbsent': 'Não está mais na sua biblioteca do Spotify',
  'library.availabilityNotFound': 'Não dá para abrir no Spotify',
  'library.availabilityUnknown': 'Disponibilidade não verificada',
  'library.openSpotify': 'Abrir no Spotify',
  'library.copy': 'Copiar link',
  'library.copied': 'Copiado',
  'library.removeFromLibrary': 'Remover do Melofuse',
  'library.purgeSpotify': 'Remover da biblioteca do Spotify',
  'library.deleteConfirmActive':
    'Remover “{name}” do Melofuse? A receita e a capa serão apagadas. A playlist continua no Spotify.',
  'library.purgeSpotifyConfirm':
    '“{name}” sai da sua biblioteca do Spotify. As músicas ficam como estão, e o Melofuse mantém a receita e a capa.',
  'library.removeError':
    'Não conseguimos remover esta receita salva. Tente de novo.',
  'library.purgeSpotifyError': 'Não foi possível remover a playlist do Spotify. Verifique sua conexão e tente de novo.',
  'common.cancel': 'Cancelar',
  'common.loading': 'Carregando…',
  'create.coverHintArtists':
    'Uma capa original, feita a partir do título.',
  'create.coverHintGenres':
    'Uma capa original, feita a partir do título.',
  'discover.coverHintArtist':
    'Uma capa original, feita a partir do título.',
  'discover.coverHintTrack':
    'Uma capa original, feita a partir do título.',
  'discover.summarySeed': 'a partir de {seed}',
  'discover.summaryArtists': 'a partir dos seus {count} artistas',
  'discover.summarySongs': 'a partir das suas {count} músicas',
  'create.artistsEmpty': 'Busque ou cole até {max} artistas.',
  'create.genresEmpty': 'Busque ou escolha até {max} gêneros.',
  'create.pasteHint': 'Um artista por linha.',
  'create.suggestions': 'Sugestões',
  'create.suggestionsFor': 'Sugestões com base em {name}',
  'create.addSuggestion': 'Adicionar {name}',
  'artist.viewOnLastfm': 'Ver {name} no Last.fm',
  'create.recreateNote':
    'Alterar estes ajustes cria uma nova playlist. A que você acabou de criar continua no Spotify.',
  'common.songsOne': '1 música',
  'common.songsMany': '{count} músicas',
  'preview.showAll': 'Ver todas as {count} músicas',
  'curation.savedWithAnotherSelection': 'A playlist já tinha sido salva no Spotify com outra seleção. Estas são as músicas daquela versão.',
  'curation.edit': 'Editar músicas',
  'curation.done': 'Concluir edição',
  'curation.removeTrack': 'Remover {track} de {artists}',
  'curation.lastTrack': 'Mantenha pelo menos uma música.',
  'curation.removedOne': '1 música removida',
  'curation.removedMany': '{count} músicas removidas',
  'curation.undo': 'Desfazer',
  'curation.undoLabel': 'Desfazer remoção de {track}',
  'curation.restoreAll': 'Restaurar tudo',
  'curation.removedAnnouncement': '{track} removida. Restam {songs}.',
  'curation.undoneAnnouncement': '{track} voltou para a sua playlist.',
  'curation.restoredAnnouncement': 'Seleção original restaurada.',
  'errors.trackSelectionInvalid': 'A seleção de músicas está desatualizada. Restaure todas as músicas e tente de novo.',
  'ai.refine.review.removalsKeptOne': '1 música que você removeu está nesta versão. Ela continua removida.',
  'ai.refine.review.removalsKeptMany': '{count} músicas que você removeu estão nesta versão. Elas continuam removidas.',
  'preview.showFewer': 'Ver menos',
  'library.kindMix': 'Mistura',
  'library.kindDiscover': 'Descobrir',
  'library.kindArtistMix': 'Mistura de artistas',
  'library.kindGenreMix': 'Mistura de gêneros',
  'library.kindDiscoverArtist': 'Descobrir a partir de um artista',
  'library.kindDiscoverTrack': 'Descobrir a partir de uma música',
  'library.viewRecipeNamed': 'Ver a receita de {name}',
  'library.hideRecipeNamed': 'Ocultar a receita de {name}',
  'library.reuseRecipe': 'Reutilizar receita',
  'library.reuseRecipeNamed': 'Reutilizar a receita de {name}',
  'library.recipeLoading': 'Carregando receita…',
  'library.recipeError': 'Não foi possível carregar esta receita.',
  'library.recipeKind': 'Tipo',
  'library.recipePerArtist': 'Por artista',
  'library.recipePerGenre': 'Por gênero',
  'library.recipeExclusions': 'Exclusões',
  'library.recipeDuration': 'Duração desejada',
  'library.recipeResult': 'Resultado original',
  'library.recipeTrackSeed': '{title} — {artist}',
  'library.recipeMinutes': '{count} min',
  'library.recipeMaxArtists': 'Limite de artistas',
  'library.checkedOn': 'Verificado em {date}',
  'landing.accessNote':
    'A conexão com o Spotify está limitada a contas habilitadas.',
  'landing.accessMore': 'Requisitos de acesso ao Spotify',
  'stats.useCountOne': '1 playlist',
  'stats.useCountMany': '{count} playlists',
  'stats.overview': 'Resumo',
  'stats.showMore': 'Ver mais posições',
  'stats.showMoreArtists': 'Ver mais posições: artistas',
  'stats.showMoreGenres': 'Ver mais posições: gêneros',
  'stats.retryMoreArtists': 'Tentar de novo: ver mais artistas',
  'stats.retryMoreGenres': 'Tentar de novo: ver mais gêneros',
  'stats.moreArtistsError': 'Não foi possível carregar mais artistas.',
  'stats.moreGenresError': 'Não foi possível carregar mais gêneros.',
  'stats.artistsShown': '{shown} de {total} artistas carregados',
  'stats.genresShown': '{shown} de {total} gêneros carregados',
  'stats.tiedArtists': '{count} artistas',
  'stats.tiedGenres': '{count} gêneros',
  'stats.tieShowMore': 'Ver mais {count}',
  'stats.tieShowMoreAt': 'Ver mais {count} na posição {rank}',
  'stats.tieShowFewer': 'Ver menos',
  'stats.tieShowFewerAt': 'Ver menos na posição {rank}',
  'nav.connectSpotify':
    'Conectar Spotify',
  'landing.ctaGuest': 'Continuar sem o Spotify',
  'landing.ctaOpenApp': 'Ir para o Melofuse',
  'spotifyRequired.library':
    'Conecte o Spotify para usar sua biblioteca.',
  'spotifyRequired.stats':
    'Conecte o Spotify para ver suas estatísticas.',
  'authError.restricted':
    'Esta conta do Spotify não está habilitada para se conectar ao Melofuse. O Spotify limita quais contas podem se conectar a esta integração. Você pode continuar usando o Melofuse sem conectar o Spotify.',
  'authError.denied':
    'A conexão com o Spotify não foi concluída. Tente conectar de novo ou continue sem o Spotify.',
  'authError.failed':
    'Não foi possível conectar ao Spotify. Tente de novo em instantes. Enquanto isso, você pode continuar usando o Melofuse sem o Spotify.',
  'authError.expired':
    'Essa tentativa de conexão não é mais válida. Inicie uma nova em Conectar Spotify.',
  'authError.dismiss':
    'Fechar',
  'authError.moreInfo':
    'Mais informações',
  'spotifyAccess.title':
    'Acesso ao Spotify',
  'spotifyAccess.intro':
    'O Spotify limita quais contas podem se conectar ao Melofuse.',
  'spotifyAccess.whyTitle':
    'Por que isso acontece',
  'spotifyAccess.whyBody':
    'O Melofuse usa o Personal Tier do Spotify. Nesse nível, só podem se conectar as contas do Spotify habilitadas para o Melofuse.',
  'spotifyAccess.retry':
    'Se sua conta não estiver habilitada, tentar de novo com ela não muda o acesso.',
  'spotifyAccess.optionsTitle':
    'O que você pode fazer',
  'spotifyAccess.withoutTitle':
    'Sem conectar o Spotify',
  'spotifyAccess.withoutBody':
    'Você pode criar playlists no Melofuse. Cada uma fica nesta aba do navegador até você fechar a aba ou criar outra. Os dados das músicas ainda vêm do Spotify.',
  'spotifyAccess.withTitle':
    'Com o Spotify conectado',
  'spotifyAccess.withBody':
    'Salvar playlists na sua conta do Spotify, usar a biblioteca e ver suas estatísticas exige uma conta habilitada para esta integração.',
  'spotifyAccess.privatePlaylists':
    'As playlists novas que o Melofuse salva no Spotify são criadas como privadas.',
  'spotifyAccess.otherAccount':
    'Se você tiver outra conta do Spotify já habilitada para o Melofuse, entre nela no Spotify e depois conecte-a a partir do Melofuse. Conectar de novo enquanto esta conta continua com a sessão aberta no Spotify repete a mesma tentativa.',
  'spotifyAccess.continue':
    'Continuar no Melofuse',
  'spotifyRequired.dismiss':
    'Fechar aviso',
  'common.opensNewTab':
    '(abre em uma nova aba)',
  'create.leaveNoteGuest':
    'Mantenha esta página aberta. Se você sair agora, a criação será interrompida.',
  'leaveGuard.title': 'Sair antes de sua playlist ficar pronta?',
  'leaveGuard.body':
    'Se você sair, a criação será interrompida e o resultado não será salvo.',
  'leaveGuard.leave': 'Sair',
  'leaveGuard.stay': 'Ficar nesta página',
  'create.recreateNoteGuest':
    'Se você criar uma playlist com esses ajustes, ela vai substituir a que aparece aqui.',
  'guestResult.temporary':
    'A playlist fica nesta aba até você fechar a aba, substituir a playlist ou conectar o Spotify.',
  'attribution.lastfm':
    'Com dados do AudioScrobbler e Last.fm',
  'attribution.lastfmTerms':
    'Termos da API do Last.fm',
  'attribution.spotify':
    'Conteúdo do Spotify',
  'guestResult.trackList':
    'Músicas desta playlist',
  'guestResult.openTrackInSpotify':
    'Abrir {track} de {artists} no Spotify',
  'guestResult.openArtworkInSpotify':
    'Abrir no Spotify a origem da capa',
  'footer.privacy':
    'Privacidade',
  'footer.terms':
    'Termos',
  'legal.contents': 'Nesta página',
  'footer.nonAffiliation':
    'O Melofuse é um projeto independente. Não é afiliado, patrocinado nem endossado pelo Spotify.',
  'terms.connectTitle':
    'Antes de conectar o Spotify',
  'terms.connectIntro':
    'Para criar sua conta no Melofuse, aceite os Termos de Uso (versão {version}).',
  'terms.gateTitle':
    'Aceite os Termos de Uso para continuar',
  'terms.gateIntro':
    'Para continuar usando o Melofuse, aceite os Termos de Uso vigentes (versão {version}).',
  'terms.checkbox':
    'Li e aceito os Termos de Uso, e li a Política de Privacidade.',
  'terms.readTerms':
    'Ler os Termos de Uso',
  'terms.readPrivacy':
    'Ler a Política de Privacidade',
  'terms.accept':
    'Aceitar e continuar',
  'terms.acceptConnect':
    'Aceitar e conectar o Spotify',
  'terms.notNow':
    'Agora não',
  'terms.working':
    'Salvando…',
  'authError.termsRequired':
    'Para criar uma conta no Melofuse, você precisa aceitar os Termos de Uso primeiro. Conecte o Spotify novamente e aceite-os quando solicitado.',
  'terms.signInExisting':
    'Já tem uma conta e só quer gerenciá-la ou excluí-la? Entre sem aceitar.',
  'terms.declineNote':
    'Se você não aceitar, nada é criado nem alterado. Se você já tem uma conta, pode sair ou excluir sua conta do Melofuse pelo menu da conta.',
  'terms.saveError':
    'Não foi possível salvar o seu aceite. Tente novamente.',
  'terms.errorRequired':
    'Aceite os Termos de Uso vigentes para continuar.',
  'terms.errorVersion':
    'Os Termos de Uso foram atualizados. Recarregue a página e revise-os novamente.',
  'spotify.openArtist':
    'Abrir {name} no Spotify',
  'track.explicit':
    'Conteúdo explícito',
  'transfer.title':
    'Transferir com o Soundiiz',
  'transfer.explainer':
    'Ao preparar a transferência, a gente envia a playlist e os dados das músicas ao Soundiiz. Você escolhe o destino no Soundiiz. A playlist é criada quando você conclui por lá.',
  'transfer.prepare':
    'Preparar transferência',
  'transfer.preparing':
    'Preparando transferência…',
  'transfer.readyOne':
    'Transferência preparada para 1 música. Disponível até {expires}.',
  'transfer.readyMany':
    'Transferência preparada para {count} músicas. Disponível até {expires}.',
  'transfer.continue':
    'Continuar no Soundiiz',
  'transfer.failed':
    'Não foi possível preparar a transferência. Tente novamente.',
  'transfer.regenerate':
    'Criar de novo',
  'transfer.errorInvalid':
    'Esta playlist não pode mais ser transferida. Crie-a de novo para transferi-la.',
  'transfer.errorExpired':
    'A opção de transferência expirou. Crie a playlist de novo para receber outra.',
  'transfer.errorRejected':
    'O Soundiiz não conseguiu aceitar esta playlist. Tente criar outra.',
  'transfer.errorUnavailable':
    'O Soundiiz não está respondendo agora. Tente novamente em {wait}.',
  'transfer.errorUnavailableLater':
    'O Soundiiz não está respondendo agora. Tente novamente mais tarde.',
  'errors.catalogUnavailable':
    'O catálogo de músicas está temporariamente indisponível. Tente novamente em alguns minutos.',
  'errors.generationDeadlineExceeded':
    'Criar esta playlist demorou demais e foi interrompido. Tente de novo em instantes.',
  'errors.spotifyReauthRequired':
    'Sua conexão com o Spotify não é mais válida. Conecte o Spotify de novo para continuar.',
  'errors.spotifyUnavailable':
    'Não conseguimos nos comunicar corretamente com o Spotify. Tente novamente.',
  'errors.spotifyUnavailableWait':
    'O Spotify não está respondendo agora e pediu para esperar {wait} antes de tentar de novo.',
  'errors.spotifyPermissionDenied':
    'O Spotify não permitiu esta ação para sua conta.',
  'errors.spotifyRequestRejected':
    'O Spotify não conseguiu processar esta solicitação. Tente novamente mais tarde.',
  'errors.spotifyOutcomeUnknown':
    'O Spotify não confirmou se a alteração foi feita. Confira o Spotify antes de tentar de novo.',
  'runStatus.incomplete.mix':
    'Sua mistura ficou incompleta',
  'runStatus.incomplete.discover':
    'Sua playlist do Descobrir ficou incompleta',
  'errors.invalidGenerationResponse':
    'Algo não chegou direito. Tente de novo.',
  'create.generateGuest': 'Criar playlist',
  'create.generatingGuest': 'Criando…',
  'create.generateNewGuest': 'Criar de novo',
  'create.workingGuest': 'Criando sua playlist',
  'create.workingHintGuest': 'Começando…',
  'discover.workingHintGuest': 'Seguindo o fio até músicas relacionadas…',
  'create.readyGuest': 'Sua playlist está pronta',
  'create.failedTitleGuest': 'Não conseguimos criar sua playlist',
  'nav.ai': 'Criar com IA',
  'nav.aiShort': 'IA',
  'ai.title': 'O que você quer ouvir?',
  'ai.subtitle':
    'Comece com artistas, uma música, gêneros ou um clima. Você pode indicar uma duração aproximada ou dizer quais músicas quer deixar de fora. Confira o que a gente entendeu antes de criar a playlist.',
  'ai.requestTitle': 'Seu pedido',
  'ai.promptLabel': 'Pedido de playlist',
  'ai.promptPlaceholder':
    'Uma hora de música tranquila',
  'ai.promptHint': 'Ctrl+Enter ou ⌘+Enter para revisar.',
  'ai.promptRequired': 'Primeiro conte o que você quer ouvir.',
  'ai.suggestionsLabel': 'Experimente um exemplo',
  'ai.suggestion.artists':
    '24 músicas de Gal Costa e Jorge Ben Jor, misturando sucessos e faixas menos conhecidas',
  'ai.suggestion.genres': '1 hora de reggaeton, sem versões ao vivo',
  'ai.suggestion.discoverArtist': 'Músicas parecidas com as do Fleetwood Mac, dos anos 70 e 80',
  'ai.suggestion.discoverTrack': '15 músicas parecidas com Lebanese Blonde, do Thievery Corporation',
  'ai.submit': 'Revisar pedido',
  'ai.submitting': 'Lendo seu pedido…',
  'ai.interpreting': 'Lendo seu pedido…',
  'ai.error.unavailable':
    'Criar com IA está indisponível no momento. Misturar e Descobrir continuam disponíveis.',
  'ai.error.timeout': 'A leitura do seu pedido demorou demais. Tente de novo.',
  'ai.error.rateLimited':
    'Criar com IA está ocupado agora. Tente de novo em instantes.',
  'ai.error.invalidOutput':
    'Desta vez não conseguimos entender seu pedido. Tente de novo ou diga de outro jeito.',
  'ai.error.requestRejected':
    'Não dá para usar esse pedido do jeito que está. Tente dizer de outro jeito.',
  'ai.error.sessionExpired':
    'Sua sessão do Criar com IA expirou. Envie seu pedido de novo para abrir outra sessão.',
  'ai.error.optionUnavailable':
    'Essa opção não está mais disponível. Carregamos a versão mais recente do seu pedido.',
  'ai.error.paused.title': 'Criar com IA está temporariamente pausado',
  'ai.error.paused.wait':
    'Você atingiu o limite temporário do Criar com IA. Você pode tentar de novo em {wait}.',
  'ai.error.paused.later':
    'Você atingiu o limite temporário do Criar com IA. Tente de novo em alguns minutos.',
  'ai.error.paused.retryIn': 'Tentar de novo em {wait}',
  'ai.error.generic': 'Não foi possível ler seu pedido. Tente de novo.',
  'ai.clarify.title': 'Uma coisa para confirmar',
  'ai.clarify.startingPoint':
    'Com que música começamos? Adicione um artista, uma música, um gênero ou um clima.',
  'ai.clarify.recognized': 'O que entendemos',
  'ai.clarify.notAPlaylist':
    'Isso não parece um pedido de playlist. Descreva a música que você quer.',
  'ai.clarify.mixedSeeds':
    'Escolha um tipo de ponto de partida: artistas, músicas ou gêneros.',
  'ai.clarify.tooManyArtists':
    'Você pode usar até {limit} artistas e seu pedido cita {count}. Edite para manter os que você quer.',
  'ai.clarify.tooManyGenres':
    'Uma mistura pode usar até {limit} gêneros e seu pedido cita {count}. Edite para manter os que você quer.',
  'ai.clarify.singleArtist':
    'Para descobrir músicas com esse pedido, escolha um artista ou misture os artistas que você citou.',
  'ai.clarify.singleArtistOnly': 'Escolha um artista para este pedido.',
  'ai.clarify.singleTrack': 'Escolha uma música para este pedido.',
  'ai.clarify.tooManySongs': 'Você pode usar até {limit} músicas e seu pedido cita {count}. Edite para manter as que você quer.',
  'ai.clarify.seedInclusion': 'O modo Descobrir deixa de fora o artista ou a música de partida. Para incluir faixas desse artista, misture artistas ou edite o pedido.',
  'ai.clarify.artistLimitMinimum':
    'Defina um limite de pelo menos {limit} artistas.',
  'ai.clarify.trackCount': 'As playlists podem ter até {limit} músicas.',
  'ai.clarify.ordering':
    'Não conseguimos ordenar as músicas assim com confiança. Escolha outra ordem:',
  'ai.clarify.unknownGenres':
    'Não reconhecemos estes gêneros: {names}. Tente outro nome.',
  'ai.clarify.ambiguousGenres':
    'Estes gêneros são amplos demais para uma única mistura: {names}. Cite um gênero ou estilo mais específico.',
  'ai.clarify.conflictingRegions':
    'Seu pedido inclui mais de uma região: {names}. Edite o pedido para escolher só uma.',
  'ai.clarify.unknownRegion':
    'Não conseguimos limitar os resultados a {names}. Edite o pedido com outra região ou sem região.',
  'ai.clarify.regionNotSupported':
    'Uma região ({names}) só vale para artistas que encontramos para você, não para os que você escolheu. Peça músicas parecidas com esse artista ou remova a região.',
  'ai.clarify.femaleVocalsNotSupported':
    'Os vocais femininos só valem para artistas que encontramos para você, não para os que você escolheu. Peça músicas parecidas com esse artista ou remova o filtro de vocais.',
  'ai.clarify.invalidReleaseRange':
    'O período ({names}) termina antes de começar. Informe os anos de novo.',
  'ai.option.discoverSimilarFiltered': 'Descobrir artistas parecidos com esse filtro',
  'ai.clarify.invalidDuration':
    'Essa duração não funciona. Peça uma duração de pelo menos um minuto.',
  'ai.clarify.optionsLabel': 'Escolha uma opção',
  'ai.option.useArtists': 'Usar só os artistas',
  'ai.option.useGenres': 'Usar só os gêneros',
  'ai.option.useSong': 'Usar só a música',
  'ai.option.discoverSimilar': 'Descobrir artistas parecidos dessa região',
  'ai.option.mixArtists': 'Misturar estes artistas',
  'ai.option.maxArtists': 'Usar até {count} artistas',
  'ai.option.keepSeed': 'Começar por {name}',
  'ai.option.trackCount': 'Usar {count} músicas',
  'ai.category.duration': 'Duração',
  'ai.category.era': 'Época',
  'ai.category.energy': 'Energia',
  'ai.category.mood': 'Clima',
  'ai.category.activity': 'Atividade',
  'ai.category.tempo': 'Andamento',
  'ai.category.progression': 'Progressão',
  'ai.category.artist_attribute': 'Dados de artistas',
  'ai.category.genre_exclusion': 'Exclusão de gênero',
  'ai.category.seed_inclusion': 'Incluir suas escolhas',
  'ai.category.other': 'Outro',
  'ai.summary.title': 'Foi isso que a gente entendeu',
  'ai.summary.contextSubtitle': 'O pedido por trás desta playlist.',
  'ai.summary.contextSubtitlePublished': 'O pedido por trás desta playlist.',
  'ai.summary.basedOn': 'Baseado em',
  'ai.summary.similarTo': 'Parecido com',
  'ai.summary.referenceArtistsNotIncluded': 'Músicas dos artistas de referência não são incluídas.',
  'ai.summary.referenceSongsNotIncluded': 'As músicas de referência não são incluídas.',
  'ai.summary.artistLimitNotUsed': 'Não se usa aqui',
  'ai.summary.artistLimitAdjusted': '{limit} (você pediu {requested})',
  'ai.summary.genres': 'Gêneros',
  'ai.summary.region': 'Região',
  'ai.summary.vocals': 'Vocais',
  'ai.summary.femaleVocals': 'Femininos',
  'ai.summary.era': 'Época',
  'ai.summary.versions': 'Versões',
  'ai.summary.songs': 'Músicas',
  'ai.summary.duration': 'Duração',
  'ai.summary.durationValue': 'Cerca de {minutes} min',
  'ai.summary.mood': 'Clima',
  'ai.mood.happy': 'Alegre',
  'ai.mood.calm': 'Calmo',
  'ai.mood.energetic': 'Energético',
  'ai.mood.sad': 'Triste',
  'ai.mood.romantic': 'Romântico',
  'ai.mood.angry': 'Furioso',
  'ai.mood.dark': 'Sombrio',
  'ai.mood.nostalgic': 'Nostálgico',
  'ai.mood.dreamy': 'Onírico',
  'ai.summary.avoiding': 'Evitando',
  'ai.summary.trackBy': '{title}, de {artist}',
  'ai.summary.unmet': 'Não serão usados',
  'ai.editRequest': 'Editar pedido',
  'ai.startOver': 'Começar de novo',
  'ai.createPlaylist': 'Criar playlist',
  'ai.cancelEdit': 'Cancelar edição',
  'ai.restoring': 'Carregando seu pedido…',
  'ai.error.restoreFailed': 'Não foi possível carregar seu pedido anterior. Tente de novo ou envie-o outra vez.',
  'ai.generating.title': 'Criando sua playlist…',
  'ai.generating.hint': 'Começando…',
  'ai.generating.stalled': 'Isso está demorando mais do que o normal.',
  'ai.generating.checkAgain': 'Verificar de novo',
  'ai.result.eyebrow': 'Sua playlist',
  'ai.result.titleLabel': 'Título da playlist',
  'ai.result.editTitle': 'Editar título',
  'ai.result.doneEditingTitle': 'Concluir',
  'ai.result.previewNote': 'Esta playlist ainda não foi salva no Spotify.',
  'ai.result.durationRequested': 'você pediu cerca de {minutes} min',
  'ai.unmet.title': 'Algumas preferências não puderam ser aplicadas por completo',
  'ai.unmet.trackCount': 'Você pediu {requested} músicas. Esta playlist tem {actual}.',
  'ai.unmet.trackCountPublished': 'Você pediu {requested} músicas; esta playlist tem {actual}.',
  'ai.unmet.duration': 'Você pediu cerca de {requested} min. Esta playlist dura {actual}.',
  'ai.unmet.durationPublished': 'Você pediu cerca de {requested} min; esta playlist dura {actual}.',
  'ai.moodNotApplied.title': 'Não aplicado',
  'ai.moodNotApplied.seed':
    'Esta playlist parte dos artistas ou da música que você citou. A gente usa o clima para escolher gêneros só quando você não indica um ponto de partida.',
  'ai.moodNotApplied.seedPublished': 'Esta playlist parte dos artistas ou da música que você citou. A gente usa o clima para escolher gêneros só quando você não indica um ponto de partida.',
  'ai.moodNotApplied.explicitGenre':
    'Você informou um gênero. Por enquanto, só usamos o clima para escolher gêneros quando você não informa nenhum.',
  'ai.generationError.title': 'Não conseguimos criar sua playlist',
  'ai.generationError.seedNotFound': 'Não encontramos {names} no Spotify.',
  'ai.generationError.seedNotFoundGeneric': 'Não encontramos no Spotify um dos artistas ou músicas que você citou.',
  'ai.generationError.seedNotFoundHint': 'Confira a grafia no seu pedido e envie de novo.',
  'ai.generationError.spotifyUnavailable': 'O Spotify não está respondendo agora. Tente de novo em alguns minutos.',
  'ai.generationError.discoveryUnavailable': 'Os dados de músicas relacionadas não estão disponíveis agora. Tente de novo em alguns minutos.',
  'ai.generationError.interrupted': 'A criação da playlist foi interrompida. Tente de novo.',
  'ai.generationError.failed': 'Não conseguimos terminar sua playlist. Tente de novo.',
  'ai.destination.spotifyTitle': 'Salvar no Spotify',
  'ai.destination.spotifyHint':
    'Salva uma playlist privada na sua conta do Spotify.',
  'ai.destination.spotifyHintLibrary':
    'Salva uma playlist privada no Spotify e a receita na sua Biblioteca.',
  'ai.destination.save': 'Salvar no Spotify',
  'ai.destination.saving': 'Salvando no Spotify…',
  'ai.destination.saved': 'Salva no Spotify',
  'ai.destination.savedHintLibrary':
    'A receita está na sua Biblioteca.',
  'ai.destination.incompleteTitle': 'Status do salvamento',
  'ai.destination.failed':
    'Não conseguimos salvar a playlist no Spotify. Tente de novo.',
  'ai.destination.outcomeUnknown':
    'Não conseguimos confirmar se a playlist foi salva. Confira sua conta do Spotify: ela pode já estar lá.',
  'ai.destination.reconnect':
    'O Spotify precisa que você se conecte de novo antes de salvar esta playlist. A seleção continua aqui.',
  'ai.refine.open':
    'Afinar',
  'ai.refine.openHint':
    'Confira as mudanças na playlist antes de aplicar.',
  'ai.refine.title':
    'Ajuste sua playlist',
  'ai.refine.label':
    'O que você gostaria de mudar?',
  'ai.refine.placeholder':
    'Sem versões ao vivo, por favor',
  'ai.refine.required':
    'Primeiro descreva o que você gostaria de mudar.',
  'ai.refine.examplesLabel':
    'Experimente um exemplo',
  'ai.refine.example.lessMainstream':
    'Prefira as faixas menos conhecidas',
  'ai.refine.example.removeArtist':
    'Ordene as músicas por nome de artista',
  'ai.refine.example.keepFirst':
    'Mantenha a primeira música no lugar',
  'ai.refine.example.trackCount':
    'Tente deixar com 20 músicas',
  'ai.refine.submit':
    'Ver como ficaria',
  'ai.refine.refining':
    'Afinando…',
  'ai.refine.cancel':
    'Cancelar',
  'ai.refine.keepHint':
    'Fixe músicas para manter a posição delas.',
  'ai.refine.keepSelectedOne': '1 música selecionada para fixar',
  'ai.refine.keepSelectedMany': '{count} músicas selecionadas para fixar',
  'ai.refine.keptAlreadyOne': '1 música já fixada',
  'ai.refine.keptAlreadyMany': '{count} músicas já fixadas',
  'ai.refine.keepLabel':
    'Fixar',
  'ai.refine.keepTrack':
    'Fixar “{track}” nesta posição',
  'ai.refine.badge.added':
    'Adicionada',
  'ai.refine.badge.removed':
    'Removida',
  'ai.refine.badge.moved':
    'Movida',
  'ai.refine.kept':
    'Fixada',
  'ai.refine.keptTrack':
    '“{track}” está fixada por uma mudança anterior',
  'ai.refine.applied':
    'Sua playlist foi atualizada.',
  'ai.refine.dismissed':
    'Sua playlist não mudou.',
  'ai.refine.pendingDestination':
    'Aplique ou descarte as mudanças propostas para continuar.',
  'ai.refine.review.title':
    'Mudanças propostas',
  'ai.refine.review.settingsOnlySubtitle':
    'As músicas ficam como estão. Aplique os ajustes para usar nas próximas mudanças.',
  'ai.refine.review.unappliedMoodSubtitle':
    'Nenhuma música mudaria, porque esse clima não é usado para escolher músicas. Aplique para mantê-lo no seu pedido.',
  'ai.refine.review.apply':
    'Aplicar mudanças',
  'ai.refine.review.applying':
    'Aplicando mudanças…',
  'ai.refine.review.cancel':
    'Descartar mudanças',
  'ai.refine.review.dismissing':
    'Descartando…',
  'ai.refine.review.proposedPlaylist':
    'Playlist proposta',
  'ai.refine.review.proposedTrackList':
    'Músicas da playlist proposta',
  'ai.refine.review.notApplied':
    'Não aplicado',
  'ai.refine.diff.settings':
    'Ajustes',
  'ai.refine.diff.noSongChanges':
    'Suas músicas atuais continuam iguais.',
  'ai.refine.diff.tracks':
    'Músicas',
  'ai.refine.diff.to':
    'muda para',
  'ai.refine.diff.added':
    'Adicionadas',
  'ai.refine.diff.removed':
    'Removidas',
  'ai.refine.diff.moved':
    'Movidas',
  'ai.refine.diff.retained':
    'Sem mudanças',
  'ai.refine.diff.replacements':
    'Substituições',
  'ai.refine.diff.kept':
    'Fixadas',
  'ai.refine.diff.songCount':
    'Músicas',
  'ai.refine.diff.length':
    'Duração',
  'ai.refine.diff.movedFrom':
    'Movida da posição {from} para a {to}',
  'ai.refine.diff.addedItems':
    'Entra: {items}',
  'ai.refine.diff.removedItems':
    'Sai: {items}',
  'ai.refine.diff.notSet':
    'Não definido',
  'ai.refine.diff.noMood':
    'Sem clima',
  'ai.refine.diff.defaultOrder':
    'Ordem padrão',
  'ai.refine.diff.details':
    'Ver mudanças nas músicas',
  'ai.refine.field.kind':
    'Tipo',
  'ai.refine.field.artists':
    'Artistas',
  'ai.refine.field.genres':
    'Gêneros',
  'ai.refine.field.seedTracks':
    'Músicas de partida',
  'ai.refine.field.excludeArtists':
    'Artistas evitados',
  'ai.refine.field.excludeTracks':
    'Músicas evitadas',
  'ai.refine.kind.artist_mix':
    'Mistura de artistas',
  'ai.refine.kind.genre_mix':
    'Mistura de gêneros',
  'ai.refine.kind.discover_artist':
    'Descobrir a partir de um artista',
  'ai.refine.kind.discover_track':
    'Descobrir a partir de uma música',
  'ai.refine.failed.title':
    'Não foi possível preparar estas mudanças',
  'ai.refine.failed.hint':
    'Sua playlist não mudou.',
  'ai.refine.dismiss':
    'Descartar',
  'ai.refine.clarify.title':
    'Vamos tentar de outro jeito',
  'ai.refine.tryAgain':
    'Dizer de outro jeito',
  'ai.refine.continue':
    'Manter esta playlist',
  'ai.refine.unchanged.title':
    'Nenhuma mudança necessária',
  'ai.refine.unchanged.body':
    'Sua playlist já atende ao pedido e continua igual.',
  'ai.refine.clarify.conflicting':
    'Algumas dessas mudanças se contradizem. Tente descrevê-las de outro jeito.',
  'ai.refine.clarify.conflictingNamed':
    'Estas mudanças se contradizem entre si ou com as músicas que você está mantendo: {names}.',
  'ai.refine.clarify.conflictingLimit':
    'As músicas que você quer manter não cabem em uma playlist de {limit} músicas.',
  'ai.refine.clarify.outOfRange':
    'Esta playlist tem {limit} músicas. Escolha uma posição dentro desse limite.',
  'ai.refine.clarify.ambiguous':
    'Precisamos de um pouco mais de detalhe. Informe um número exato de músicas ou minutos, ou o que adicionar, remover ou manter.',
  'ai.refine.clarify.unsupported':
    'Ainda não conseguimos fazer esse tipo de mudança. Tente outra.',
  'ai.refine.clarify.genreExclusion':
    'Não dá para excluir por gênero, mas dá para deixar artistas ou faixas de fora pelo nome. Diga quais ou indique os gêneros que você quer incluir.',
  'ai.refine.clarify.unsupportedNamed':
    'Ainda não conseguimos fazer estas mudanças: {items}. Tente outras.',
  'ai.refine.clarify.notARefinement':
    'Isso não parece uma mudança para esta playlist. Diga o que você quer adicionar, tirar ou manter.',
  'ai.refine.clarify.mixedSeeds':
    'Dá para começar por artistas, músicas ou gêneros, mas um de cada vez. Tente uma mudança que use só um.',
  'ai.refine.clarify.ordering':
    'Não conseguimos ordenar as músicas assim. Peça Artista A–Z, Título A–Z ou Aleatório.',
  'ai.refine.clarify.artistNotKept':
    'Não há músicas de {names} nesta playlist para manter.',
  'ai.refine.clarify.singleArtist':
    'Escolha um artista para começar ou peça uma mistura de artistas.',
  'ai.refine.clarify.singleTrack':
    'Escolha uma música como ponto de partida para esta mudança.',
  'ai.refine.clarify.tooManyArtists':
    'Você pode usar até {limit} artistas e esta mudança usaria {count}. Tente com menos artistas.',
  'ai.refine.clarify.tooManySongs': 'Você pode usar até {limit} músicas e esta mudança usaria {count}. Tente com menos músicas.',
  'ai.refine.clarify.seedInclusion': 'O Descobrir deixa de fora os artistas e as músicas de onde parte, então não pode incluir as faixas deles. Peça uma mistura desses artistas.',
  'ai.refine.clarify.artistLimitMinimum':
    'Peça um limite de pelo menos {limit} artistas.',
  'ai.refine.clarify.artistLimitNotSupported':
    'O limite de artistas só vale ao descobrir músicas parecidas com artistas, então nada mudaria.',
  'ai.refine.clarify.tooManyGenres':
    'Uma mistura pode usar até {limit} gêneros e esta mudança usaria {count}. Tente com menos gêneros.',
  'ai.refine.error.inProgress':
    'Já estamos ajustando esta playlist. Aguarde um momento e tente de novo.',
  'ai.refine.error.limit':
    'Esta playlist atingiu o limite de ajustes. Salve como está ou comece de novo.',
  'ai.refine.error.superseded':
    'Esta playlist mudou enquanto a gente lia seu pedido. Tente de novo.',
  'ai.refine.error.unavailable':
    'Esta playlist já foi salva ou tem uma transferência preparada. Para continuar ajustando, comece com outra playlist.',
  'ai.refine.error.pending':
    'Há uma mudança esperando sua revisão. Aplique ou descarte primeiro.',
  'ai.refine.error.stale':
    'Essa proposta ficou desatualizada. Carregamos a versão mais recente da sua playlist.',
  'ai.refine.error.generic':
    'Não conseguimos ajustar esta playlist. Tente de novo.',
  'ai.refine.error.settle':
    'Não conseguimos atualizar sua playlist. Tente de novo.',
  'runStatus.label':
    'Criação de playlist',
  'runStatus.active.mix':
    'Criando sua mistura',
  'runStatus.active.discover':
    'Criando sua playlist do Descobrir',
  'runStatus.succeeded.mix':
    'Sua mistura está pronta',
  'runStatus.succeeded.discover':
    'Sua playlist do Descobrir está pronta',
  'runStatus.failed.mix':
    'Não foi possível criar sua mistura',
  'runStatus.failed.discover':
    'Não conseguimos criar sua playlist do Descobrir',
  'runStatus.busy.mix':
    'Espere sua mistura terminar antes de começar outra.',
  'runStatus.busy.discover':
    'Espere sua playlist do Descobrir ficar pronta antes de começar outra.',
  'runStatus.viewProgress':
    'Ver progresso',
  'runStatus.viewPlaylist':
    'Ver playlist',
  'runStatus.viewDetails':
    'Ver detalhes',
  'runStatus.dismiss':
    'Fechar',
  'home.title': 'Por onde você quer começar?',
  'home.subtitle':
    'Dá para criar sem conectar o Spotify. O resultado é temporário.',
  'home.actionsLabel': 'Formas de criar',
  'home.mixDescription': 'Misture músicas dos artistas ou gêneros que você escolher.',
  'home.discoverDescription': 'Comece com artistas ou músicas que você ama e encontre músicas relacionadas.',
  'home.aiDescription': 'Conte o que você quer ouvir.',
  'home.connectTitle': 'Quer salvar suas playlists direto no Spotify?',
  'home.connectBody':
    'Conecte o Spotify para salvar playlists privadas, guardar as receitas na sua Biblioteca e ver suas estatísticas.',
  'spotifyPreview.generate':
    'Criar playlist',
  'spotifyPreview.generating':
    'Criando…',
  'spotifyPreview.generateNew':
    'Criar de novo',
  'spotifyPreview.working':
    'Criando sua playlist',
  'spotifyPreview.leaveNote':
    'Você pode navegar pelo Melofuse. Mantenha esta aba aberta. A playlist só vai para o Spotify quando você escolhe Salvar no Spotify.',
  'spotifyPreview.resume.title':
    'Retome sua playlist',
  'spotifyPreview.resume.action':
    'Retomar',
  'spotifyPreview.resume.failed':
    'Não foi possível abri-la. Tente novamente.',
  'spotifyPreview.eyebrow':
    'Pronta para revisar',
  'previewExpiry.minutes': 'Expira em {minutes} min',
  'previewExpiry.underOneMinute': 'Expira em menos de 1 min',
  'previewExpiry.expired': 'Esta playlist expirou. Crie de novo para continuar.',
  'previewExpiry.aiSpotifyHint': 'Você pode continuar ouvindo, mas não dá mais para salvar nem afinar.',
  'previewExpiry.aiGuestHint': 'Não dá mais para afinar nem transferir.',
  'previewExpiry.aiGuestNoTransferHint': 'Não dá mais para afinar.',
  'spotifyPreview.readyAnnouncement':
    'Playlist pronta para revisar. Ela ainda não foi salva.',
  'spotifyPreview.interrupted.title': 'Geração interrompida',
  'spotifyPreview.interrupted.rateLimit': 'Encontramos {count} de {requested} músicas antes de o Spotify limitar nossas solicitações.',
  'spotifyPreview.interrupted.cooldown': 'Encontramos {count} de {requested} músicas. Pausamos as solicitações ao Spotify depois de atingir o limite.',
  'spotifyPreview.interrupted.spotifyWait': 'O Spotify pediu para esperarmos {wait} antes de tentar de novo.',
  'spotifyPreview.interrupted.estimatedWait': 'Estimamos {wait}, mas pode demorar mais.',
  'spotifyPreview.interrupted.saveTitle': 'Salvar {count} músicas no Spotify?',
  'spotifyPreview.interrupted.saveTitleOne': 'Salvar 1 música no Spotify?',
  'spotifyPreview.interrupted.saveBody': 'O Spotify limitou as solicitações antes do fim da busca. Só as {count} músicas que você selecionou serão salvas.',
  'spotifyPreview.interrupted.saveBodyOne': 'O Spotify limitou as solicitações antes do fim da busca. Só a música que você selecionou será salva.',
  'spotifyPreview.interrupted.saveConfirm': 'Salvar {count} músicas',
  'spotifyPreview.interrupted.saveConfirmOne': 'Salvar 1 música',
  'spotifyPreview.interrupted.keepReviewing': 'Continuar revisando',
  'spotifyPreview.interrupted.confirmationRequired': 'Confirme quais músicas você quer salvar desta playlist incompleta.',
  'spotifyPreview.titleRequired':
    'Adicione um título para salvar esta playlist.',
  'spotifyPreview.recreateNote':
    'Se você criar uma playlist com esses ajustes, a atual continua disponível até a nova ficar pronta.',
  'spotifyPreview.confirming':
    'Confirmando se a playlist foi salva no Spotify…',
  'spotifyPreview.confirmingShort':
    'Confirmando…',
  'spotifyPreview.confirmingPaused':
    'Ainda não deu para confirmar se a playlist foi salva. Confira o status antes de tentar salvar de novo.',
  'spotifyPreview.checkStatus':
    'Verificar status',
  'spotifyPreview.expiredTitle':
    'Esta playlist expirou',
  'spotifyPreview.expired':
    'Esta playlist não salva expirou. A gente guarda essas playlists por cerca de 30 minutos. Dá para criar de novo com os mesmos ajustes, mas as músicas podem mudar.',
  'spotifyPreview.unavailableTitle':
    'Esta playlist não está mais disponível',
  'spotifyPreview.unavailableMaybeSaved':
    'Não deu para confirmar se a playlist foi salva. Confira sua biblioteca do Spotify antes de criar outra.',
  'spotifyPreview.lost':
    'Esta playlist não está mais disponível. Você pode criar outra com os mesmos ajustes, mas as músicas podem mudar.',
  'spotifyPreview.generateAgain':
    'Criar de novo',
  'spotifyPreview.regenerationFailed':
    'Não conseguimos criar uma nova playlist. A atual ainda está disponível.',
  'discoverFrom.trigger': 'Mais ações para {song} de {artists}',
  'discoverFrom.song': 'Descobrir a partir desta música',
  'discoverFrom.artist': 'Descobrir a partir de {artist}',
  'discoverFrom.seedReady': '{seed} é seu ponto de partida. A playlist atual continua igual até você criar outra.',
  'discoverFrom.seedChanged': 'Agora o ponto de partida é {seed}. A playlist atual continua igual até você criar outra.',
  'discoverFrom.backToMix': 'Voltar para sua mistura',
  'discoverFrom.backToAi': 'Voltar à playlist criada com IA',
  'guestResult.replaceTitle': 'Substituir sua playlist atual?',
  'guestResult.replaceBody.mix': 'Sua mistura só está disponível nesta aba. Se você criar outra playlist, ela vai substituir a atual.',
  'guestResult.replaceBody.discover': 'Sua playlist do Descobrir só está disponível nesta aba. Se você criar outra, ela vai substituir a atual.',
  'spotifyPreview.replaceTitle':
    'Substituir sua playlist não salva?',
  'spotifyPreview.replaceBody.mix':
    'Sua mistura ainda não foi salva no Spotify. Se você criar outra playlist, a atual será descartada.',
  'spotifyPreview.replaceBody.discover':
    'Sua playlist do Descobrir ainda não foi salva no Spotify. Se você criar outra, a atual será descartada.',
  'spotifyPreview.replaceConfirm':
    'Substituir playlist',
  'spotifyPreview.replaceCancel':
    'Manter playlist',
  'spotifySave.reason.outcomeUnknown':
    'O Spotify não confirmou se a playlist foi criada, então ela pode existir na sua conta. Confira o Spotify. O Melofuse não vai tentar salvá-la de novo daqui.',
  'spotifySave.reason.tracksIncomplete':
    'A playlist está no Spotify. Abra por lá para conferir se faltou alguma faixa.',
  'spotifySave.reason.libraryNotSaved':
    'Todas as músicas foram salvas no Spotify. Não deu para guardar a receita na sua Biblioteca.',
  'spotifySave.reason.interrupted':
    'O salvamento foi interrompido antes de o Melofuse conseguir confirmá-lo. A playlist pode existir na sua conta do Spotify, então confira lá antes de criar outra.',
  'runStatus.preview.mix':
    'Sua mistura está pronta · ainda não salva',
  'runStatus.preview.discover':
    'Sua playlist do Descobrir está pronta · ainda não salva',
  'runStatus.saving.mix':
    'Salvando sua mistura no Spotify',
  'runStatus.saving.discover':
    'Salvando sua playlist do Descobrir no Spotify',
  'runStatus.confirming.mix':
    'Confirmando que sua mistura foi salva',
  'runStatus.confirming.discover':
    'Confirmando que sua playlist do Descobrir foi salva',
  'runStatus.saved.mix':
    'Sua mistura está salva no Spotify',
  'runStatus.saved.discover':
    'Sua playlist do Descobrir está salva no Spotify',
  'runStatus.expired.mix':
    'Sua mistura não salva expirou',
  'runStatus.expired.discover':
    'Sua playlist não salva do Descobrir expirou',
  'runStatus.viewPreview':
    'Revisar playlist',
  'restricted.title':
    'Criar playlists exige acesso autorizado ao Spotify',
  'restricted.guestBody':
    'Se sua conta do Spotify está habilitada para o Melofuse, conecte para criar playlists. Você também pode conectar para gerenciar ou excluir uma conta do Melofuse que já exista.',
  'restricted.accountBody':
    'A conta do Spotify que você conectou não está autorizada a criar playlists no Melofuse. Você pode sair ou excluir sua conta do Melofuse pelo menu da conta.',
  'restricted.landingNote':
    'Atualmente, criar playlists exige uma conta do Spotify autorizada para o Melofuse.',
  'restricted.accessIntro':
    'Atualmente, criar playlists no Melofuse exige uma conta do Spotify autorizada para esta integração.',
  'restricted.accessWithoutBody':
    'Você pode conhecer o Melofuse, mas não pode criar playlists sem uma conta do Spotify autorizada.',
  'restricted.accessWithBody':
    'Criar playlists, salvá-las na sua conta do Spotify, usar sua biblioteca e ver suas estatísticas exige uma conta habilitada para esta integração.',
  'restricted.authRestricted':
    'Esta conta do Spotify não está habilitada para se conectar ao Melofuse. O Spotify limita quais contas podem se conectar a esta integração.',
  'restricted.authDenied':
    'A conexão com o Spotify não foi concluída. Tente conectar de novo.',
  'restricted.authFailed':
    'Não foi possível conectar ao Spotify. Tente de novo em instantes.',
  'nav.createSection': 'Criar',
  'nav.mix': 'Misturar',
  'nav.libraryPlaylists': 'Receitas salvas',
  'nav.libraryMenu': 'Seções da biblioteca',
  'account.connectedWithSpotify': 'Conectado ao Spotify',
  'landing.waysTitle': 'Jeitos de começar',
  'landing.exampleNote': 'Playlists de exemplo. O Melofuse não tem vínculo com os artistas apresentados.',
  'landing.threeWaysTitle': 'Três formas de começar',
  'landing.mix.title':
    'Uma Fuselist com a sua cara',
  'landing.mix.body':
    'Misture seus artistas ou gêneros favoritos, dos hits às joias escondidas.',
  'landing.discover.title':
    'Dos seus favoritos a novas descobertas',
  'landing.discover.body':
    'Comece com artistas ou músicas de que você gosta e explore novos sons.',
  'landing.discover.picks':
    'Músicas de partida',
  'landing.ai.title':
    'De uma ideia a uma Fuselist',
  'landing.ai.body':
    'Descreva sua playlist ideal com as suas palavras. A gente busca as músicas.',
  'landing.ai.prompt':
    '[30 músicas] de [Nina Simone e Bill Withers], [faixas menos conhecidas], [sem versões ao vivo]',
  'landing.goTo':
    'Ir para {name}',
  'home.recentTitle': 'Salvas recentemente',
  'home.recentViewAll': 'Ver biblioteca',
  'home.resumeAi': 'Seu pedido do Criar com IA',
  'home.resumeAiAction': 'Continuar',
  'reuse.loaded': 'Estes ajustes vêm de uma receita salva.',
  'reuse.startFresh': 'Começar sem esta receita',
  'reuse.loading': 'Carregando a receita salva…',
  'reuse.unavailable': 'Esta receita não está disponível.',
  'reuse.error': 'Não foi possível carregar a receita.',
  'reuse.retry': 'Tentar de novo',
  'reuse.genreUnavailable': 'Não está mais disponível',
  'reuse.exclusions': 'Exclusões',
  'reuse.removeExclusion': 'Remover {name}',
  'reuse.durationActive':
    'Miramos em cerca de {minutes} minutos, escolhendo entre a quantidade de músicas que você definiu.',
  'reuse.useSongCount': 'Usar a quantidade de músicas',
  'reuse.durationCleared':
    'A duração desejada foi removida. Agora o limite é a quantidade de músicas.',
  'reuse.durationResult': 'Ajustamos as músicas para cerca de {minutes} minutos.',
  'reuse.omittedSeeds': 'Não conseguimos usar {names}.',
  'recovery.update.title': 'Há uma nova versão do Melofuse',
  'recovery.update.body':
    'O Melofuse foi atualizado enquanto esta página estava aberta. Recarregue para continuar.',
  'recovery.update.reloading': 'Atualizando o Melofuse…',
  'recovery.updateBusy.body':
    'O Melofuse foi atualizado enquanto a playlist estava sendo criada. Volte para acompanhar ou recarregue quando ela estiver pronta.',
  'recovery.offline.title': 'Você está sem conexão',
  'recovery.offline.body':
    'Não conseguimos carregar esta página. Verifique sua conexão e recarregue.',
  'recovery.unexpected.title': 'Não conseguimos mostrar esta página',
  'recovery.unexpected.body':
    'Algo deu errado do nosso lado. Tente de novo ou volte para Criar.',
  'recovery.fatal.body':
    'Recarregue esta página para continuar.',
  'recovery.apiUnavailable.title': 'Não conseguimos conectar agora',
  'recovery.apiUnavailable.body':
    'Não deu para verificar sua sessão. Tente de novo em instantes.',
  'recovery.reload': 'Recarregar página',
  'recovery.goBack': 'Voltar',
  'recovery.backToCreate': 'Voltar para Criar',
  'recovery.unsaved.title': 'Não conseguimos abrir essa página',
  'recovery.unsaved.updateBody':
    'O Melofuse foi atualizado. Termine suas alterações aqui e depois recarregue. Se sair agora, você vai perdê-las.',
  'recovery.unsaved.offlineBody':
    'Parece que você está sem conexão e essa página não carregou. Suas alterações continuam aqui. Fique para concluí-las ou saia e elas serão perdidas.',
  'recovery.unsaved.leave': 'Sair mesmo assim',
}

type FamilyRule = Readonly<{ words: string; genres?: string }>

// A family only picks a drawing: it must never reach contracts, requests or recipes.
export const FAMILY_RULES = {
  pop: {
    words: 'pop, europop, nederpop, tropipop, hyperpop, schlager, partyschlager, opm, ye-ye',
    genres: 'new romantic, brill building, yacht rock, soft rock, aor, sophisti-pop, toypop',
  },
  rock: {
    words: 'rock, krautrock, indorock, prog, merseybeat, nederbeat, freakbeat, beat, zamrock, zeuhl, glam',
    genres: 'canterbury scene, group sounds, eleki, mod, mod revival, british rhythm & blues, jam band, grebo, visual kei, loud kei, rautalanka, jovem guarda, raga rock, tropical rock, surf, rock urbano, rock urbano mexicano, rock opera',
  },
  alternative: {
    words: 'alternative, grunge, shoegaze, blackgaze, doomgaze, shitgaze, pigfuck',
    genres: 'alternative rock, alternative pop, alternative dance, noise rock, noise pop, math rock, math pop, post-rock, post-grunge, experimental rock, slacker rock, space rock, space rock revival, slowcore, madchester, britpop, post-britpop, paisley underground, dunedin sound',
  },
  indie: {
    words: 'indie, c86',
    genres: 'indie rock, indie pop, indie folk, indie surf, indietronica, bedroom pop, dream pop, jangle pop, twee pop, chamber pop, cuddlecore, hypnagogic pop, neo-acoustic',
  },
  punk: {
    words: 'punk, cowpunk, emo, screamo, emocore, emoviolence, oi, uk82, queercore, powerviolence, skacore, crust, sasscore, swancore, easycore, d-beat, neocrust, psychobilly, coldwave',
    genres: 'punk rock, hardcore punk, post-hardcore, progressive post-hardcore, melodic hardcore, beatdown hardcore, tough guy hardcore, christian hardcore, riot grrrl, gothic, gothic rock, deathrock, new wave, dark wave, no wave, neue deutsche welle, ska punk, burning spirits, midwest emo, thrashcore, post-punk revival, dance-punk revival, crack rock steady',
  },
  metal: {
    words: 'metal, metalcore, deathcore, grindcore, goregrind, deathgrind, noisegrind, pornogrind, cybergrind, mathcore, djent, nwobhm, thall, mincecore',
    genres: "crossover thrash, neue deutsche härte, black 'n' roll, death 'n' roll, stenchcore, downtempo deathcore, electronicore",
  },
  oldies: {
    words: 'rockabilly, doo-wop, skiffle, lounge, exotica, boogie-woogie',
    genres: 'rock and roll, neo-rockabilly, traditional pop, easy listening, beach music, swamp pop, cocktail nation, space age pop, hot rod music, vocal surf',
  },
  hiphop: {
    words: 'hop, rap, grime, hyphy, britcore, chopper, crunk, turntablism, hiplife, hipco, rapcore, horrorcore, genge, gengetone, nerdcore',
    genres: 'hip hop, boom bap, g-funk, dirty south, mobb music, bongo flava, hip hop soul, ragga hip-hop, beatboxing, chopped and screwed, instrumental hip hop, battle record, houston sound, jerk, bounce, snap, scam rap, ratchet music, detroit trap, chicago bop, sissy bounce, miami bass',
  },
  trap: {
    words: 'trap, drill, plugg, pluggnb, phonk, vaportrap, rage, tread',
    genres: 'trap soul, trap edm',
  },
  rnb: {
    words: 'r&b',
    genres: 'new jack swing, minneapolis sound, quiet storm, uk street soul, contemporary r&b, alternative r&b, neo soul',
  },
  soul: {
    words: 'soul, motown',
    genres: 'northern soul, new orleans r&b',
  },
  funk: {
    words: 'funk, p-funk, go-go, boogie, funktronica',
  },
  disco: {
    words: 'disco, italo-disco, euro-disco, hi-nrg',
    genres: 'dance, ballroom house, red disco, eurodance, italo dance, bubblegum dance, eurobeat, freestyle, dance-pop',
  },
  house: {
    words: 'house, garage house, merenhouse, amapiano, gqom, kwaito, donk, hardbag, 3-step, microhouse',
    genres: 'uk funky, uk jackin, balearic beat, deep tech, future rave, future bounce, melbourne bounce, afropiano, jersey sound, tribal guarachero',
  },
  techno: {
    words: 'techno, ebm, aggrotech, hardtekk, schranz, electro-industrial, technoid, industrial, hypertechno, electroclash, raggatek, frenchtek',
    genres: 'electro, dark electro, french electro, new beat, minimal synth, minimal wave, free tekno, futurepop, bleep techno, rominimal, modern hardtek',
  },
  rave: {
    words: 'edm, trance, rave, hardstyle, gabber, hardcore, frenchcore, speedcore, terrorcore, psytrance, jumpstyle, makina, hardbass, psycore, rawstyle, nustyle, splittercore, extratone, flashcore, hands up, j-core, mashcore, raggacore, rawphoric, brostep, complextro, moombahton, moombahcore, powerstomp, nitzhonot, suomisaundi, full-on, darkcore, crossbreed, psystyle, dubstyle, acidcore',
    genres: 'big room house, happy hardcore, uk hardcore, hardcore techno, digital hardcore, breakbeat hardcore, freeform hardcore, early hardstyle, hard nrg, hi-tech, midtempo bass, melodic bass, slap house, hybrid trap, festival trap, vinahouse, lento violento, jungle terror',
  },
  electronic: {
    words: 'electronic, electronica, electro, synthwave, darksynth, outrun, synth, chillsynth, spacesynth, sovietwave, idm, electroacoustic, folktronica, livetronica, electrotango, moogsploitation, skweee, wonky, leftfield, witch house, club, hardwave',
    genres: 'synth-pop, electropop, electropunk, electronic rock, synth funk, berlin school, fm synthesis, algorave, deconstructed club, progressive electronic, kawaii future bass, future bass, picopop, techno kayō, big beat',
  },
  bass: {
    words: 'bass, dubstep, jungle, breakbeat, breaks, breakcore, bassline, garage, 2-step, footwork, juke, neurofunk, techstep, darkstep, hardstep, jazzstep, skullstep, drumstep, chillstep, deathstep, briddim, riddim, halftime, breakstep, sambass, trancestep, neurohop, autonomic, psybreaks, microfunk, dubwise, broken beat, drumfunk',
    genres: 'drum and bass, uk garage, speed garage, future garage, dark garage, drill and bass, jump up, liquid funk, baltimore club, jersey club, philly club, ghettotech, twerk, purple sound',
  },
  chill: {
    words: 'lo-fi, chillout, chillwave, downtempo, trip hop',
    genres: 'lo-fi hip hop, lo-fi house, illbient, comfy synth, slowed & reverb',
  },
  ambient: {
    words: 'ambient, drone, psybient, new age, weightless',
    genres: 'dark ambient, celtic new age, andean new age, native american new age, neoclassical new age, nature sounds, rain sounds, birdsong, whale song, animal sounds, field recording, binaural beats, asmr, guided meditation, kankyō ongaku, mallsoft, broadband noise, winter synth, space ambient',
  },
  psychedelic: {
    words: 'psychedelic, psychedelia, neo-psychedelia, psychploitation, sitarsploitation, tropicalia',
    genres: 'psychedelic rock, psychedelic pop, psychedelic folk, psychedelic soul, acid rock, stoner rock, freak folk, heavy psych, garage psych, xian psych, udigrudi, psichedelia occulta italiana',
  },
  experimental: {
    words: 'experimental, avant-garde, noise, glitch, vaporwave, plunderphonics, eccojams, vapornoise, microsound, collage, concrète, eai, onkyo, reductionism, futurism, hauntology, lowercase, noisecore, hardvapour, seapunk, slushwave, spamwave, sampledelia, acousmatic, indeterminacy, bytebeat, improvisation, gorenoise',
    genres: 'avant-folk, glitch pop, glitch hop, power electronics, sound art, death industrial, martial industrial, post-industrial, utopian virtual, barber beats, broken transmission, stochastic music, process music, data sonification, musique concrète instrumentale, future funk, graphical sound, epic collage',
  },
  arcade: {
    words: 'chiptune',
    genres: 'bit music, bitpop, dungeon chip, demostyle',
  },
  reggae: {
    words: 'reggae, dub, dancehall, ragga, rocksteady, ska, deejay, reggae-pop, seggae, mento',
    genres: 'lovers rock, 2 tone, roots reggae, dub poetry, jamaican ska, third wave ska, jawaiian, funk carioca, funk brasileiro, funk mandelão, funk proibidão, funk ostentação, funk consciente, funk de bh, funk automotivo, funk melody, brega funk, arrocha funk, mega funk, eletrofunk, beat bruxaria, beat bolha, beat fino, tamborzão, ritmada, trap dancehall, funknejo, tecnofunk',
  },
  urbano: {
    words: 'reggaeton, dembow, neoperreo, rkt, cubaton, bachaton, cumbiaton, reparto',
    genres: 'mambo urbano, trap latino, reggae panameño, cumbia turra, electro latino, guaracha edm, shatta',
  },
  latin: {
    words: 'latin',
    genres: 'joropo, música llanera, gaita zuliana, son jarocho, son huasteco',
  },
  tropical: {
    words: 'salsa, merengue, mambo, son, rumba, guaracha, guaguanco, timba, songo, charanga, danzon, cubano, conga, pachanga, bomba, plena, chachacha, descarga, soca, calypso, zouk, compas, bouyon, guajira, changui, habanera, spouge, punta, montuno, meringue, kizomba, tarraxinha, tecnomerengue, tecnorumba, rhumba, rapso, biguine, coladeira, funana, semba, merecumbe, champeta, bullerengue, tumba, tumbele, rara',
    genres: 'cadence lypso, cadence rampa, afro-cuban jazz, chutney soca, steel band, gwo ka, pilón, tumba francesa, kréyol djaz',
  },
  romantic: {
    words: 'bachata, bolero, ballad, rockaballad, filin, romantico, romantica, serenade, seresta, morna, kundiman, harana, cebolla',
    genres: 'romantic flow, canción melódica, korean ballad, vietnamese bolero, bolero son, bolero español, russian romance, nhạc vàng, arrocha, bolero-beat',
  },
  squeezebox: {
    words: 'cumbia, vallenato, tango, milonga, polka, norteno, tejano, zydeco, cajun, musette, forro, chamame, corrido, tex-mex, tecnocumbia, chicha, piseiro, xote, baiao, narcocorrido, cuarteto, humppa, landlermusik, liscio, nortec, waila, trikitixa, tropical, vanera, mexicana, merequetengue, xaxado',
    genres: 'regional mexicano, nuevo tango, nouveau zydeco, finnish tango, chicago polka, eastern-style polka, movimiento alterado, música típica chilena, polca criolla, concertina band, volkstümliche musik, narodnozabavna glasba, digital cumbia, cumbia chilena, nueva cumbia chilena',
  },
  brazil: {
    words: 'samba, pagode, choro, mpb, axe, frevo, maracatu, maxixe, samba-enredo, samba-rock, samba-reggae, samba-choro, samba-jazz, sambalanco, pagodao, marchinha, batucada, afoxe, coco, ciranda, carimbo, embolada, lundu, jongo, repente, brega, tecnobrega, modinha, batuque, lambada, samba-cancao, samba-exaltacao, samba-joia',
    genres: 'bossa nova, partido alto, mangue beat, brazilian bass, música festera, samba soul',
  },
  afro: {
    words: 'afrobeat, afrobeats, afro, highlife, juju, fuji, soukous, makossa, bikutsi, mbalax, afroswing, coupe-decale, benga, apala, mbaqanga, griot, jit, marabi, kwela, maskanda, wassoulou, chimurenga, alte, afro-funk, afro-jazz, afro-zouk, taarab, mbube, isicathamiya, sungura, waka, congolais, ivoirien, african, burger-highlife, palm-wine, marrabenta, zoblazo, kalindula, kwassa, gumbe, mangambeu, mbole, jive, salegy, tsapiky, zouglou',
    genres: 'congolese rumba, ethio-jazz, ambasse bey, tsonga disco, muziki wa dansi',
  },
  idol: {
    words: 'k-pop, j-pop, c-pop, v-pop, t-pop, q-pop, cantopop, mandopop, idol, denpa',
    genres: 'moe song, idol kayō',
  },
  country: {
    words: 'country, bluegrass, americana, western, countrypolitan, bro-country, jamgrass, yodeling, cowboy',
    genres: 'honky tonk, nashville sound, bakersfield sound, western swing, country rap, country pop, country rock, country soul, country boogie, country gospel, country folk, bluegrass gospel, ambient americana, truck driving country, red dirt, scrumpy and western, gothic country',
  },
  folk: {
    words: 'folk, neofolk, acoustic, singer-songwriter, trova, flamenco, copla, chanson, folkhop, fado, sertanejo, agronejo, nova canco, liedermacher, buleria, sevillanas, seguidilla, fandango, malaguena, tiento, saeta, slack-key, payada, laiko, rebetiko, entekhno, old-time, filk, neofolklore, cancionero, mariachi, ranchera, huapango, guarania',
    genres: "acoustic rock, folk rock, folk pop, nueva canción, nueva canción chilena, nueva canción española, nueva trova, canzone d'autore, canzone napoletana, american primitive guitar, stomp and holler, irish folk, avtorskaya pesnya, rock rural, rumba catalana, moda de viola, música criolla, vals criollo, música de intervenção, rumba flamenca, pasillo, sierreno, corrido tumbado",
  },
  jazz: {
    words: 'jazz, bebop, swing, dixieland, ragtime, stride, big band, jazz-funk, post-bop, neo-bop, vocalese',
    genres: 'latin jazz, third stream, free improvisation, modern creative, swing revival, electro swing, jump blues, nu jazz, classic ragtime, soul jazz, experimental big band, hard bop, cakewalk, digital fusion, sweet jazz',
  },
  blues: {
    words: 'blues',
    genres: 'jug band, blues rock, soul blues, acoustic blues, fife and drum blues',
  },
  classical: {
    words: 'classical, orchestral, symphony, symphonic, concerto, baroque, neoromanticism, neoclassicism, sonata, minimalism, post-minimalism, impressionism, expressionism, serialism, fugue, prelude, nocturne, etude, overture, quartet, impromptu, bagatelle, toccata, capriccio, polonaise, lied, renaissance, suite, divertissement, ballet, spectralism, totalism, post-classical, orchestra, concertante, ricercar, fantasia, sonorism, piece',
    genres: 'classical period, english pastoral school, new complexity, classical crossover, art song, orchestral song, symphonic poem, theme and variations, holy minimalism, comédie-ballet, ballet de cour, canzona, mélodie',
  },
  stage: {
    words: 'opera, operetta, musical, cabaret, vaudeville, zarzuela, revue, singspiel, opera-ballet, kabarett, semiseria, verismo, oper, comique, tonadilla, noh, joruri, cheo, pansori, murga',
    genres: 'grand opera, opera buffa, opera seria, dark cabaret, rock musical, audio drama, género chico, género grande, tragédie en musique, chinese opera, cải lương, hát tuồng, murga uruguaya, monodrama, kleinkunst, cuplé',
  },
  choral: {
    words: 'gospel, choral, chant, spirituals, mass, motet, madrigal, cantata, oratorio, requiem, plainchant, christmas, nasheed, qawwali, bhajan, kirtan, lauda, villancico, singing, liturgical, chazzanut, nigun, piyyut, troparion, kontakion, sticheron, mantra, tenore, klapa, jubilee, shout, concert spiritual, shomyo, polifonia, trallalero, cantorial',
    genres: "praise & worship, contemporary christian, gospel hymn, gospel reggae, sacred harp, spiritual art song, christmas music, church music, football chant, jesus music, children's music, lullaby, cante alentejano, runo song, passion setting, praise break, work song, sea shanty, barbershop, close harmony",
  },
  voice: {
    words: 'comedy, poetry, speech, interview, lecture, sermon, documentary, whistling',
    genres: 'spoken word, standup comedy, sketch comedy, slam poetry, sound poetry, beat poetry, fairy tale, prank calls',
  },
  strings: {
    words: "hindustani, carnatic, maqam, ghazal, mugham, muqam, dhrupad, khyal, thumri, chaabi, klezmer, arabesk, celtic, guoyue, sanjo, sizhu, tsugaru-jamisen, jiuta, sokyoku, nagauta, kouta, sevdalinka, malouf, malhun, andalusian, tembang, keroncong, fiddling, rondalla, huayno, gambus, shashmaqam, dimotiko, shima-uta, min'yo, hornpipe, sufi, sufiana, lam",
    genres: 'indian classical, hindustani classical, carnatic classical, persian classical, turkish classical, andalusian classical, chinese classical, japanese classical, korean classical, islamic modal music, indo jazz, celtic chant, mor lam, fusion gugak, minnesang, troubadour song, odissi classical, lute song',
  },
  drum: {
    words: 'drum, drumming, march, marching, brass, bagad, pipe, kumi-daiko, chacarera, zamba, candombe, landó, festejo, marinera, tondero, currulao, saya, caporal, baguala, gamelan, talempong, gondang, kulintang, piphat, mahori, tassa, dhol, garba, drumline, corps, cadence, guggenmusik, sega, maloya, bele, junkanoo, gagaku, pungmul, ngoma, tajaraste, sikuri, tamborito, tamborera, dance, vodou, carnavalito, sanjuanito, zamacueca, morenada, bhangra, tarantella, pizzica',
    genres: 'fife and drum, marching band, brass band, british brass band, concert band, drum and bugle corps, military cadence, pep band, pipe band music, hard drum, haitian vodou drumming, circus march, funeral march',
  },
} satisfies Record<string, FamilyRule>

// Their last word points to a drawing that the music may not match.
export const DOUBTFUL_GENRES = 'ethereal wave, neoclassical dark wave, cyberpunk, dreampunk, wave, crunkcore, nintendocore, dungeon synth, trap metal, hard beat, music hall, parlour music, tin pan alley, novelty piano, ragtime song, romanian popcorn, manila sound, mahraganat, lowend, break-in, trap shaabi, digicore, krushclub, sigilkore, trapfunk, hexd, slimepunk, boogaloo, ghetto funk, balani show, nightcore, amigacore, dariacore, artcore, lolicore, bubbling, manyao, hard renaissance, bérite club, neue deutsche todeskunst, tape music, bounce beat, jungle dutch, flex dance music, dreamwave, brazilian phonk, changa tuki, dennery segment, son calentano, son istmeño, son de pascua, son nica, guaracha santiagueña, parang, batidão romântico, banda sinaloense, technobanda, mazurka, oberek, kujawiak, krakowiak, schottische, porro, rasqueado cuiabano, bandinha, dechovka, duranguense, grupera, gommance, new mexico music, enka, ryūkōka, trot, semi-trot, shibuya-kei, akishibu-kei, j-euro, kayōkyoku, shidaiqu, mood kayō, pop yeh-yeh, wa euro, turbo-folk, campursari, bandari, drinking song, new jazz, burmese classical, thai classical, vietnamese classical, southeast asian classical, medieval, waltz, slow waltz, vals venezolano, valsa brasileira, ars nova, ars antiqua, ars subtilior, verbunkos, minstrelsy, estrada, central asian throat singing, shaabi, raï, pop raï, chalga, manele, tallava, dangdut, filmi, dabke, rabiz, tizita, luk krung, luk thung, sean-nós, al jeel, indian pop, cueca, cueca brava, bambuco, jota, muiñeira, sardana, csárdás, hambo, chamarrita açoriana, chamarrita rioplatense, taquirari, huaylarsh, samri, mataali, kecak, scottish country dance music, bacardi, batida, singeli, gnawa, kuduro, african blues, desert blues, shangaan electro, township bubblegum'

export type GenreFamily = keyof typeof FAMILY_RULES | 'any'

export function splitList(list: string): string[] {
  return list.split(',').map((value) => value.trim()).filter(Boolean)
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const EXACT = new Map<string, GenreFamily>()
const WORDS = new Map<string, GenreFamily>()

for (const [family, rule] of Object.entries(FAMILY_RULES) as [GenreFamily, FamilyRule][]) {
  for (const genre of splitList(rule.genres ?? '')) {
    EXACT.set(fold(genre), family)
  }
  for (const word of splitList(rule.words)) {
    WORDS.set(fold(word), family)
  }
}
for (const genre of splitList(DOUBTFUL_GENRES)) {
  EXACT.set(fold(genre), 'any')
}

export function resolveGenreFamily(genre: string): GenreFamily {
  const key = fold(genre)
  const known = EXACT.get(key) ?? WORDS.get(key)
  if (known) {
    return known
  }

  // In "folk metal" the music is metal: the last known word wins.
  for (const word of key.split(' ').reverse()) {
    for (const part of [word, ...word.split('-').reverse()]) {
      const family = WORDS.get(part)
      if (family) {
        return family
      }
    }
  }

  return 'any'
}

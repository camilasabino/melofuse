<p align="center">
  <img src="docs/brand/melofuse-app-icon.svg" alt="Logo de Melofuse" width="120" />
</p>

<h1 align="center">Melofuse</h1>

<p align="center">
  <a href="README.md">English</a> · <strong>Español</strong>
</p>

<p align="center">
  Fusiona la música que te gusta en nuevas playlists.
</p>

<p align="center">
  Melofuse es un creador de playlists para Spotify, independiente, que parte de la música que te gusta. Mezcla artistas o géneros, descubre música relacionada a partir de artistas o canciones, o describe lo que quieres escuchar. Primero ves una Fuselist (canciones que puedes escuchar y editar) y nada se convierte en una playlist de Spotify hasta que la guardas.
</p>

<p align="center">
  <a href="https://melofuse.app/?lang=es"><strong>Visitar Melofuse →</strong></a>
</p>

<p align="center">
  Para crear playlists en la aplicación publicada se necesita una cuenta de Spotify autorizada.
</p>

<p align="center">
  <a href="https://github.com/camilasabino/melofuse/actions/workflows/ci.yml">
    <img alt="CI" src="https://github.com/camilasabino/melofuse/actions/workflows/ci.yml/badge.svg" />
  </a>
  <a href="https://app.codecov.io/gh/camilasabino/melofuse">
    <img alt="Cobertura global" src="https://codecov.io/gh/camilasabino/melofuse/branch/main/graph/badge.svg" />
  </a>
</p>

<p align="center">
  <a href="https://app.codecov.io/gh/camilasabino/melofuse/flags">
    <img alt="Cobertura de la API" src="https://img.shields.io/codecov/c/github/camilasabino/melofuse/main?flag=api&label=API" />
  </a>
  <a href="https://app.codecov.io/gh/camilasabino/melofuse/flags">
    <img alt="Cobertura web" src="https://img.shields.io/codecov/c/github/camilasabino/melofuse/main?flag=web&label=Web" />
  </a>
  <a href="https://app.codecov.io/gh/camilasabino/melofuse/flags">
    <img alt="Cobertura del servicio de IA" src="https://img.shields.io/codecov/c/github/camilasabino/melofuse/main?flag=ai&label=AI" />
  </a>
  <a href="https://app.codecov.io/gh/camilasabino/melofuse/flags">
    <img alt="Cobertura de los contratos" src="https://img.shields.io/codecov/c/github/camilasabino/melofuse/main?flag=contracts&label=Contracts" />
  </a>
</p>

<p align="center">
  <a href="docs/media/landing.es.webp">
    <img src="docs/media/landing.es.webp" alt="Página de inicio de Melofuse: un cassette naranja con el texto «Fusiona la música que te gusta en nuevas playlists», sobre el botón Conectar Spotify" width="900" />
  </a>
</p>

> Melofuse es un proyecto independiente. No está afiliado, respaldado ni
> patrocinado por Spotify AB, Last.fm, MusicBrainz ni Soundiiz. Todos los
> nombres de productos pertenecen a sus respectivos titulares.

## Qué hace

Melofuse arma playlists a partir de música que ya conoces. Combina el catálogo
de Spotify con los datos de descubrimiento de Last.fm, con tres formas de
empezar:

- **Mezclar**: mezcla hasta 12 artistas, o hasta 5 géneros de MusicBrainz. Un
  estado de ánimo puede elegir los géneros por ti.
- **Descubrir**: explora a partir de hasta cinco artistas o hasta cinco
  canciones.
- **Crear con IA**: describe la playlist en lenguaje natural, revisa lo que
  Melofuse entendió y créala.

Lo que creas tiene un nombre distinto en cada momento:

- **Fuselist**: las canciones que Melofuse reúne, antes de guardar nada. Puedes
  escucharla y editarla. Es temporal.
- **Playlist**: aquello en lo que se convierte en Spotify cuando la guardas.
- **Receta**: lo que Melofuse conserva en tu Biblioteca de una playlist que
  guardaste: los ajustes con los que se creó, no necesariamente sus canciones.

Los filtros acotan el resultado de Mezclar o Descubrir por década (el año de
lanzamiento que el catálogo informa para la versión de cada canción) y
excluyendo las versiones en vivo. La mezcla de géneros y Descubrir también
pueden filtrar por una región (una escena musical) o por voces femeninas,
ambas identificadas mediante las etiquetas de artista de Last.fm; los artistas
que eliges tú nunca se filtran con ellas.

Cada Fuselist sale de una receta tipada y versionada (puntos de partida,
filtros de resultados, preferencia de popularidad, orden y cantidad de
canciones), de modo que los ajustes de una playlist guardada se pueden revisar
y reutilizar más adelante.

### Acceso, modo invitado y modo Spotify

La configuración de la API decide qué funciones ofrece cada despliegue, y la
aplicación web se ajusta a lo que la API informa. Las funciones que dependen de
Spotify están restringidas a una lista de cuentas de Spotify permitidas, salvo
que el acceso anónimo se habilite de forma explícita. Crear con IA y la
transferencia en modo invitado tienen sus propios interruptores. Consulta
[`docs/deployment.md`](docs/deployment.md#21-spotify-access-containment).

| | Modo invitado (con el acceso anónimo habilitado) | Modo Spotify (cuenta autorizada) |
|---|---|---|
| Cuenta | Ninguna | Conectar Spotify |
| Mezclar, Descubrir, Crear con IA | Sí | Sí |
| Resultado | Fuselist (temporal) | Fuselist (temporal), que se guarda en Spotify como playlist privada solo cuando eliges Guardar en Spotify |
| Destino | Transferencia opcional a Spotify u otro servicio mediante [Soundiiz](https://soundiiz.com), cuando está habilitada | Guardado explícito, con el título que edites y una portada opcional de Melofuse |
| Biblioteca y Estadísticas | No | Sí. La Biblioteca lista tus recetas guardadas y no las reproduce |
| Quitar canciones de la Fuselist | Sí, antes de transferir | Sí, antes de Guardar en Spotify |
| Reproducción desde la Fuselist | No | Sí, antes de guardar y sin necesidad de hacerlo (ver abajo) |

En el modo Spotify puedes escuchar una Fuselist antes de decidir si la guardas,
de dos formas:

- **Escuchar aquí** reproduce las canciones en la página con el Spotify Embed
  oficial y sigue con la siguiente hasta que termina la Fuselist. El reproductor
  queda a la vista mientras te desplazas, con los botones de canción anterior y
  siguiente debajo. Si el navegador bloquea un inicio, puede pedir un toque
  más. Spotify decide qué se reproduce (canciones completas o fragmentos),
  según la sesión de Spotify del navegador y el plan de la cuenta.
- **Reproducir en un dispositivo** envía la reproducción a un dispositivo
  Spotify Connect. Requiere Spotify Premium y un dispositivo compatible con
  Spotify disponible.

No hay reproducción en el modo invitado ni desde la Biblioteca. Las playlists
guardadas se abren en Spotify.

## Crear con IA

El modelo solo interpreta lo que escribes. Un servicio FastAPI privado
convierte un pedido (y, una vez que existe una Fuselist, los pedidos de ajuste)
en una intención tipada que tú confirmas. Después, la lógica determinística de
Melofuse resuelve artistas y canciones contra Spotify y Last.fm, igual que
Mezclar y Descubrir. Los datos de Spotify, Last.fm y Soundiiz nunca llegan al
modelo, y el modelo no elige canciones. Detalles en
[`docs/engineering/ai-data-handling.md`](docs/engineering/ai-data-handling.md).

<p align="center">
  <a href="docs/media/create-with-ai-review.es.webp">
    <img src="docs/media/create-with-ai-review.es.webp" alt="Crear con IA: un pedido de 24 canciones de Gal Costa y Jorge Ben Jor junto a lo que Melofuse entendió, listo para crear" width="900" />
  </a>
</p>

## Recorrido del producto

<p align="center">
  <a href="docs/media/create-hub.es.webp"><img src="docs/media/create-hub.es.webp" alt="Inicio: Mezclar, Descubrir y Crear con IA como tres cassettes, sobre las playlists guardadas recientemente" width="49%" /></a>
  <a href="docs/media/mix-genres.es.webp"><img src="docs/media/mix-genres.es.webp" alt="Mezcla de géneros: los géneros principales y el selector por estado de ánimo, sobre los géneros elegidos como canales de una consola con un fader de canciones por género" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/media/mix-artists.es.webp"><img src="docs/media/mix-artists.es.webp" alt="Mezcla de artistas: Prince, Michael Jackson y Whitney Houston como canales de una consola, con artistas sugeridos debajo" width="49%" /></a>
  <a href="docs/media/discover-artists.es.webp"><img src="docs/media/discover-artists.es.webp" alt="Descubrir a partir de dos artistas, con los faders de cantidad de canciones y límite de artistas y las opciones avanzadas de orden y filtros abiertas" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/media/generation-progress.es.webp"><img src="docs/media/generation-progress.es.webp" alt="Una playlist creándose: la cinta pasa entre dos carretes, con el progreso y los artistas elegidos" width="49%" /></a>
  <a href="docs/media/playlist-playback.es.webp"><img src="docs/media/playlist-playback.es.webp" alt="Fuselist de una mezcla de artistas con el reproductor de Spotify, Guardar en Spotify y las canciones divididas en Lado A y Lado B" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/media/library.es.webp"><img src="docs/media/library.es.webp" alt="Biblioteca: recetas guardadas con sus portadas de cassette, listas para reutilizar" width="49%" /></a>
  <a href="docs/media/stats.es.webp"><img src="docs/media/stats.es.webp" alt="Estadísticas: los artistas y géneros de los que más partes" width="49%" /></a>
</p>
<p align="center">
  <a href="docs/media/create-hub.mobile.es.webp"><img src="docs/media/create-hub.mobile.es.webp" alt="La pantalla de inicio en un teléfono, con Mezclar, Descubrir y Crear con IA" width="30%" /></a>
  <a href="docs/media/playlist-playback.mobile.es.webp"><img src="docs/media/playlist-playback.mobile.es.webp" alt="Una Fuselist en un teléfono, con el reproductor, el Lado A y Guardar en Spotify" width="30%" /></a>
</p>

Las capturas del recorrido muestran el modo Spotify en la aplicación publicada
(cuentas permitidas), con ejemplos reales del catálogo en Mezclar, Descubrir y
Crear con IA. Cómo se producen se explica en
[`docs/media/`](docs/media/README.md).

## Arquitectura

```mermaid
flowchart TD
    Browser["Navegador<br/>SPA de React en Cloudflare"] -->|"REST, NDJSON, cookie HTTP-only"| API["API NestJS<br/>único backend público"]
    API --> Spotify["Spotify Web API"]
    API --> LastFm["API de Last.fm"]
    API --> Soundiiz["Soundiiz"]
    API --> PG[("PostgreSQL<br/>cuentas, Biblioteca, Estadísticas")]
    API --> Redis[("Redis<br/>caché, límites de uso, sesiones de IA")]
    API -->|"red privada, bearer token"| AI["Servicio de IA en FastAPI<br/>privado, sin estado"]
    AI --> Model["Proveedor de modelos configurado<br/>(hoy OpenAI)"]
```

- El navegador solo habla con la API NestJS. El servicio de IA no tiene dominio
  público, y su bearer token y la clave del proveedor de modelos nunca llegan
  al navegador.
- El servicio de IA recibe solo texto escrito por el usuario y estado
  estructurado apto para IA. Nunca recibe datos, IDs, URLs ni tokens de los
  proveedores, y nunca llama a Spotify, Last.fm ni Soundiiz.
- Mezclar, Descubrir, la publicación y la transferencia no dependen del
  servicio de IA, así que siguen funcionando cuando no está disponible o está
  deshabilitado.
- La API sigue ports-and-adapters: `domain/` no tiene dependencias de framework
  ni de I/O, `application/` contiene los casos de uso e `infrastructure/`
  contiene los adaptadores de Spotify, Last.fm, Soundiiz, el servicio de IA,
  Redis y Prisma.
- `@melofuse/contracts` (Zod) es la fuente de verdad de las formas de request,
  response y error que comparten la API y la aplicación web, y del contrato del
  servicio de IA, que el lado Python replica.

## Estructura del repositorio

Monorepo de npm workspaces, más un servicio Python gestionado con `uv`:

```text
melofuse/
├── apps/
│   ├── api/          # API NestJS, schema y migraciones de Prisma
│   ├── web/          # SPA de React (Vite), e2e con Playwright
│   └── ai/           # servicio de IA privado en FastAPI (Python, uv; no es un workspace de npm)
├── packages/
│   └── contracts/    # schemas de Zod compartidos, tipos inferidos, contrato del servicio de IA
├── docs/             # runbook de despliegue, notas de ingeniería, marca y media
└── scripts/          # utilidades del ciclo de vida local (start, stop, restart, reset)
```

Cada aplicación tiene su propio README (en inglés):
[`apps/api`](apps/api/README.md), [`apps/web`](apps/web/README.md),
[`apps/ai`](apps/ai/README.md) y
[`packages/contracts`](packages/contracts/README.md).

## Stack técnico

| | |
|---|---|
| **Web** | React 19, Vite, TypeScript, React Router, TanStack Query, Zustand, Tailwind CSS, React Hook Form, Zod |
| **API** | NestJS 11, Express 5, Prisma, PostgreSQL, Redis (ioredis), Passport, Zod |
| **Servicio de IA** | Python 3.13, FastAPI, Pydantic, OpenAI SDK, uv, ruff, pytest |
| **Integraciones** | Spotify Web API, API de Last.fm, Soundiiz, OpenAI (solo a través del servicio de IA) |
| **Testing** | Jest, Vitest, Testing Library, Playwright, pytest |
| **Infraestructura** | Cloudflare Workers (web), Railway (API, servicio de IA, PostgreSQL, Redis), GitHub Actions |

## Desarrollo local

Requisitos: Node 22 (`.nvmrc` es la referencia para las shells locales, CI,
Cloudflare y Railpack; `engines.node` en `package.json` es `^22`), npm 10+,
Docker (PostgreSQL 18 y Redis 7 en local, igual que en CI; el PostgreSQL de
producción también es 18), una
[app de Spotify Developer](https://developer.spotify.com/dashboard) y una
[API key de Last.fm](https://www.last.fm/api/account/create). El servicio de IA
necesita además [uv](https://docs.astral.sh/uv/) y Python 3.13
(`apps/ai/.python-version`).

```bash
npm ci
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

La API lee `apps/api/.env` y, como alternativa, un `.env` en la raíz (ver el
`.env.example` de la raíz, que replica el de la API).

Define `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `LASTFM_API_KEY`,
`JWT_SECRET` y `SPOTIFY_TOKEN_ENCRYPTION_KEY` (`openssl rand -base64 32`) en
`apps/api/.env`; la API no arranca sin la clave. Cada llamada a Last.fm
requiere una suscripción Last.fm Pro activa en la cuenta propietaria de
`LASTFM_API_KEY` (ver `docs/deployment.md`). Usa
`http://127.0.0.1:3000/api/auth/spotify/callback` como redirect URI: Spotify
rechaza `localhost` y los orígenes tienen que coincidir exactamente. Los scopes
están en `SPOTIFY_SCOPES`, en `apps/api/.env.example`.

```bash
npm run infra:start
npm run db:generate && npm run db:migrate
npm run dev:api    # http://127.0.0.1:3000
npm run dev:web    # http://127.0.0.1:5173
```

PostgreSQL y Redis escuchan solo en `127.0.0.1`. Son un proyecto de Compose
local **compartido** (`name: melofuse`) que reutilizan todos los Git worktrees;
ver [Postgres/Redis locales compartidos](#postgresredis-locales-compartidos).
Compose usa el volumen `melofuse_pg18_data` (nombre en Docker:
`melofuse_melofuse_pg18_data`), montado en `/var/lib/postgresql` porque la
imagen oficial de PostgreSQL 18 guarda el cluster en
`/var/lib/postgresql/18/docker`.

También puedes usar `npm run start` para levantar todo en local con un solo
comando (logs en `.melofuse/logs/`). Ese comando reutiliza la infraestructura
compartida y aplica las migraciones que ya están en el repositorio
(`prisma migrate deploy`). Para crear una migración nueva se sigue usando
`npm run db:migrate` (`prisma migrate dev`).

Las funciones que dependen de Spotify vienen cerradas por defecto. Define
`SPOTIFY_ALLOWED_USER_IDS` en `apps/api/.env` con tu ID de usuario de Spotify,
o `GUEST_SPOTIFY_ACCESS_ENABLED=true` para usar el modo invitado en local.

### Servicio de IA (opcional)

Mezclar y Descubrir funcionan sin él. Los builds de desarrollo muestran Crear
con IA en `/create/ai`; si no hay un servicio accesible, indica que la IA no
está disponible.

```bash
cp apps/ai/.env.example apps/ai/.env   # then use the same AI_SERVICE_TOKEN as apps/api/.env
npm run ai:sync
npm run dev:ai                         # http://127.0.0.1:8000/health
```

Define `AI_SERVICE_URL` y `AI_SERVICE_TOKEN` en `apps/api/.env` para que la API
pueda alcanzarlo. `AI_PROVIDER` no tiene valor por defecto: usa `disabled` para
dejar la interpretación deshabilitada, o un proveedor real (hoy `openai`) con
`AI_MODEL` y `AI_PROVIDER_API_KEY` (que solo lee el servicio de IA). Con un
proveedor real, cada pedido de interpretación o ajuste es una llamada paga al
modelo. `npm run start` también levanta el servicio cuando `uv` y
`apps/ai/.env` están presentes.

Los tests automatizados, el lint y CI usan fakes y nunca llaman a un modelo
real. Las evals con modelos reales son manuales y requieren un opt-in explícito
(ver [`apps/ai/README.md`](apps/ai/README.md)). No pongas secretos de
producción en un `.env` local.

Los builds de producción muestran Crear con IA solo cuando
`VITE_AI_CREATION_ENABLED=true` está definido al compilar.

### Postgres/Redis locales compartidos

Postgres y Redis son infraestructura de desarrollo compartida por todos los Git
worktrees de Melofuse. Los procesos de la aplicación (API, Web, IA) son propios
de cada worktree, bajo `.melofuse/`; los contenedores y volúmenes no.

| Elemento | Identidad |
|---|---|
| Proyecto de Compose | `melofuse` (`name:` de primer nivel en `docker-compose.yml`, forzado además con `-p`) |
| Volumen de Postgres | `melofuse_melofuse_pg18_data` |
| Volumen de Redis | `melofuse_melofuse_redis_data` |
| Puertos del host | `127.0.0.1:5432`, `127.0.0.1:6379` |

| Comando | Comportamiento |
|---|---|
| `npm run start` / `restart` | Levanta o reutiliza la infraestructura compartida y después la app de este worktree |
| `npm run stop` | Detiene solo la app de este worktree; Postgres y Redis siguen corriendo |
| `npm run stop:all` | Detiene la app y la infraestructura compartida (conserva los volúmenes) |
| `npm run infra:start` | Levanta o reutiliza solo Postgres y Redis |
| `npm run infra:stop` | Detiene la infraestructura compartida sin borrar volúmenes |
| `npm run infra:status` | Contenedores, volúmenes fijados y volúmenes sobrantes de worktrees |
| `npm run docker:up` / `docker:down` | Alias de `infra:start` / `infra:stop` |

**Flujo con worktrees:** ejecuta los comandos de ciclo de vida desde cualquier
worktree que incluya este archivo de Compose. Todos apuntan al mismo proyecto.
No levantes dos stacks de la app a la vez en los puertos por defecto: antes usa
`npm run stop` en el otro worktree (o cambia los puertos solo si también
reconfiguras Nest, Vite y CORS).

Si `npm run infra:status` muestra volúmenes sobrantes con nombres como
`melofuse-<worktree>_melofuse_pg18_data`, el proyecto compartido no los usa.
Bórralos solo cuando ya no necesites esos datos:

```bash
docker volume rm melofuse-m9_melofuse_pg18_data   # example; confirm the name first
```

**Límites de compartir:** las ramas con migraciones de Prisma distintas
comparten una base de datos. Migra desde el worktree que vayas a ejecutar y
cuenta con que otras ramas necesiten migrar o resetear cuando los schemas
diverjan. Las entradas de caché en Redis pueden ser incompatibles entre
versiones; si el comportamiento parece desactualizado al cambiar de rama, vacía
o recrea solo el volumen de Redis después de confirmar su nombre, o confía en
la expiración por TTL. `npm run reset` pide confirmación antes de borrar los
volúmenes **compartidos** de Postgres y Redis de todos los worktrees: trátalo
como una operación sobre todo el Melofuse local, no sobre una rama. Las shells
no interactivas abortan salvo que pases `npm run reset -- --yes`
deliberadamente. CI sigue usando contenedores de servicio descartables de
GitHub Actions y nunca toca estos volúmenes de Docker.

## Comandos

```bash
npm run build        # build contracts, API, and web
npm test             # contract, API, and web tests
npm run test:e2e     # Playwright browser suite (mocked API)
npm run test:scripts # CI gate and runtime-pin checks
npm run lint         # ESLint + oxlint
npm run format:check # Prettier (API)
npm run test:ai      # AI service tests (pytest)
npm run lint:ai      # AI service lint + format check (ruff)
npm run test:cov     # coverage for contracts, API, web, and AI
```

Los commits siguen [Conventional Commits](https://www.conventionalcommits.org/)
(`feat:`, `fix:`, `docs:`, …), verificados por Husky y commitlint en
`commit-msg` y de nuevo en `pre-push` para los commits que se suben.
`pre-commit` ejecuta el lint. Los archivos en staging bajo `apps/ai` pasan
además por ruff.

## Testing y calidad

Jest (API), Vitest (web y contratos), pytest (servicio de IA) y una suite de
Playwright que simula la propia API de Melofuse en el límite del navegador, de
modo que ningún test llama a Spotify, Last.fm, Soundiiz ni OpenAI. CI ejecuta
la validación de la IaC de Railway, las comprobaciones de scripts para el gate
agregado y las versiones de runtime, el formato, el lint, cada suite de tests
(incluido el servicio de IA), un build completo y la suite e2e en cada pull
request y en `main`, y después un gate agregado `CI` que rechaza jobs
fallidos, cancelados, ausentes u omitidos de forma inesperada. Los mensajes de
commit se revisan en los pull requests. SonarCloud no forma parte del pipeline.

`npm run test:cov` (o `test:cov:contracts`, `test:cov:api`, `test:cov:web` y
`test:cov:ai`) ejecuta esas mismas suites simuladas con cobertura y escribe un
reporte HTML, ignorado por Git, además de LCOV y JSON en el directorio
`coverage/` de cada workspace. CI recoge ese reporte dentro de los jobs de
tests existentes, después del comando de cobertura, publica los totales en el
resumen del job y conserva el artefacto durante 7 días. Si falla la
preparación, se omiten esos pasos; una suite que falla igual publica el reporte
que se haya escrito; una suite que pasa sin resumen hace fallar el job. Cuando
el comando de cobertura termina bien, CI también sube ese reporte a
[Codecov](https://app.codecov.io/gh/camilasabino/melofuse). La subida no
bloquea los merges. Las métricas se mantienen por workspace; no se promedia nada
y todavía no se exige ningún porcentaje. Cómo leer los números y qué archivos
se excluyen está en
[`docs/engineering/code-conventions.md`](docs/engineering/code-conventions.md#test-coverage).

Dependabot abre cada mes pull requests de actualización de versiones para npm
(raíz del workspace), uv (`apps/ai`) y GitHub Actions, el primer día del mes a
las 06:00 de America/Argentina/Buenos_Aires. Donde el ecosistema admite
cooldowns por SemVer, una release espera 30 días si es major, 14 si es minor y
7 si es patch. GitHub Actions solo admite un cooldown general, así que toda
actualización de versión espera 7 días. Las actualizaciones de seguridad no
dependen de este calendario. Los paquetes con acoplamiento real de versiones
tienen su propio grupo, que abarca major, minor y patch (npm: React, Vitest,
Vite, Tailwind, el núcleo de NestJS y Jest; uv: OpenTelemetry, cuyos paquetes
core 1.x y beta 0.x se publican juntos). La CLI y el cliente de Prisma quedan
en su propio grupo solo para minor y patch. Los grupos específicos se listan
primero porque una dependencia entra en el primer grupo que la incluye; el
resto de las actualizaciones minor y patch cae en los grupos genéricos de
producción y desarrollo, y las major quedan por separado. Los patrones están en
`.github/dependabot.yml`. Las GitHub Actions se fijan a SHAs de commit
completos con un comentario de versión (`owner/action@<sha> # vX.Y.Z`) para que
Dependabot pueda seguir actualizándolas. No hay automerge, y las imágenes de
Compose (`postgres:18-alpine`, `redis:7-alpine`) no son un ecosistema de
Dependabot: un salto de major es una migración de runtime, y los tags flotantes
`*-alpine` no darían PRs de patch útiles. Revisa esas imágenes según la
política de runtime, no como PRs de dependencias rutinarias. Las
actualizaciones major de `@types/node` se ignoran hasta que haya una migración
del runtime de Node. La raíz, la API y la web dependen de
`@types/node@^22.12.0`, en la misma major que `.nvmrc` y `engines.node`. El
mínimo `22.12.0` coincide con el rango de peer de Vite. Las actualizaciones
major de `prisma` y `@prisma/client` se ignoran hasta una migración deliberada
a Prisma 7: el schema todavía declara el datasource de Prisma 6,
`url = env("DATABASE_URL")`, que Prisma 7 rechaza.

## Despliegue

Cloudflare Workers sirve la SPA. La API y el servicio de IA privado corren en
Railway, con PostgreSQL y Redis en su red privada. GitHub Actions ejecuta CI y
despliega la web cuando CI pasa en `main`; Railway despliega la API y el
servicio de IA con sus propios triggers de GitHub. La topología, las variables
de entorno, la IaC, los backups y el rollback están documentados en
[`docs/deployment.md`](docs/deployment.md).

## Seguridad y privacidad

- Reporta las vulnerabilidades en privado según
  [`SECURITY.md`](SECURITY.md).
- Los tokens de Spotify viven solo en PostgreSQL, cifrados con AES-256-GCM; el
  navegador tiene únicamente una cookie de sesión HTTP-only y `Secure`.
  Melofuse no guarda direcciones de email. Desconectar borra la cuenta y nunca
  toca las playlists de Spotify
  ([ciclo de OAuth](docs/deployment.md#23-spotify-oauth-lifecycle-and-security)).
- Las rutas de la API que dependen de Spotify se deniegan por defecto y se
  verifican en el servidor, antes de cualquier llamada a un proveedor o lectura
  de caché.
- Las sesiones de Crear con IA viven en Redis durante 30 minutos. Una sesión de
  invitado se abre solo con una clave de acceso aleatoria enviada en un header
  de la request, nunca en una URL.
- Los logs registran metadata (operación, resultado, duración, cantidades), no
  pedidos, nombres de canciones ni contenido de los proveedores. Los logs
  salientes redactan las credenciales.
- Un único formato de error normalizado para todas las respuestas de la API.
- La eliminación de la cuenta es self-service y borra de inmediato de
  PostgreSQL la cuenta, la Biblioteca y las Estadísticas.
- Consulta los [términos de uso](https://melofuse.app/terms), la
  [política de privacidad](https://melofuse.app/privacy) y
  [`docs/engineering/ai-data-handling.md`](docs/engineering/ai-data-handling.md).

## Documentación

La documentación técnica está en inglés.

| Documento | Para qué |
|---|---|
| [`apps/api/README.md`](apps/api/README.md), [`apps/web/README.md`](apps/web/README.md), [`apps/ai/README.md`](apps/ai/README.md), [`packages/contracts/README.md`](packages/contracts/README.md) | Trabajar dentro de un workspace |
| [`docs/engineering/code-conventions.md`](docs/engineering/code-conventions.md) | Convenciones de arquitectura y revisión |
| [`docs/engineering/ai-data-handling.md`](docs/engineering/ai-data-handling.md) | A dónde van los datos de IA y qué se registra |
| [`docs/deployment.md`](docs/deployment.md) | Runbook de producción |
| [`SECURITY.md`](SECURITY.md) | Reporte de vulnerabilidades |
| [`docs/media/README.md`](docs/media/README.md) | Mantenimiento de capturas y media |

## Servicios externos

Spotify Web API (catálogo, reproducción, publicación), API de Last.fm (datos de
descubrimiento), [Soundiiz](https://soundiiz.com) (transferencia de playlists
en modo invitado, cuando está habilitada) y OpenAI (interpretación de pedidos,
detrás del servicio de IA privado). Melofuse acredita a Spotify y Last.fm donde
sea que muestre sus datos, según los términos de cada proveedor.

## Enlaces con idioma

Melofuse abre en un idioma explícito con `?lang=es`, `?lang=en` o `?lang=pt`
(por ejemplo, `https://melofuse.app/?lang=es`).
Precedencia: `?lang=` válido > preferencia guardada > idioma del navegador >
inglés. Un `?lang=` válido se guarda como nueva preferencia; los valores
inválidos se ignoran.

## Estado

En producción y con mantenimiento activo. Las API internas y los contratos de
datos pueden seguir evolucionando.

## Licencia

Todos los derechos reservados. No se otorga ninguna licencia de código abierto
para reutilizar o redistribuir.

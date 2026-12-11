# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Consola de **solo lectura** sobre las finanzas del proyecto personal. Existe para que Claude Code pueda consultar los datos de la app de la Pi y dar feedback sobre la economía: la ejecuta por Bash y analiza lo que imprime. No lleva ningún modelo adentro.

Corre en dos lugares: en la máquina de trabajo y en la Pi, para consultar sin depender de la PC (por SSH sobre Tailscale, con Claude Code instalado allá). En la Pi no es un servicio ni va en el compose: es un clon de este repo en `~/personal-cli` que se actualiza con `git pull`, con Node 24 por mise y `PERSONAL_URL=http://localhost:8080` en su `.env`. La skill `finanzas` de la Pi es una copia de la del workspace con la ruta cambiada: si se edita una, hay que recopiarla.

El proyecto se escribe en español: código, comentarios, commits y documentación. La documentación general vive en `../documentacion/`; **`stack.md` es la fuente de verdad del stack** y tiene una sección para este repo (§5, "Consola de finanzas").

## Comandos

```bash
node src/index.ts --help          # los comandos de consulta
pnpm typecheck                    # tsc --noEmit
pnpm lint                         # biome check .
pnpm format                       # biome check --write .
pnpm test                         # vitest run
```

Node 24 y pnpm 11, fijados en `mise.toml` y `.nvmrc`. Las mismas restricciones de type stripping que `api/`: imports relativos con `.ts`, nada de enums ni namespaces, `import type` para los tipos.

## Reglas que no se negocian

- **Solo `GET`**, más el `POST /api/auth/login`. `cliente.ts` no expone otra cosa y no tiene que exponerla: que la IA no tenga con qué escribir es la garantía. Cargar o corregir movimientos se hace desde la web.
- **Se lee por la API, nunca el `.sqlite`.** El resumen, los porcentajes y la comparativa ya están en la API y probados; leer la base obligaría a replicarlos.
- **Cero dependencias de runtime.** `fetch`, `parseArgs` y `process.loadEnvFile` son nativos. Antes de sumar cualquier cosa, las cuatro preguntas de `stack.md` §7.
- **Los tipos se copian a mano** de `api/` (`tipos.ts`), igual que hace el front. Si una ruta cambia, el contrato es el README de la API.
- **Los montos llegan en centavos y siempre positivos**; el signo lo da `categoria.tipo` (RNF-D1). `--json` los deja así; la salida Markdown los pasa a pesos con signo.

## Estructura

- `index.ts` — `parseArgs` y despacho. Es el único que toma `new Date()`: lo de abajo recibe el instante.
- `config.ts` — lee `cli/.env` **por la ruta del archivo**, no del directorio actual: Claude Code la corre desde donde esté.
- `cliente.ts` — `fetch` con la cookie de sesión. La guarda en `~/.cache/personal-cli/sesion` (600, vale 30 días) y ante un 401 se re-loguea una vez.
- `comandos.ts` — cada comando pide lo suyo y devuelve texto.
- `meses.ts`, `tendencia.ts`, `formato.ts` — **puros, y son los que se testean** (`tests/` espeja `src/`).

`tendencia` es la única vista que la API no tiene: pide un `/resumen` por mes y `armarTendencia` los cruza. Dos cosas que fallan callado si se tocan de memoria:

- Una categoría que un mes no tuvo movimientos **cuenta como cero** en el promedio. Promediar solo los meses en que apareció la infla.
- **El mes en curso no entra en los promedios**: medio mes de gastos hace parecer que se gasta menos.

Con los fondos de ahorro (RF-F11) la tendencia lleva **dos tasas**: `tasaDeSobrante` (balance sobre ingresos, lo que antes se llamaba tasa de ahorro) y `tasaDeAhorro` (lo que fue de verdad a un fondo). No son lo mismo: el ahorro no es un egreso y no toca el balance, lo descuenta `disponible`. Los meses de antes de los fondos tienen ahorro 0 porque no se anotaba, no porque no hubiera.

## Commits

Sin trailer `Co-Authored-By` ni mención a Claude: el mensaje describe el cambio y nada más.

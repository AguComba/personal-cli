import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import type { Config } from './config.ts'
import { ErrorDeCli } from './errores.ts'

// El único lugar que habla con la API. **Solo hace GET** —más el login—: la CLI
// existe para que una IA lea, y que no tenga con qué escribir es la garantía,
// no una convención.
//
// La sesión es la misma cookie firmada que usa la web (`api/src/auth/`), que
// vale 30 días. Se guarda para no loguearse en cada comando: el freno de fuerza
// bruta de la API solo cuenta fallos, pero mandar la contraseña de más no gana
// nada.

const NOMBRE_COOKIE = 'sesion'

const ARCHIVO_SESION = join(
  process.env.XDG_CACHE_HOME || join(homedir(), '.cache'),
  'personal-cli',
  'sesion',
)

const leerSesionGuardada = (): string | null => {
  try {
    return readFileSync(ARCHIVO_SESION, 'utf8').trim() || null
  } catch {
    return null
  }
}

const guardarSesion = (cookie: string) => {
  mkdirSync(dirname(ARCHIVO_SESION), { recursive: true, mode: 0o700 })
  // 600: la cookie abre la app entera por 30 días, vale lo mismo que la contraseña.
  writeFileSync(ARCHIVO_SESION, cookie, { mode: 0o600 })
}

const conectar = async (url: string, init?: RequestInit): Promise<Response> => {
  try {
    return await fetch(url, init)
  } catch (error) {
    const causa = error instanceof Error && error.cause instanceof Error ? error.cause.message : ''
    throw new ErrorDeCli(
      `No se pudo conectar con ${new URL(url).origin}${causa ? ` (${causa})` : ''}. ¿Está prendida la Pi? Desde afuera de casa hace falta Tailscale.`,
    )
  }
}

const mensajeDeError = async (res: Response): Promise<string> => {
  const cuerpo = (await res.json().catch(() => null)) as { error?: unknown } | null
  return typeof cuerpo?.error === 'string' ? cuerpo.error : res.statusText
}

const loguearse = async ({ url, password }: Config): Promise<string> => {
  if (!password) {
    throw new ErrorDeCli('No hay sesión guardada y falta PERSONAL_PASSWORD para iniciar una.')
  }

  const res = await conectar(`${url}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password }),
  })

  if (res.status === 429) {
    const { reintentarEn } = (await res.json().catch(() => ({}))) as { reintentarEn?: number }
    throw new ErrorDeCli(
      `Demasiados intentos fallidos: el login está bloqueado${reintentarEn ? ` ${reintentarEn} s más` : ''}.`,
    )
  }
  if (res.status === 401) throw new ErrorDeCli('Contraseña incorrecta (PERSONAL_PASSWORD).')
  if (!res.ok)
    throw new ErrorDeCli(`El login falló con ${res.status}: ${await mensajeDeError(res)}`)

  const cookie = res.headers
    .getSetCookie()
    .map((linea) => linea.split(';')[0])
    .find((par) => par.startsWith(`${NOMBRE_COOKIE}=`))

  if (!cookie) throw new ErrorDeCli('El login respondió bien pero no devolvió la cookie de sesión.')

  guardarSesion(cookie)
  return cookie
}

export type Parametros = Record<string, string | number | boolean | undefined>

export type Cliente = {
  /** `ruta` es relativa a `/api/finanzas`: `'/resumen'`. */
  get: <T>(ruta: string, parametros?: Parametros) => Promise<T>
}

export const crearCliente = (config: Config): Cliente => {
  const guardada = leerSesionGuardada()

  // Una promesa y no la cookie: `tendencia` pide varios meses a la vez, y sin
  // sesión todos saldrían a loguearse por su cuenta.
  let sesion: Promise<string> | null = guardada ? Promise.resolve(guardada) : null

  const get = async <T>(ruta: string, parametros: Parametros = {}): Promise<T> => {
    const query = new URLSearchParams()
    for (const [clave, valor] of Object.entries(parametros)) {
      if (valor !== undefined) query.set(clave, String(valor))
    }

    const url = `${config.url}/api/finanzas${ruta}${query.size > 0 ? `?${query}` : ''}`

    // Un 401 con la cookie guardada es una sesión vencida o un SESSION_SECRET
    // rotado: se tira, se vuelve a entrar y se reintenta una sola vez.
    for (let intento = 0; intento < 2; intento++) {
      sesion ??= loguearse(config)
      const actual = sesion
      const res = await conectar(url, { headers: { cookie: await actual } })

      if (res.status === 401 && intento === 0) {
        if (sesion === actual) {
          sesion = null
          rmSync(ARCHIVO_SESION, { force: true })
        }
        continue
      }

      if (!res.ok) {
        throw new ErrorDeCli(
          `La API respondió ${res.status} a ${ruta}: ${await mensajeDeError(res)}`,
        )
      }

      return (await res.json()) as T
    }

    throw new ErrorDeCli('La API rechazó la sesión recién iniciada.')
  }

  return { get }
}

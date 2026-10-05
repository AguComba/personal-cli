import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ErrorDeCli } from './errores.ts'

// El `.env` se busca al lado del repo y no en el directorio actual: la CLI la
// corre Claude Code desde donde esté parado, no desde `cli/`.
export const ARCHIVO_ENV = fileURLToPath(new URL('../.env', import.meta.url))

export type Config = {
  /** Sin barra final: `http://192.168.0.34:8080`. */
  url: string
  /** Puede faltar mientras haya una sesión guardada que siga viva. */
  password: string | undefined
}

export const leerConfig = (): Config => {
  // Lo que ya está en el entorno gana: `loadEnvFile` no pisa variables.
  if (existsSync(ARCHIVO_ENV)) process.loadEnvFile(ARCHIVO_ENV)

  const url = process.env.PERSONAL_URL
  if (!url) {
    throw new ErrorDeCli(`Falta PERSONAL_URL. Copiar .env.example a ${ARCHIVO_ENV} y completarlo.`)
  }

  if (!URL.canParse(url)) throw new ErrorDeCli(`PERSONAL_URL no es una URL: ${url}`)

  return { url: url.replace(/\/+$/, ''), password: process.env.PERSONAL_PASSWORD || undefined }
}

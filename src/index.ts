#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { crearCliente } from './cliente.ts'
import * as comandos from './comandos.ts'
import { leerConfig } from './config.ts'
import { ErrorDeCli } from './errores.ts'
import { esMes, mesActual } from './meses.ts'

// La CLI de solo lectura sobre las finanzas de la app. Está pensada para que la
// corra Claude Code y analice lo que imprime, pero se lee igual de bien a mano.

const AYUDA = `Uso: node cli/src/index.ts <comando> [opciones]

Comandos (todos de solo lectura):
  resumen       Ingresos, egresos, balance y desglose por categoría de un mes
  comparativa   Cada categoría contra el mes anterior
  movimientos   Los movimientos de un mes, filtrables por cuenta y categoría
  tendencia     Balance, ahorro y categorías de los últimos N meses, con promedios
  ahorros       Los dólares ahorrados por fondo y cómo crecieron mes a mes
  cuentas       Las cuentas con su id (para --cuenta)
  categorias    Las categorías con su id (para --categoria)

Opciones:
  --mes YYYY-MM     Mes a consultar; en tendencia y ahorros, el último. Por defecto, el actual
  --meses N         Cuántos meses en tendencia (por defecto 6) y ahorros (12), máximo 24
  --cuenta ID       Filtro de movimientos
  --categoria ID    Filtro de movimientos
  --inactivas       En cuentas, incluir las desactivadas
  --json            La respuesta de la API tal cual (montos en centavos)
  -h, --help        Esta ayuda

Los montos en Markdown van en pesos y con signo: los egresos y los aportes a
ahorro, negativos. Los dólares de los ahorros van aparte, sin cotización.
Configuración en cli/.env (ver .env.example).`

const MESES_MAXIMOS = 24

const COMANDOS = [
  'resumen',
  'comparativa',
  'movimientos',
  'tendencia',
  'ahorros',
  'cuentas',
  'categorias',
]

const entero = (
  nombre: string,
  texto: string | undefined,
  { minimo = 1, maximo = Infinity } = {},
) => {
  if (texto === undefined) return undefined

  const numero = Number(texto)
  if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
    const rango = Number.isFinite(maximo) ? `entre ${minimo} y ${maximo}` : `desde ${minimo}`
    throw new ErrorDeCli(`--${nombre} tiene que ser un entero ${rango}: ${texto}`)
  }

  return numero
}

const ejecutar = async (argumentos: string[]): Promise<string> => {
  const { values: opciones, positionals } = parseArgs({
    args: argumentos,
    allowPositionals: true,
    options: {
      mes: { type: 'string' },
      meses: { type: 'string' },
      cuenta: { type: 'string' },
      categoria: { type: 'string' },
      inactivas: { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  })

  const [comando] = positionals
  if (!comando || opciones.help) return AYUDA

  // Antes de leer la configuración: un comando mal escrito no tiene por qué
  // terminar en "falta PERSONAL_URL".
  if (!COMANDOS.includes(comando))
    throw new ErrorDeCli(`Comando desconocido: ${comando}\n\n${AYUDA}`)

  if (opciones.mes !== undefined && !esMes(opciones.mes)) {
    throw new ErrorDeCli(`--mes tiene que ser YYYY-MM: ${opciones.mes}`)
  }

  // El instante se toma acá y una sola vez: lo que está abajo es puro.
  const enCurso = mesActual(new Date())
  const mes = opciones.mes ?? enCurso
  const salida = { json: opciones.json }

  const api = crearCliente(leerConfig())

  switch (comando) {
    case 'resumen':
      return comandos.resumen(api, mes, salida)
    case 'comparativa':
      return comandos.comparativa(api, mes, salida)
    case 'movimientos':
      return comandos.movimientos(
        api,
        {
          mes,
          cuenta: entero('cuenta', opciones.cuenta),
          categoria: entero('categoria', opciones.categoria),
        },
        salida,
      )
    case 'tendencia':
      return comandos.tendencia(
        api,
        {
          hasta: mes,
          meses: entero('meses', opciones.meses, { maximo: MESES_MAXIMOS }) ?? 6,
          mesEnCurso: enCurso,
        },
        salida,
      )
    case 'ahorros':
      return comandos.ahorros(
        api,
        {
          hasta: mes,
          // La API pide al menos dos meses: con uno no hay evolución que ver.
          meses: entero('meses', opciones.meses, { minimo: 2, maximo: MESES_MAXIMOS }) ?? 12,
        },
        salida,
      )
    case 'cuentas':
      return comandos.cuentas(api, opciones.inactivas, salida)
    case 'categorias':
      return comandos.categorias(api, salida)
    default:
      throw new ErrorDeCli(`Comando desconocido: ${comando}\n\n${AYUDA}`)
  }
}

try {
  console.log(await ejecutar(process.argv.slice(2)))
} catch (error) {
  // Los errores de `parseArgs` (una opción que no existe) también son del uso,
  // no bugs: se explican igual que los nuestros.
  const esDelUso =
    error instanceof ErrorDeCli ||
    (error instanceof TypeError &&
      'code' in error &&
      String(error.code).startsWith('ERR_PARSE_ARGS'))

  if (!esDelUso) throw error

  console.error((error as Error).message)
  process.exitCode = 1
}

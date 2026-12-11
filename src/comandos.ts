import type { Cliente } from './cliente.ts'
import {
  ahorrosMd,
  categoriasMd,
  comparativaMd,
  cuentasMd,
  movimientosMd,
  resumenMd,
  tendenciaMd,
} from './formato.ts'
import { ultimosMeses } from './meses.ts'
import { armarTendencia } from './tendencia.ts'
import type { Ahorros, Categoria, Comparativa, Cuenta, Movimiento, Resumen } from './tipos.ts'

// Cada comando pide lo suyo a la API y devuelve el texto a imprimir: Markdown,
// o con `json` lo que vino de la API tal cual (montos en centavos).

type Salida = { json: boolean }

const imprimible = <T>(datos: T, { json }: Salida, comoMd: (datos: T) => string) =>
  json ? JSON.stringify(datos, null, 2) : comoMd(datos)

export const resumen = async (api: Cliente, mes: string, salida: Salida) =>
  imprimible(await api.get<Resumen>('/resumen', { mes }), salida, resumenMd)

export const comparativa = async (api: Cliente, mes: string, salida: Salida) =>
  imprimible(await api.get<Comparativa>('/comparativa', { mes }), salida, comparativaMd)

export const movimientos = async (
  api: Cliente,
  filtros: { mes: string; cuenta?: number; categoria?: number },
  salida: Salida,
) =>
  imprimible(await api.get<Movimiento[]>('/movimientos', filtros), salida, (lista) =>
    movimientosMd(filtros.mes, lista),
  )

/** La API no tiene una vista de varios meses: se arma con un resumen por mes. */
export const tendencia = async (
  api: Cliente,
  { hasta, meses, mesEnCurso }: { hasta: string; meses: number; mesEnCurso: string },
  salida: Salida,
) => {
  const resumenes = await Promise.all(
    ultimosMeses(hasta, meses).map((mes) => api.get<Resumen>('/resumen', { mes })),
  )

  return imprimible(armarTendencia(resumenes, mesEnCurso), salida, tendenciaMd)
}

export const cuentas = async (api: Cliente, incluirInactivas: boolean, salida: Salida) =>
  imprimible(await api.get<Cuenta[]>('/cuentas', { incluirInactivas }), salida, cuentasMd)

export const categorias = async (api: Cliente, salida: Salida) =>
  imprimible(await api.get<Categoria[]>('/categorias'), salida, categoriasMd)

export const ahorros = async (
  api: Cliente,
  { hasta, meses }: { hasta: string; meses: number },
  salida: Salida,
) => imprimible(await api.get<Ahorros>('/ahorros', { hasta, meses }), salida, ahorrosMd)

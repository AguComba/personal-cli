// Lo que devuelven las rutas de `/api/finanzas`, copiado a mano de `api/`
// (`src/finanzas/resumen.ts` y `src/finanzas/datos.ts`). Los repos son
// independientes (alcance §3): el contrato es el README de la API.
//
// Los montos son **centavos, enteros y siempre positivos** (RNF-D1). El signo lo
// da `tipo`: un egreso de 5000 son -$ 50,00. La excepción es `reintegro`: plata
// que vuelve por un gasto, en la categoría de egreso que devuelve, que suma y
// resta del total de esa categoría. Por eso un total de egreso puede ser
// negativo: ese mes me devolvieron más de lo que gasté ahí.

export type TipoCategoria = 'ingreso' | 'egreso'
export type TipoCuenta = 'efectivo' | 'debito' | 'credito'

export type CategoriaDelResumen = {
  id: number
  nombre: string
  tipo: TipoCategoria
  color: string
  total: number
  /** Contra el total de su propio tipo, no contra la suma de todo. */
  porcentaje: number
}

export type Resumen = {
  mes: string
  ingresos: number
  egresos: number
  balance: number
  categorias: CategoriaDelResumen[]
}

export type CategoriaComparada = {
  id: number
  nombre: string
  tipo: TipoCategoria
  color: string
  actual: number
  anterior: number
  diferencia: number
  /** `null` cuando el mes anterior fue 0: no hay porcentaje sobre nada. */
  variacion: number | null
}

export type Comparativa = {
  mes: string
  mesAnterior: string
  categorias: CategoriaComparada[]
}

export type Movimiento = {
  id: number
  monto: number
  fecha: string
  descripcion: string | null
  reintegro: boolean
  cuenta: { id: number; nombre: string }
  categoria: { id: number; nombre: string; tipo: TipoCategoria; color: string }
}

export type Cuenta = {
  id: number
  nombre: string
  tipo: TipoCuenta
  activa: boolean
  movimientos: number
}

export type Categoria = {
  id: number
  nombre: string
  tipo: TipoCategoria
  color: string
  movimientos: number
}

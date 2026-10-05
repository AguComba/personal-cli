// Lo que devuelven las rutas de `/api/finanzas`, copiado a mano de `api/`
// (`src/finanzas/resumen.ts` y `src/finanzas/datos.ts`). Los repos son
// independientes (alcance §3): el contrato es el README de la API.
//
// Los montos son **centavos, enteros y siempre positivos** (RNF-D1). El signo lo
// da `tipo`: un egreso de 5000 son -$ 50,00.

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

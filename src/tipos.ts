// Lo que devuelven las rutas de `/api/finanzas`, copiado a mano de `api/`
// (`src/finanzas/resumen.ts` y `src/finanzas/datos.ts`). Los repos son
// independientes (alcance §3): el contrato es el README de la API.
//
// Los montos son **centavos, enteros y siempre positivos** (RNF-D1). El signo lo
// da `tipo`: un egreso de 5000 son -$ 50,00. La excepción es `reintegro`: plata
// que vuelve por un gasto, en la categoría de egreso que devuelve, que suma y
// resta del total de esa categoría. Por eso un total de egreso puede ser
// negativo: ese mes me devolvieron más de lo que gasté ahí.
//
// Una categoría de `ahorro` es un fondo: lo que va ahí sale de lo disponible
// pero no es un gasto, y no entra en `egresos` ni en `balance` (lo descuenta
// `disponible`). Sus movimientos llevan `dolares` (centavos de dólar) además de
// `monto` (los pesos que salieron); con `reintegro` son un retiro. Un monto 0 es
// un ingreso en dólares: dólares que ya estaban o intereses del fondo.

export type TipoCategoria = 'ingreso' | 'egreso' | 'ahorro'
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
  /** Ingresos menos egresos. No descuenta el ahorro. */
  balance: number
  /** Pesos que fueron a ahorro en el mes, netos de retiros. */
  ahorro: number
  /** Balance menos ahorro: lo que sobró y quedó a mano. */
  disponible: number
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
  /** Centavos de dólar. Solo en movimientos de ahorro; en el resto, `null`. */
  dolares: number | null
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

/** `GET /ahorros`: todo en centavos de dólar, sin cotización. */
export type Ahorros = {
  dolares: number
  fondos: {
    id: number
    nombre: string
    color: string
    dolares: number
    /** Centavos de peso por dólar, de los aportes con pesos. `null` sin ninguno. */
    dolarPromedio: number | null
  }[]
  meses: {
    mes: string
    /** Lo que entró al ahorro ese mes, neto de retiros. */
    aportado: number
    /** Lo que había al cierre del mes. */
    acumulado: number
  }[]
}

import type { Resumen, TipoCategoria } from './tipos.ts'

// La vista de varios meses que la API no tiene: la arma la CLI con un `Resumen`
// por mes. Es pura y se testea porque los promedios fallan callados — un mes sin
// una categoría que no cuenta como cero infla el promedio de esa categoría.

export type MesDeTendencia = {
  mes: string
  /** El mes en curso está incompleto y no entra en los promedios. */
  enCurso: boolean
  ingresos: number
  egresos: number
  balance: number
  ahorro: number
  disponible: number
  /** Qué parte de los ingresos sobró (balance): `null` sin ingresos, no `-Infinity`. */
  tasaDeSobrante: number | null
  /** Qué parte de los ingresos fue a un fondo de ahorro. `null` sin ingresos. */
  tasaDeAhorro: number | null
}

export type CategoriaDeTendencia = {
  id: number
  nombre: string
  tipo: TipoCategoria
  /** Un total por mes, alineado con `meses`. Cero donde no hubo movimientos. */
  totales: number[]
  /** En centavos enteros, sobre los meses cerrados. */
  promedio: number
}

export type Tendencia = {
  meses: MesDeTendencia[]
  promedioIngresos: number
  promedioEgresos: number
  categorias: CategoriaDeTendencia[]
}

const tasa = (parte: number, ingresos: number) =>
  ingresos > 0 ? Math.round((parte * 100) / ingresos) : null

/**
 * `resumenes` tiene que venir del mes más viejo al más nuevo.
 *
 * Los promedios son sobre los meses cerrados: medio mes de gastos tira el
 * promedio para abajo y hace parecer que se gasta menos de lo que se gasta. Si
 * el único mes es el en curso, se usa ese, que es mejor que dividir por cero.
 */
export const armarTendencia = (resumenes: Resumen[], mesEnCurso: string): Tendencia => {
  const cerrados = resumenes.filter((r) => r.mes !== mesEnCurso)
  const base = cerrados.length > 0 ? cerrados : resumenes
  const enBase = new Set(base.map((r) => r.mes))

  const promediar = (valores: number[]) =>
    valores.length > 0 ? Math.round(valores.reduce((a, b) => a + b, 0) / valores.length) : 0

  const porId = new Map<number, Omit<CategoriaDeTendencia, 'promedio'>>()

  resumenes.forEach((resumen, indice) => {
    for (const { id, nombre, tipo, total } of resumen.categorias) {
      const fila = porId.get(id) ?? { id, nombre, tipo, totales: resumenes.map(() => 0) }
      fila.totales[indice] = total
      porId.set(id, fila)
    }
  })

  const categorias = [...porId.values()]
    .map((fila) => ({
      ...fila,
      promedio: promediar(fila.totales.filter((_, i) => enBase.has(resumenes[i].mes))),
    }))
    // Los egresos primero: es donde se busca qué recortar. Después ingresos y
    // ahorro, en el orden en que vengan.
    .sort(
      (a, b) =>
        (a.tipo === b.tipo ? 0 : a.tipo === 'egreso' ? -1 : 1) ||
        b.promedio - a.promedio ||
        a.nombre.localeCompare(b.nombre),
    )

  return {
    meses: resumenes.map((r) => ({
      mes: r.mes,
      enCurso: r.mes === mesEnCurso,
      ingresos: r.ingresos,
      egresos: r.egresos,
      balance: r.balance,
      ahorro: r.ahorro,
      disponible: r.disponible,
      tasaDeSobrante: tasa(r.balance, r.ingresos),
      tasaDeAhorro: tasa(r.ahorro, r.ingresos),
    })),
    promedioIngresos: promediar(base.map((r) => r.ingresos)),
    promedioEgresos: promediar(base.map((r) => r.egresos)),
    categorias,
  }
}

import { describe, expect, it } from 'vitest'
import { armarTendencia } from '../src/tendencia.ts'
import type { CategoriaDelResumen, Resumen } from '../src/tipos.ts'

const categoria = (
  id: number,
  nombre: string,
  tipo: CategoriaDelResumen['tipo'],
  total: number,
): CategoriaDelResumen => ({ id, nombre, tipo, color: 'azul', total, porcentaje: 0 })

const resumen = (mes: string, categorias: CategoriaDelResumen[]): Resumen => {
  const sumar = (tipo: string) =>
    categorias.filter((c) => c.tipo === tipo).reduce((suma, c) => suma + c.total, 0)
  const ingresos = sumar('ingreso')
  const egresos = sumar('egreso')
  const ahorro = sumar('ahorro')
  const balance = ingresos - egresos

  return { mes, ingresos, egresos, balance, ahorro, disponible: balance - ahorro, categorias }
}

const sueldo = (total: number) => categoria(1, 'Sueldo', 'ingreso', total)
const super_ = (total: number) => categoria(2, 'Súper', 'egreso', total)
const salidas = (total: number) => categoria(3, 'Salidas', 'egreso', total)

describe('armarTendencia', () => {
  it('cuenta como cero el mes en que una categoría no tuvo movimientos', () => {
    const t = armarTendencia(
      [
        resumen('2026-07', [sueldo(100_000_00), salidas(30_000_00)]),
        resumen('2026-08', [sueldo(100_000_00)]),
      ],
      '2026-10',
    )

    const fila = t.categorias.find((c) => c.nombre === 'Salidas')
    expect(fila?.totales).toEqual([30_000_00, 0])
    // 15.000 y no 30.000: el mes sin salidas también es un mes.
    expect(fila?.promedio).toBe(15_000_00)
  })

  it('deja el mes en curso fuera de los promedios', () => {
    const t = armarTendencia(
      [resumen('2026-09', [super_(80_000_00)]), resumen('2026-10', [super_(10_000_00)])],
      '2026-10',
    )

    expect(t.categorias[0].promedio).toBe(80_000_00)
    expect(t.promedioEgresos).toBe(80_000_00)
    expect(t.meses.map((m) => m.enCurso)).toEqual([false, true])
  })

  it('si solo está el mes en curso, promedia ese', () => {
    const t = armarTendencia([resumen('2026-10', [super_(10_000_00)])], '2026-10')

    expect(t.promedioEgresos).toBe(10_000_00)
  })

  it('calcula lo que sobró sobre los ingresos, y sin ingresos lo deja en null', () => {
    const t = armarTendencia(
      [
        resumen('2026-08', [sueldo(100_000_00), super_(75_000_00)]),
        resumen('2026-09', [super_(5_000_00)]),
      ],
      '2026-10',
    )

    expect(t.meses.map((m) => m.tasaDeSobrante)).toEqual([25, null])
  })

  it('calcula la tasa de ahorro con lo que fue a un fondo, no con el balance', () => {
    const t = armarTendencia(
      [
        resumen('2026-08', [
          sueldo(100_000_00),
          super_(40_000_00),
          categoria(4, 'Dólares', 'ahorro', 50_000_00),
        ]),
      ],
      '2026-10',
    )

    expect(t.meses[0].tasaDeSobrante).toBe(60)
    expect(t.meses[0].tasaDeAhorro).toBe(50)
    expect(t.meses[0].disponible).toBe(10_000_00)
  })

  it('ordena egresos primero y, dentro de cada tipo, por promedio', () => {
    const t = armarTendencia(
      [resumen('2026-09', [sueldo(100_000_00), salidas(20_000_00), super_(60_000_00)])],
      '2026-10',
    )

    expect(t.categorias.map((c) => c.nombre)).toEqual(['Súper', 'Salidas', 'Sueldo'])
  })

  it('redondea el promedio a centavos enteros', () => {
    const t = armarTendencia(
      [
        resumen('2026-07', [super_(1)]),
        resumen('2026-08', [super_(1)]),
        resumen('2026-09', [super_(2)]),
      ],
      '2026-10',
    )

    expect(Number.isInteger(t.categorias[0].promedio)).toBe(true)
    expect(t.categorias[0].promedio).toBe(1)
  })
})

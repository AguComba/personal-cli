import { describe, expect, it } from 'vitest'
import { celda, movimientosMd } from '../src/formato.ts'
import type { Movimiento } from '../src/tipos.ts'

describe('celda', () => {
  it('escapa la barra que cortaría la tabla', () => expect(celda('a | b')).toBe('a \\| b'))
  it('junta los saltos de línea', () => expect(celda('uno\n  dos')).toBe('uno dos'))
})

describe('movimientosMd', () => {
  const movimiento = (tipo: 'ingreso' | 'egreso', reintegro = false): Movimiento => ({
    id: 1,
    monto: 1234_56,
    fecha: '2026-10-03',
    descripcion: null,
    reintegro,
    cuenta: { id: 1, nombre: 'Débito' },
    categoria: { id: 1, nombre: 'Súper', tipo, color: 'azul' },
  })

  it('dibuja el egreso negativo y el ingreso positivo', () => {
    expect(movimientosMd('2026-10', [movimiento('egreso')])).toMatch(/-\s?\$\s?1\.234,56/)
    expect(movimientosMd('2026-10', [movimiento('ingreso')])).not.toMatch(/-\s?\$/)
  })

  it('dibuja positivo y marcado un reintegro, aunque su categoría sea de egreso', () => {
    const md = movimientosMd('2026-10', [movimiento('egreso', true)])

    expect(md).not.toMatch(/-\s?\$/)
    expect(md).toContain('(reintegro)')
  })
})

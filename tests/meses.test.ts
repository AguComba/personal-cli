import { describe, expect, it } from 'vitest'
import { esMes, mesActual, mesAnterior, ultimosMeses } from '../src/meses.ts'

describe('mesActual', () => {
  it('toma el mes de Córdoba y no el de UTC', () => {
    // 22:30 del 31 de agosto en Córdoba: en UTC ya es 1 de septiembre.
    expect(mesActual(new Date('2026-09-01T01:30:00Z'))).toBe('2026-08')
  })

  it('cambia de mes a la medianoche de Córdoba', () => {
    expect(mesActual(new Date('2026-09-01T03:00:00Z'))).toBe('2026-09')
  })
})

describe('esMes', () => {
  it.each(['2026-01', '2026-12'])('acepta %s', (texto) => expect(esMes(texto)).toBe(true))

  it.each(['2026-13', '2026-00', '2026-1', '2026-01-15', ''])('rechaza "%s"', (texto) =>
    expect(esMes(texto)).toBe(false),
  )
})

describe('mesAnterior', () => {
  it('cruza el año', () => expect(mesAnterior('2026-01')).toBe('2025-12'))
  it('rellena con cero', () => expect(mesAnterior('2026-10')).toBe('2026-09'))
})

describe('ultimosMeses', () => {
  it('termina en el mes pedido, del más viejo al más nuevo', () => {
    expect(ultimosMeses('2026-02', 4)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })

  it('con uno devuelve solo ese', () => expect(ultimosMeses('2026-02', 1)).toEqual(['2026-02']))
})

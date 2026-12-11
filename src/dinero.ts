// Copia a mano de `formatearMonto` en `api/src/finanzas/dinero.ts`, que es la
// definición de la unidad y donde se testea. Acá solo hace falta mostrar.

const formateador = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })

/**
 * Centavos a pesos para mostrar. El signo no sale del monto —que siempre es
 * positivo— sino del tipo de la categoría, así que se pasa aparte.
 */
export const formatearMonto = (centavos: number, { signo = 1 }: { signo?: -1 | 1 } = {}): string =>
  // Sin el `|| 0` un cero con signo negativo se formatea como "-$ 0,00".
  formateador.format((signo * centavos) / 100 || 0)

const formateadorDeDolares = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD' })

/** Centavos de dólar, de un movimiento o un fondo de ahorro. */
export const formatearDolares = (centavos: number): string =>
  formateadorDeDolares.format(centavos / 100 || 0)

/** Un balance, que a diferencia de un monto sí puede ser negativo. */
export const formatearBalance = (centavos: number): string =>
  formateador.format(centavos / 100 || 0)

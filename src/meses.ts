// Los meses `YYYY-MM` con los que se le pregunta a la API.
//
// La misma regla que `api/src/dominio/fechas.ts`: el instante entra **como
// parámetro**, nunca `new Date()` adentro. A las 22:30 del 31 de agosto en
// Córdoba, UTC ya está en septiembre, y es justo el caso que hay que poder probar.

const ZONA = 'America/Argentina/Cordoba'

const enZona = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
})

/** El mes en curso en Córdoba. */
export const mesActual = (instante: Date): string => {
  const partes = new Map(enZona.formatToParts(instante).map(({ type, value }) => [type, value]))

  return `${partes.get('year')}-${partes.get('month')}`
}

/** Lo mismo que valida `mesSchema` en la API: sin esto, un 400 poco claro. */
export const esMes = (texto: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(texto)

/** El mes anterior, cruzando el año. */
export const mesAnterior = (mes: string): string => {
  const anio = Number(mes.slice(0, 4))
  const numero = Number(mes.slice(5, 7))

  return numero === 1 ? `${anio - 1}-12` : `${anio}-${String(numero - 1).padStart(2, '0')}`
}

/** Los `cantidad` meses que terminan en `hasta`, del más viejo al más nuevo. */
export const ultimosMeses = (hasta: string, cantidad: number): string[] => {
  const meses = [hasta]
  while (meses.length < cantidad) meses.unshift(mesAnterior(meses[0]))

  return meses
}

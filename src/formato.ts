import { formatearBalance, formatearMonto } from './dinero.ts'
import type { Tendencia } from './tendencia.ts'
import type { Categoria, Comparativa, Cuenta, Movimiento, Resumen, TipoCategoria } from './tipos.ts'

// La salida por defecto es Markdown: la lee un modelo y la lee una persona, y
// las dos cosas entienden una tabla. Los montos ya van en pesos y con signo,
// para que nadie tenga que acordarse de dividir por cien ni de mirar el tipo.
// Con `--json` se saltea todo esto y sale lo de la API tal cual.
//
// Todo es puro: entra lo que devolvió la API y sale texto.

const signoDe = (tipo: TipoCategoria) => (tipo === 'egreso' ? -1 : 1)

/** Lo que haga falta para que un texto libre no rompa una celda. */
export const celda = (texto: string): string =>
  texto
    .replaceAll('\\', '\\\\')
    .replaceAll('|', '\\|')
    .replace(/\s*\n\s*/g, ' ')

export const tabla = (encabezados: string[], filas: string[][]): string =>
  [
    `| ${encabezados.join(' | ')} |`,
    `| ${encabezados.map(() => '---').join(' | ')} |`,
    ...filas.map((fila) => `| ${fila.join(' | ')} |`),
  ].join('\n')

const porcentaje = (valor: number | null) =>
  valor === null ? 's/d' : `${valor > 0 ? '+' : ''}${valor}%`

export const resumenMd = (r: Resumen): string => {
  const partes = [
    `# Resumen de ${r.mes}`,
    tabla(
      ['Ingresos', 'Egresos', 'Balance'],
      [
        [
          formatearMonto(r.ingresos),
          formatearMonto(r.egresos, { signo: -1 }),
          formatearBalance(r.balance),
        ],
      ],
    ),
  ]

  for (const tipo of ['egreso', 'ingreso'] as const) {
    const filas = r.categorias.filter((c) => c.tipo === tipo)
    if (filas.length === 0) continue

    partes.push(
      `## ${tipo === 'egreso' ? 'Egresos' : 'Ingresos'} por categoría`,
      tabla(
        ['Categoría', 'Total', `% de los ${tipo}s`],
        filas.map((c) => [
          celda(c.nombre),
          // Un egreso negativo es un reintegro mayor que lo gastado ese mes:
          // con el signo del tipo saldría "$ X" a secas, igual que un ingreso.
          `${formatearMonto(c.total, { signo: signoDe(tipo) })}${tipo === 'egreso' && c.total < 0 ? ' (a favor)' : ''}`,
          `${c.porcentaje}%`,
        ]),
      ),
    )
  }

  if (r.categorias.length === 0) partes.push('Sin movimientos en el mes.')

  return partes.join('\n\n')
}

export const comparativaMd = (c: Comparativa): string => {
  if (c.categorias.length === 0)
    return `# ${c.mes} contra ${c.mesAnterior}\n\nSin movimientos en ninguno de los dos meses.`

  return [
    `# ${c.mes} contra ${c.mesAnterior}`,
    'Ordenado por cuánto se movió cada categoría, para arriba o para abajo. "s/d" es que el mes anterior no tuvo nada.',
    tabla(
      ['Categoría', 'Tipo', c.mes, c.mesAnterior, 'Diferencia', 'Variación'],
      c.categorias.map((fila) => [
        celda(fila.nombre),
        fila.tipo,
        formatearMonto(fila.actual),
        formatearMonto(fila.anterior),
        formatearBalance(fila.diferencia),
        porcentaje(fila.variacion),
      ]),
    ),
  ].join('\n\n')
}

export const movimientosMd = (mes: string, movimientos: Movimiento[]): string => {
  if (movimientos.length === 0) return `# Movimientos de ${mes}\n\nNinguno con esos filtros.`

  return [
    `# Movimientos de ${mes} (${movimientos.length})`,
    tabla(
      ['Fecha', 'Categoría', 'Cuenta', 'Monto', 'Descripción'],
      movimientos.map((m) => [
        m.fecha,
        celda(m.categoria.nombre),
        celda(m.cuenta.nombre),
        formatearMonto(m.monto, { signo: m.reintegro ? 1 : signoDe(m.categoria.tipo) }),
        celda(`${m.reintegro ? '(reintegro) ' : ''}${m.descripcion ?? ''}`.trim()),
      ]),
    ),
  ].join('\n\n')
}

export const tendenciaMd = (t: Tendencia): string => {
  const encabezadoMes = (m: Tendencia['meses'][number]) =>
    m.enCurso ? `${m.mes} (en curso)` : m.mes
  const meses = t.meses.map(encabezadoMes)
  const hayEnCurso = t.meses.some((m) => m.enCurso) && t.meses.length > 1

  return [
    `# Tendencia de ${t.meses[0].mes} a ${t.meses[t.meses.length - 1].mes}`,
    hayEnCurso
      ? 'El mes en curso está incompleto: se muestra, pero no entra en los promedios.'
      : '',
    '## Balance por mes',
    tabla(
      ['Mes', 'Ingresos', 'Egresos', 'Balance', 'Ahorro'],
      t.meses.map((m) => [
        encabezadoMes(m),
        formatearMonto(m.ingresos),
        formatearMonto(m.egresos, { signo: -1 }),
        formatearBalance(m.balance),
        m.tasaDeAhorro === null ? 's/d' : `${m.tasaDeAhorro}%`,
      ]),
    ),
    `Promedio mensual: ingresos ${formatearMonto(t.promedioIngresos)}, egresos ${formatearMonto(t.promedioEgresos, { signo: -1 })}.`,
    '## Por categoría',
    t.categorias.length === 0
      ? 'Sin movimientos en el período.'
      : tabla(
          ['Categoría', 'Tipo', ...meses, 'Promedio'],
          t.categorias.map((c) => [
            celda(c.nombre),
            c.tipo,
            ...c.totales.map((total) => formatearMonto(total)),
            formatearMonto(c.promedio),
          ]),
        ),
  ]
    .filter((parte) => parte !== '')
    .join('\n\n')
}

export const cuentasMd = (cuentas: Cuenta[]): string =>
  [
    '# Cuentas',
    tabla(
      ['Id', 'Nombre', 'Tipo', 'Activa', 'Movimientos'],
      cuentas.map((c) => [
        String(c.id),
        celda(c.nombre),
        c.tipo,
        c.activa ? 'sí' : 'no',
        String(c.movimientos),
      ]),
    ),
  ].join('\n\n')

export const categoriasMd = (categorias: Categoria[]): string =>
  [
    '# Categorías',
    tabla(
      ['Id', 'Nombre', 'Tipo', 'Movimientos'],
      categorias.map((c) => [String(c.id), celda(c.nombre), c.tipo, String(c.movimientos)]),
    ),
  ].join('\n\n')

import { formatearBalance, formatearDolares, formatearMonto } from './dinero.ts'
import type { Tendencia } from './tendencia.ts'
import type {
  Ahorros,
  Categoria,
  Comparativa,
  Cuenta,
  Movimiento,
  Resumen,
  TipoCategoria,
} from './tipos.ts'

// La salida por defecto es Markdown: la lee un modelo y la lee una persona, y
// las dos cosas entienden una tabla. Los montos ya van en pesos y con signo,
// para que nadie tenga que acordarse de dividir por cien ni de mirar el tipo.
// Con `--json` se saltea todo esto y sale lo de la API tal cual.
//
// Todo es puro: entra lo que devolvió la API y sale texto.

// Un aporte a ahorro resta como un egreso: son pesos que dejan de estar a mano.
const signoDe = (tipo: TipoCategoria) => (tipo === 'ingreso' ? 1 : -1)

const DESGLOSE: Record<TipoCategoria, { titulo: string; porcentaje: string }> = {
  egreso: { titulo: 'Egresos por categoría', porcentaje: '% de los egresos' },
  ingreso: { titulo: 'Ingresos por categoría', porcentaje: '% de los ingresos' },
  ahorro: { titulo: 'Ahorro por fondo', porcentaje: '% del ahorro' },
}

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
      ['Ingresos', 'Egresos', 'Balance', 'Ahorro', 'Disponible'],
      [
        [
          formatearMonto(r.ingresos),
          formatearMonto(r.egresos, { signo: -1 }),
          formatearBalance(r.balance),
          formatearBalance(r.ahorro),
          formatearBalance(r.disponible),
        ],
      ],
    ),
    'Balance = ingresos - egresos. El ahorro no es un egreso: lo descuenta Disponible.',
  ]

  for (const tipo of ['egreso', 'ingreso', 'ahorro'] as const) {
    const filas = r.categorias.filter((c) => c.tipo === tipo)
    if (filas.length === 0) continue

    partes.push(
      `## ${DESGLOSE[tipo].titulo}`,
      tabla(
        ['Categoría', 'Total', DESGLOSE[tipo].porcentaje],
        filas.map((c) => [
          celda(c.nombre),
          // Un egreso negativo es un reintegro mayor que lo gastado ese mes:
          // con el signo del tipo saldría "$ X" a secas, igual que un ingreso.
          // En un fondo, que se retiró más de lo que se puso.
          `${formatearMonto(c.total, { signo: signoDe(tipo) })}${c.total < 0 ? (tipo === 'egreso' ? ' (a favor)' : tipo === 'ahorro' ? ' (retiro)' : '') : ''}`,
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

/** Los pesos con su signo y, en un movimiento de ahorro, los dólares. */
const montoDeMovimiento = (m: Movimiento) => {
  const pesos = formatearMonto(m.monto, { signo: m.reintegro ? 1 : signoDe(m.categoria.tipo) })

  return m.dolares === null ? pesos : `${pesos} (${formatearDolares(m.dolares)})`
}

const marcaDeMovimiento = ({ categoria, reintegro, monto }: Movimiento) => {
  if (categoria.tipo === 'ahorro') {
    if (reintegro) return '(retiro) '
    return monto === 0 ? '(ingreso en dólares) ' : '(aporte) '
  }

  return reintegro ? '(reintegro) ' : ''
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
        montoDeMovimiento(m),
        celda(`${marcaDeMovimiento(m)}${m.descripcion ?? ''}`.trim()),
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
      ['Mes', 'Ingresos', 'Egresos', 'Balance', 'Sobró', 'Ahorrado', 'Disponible'],
      t.meses.map((m) => [
        encabezadoMes(m),
        formatearMonto(m.ingresos),
        formatearMonto(m.egresos, { signo: -1 }),
        formatearBalance(m.balance),
        tasaMd(m.tasaDeSobrante),
        `${formatearBalance(m.ahorro)} (${tasaMd(m.tasaDeAhorro)})`,
        formatearBalance(m.disponible),
      ]),
    ),
    'Sobró: balance sobre ingresos. Ahorrado: lo que fue a un fondo de ahorro, y su parte de los ingresos. Antes de que existieran los fondos, el ahorro no se anotaba.',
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

const tasaMd = (tasa: number | null) => (tasa === null ? 's/d' : `${tasa}%`)

export const ahorrosMd = (a: Ahorros): string => {
  if (a.fondos.length === 0)
    return '# Ahorros\n\nNo hay fondos de ahorro todavía (categorías de tipo ahorro).'

  return [
    `# Ahorros: ${formatearDolares(a.dolares)}`,
    'En dólares, sin cotización: cuántos hay, no cuánto valen hoy en pesos. El dólar promedio sale solo de los aportes con pesos (no de los ingresos en dólares).',
    tabla(
      ['Fondo', 'Dólares', 'Dólar promedio'],
      a.fondos.map((f) => [
        celda(f.nombre),
        formatearDolares(f.dolares),
        f.dolarPromedio === null ? 's/d' : formatearMonto(f.dolarPromedio),
      ]),
    ),
    '## Por mes',
    tabla(
      ['Mes', 'Aportado', 'Acumulado'],
      a.meses.map((m) => [m.mes, formatearDolares(m.aportado), formatearDolares(m.acumulado)]),
    ),
  ].join('\n\n')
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

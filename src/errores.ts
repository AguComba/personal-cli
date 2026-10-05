/**
 * Un error que se le explica a quien corrió el comando: sale por stderr, sin
 * stack trace y con código de salida 1. Cualquier otro error es un bug y sale
 * entero.
 */
export class ErrorDeCli extends Error {}

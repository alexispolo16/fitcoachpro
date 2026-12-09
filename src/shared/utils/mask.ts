/**
 * Filtros de escritura: limpian lo que el usuario teclea o pega para que el campo
 * nunca contenga caracteres que su validación va a rechazar después.
 * Las expresiones de validación (RE_*) se comparten con los esquemas de zod.
 */

/** Nombres de personas y lugares: letras (con tildes), espacios, punto, apóstrofe y guion. */
export const RE_NOMBRE = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u
/** Texto alfanumérico de una línea: letras, números, espacios y puntuación común. */
export const RE_TEXTO = /^[\p{L}\p{M}\p{N} .,;:()¡!¿?#%&/+'’"“”@°ª_–—-]+$/u
/** Igual que RE_TEXTO pero admite saltos de línea (descripciones). */
export const RE_PARRAFO = /^[\p{L}\p{M}\p{N} \n.,;:()¡!¿?#%&/+'’"“”@°ª_–—-]+$/u
/** Celular de Ecuador: 0991234567, 991234567, 593991234567 o +593991234567. */
export const RE_CELULAR = /^(\+?593|0)?9\d{8}$/

export type Mask = 'nombre' | 'texto' | 'parrafo' | 'telefono' | 'email' | 'entero' | 'decimal'

const NO_NOMBRE = /[^\p{L}\p{M} .'’-]/gu
const NO_TEXTO = /[^\p{L}\p{M}\p{N} .,;:()¡!¿?#%&/+'’"“”@°ª_–—-]/gu
const NO_PARRAFO = /[^\p{L}\p{M}\p{N} \n.,;:()¡!¿?#%&/+'’"“”@°ª_–—-]/gu

export function sanitize(mask: Mask, value: string): string {
  switch (mask) {
    case 'nombre':
      return value
        .replace(NO_NOMBRE, '')
        .replace(/ {2,}/g, ' ')
        .replace(/^[ .'’-]+/, '')
    case 'texto':
      return value.replace(NO_TEXTO, '').replace(/ {2,}/g, ' ').trimStart()
    case 'parrafo':
      return value
        .replace(NO_PARRAFO, '')
        .replace(/ {2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
    case 'telefono': {
      const digitos = value.replace(/\D/g, '')
      return (value.trimStart().startsWith('+') ? '+' : '') + digitos.slice(0, 12)
    }
    case 'email':
      return value.replace(/\s/g, '').toLowerCase()
    case 'entero':
      return value.replace(/\D/g, '')
    case 'decimal': {
      const limpio = value.replace(/[^\d.,]/g, '')
      const i = limpio.search(/[.,]/)
      return i < 0 ? limpio : limpio.slice(0, i + 1) + limpio.slice(i + 1).replace(/[.,]/g, '')
    }
  }
}

import { z } from 'zod'
import { RE_CELULAR, RE_NOMBRE, RE_PARRAFO, RE_TEXTO } from './mask'

/**
 * Convierte lo que llega de un campo en número. '' → undefined (campo vacío);
 * acepta coma o punto decimal; rechaza letras, notación científica, negativos e Infinity.
 */
export const aNumero = (v: unknown): unknown => {
  if (typeof v === 'number') return v
  if (typeof v !== 'string') return v
  const t = v.trim().replace(',', '.')
  if (t === '') return undefined
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN
}

const base = (label: string, min: number, max: number) =>
  z
    .number({
      required_error: `${label}: es obligatorio.`,
      invalid_type_error: `${label}: escribe solo números.`,
    })
    .finite(`${label}: escribe solo números.`)
    .min(min, `${label}: mínimo ${min}.`)
    .max(max, `${label}: máximo ${max}.`)

/** Número obligatorio dentro de [min, max]. */
export const numReq = (label: string, min: number, max: number) =>
  z.preprocess(aNumero, base(label, min, max))

/** Número opcional: acepta '' (campo vacío) y lo convierte en undefined. */
export const numOpt = (label: string, min: number, max: number) =>
  z.preprocess(aNumero, base(label, min, max).optional())

/** Entero obligatorio dentro de [min, max]. */
export const entero = (label: string, min: number, max: number) =>
  z.preprocess(aNumero, base(label, min, max).int(`${label}: usa un número entero.`))

const largo = (label: string, min: number, max: number) =>
  z
    .string({ required_error: `${label}: es obligatorio.` })
    .trim()
    .min(min, min <= 1 ? `${label}: es obligatorio.` : `${label}: mínimo ${min} caracteres.`)
    .max(max, `${label}: máximo ${max} caracteres.`)

/** Nombre de persona o lugar: solo letras, espacios, punto, apóstrofe y guion. */
export const nombre = (label: string, min: number, max: number) =>
  largo(label, min, max).regex(
    RE_NOMBRE,
    `${label}: usa solo letras, espacios, punto, apóstrofe o guion.`,
  )

/** Texto alfanumérico de una línea (títulos, direcciones, nombres de ejercicio…). */
export const texto = (label: string, min: number, max: number) =>
  largo(label, min, max).regex(RE_TEXTO, `${label}: contiene caracteres no permitidos.`)

/** Texto largo opcional (descripciones, notas). */
export const parrafoOpt = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label}: máximo ${max} caracteres.`)
    .refine((v) => v === '' || RE_PARRAFO.test(v), `${label}: contiene caracteres no permitidos.`)
    .optional()

export const correo = z
  .string({ required_error: 'Escribe el correo.' })
  .trim()
  .toLowerCase()
  .min(1, 'Escribe el correo.')
  .max(120, 'Máximo 120 caracteres.')
  .email('Escribe un correo válido, por ejemplo nombre@correo.com.')

/** Celular de Ecuador, obligatorio. */
export const celular = z
  .string({ required_error: 'Escribe tu celular.' })
  .trim()
  .min(1, 'Escribe tu celular.')
  .regex(RE_CELULAR, 'Usa un celular de Ecuador, por ejemplo 0991234567.')

/** Texto alfanumérico de una línea, opcional. */
export const textoOpt = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label}: máximo ${max} caracteres.`)
    .refine((v) => v === '' || RE_TEXTO.test(v), `${label}: contiene caracteres no permitidos.`)
    .optional()

/** Celular de Ecuador, opcional. */
export const celularOpt = z
  .string()
  .trim()
  .refine(
    (v) => v === '' || RE_CELULAR.test(v),
    'Usa un celular de Ecuador, por ejemplo 0991234567.',
  )
  .optional()

/** URL http(s) opcional. */
export const urlOpt = z
  .string()
  .trim()
  .max(500, 'Máximo 500 caracteres.')
  .refine((v) => {
    if (v === '') return true
    try {
      return ['http:', 'https:'].includes(new URL(v).protocol)
    } catch {
      return false
    }
  }, 'Escribe una URL válida que empiece con https://')
  .optional()

/** Contraseña: 8–64 caracteres, con letras y números. */
export const contrasena = z
  .string({ required_error: 'Escribe la contraseña.' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres.')
  .max(64, 'Máximo 64 caracteres.')
  .regex(/[A-Za-z]/, 'Incluye al menos una letra.')
  .regex(/\d/, 'Incluye al menos un número.')

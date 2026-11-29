import { z } from 'zod'

/** Número opcional: acepta '' (campo vacío) y lo convierte en undefined. */
export const numOpt = (label: string, min: number, max: number) =>
  z
    .union(
      [
        z.literal(''),
        z.coerce
          .number({ invalid_type_error: 'Escribe un número.' })
          .min(min, `${label}: mínimo ${min}.`)
          .max(max, `${label}: máximo ${max}.`),
      ],
      { errorMap: () => ({ message: `${label}: escribe un número entre ${min} y ${max}.` }) },
    )
    .transform((v) => (v === '' ? undefined : v))
    .optional()

export const numReq = (label: string, min: number, max: number) =>
  z.coerce
    .number({ invalid_type_error: `${label}: escribe un número.` })
    .min(min, `${label}: mínimo ${min}.`)
    .max(max, `${label}: máximo ${max}.`)

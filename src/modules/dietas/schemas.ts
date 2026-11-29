import { z } from 'zod'

const macro = (label: string, max: number) =>
  z
    .number({ invalid_type_error: `${label}: escribe un número.` })
    .min(0, `${label}: no puede ser negativo.`)
    .max(max, `${label}: máximo ${max}.`)

export const comidaSchema = z.object({
  id: z.string(),
  dia: z.number().int().min(1).max(7),
  tipo: z.enum(['Desayuno', 'Colación AM', 'Almuerzo', 'Colación PM', 'Cena']),
  descripcion: z.string().trim().min(3, 'Describe la comida.').max(200, 'Máximo 200 caracteres.'),
  porciones: z
    .number({ invalid_type_error: 'Porciones: escribe un número.' })
    .min(0.5, 'Porciones: mínimo 0,5.')
    .max(10, 'Porciones: máximo 10.'),
  kcal: macro('Kcal', 3000),
  proteinaG: macro('Proteína', 300),
  carbosG: macro('Carbohidratos', 600),
  grasasG: macro('Grasas', 300),
})

export const planSchema = z.object({
  mes: z.string().regex(/^\d{4}-\d{2}$/, 'Elige el mes.'),
  motivoCambio: z
    .string()
    .trim()
    .min(5, 'Explica el motivo del cambio (mínimo 5 caracteres).')
    .max(200, 'Máximo 200 caracteres.'),
  comidas: z.array(comidaSchema).min(1, 'Añade al menos una comida.'),
})

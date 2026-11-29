import type { Medicion } from '@/modules/seguimiento/types'

/**
 * Esquema extensible de regiones medibles. Para añadir una medida nueva:
 *  1. añade su campo opcional a `Medicion` (seguimiento/types.ts) y a la API,
 *  2. agrega aquí un objeto `RegionMedida`,
 *  3. si hay avatar 3D, define su plano de corte y morph en tools/avatar/build-avatar.mjs.
 */
export type RegionId =
  | 'cuello'
  | 'hombros'
  | 'pecho'
  | 'brazoIzq'
  | 'brazoDer'
  | 'antebrazoIzq'
  | 'antebrazoDer'
  | 'cintura'
  | 'abdomen'
  | 'cadera'
  | 'musloIzq'
  | 'musloDer'
  | 'pantorrillaIzq'
  | 'pantorrillaDer'

export type CampoRegion = Extract<
  keyof Medicion,
  | 'cuelloCm'
  | 'hombrosCm'
  | 'pechoCm'
  | 'brazoIzqCm'
  | 'brazoDerCm'
  | 'antebrazoIzqCm'
  | 'antebrazoDerCm'
  | 'cinturaCm'
  | 'abdomenCm'
  | 'caderaCm'
  | 'musloIzqCm'
  | 'musloDerCm'
  | 'piernaIzqCm'
  | 'piernaDerCm'
>

export type GrupoRegion = 'tronco' | 'brazos' | 'piernas'

export interface RegionMedida {
  id: RegionId
  nombre: string
  grupo: GrupoRegion
  lado?: 'izquierdo' | 'derecho'
  /** Campo de la medición donde se guarda el valor (cm) */
  campo: CampoRegion
  /** Región anatómica a la que pertenece (no es el punto de medición) */
  anatomia: string
  /** Punto exacto donde se coloca la cinta */
  punto: string
  /** Cómo hacerlo */
  procedimiento: string
  /** Rango plausible en cm (validación del formulario) */
  rango: [number, number]
}

export const GRUPOS: Record<GrupoRegion, string> = {
  tronco: 'Cuello y tronco',
  brazos: 'Brazos',
  piernas: 'Piernas',
}

export const REGIONES: RegionMedida[] = [
  {
    id: 'cuello',
    nombre: 'Cuello',
    grupo: 'tronco',
    campo: 'cuelloCm',
    anatomia: 'Región cervical, entre la base del cráneo y los hombros.',
    punto: 'A la mitad del cuello, justo por debajo de la nuez de Adán (laringe).',
    procedimiento:
      'De pie, cabeza erguida y mirada al frente. Cinta horizontal, ajustada sin apretar la piel; no la inclines hacia la nuca.',
    rango: [20, 90],
  },
  {
    id: 'hombros',
    nombre: 'Hombros',
    grupo: 'tronco',
    campo: 'hombrosCm',
    anatomia: 'Cintura escapular: deltoides, clavículas y parte alta del tórax.',
    punto: 'Alrededor de ambos hombros, por la zona más prominente de los deltoides.',
    procedimiento:
      'Brazos relajados a los lados. Pasa la cinta horizontal por los deltoides, el pecho y la espalda, sin que se hunda en el músculo.',
    rango: [60, 300],
  },
  {
    id: 'pecho',
    nombre: 'Pecho / tórax',
    grupo: 'tronco',
    campo: 'pechoCm',
    anatomia: 'Tórax: caja torácica, pectorales y espalda alta.',
    punto:
      'A la altura de los pezones (cuarto espacio intercostal) y por detrás sobre los omóplatos.',
    procedimiento:
      'Brazos relajados. Cinta horizontal y paralela al suelo. Mide al final de una espiración normal, sin inflar el pecho.',
    rango: [50, 300],
  },
  {
    id: 'brazoIzq',
    nombre: 'Brazo izquierdo',
    grupo: 'brazos',
    lado: 'izquierdo',
    campo: 'brazoIzqCm',
    anatomia: 'Brazo: bíceps, tríceps y braquial, entre hombro y codo.',
    punto: 'Punto medio entre el acromion (punta del hombro) y el olécranon (punta del codo).',
    procedimiento:
      'Brazo relajado, colgando junto al cuerpo y sin contraer. Cinta perpendicular al eje del brazo.',
    rango: [10, 110],
  },
  {
    id: 'brazoDer',
    nombre: 'Brazo derecho',
    grupo: 'brazos',
    lado: 'derecho',
    campo: 'brazoDerCm',
    anatomia: 'Brazo: bíceps, tríceps y braquial, entre hombro y codo.',
    punto: 'Punto medio entre el acromion (punta del hombro) y el olécranon (punta del codo).',
    procedimiento:
      'Brazo relajado, colgando junto al cuerpo y sin contraer. Cinta perpendicular al eje del brazo.',
    rango: [10, 110],
  },
  {
    id: 'antebrazoIzq',
    nombre: 'Antebrazo izquierdo',
    grupo: 'brazos',
    lado: 'izquierdo',
    campo: 'antebrazoIzqCm',
    anatomia: 'Antebrazo: flexores y extensores entre codo y muñeca.',
    punto: 'En el punto de mayor volumen, cerca del codo (aproximadamente el tercio proximal).',
    procedimiento:
      'Brazo relajado, palma hacia el muslo. Cinta perpendicular al antebrazo, sin cerrar el puño.',
    rango: [10, 80],
  },
  {
    id: 'antebrazoDer',
    nombre: 'Antebrazo derecho',
    grupo: 'brazos',
    lado: 'derecho',
    campo: 'antebrazoDerCm',
    anatomia: 'Antebrazo: flexores y extensores entre codo y muñeca.',
    punto: 'En el punto de mayor volumen, cerca del codo (aproximadamente el tercio proximal).',
    procedimiento:
      'Brazo relajado, palma hacia el muslo. Cinta perpendicular al antebrazo, sin cerrar el puño.',
    rango: [10, 80],
  },
  {
    id: 'cintura',
    nombre: 'Cintura',
    grupo: 'tronco',
    campo: 'cinturaCm',
    anatomia: 'Región lumbar y abdominal alta, entre las costillas y la pelvis.',
    punto:
      'En la parte más estrecha del tronco, entre la última costilla y la cresta ilíaca (cintura natural).',
    procedimiento:
      'De pie, relajado, al final de una espiración normal. Cinta horizontal y paralela al suelo, sin meter el abdomen.',
    rango: [30, 330],
  },
  {
    id: 'abdomen',
    nombre: 'Abdomen',
    grupo: 'tronco',
    campo: 'abdomenCm',
    anatomia: 'Región abdominal: recto abdominal, oblicuos y contenido visceral.',
    punto: 'A la altura del ombligo.',
    procedimiento:
      'De pie, abdomen relajado: no lo metas ni lo saques. Cinta horizontal; es distinta de la cintura natural.',
    rango: [30, 330],
  },
  {
    id: 'cadera',
    nombre: 'Cadera',
    grupo: 'tronco',
    campo: 'caderaCm',
    anatomia: 'Pelvis y glúteos.',
    punto: 'En la zona de mayor prominencia de los glúteos (a la altura aproximada del pubis).',
    procedimiento:
      'Pies juntos, peso repartido y glúteos relajados. Cinta horizontal y paralela al suelo, sin comprimir.',
    rango: [40, 320],
  },
  {
    id: 'musloIzq',
    nombre: 'Muslo izquierdo',
    grupo: 'piernas',
    lado: 'izquierdo',
    campo: 'musloIzqCm',
    anatomia: 'Muslo: cuádriceps, isquiotibiales y aductores.',
    punto: 'Punto medio entre el pliegue de la ingle y la parte superior de la rótula.',
    procedimiento:
      'De pie con el peso repartido entre ambas piernas. Cinta perpendicular al eje del muslo.',
    rango: [20, 170],
  },
  {
    id: 'musloDer',
    nombre: 'Muslo derecho',
    grupo: 'piernas',
    lado: 'derecho',
    campo: 'musloDerCm',
    anatomia: 'Muslo: cuádriceps, isquiotibiales y aductores.',
    punto: 'Punto medio entre el pliegue de la ingle y la parte superior de la rótula.',
    procedimiento:
      'De pie con el peso repartido entre ambas piernas. Cinta perpendicular al eje del muslo.',
    rango: [20, 170],
  },
  {
    id: 'pantorrillaIzq',
    nombre: 'Pantorrilla izquierda',
    grupo: 'piernas',
    lado: 'izquierdo',
    campo: 'piernaIzqCm',
    anatomia: 'Pierna: gemelos y sóleo, entre rodilla y tobillo.',
    punto:
      'En el punto de mayor circunferencia (aproximadamente el tercio proximal, bajo la rodilla).',
    procedimiento:
      'De pie, peso repartido. Cinta perpendicular a la pierna; sube y baja un poco para hallar el máximo.',
    rango: [15, 110],
  },
  {
    id: 'pantorrillaDer',
    nombre: 'Pantorrilla derecha',
    grupo: 'piernas',
    lado: 'derecho',
    campo: 'piernaDerCm',
    anatomia: 'Pierna: gemelos y sóleo, entre rodilla y tobillo.',
    punto:
      'En el punto de mayor circunferencia (aproximadamente el tercio proximal, bajo la rodilla).',
    procedimiento:
      'De pie, peso repartido. Cinta perpendicular a la pierna; sube y baja un poco para hallar el máximo.',
    rango: [15, 110],
  },
]

export const REGION_POR_ID = Object.fromEntries(REGIONES.map((r) => [r.id, r])) as Record<
  RegionId,
  RegionMedida
>

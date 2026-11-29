import { useMemo } from 'react'
import { formatNum } from '@/shared/utils/format'
import { ALTO, ANCHO, CX, construirFigura, medidasDeModelo, SUELO } from '../modelo'
import type { Medicion } from '../types'

interface Props {
  medicion: Medicion
  /** Silueta de referencia dibujada como contorno punteado detrás (p. ej. la medición anterior) */
  referencia?: Medicion
  /** Color de la silueta: acento (ahora) o neutro (antes) */
  tono?: 'acento' | 'neutro'
  guias?: boolean
  className?: string
}

/** Silueta frontal que se deforma con las medidas del alumno. */
export function CuerpoSilueta({
  medicion,
  referencia,
  tono = 'acento',
  guias = true,
  className,
}: Props) {
  const modelo = useMemo(() => medidasDeModelo(medicion), [medicion])
  const figura = useMemo(() => construirFigura(modelo), [modelo])
  const ref = useMemo(
    () => (referencia ? construirFigura(medidasDeModelo(referencia)) : null),
    [referencia],
  )

  // La opacidad va en el grupo, no en cada pieza: así las zonas solapadas no se oscurecen.
  const relleno = tono === 'acento' ? 'fill-accent' : 'fill-foreground opacity-60'
  const descripcion = `Silueta del cuerpo con ${formatNum(medicion.pesoKg)} kg y ${medicion.estaturaCm} cm de estatura. Cintura ${modelo.c.cinturaCm} cm, cadera ${modelo.c.caderaCm} cm, pecho ${modelo.c.pechoCm} cm.`

  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={descripcion} className={className}>
      {/* línea de suelo */}
      <line
        x1="10"
        x2={ANCHO - 10}
        y1={SUELO + 4}
        y2={SUELO + 4}
        className="stroke-border"
        strokeWidth="2"
      />

      {ref && (
        <g className="fill-none stroke-foreground/60" strokeWidth="1.5" strokeDasharray="4 3">
          {ref.partes.map((p) => (
            <path key={p.id} d={p.d} />
          ))}
        </g>
      )}

      <g className={relleno}>
        {figura.partes.map((p) => (
          <path key={p.id} d={p.d} />
        ))}
      </g>

      {guias &&
        figura.guias.map((g) => (
          <g key={g.id}>
            <line
              x1={g.x1}
              x2={ANCHO - 6}
              y1={g.y}
              y2={g.y}
              className="stroke-muted-foreground"
              strokeWidth="1"
              strokeDasharray="2 3"
            />
            <text
              x={ANCHO - 6}
              y={g.y - 5}
              textAnchor="end"
              className="fill-foreground font-display text-[15px] font-semibold"
            >
              {g.etiqueta} {formatNum(g.cm, 0)} cm
              {modelo.estimadas.includes(`${g.id}Cm` as never) ? '*' : ''}
            </text>
          </g>
        ))}

      {/* línea central de referencia, muy sutil */}
      <line
        x1={CX}
        x2={CX}
        y1={SUELO + 4}
        y2={SUELO + 8}
        className="stroke-border"
        strokeWidth="2"
      />
    </svg>
  )
}

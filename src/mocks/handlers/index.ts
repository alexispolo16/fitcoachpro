import { adminHandlers } from './admin'
import { agendaHandlers } from './agenda'
import { alumnosHandlers } from './alumnos'
import { auditoriaHandlers } from './auditoria'
import { authHandlers } from './auth'
import { avisosHandlers } from './avisos'
import { catalogoHandlers } from './catalogo'
import { dietasHandlers } from './dietas'
import { reportesHandlers } from './reportes'
import { retosCardioHandlers } from './retosCardio'
import { rutinasHandlers } from './rutinas'
import { seguimientoHandlers } from './seguimiento'

export const handlers = [
  ...authHandlers,
  ...alumnosHandlers,
  ...catalogoHandlers,
  ...seguimientoHandlers,
  ...rutinasHandlers,
  ...dietasHandlers,
  ...agendaHandlers,
  ...retosCardioHandlers,
  ...reportesHandlers,
  ...adminHandlers,
  ...avisosHandlers,
  ...auditoriaHandlers,
]

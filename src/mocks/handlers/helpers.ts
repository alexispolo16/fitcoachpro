import { delay, HttpResponse } from 'msw'
import type { UserRecord } from '../seed'
import { db } from '../db'

export const API = import.meta.env.VITE_API_URL ?? '/api'
export const route = (path: string) => `${API}${path}`

export const respond = async <T>(body: T, status = 200) => {
  await delay(220)
  return HttpResponse.json(body as never, { status })
}
export const fail = async (status: number, message: string, field?: string) => {
  await delay(220)
  return HttpResponse.json({ message, field }, { status })
}

export const tokenFor = (u: UserRecord) => `mock.${u.id}`

export function currentUser(req: Request): UserRecord | null {
  const h = req.headers.get('Authorization')
  const id = h?.replace('Bearer mock.', '')
  return db.users.find((u) => u.id === id) ?? null
}

/** Exige sesión (401) y, si se indica, uno de los roles (403). */
export async function auth(
  req: Request,
  roles?: Array<UserRecord['rol']>,
): Promise<{ u: UserRecord } | { err: Response }> {
  const u = currentUser(req)
  if (!u) return { err: await fail(401, 'Sesión expirada.') }
  if (roles && !roles.includes(u.rol))
    return { err: await fail(403, 'No tienes permiso para esta acción.') }
  return { u }
}

/** Alumno del mismo entrenador (y, si el usuario es alumno, solo él mismo). Aísla los datos por entrenador. */
export const alumnoPropio = (u: UserRecord, id: string | undefined) =>
  db.alumnos.find(
    (a) =>
      a.id === id &&
      a.entrenadorId === trainerIdOf(u) &&
      (u.rol !== 'ALUMNO' || u.alumnoId === a.id),
  )

export const publicUser = ({ password: _p, entrenadorId: _e, ...u }: UserRecord) => {
  if (u.rol !== 'ENTRENADOR') return u
  const e = db.entrenadores.find((x) => x.id === u.id)
  return { ...u, estado: e?.estado ?? 'activo', planId: e?.planId, pagoRechazado: e?.pagoRechazado }
}

/** Entrenador dueño de los datos: el propio usuario o el entrenador del alumno. */
export const trainerIdOf = (u: UserRecord) => (u.rol === 'ALUMNO' ? u.entrenadorId! : u.id)

export const myAlumnos = (u: UserRecord) =>
  db.alumnos.filter((a) => a.entrenadorId === trainerIdOf(u))
export const myAlumnoIds = (u: UserRecord) => new Set(myAlumnos(u).map((a) => a.id))

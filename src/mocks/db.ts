import { buildSeed, type Database } from './seed'

const KEY = 'fcp-mock-db-v8'

function load(): Database {
  try {
    const raw = localStorage.getItem(KEY)
    // Se mezcla con el seed para tolerar datos guardados antes de añadir colecciones nuevas.
    if (raw) return { ...buildSeed(), ...(JSON.parse(raw) as Partial<Database>) }
  } catch {
    /* datos corruptos: se regeneran */
  }
  return buildSeed()
}

export const db: Database = load()

export const persist = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* sin almacenamiento: sigue en memoria */
  }
}

export function resetDb() {
  Object.assign(db, buildSeed())
  persist()
}

export const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 9)}`

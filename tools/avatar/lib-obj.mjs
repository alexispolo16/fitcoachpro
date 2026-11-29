import fs from 'node:fs'

/** Lee un OBJ de MakeHuman: vértices, uvs y caras por grupo. */
export function leerObj(ruta) {
  const v = []
  const vt = []
  const grupos = new Map([['default', []]]) // nombre -> array de caras [{v:[i..], t:[i..]}]
  let actual = 'default'
  for (const linea of fs.readFileSync(ruta, 'utf8').split('\n')) {
    if (linea.startsWith('v ')) {
      const [, x, y, z] = linea.split(/\s+/)
      v.push([+x, +y, +z])
    } else if (linea.startsWith('vt ')) {
      const [, u, w] = linea.split(/\s+/)
      vt.push([+u, +w])
    } else if (linea.startsWith('g ')) {
      actual = linea.slice(2).trim()
      if (!grupos.has(actual)) grupos.set(actual, [])
    } else if (linea.startsWith('f ')) {
      const partes = linea
        .slice(2)
        .trim()
        .split(/\s+/)
        .map((p) => p.split('/').map((n) => (n ? +n - 1 : -1)))
      grupos.get(actual).push({ v: partes.map((p) => p[0]), t: partes.map((p) => p[1]) })
    }
  }
  return { v, vt, grupos }
}

/** Lee un .target: pares (índice, dx, dy, dz). */
export function leerTarget(ruta) {
  const idx = []
  const d = []
  for (const l of fs.readFileSync(ruta, 'utf8').split('\n')) {
    if (!l || l.startsWith('#')) continue
    const p = l.trim().split(/\s+/)
    if (p.length < 4) continue
    idx.push(+p[0])
    d.push(+p[1], +p[2], +p[3])
  }
  return { idx, d }
}

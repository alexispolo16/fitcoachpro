/** Escritor mínimo de GLB (glTF 2.0 binario): mallas, morph targets dispersos, imágenes y materiales. */
const FLOAT = 5126
const UINT = 5125
const USHORT = 5123

const pad4 = (n) => (n + 3) & ~3

export class GlbBuilder {
  constructor() {
    this.partes = []
    this.largo = 0
    this.json = {
      asset: { version: '2.0', generator: 'fitcoach-avatar (MakeHuman CC0)' },
      buffers: [{ byteLength: 0 }],
      bufferViews: [],
      accessors: [],
      images: [],
      textures: [],
      samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }],
      materials: [],
      meshes: [],
      nodes: [],
      scenes: [{ nodes: [] }],
      scene: 0,
    }
  }

  _vista(buf, target) {
    const b = Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength)
    const relleno = pad4(this.largo) - this.largo
    if (relleno) this.partes.push(Buffer.alloc(relleno))
    this.largo += relleno
    const vista = { buffer: 0, byteOffset: this.largo, byteLength: b.length }
    if (target) vista.target = target
    this.partes.push(b)
    this.largo += b.length
    this.json.bufferViews.push(vista)
    return this.json.bufferViews.length - 1
  }

  accessor(array, type, { target, min, max } = {}) {
    const comps = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type]
    const componentType =
      array instanceof Float32Array ? FLOAT : array instanceof Uint32Array ? UINT : USHORT
    const a = {
      bufferView: this._vista(array, target),
      componentType,
      count: array.length / comps,
      type,
    }
    if (min) a.min = min
    if (max) a.max = max
    this.json.accessors.push(a)
    return this.json.accessors.length - 1
  }

  /** Accessor disperso VEC3: solo guarda los vértices que cambian (el resto son ceros). */
  sparseVec3(count, indices, valores) {
    // three.js necesita min/max de POSITION (los vértices sin cambio valen 0)
    const min = [0, 0, 0]
    const max = [0, 0, 0]
    for (let i = 0; i < valores.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], valores[i + k])
        max[k] = Math.max(max[k], valores[i + k])
      }
    const a = {
      min,
      max,
      componentType: FLOAT,
      count,
      type: 'VEC3',
      sparse: {
        count: indices.length,
        indices: { bufferView: this._vista(indices), componentType: UINT },
        values: { bufferView: this._vista(valores) },
      },
    }
    this.json.accessors.push(a)
    return this.json.accessors.length - 1
  }

  image(buf, mimeType) {
    const bufferView = this._vista(new Uint8Array(buf))
    this.json.images.push({ bufferView, mimeType })
    this.json.textures.push({ sampler: 0, source: this.json.images.length - 1 })
    return this.json.textures.length - 1
  }

  build() {
    this.json.buffers[0].byteLength = pad4(this.largo)
    const json = Buffer.from(JSON.stringify(this.json))
    const jsonPad = Buffer.alloc(pad4(json.length) - json.length, 0x20)
    const bin = Buffer.concat(this.partes)
    const binPad = Buffer.alloc(pad4(bin.length) - bin.length)
    const total = 12 + 8 + json.length + jsonPad.length + 8 + bin.length + binPad.length
    const head = Buffer.alloc(12)
    head.writeUInt32LE(0x46546c67, 0)
    head.writeUInt32LE(2, 4)
    head.writeUInt32LE(total, 8)
    const c1 = Buffer.alloc(8)
    c1.writeUInt32LE(json.length + jsonPad.length, 0)
    c1.writeUInt32LE(0x4e4f534a, 4)
    const c2 = Buffer.alloc(8)
    c2.writeUInt32LE(bin.length + binPad.length, 0)
    c2.writeUInt32LE(0x004e4942, 4)
    return Buffer.concat([head, c1, json, jsonPad, c2, bin, binPad])
  }
}

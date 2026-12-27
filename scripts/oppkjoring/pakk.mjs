// Kvantiserer (KHR_mesh_quantization) og gzipper modellpakken.
// node scripts/oppkjoring/pakk.mjs <inn.glb> <ut.bin>. Siden pakker den ut med DecompressionStream.
// Meshopt og Draco er ikke brukt: dekoderne er WebAssembly, og det stopper nettstedets Content-Security-Policy.
import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
import { MeshoptEncoder as enc } from 'meshoptimizer'
await enc.ready
const b = fs.readFileSync(process.argv[2]), jl = b.readUInt32LE(12)
const g = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl)
const deler = [], views = []; let pos = 0
const legg = (raa, stride, target) => {
    const pad = (4 - pos % 4) % 4; if (pad) { deler.push(Buffer.alloc(pad)); pos += pad }
    views.push({ buffer: 0, byteOffset: pos, byteLength: raa.length, ...(stride ? { byteStride: stride } : {}), target })
    deler.push(raa); pos += raa.length
    return views.length - 1
}
const storrelse = { 5123: 2, 5125: 4, 5126: 4 }, bredde = { SCALAR: 1, VEC2: 2, VEC3: 3 }
const les = a => { const v = g.bufferViews[a.bufferView], n = bredde[a.type], s = storrelse[a.componentType], start = (v.byteOffset || 0) + (a.byteOffset || 0)
    return Array.from({ length: a.count * n }, (_, i) => a.componentType === 5126 ? bin.readFloatLE(start + i * s) : s === 2 ? bin.readUInt16LE(start + i * s) : bin.readUInt32LE(start + i * s)) }
// Eksporten kan dele én accessor mellom flere modeller, så hver bruk får sin egen kopi.
const gamle = g.accessors, nye = []
const kopi = i => { nye.push({ ...gamle[i] }); return nye.length - 1 }
const klem = x => Math.max(-32767, Math.min(32767, Math.round(x)))
g.meshes.forEach((m, mi) => {
    const n = g.nodes.find(x => x.mesh === mi); if (n.children || n.scale || n.rotation || n.translation) throw Error('Uventet node ' + n.name)
    const p = m.primitives[0], P = gamle[p.attributes.POSITION]
    const midt = P.min.map((v, k) => (v + P.max[k]) / 2), s = Math.max(...P.min.map((v, k) => (P.max[k] - v) / 2)) || 1
    const indeks = new Uint32Array(les(gamle[p.indices])), [remap] = enc.reorderMesh(indeks, true, true), antall = P.count
    for (const [navn, i] of Object.entries(p.attributes)) {
        const v = les(gamle[i]), ny = kopi(i), a = nye[ny], c = bredde[a.type], stride = navn === 'POSITION' ? 8 : navn === 'NORMAL' ? 4 : 8, ut = Buffer.alloc(antall * stride)
        for (let j = 0; j < antall; j++) { const til = remap[j]; if (til === 0xffffffff) continue
            for (let k = 0; k < c; k++) { const x = v[j * c + k]
                if (navn === 'POSITION') ut.writeInt16LE(klem((x - midt[k]) / s * 32767), til * stride + k * 2)
                else if (navn === 'NORMAL') ut.writeInt8(Math.max(-127, Math.min(127, Math.round(x * 127))), til * stride + k)
                else ut.writeFloatLE(Math.round(x * 256) / 256, til * stride + k * 4) } }
        p.attributes[navn] = ny; a.bufferView = legg(ut, stride, 34962); delete a.byteOffset; delete a.min; delete a.max
        if (navn === 'POSITION') { a.componentType = 5122; a.normalized = true; a.min = [-32767, -32767, -32767]; a.max = [32767, 32767, 32767] }
        if (navn === 'NORMAL') { a.componentType = 5120; a.normalized = true }
    }
    p.indices = kopi(p.indices)
    const I = nye[p.indices], ib = Buffer.alloc(indeks.length * 2); indeks.forEach((v, i) => ib.writeUInt16LE(v, i * 2))
    if (antall > 65535) throw Error('For mange punkter')
    I.bufferView = legg(ib, 0, 34963); I.componentType = 5123; delete I.byteOffset
    n.translation = midt; n.scale = [s, s, s]
})
g.bufferViews = views; g.accessors = nye
if (pos % 4) { deler.push(Buffer.alloc(4 - pos % 4)); pos += 4 - pos % 4 }
g.buffers = [{ byteLength: pos }]
g.extensionsUsed = g.extensionsRequired = ['KHR_mesh_quantization']
let j = Buffer.from(JSON.stringify(g)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)])
const h = Buffer.alloc(20); [0x46546c67, 2, 28 + j.length + pos, j.length, 0x4e4f534a].forEach((v, i) => h.writeUInt32LE(v, i * 4))
const h2 = Buffer.alloc(8); h2.writeUInt32LE(pos, 0); h2.writeUInt32LE(0x004e4942, 4)
const ut = gzipSync(Buffer.concat([h, j, h2, ...deler]), { level: 9 })
fs.writeFileSync(process.argv[3], ut)
console.log(Math.round(b.length / 1024), 'kB ->', Math.round(ut.length / 1024), 'kB')

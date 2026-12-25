// Deterministic archive of the redistributable application. Never walk
// the checkout, build cache, home directory or environment bindings.
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, readdirSync, lstatSync } from 'node:fs'
import assert from 'node:assert/strict'
const names = [
  'index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts',
  'README.md', 'THIRD-PARTY-NOTICES.txt', 'scripts/notices.mjs', 'scripts/standalone.mjs',
  'scripts/release.mjs', 'scripts/office-light.cpp', 'scripts/office-mesh.mjs', 'tests/office.mjs', 'tests/check.mjs', 'tests/render.mjs', '.gitignore',
  ...readdirSync('src', { recursive: true }).map(p => 'src/' + p.replaceAll('\\','/')).filter(p =>
    /^src\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:tsx?|json|css|webp)$/.test(p)),
].sort()
assert.ok(names.length >= 107 && names.length < 1000)
assert.equal(new Set(names).size, names.length)
const le = (v, n = 2) => {
  const buf = Buffer.alloc(n)
  buf.writeUIntLE(v, 0, n)
  return buf
}
const word = n => le(n, 4)
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const local = [], dir = []
let offset = 0
for (const name of names) {
  assert.ok(lstatSync(name).isFile())
  const raw = readFileSync(name)
  const packed = deflateRawSync(raw, { level: 9 })
  const path = Buffer.from('the-hallmark-3d/' + name)
  const header = Buffer.concat([
    le(20), le(0x800), le(8), le(0), le(0x21),
    word(crc32(raw)), word(packed.length), word(raw.length), le(path.length), le(0),
  ])
  const item = Buffer.concat([word(0x04034b50), header, path, packed])
  local.push(item)
  dir.push(Buffer.concat([
    word(0x02014b50), le(20), header, le(0), le(0), le(0), word(0), word(offset), path,
  ]))
  offset += item.length
}
const central = Buffer.concat(dir)
const archive = Buffer.concat([...local, central, word(0x06054b50),
  le(0), le(0), le(dir.length), le(dir.length), word(central.length), word(offset), le(0)])
const source = 'The-Hallmark-source.zip'
writeFileSync('dist/' + source, archive)
// Reopen by central directory offsets to catch truncated or malformed output.
const copy = readFileSync('dist/' + source)
const u16 = i => copy.readUInt16LE(i), u32 = i => copy.readUInt32LE(i)
assert.equal(u32(copy.length - 22), 0x06054b50)
assert.equal(u16(copy.length - 12), names.length)
let cursor = u32(copy.length - 6)
for (const name of names) {
  assert.equal(u32(cursor), 0x02014b50)
  const item = u32(cursor + 42)
  assert.equal(u32(item), 0x04034b50)
  const start = item + 30 + u16(item + 26)
  const path = 'the-hallmark-3d/' + name
  assert.equal(copy.toString('utf8', item + 30, start), path)
  const raw = inflateRawSync(copy.subarray(start, start + u32(cursor + 20)))
  assert.equal(crc32(raw), u32(cursor + 16))
  assert.equal(u32(cursor + 24), raw.length)
  assert.deepEqual(raw, readFileSync(name))
  const end = cursor + 46 + u16(cursor + 28)
  assert.equal(copy.toString('utf8', cursor + 46, end), path)
  cursor = end
}
assert.equal(cursor, copy.length - 22)
const artifacts = {}
for (const path of [source, 'The-Hallmark.html', 'index.html', ...readdirSync('dist/assets').map(p => 'assets/' + p)]) {
  const bytes = readFileSync('dist/' + path)
  artifacts[path] = { bytes: bytes.length, sha256: hash(bytes) }
}
const manifest = { sourceFiles: names.length, artifacts }
writeFileSync('dist/release.json', JSON.stringify(manifest, null, 2) + '\n')
console.log('Verified', names.length, 'source files and', Object.keys(artifacts).length, 'artifacts')

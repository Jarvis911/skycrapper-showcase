// Node 24. Pipe into the Embree baker. Indices are local to each part.
import { buildOffice } from '../src/window/architecture.ts'
const { pieces } = buildOffice()
const write = (a) => process.stdout.write(Buffer.from(a.buffer))
for (const { id, g } of pieces) {
  const { position, normal } = g.attributes
  write(
    new Uint32Array([
      position.count,
      g.index.count,
      Number(/^(curtains|blinds|stream|study$|door|drawer)/.test(id)),
    ]),
  )
  write(position.array)
  write(normal.array)
  write(Uint32Array.from(g.index.array))
}

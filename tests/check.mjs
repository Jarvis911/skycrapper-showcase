import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
const read = f => JSON.parse(readFileSync('src/scene/' + f + '.json', 'utf8'))
const close = (x,y,tol=.05) => assert.ok(Math.abs(x-y)<tol, [x,y,tol].join(' / '))
const {lines} = read('bridge-stays')
assert.deepEqual(lines.map(q => q.length),[14,14,14,14])
const cover = read('cover')
for (const m of [cover.bank.after, cover.bank.before]) {
  close(m.intersection / (cover.bank.blue + m.pixels - m.intersection), m.iou, .00006)
}
assert.ok(cover.bank.after.iou>.9 && cover.shoots.length===cover.bank.shoots)
const bands=Object.values(read('window-bands')).flatMap(q=>q.levels).join('')
assert.equal(bands.length,1086)
assert.equal(bands.replaceAll('-','').length,911)
const server = await createServer({
  configFile: false, appType: 'custom',
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const {frames,projectPoint}=await server.ssrLoadModule('/src/controls/framing.ts')
  let pairs=0
  for(const [id,q] of Object.entries(frames)){
    const errors=q.controls.map(p=>{
      const [u,v]=projectPoint(id,p)
      return Math.hypot(u-p[3],v-p[4])
    })
    close(Math.max(...errors),q.maximum,.08)
    assert.ok(q.median<15)
    pairs+=errors.length
  }
  assert.equal(pairs,100)
  const {ring}=await server.ssrLoadModule('/src/scene/Footprints.ts')
  const {north:{glass},opera}=read('metropole-profiles')
  const end=ring('1347034688')
  assert.deepEqual(end,glass.outline)
  const a=end[3], b=end[2], v=a.map((p,i)=>p-end[0][i])
  const shifted=d=>a.map((p,i)=>p+d*v[i]/Math.hypot(...v))
  const column=([x,z])=>projectPoint('tower',[x,0,z])[0]
  close(column(a),49)
  close(column(shifted(glass.rail)),64)
  for(const [i,n] of glass.offsets.entries()) close(column(shifted(-n)),glass.joints[i])
  const [x,z]=shifted(glass.rail/2).map((p,i)=>p+(b[i]-a[i])*opera.bays[0][0])
  assert.equal(glass.projection.levels.length,19)
  for(const [i,y] of glass.projection.levels.entries()){
    close(projectPoint('tower',[x,y,z])[1],glass.projection.v[i])
  }
  const {monthly}=await server.ssrLoadModule('/src/leasing.ts')
  assert.deepEqual(monthly(800).total,[43600,46800])
  assert.equal(monthly(-1),null)
  console.log('Checked',pairs,'photo points, the Opera, shoreline overlap, 56 stays and the rent range')
} finally {
  await server.close()
}

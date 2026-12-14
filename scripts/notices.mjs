import fs from 'node:fs'
const packages = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')).packages
const content = [
  'Map data © OpenStreetMap contributors, via OpenFreeMap and OpenMapTiles. Adapted database under ODbL 1.0.\nhttps://www.openstreetmap.org/copyright\nhttps://openfreemap.org/\nhttps://openmaptiles.org/\nhttps://opendatacommons.org/licenses/odbl/1-0/',
]
for (const [folder, meta] of Object.entries(packages)) {
  if (!folder || meta.dev || !fs.existsSync(folder)) continue
  const name = folder.split('node_modules/').at(-1)
  const file = fs.readdirSync(folder).find((n) => /^(license|licence|copying|ofl)(\.md|\.txt)?$/i.test(n))
  content.push(
    [
      name + ' ' + meta.version,
      meta.license,
      file
        ? fs.readFileSync(folder + '/' + file, 'utf8')
        : 'https://www.npmjs.com/package/' + name + '/v/' + meta.version,
    ].join('\n'),
  )
}
fs.writeFileSync('THIRD-PARTY-NOTICES.txt', content.join('\n\n'))

fs.copyFileSync('THIRD-PARTY-NOTICES.txt', 'dist/THIRD-PARTY-NOTICES.txt')

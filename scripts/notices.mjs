import fs from 'node:fs'
const packages = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')).packages
const content = [
  [
    'Poly Haven assets, CC0 1.0 Universal',
    'https://polyhaven.com/license',
    'https://creativecommons.org/publicdomain/zero/1.0/',
    'Kloppenheim 06 Pure Sky by Greg Zaal and Jarod Guest (day panorama)',
    'https://polyhaven.com/a/kloppenheim_06_puresky',
    'Industrial Sunset Pure Sky by Sergej Majboroda and Jarod Guest (dusk panorama)',
    'https://polyhaven.com/a/industrial_sunset_puresky',
    'Island Tree 01 and 02 by Rob Tuytel and Rico Cilliers (rendered in Blender)',
    'https://polyhaven.com/a/island_tree_01',
    'https://polyhaven.com/a/island_tree_02',
    'Clean Asphalt by Dimitrios Savva',
    'https://polyhaven.com/a/clean_asphalt',
    'Concrete Pavers 02 by Amal Kumar',
    'https://polyhaven.com/a/concrete_pavers_02',
    'Grass Ground by Charlotte Baglioni',
    'https://polyhaven.com/a/grass_ground',
    'Dirt Aerial 02 by Rob Tuytel',
    'https://polyhaven.com/a/dirt_aerial_02',
    'Black Oak Veneer by Jenelle van Heerden',
    'https://polyhaven.com/a/black_oak_veneer',
  ].join('\n'),
  'Map data © OpenStreetMap contributors, via the OSM API, Geofabrik, OpenFreeMap and OpenMapTiles. Adapted database under ODbL 1.0.\nhttps://www.openstreetmap.org/copyright\nhttps://download.geofabrik.de/asia/vietnam.html\nhttps://openfreemap.org/\nhttps://openmaptiles.org/\nhttps://opendatacommons.org/licenses/odbl/1-0/',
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

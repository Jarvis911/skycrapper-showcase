import fs from 'node:fs'
const packages = JSON.parse(fs.readFileSync('package-lock.json', 'utf8')).packages
const content = [
  [
    'Window tour photography and art (resized and converted to WebP)',
    'Ho Chi Minh City during sunset by News NH, public domain via Wikimedia Commons',
    'https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_City_during_sunset_(50332857462).jpg',
    'Ho Chi Minh City Skyline at Night by Tran Van Ngoc, CC0 via Wikimedia Commons',
    'https://commons.wikimedia.org/wiki/File:Ho_Chi_Minh_City_Skyline_at_Night.jpg',
    'Water Lilies by Claude Monet, 1906, Art Institute of Chicago, public domain',
    'https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Water_Lilies_-_1906,_Ryerson.jpg',
    'Poly Haven assets, CC0 1.0 Universal',
    'Marble 01 by Rob Tuytel',
    'https://polyhaven.com/a/marble_01',
    'Natural Walnut Veneer by Jenelle van Heerden',
    'https://polyhaven.com/a/natural_walnut_veneer',
    'Herringbone Parquet by Sergej Majboroda and Jenelle van Heerden',
    'https://polyhaven.com/a/herringbone_parquet',
    'Poly Wool Herringbone by colormass and Rico Cilliers',
    'https://polyhaven.com/a/poly_wool_herringbone',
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
  [
    'District 1. Overpass extracts dated 6–7 October 2026, © OpenStreetMap contributors.',
    'Google Open Buildings v3 © Google LLC. Tile 317. Adapted under ODbL 1.0.',
    'https://sites.research.google/gr/open-buildings/',
    'https://github.com/0xabys/saigon-rush-hour/tree/main/data/osm',
    'https://opendatacommons.org/licenses/odbl/1-0/',
    'The adapted map data can be downloaded from Site data → Sources.',
    'Numerical observations of undated aerial frames E01_S00, E00_S00 and E01_N01',
    'https://github.com/aiswavietnam-lab/hcmc-3d-digital-twin/tree/main/assets/gis',
    'Photographs used for alignment remain with the respective publishers. See Site data → Photos.',
  ].join('\n'),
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

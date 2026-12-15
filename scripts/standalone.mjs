// Package the built page without fetching a font, mesh or data file at runtime.
// Comparison photographs are external links controlled by their publishers.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import assert from 'node:assert/strict'
const read = path => readFileSync('dist/' + path, 'utf8')
const mime = {
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.json': 'application/json', '.txt': 'text/plain',
}
let html = read('index.html')
const script = html.match(/<script[^>]+src="\/(assets\/[^"]+\.js)"[^>]*><\/script>/)
const sheet = html.match(/<link[^>]+href="\/(assets\/[^"]+\.css)"[^>]*>/)
assert.ok(script && sheet, 'Expected one Vite entry and one stylesheet')
let js = read(script[1]), css = read(sheet[1])
for (const name of [...readdirSync('dist/assets').map(n => 'assets/' + n), 'THIRD-PARTY-NOTICES.txt']) {
  const type = mime[extname(name)]
  if (!type || !existsSync('dist/' + name)) continue
  const url = 'data:' + type + ';base64,' + readFileSync('dist/' + name).toString('base64')
  js = js.replaceAll('/' + name, () => url)
  css = css.replaceAll('/' + name, () => url)
}
assert.doesNotMatch(js + css, /\/assets\/[^"' )]+?\.(?:webp|json|woff2?)\b/)
js = js.replace(/<\/script/gi, '<\\/script')
html = html.replace(sheet[0], () => '<style>' + css + '</style>')
  .replace(script[0], () => '<script type="module">' + js + '</script>')
assert.ok(html.includes('data:image/webp;base64,') && html.includes('data:font/woff2;base64,'))
writeFileSync('The-Hallmark.html', html)
writeFileSync('dist/The-Hallmark.html', html)

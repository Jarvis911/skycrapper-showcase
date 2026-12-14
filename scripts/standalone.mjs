import { readFile, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
const template = await readFile('dist/index.html', 'utf8')
const jsPath = template.match(/src="\/(assets\/[^"]+\.js)"/)[1]
const cssPath = template.match(/href="\/(assets\/[^"]+\.css)"/)[1]
const js = (await readFile('dist/' + jsPath, 'utf8'))
  .replace(
    /\/(assets\/(?:mapped|saigon|waterfront|skyline|cover|district-plan|roof-plan)-[A-Za-z0-9_-]+\.json)/g,
    (_, path) => 'data:application/json;base64,' + readFileSync('dist/' + path).toString('base64'),
  )
  .replace(
    /\/(assets\/[\w-]+\.webp)/g,
    (_, path) => 'data:image/webp;base64,' + readFileSync('dist/' + path).toString('base64'),
  )
const css = (await readFile('dist/' + cssPath, 'utf8')).replace(
  /url\(["']?\/(assets\/[^)"']+\.woff2?)["']?\)/g,
  (_, path) => {
    const font = readFileSync('dist/' + path).toString('base64')
    return 'url(data:font/' + path.split('.').pop() + ';base64,' + font + ')'
  },
)
const notices = (await readFile('THIRD-PARTY-NOTICES.txt', 'utf8'))
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
const page = template
  .replace('<body>', () => '<body><pre hidden id="third-party-notices">' + notices + '</pre>')
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script></body>',
  )
await writeFile('The-Hallmark.html', page)

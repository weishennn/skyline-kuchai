import { build } from 'esbuild'
import { readFileSync as read, writeFileSync } from 'node:fs'
const out = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2021',
  legalComments: 'inline',
})
const fonts = ['inter', 'manrope']
  .map(
    (face) =>
      `@font-face{font-family:${face};src:url(data:font/woff2;base64,${read('node_modules/@fontsource-variable/' + face + '/files/' + face + '-latin-wght-normal.woff2').toString('base64')});font-weight:100 900;font-display:swap}`,
  )
  .join('')
const css =
  fonts +
  ['style', 'mobile', 'mobile-walk', 'measurements', 'dimensions', 'middle']
    .map((name) => read('src/' + name + '.css', 'utf8'))
    .join('\n')
const page = read('src/page.html', 'utf8')
  .replace('<!--CSS-->', () => '<style>' + css + '</style>')
  .replace(
    '<!--JS-->',
    () => '<script>' + out.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
  )
writeFileSync('index.html', page)

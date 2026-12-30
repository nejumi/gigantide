import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {build} from 'esbuild'

const qa = process.argv.includes('--qa')
const dir = qa ? '.work' : 'dist'
const output = qa ? '.work/qa.html' : 'dist/index.html'
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n')
const asset = name => readFileSync('assets/' + name).toString('base64')

// Enumerate runtime assets explicitly. Local captures and drafts stay out.
const files = [
  'battle.mp3','bay.jpg','blast.mp3','cast.bin',
  'outfit.jpg','guard.jpg','infected.jpg','titan.jpg','core.jpg','figures.bin',
  'cities.json','canal.jpg','station.jpg','crossing.jpg','diff.jpg','hide.jpg',
  'metal.jpg','nor_gl.jpg','patina.jpg','roar.mp3','shatter.mp3','shot.mp3','worlds.jpg'
]
const data = Object.fromEntries(files.map(name => [name,asset(name)]))
const bundle = await build({
  entryPoints: ['src/main.js'],
  bundle: true, minify: true, format: 'iife', write: false,
  target: 'es2022', define: {__QA__: String(qa)}
})
const notices = ['CREDITS.txt','licenses/Anton-OFL.txt','licenses/Three-MIT.txt']
const fields = {
  cover: 'data:image/jpeg;base64,' + asset('title.jpg'),
  font: 'data:font/ttf;base64,' + asset('anton.ttf'),
  data: 'globalThis.BL_DATA=' + JSON.stringify(data),
  js: bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'),
  license: notices.map(read).join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;')
}
const html = read('src/shell.html').replace(/{{(\w+)}}/g, (_,key) => {
  if (!Object.hasOwn(fields,key)) throw Error('Unknown template field ' + key)
  return fields[key]
})
mkdirSync(dir, {recursive:true})
writeFileSync(output,html)
console.log(output, (Buffer.byteLength(html) / 1e6).toFixed(1) + ' MB')

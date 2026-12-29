import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'

const port = Number(process.env.PORT || 5378)
createServer((req,res) => {
  if (!['/', '/index.html'].includes(req.url?.split('?')[0])) {
    res.writeHead(404).end()
    return
  }
  const file = createReadStream('dist/index.html')
  file.on('error', () => res.writeHead(500).end('Run npm run build first.'))
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Cache-Control','no-store')
  file.pipe(res)
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'))

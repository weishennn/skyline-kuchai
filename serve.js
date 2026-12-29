import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
createServer(async (req, res) => {
  if (req.url.split('?')[0] === '/' || req.url.split('?')[0] === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(await readFile('index.html'))
  } else res.writeHead(404).end()
}).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'))

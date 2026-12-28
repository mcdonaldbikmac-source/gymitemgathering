import {createServer} from 'node:http'
import {readFileSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {extname,join} from 'node:path'
const base=fileURLToPath(new URL('.',import.meta.url))
const config=JSON.parse(readFileSync(join(base,'vercel.json')))
const types={'.ico':'image/x-icon','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain'}
export function handler(req,res){
 let path=new URL(req.url,'http://localhost').pathname
 const file=join(base,'dist',path)
 let ok=true
 try{
   if(statSync(file).isDirectory()){
     if(!path.endsWith('/'))return res.writeHead(308,{Location:path+'/'}).end()
     path+='index.html'
   }
 }catch{ok=false;path='/404.html'}
 const content=readFileSync(join(base,'dist',path))
 const tag='W/"'+createHash('sha256').update(content).digest('hex').slice(0,24)+'"'
 for(const h of config.headers[0].headers)res.setHeader(h.key,h.value)
 res.setHeader('Content-Type',types[extname(path)])
 res.setHeader('Cache-Control',config.headers[path.startsWith('/assets/')?1:2].headers[0].value)
 res.setHeader('ETag',tag)
 res.setHeader('Vary','Accept-Encoding')
 if(ok&&req.headers['if-none-match']===tag)return res.writeHead(304).end()
 const gzip=!path.endsWith('webp')&&/\bgzip\b/.test(req.headers['accept-encoding'])
 if(gzip)res.setHeader('Content-Encoding','gzip')
 const data=gzip?gzipSync(content):content
 res.setHeader('Content-Length',data.length)
 res.writeHead(ok?200:404).end(req.method==='HEAD'?undefined:data)
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||4321)
 createServer(handler).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
}

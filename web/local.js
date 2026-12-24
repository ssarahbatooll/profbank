import http from 'node:http'
import fs from 'node:fs'
import api from './api/study.js'
http.createServer(async(req,res)=>{
 if(req.url==='/api/study'){
 let s='';for await(const c of req){s+=c;if(s.length>20000){res.writeHead(413).end();return}}
 try{req.body=JSON.parse(s)}catch{res.writeHead(400).end();return}
 return api(req,res)}
 const file={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/logo.png':'logo.png','/favicon.ico':'favicon.ico'}[req.url]
 if(typeof file!=='string')return res.writeHead(404).end()
 res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':file.endsWith('png')?'image/png':file.endsWith('ico')?'image/x-icon':'text/html')
 res.end(fs.readFileSync('public/'+file))
}).listen(3000,'127.0.0.1',()=>console.log('http://127.0.0.1:3000'))

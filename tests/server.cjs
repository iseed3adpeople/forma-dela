const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.ttf':'font/ttf','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const root = path.join(process.cwd(),'dist');
const server = http.createServer(async(req,res)=>{
  const raw = new URL(req.url,'http://127.0.0.1/');
  const file = raw.pathname==='/'?'index.html':raw.pathname.slice(1);
  try{
    if(!/^[a-zA-Z0-9._-]+$/.test(file)||!Object.hasOwn(types,path.extname(file)))throw Error('Disallowed');
    const data = await fs.readFile(path.join(root,file));
    res.writeHead(200,{'Content-Type':types[path.extname(file)],'Content-Length':data.length});
    res.end(data);
  }catch{res.writeHead(404);res.end('Not found')}
});
module.exports = () => new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve({url:'http://127.0.0.1:'+server.address().port+'/',stop:()=>server.close()})));

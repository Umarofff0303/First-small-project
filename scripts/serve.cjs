const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 5173);
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.bin':'application/octet-stream','.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
  let file;
  try { file=path.resolve(root, '.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname)); } catch { res.writeHead(400); res.end(); return; }
  if (file !== root && !file.startsWith(root+path.sep)) { res.writeHead(403); res.end(); return; }
  if (file === root) file=path.join(root,'index.html');
  fs.readFile(file,(error,data)=>{if(error){res.writeHead(404);res.end('Not found');return;}res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-cache'});res.end(data);});
});
server.listen(port,'127.0.0.1',()=>console.log(`Digit Lab: http://localhost:${port}`));

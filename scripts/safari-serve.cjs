// Serves dist the way GitHub Pages does: under /TAQWA, with 404.html for unknown paths.
const http=require('http'),fs=require('fs'),path=require('path');const root='/home/user/hidayah/dist';
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.wav':'audio/wav','.ico':'image/x-icon'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(!p.startsWith('/TAQWA')){r.writeHead(404);return r.end('outside')}
p=p.slice(6)||'/';let f=path.join(root,p);if(p.endsWith('/'))f=path.join(f,'index.html');const ok=fs.existsSync(f)&&fs.statSync(f).isFile();
r.writeHead(ok?200:404,{'content-type':types[path.extname(ok?f:'x.html')]||'application/octet-stream'});fs.createReadStream(ok?f:path.join(root,'404.html')).pipe(r)}).listen(8100,()=>console.log('up'));

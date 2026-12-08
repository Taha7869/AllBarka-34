// Local stand-in for Railway edge compression: gzip proxy on :3300 in front of the production build on :3200.
// Used by scripts/perf/lighthouse-mobile.sh so local Lighthouse numbers match production transfer sizes.
const http = require('http'); const zlib = require('zlib');
http.createServer((req, res) => {
  const p = http.request({ host: '127.0.0.1', port: 3200, path: req.url, method: req.method, headers: { ...req.headers, 'accept-encoding': 'identity' } }, up => {
    const type = String(up.headers['content-type'] || '');
    const headers = { ...up.headers };
    if (/text|javascript|json|css|svg|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
      delete headers['content-length']; headers['content-encoding'] = 'gzip';
      res.writeHead(up.statusCode, headers); up.pipe(zlib.createGzip()).pipe(res);
    } else { res.writeHead(up.statusCode, headers); up.pipe(res); }
  });
  req.pipe(p); p.on('error', () => res.end());
}).listen(3300);

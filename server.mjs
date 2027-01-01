import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const types = {
  js: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  svg: 'image/svg+xml',
  html: 'text/html',
};
const port = Number(process.env.GALERIE_PORT || 8080);
const url = 'http://localhost:' + port;
const serve = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'baggage, sentry-trace, content-type');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  const path = req.url.split('?')[0];
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (
    !/^(index\.html|Vorschau\.html|manifest\.json|logo\.svg|App\.css|snippet\.css|(index|galerie|kachelmenue|galeriemenue|bildvorschau)(-sandbox)?\.(js|css))$/.test(
      file,
    )
  )
    return res.writeHead(404).end();
  try {
    const data = await readFile(
      new URL((file === 'Vorschau.html' ? './' : './dist/') + file, import.meta.url),
    );
    res.writeHead(200, { 'Content-Type': types[file.split('.').pop()] + '; charset=utf-8' });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
};
let started = false;
for (const host of ['127.0.0.1', '::1']) {
  const server = createServer(serve);
  server.on('error', (err) => {
    if (host === '::1' && ['EAFNOSUPPORT', 'EADDRNOTAVAIL'].includes(err.code)) return;
    console.error('Start fehlgeschlagen (' + err.code + '). Ist Port ' + port + ' bereits belegt?');
    process.exit(1);
  });
  server.listen(port, host, () => {
    if (!started)
      console.log(
        '\n  Bildergalerie fuer RemNote\n\n  In RemNote unter Settings > Plugins > Build > Develop from localhost\n  diese Adresse eintragen: ' +
          url +
          '\n\n  Browser-Vorschau: ' +
          url +
          '/Vorschau.html\n  Dieses Fenster offen lassen. Beenden mit Strg+C.\n',
      );
    started = true;
  });
}

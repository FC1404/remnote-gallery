import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, unlinkSync } from 'node:fs';
import sdk from '@remnote/plugin-sdk/dist/lib.js';
const { parseManifest } = sdk;
const manifest = JSON.parse(readFileSync('public/manifest.json', 'utf8'));
const result = parseManifest(manifest);
if (!result.success) throw new Error(JSON.stringify(result.errors));
const version = [manifest.version.major, manifest.version.minor, manifest.version.patch].join('.');
if (!manifest.unlisted || !manifest.repoUrl.startsWith('https://github.com/'))
  throw new Error('Check unlisted status and repository before packaging.');
if (version !== JSON.parse(readFileSync('package.json', 'utf8')).version)
  throw new Error('Version mismatch between package.json and manifest.json');
mkdirSync('dist', { recursive: true });
const assets = ['manifest.json', 'index.html', 'logo.svg'];
for (const file of assets) copyFileSync('public/' + file, 'dist/' + file);
for (const file of ['README.md', 'THIRD_PARTY_NOTICES.md']) {
  copyFileSync(file, 'dist/' + file);
  assets.push(file);
}
const options = {
  bundle: true,
  minify: true,
  target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
};
for (const name of ['index', 'galerie', 'kachelmenue', 'galeriemenue', 'bildvorschau']) {
  assets.push(name + '.js', name + '-sandbox.js', name + '.css');
  const entry = name === 'galeriemenue' ? 'kachelmenue' : name;
  const bundle = (
    await build({ ...options, entryPoints: ['src/widgets/' + entry + '.tsx'], write: false })
  ).outputFiles[0].text;
  writeFileSync('dist/' + name + '-sandbox.js', bundle);
  writeFileSync('dist/' + name + '.js', 'const IMPORT_META=import.meta;\n' + bundle);
  writeFileSync('dist/' + name + '.css', '/* App.css */\n');
}
const css = readFileSync('src/style.css', 'utf8');
// Make the sandbox independent of a cross-origin stylesheet request.
const html = readFileSync('public/index.html', 'utf8');
const link = '<link rel="stylesheet" href="App.css" />';
if (!html.includes(link) || /<\/style/i.test(css)) throw new Error('Cannot inline gallery styles');
writeFileSync('dist/index.html', html.replace(link, () => '<style>' + css + '</style>'));
writeFileSync('dist/App.css', css);
writeFileSync('dist/snippet.css', '/* Gallery styles are scoped to the widget. */\n');
const preview = (
  await build({
    ...options,
    entryPoints: ['src/demo.tsx'],
    write: false,
    loader: { '.svg': 'dataurl' },
  })
).outputFiles[0].text;
writeFileSync(
  'Vorschau.html',
  '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Galerie · Lokale Vorschau</title><style>' +
    css +
    '</style></head><body class="preview dark"><main></main><script>' +
    preview.replace(/<\/script/gi, '<\\/script') +
    '</script></body></html>',
);
// Package only the plugin runtime and documentation at the archive root.
assets.push('App.css', 'snippet.css');
if (existsSync('PluginZip.zip')) unlinkSync('PluginZip.zip');
const zip = '../PluginZip.zip';
if (process.platform === 'win32') {
  execFileSync('tar.exe', ['-a', '-cf', zip, ...assets], { cwd: 'dist' });
} else {
  execFileSync('zip', ['-X', '-q', zip, ...assets], { cwd: 'dist' });
}
console.log('Bildergalerie ' + version + ' · PluginZip.zip · ' + assets.length + ' files');

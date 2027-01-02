// Tek dosyalık sürüm: node tools/offline.mjs [çıktı.html]
// Kod, biçem, yazı tipleri, dokular, ışık haritaları ve sesler tek bir HTML'e gömülür; internet ve sunucu gerekmez.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), game = join(root, 'game'), out = process.argv[2] || join(root, 'esik-tek-dosya.html');
const esbuild = createRequire(process.env.ESBUILD_FROM || import.meta.url)('esbuild');

const js = (await esbuild.build({ entryPoints: [join(game, 'src/main.js')], bundle: true, format: 'esm', target: 'es2022', minify: true, charset: 'utf8', legalComments: 'inline', write: false, alias: { three: join(game, 'vendor/three.module.js') } })).outputFiles[0].text;
const b64 = (f) => readFileSync(f).toString('base64');
const css = readFileSync(join(game, 'style.css'), 'utf8').replace(/url\((assets\/fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${b64(join(game, f))})`);

const embed = {}, dir = join(game, 'assets');
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== 'fonts') walk(p); } else embed[relative(dir, p).replaceAll('\\', '/')] = b64(p); } })(dir);

let html = readFileSync(join(game, 'index.html'), 'utf8');
const cut = (re, to) => { if (!re.test(html)) throw new Error('index.html beklenen gibi değil: ' + re); html = html.replace(re, () => to); };
cut(/<link rel="stylesheet" href="style\.css">\n?/, `<style>\n${css}\n</style>\n`);
cut(/<script type="importmap">.*?<\/script>\n?/s, '');
cut(/<link rel="apple-touch-icon"[^>]*>\n?/, ''); cut(/<link rel="manifest"[^>]*>\n?/, ''); // dosya tek başına: yanında simge ve bildirim yok
cut(/<script type="module" src="src\/main\.js"><\/script>/, `<script>globalThis.__EMBED=${JSON.stringify(embed)}</script>\n<script type="module">${js.replaceAll('</script', '<\\/script')}</script>`);
writeFileSync(out, html);
console.log(relative(process.cwd(), out), (html.length / 1048576).toFixed(1) + ' MB', Object.keys(embed).length + ' varlık gömüldü');

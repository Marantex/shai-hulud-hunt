import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { transformSync } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');

function hash(s) { return createHash('sha256').update(s).digest('hex').slice(0, 8); }
const kb = s => (Buffer.byteLength(s) / 1024).toFixed(1);

const html = readFileSync(join(root, 'index.html'), 'utf8');

const scriptRe = /<script src="(js\/[^"]+\.js)"><\/script>\s*/g;
const paths = [];
let m;
while ((m = scriptRe.exec(html)) !== null) paths.push(m[1]);
if (paths.length === 0) throw new Error('no scripts found in index.html');

const code = paths.map(p => readFileSync(join(root, p), 'utf8')).join('\n;\n');
const js = transformSync(code, { loader: 'js', minify: true, target: 'es2019', legalComments: 'none' }).code;
const css = transformSync(readFileSync(join(root, 'style.css'), 'utf8'), { loader: 'css', minify: true }).code;

const jsName = 'game.' + hash(js) + '.js';
const cssName = 'style.' + hash(css) + '.css';

let outHtml = html.replace(/<script src="(js\/[^"]+\.js)"><\/script>\s*/g, '');
outHtml = outHtml.replace('href="style.css"', 'href="' + cssName + '"');
outHtml = outHtml.replace('</body>', '<script src="' + jsName + '"></script>\n</body>');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

writeFileSync(join(out, 'index.html'), outHtml);
writeFileSync(join(out, jsName), js);
writeFileSync(join(out, cssName), css);

if (existsSync(join(root, 'manifest.webmanifest'))) cpSync(join(root, 'manifest.webmanifest'), join(out, 'manifest.webmanifest'));
if (existsSync(join(root, 'icons'))) cpSync(join(root, 'icons'), join(out, 'icons'), { recursive: true });

console.log('js: ' + paths.length + ' files, ' + kb(code) + ' KB -> ' + kb(js) + ' KB');
console.log('css: ' + kb(readFileSync(join(root, 'style.css'), 'utf8')) + ' KB -> ' + kb(css) + ' KB');
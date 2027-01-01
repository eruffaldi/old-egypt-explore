// Impacchetta tutto in un solo HTML. Strategia: Option A, base64 (velocità).
import { build } from 'esbuild';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const js = (await build({ entryPoints: ['src/index.ts'], bundle: true, minify: true, write: false, target: 'es2022', format: 'iife', legalComments: 'inline' })).outputFiles[0].text.replaceAll('</script', '<\\/script');
const font = (fam: string, pkg: string, w: number): string => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`).toString('base64')}) format("woff2")}`;
const payload = Buffer.from(JSON.stringify({ ...JSON.parse(readFileSync('assets/vector.json', 'utf8')), height: readFileSync('assets/height.png').toString('base64'), biome: readFileSync('assets/biome.jpg').toString('base64') })).toString('base64');
const html = readFileSync('src/index.html', 'utf8').replace('/*FONTS*/', () => font('Marcellus', 'marcellus', 400) + font('Alegreya Sans', 'alegreya-sans', 400) + font('Alegreya Sans', 'alegreya-sans', 700)).replace('<!--PLANS-->', () => readdirSync('assets/plans').map(f => `<script id="plan-${f.replace('.webp', '')}" type="text/plain">${readFileSync('assets/plans/' + f).toString('base64')}</script>`).join('\n')).replace('/*PAYLOAD*/', () => payload).replace('/*APP*/', () => js);
mkdirSync('dist', { recursive: true }); writeFileSync('dist/nilo4d.html', html); console.log('dist/nilo4d.html', (html.length / 1024).toFixed(0), 'KB');

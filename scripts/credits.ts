// Genera CREDITS.md dai dati dell'app: fonti, tavole, luoghi e licenze di terze parti.
import { readFileSync, writeFileSync } from 'node:fs';
import { EVENTS, OBJECTS, PLACES, SOURCES } from '../src/data';
import { CITIES } from '../src/cities';
import { placeLinks } from '../src/links';
const CC: Record<string, string> = { 'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/' };
const lic = (l: string): string => CC[l] ? `[${l}](${CC[l]})` : l, cell = (s: string): string => s.replaceAll('|', '\\|');
const count = (id: string): number => [...EVENTS, ...OBJECTS].filter(x => x.s.includes(id)).length;
const pack = (p: string): string => JSON.parse(readFileSync(`node_modules/${p}/package.json`, 'utf8')).version as string, text = (p: string): string => '```text\n' + readFileSync(`node_modules/${p}/LICENSE`, 'utf8').trim() + '\n```';
const src = (on: boolean): string => SOURCES.filter(s => !!s.u === on).map(s => `- ${s.u ? `[${s.t}](${s.u})` : s.t}. ${s.n}${count(s.id) ? ` Citata in ${count(s.id)} ${count(s.id) === 1 ? 'voce' : 'voci'}.` : ''}`).join('\n');
const plates = CITIES.flatMap(c => [{ c, p: c as { title: string; who: string; when: string; lic: string; url: string }, f: c.id }, ...c.plates.map(p => ({ c, p, f: p.key }))]);
writeFileSync('CREDITS.md', `# Crediti e licenze

File generato da \`npm run credits\`: le voci arrivano dagli stessi dati mostrati nell'app.

## Che cosa copre la licenza MIT

La [licenza MIT](LICENSE) vale per il codice e per i testi scritti per questo progetto. **Non** vale per i materiali di terzi elencati qui, che mantengono le proprie condizioni.

Due tavole sono CC BY-SA 3.0. Anche i ricalchi che ne derivano in \`src/cities.ts\` (gli oggetti \`s\` e \`t\` delle tavole \`babilonia-2\` e \`pompei-2\`) sono distribuiti con [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## Tavole storiche

Immagini da Wikimedia Commons, ritagliate e ricompresse in WebP in \`assets/plans/\`.

| File | Luogo | Opera | Autore o origine | Data | Licenza |
|---|---|---|---|---|---|
${plates.map(({ c, p, f }) => `| \`${f}.webp\` | ${PLACES[c.id].n} | [${cell(p.title)}](${p.url}) | ${cell(p.who)} | ${p.when} | ${lic(p.lic)} |`).join('\n')}

## Fonti storiche consultate online

${src(true)}

## Opere di riferimento

Citate come letteratura di base, non riaperte pagina per pagina durante la preparazione.

${src(false)}

## Reperti del Museo Egizio

Dati delle schede del museo o delle fonti indicate. L'app non contiene immagini dei reperti. Progetto indipendente, non affiliato al Museo Egizio.

${OBJECTS.map(o => `- ${o.u ? `[${o.n}, ${o.inv}](${o.u})` : o.n + (o.inv ? ', ' + o.inv : '')}: ${o.s.map(i => SOURCES.find(s => s.id === i)!.t.split(/[,(]/)[0].trim()).filter((x, i, a) => a.indexOf(x) === i).join('; ')}`).join('\n')}

## Luoghi

Coordinate confrontate con le voci di Wikipedia, dove presenti ([testi CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)): ${Object.keys(PLACES).flatMap(k => placeLinks(k)).map(l => `[${l.n}](${l.wiki})`).join(', ')}.

## Dati geografici

- Coste, laghi e fiumi: [Natural Earth](https://www.naturalearthdata.com/), pubblico dominio
- Rilievo e colori del terreno: immagini NASA distribuite con [three-globe](https://github.com/vasturiano/three-globe) (pacchetto MIT, © Vasco Asturiano)

## Software e caratteri inclusi nell'app

### three.js ${pack('three')}

${text('three')}

### Marcellus (Fontsource ${pack('@fontsource/marcellus')})

${text('@fontsource/marcellus')}

### Alegreya Sans (Fontsource ${pack('@fontsource/alegreya-sans')})

${text('@fontsource/alegreya-sans')}
`);
console.log('CREDITS.md', plates.length, 'tavole,', SOURCES.length, 'fonti');
